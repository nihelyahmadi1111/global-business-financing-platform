import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Shield, SlidersHorizontal } from 'lucide-react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { DashboardGuideCard } from '../../components/guide/DashboardGuideCard.tsx';
import { DemoNoticeBanner, getApplicationStatusTone, StatusText } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { COMPANY_SIZE_LABELS_FR, INSTITUTION_TYPE_LABELS_FR } from '../../i18n/portalCopy.ts';
import { COMPANY_SIZE_LABELS } from '../../services/companyClassification.ts';
import { INSTITUTION_TYPE_LABELS } from '../../services/riskEngine.ts';
import { formatLocalizedDate, formatMoney, getFinancingTypeLabel, getStatusLabel } from '../../utils/localization.ts';

export const LenderDashboard: React.FC = () => {
  const { workspace, activeUser, activeOrg } = useWorkspace();
  const { lang, tr } = useLanguage();

  const grantedApps = (workspace?.applications ?? []).filter((a) => a.accessGrantedForViewer);
  const companies = workspace?.companies ?? [];
  const alerts = (workspace?.portfolioAlerts ?? []).filter((a) => a.status === 'open');
  const loans = workspace?.loans ?? [];
  const participations = workspace?.applicationParticipations ?? [];
  const riskEvaluations = workspace?.riskEvaluations ?? [];

  const instLabel = activeOrg?.institutionType
    ? (lang === 'fr'
        ? INSTITUTION_TYPE_LABELS_FR[activeOrg.institutionType] ?? INSTITUTION_TYPE_LABELS[activeOrg.institutionType]
        : INSTITUTION_TYPE_LABELS[activeOrg.institutionType])
    : tr('Financial Institution', 'Établissement financier');
  const getSizeLabel = (sz: string) =>
    lang === 'fr' ? (COMPANY_SIZE_LABELS_FR[sz] ?? COMPANY_SIZE_LABELS[sz as keyof typeof COMPANY_SIZE_LABELS] ?? sz) : (COMPANY_SIZE_LABELS[sz as keyof typeof COMPANY_SIZE_LABELS] ?? sz);
  const canManageMethodology =
    workspace?.actor.role === 'operations_admin' ||
    workspace?.actor.role === 'institution_admin' ||
    workspace?.actor.role === 'risk_officer';

  // Live counts from isolated institution participation status
  const countByStatus = (status: string) =>
    grantedApps.filter((a) => {
      const part = participations.find((p) => p.applicationId === a.id && p.bankOrgId === activeOrg?.id);
      return (part?.underwritingStatus || part?.reviewStatus || a.status) === status;
    }).length;

  const kpis = [
    { label: tr('Accessible Applications', 'Dossiers accessibles'), value: grantedApps.length, sub: tr('In active organization scope', 'Dans le périmètre de l’établissement') },
    {
      label: tr('Awaiting Review', 'En attente d’examen'),
      value: countByStatus('new') + countByStatus('under_review'),
      sub: tr('New or initial review', 'Nouveaux ou en revue initiale'),
    },
    { label: tr('Financial Analysis', 'Analyse financière'), value: countByStatus('financial_analysis'), sub: tr('In underwriting spread', 'En analyse des comptes') },
    { label: tr('Offers / Decision Stage', 'Offres / Décision'), value: countByStatus('offers_received') + countByStatus('awaiting_decision'), sub: tr('Active term sheets or IC', 'Offres ou comité crédit actifs') },
    { label: tr('Institution Risk Evaluations', 'Évaluations de risque'), value: riskEvaluations.length, sub: `${tr('Model:', 'Modèle :')} ${instLabel}` },
  ];

  const pipelineStages = [
    { stage: tr('New', 'Nouveau'), count: countByStatus('new'), to: '/lender/applications?status=new', isMonitoring: false },
    {
      stage: tr('Analysis', 'Analyse'),
      count: countByStatus('under_review') + countByStatus('financial_analysis'),
      to: '/lender/applications?status=financial_analysis',
      isMonitoring: false,
    },
    { stage: tr('Documents', 'Pièces'), count: countByStatus('documents_requested'), to: '/lender/applications?status=documents_requested', isMonitoring: false },
    {
      stage: tr('Offers & Decision', 'Offres & Décision'),
      count: countByStatus('offers_received') + countByStatus('awaiting_decision'),
      to: '/lender/applications?status=awaiting_decision',
      isMonitoring: false,
    },
    { stage: tr('Monitoring', 'Suivi'), count: loans.length, to: '/lender/portfolio', isMonitoring: true },
  ];

  return (
    <PortalLayout portalType="lender">
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-bold text-[#10233F]">
                {tr('Institution Underwriting Workspace', 'Espace d’instruction & octroi')}
              </h1>
              <StatusText label={instLabel} tone="info" />
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {activeOrg?.name} · {tr(
                'Isolated multi-currency underwriting queue, institution-specific risk scoring, and consent-scoped evaluations.',
                'File d’instruction multi-devises cloisonnée, notation de risque propre à l’établissement et accès sous consentement.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {canManageMethodology && (
              <Link
                to="/admin/methodology"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#10233F] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#9C7A3E]" />
                <span>{tr('Methodology Config', 'Méthodologie')}</span>
              </Link>
            )}
            <Link
              to="/lender/risk"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#10233F] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <Shield className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>{tr('Risk Workbench', 'Analyse des risques')}</span>
            </Link>
            <Link
              to="/lender/opportunities"
              className="px-3.5 py-2 text-xs font-medium text-[#10233F] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              {tr('Browse marketplace', 'Parcourir le marché')}
            </Link>
            <Link
              to="/lender/applications"
              className="px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] whitespace-nowrap"
            >
              {tr('Applications inbox', 'Dossiers reçus')}
            </Link>
          </div>
        </div>

        <DemoNoticeBanner
          text={tr(
            `Strict Multi-Institution Isolation Active: You are viewing only applications, internal notes, offers, and risk evaluations belonging to ${activeOrg?.name || 'your institution'} (${instLabel}). Cross-bank data is blocked server-side.`,
            `Cloisonnement strict actif : vous ne consultez que les demandes, notes internes, offres et évaluations de ${activeOrg?.name || 'votre établissement'} (${instLabel}). Les données des autres établissements sont bloquées côté serveur.`
          )}
        />

        {/* Bank Guided Navigation Card */}
        <DashboardGuideCard portalRole="lender" />

        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {kpis.map((kpi) => (
            <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs text-slate-500">{kpi.label}</div>
              <div className="mt-2 font-mono text-2xl font-bold text-[#10233F] tabular-nums">
                {kpi.value}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">{kpi.sub}</div>
            </div>
          ))}
        </div>

        {/* Pipeline Visualization */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <h2 className="font-display text-base font-semibold text-[#10233F]">{tr('Underwriting Pipeline', 'Pipeline d’instruction')}</h2>
            <span className="text-xs text-slate-500">{tr('Click any stage to filter inbox or portfolio', 'Cliquez sur une étape pour filtrer les dossiers ou le portefeuille')}</span>
          </div>
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-3">
            {pipelineStages.map((p, idx) => (
              <Link
                key={p.stage}
                to={p.to}
                className="p-4 rounded-lg border border-slate-200 bg-[#F6F8FB] hover:border-[#10233F] transition-colors"
              >
                <div className="text-[11px] font-mono text-[#9C7A3E]">0{idx + 1}. {p.stage}</div>
                <div className="mt-1.5 font-mono text-xl font-bold text-[#10233F] tabular-nums">{p.count}</div>
                <div className="mt-1 text-[11px] text-slate-500">
                  {p.isMonitoring ? tr('Monitored loans', 'Prêts suivis') : tr('Active cases', 'Dossiers actifs')}
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Active Work Queue */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-[#10233F]">{tr('Active Work Queue', 'File d’instruction active')}</h2>
              <p className="text-xs text-slate-500">
                {tr(
                  'Displays institution-isolated participation status, borrower SME size tier, and your institution’s latest risk score.',
                  'Affiche le statut propre à votre établissement, la catégorie PME de l’emprunteur et votre dernière notation de risque.'
                )}
              </p>
            </div>
            <Link to="/lender/applications" className="text-xs font-medium text-[#10233F] hover:underline">
              {tr('Open full inbox', 'Voir tous les dossiers')}
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F8FB] text-xs font-medium text-slate-600">
                  <th className="py-3 px-4">{tr('Application / Company', 'Dossier / Entreprise')}</th>
                  <th className="py-3 px-4 text-right">{tr('Amount', 'Montant')}</th>
                  <th className="py-3 px-4">{tr('Purpose & Sector', 'Objet & Secteur')}</th>
                  <th className="py-3 px-4">{tr('Institution Risk', 'Risque établissement')}</th>
                  <th className="py-3 px-4">{tr('Bank Status', 'Statut banque')}</th>
                  <th className="py-3 px-4">{tr('Officer', 'Analyste')}</th>
                  <th className="py-3 px-4">{tr('Updated', 'Mis à jour')}</th>
                  <th className="py-3 px-4 text-right">{tr('Action', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {grantedApps.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 px-4 text-center text-xs text-slate-500">
                      {tr(
                        'No direct or granted financing applications in this institution’s queue yet. Browse the open marketplace to request confidential access.',
                        'Aucune demande directe ou autorisée dans la file de cet établissement. Parcourez le marché pour demander un accès confidentiel.'
                      )}
                    </td>
                  </tr>
                ) : (
                  grantedApps.map((app) => {
                    const company = companies.find((c) => c.id === app.companyId);
                    const part = participations.find((p) => p.applicationId === app.id && p.bankOrgId === activeOrg?.id);
                    const evalRec = riskEvaluations.find(
                      (r) => r.applicationId === app.id && r.institutionOrgId === activeOrg?.id
                    );
                    const bankReviewStatus = part?.underwritingStatus || part?.reviewStatus || app.status;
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
                          <div className="text-[11px] text-slate-500">
                            {company ? getSizeLabel(company.companySize) : getSizeLabel(app.publicTeaser.companySize)} · {app.operatingCountry}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#10233F] whitespace-nowrap">
                          {formatMoney(app.amount, app.currency, activeUser?.preferredLocale)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-xs font-medium text-[#10233F]">
                            {getFinancingTypeLabel(app.financingType, lang)}
                          </div>
                          <div className="text-xs text-slate-500 line-clamp-1">
                            {app.publicTeaser.sector} · {app.purpose}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs">
                          {evalRec ? (
                            <div>
                              <span className="font-mono font-semibold text-[#10233F] tabular-nums">
                                {evalRec.overallScore !== null ? `${evalRec.overallScore}/100` : tr('Data Feed', 'Flux données')}
                              </span>
                              <div className="text-[11px] text-slate-500">{evalRec.riskClass}</div>
                            </div>
                          ) : (
                            <span className="text-slate-400">{tr('Not evaluated', 'Non évalué')}</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <StatusText
                            label={getStatusLabel(bankReviewStatus, lang)}
                            tone={getApplicationStatusTone(bankReviewStatus)}
                          />
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {part?.assignedOfficerName || app.assignedOfficerName || tr('Unassigned', 'Non assigné')}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {formatLocalizedDate(app.updatedAt, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <Link
                            to={`/lender/applications/${app.id}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#10233F] hover:text-[#9C7A3E]"
                          >
                            <span>{tr('Open case', 'Ouvrir')}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Portfolio Alerts Strip */}
        {alerts.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-amber-700">{tr('Early-Warning Portfolio Alert (Demo)', 'Alerte précoce portefeuille (Démo)')}</div>
              <div className="mt-1 text-sm font-semibold text-[#10233F]">
                {alerts[0].entityName} · {alerts[0].metricValueLabel} ({alerts[0].currency})
              </div>
              <div className="text-xs text-slate-600">{alerts[0].notes}</div>
            </div>
            <Link
              to="/lender/portfolio"
              className="px-4 py-2 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50 shrink-0"
            >
              {tr('Review in Portfolio', 'Voir dans le portefeuille')}
            </Link>
          </div>
        )}
      </div>
    </PortalLayout>
  );
};
