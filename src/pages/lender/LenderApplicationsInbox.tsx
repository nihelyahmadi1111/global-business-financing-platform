import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { DemoNoticeBanner, getApplicationStatusTone, StatusText } from '../../components/UiPrimitives.tsx';
import { doesCountryMatchEligibility } from '../../config/financingTaxonomy.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import type { ApplicationStatus } from '../../types/domain.ts';
import {
  convertCurrencyIllustrative,
  FINANCING_TYPE_LABELS,
  formatLocalizedDate,
  formatMoney,
  getFinancingTypeLabel,
  getStatusLabel,
  STATUS_LABELS,
} from '../../utils/localization.ts';

const OFFICERS = ['Marcus Vance', 'Claire Dubois', 'Unassigned'];

export const LenderApplicationsInbox: React.FC = () => {
  const { workspace, activeUser, activeOrg, apiRequest, toast } = useWorkspace();
  const { lang, tr } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'All');
  const [queueFilter, setQueueFilter] = useState(searchParams.get('filter') || '');

  useEffect(() => {
    setSearch(searchParams.get('q') || '');
    setStatusFilter(searchParams.get('status') || 'All');
    setQueueFilter(searchParams.get('filter') || '');
  }, [searchParams]);
  const [currencyFilter, setCurrencyFilter] = useState('All');
  const [countryFilter, setCountryFilter] = useState('All');
  const [sectorFilter, setSectorFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [officerFilter, setOfficerFilter] = useState('All');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'priority' | 'amount_illustrative_usd'>('newest');

  // Request documents modal state
  const [docModalAppId, setDocModalAppId] = useState<string | null>(null);
  const [docName, setDocName] = useState('Updated_Bank_Statements_6M.pdf');
  const [docCategory, setDocCategory] = useState('Bank Statements');
  const [docNote, setDocNote] = useState('Please provide the latest 6 months of operating bank statements.');

  const currencies = workspace?.currencies ?? [];
  const companies = workspace?.companies ?? [];
  const participations = workspace?.applicationParticipations ?? [];
  const grantedApps = (workspace?.applications ?? []).filter((a) => a.accessGrantedForViewer);

  const getBankStatus = (appId: string, fallback: ApplicationStatus): string => {
    const part = participations.find((p) => p.applicationId === appId && p.bankOrgId === activeOrg?.id);
    return part?.underwritingStatus || part?.reviewStatus || fallback;
  };
  const getBankOfficer = (appId: string, fallback?: string): string => {
    const part = participations.find((p) => p.applicationId === appId && p.bankOrgId === activeOrg?.id);
    return part?.assignedOfficerName || fallback || 'Unassigned';
  };

  const filtered = grantedApps
    .filter((app) => {
      const comp = companies.find((c) => c.id === app.companyId);
      const q = search.trim().toLowerCase();
      if (q) {
        const matchId = app.id.toLowerCase().includes(q);
        const matchCompany = (comp?.legalName || '').toLowerCase().includes(q);
        const matchPurpose = app.purpose.toLowerCase().includes(q);
        if (!matchId && !matchCompany && !matchPurpose) return false;
      }
      const bankStatus = getBankStatus(app.id, app.status);
      if (statusFilter !== 'All' && bankStatus !== statusFilter) return false;
      if (queueFilter === 'waiting-for-review') {
        if (!['new', 'under_review', 'financial_analysis'].includes(bankStatus)) return false;
      } else if (queueFilter === 'waiting-for-company') {
        if (!['documents_requested', 'offers_received'].includes(bankStatus)) return false;
      }
      if (currencyFilter !== 'All' && app.currency !== currencyFilter) return false;
      if (countryFilter !== 'All' && app.operatingCountry !== countryFilter) return false;
      if (sectorFilter !== 'All' && app.publicTeaser.sector !== sectorFilter) return false;
      if (typeFilter !== 'All' && app.financingType !== typeFilter) return false;
      if (officerFilter !== 'All') {
        const assigned = getBankOfficer(app.id, app.assignedOfficerName);
        if (assigned !== officerFilter) return false;
      }
      if (minAmount && app.amount < Number(minAmount)) return false;
      if (maxAmount && app.amount > Number(maxAmount)) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'priority') {
        if (a.priority === b.priority) return b.updatedAt.localeCompare(a.updatedAt);
        return a.priority === 'priority' ? -1 : 1;
      }
      if (sortBy === 'amount_illustrative_usd') {
        const aUsd = convertCurrencyIllustrative(a.amount, a.currency, 'USD', currencies).convertedAmount;
        const bUsd = convertCurrencyIllustrative(b.amount, b.currency, 'USD', currencies).convertedAmount;
        return bUsd - aUsd;
      }
      return b.updatedAt.localeCompare(a.updatedAt);
    });

  const handleAssignOfficer = async (appId: string, officerName: string) => {
    try {
      await apiRequest(`/api/applications/${appId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          assignedOfficerName: officerName === 'Unassigned' ? '' : officerName,
        }),
      });
      toast(
        tr(`Assigned ${appId} to ${officerName}.`, `Dossier ${appId} assigné à ${officerName === 'Unassigned' ? 'Non assigné' : officerName}.`),
        'success'
      );
    } catch {
      // handled
    }
  };

  const handleStatusChange = async (appId: string, status: ApplicationStatus) => {
    try {
      await apiRequest(`/api/applications/${appId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      toast(
        tr(`Updated ${appId} status to ${getStatusLabel(status, lang)}.`, `Statut de ${appId} mis à jour : ${getStatusLabel(status, lang)}.`),
        'success'
      );
    } catch {
      // handled
    }
  };

  const handleRequestDocuments = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docModalAppId) return;
    try {
      await apiRequest(`/api/applications/${docModalAppId}/request-documents`, {
        method: 'POST',
        body: JSON.stringify({
          documentName: docName,
          category: docCategory,
          note: docNote,
        }),
      });
      toast(
        tr(`Document request sent to borrower for ${docModalAppId}.`, `Demande de pièces envoyée à l’emprunteur pour ${docModalAppId}.`),
        'success'
      );
      setDocModalAppId(null);
    } catch {
      // handled
    }
  };

  const uniqueCountries = Array.from(new Set(grantedApps.map((a) => a.operatingCountry)));
  const uniqueSectors = Array.from(new Set(grantedApps.map((a) => a.publicTeaser.sector)));
  const uniqueCurrencies = Array.from(new Set(grantedApps.map((a) => a.currency)));

  return (
    <PortalLayout portalType="lender">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#10233F]">{tr('Applications Inbox', 'Boîte de réception des dossiers')}</h1>
            <p className="mt-1 text-sm text-slate-600">
              {tr(
                'Filter, assign analysts, update statuses, and request missing documents across granted cases.',
                'Filtrez, assignez des analystes, mettez à jour les statuts et demandez les pièces manquantes sur les dossiers autorisés.'
              )}
            </p>
          </div>
          <div className="text-xs text-slate-500 tabular-nums">
            {tr(`Showing ${filtered.length} of ${grantedApps.length} accessible applications`, `${filtered.length} sur ${grantedApps.length} dossiers accessibles`)}
          </div>
        </div>

        {sortBy === 'amount_illustrative_usd' && (
          <DemoNoticeBanner
            tone="warning"
            text={tr(
              'Cross-Currency Sort Active: Numeric amounts across USD, EUR, GBP, and SGD are ordered using static illustrative demo FX rates (2026-11-16T08:00:00Z). Displayed amounts remain in native ISO 4217 currencies.',
              'Tri multi-devises actif : les montants en USD, EUR, GBP et SGD sont ordonnés à l’aide de taux indicatifs de démonstration (2026-11-16). Les montants affichés restent dans leur devise ISO 4217 d’origine.'
            )}
          />
        )}

        {queueFilter && (
          <div className="bg-[#FAF8F3] border border-[#E4DED2] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[#10233F]">
              {queueFilter === 'waiting-for-review'
                ? tr('Active filter: Applications waiting for bank review', 'Filtre actif : Dossiers en attente d’examen bancaire')
                : queueFilter === 'waiting-for-company'
                ? tr('Active filter: Waiting for company documents or response', 'Filtre actif : En attente de réponse ou pièces de l’entreprise')
                : `${tr('Active filter:', 'Filtre actif :')} ${queueFilter}`}
            </span>
            <button
              type="button"
              onClick={() => {
                setQueueFilter('');
                const next = new URLSearchParams(searchParams);
                next.delete('filter');
                setSearchParams(next);
              }}
              className="text-xs font-semibold text-[#10233F] underline hover:text-[#9C7A3E]"
            >
              {tr('Show all applications', 'Afficher tous les dossiers')}
            </button>
          </div>
        )}

        {/* Filter Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr('Search company, ID, or purpose...', 'Rechercher entreprise, référence ou objet...')}
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="All">{tr('All statuses', 'Tous les statuts')}</option>
              {Object.keys(STATUS_LABELS).map((k) => (
                <option key={k} value={k}>{getStatusLabel(k, lang)}</option>
              ))}
            </select>
            <select
              value={currencyFilter}
              onChange={(e) => setCurrencyFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="All">{tr('All currencies', 'Toutes les devises')}</option>
              {uniqueCurrencies.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
            >
              <option value="newest">{tr('Sort: Newest updated', 'Tri : plus récents')}</option>
              <option value="priority">{tr('Sort: Priority first', 'Tri : prioritaires d’abord')}</option>
              <option value="amount_illustrative_usd">{tr('Sort: Amount (illustrative USD eq.)', 'Tri : montant (éq. USD indicatif)')}</option>
            </select>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="All">{tr('All countries', 'Tous les pays')}</option>
              {uniqueCountries.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={sectorFilter}
              onChange={(e) => setSectorFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="All">{tr('All sectors', 'Tous les secteurs')}</option>
              {uniqueSectors.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="All">{tr('All instruments', 'Tous les instruments')}</option>
              {Object.keys(FINANCING_TYPE_LABELS).map((k) => (
                <option key={k} value={k}>{getFinancingTypeLabel(k, lang)}</option>
              ))}
            </select>
            <select
              value={officerFilter}
              onChange={(e) => setOfficerFilter(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="All">{tr('All officers', 'Tous les analystes')}</option>
              {OFFICERS.map((o) => (
                <option key={o} value={o}>{o === 'Unassigned' ? tr('Unassigned', 'Non assigné') : o}</option>
              ))}
            </select>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                value={minAmount}
                onChange={(e) => setMinAmount(e.target.value)}
                placeholder={tr('Min amt', 'Montant min')}
                className="w-1/2 px-2 py-1.5 text-xs font-mono border border-slate-200 rounded-lg"
              />
              <input
                type="number"
                value={maxAmount}
                onChange={(e) => setMaxAmount(e.target.value)}
                placeholder={tr('Max amt', 'Montant max')}
                className="w-1/2 px-2 py-1.5 text-xs font-mono border border-slate-200 rounded-lg"
              />
            </div>
          </div>
        </div>

        {/* Inbox Table */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F8FB] text-xs font-medium text-slate-600">
                  <th className="py-3 px-4">{tr('Application / Company', 'Dossier / Entreprise')}</th>
                  <th className="py-3 px-4 text-right">{tr('Amount & Currency / Purpose', 'Montant & Devise / Objet')}</th>
                  <th className="py-3 px-4">{tr('Sector / Country', 'Secteur / Pays')}</th>
                  <th className="py-3 px-4">{tr('Status', 'Statut')}</th>
                  <th className="py-3 px-4">{tr('Assigned Officer', 'Analyste assigné')}</th>
                  <th className="py-3 px-4">{tr('Last Update', 'Dernière mise à jour')}</th>
                  <th className="py-3 px-4 text-right">{tr('Actions', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((app) => {
                  const company = companies.find((c) => c.id === app.companyId);
                  const bankStatus = getBankStatus(app.id, app.status);
                  const bankOfficer = getBankOfficer(app.id, app.assignedOfficerName);
                  const matchedBankProduct = (workspace?.products ?? []).find(
                    (p) =>
                      p.lenderOrgId === activeOrg?.id &&
                      p.active !== false &&
                      p.financingType === app.financingType &&
                      (p.eligibleCountries.length === 0 ||
                        doesCountryMatchEligibility(
                          p.eligibleCountries,
                          company?.jurisdictionCode || app.operatingCountry
                        ))
                  );
                  return (
                    <tr key={app.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <Link
                          to={`/lender/applications/${app.id}`}
                          className="font-mono text-xs font-semibold text-[#10233F] hover:underline"
                        >
                          {app.id}
                        </Link>
                        <div className="font-medium text-[#10233F]">
                          {company?.legalName ?? app.publicTeaser.anonymizedLabel}
                        </div>
                        {app.priority === 'priority' && (
                          <span className="text-[11px] font-medium text-[#9C7A3E]">{tr('Priority', 'Prioritaire')}</span>
                        )}
                        {matchedBankProduct && (
                          <div className="text-[10px] font-medium text-emerald-800 mt-0.5">
                            ✓ {tr('Matches product:', 'Produit compatible :')} {matchedBankProduct.name}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="font-mono font-semibold text-[#10233F] tabular-nums">
                          {formatMoney(app.amount, app.currency, activeUser?.preferredLocale)}
                        </div>
                        <div className="text-xs text-slate-500">{app.purpose}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <div className="font-medium text-[#10233F]">{app.publicTeaser.sector}</div>
                        <div>{app.operatingCountry}</div>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          aria-label={tr(`Change status for ${app.id}`, `Changer le statut pour ${app.id}`)}
                          value={bankStatus}
                          onChange={(e) => handleStatusChange(app.id, e.target.value as ApplicationStatus)}
                          className="px-2 py-1 text-xs border border-slate-200 rounded bg-white text-[#10233F]"
                        >
                          {Object.keys(STATUS_LABELS)
                            .filter((k) => k !== 'draft')
                            .map((k) => (
                              <option key={k} value={k}>{getStatusLabel(k, lang)}</option>
                            ))}
                        </select>
                        <div className="mt-1">
                          <StatusText
                            label={getStatusLabel(bankStatus, lang)}
                            tone={getApplicationStatusTone(bankStatus)}
                          />
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          aria-label={tr(`Assign officer for ${app.id}`, `Assigner un analyste à ${app.id}`)}
                          value={bankOfficer}
                          onChange={(e) => handleAssignOfficer(app.id, e.target.value)}
                          className="px-2 py-1 text-xs border border-slate-200 rounded bg-white text-slate-700"
                        >
                          {OFFICERS.map((o) => (
                            <option key={o} value={o}>{o === 'Unassigned' ? tr('Unassigned', 'Non assigné') : o}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 tabular-nums">
                        {formatLocalizedDate(app.updatedAt, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)}
                      </td>
                      <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setDocModalAppId(app.id)}
                          className="px-2.5 py-1 text-xs font-medium text-slate-700 border border-slate-200 rounded hover:bg-slate-50"
                        >
                          {tr('Request docs', 'Demander pièces')}
                        </button>
                        <Link
                          to={`/lender/applications/${app.id}`}
                          className="inline-block px-2.5 py-1 text-xs font-medium text-white bg-[#10233F] rounded hover:bg-[#183256]"
                        >
                          {tr('Open', 'Ouvrir')}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Request Documents Modal */}
        {docModalAppId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
            <form onSubmit={handleRequestDocuments} className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
              <h3 className="font-display text-lg font-semibold text-[#10233F]">
                {tr('Request Documents', 'Demander des documents')} · {docModalAppId}
              </h3>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Requested Document Name', 'Nom du document demandé')}</label>
                <input
                  type="text"
                  value={docName}
                  onChange={(e) => setDocName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Category', 'Catégorie')}</label>
                <input
                  type="text"
                  value={docCategory}
                  onChange={(e) => setDocCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Note to Borrower', 'Message à l’emprunteur')}</label>
                <textarea
                  rows={3}
                  value={docNote}
                  onChange={(e) => setDocNote(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setDocModalAppId(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg"
                >
                  {tr('Cancel', 'Annuler')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                >
                  {tr('Send document request', 'Envoyer la demande')}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </PortalLayout>
  );
};
