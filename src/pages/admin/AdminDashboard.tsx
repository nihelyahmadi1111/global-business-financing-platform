import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, ExternalLink, Flag, Globe, Mail, ShieldCheck, Users } from 'lucide-react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { DemoNoticeBanner, getApplicationStatusTone, StatusText } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { translateRoleLabel } from '../../i18n/portalCopy.ts';
import type { VerificationStatus } from '../../types/expansion.ts';
import { formatLocalizedDateTime, formatMoney, getFinancingTypeLabel, getStatusLabel } from '../../utils/localization.ts';

type AdminTab = 'users' | 'organizations' | 'applications' | 'inquiries' | 'expansion' | 'reference';

type ExpansionEntityFilter = 'country' | 'bank' | 'incentive' | 'rule' | 'contact' | 'source';

interface ExpansionCatalogAdminResponse {
  countries: { code: string; name: string; verificationStatus: VerificationStatus; lastVerificationDate: string; officialInvestmentPortalUrl: string; registryAuthorityName: string }[];
  banks: { id: string; institutionName: string; countryCode: string; institutionType: string; verificationStatus: VerificationStatus; lastVerificationDate: string; officialWebsite?: string; regulatorName: string; regulatorRegisterUrl: string }[];
  incentives: { id: string; programmeName: string; countryCode: string; category: string; verificationStatus: VerificationStatus; lastVerificationDate: string; officialApplicationUrl: string }[];
  rules: { id: string; regulationName: string; countryCode: string; category: string; verificationStatus: VerificationStatus; lastVerificationDate: string; officialSourceUrl: string }[];
  contacts: { id: string; name: string; countryCode: string; organizationType: string; verificationStatus: VerificationStatus; lastVerificationDate: string; websiteUrl: string; officialSourceUrl: string }[];
  sources: { id: string; informationCategory: string; description: string; countryCode: string; verificationStatus: VerificationStatus; lastVerificationDate: string; officialSourceUrl: string }[];
}

const VERIFICATION_OPTIONS: VerificationStatus[] = [
  'Verified',
  'Requires Review',
  'Outdated',
  'Information Unavailable',
  'Illustrative Demo',
];

