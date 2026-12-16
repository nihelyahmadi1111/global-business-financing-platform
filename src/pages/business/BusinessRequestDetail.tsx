import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Edit3, FileUp, FolderPlus, Lock, Send } from 'lucide-react';
import { DocumentPickerPanel } from '../../components/DocumentPickerPanel.tsx';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { ConfirmModal, getApplicationStatusTone, StatusText } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import {
  normalizeDocumentCategory,
  normalizeDocumentStatus,
  resolveDocumentChecklist,
} from '../../data/documentRequirementsConfig.ts';
import {
  translateCanonicalDocStatus,
  translateDocCategory,
  translateRoleLabel,
} from '../../i18n/portalCopy.ts';
import {
  formatLocalizedDateTime,
  formatMoney,
  getFinancingTypeLabel,
  getStatusLabel,
} from '../../utils/localization.ts';

const ALL_CATEGORIES = ['Company Profile', 'Financial Statements', 'Documents', 'Sources & Uses', 'Collateral'];

export const BusinessRequestDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { workspace, activeUser, apiRequest, uploadDocument, downloadDocument, refreshWorkspace, toast } = useWorkspace();
  const { lang, tr } = useLanguage();

  const application = workspace?.applications.find((a) => a.id === id);
  const accessRequests = (workspace?.accessRequests ?? []).filter((ar) => ar.applicationId === id);
  const accessGrants = (workspace?.accessGrants ?? []).filter((ag) => ag.applicationId === id);
  const decisions = (workspace?.decisions ?? []).filter((d) => d.applicationId === id);
  const messages = (workspace?.messages ?? []).filter((m) => m.applicationId === id);
  const documents = (workspace?.documents ?? []).filter(
    (d) => d.applicationId === id || (id ? d.linkedRequestIds?.includes(id) : false)
  );

  const [messageBody, setMessageBody] = useState('');
  const [selectedCatsByReq, setSelectedCatsByReq] = useState<Record<string, string[]>>({});
  const [revokeGrantId, setRevokeGrantId] = useState<string | null>(null);
  const [withdrawConfirmOpen, setWithdrawConfirmOpen] = useState(false);
  const [fulfillingDocId, setFulfillingDocId] = useState<string | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [pickerDocIds, setPickerDocIds] = useState<string[]>(() =>
    (workspace?.documents ?? [])
      .filter((d) => d.applicationId === id || (id ? d.linkedRequestIds?.includes(id) : false))
      .map((d) => d.id)
  );

  if (!application) {
    return (
      <PortalLayout portalType="business">
        <div className="bg-white border border-slate-200 rounded-xl p-8">
          <div className="text-sm text-slate-600">
            {tr(
              'Financing request not found in your organization scope.',
              'Demande de financement introuvable dans le périmètre de votre organisation.'
            )}
          </div>
          <Link to="/business/financing-requests" className="mt-4 inline-block text-sm font-medium text-[#10233F] underline">
            {tr('Back to Financing Requests', 'Retour aux demandes de financement')}
          </Link>
        </div>
      </PortalLayout>
    );
  }

  const respondToAccessRequest = async (reqId: string, decision: 'approved' | 'limited' | 'rejected', defaultCats: string[]) => {
    const chosenCats = selectedCatsByReq[reqId] ?? defaultCats;
    try {
      await apiRequest(`/api/access-requests/${reqId}/respond`, {
        method: 'POST',
        body: JSON.stringify({
          decision,
          grantedCategories: chosenCats,
          expiresDays: 90,
        }),
      });
      toast(
        tr(
          `Access request ${decision}.`,
          `Demande d’accès ${decision === 'approved' ? 'approuvée' : decision === 'limited' ? 'approuvée avec périmètre limité' : 'refusée'}.`
        ),
        'success'
      );
    } catch {
      // handled
    }
  };

  const handleRevoke = async () => {
    if (!revokeGrantId) return;
    try {
      await apiRequest(`/api/access-grants/${revokeGrantId}/revoke`, { method: 'POST' });
      toast(tr('Access grant revoked immediately.', 'Autorisation d’accès révoquée immédiatement.'), 'success');
      setRevokeGrantId(null);
    } catch {
      // handled
    }
  };

  const handleWithdraw = async () => {
    try {
      await apiRequest(`/api/applications/${application.id}/withdraw`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Withdrawn by company via financing request detail.' }),
      });
      toast(
        tr(`Financing request ${application.id} withdrawn.`, `Demande ${application.id} retirée.`),
        'success'
      );
      setWithdrawConfirmOpen(false);
    } catch {
      // handled
    }
  };

  const handleFulfillDocUpload = async (docId: string, category: string, file: File | null) => {
    if (!file) return;
    setFulfillingDocId(docId);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('applicationId', application.id);
      fd.append('category', category);
      fd.append('reportingPeriod', 'Current');
      fd.append('currency', application.currency);
      fd.append('fulfillsDocId', docId);
      await uploadDocument(fd);
      toast(
        tr(
          `Uploaded ${file.name} in response to document request.`,
          `${file.name} déposé en réponse à la demande de pièce.`
        ),
        'success'
      );
    } catch {
      // handled
    } finally {
      setFulfillingDocId(null);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageBody.trim()) return;
    const targetOrgId = application.selectedTargetOrgIds[0] || 'org-lender-atlantic';
    try {
      await apiRequest('/api/messages', {
        method: 'POST',
        body: JSON.stringify({
          applicationId: application.id,
          threadSubject: `${application.id} · Inquiry`,
          recipientOrgId: targetOrgId,
          body: messageBody,
        }),
      });
      setMessageBody('');
      toast(tr('Message sent and logged.', 'Message envoyé et journalisé.'), 'success');
    } catch {
      // handled
    }
  };

  const canWithdraw = !['approved', 'declined', 'withdrawn'].includes(application.status);

  return (
    <PortalLayout portalType="business">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/business/financing-requests"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#10233F]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{tr('Back to financing requests', 'Retour aux demandes de financement')}</span>
            </Link>
            <h1 className="mt-2 font-display text-2xl font-bold text-[#10233F]">
              {application.id} · {getFinancingTypeLabel(application.financingType, lang)}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{application.purpose}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {application.status === 'draft' && (
              <Link
                to={`/business/financing-requests?edit=${application.id}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{tr('Edit draft', 'Modifier le brouillon')}</span>
              </Link>
            )}
            {canWithdraw && (
              <button
                type="button"
                onClick={() => setWithdrawConfirmOpen(true)}
                className="px-3.5 py-2 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
              >
                {tr('Withdraw request', 'Retirer la demande')}
              </button>
            )}
            <div className="text-right">
              <div className="font-mono text-2xl font-bold text-[#10233F] tabular-nums">
                {formatMoney(application.amount, application.currency, activeUser?.preferredLocale)}
              </div>
              <div className="mt-1">
                <StatusText
                  label={getStatusLabel(application.status, lang)}
                  tone={getApplicationStatusTone(application.status)}
                />
              </div>
            </div>
          </div>
        </div>

        {application.flaggedReason && (
          <div className="p-4 rounded-xl border border-amber-300 bg-[#F6EFE2] text-xs font-medium text-[#10233F]">
            {tr('Administrator Review Flag:', 'Signalement de revue administrateur :')} {application.flaggedReason}
          </div>
        )}

        {/* Summary & Status History */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-[#10233F]">
              {tr('Request Overview', 'Synthèse de la demande')}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm pt-2 border-t border-slate-100">
              <div>
                <div className="text-xs text-slate-500">{tr('Operating Country', 'Pays d’exploitation')}</div>
                <div className="font-medium text-[#10233F]">{application.operatingCountry}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">{tr('Desired Term', 'Durée souhaitée')}</div>
                <div className="font-mono text-[#10233F]">
                  {application.desiredTermMonths} {tr('months', 'mois')}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">{tr('Project Cost / Own Funds', 'Coût projet / Apport propre')}</div>
                <div className="font-mono text-xs text-[#10233F] tabular-nums">
                  {formatMoney(application.projectTotalCost, application.currency)} / {formatMoney(application.ownFunds, application.currency)}
                </div>
              </div>
              <div className="col-span-2 sm:col-span-3">
                <div className="text-xs text-slate-500">{tr('Repayment / Equity Use Plan', 'Plan de remboursement / emploi des fonds')}</div>
                <div className="text-slate-700 mt-0.5">{application.repaymentOrEquityPlan}</div>
              </div>
              {application.collateralInfo && (
                <div className="col-span-2 sm:col-span-3">
                  <div className="text-xs text-slate-500">{tr('Collateral / Security Proposed', 'Sûretés / garanties proposées')}</div>
                  <div className="text-slate-700 mt-0.5">{application.collateralInfo}</div>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100">
              <h3 className="text-xs font-semibold text-[#10233F] mb-3">
                {tr('Status Timeline', 'Historique des statuts')}
              </h3>
              <div className="space-y-2.5">
                {application.statusHistory.map((item, idx) => (
                  <div key={idx} className="flex items-start justify-between gap-4 text-xs">
                    <div>
                      <span className="font-semibold text-[#10233F]">{getStatusLabel(item.status, lang)}</span>
                      {item.note && <span className="text-slate-600"> — {item.note}</span>}
                    </div>
                    <span className="text-slate-500 tabular-nums shrink-0">
                      {formatLocalizedDateTime(item.changedAt, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Per-Bank Participations, Offers Comparison & Decisions Recorded */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-[#10233F]">
              {tr('Participating Institutions Status', 'Suivi des établissements participants')}
            </h2>
            {(workspace?.applicationParticipations ?? []).filter((p) => p.applicationId === application.id).length > 0 && (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg bg-[#F6F8FB] px-3.5">
                {(workspace?.applicationParticipations ?? [])
                  .filter((p) => p.applicationId === application.id)
                  .map((p) => {
                    const effectiveStatus = p.underwritingStatus || p.reviewStatus;
                    return (
                      <div key={p.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-semibold text-[#10233F]">{p.bankOrgName}</div>
                          <div className="text-[11px] text-slate-500">
                            {p.institutionType.replace(/_/g, ' ')} · {tr('Access:', 'Accès :')} {getStatusLabel(p.accessStatus, lang)}
                          </div>
                        </div>
                        <StatusText
                          label={getStatusLabel(effectiveStatus, lang)}
                          tone={getApplicationStatusTone(effectiveStatus)}
                        />
                      </div>
                    );
                  })}
              </div>
            )}

            <h3 className="font-display text-sm font-semibold text-[#10233F] pt-2">
              {tr('Bank Offers & Decisions', 'Offres bancaires & décisions')}
            </h3>
            {(workspace?.offers ?? []).filter((o) => o.applicationId === application.id).length > 0 && (
              <div className="space-y-2.5">
                {(workspace?.offers ?? [])
                  .filter((o) => o.applicationId === application.id)
                  .map((offer) => (
                    <div
                      key={offer.id}
                      className={`p-4 rounded-xl border ${
                        offer.status === 'selected' ? 'border-emerald-300 bg-emerald-50/50' : 'border-slate-200 bg-[#F6F8FB]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#10233F]">{offer.lenderName}</span>
                        <span className="font-mono text-sm font-bold text-[#10233F]">{offer.interestRatePct}%</span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-xs text-slate-600">
                        <span>
                          {offer.durationMonths} {tr('months', 'mois')} · {tr('Total', 'Coût total')} {formatMoney(offer.totalCost, offer.currency)}
                        </span>
                        {offer.status === 'selected' ? (
                          <span className="font-semibold text-emerald-700">{tr('Selected', 'Retenue')}</span>
                        ) : (
                          <button
                            type="button"
                            onClick={async () => {
                              await apiRequest(`/api/offers/${offer.id}/select`, { method: 'POST' });
                              toast(
                                tr(`Selected offer from ${offer.lenderName}.`, `Offre retenue : ${offer.lenderName}.`),
                                'success'
                              );
                            }}
                            className="px-3 py-1 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                          >
                            {tr('Select offer', 'Retenir l’offre')}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            )}

            {decisions.length === 0 ? (
              <p className="text-xs text-slate-500">
                {tr(
                  'No formal credit committee decisions recorded yet.',
                  'Aucune décision formelle de comité de crédit enregistrée pour le moment.'
                )}
              </p>
            ) : (
              <div className="space-y-4">
                {decisions.map((dec) => (
                  <div key={dec.id} className="p-4 rounded-lg border border-slate-200 bg-[#F6F8FB] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#10233F]">
                        {tr('Status:', 'Statut :')} {getStatusLabel(dec.decisionStatus, lang)}
                      </span>
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        {formatLocalizedDateTime(dec.decidedAt, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700">{dec.rationale}</p>
                    {dec.conditions.length > 0 && (
                      <ul className="text-xs text-slate-600 list-disc list-inside space-y-1">
                        {dec.conditions.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Sharing Permissions & Access Requests */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#B89555]" />
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Consent & Sharing Permissions', 'Consentements & autorisations de partage')}
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              {tr('Visibility:', 'Visibilité :')}{' '}
              {application.visibilityScope === 'eligible_marketplace'
                ? tr('eligible marketplace', 'place de marché éligible')
                : tr('selected institutions', 'établissements sélectionnés')}
            </span>
          </div>

          {/* Pending & Historical Access Requests */}
          <div>
            <h3 className="text-xs font-semibold text-slate-700 mb-3">
              {tr('Access Requests', 'Demandes d’accès')}
            </h3>
            {accessRequests.length === 0 ? (
              <p className="text-xs text-slate-500">
                {tr(
                  'No incoming access requests for this financing request.',
                  'Aucune demande d’accès reçue pour ce dossier.'
                )}
              </p>
            ) : (
              <div className="space-y-4">
                {accessRequests.map((ar) => {
                  const chosen = selectedCatsByReq[ar.id] ?? ar.requestedCategories;
                  return (
                    <div key={ar.id} className="p-4 border border-slate-200 rounded-lg space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-sm font-semibold text-[#10233F]">{ar.requesterOrgName}</span>
                          <span className="text-xs text-slate-500"> · {ar.purpose}</span>
                        </div>
                        <StatusText
                          label={getStatusLabel(ar.status, lang)}
                          tone={ar.status === 'approved' ? 'success' : ar.status === 'rejected' ? 'danger' : 'warning'}
                        />
                      </div>
                      <p className="text-xs text-slate-600">{ar.message}</p>

                      {ar.status === 'pending' && (
                        <>
                          <div className="flex flex-wrap gap-2">
                            {ALL_CATEGORIES.map((cat) => {
                              const active = chosen.includes(cat);
                              return (
                                <button
                                  key={cat}
                                  type="button"
                                  onClick={() => {
                                    const next = active
                                      ? chosen.filter((c) => c !== cat)
                                      : [...chosen, cat];
                                    setSelectedCatsByReq((prev) => ({ ...prev, [ar.id]: next }));
                                  }}
                                  className={`px-2.5 py-1 text-xs rounded border ${
                                    active
                                      ? 'bg-[#10233F] text-white border-[#10233F]'
                                      : 'bg-white text-slate-600 border-slate-200'
                                  }`}
                                >
                                  {translateDocCategory(cat, lang)}
                                </button>
                              );
                            })}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => respondToAccessRequest(ar.id, 'approved', ar.requestedCategories)}
                              className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                            >
                              {tr('Approve full requested access', 'Accorder l’accès complet demandé')}
                            </button>
                            <button
                              type="button"
                              onClick={() => respondToAccessRequest(ar.id, 'limited', ar.requestedCategories)}
                              className="px-3.5 py-1.5 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50"
                            >
                              {tr('Approve selected categories only', 'Accorder uniquement les catégories cochées')}
                            </button>
                            <button
                              type="button"
                              onClick={() => respondToAccessRequest(ar.id, 'rejected', ar.requestedCategories)}
                              className="px-3.5 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
                            >
                              {tr('Reject', 'Refuser')}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Access Grants */}
          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-slate-700 mb-3">
              {tr('Access Grants Audit', 'Journal des accès accordés')}
            </h3>
            {accessGrants.length === 0 ? (
              <p className="text-xs text-slate-500">
                {tr(
                  'No institutions currently hold access to this request.',
                  'Aucun établissement ne dispose actuellement d’un accès à cette demande.'
                )}
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {accessGrants.map((g) => (
                  <div key={g.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium text-[#10233F]">
                        {g.granteeOrgName}{' '}
                        <span className="text-xs text-slate-500">· {getStatusLabel(g.status, lang)}</span>
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {tr('Categories:', 'Catégories :')} {g.grantedCategories.map((c) => translateDocCategory(c, lang)).join(', ')} ·{' '}
                        {tr('Consent', 'Consentement')}{' '}
                        {formatLocalizedDateTime(g.consentTimestamp, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)}
                      </div>
                    </div>
                    {(g.status === 'active' || g.status === 'limited') && (
                      <button
                        type="button"
                        onClick={() => setRevokeGrantId(g.id)}
                        className="px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50 shrink-0"
                      >
                        {tr('Revoke access', 'Révoquer l’accès')}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Documents, Checklist & Lender Information Requests */}
        {(() => {
          const checklist = resolveDocumentChecklist({
            rules: workspace?.documentRequirementRules ?? [],
            documents: workspace?.documents ?? [],
            financingType: application.financingType,
            countryCode: application.jurisdictionCode,
            institutionOrgId:
              application.selectedTargetOrgIds.length === 1 ? application.selectedTargetOrgIds[0] : undefined,
            applicationId: application.id,
          });
          return (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#10233F]">
                    {tr('Documents & Checklist', 'Documents & liste de contrôle')} ({documents.length} {tr('linked', 'liés')})
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {tr('Checklist profile:', 'Profil de pièces :')} {checklist.rule.title} · {checklist.counts.requiredTotal}{' '}
                    {tr('required', 'obligatoires')} · {checklist.counts.missing} {tr('missing', 'manquants')}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowPicker((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#10233F] border border-slate-200 rounded-lg hover:bg-slate-50"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    <span>
                      {showPicker
                        ? tr('Hide Document Picker', 'Masquer le sélecteur')
                        : tr('Attach from Document Centre', 'Joindre depuis le centre documentaire')}
                    </span>
                  </button>
                  <Link to="/documents" className="text-xs font-medium text-[#10233F] underline">
                    {tr('Shared Document Centre', 'Centre documentaire partagé')}
                  </Link>
                </div>
              </div>

              {showPicker && (
                <div className="space-y-3">
                  <DocumentPickerPanel
                    title={tr(
                      `Select or Upload Documents for ${application.id}`,
                      `Sélectionner ou importer des documents pour ${application.id}`
                    )}
                    selectedDocIds={pickerDocIds}
                    onChangeSelected={setPickerDocIds}
                    defaultCategory="Financing Application"
                    applicationId={application.id}
                    sharedWithOrgIds={application.selectedTargetOrgIds}
                    defaultCurrency={application.currency}
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={async () => {
                        await Promise.all(
                          pickerDocIds.map(async (docId) => {
                            const existing = (workspace?.documents ?? []).find((d) => d.id === docId);
                            if (!existing) return;
                            const nextLinks = Array.from(
                              new Set([...(existing.linkedRequestIds ?? []), application.id])
                            );
                            const nextShared = Array.from(
                              new Set([...(existing.sharedWithOrgIds ?? []), ...application.selectedTargetOrgIds])
                            );
                            await apiRequest(`/api/documents/${docId}/sharing`, {
                              method: 'PATCH',
                              body: JSON.stringify({
                                linkedRequestIds: nextLinks,
                                sharedWithOrgIds: nextShared,
                              }),
                            });
                          })
                        );
                        await refreshWorkspace();
                        setShowPicker(false);
                        toast(
                          tr(
                            'Linked selected Document Centre files to this request.',
                            'Fichiers sélectionnés associés à cette demande.'
                          ),
                          'success'
                        );
                      }}
                      className="px-4 py-1.5 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                    >
                      {tr('Save Attached Documents', 'Enregistrer les pièces associées')}
                    </button>
                  </div>
                </div>
              )}

              {/* Checklist reconciliation summary */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {checklist.rows.map((row) => (
                  <div
                    key={row.item.id}
                    className="flex items-start justify-between gap-3 p-3 rounded-lg bg-[#FAFAF8] border border-slate-200 text-xs"
                  >
                    <div>
                      <div className="font-medium text-[#10233F]">{row.item.label}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {translateDocCategory(row.item.category, lang)} ·{' '}
                        {row.item.required ? tr('Required', 'Obligatoire') : tr('Optional', 'Facultatif')}
                      </div>
                    </div>
                    <StatusText
                      label={translateCanonicalDocStatus(row.status, lang)}
                      tone={getApplicationStatusTone(row.status)}
                    />
                  </div>
                ))}
              </div>

              {documents.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {tr(
                    'No documents attached to this financing request yet.',
                    'Aucun document associé à cette demande de financement pour l’instant.'
                  )}
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {documents.map((doc) => {
                    const normStatus = normalizeDocumentStatus(doc);
                    const isMissingOrRequested = doc.status === 'missing' || doc.status === 'additional_info_required';
                    return (
                      <div key={doc.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2.5">
                            <span className="text-sm font-medium text-[#10233F]">{doc.filename}</span>
                            <span className="text-[11px] font-mono text-slate-500">v{doc.version || 1}</span>
                            <StatusText
                              label={translateCanonicalDocStatus(normStatus, lang)}
                              tone={getApplicationStatusTone(normStatus)}
                            />
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {translateDocCategory(normalizeDocumentCategory(doc.category), lang)} · {doc.reportingPeriod} · {doc.currency}
                            {doc.reviewNotes ? ` · ${doc.reviewNotes}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {isMissingOrRequested ? (
                            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] cursor-pointer">
                              <FileUp className="w-3.5 h-3.5" />
                              <span>
                                {fulfillingDocId === doc.id
                                  ? tr('Uploading...', 'Envoi...')
                                  : tr('Upload requested file', 'Déposer le fichier demandé')}
                              </span>
                              <input
                                type="file"
                                className="hidden"
                                accept=".pdf,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.webp"
                                disabled={fulfillingDocId === doc.id}
                                onChange={(e) => {
                                  const f = e.target.files?.[0] ?? null;
                                  handleFulfillDocUpload(doc.id, doc.category, f);
                                }}
                              />
                            </label>
                          ) : (
                            <button
                              type="button"
                              onClick={() => downloadDocument(doc.id, doc.filename)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#10233F] border border-slate-200 rounded-lg hover:bg-slate-50"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>{tr('Download', 'Télécharger')}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {/* Messages */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#10233F]">
            {tr('Messages & Clarifications', 'Messagerie & précisions')}
          </h2>
          <div className="space-y-3 max-h-72 overflow-y-auto">
            {messages.length === 0 ? (
              <p className="text-xs text-slate-500">
                {tr('No messages recorded for this request yet.', 'Aucun message enregistré pour ce dossier.')}
              </p>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="p-3.5 rounded-lg bg-[#F6F8FB] border border-slate-200 text-sm">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold text-[#10233F]">
                      {m.senderName} ({translateRoleLabel(m.senderRole, lang)})
                    </span>
                    <span>{formatLocalizedDateTime(m.sentAt, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)}</span>
                  </div>
                  <p className="mt-1.5 text-slate-700 text-xs leading-relaxed">{m.body}</p>
                </div>
              ))
            )}
          </div>
          <form onSubmit={handleSendMessage} className="flex gap-2 pt-2">
            <input
              type="text"
              value={messageBody}
              onChange={(e) => setMessageBody(e.target.value)}
              placeholder={tr(
                'Write a message to the reviewing institution...',
                'Écrire un message à l’établissement en charge de l’étude...'
              )}
              className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{tr('Send', 'Envoyer')}</span>
            </button>
          </form>
        </div>

        <ConfirmModal
          open={Boolean(revokeGrantId)}
          title={tr('Revoke institution access?', 'Révoquer l’accès de l’établissement ?')}
          description={tr(
            'Revoking this access grant immediately prevents the organization from viewing confidential company records, financials, and uploaded documents.',
            'La révocation empêche immédiatement l’établissement de consulter vos données confidentielles, états financiers et documents déposés.'
          )}
          confirmLabel={tr('Revoke access', 'Révoquer l’accès')}
          danger
          onCancel={() => setRevokeGrantId(null)}
          onConfirm={handleRevoke}
        />

        <ConfirmModal
          open={withdrawConfirmOpen}
          title={tr(
            `Withdraw financing request ${application.id}?`,
            `Retirer la demande de financement ${application.id} ?`
          )}
          description={tr(
            'Withdrawing moves this financing request into terminal withdrawn status and notifies the audit log. This cannot be undone.',
            'Le retrait place définitivement cette demande au statut retiré et l’enregistre au journal d’audit. Cette action est irréversible.'
          )}
          confirmLabel={tr('Withdraw request', 'Retirer la demande')}
          danger
          onCancel={() => setWithdrawConfirmOpen(false)}
          onConfirm={handleWithdraw}
        />
      </div>
    </PortalLayout>
  );
};

