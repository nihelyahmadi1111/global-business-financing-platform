import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Compass,
  FileSpreadsheet,
  FolderKanban,
  Lock,
  MessageSquare,
  Send,
  Shield,
  Users,
} from 'lucide-react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { DemoNoticeBanner, StatusText } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { computeFinancialYearSummary } from '../../services/diagnosticEngine.ts';
import { ADVISORY_PURPOSE_LABELS } from '../../services/advisoryEngine.ts';
import { formatLocalizedDateTime, formatMoney } from '../../utils/localization.ts';

type PartnerTab = 'clients' | 'advisory' | 'services';

export const PartnerWorkspacePage: React.FC = () => {
  const { workspace, activeOrg, activeUser, apiRequest, toast } = useWorkspace();
  const { lang, tr } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const paramTab = searchParams.get('tab') as PartnerTab | null;
  const [tab, setTab] = useState<PartnerTab>(
    paramTab && ['clients', 'advisory', 'services'].includes(paramTab) ? paramTab : 'clients'
  );

  const companies = workspace?.companies ?? [];
  const authorizations = workspace?.collaboratorAuthorizations ?? [];
  const financialYears = workspace?.financialYears ?? [];
  const businessPlans = workspace?.businessPlans ?? [];
  const advisoryCases = workspace?.advisoryCases ?? [];
  const documents = workspace?.documents ?? [];

  const [selectedAdvisoryId, setSelectedAdvisoryId] = useState<string>(advisoryCases[0]?.id ?? '');
  const activeAdvisory =
    advisoryCases.find((ac) => ac.id === selectedAdvisoryId) ?? advisoryCases[0] ?? null;

  const [noteBody, setNoteBody] = useState('');
  const [recSummary, setRecSummary] = useState('');
  const [recStrength, setRecStrength] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [savingRec, setSavingRec] = useState(false);

  // US-52 & US-51: CPA Outbound Client Invite & Readiness Certification State
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteCompanyName, setInviteCompanyName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteCurrency, setInviteCurrency] = useState('CHF');
  const [issuedInviteToken, setIssuedInviteToken] = useState<string | null>(null);

  const handleIssueClientInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ invite: { token: string; clientCompanyName: string } }>(
        '/api/partner/client-invites',
        {
          method: 'POST',
          body: JSON.stringify({
            clientCompanyName: inviteCompanyName,
            clientEmail: inviteEmail,
            currency: inviteCurrency,
          }),
        }
      );
      setIssuedInviteToken(res.invite.token);
      toast(
        tr(
          `Single-use 72h client invitation generated for ${res.invite.clientCompanyName}.`,
          `Invitation client à usage unique (72h) générée pour ${res.invite.clientCompanyName}.`
        ),
        'success'
      );
    } catch {
      // handled
    }
  };

  const handleCompleteCpaCertification = async () => {
    try {
      await apiRequest('/api/training/cpa-certification', {
        method: 'POST',
        body: JSON.stringify({ directoryOptIn: true, quizScorePct: 100 }),
      });
      toast(
        tr(
          'Certified Financing Readiness Partner badge activated on your practice.',
          'Badge Partenaire Certifié Préparation Financement activé pour votre cabinet.'
        ),
        'success'
      );
    } catch {
      // handled
    }
  };

  const handleSelectTab = (next: PartnerTab) => {
    setTab(next);
    setSearchParams({ tab: next });
  };

  const clientRows = useMemo(() => {
    return companies.map((company) => {
      const auth = authorizations.find(
        (a) => a.companyId === company.id && (a.partnerOrgId === activeOrg?.id || a.status === 'active')
      );
      const companyFys = financialYears
        .filter((fy) => fy.companyId === company.id)
        .sort((a, b) => b.fiscalYear - a.fiscalYear);
      const latestFy = companyFys[0] ?? null;
      const latestSummary = latestFy ? computeFinancialYearSummary(latestFy) : null;
      const plan = businessPlans.find((bp) => bp.companyId === company.id) ?? null;
      const docCount = documents.filter((d) => d.organizationId === company.organizationId).length;
      const advCount = advisoryCases.filter((ac) => ac.companyId === company.id).length;
      return {
        company,
        auth,
        latestFy,
        latestSummary,
        plan,
        docCount,
        advCount,
      };
    });
  }, [companies, authorizations, activeOrg?.id, financialYears, businessPlans, documents, advisoryCases]);

  const handleSendConsultationNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAdvisory || !noteBody.trim()) return;
    setSavingNote(true);
    try {
      await apiRequest(`/api/advisory/${activeAdvisory.id}/communications`, {
        method: 'POST',
        body: JSON.stringify({ body: noteBody.trim() }),
      });
      setNoteBody('');
      toast(
        tr('Consultation note added to client advisory file.', 'Note de conseil ajoutée au dossier client.'),
        'success'
      );
    } catch {
      // handled
    } finally {
      setSavingNote(false);
    }
  };

  const handleSaveAdvisorRecommendation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAdvisory || !recSummary.trim()) return;
    setSavingRec(true);
    try {
      await apiRequest(`/api/advisory/${activeAdvisory.id}/advisor-review`, {
        method: 'PATCH',
        body: JSON.stringify({
          advisorStatus: 'advisor_assigned',
          status: 'in_preparation',
          recommendationTitle: recSummary.trim(),
          recommendationRationale:
            recStrength.trim() ||
            tr(
              'Prepared with authorized financial advisor based on company diagnostic and capital structure.',
              'Préparé avec le conseiller financier habilité à partir du diagnostic et de la structure financière.'
            ),
        }),
      });
      setRecSummary('');
      setRecStrength('');
      toast(
        tr('Advisor recommendation recorded on dossier.', 'Recommandation conseil enregistrée sur le dossier.'),
        'success'
      );
    } catch {
      // handled
    } finally {
      setSavingRec(false);
    }
  };

  const pendingAdvisorRequests = advisoryCases.filter(
    (ac) => ac.advisorStatus === 'pending_assignment' || ac.status === 'advisor_requested'
  ).length;

  return (
    <PortalLayout portalType="partner">
      <div className="space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#A07F4F]">
              {tr('Advisor & Expert Portal', 'Espace Conseils & Experts')}
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#10233F]">
              {activeOrg?.name || tr('Advisory Practice Hub', 'Espace cabinet & accompagnement')}
            </h1>
            <p className="mt-1 text-sm text-slate-600 max-w-2xl">
              {tr(
                'Manage authorized client mandates, prepare multi-year financial diagnostics and Business Plans, review Financing Advisory dossiers, and coordinate due diligence.',
                'Pilotez vos mandats clients autorisés, préparez diagnostics financiers et Business Plans, suivez les dossiers Conseil en financement et la due diligence.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                setIssuedInviteToken(null);
                setInviteModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#9C7A3E] rounded-lg hover:bg-[#876832]"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{tr('Invite Client Company', 'Inviter une entreprise cliente')}</span>
            </button>
            {activeOrg?.certifiedReadinessPartner ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{tr('Certified Readiness Partner', 'Partenaire Certifié')}</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={handleCompleteCpaCertification}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#10233F] bg-[#FAF8F3] border border-[#D6B178] rounded-lg hover:border-[#10233F]"
              >
                <Shield className="w-3.5 h-3.5 text-[#9C7A3E]" />
                <span>{tr('Earn Certified Partner Badge', 'Obtenir la certification cabinet')}</span>
              </button>
            )}
            <Link
              to="/business/diagnostic"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
            >
              <Activity className="w-3.5 h-3.5" />
              <span>{tr('Client Diagnostic Editor', 'Éditeur Diagnostic')}</span>
            </Link>
            <Link
              to="/business/business-plan"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#10233F] bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{tr('Business Plan & SWOT', 'Business Plan & SWOT')}</span>
            </Link>
          </div>
        </div>

        {inviteModalOpen && (
          <div className="bg-white border-2 border-[#B89555] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[#10233F]">
                {tr('Provision Client SME Workspace (72h Single-Use Magic Link)', 'Préparer un espace client PME (lien sécurisé 72h à usage unique)')}
              </h2>
              <button
                type="button"
                onClick={() => setInviteModalOpen(false)}
                className="text-xs text-slate-500 hover:text-[#10233F]"
              >
                {tr('Close', 'Fermer')}
              </button>
            </div>
            <form onSubmit={handleIssueClientInvite} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <div>
                <label htmlFor="cpa-inv-company" className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Client Legal Name', 'Raison sociale client')}
                </label>
                <input
                  id="cpa-inv-company"
                  name="clientCompanyName"
                  type="text"
                  required
                  value={inviteCompanyName}
                  onChange={(e) => setInviteCompanyName(e.target.value)}
                  placeholder="Horlogerie Jura SA"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="cpa-inv-email" className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Owner / CFO Email', 'E-mail dirigeant / DAF')}
                </label>
                <input
                  id="cpa-inv-email"
                  name="clientEmail"
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="ceo@client.ch"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="cpa-inv-currency" className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Reporting Currency (ISO 4217)', 'Devise comptable (ISO 4217)')}
                </label>
                <select
                  id="cpa-inv-currency"
                  name="currency"
                  value={inviteCurrency}
                  onChange={(e) => setInviteCurrency(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="CHF">CHF</option>
                  <option value="EUR">EUR</option>
                  <option value="USD">USD</option>
                  <option value="GBP">GBP</option>
                  <option value="CAD">CAD</option>
                  <option value="TND">TND</option>
                </select>
              </div>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
              >
                {tr('Generate Invite Link', 'Générer l’invitation')}
              </button>
            </form>
            {issuedInviteToken && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-mono">
                {tr('Single-use claim token:', 'Jeton d’activation unique :')} {issuedInviteToken}
              </div>
            )}
          </div>
        )}

        <DemoNoticeBanner
          text={tr(
            'Access control enforced: Advisors and accountants view only client companies with active CollaboratorAuthorization grants. Confidential bank credit decisions and private lender offers remain hidden unless explicitly consented.',
            'Contrôle d’accès strict : les conseillers et experts-comptables accèdent uniquement aux sociétés disposant d’un mandat actif. Les décisions bancaires confidentielles et offres privées restent masquées sans consentement explicite.'
          )}
        />

        {/* KPI Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">{tr('Authorized Client Companies', 'Entreprises clientes habilitées')}</div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#10233F] tabular-nums">{companies.length}</div>
            <div className="mt-1 text-[11px] text-slate-500">
              {tr('Scoped via active mandates', 'Périmètre sous mandat actif')}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">{tr('Financing Advisory Dossiers', 'Dossiers Conseil financement')}</div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#10233F] tabular-nums">{advisoryCases.length}</div>
            <div className="mt-1 text-[11px] text-slate-500">
              {pendingAdvisorRequests} {tr('awaiting advisor review', 'en attente de revue')}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">{tr('Client Financial Years Filed', 'Exercices financiers saisis')}</div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#10233F] tabular-nums">{financialYears.length}</div>
            <div className="mt-1 text-[11px] text-slate-500">
              {tr('Multi-year diagnostic records', 'États pluriannuels disponibles')}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-xs text-slate-500">{tr('Shared Client Documents', 'Documents clients partagés')}</div>
            <div className="mt-1 font-mono text-2xl font-bold text-[#10233F] tabular-nums">{documents.length}</div>
            <div className="mt-1 text-[11px] text-slate-500">
              {tr('Accessible in Document Centre', 'Consultables dans le Centre documentaire')}
            </div>
          </div>
        </div>

        {/* Workspace Navigation Tabs */}
        <div className="border-b border-slate-200 flex overflow-x-auto gap-6 bg-white px-5 rounded-t-xl border-x border-t">
          {(
            [
              ['clients', tr('Authorized Clients & Mandates', 'Clients autorisés & Mandats'), Users],
              ['advisory', tr('Financing Advisory Dossiers', 'Dossiers Conseil en financement'), Compass],
              ['services', tr('Practice Profile & Advisory Tools', 'Profil cabinet & Outils'), Building2],
            ] as const
          ).map(([key, label, Icon]) => {
            const active = tab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectTab(key)}
                className={`py-3.5 text-xs sm:text-sm font-medium whitespace-nowrap border-b-2 transition-colors inline-flex items-center gap-2 ${
                  active
                    ? 'border-[#10233F] text-[#10233F] font-semibold'
                    : 'border-transparent text-slate-500 hover:text-[#10233F]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: AUTHORIZED CLIENTS & PERMISSIONS */}
        {tab === 'clients' && (
          <div className="space-y-4">
            {clientRows.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-2">
                <Users className="w-8 h-8 text-slate-400 mx-auto" />
                <div className="text-sm font-semibold text-[#10233F]">
                  {tr('No active client mandates assigned yet', 'Aucun mandat client actif attribué pour le moment')}
                </div>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  {tr(
                    'Client businesses grant collaborator access from their Company Profile page. Once granted, their diagnostics, business plans, and shared documents appear here.',
                    'Les entreprises accordent l’habilitation depuis leur page Profil entreprise. Leurs diagnostics, business plans et documents partagés apparaîtront ici.'
                  )}
                </p>
              </div>
            ) : (
              clientRows.map(({ company, auth, latestFy, latestSummary, plan, docCount, advCount }) => {
                const dscrInd = latestSummary?.indicators.find((i) => i.key === 'dscr');
                return (
                  <div key={company.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-slate-100 pb-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h2 className="font-display text-lg font-bold text-[#10233F]">{company.legalName}</h2>
                          <StatusText
                            label={auth?.status === 'active' ? tr('Active Mandate', 'Mandat actif') : tr('Scoped Access', 'Accès autorisé')}
                            tone="success"
                          />
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          {company.country} · {company.sector} · {tr('Reg:', 'Imm. :')} {company.registrationIdentifier} · {tr('Scope:', 'Périmètre :')}{' '}
                          <span className="font-medium text-[#10233F]">{auth?.partnerType?.replace(/_/g, ' ') || tr('Financial & Advisory', 'Financier & Conseil')}</span>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Link
                          to={`/business/diagnostic?companyId=${company.id}`}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                        >
                          {tr('Open Financial Diagnostic', 'Ouvrir Diagnostic')}
                        </Link>
                        <Link
                          to="/business/business-plan"
                          className="px-3 py-1.5 text-xs font-semibold text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50"
                        >
                          {tr('Business Plan', 'Business Plan')}
                        </Link>
                        <Link
                          to="/documents"
                          className="px-3 py-1.5 text-xs font-semibold text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50"
                        >
                          {tr('Documents', 'Documents')} ({docCount})
                        </Link>
                      </div>
                    </div>

                    {/* Permission Matrix + Key Diagnostic Snapshot */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                      <div className="lg:col-span-5 bg-[#F6F8FB] border border-slate-200 rounded-lg p-4 space-y-2">
                        <div className="text-xs font-semibold text-[#10233F]">
                          {tr('Granted Collaborator Permissions', 'Droits accordés par l’entreprise')}
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs">
                          <div className="flex items-center gap-1.5 text-slate-700">
                            <CheckCircle2 className={`w-3.5 h-3.5 ${auth?.canEditFinancials ? 'text-emerald-700' : 'text-slate-300'}`} />
                            <span>{tr('Edit financials', 'Éditer états financiers')}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-slate-700">
                            <CheckCircle2 className={`w-3.5 h-3.5 ${auth?.canEditBusinessPlan ? 'text-emerald-700' : 'text-slate-300'}`} />
                            <span>{tr('Edit Business Plan', 'Éditer Business Plan')}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-slate-700">
                            <CheckCircle2 className={`w-3.5 h-3.5 ${auth?.canAccessConfidentialDocs ? 'text-emerald-700' : 'text-slate-300'}`} />
                            <span>{tr('View confidential docs', 'Voir pièces confidentielles')}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-slate-500">
                            <Lock className="w-3.5 h-3.5 text-amber-700" />
                            <span>
                              {auth?.canAccessFinancingDecisions
                                ? tr('Bank decisions consented', 'Décisions banques autorisées')
                                : tr('Bank decisions restricted', 'Décisions banques restreintes')}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div className="p-3.5 rounded-lg border border-slate-200 bg-white">
                          <div className="text-slate-500">{tr('Latest Fiscal Year', 'Dernier exercice')}</div>
                          <div className="mt-1 font-mono font-bold text-[#10233F]">
                            {latestFy ? latestFy.label : tr('Not filed', 'Non saisi')}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {latestSummary?.balanceSheetBalanced === true
                              ? tr('Balance sheet balanced', 'Bilan équilibré')
                              : tr('Check statements', 'À compléter')}
                          </div>
                        </div>
                        <div className="p-3.5 rounded-lg border border-slate-200 bg-white">
                          <div className="text-slate-500">{tr('Revenue / EBITDA', 'CA / EBITDA')}</div>
                          <div className="mt-1 font-mono font-bold text-[#10233F] tabular-nums">
                            {latestFy
                              ? formatMoney(latestFy.revenue, latestFy.currency, activeUser?.preferredLocale)
                              : '—'}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500 font-mono">
                            {latestSummary?.ebitda !== null && latestSummary?.ebitda !== undefined && latestFy
                              ? `EBITDA ${formatMoney(latestSummary.ebitda, latestFy.currency, activeUser?.preferredLocale)}`
                              : '—'}
                          </div>
                        </div>
                        <div className="p-3.5 rounded-lg border border-slate-200 bg-white">
                          <div className="text-slate-500">DSCR</div>
                          <div className="mt-1 font-mono font-bold text-[#10233F]">
                            {dscrInd?.formatted ?? '—'}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {tr('Advisory files:', 'Dossiers conseil :')} {advCount}
                          </div>
                        </div>
                        <div className="p-3.5 rounded-lg border border-slate-200 bg-white">
                          <div className="text-slate-500">{tr('Business Plan', 'Business Plan')}</div>
                          <div className="mt-1 font-mono font-bold text-[#10233F]">
                            {plan ? `${plan.completionPct}%` : '0%'}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {plan ? `${tr('Version', 'Version')} v${plan.version}` : tr('Not started', 'Non démarré')}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: FINANCING ADVISORY DOSSIERS */}
        {tab === 'advisory' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 space-y-3">
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="text-xs font-semibold text-[#10233F]">
                  {tr('Client Advisory Dossiers', 'Dossiers Conseil clients')} ({advisoryCases.length})
                </div>
                {advisoryCases.length === 0 ? (
                  <div className="text-xs text-slate-500 py-4">
                    {tr(
                      'No advisory dossiers available for your authorized clients yet.',
                      'Aucun dossier Conseil en financement n’est encore associé à vos clients habilités.'
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {advisoryCases.map((ac) => {
                      const active = ac.id === activeAdvisory?.id;
                      const purposeLabel =
                        ADVISORY_PURPOSE_LABELS[ac.questionnaire.financingPurpose]?.[lang] ??
                        ac.questionnaire.financingPurpose;
                      return (
                        <button
                          key={ac.id}
                          type="button"
                          onClick={() => setSelectedAdvisoryId(ac.id)}
                          className={`w-full text-left p-3 rounded-lg border transition-colors ${
                            active
                              ? 'bg-[#FAF8F3] border-[#10233F]'
                              : 'bg-white border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#10233F] truncate">
                              {ac.questionnaire.companyName}
                            </span>
                            <span className="font-mono text-[11px] text-slate-500">{ac.id}</span>
                          </div>
                          <div className="mt-1 text-[11px] text-slate-600 truncate">{purposeLabel}</div>
                          <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono text-[#10233F]">
                            <span>
                              {formatMoney(ac.questionnaire.requiredAmount, ac.questionnaire.currency)}
                            </span>
                            <span className="font-sans text-slate-500">{ac.advisorStatus.replace(/_/g, ' ')}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-8 space-y-6">
              {!activeAdvisory ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
                  {tr('Select an advisory dossier to review client readiness and add guidance.', 'Sélectionnez un dossier Conseil pour examiner la préparation et ajouter des recommandations.')}
                </div>
              ) : (
                <>
                  <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                      <div>
                        <div className="text-xs font-mono text-slate-500">{activeAdvisory.id}</div>
                        <h2 className="font-display text-lg font-bold text-[#10233F]">
                          {activeAdvisory.questionnaire.companyName} —{' '}
                          {ADVISORY_PURPOSE_LABELS[activeAdvisory.questionnaire.financingPurpose]?.[lang]}
                        </h2>
                        <div className="mt-1 text-xs text-slate-500">
                          {activeAdvisory.questionnaire.country} · {activeAdvisory.questionnaire.industry} ·{' '}
                          {formatMoney(activeAdvisory.questionnaire.requiredAmount, activeAdvisory.questionnaire.currency)} /{' '}
                          {activeAdvisory.questionnaire.desiredDurationMonths} {tr('months', 'mois')}
                        </div>
                      </div>
                      <StatusText label={activeAdvisory.status.replace(/_/g, ' ')} tone="info" />
                    </div>

                    <div className="p-4 rounded-lg bg-[#FAF8F3] border border-[#E4DED2] text-xs text-[#10233F] leading-relaxed">
                      <div className="font-semibold mb-1">
                        {tr('Preliminary Repayment Capacity Assessment', 'Évaluation préliminaire de capacité de remboursement')}
                      </div>
                      <p>
                        {lang === 'fr'
                          ? activeAdvisory.assessment.repaymentCapacitySummary_fr
                          : activeAdvisory.assessment.repaymentCapacitySummary_en}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200">
                        <div className="text-slate-500">{tr('Diagnostic Revenue', 'CA diagnostic')}</div>
                        <div className="mt-1 font-mono font-bold text-[#10233F]">
                          {activeAdvisory.assessment.diagnosticRevenue !== null && activeAdvisory.assessment.diagnosticRevenue !== undefined
                            ? formatMoney(activeAdvisory.assessment.diagnosticRevenue, activeAdvisory.questionnaire.currency)
                            : '—'}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200">
                        <div className="text-slate-500">EBITDA</div>
                        <div className="mt-1 font-mono font-bold text-[#10233F]">
                          {activeAdvisory.assessment.diagnosticEbitda !== null && activeAdvisory.assessment.diagnosticEbitda !== undefined
                            ? formatMoney(activeAdvisory.assessment.diagnosticEbitda, activeAdvisory.questionnaire.currency)
                            : '—'}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200">
                        <div className="text-slate-500">DSCR</div>
                        <div className="mt-1 font-mono font-bold text-[#10233F]">
                          {activeAdvisory.assessment.diagnosticDscr !== null && activeAdvisory.assessment.diagnosticDscr !== undefined
                            ? `${activeAdvisory.assessment.diagnosticDscr.toFixed(2)}x`
                            : '—'}
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200">
                        <div className="text-slate-500">{tr('Financial Autonomy', 'Autonomie financière')}</div>
                        <div className="mt-1 font-mono font-bold text-[#10233F]">
                          {activeAdvisory.assessment.diagnosticEquityToAssetsPct !== null &&
                          activeAdvisory.assessment.diagnosticEquityToAssetsPct !== undefined
                            ? `${activeAdvisory.assessment.diagnosticEquityToAssetsPct.toFixed(1)}%`
                            : '—'}
                        </div>
                      </div>
                    </div>

                    {activeAdvisory.recommendations.length > 0 && (
                      <div className="space-y-2 pt-2">
                        <div className="text-xs font-semibold text-[#10233F]">
                          {tr('Recorded Advisor Recommendations', 'Recommandations conseil enregistrées')}
                        </div>
                        {activeAdvisory.recommendations.map((rec) => (
                          <div key={rec.id} className="p-3 rounded-lg border border-slate-200 bg-white text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#10233F]">{rec.title}</span>
                              <span className="text-[11px] text-slate-500">{rec.authorName}</span>
                            </div>
                            <div className="mt-0.5 text-slate-600">{rec.body}</div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Add Advisor Recommendation */}
                    <form onSubmit={handleSaveAdvisorRecommendation} className="pt-3 border-t border-slate-100 space-y-3">
                      <div className="text-xs font-semibold text-[#10233F]">
                        {tr('Add Structured Structuring Recommendation', 'Ajouter une recommandation de structuration')}
                      </div>
                      <input
                        type="text"
                        value={recSummary}
                        onChange={(e) => setRecSummary(e.target.value)}
                        placeholder={tr(
                          'e.g. Pair 5-year equipment leasing with public SME guarantee coverage',
                          'ex. Coupler crédit-bail 5 ans et contre-garantie publique PME'
                        )}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                      />
                      <textarea
                        rows={2}
                        value={recStrength}
                        onChange={(e) => setRecStrength(e.target.value)}
                        placeholder={tr(
                          'Rationale & supporting diagnostic justification...',
                          'Justification technique et points d’appui issus du diagnostic...'
                        )}
                        className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                      />
                      <button
                        type="submit"
                        disabled={savingRec || !recSummary.trim()}
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
                      >
                        {savingRec
                          ? tr('Saving...', 'Enregistrement...')
                          : tr('Save Advisor Recommendation', 'Enregistrer la recommandation')}
                      </button>
                    </form>
                  </div>

                  {/* Consultation Communications */}
                  <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#10233F]">
                      <MessageSquare className="w-4 h-4 text-[#A07F4F]" />
                      <span>{tr('Advisor–Client Consultation Log', 'Journal d’échanges Conseiller–Client')}</span>
                    </div>
                    <div className="space-y-2.5 max-h-60 overflow-y-auto">
                      {activeAdvisory.communications.length === 0 ? (
                        <div className="text-xs text-slate-500">
                          {tr('No consultation messages yet.', 'Aucun message de consultation pour le moment.')}
                        </div>
                      ) : (
                        activeAdvisory.communications.map((msg) => (
                          <div key={msg.id} className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#10233F]">
                                {msg.senderName} ({msg.senderRole})
                              </span>
                              <span className="text-[11px] text-slate-500">
                                {formatLocalizedDateTime(msg.createdAt, activeUser?.preferredDateFormat)}
                              </span>
                            </div>
                            <p className="mt-1 text-slate-700">{msg.body}</p>
                          </div>
                        ))
                      )}
                    </div>
                    <form onSubmit={handleSendConsultationNote} className="flex gap-2">
                      <input
                        type="text"
                        value={noteBody}
                        onChange={(e) => setNoteBody(e.target.value)}
                        placeholder={tr('Write consultation note or next-step guidance...', 'Rédiger une note de conseil ou prochaine étape...')}
                        className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                      />
                      <button
                        type="submit"
                        disabled={savingNote || !noteBody.trim()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{tr('Send', 'Envoyer')}</span>
                      </button>
                    </form>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: PRACTICE PROFILE & ADVISORY TOOLS */}
        {tab === 'services' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#10233F]">
                <Building2 className="w-4 h-4 text-[#A07F4F]" />
                <span>{tr('Practice Organization', 'Profil du cabinet')}</span>
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                <div><strong>{activeOrg?.name}</strong></div>
                <div>{activeOrg?.country} · {activeOrg?.partnerSubcategory || tr('Advisory & Accounting', 'Conseil & Expertise comptable')}</div>
                <div>{tr('Verification:', 'Vérification :')} {activeOrg?.verificationStatus || 'verified'}</div>
              </div>
              <Link to="/settings" className="inline-flex items-center gap-1 text-xs font-semibold text-[#10233F] underline pt-2">
                <span>{tr('Manage account & notification settings', 'Gérer les paramètres du compte')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <Link
              to="/business/financing/browse"
              className="bg-white border border-slate-200 rounded-xl p-5 hover:border-[#10233F] transition-colors space-y-2"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[#10233F]">
                <Compass className="w-4 h-4 text-[#A07F4F]" />
                <span>{tr('26 Financing Mechanisms', '26 Mécanismes de financement')}</span>
              </div>
              <p className="text-xs text-slate-600">
                {tr('Compare debt, leasing, factoring, trade finance, and quasi-equity structures across jurisdictions.', 'Comparez dette, crédit-bail, affacturage, commerce international et quasi-fonds propres.')}
              </p>
            </Link>

            <Link
              to="/guarantees/finder"
              className="bg-white border border-slate-200 rounded-xl p-5 hover:border-[#10233F] transition-colors space-y-2"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[#10233F]">
                <Shield className="w-4 h-4 text-[#A07F4F]" />
                <span>{tr('Credit Guarantees & Trade Protection', 'Garanties de crédit & Assurance')}</span>
              </div>
              <p className="text-xs text-slate-600">
                {tr('Screen public guarantee programmes and trade credit coverage options for client facilities.', 'Identifiez les programmes de garanties publiques et couvertures export pour vos clients.')}
              </p>
            </Link>

            <Link
              to="/growth?intent=due-diligence"
              className="bg-white border border-slate-200 rounded-xl p-5 hover:border-[#10233F] transition-colors space-y-2"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[#10233F]">
                <FolderKanban className="w-4 h-4 text-[#A07F4F]" />
                <span>{tr('Valuation & Due Diligence Hub', 'Valorisation & Due Diligence')}</span>
              </div>
              <p className="text-xs text-slate-600">
                {tr('Prepare M&A, business valuation, and international expansion readiness with clients.', 'Préparez valorisation, cession/reprise et développement international avec vos clients.')}
              </p>
            </Link>

            <Link
              to="/documents"
              className="bg-white border border-slate-200 rounded-xl p-5 hover:border-[#10233F] transition-colors space-y-2"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[#10233F]">
                <FileSpreadsheet className="w-4 h-4 text-[#A07F4F]" />
                <span>{tr('Shared Document Centre', 'Centre documentaire partagé')}</span>
              </div>
              <p className="text-xs text-slate-600">
                {tr('Review uploaded tax filings, financial statements, and due diligence evidence.', 'Consultez liasses fiscales, bilans et justificatifs déposés par vos clients.')}
              </p>
            </Link>

            <Link
              to="/resources?tab=tools"
              className="bg-white border border-slate-200 rounded-xl p-5 hover:border-[#10233F] transition-colors space-y-2"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[#10233F]">
                <Activity className="w-4 h-4 text-[#A07F4F]" />
                <span>{tr('Knowledge Centre & Calculators', 'Centre de connaissances & Calculateurs')}</span>
              </div>
              <p className="text-xs text-slate-600">
                {tr('Run WCR, loan amortization, investment ROI/NPV/IRR, and 6-month cash flow simulations.', 'Simulez BFR, amortissement d’emprunt, ROI/VAN/TRI et plan de trésorerie.')}
              </p>
            </Link>
          </div>
        )}
      </div>
    </PortalLayout>
  );
};