export const AdminDashboard: React.FC = () => {
  const { workspace, activeUser, apiRequest, toast } = useWorkspace();
  const { lang, tr } = useLanguage();
  const [tab, setTab] = useState<AdminTab>('users');
  const [userSearch, setUserSearch] = useState('');
  const [orgNotes, setOrgNotes] = useState<Record<string, string>>({});
  const [flagReasons, setFlagReasons] = useState<Record<string, string>>({});

  const [expCatalog, setExpCatalog] = useState<ExpansionCatalogAdminResponse | null>(null);
  const [expEntityType, setExpEntityType] = useState<ExpansionEntityFilter>('bank');
  const [expSearch, setExpSearch] = useState('');
  const [expDrafts, setExpDrafts] = useState<
    Record<string, { verificationStatus: VerificationStatus; officialSourceUrl: string; reviewerNote: string }>
  >({});
  const [savingExpKey, setSavingExpKey] = useState<string | null>(null);

  const translateVerification = (v: VerificationStatus): string => {
    if (lang === 'en') return v;
    const map: Record<VerificationStatus, string> = {
      Verified: 'Vérifié',
      'Requires Review': 'À vérifier',
      Outdated: 'Obsolète',
      'Information Unavailable': 'Information indisponible',
      'Illustrative Demo': 'Démo illustrative',
    };
    return map[v] ?? v;
  };

  const translateOrgStatus = (status: string): string => {
    if (lang === 'en') return status.replace(/_/g, ' ');
    const map: Record<string, string> = {
      demo_verified: 'vérifié (démo)',
      demo_pending: 'en attente (démo)',
      unverified: 'non vérifié',
      rejected: 'refusé',
      suspended: 'suspendu',
    };
    return map[status] ?? status.replace(/_/g, ' ');
  };

  const loadExpansionCatalog = async () => {
    try {
      const res = await fetch('/api/expansion/catalog');
      if (res.ok) {
        const data = (await res.json()) as ExpansionCatalogAdminResponse;
        setExpCatalog(data);
      }
    } catch {
      // ignore transient error
    }
  };

  useEffect(() => {
    if (tab === 'expansion' && !expCatalog) {
      void loadExpansionCatalog();
    }
  }, [tab, expCatalog]);

  const expansionRows = useMemo(() => {
    if (!expCatalog) return [];
    const q = expSearch.trim().toLowerCase();
    const mapped =
      expEntityType === 'country'
        ? expCatalog.countries.map((c) => ({
            entityType: 'country' as const,
            id: c.code,
            title: `${c.name} (${c.code})`,
            meta: c.registryAuthorityName,
            verificationStatus: c.verificationStatus,
            officialSourceUrl: c.officialInvestmentPortalUrl,
            lastVerificationDate: c.lastVerificationDate,
          }))
        : expEntityType === 'bank'
        ? expCatalog.banks.map((b) => ({
            entityType: 'bank' as const,
            id: b.id,
            title: `${b.institutionName} (${b.countryCode})`,
            meta: `${b.institutionType} · ${b.regulatorName}`,
            verificationStatus: b.verificationStatus,
            officialSourceUrl: b.officialWebsite || b.regulatorRegisterUrl,
            lastVerificationDate: b.lastVerificationDate,
          }))
        : expEntityType === 'incentive'
        ? expCatalog.incentives.map((inc) => ({
            entityType: 'incentive' as const,
            id: inc.id,
            title: `${inc.programmeName} (${inc.countryCode})`,
            meta: inc.category,
            verificationStatus: inc.verificationStatus,
            officialSourceUrl: inc.officialApplicationUrl,
            lastVerificationDate: inc.lastVerificationDate,
          }))
        : expEntityType === 'rule'
        ? expCatalog.rules.map((r) => ({
            entityType: 'rule' as const,
            id: r.id,
            title: `${r.regulationName} (${r.countryCode})`,
            meta: r.category,
            verificationStatus: r.verificationStatus,
            officialSourceUrl: r.officialSourceUrl,
            lastVerificationDate: r.lastVerificationDate,
          }))
        : expEntityType === 'contact'
        ? expCatalog.contacts.map((ct) => ({
            entityType: 'contact' as const,
            id: ct.id,
            title: `${ct.name} (${ct.countryCode})`,
            meta: ct.organizationType,
            verificationStatus: ct.verificationStatus,
            officialSourceUrl: ct.websiteUrl || ct.officialSourceUrl,
            lastVerificationDate: ct.lastVerificationDate,
          }))
        : expCatalog.sources.map((s) => ({
            entityType: 'source' as const,
            id: s.id,
            title: `${s.informationCategory} (${s.countryCode})`,
            meta: s.description,
            verificationStatus: s.verificationStatus,
            officialSourceUrl: s.officialSourceUrl,
            lastVerificationDate: s.lastVerificationDate,
          }));

    if (!q) return mapped;
    return mapped.filter(
      (row) =>
        row.title.toLowerCase().includes(q) ||
        row.meta.toLowerCase().includes(q) ||
        row.id.toLowerCase().includes(q)
    );
  }, [expCatalog, expEntityType, expSearch]);

  if (workspace?.actor.role !== 'operations_admin') {
    return (
      <PortalLayout portalType="admin">
        <div className="bg-white border border-red-200 rounded-xl p-8 space-y-3">
          <h1 className="font-display text-lg font-semibold text-red-900">
            {tr(
              'Access Restricted · Operations Administrator Role Required',
              'Accès restreint · Rôle d’administrateur des opérations requis'
            )}
          </h1>
          <p className="text-sm text-slate-600">
            {tr(
              'Platform administration tools (user suspension, organization verification decisions, and cross-organization oversight) are restricted strictly to authenticated Operations Admin accounts.',
              'Les outils d’administration de la plateforme (suspension d’utilisateurs, décisions de vérification des organisations et supervision inter-organisations) sont strictement réservés aux comptes Administrateur des opérations authentifiés.'
            )}
          </p>
          <Link to="/" className="inline-block text-sm font-medium text-[#10233F] underline">
            {tr('Return to homepage', 'Retour à l’accueil')}
          </Link>
        </div>
      </PortalLayout>
    );
  }

  const adminWorkspace = workspace!;
  const users = adminWorkspace.users.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.accountType.toLowerCase().includes(q);
  });

  const organizations = adminWorkspace.organizations;
  const applications = workspace?.applications ?? [];
  const inquiries = workspace?.contactInquiries ?? [];
  const expansionEnquiries = workspace?.expansionEnquiries ?? [];

  const handleSaveExpansionVerification = async (
    entityType: ExpansionEntityFilter,
    entityId: string,
    defaultStatus: VerificationStatus,
    defaultUrl: string
  ) => {
    const key = `${entityType}:${entityId}`;
    const draft = expDrafts[key];
    const verificationStatus = draft?.verificationStatus ?? defaultStatus;
    const officialSourceUrl = draft?.officialSourceUrl ?? defaultUrl;
    const reviewerNote = draft?.reviewerNote ?? '';
    setSavingExpKey(key);
    try {
      await apiRequest(`/api/admin/expansion/verify/${entityType}/${entityId}`, {
        method: 'PUT',
        body: JSON.stringify({
          verificationStatus,
          officialSourceUrl,
          reviewerNote,
        }),
      });
      await loadExpansionCatalog();
      toast(
        tr(
          `Updated ${entityId} verification status to ${verificationStatus}.`,
          `Statut de vérification de ${entityId} mis à jour vers « ${translateVerification(verificationStatus)} ».`
        ),
        'success'
      );
    } catch (err) {
      toast(
        err instanceof Error ? err.message : tr('Unable to update verification override.', 'Impossible de mettre à jour la vérification.'),
        'error'
      );
    } finally {
      setSavingExpKey(null);
    }
  };

  const handleToggleUserStatus = async (userId: string, nextStatus: 'active' | 'suspended') => {
    await apiRequest(`/api/admin/users/${userId}/status`, {
      method: 'POST',
      body: JSON.stringify({ status: nextStatus }),
    });
    toast(
      nextStatus === 'active'
        ? tr('User marked active.', 'Utilisateur réactivé.')
        : tr('User marked suspended.', 'Utilisateur suspendu.'),
      'success'
    );
  };

  const handleVerifyOrg = async (
    orgId: string,
    verificationStatus: 'demo_verified' | 'demo_pending' | 'rejected' | 'suspended'
  ) => {
    await apiRequest(`/api/admin/organizations/${orgId}/verify`, {
      method: 'POST',
      body: JSON.stringify({
        verificationStatus,
        note: orgNotes[orgId] || `Admin review marked ${verificationStatus}`,
      }),
    });
    toast(
      tr(
        `Organization updated to ${verificationStatus}.`,
        `Statut de l’organisation mis à jour : ${translateOrgStatus(verificationStatus)}.`
      ),
      'success'
    );
  };

  const handleFlagApp = async (appId: string, clear = false) => {
    const reason = clear ? '' : flagReasons[appId] || tr('Flagged for compliance & document consistency review', 'Signalé pour revue de conformité et de cohérence documentaire');
    await apiRequest(`/api/admin/applications/${appId}/flag`, {
      method: 'POST',
      body: JSON.stringify({ flaggedReason: reason }),
    });
    toast(
      clear
        ? tr(`Cleared flag on ${appId}.`, `Signalement levé sur ${appId}.`)
        : tr(`Flagged ${appId} for review.`, `${appId} signalé pour examen.`),
      'success'
    );
  };

  return (
    <PortalLayout portalType="admin">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#10233F]">
              {tr('Platform Operations & Administration', 'Opérations & Administration de la plateforme')}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {tr(
                'Manage users, manual organization verification decisions, flagged financing requests, support inquiries, and audit governance.',
                'Gérez les utilisateurs, les décisions manuelles de vérification des organisations, les dossiers signalés, les demandes de contact et la gouvernance d’audit.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 self-start">
            <Link
              to="/admin/guarantees"
              className="px-4 py-2 text-xs font-medium text-[#10233F] bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              {tr('Guarantees Curator Console', 'Console de gestion des garanties')}
            </Link>
            <Link
              to="/admin/methodology"
              className="px-4 py-2 text-xs font-medium text-[#10233F] bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              {tr('Risk Methodologies & SME Rules', 'Méthodologies de risque & Règles PME')}
            </Link>
            <Link
              to="/audit-log"
              className="px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
            >
              {tr('View Full Cross-Org Audit Log', 'Voir le journal d’audit complet')}
            </Link>
          </div>
        </div>

        <DemoNoticeBanner
          text={tr(
            'Administrator Oversight Workspace: All status changes, manual verification approvals/rejections, and oversight flags are enforced on the server and recorded in the immutable audit log.',
            'Espace de supervision administrateur : tous les changements de statut, validations ou refus manuels et signalements sont contrôlés côté serveur et enregistrés dans le journal d’audit.'
          )}
        />

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>{tr('Total Users', 'Utilisateurs totaux')}</span>
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-[#10233F]">{adminWorkspace.users.length}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>{tr('Pending Org Verification', 'Vérifications en attente')}</span>
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-[#10233F]">
              {organizations.filter((o) => o.verificationStatus === 'demo_pending' || o.verificationStatus === 'unverified').length}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <Flag className="w-3.5 h-3.5 text-amber-600" />
              <span>{tr('Flagged Requests', 'Dossiers signalés')}</span>
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-[#10233F]">
              {applications.filter((a) => Boolean(a.flaggedReason)).length}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs text-slate-500 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>{tr('Open Support Inquiries', 'Demandes de contact ouvertes')}</span>
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-[#10233F]">
              {inquiries.filter((i) => i.status === 'open').length}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="border-b border-slate-200 flex overflow-x-auto gap-6">
          {(
            [
              ['users', `${tr('Users', 'Utilisateurs')} (${adminWorkspace.users.length})`],
              ['organizations', `${tr('Organizations', 'Organisations')} (${organizations.length})`],
              ['applications', `${tr('Applications', 'Dossiers')} (${applications.length})`],
              ['inquiries', `${tr('Inquiries', 'Contacts')} (${inquiries.length + expansionEnquiries.length})`],
              ['expansion', tr('Expansion Data & Sources', 'Données d’implantation & Sources')],
              ['reference', tr('Jurisdictions & Currencies', 'Juridictions & Devises')],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`pb-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                tab === key ? 'border-[#10233F] text-[#10233F]' : 'border-transparent text-slate-500 hover:text-[#10233F]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: USERS */}
        {tab === 'users' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-display text-base font-semibold text-[#10233F]">{tr('User Accounts', 'Comptes utilisateurs')}</h2>
              <input
                id="admin-user-search"
                name="userSearch"
                type="search"
                aria-label={tr('Search users by name, email, or account type', 'Rechercher des utilisateurs par nom, e-mail ou type de compte')}
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder={tr('Search by name, email, or account type...', 'Rechercher par nom, e-mail ou type de compte...')}
                className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg w-full sm:w-72"
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F6F8FB] font-medium text-slate-600">
                    <th className="py-3 px-4">{tr('User', 'Utilisateur')}</th>
                    <th className="py-3 px-4">{tr('Account Type / Organization', 'Type de compte / Organisation')}</th>
                    <th className="py-3 px-4">{tr('Email Verified', 'E-mail vérifié')}</th>
                    <th className="py-3 px-4">{tr('Status', 'Statut')}</th>
                    <th className="py-3 px-4 text-right">{tr('Action', 'Action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => {
                    const mem = workspace?.memberships.find((m) => m.userId === u.id);
                    const org = organizations.find((o) => o.id === mem?.organizationId);
                    const isSuspended = u.status === 'suspended';
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-[#10233F]">{u.fullName}</div>
                          <div className="text-slate-500 font-mono">{u.email}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-[#10233F] font-medium">
                            {org?.name ?? u.accountType}
                          </div>
                          <div className="text-slate-500">{mem ? translateRoleLabel(mem.role, lang) : u.accountType}</div>
                        </td>
                        <td className="py-3 px-4">
                          <StatusText
                            label={u.emailVerified ? tr('Verified', 'Vérifié') : tr('Unverified', 'Non vérifié')}
                            tone={u.emailVerified ? 'success' : 'warning'}
                          />
                        </td>
                        <td className="py-3 px-4">
                          <StatusText
                            label={isSuspended ? tr('suspended', 'suspendu') : tr('active', 'actif')}
                            tone={isSuspended ? 'danger' : 'success'}
                          />
                        </td>
                        <td className="py-3 px-4 text-right">
                          {u.id !== workspace?.actor.userId && (
                            <button
                              type="button"
                              onClick={() => handleToggleUserStatus(u.id, isSuspended ? 'active' : 'suspended')}
                              className={`px-3 py-1.5 text-xs font-medium rounded-lg border ${
                                isSuspended
                                  ? 'text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                                  : 'text-red-700 border-red-200 hover:bg-red-50'
                              }`}
                            >
                              {isSuspended ? tr('Reactivate', 'Réactiver') : tr('Suspend user', 'Suspendre')}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: ORGANIZATIONS */}
        {tab === 'organizations' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200">
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Organization Verification & Governance', 'Vérification & Gouvernance des organisations')}
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {organizations.map((org) => (
                <div key={org.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-[#10233F]">{org.name}</span>
                      <StatusText
                        label={translateOrgStatus(org.verificationStatus)}
                        tone={
                          org.verificationStatus === 'demo_verified'
                            ? 'success'
                            : org.verificationStatus === 'rejected' || org.verificationStatus === 'suspended'
                            ? 'danger'
                            : 'warning'
                        }
                      />
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {org.accountType} · {org.country} ({org.jurisdictionCode}) · {tr('Primary currency:', 'Devise principale :')} {org.primaryCurrency}
                    </div>
                    {org.verificationNote && (
                      <div className="mt-1 text-xs text-slate-600">{tr('Decision note:', 'Note de décision :')} {org.verificationNote}</div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={orgNotes[org.id] ?? ''}
                      onChange={(e) => setOrgNotes((prev) => ({ ...prev, [org.id]: e.target.value }))}
                      placeholder={tr('Verification decision note...', 'Note de décision de vérification...')}
                      className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg w-52"
                    />
                    <button
                      type="button"
                      onClick={() => handleVerifyOrg(org.id, 'demo_verified')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#10233F] rounded-lg"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{tr('Verify', 'Vérifier')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyOrg(org.id, 'rejected')}
                      className="px-3 py-1.5 text-xs font-medium text-amber-800 border border-amber-200 rounded-lg hover:bg-amber-50"
                    >
                      {tr('Reject', 'Refuser')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyOrg(org.id, 'suspended')}
                      className="px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
                    >
                      {tr('Suspend', 'Suspendre')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: APPLICATIONS OVERSIGHT */}
        {tab === 'applications' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200">
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Financing Requests Oversight', 'Supervision des demandes de financement')}
              </h2>
            </div>
            <div className="divide-y divide-slate-100">
              {applications.map((app) => (
                <div key={app.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#10233F]">{app.id}</span>
                      <StatusText label={getStatusLabel(app.status, lang)} tone={getApplicationStatusTone(app.status)} />
                      {app.flaggedReason && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {tr('Flagged:', 'Signalé :')} {app.flaggedReason}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-slate-600">
                      {formatMoney(app.amount, app.currency, activeUser?.preferredLocale)} · {getFinancingTypeLabel(app.financingType, lang)} · {app.operatingCountry}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={flagReasons[app.id] ?? ''}
                      onChange={(e) => setFlagReasons((prev) => ({ ...prev, [app.id]: e.target.value }))}
                      placeholder={tr('Flag reason (compliance / docs)...', 'Motif du signalement (conformité / pièces)...')}
                      className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg w-56"
                    />
                    <button
                      type="button"
                      onClick={() => handleFlagApp(app.id, false)}
                      className="px-3 py-1.5 text-xs font-medium text-amber-800 border border-amber-200 rounded-lg hover:bg-amber-50"
                    >
                      {tr('Flag case', 'Signaler')}
                    </button>
                    {app.flaggedReason && (
                      <button
                        type="button"
                        onClick={() => handleFlagApp(app.id, true)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
                      >
                        {tr('Clear flag', 'Lever')}
                      </button>
                    )}
                    <Link
                      to={`/lender/applications/${app.id}`}
                      className="px-3 py-1.5 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50"
                    >
                      {tr('Inspect case', 'Inspecter')}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: CONTACT & EXPANSION INQUIRIES */}
        {tab === 'inquiries' && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="p-4 border-b border-slate-200">
                <h2 className="font-display text-base font-semibold text-[#10233F]">{tr('Public Contact Submissions', 'Messages reçus via le formulaire public')}</h2>
              </div>
              {inquiries.length === 0 ? (
                <div className="p-8 text-xs text-slate-500">
                  {tr('No contact inquiries recorded yet. Submissions from /contact appear here.', 'Aucune demande de contact enregistrée pour le moment. Les messages envoyés via /contact apparaissent ici.')}
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {inquiries.map((inq) => (
                    <div key={inq.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[#10233F]">{inq.subject || tr('Inquiry', 'Demande')}</span>
                          <StatusText
                            label={inq.status === 'resolved' ? tr('resolved', 'résolu') : tr('open', 'ouvert')}
                            tone={inq.status === 'resolved' ? 'success' : 'warning'}
                          />
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {inq.name} ({inq.email}) {inq.organization ? `· ${inq.organization}` : ''} ·{' '}
                          {formatLocalizedDateTime(inq.createdAt, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)}
                        </div>
                        <p className="mt-1.5 text-xs text-slate-700">{inq.message}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={async () => {
                            await apiRequest(`/api/admin/contact-inquiries/${inq.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ status: 'resolved' }),
                            });
                            toast(tr('Inquiry marked resolved.', 'Demande marquée comme résolue.'), 'success');
                          }}
                          className="px-3 py-1.5 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50"
                        >
                          {tr('Mark resolved', 'Marquer résolu')}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="p-4 border-b border-slate-200">
                <h2 className="font-display text-base font-semibold text-[#10233F]">
                  {tr('Investment Agency Enquiries (Prototype Log)', 'Demandes aux agences d’investissement (journal prototype)')}
                </h2>
              </div>
              {expansionEnquiries.length === 0 ? (
                <div className="p-8 text-xs text-slate-500">{tr('No investment agency enquiries logged yet.', 'Aucune demande d’implantation enregistrée pour le moment.')}</div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {expansionEnquiries.map((enq) => (
                    <div key={enq.id} className="p-4 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#10233F]">
                          {enq.contactName} ({enq.countryCode})
                        </span>
                        <StatusText label={enq.status.replace(/_/g, ' ')} tone="neutral" />
                      </div>
                      <div className="text-xs text-slate-500">
                        {enq.senderName} ({enq.senderEmail}) · {enq.companyName} ·{' '}
                        {formatLocalizedDateTime(enq.createdAt, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)}
                      </div>
                      <p className="text-xs text-slate-700">{enq.projectSummary}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: EXPANSION DATA & SOURCE VERIFICATION */}
        {tab === 'expansion' && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-[#10233F] flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#2563EB]" />
                  <span>{tr('Global Expansion Catalog & Verification Governance', 'Catalogue d’implantation internationale & Gouvernance des sources')}</span>
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {tr(
                    'Review statutory sources, flag outdated records, or mark candidate financial institutions as Verified once checked against official national registers.',
                    'Contrôlez les sources réglementaires, signalez les fiches obsolètes ou marquez les établissements financiers comme Vérifiés après contrôle sur les registres nationaux.'
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  id="admin-exp-entity-type"
                  name="expEntityType"
                  value={expEntityType}
                  onChange={(e) => setExpEntityType(e.target.value as ExpansionEntityFilter)}
                  className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                  aria-label={tr('Select expansion entity type', 'Sélectionner le type d’entité')}
                >
                  <option value="bank">{tr('Banks & Financial Institutions', 'Banques & Établissements financiers')} ({expCatalog?.banks.length ?? 56})</option>
                  <option value="country">{tr('Countries', 'Pays')} ({expCatalog?.countries.length ?? 12})</option>
                  <option value="incentive">{tr('Tax & Grant Incentives', 'Aides & Incitations fiscales')} ({expCatalog?.incentives.length ?? 0})</option>
                  <option value="rule">{tr('Investment Laws & Rules', 'Lois & Règles d’investissement')} ({expCatalog?.rules.length ?? 0})</option>
                  <option value="contact">{tr('Agencies & Contacts', 'Agences & Contacts')} ({expCatalog?.contacts.length ?? 0})</option>
                  <option value="source">{tr('Official Sources', 'Sources officielles')} ({expCatalog?.sources.length ?? 0})</option>
                </select>
                <input
                  id="admin-exp-search"
                  name="expSearch"
                  type="search"
                  aria-label={tr('Filter expansion records by name, country code, or authority', 'Filtrer les fiches d’implantation par nom, code pays ou autorité')}
                  value={expSearch}
                  onChange={(e) => setExpSearch(e.target.value)}
                  placeholder={tr('Filter by name, country code, or authority...', 'Filtrer par nom, code pays ou autorité...')}
                  className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg w-64"
                />
              </div>
            </div>

            {!expCatalog ? (
              <div className="p-8 text-xs text-slate-500">{tr('Loading Global Investment & Expansion catalog...', 'Chargement du catalogue d’implantation internationale...')}</div>
            ) : expansionRows.length === 0 ? (
              <div className="p-8 text-xs text-slate-500">{tr('No expansion records match your current filter.', 'Aucune fiche ne correspond au filtre sélectionné.')}</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {expansionRows.map((row) => {
                  const key = `${row.entityType}:${row.id}`;
                  const draft = expDrafts[key];
                  const currentStatus = draft?.verificationStatus ?? row.verificationStatus;
                  const currentUrl = draft?.officialSourceUrl ?? row.officialSourceUrl;
                  const currentNote = draft?.reviewerNote ?? '';
                  return (
                    <div key={key} className="p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-xs text-[#10233F]">{row.title}</span>
                          <StatusText
                            label={translateVerification(row.verificationStatus)}
                            tone={
                              row.verificationStatus === 'Verified'
                                ? 'success'
                                : row.verificationStatus === 'Outdated' || row.verificationStatus === 'Information Unavailable'
                                ? 'danger'
                                : 'warning'
                            }
                          />
                          <span className="text-[11px] font-mono text-slate-400">
                            {tr('Checked', 'Vérifié le')} {row.lastVerificationDate}
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-slate-500">{row.meta}</div>
                        {row.officialSourceUrl && (
                          <a
                            href={row.officialSourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#2563EB] hover:underline truncate max-w-full"
                          >
                            <span className="truncate">{row.officialSourceUrl}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          id={`exp-status-${row.entityType}-${row.id}`}
                          name={`expStatus_${row.entityType}_${row.id}`}
                          value={currentStatus}
                          onChange={(e) =>
                            setExpDrafts((prev) => ({
                              ...prev,
                              [key]: {
                                verificationStatus: e.target.value as VerificationStatus,
                                officialSourceUrl: currentUrl,
                                reviewerNote: currentNote,
                              },
                            }))
                          }
                          className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                          aria-label={tr(`Verification status for ${row.title}`, `Statut de vérification pour ${row.title}`)}
                        >
                          {VERIFICATION_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {translateVerification(opt)}
                            </option>
                          ))}
                        </select>
                        <input
                          id={`exp-url-${row.entityType}-${row.id}`}
                          name={`expUrl_${row.entityType}_${row.id}`}
                          type="url"
                          aria-label={tr(`Official register URL for ${row.title}`, `URL du registre officiel pour ${row.title}`)}
                          value={currentUrl}
                          onChange={(e) =>
                            setExpDrafts((prev) => ({
                              ...prev,
                              [key]: {
                                verificationStatus: currentStatus,
                                officialSourceUrl: e.target.value,
                                reviewerNote: currentNote,
                              },
                            }))
                          }
                          placeholder={tr('Official register URL...', 'URL du registre officiel...')}
                          className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg w-52"
                        />
                        <input
                          id={`exp-note-${row.entityType}-${row.id}`}
                          name={`expNote_${row.entityType}_${row.id}`}
                          type="text"
                          aria-label={tr(`Reviewer note for ${row.title}`, `Note de revue pour ${row.title}`)}
                          value={currentNote}
                          onChange={(e) =>
                            setExpDrafts((prev) => ({
                              ...prev,
                              [key]: {
                                verificationStatus: currentStatus,
                                officialSourceUrl: currentUrl,
                                reviewerNote: e.target.value,
                              },
                            }))
                          }
                          placeholder={tr('Reviewer note...', 'Note de revue...')}
                          className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg w-40"
                        />
                        <button
                          type="button"
                          disabled={savingExpKey === key}
                          onClick={() =>
                            handleSaveExpansionVerification(
                              row.entityType,
                              row.id,
                              row.verificationStatus,
                              row.officialSourceUrl
                            )
                          }
                          className="px-3 py-1.5 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-60"
                        >
                          {savingExpKey === key ? tr('Saving...', 'Enregistrement...') : tr('Save override', 'Enregistrer')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: REFERENCE DATA */}
        {tab === 'reference' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-base font-semibold text-[#10233F]">{tr('Configured Jurisdictions', 'Juridictions configurées')}</h2>
              <div className="divide-y divide-slate-100 text-xs">
                {(workspace?.jurisdictions ?? []).map((j) => (
                  <div key={j.code} className="py-2.5 flex justify-between">
                    <div>
                      <span className="font-semibold text-[#10233F]">{j.countryName} ({j.code})</span>
                      <div className="text-slate-500">{j.region} · {tr('Default currency:', 'Devise par défaut :')} {j.defaultCurrency}</div>
                    </div>
                    <span className="font-mono text-slate-600">{j.registrationIdLabel}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-base font-semibold text-[#10233F]">{tr('Supported ISO 4217 Currencies', 'Devises ISO 4217 prises en charge')}</h2>
              <div className="divide-y divide-slate-100 text-xs">
                {(workspace?.currencies ?? []).map((c) => (
                  <div key={c.code} className="py-2.5 flex justify-between">
                    <span className="font-semibold text-[#10233F]">{c.code} · {c.name} ({c.symbol})</span>
                    <span className="text-slate-500">{c.rateSourceLabel}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </PortalLayout>
  );
};
