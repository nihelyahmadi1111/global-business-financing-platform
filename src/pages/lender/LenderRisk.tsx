import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Calculator,
  FileText,
  Info,
  Layers,
  Printer,
  Shield,
  SlidersHorizontal,
} from 'lucide-react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { StatusText } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { COMPANY_SIZE_LABELS_FR, INSTITUTION_TYPE_LABELS_FR } from '../../i18n/portalCopy.ts';
import { COMPANY_SIZE_LABELS } from '../../services/companyClassification.ts';
import { computeFinancialYearSummary } from '../../services/diagnosticEngine.ts';
import { evaluateInstitutionSpecificRisk, INSTITUTION_TYPE_LABELS } from '../../services/riskEngine.ts';
import type { InstitutionType, RiskEvaluationRecord } from '../../types/domain.ts';
import { computeDemoRiskHeuristic } from '../../utils/financialCalculations.ts';
import { formatLocalizedDateTime, formatMoney, getFinancingTypeLabel } from '../../utils/localization.ts';

const CANDIDATE_ML_FEATURES = [
  'DSCR (CFADS / scheduled P+I)',
  'Debt / Equity (interest-bearing)',
  'Current Ratio',
  'Revenue Growth (%)',
  'EBITDA Margin (%)',
  'Operating Cash Flow',
  'Existing Debt Obligations',
  'Payment / Arrears History',
  'Company Age (years)',
  'Industry Sector',
  'Country / Jurisdiction Context',
  'Requested Amount / Revenue Ratio',
  'Forecast Minimum DSCR',
  'Collateral Coverage (%)',
];

const EVALUATION_PLACEHOLDERS = [
  'ROC-AUC',
  'PR-AUC',
  'Brier Score',
  'Log Loss',
  'Calibration Curve / ECE',
  'Temporal Stability (PSI)',
  'Fairness / Disparate Impact',
  'Feature & Concept Drift',
];

export const LenderRisk: React.FC = () => {
  const { workspace, activeUser, activeOrg, apiRequest, toast } = useWorkspace();
  const { lang, tr } = useLanguage();
  const [searchParams] = useSearchParams();

  const instLabel = (t: InstitutionType) =>
    lang === 'fr' ? INSTITUTION_TYPE_LABELS_FR[t] ?? INSTITUTION_TYPE_LABELS[t] : INSTITUTION_TYPE_LABELS[t];
  const sizeLabel = (sz: keyof typeof COMPANY_SIZE_LABELS) =>
    lang === 'fr' ? COMPANY_SIZE_LABELS_FR[sz] ?? COMPANY_SIZE_LABELS[sz] : COMPANY_SIZE_LABELS[sz];
  const riskClassLabel = (rc: string) => {
    if (lang === 'en') return rc;
    const map: Record<string, string> = {
      Low: 'Faible',
      Moderate: 'Modéré',
      Watchlist: 'Sous surveillance',
      High: 'Élevé',
      Informational: 'Informatif',
    };
    return map[rc] ?? rc;
  };

  const grantedApps = (workspace?.applications ?? []).filter((a) => a.accessGrantedForViewer);
  const urlAppId = searchParams.get('appId');
  const [selectedAppId, setSelectedAppId] = useState(urlAppId || grantedApps[0]?.id || 'FIN-2026-000145');

  useEffect(() => {
    if (urlAppId && grantedApps.some((a) => a.id === urlAppId)) {
      setSelectedAppId(urlAppId);
    } else if (grantedApps.length > 0 && !grantedApps.some((a) => a.id === selectedAppId)) {
      setSelectedAppId(grantedApps[0].id);
    }
  }, [urlAppId, grantedApps, selectedAppId]);

  const selectedApp = grantedApps.find((a) => a.id === selectedAppId) || grantedApps[0];
  const company = (workspace?.companies ?? []).find((c) => c.id === selectedApp?.companyId);
  const bureau = (workspace?.creditBureauReports ?? []).find((b) => b.companyId === company?.id);
  const financialYears = (workspace?.financialYears ?? [])
    .filter((f) => f.companyId === company?.id)
    .sort((a, b) => b.fiscalYear - a.fiscalYear);
  const fySummary = financialYears[0] ? computeFinancialYearSummary(financialYears[0]) : null;

  const profiles = workspace?.riskMethodologyProfiles ?? [];
  const activeInstType: InstitutionType = activeOrg?.institutionType || 'commercial_bank';
  const activeProfile =
    profiles.find((p) => p.institutionOrgId === activeOrg?.id) ||
    profiles.find((p) => p.institutionType === activeInstType) ||
    profiles[0];

  const existingEvaluation = (workspace?.riskEvaluations ?? []).find(
    (r) => r.applicationId === selectedApp?.id && r.institutionOrgId === activeOrg?.id
  );

  // Domain / Qualitative Score Inputs for Active Methodology
  const [qualScores, setQualScores] = useState<Record<string, number>>({});
  const [pdInput, setPdInput] = useState<number>(1.8);
  const [lgdInput, setLgdInput] = useState<number>(activeInstType === 'leasing' ? 25 : 40);
  const [requestedGuaranteePct, setRequestedGuaranteePct] = useState<number>(65);
  const [analystComments, setAnalystComments] = useState(
    lang === 'fr'
      ? 'Revue du risque de crédit et de contrepartie spécifique à l’établissement, fondée sur l’analyse financière pluriannuelle et la diligence qualitative.'
      : 'Institution-specific credit & counterparty risk review based on multi-year financial diagnostics and qualitative diligence.'
  );
  const [submittingMulti, setSubmittingMulti] = useState(false);

  // Override & Modals
  const [overrideClass, setOverrideClass] = useState<RiskEvaluationRecord['riskClass']>('Moderate');
  const [overrideJustification, setOverrideJustification] = useState('');
  const [submittingOverride, setSubmittingOverride] = useState(false);
  const [calcModalOpen, setCalcModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  // Initialize qualitative scores cleanly whenever activeProfile/existingEvaluation changes
  useEffect(() => {
    if (!activeProfile || !company) return;
    const critList = activeProfile.criteriaWeightsBySize[company.companySize] || [];
    const next: Record<string, number> = {};
    for (const c of critList) {
      const savedItem = existingEvaluation?.breakdown.find((b) => b.criterionKey === c.key);
      next[c.key] = savedItem?.criterionScore0to100 ?? 78;
    }
    setQualScores(next);
    if (existingEvaluation?.expectedLoss) {
      setPdInput(existingEvaluation.expectedLoss.pdPct);
      setLgdInput(existingEvaluation.expectedLoss.lgdPct);
    } else {
      setLgdInput(activeInstType === 'leasing' ? 25 : 40);
    }
  }, [activeProfile?.id, company?.id, existingEvaluation?.id, activeInstType]);

  // Live preview of active institution evaluation
  const liveInstEval = useMemo(() => {
    if (!company || !selectedApp || !activeProfile) return null;
    return evaluateInstitutionSpecificRisk({
      company,
      application: selectedApp,
      institutionOrgId: activeOrg?.id || 'org-preview',
      institutionOrgName: activeOrg?.name || 'Financial Institution',
      institutionType: activeInstType,
      profile: activeProfile,
      financialSummary: fySummary,
      bureauReport: bureau,
      evaluatorName: activeUser?.fullName || 'Analyst',
      evaluatorRole: workspace?.actor.role || 'credit_analyst',
      qualitativeScores: qualScores,
      illustrativePdPct: pdInput,
      illustrativeLgdPct: lgdInput,
      requestedGuaranteePct,
      analystComments,
    });
  }, [
    company,
    selectedApp,
    activeProfile,
    activeOrg,
    activeInstType,
    fySummary,
    bureau,
    activeUser,
    workspace?.actor.role,
    qualScores,
    pdInput,
    lgdInput,
    requestedGuaranteePct,
    analystComments,
  ]);

  // Illustrative Cross-Institution Methodology Simulator (shows why 1 universal model cannot be used)
  const crossInstPreview = useMemo(() => {
    if (!company || !selectedApp || profiles.length === 0) return [];
    const compareTypes: InstitutionType[] = ['commercial_bank', 'development_bank', 'leasing', 'factoring', 'sicar_pe', 'guarantee_fund', 'credit_bureau'];
    return compareTypes
      .map((iType) => {
        const prof = profiles.find((p) => p.institutionType === iType);
        if (!prof) return null;
        const critList = prof.criteriaWeightsBySize[company.companySize] || [];
        const defaultQual: Record<string, number> = {};
        critList.forEach((c) => {
          defaultQual[c.key] = c.key === 'socio_economic' ? 88 : c.key === 'residual_liquidity' ? 85 : c.key === 'exit_strategy' ? 68 : 78;
        });
        return evaluateInstitutionSpecificRisk({
          company,
          application: selectedApp,
          institutionOrgId: `sim-${iType}`,
          institutionOrgName: INSTITUTION_TYPE_LABELS[iType],
          institutionType: iType,
          profile: prof,
          financialSummary: fySummary,
          bureauReport: bureau,
          evaluatorName: 'Methodology Simulator',
          evaluatorRole: 'credit_analyst',
          qualitativeScores: defaultQual,
          illustrativePdPct: pdInput,
          illustrativeLgdPct: iType === 'leasing' ? 25 : 40,
          requestedGuaranteePct,
        });
      })
      .filter(Boolean) as RiskEvaluationRecord[];
  }, [company, selectedApp, profiles, fySummary, bureau, pdInput, requestedGuaranteePct]);

  const handleSaveMultiEval = async () => {
    if (!selectedApp) return;
    setSubmittingMulti(true);
    try {
      await apiRequest('/api/risk/multi-evaluate', {
        method: 'POST',
        body: JSON.stringify({
          applicationId: selectedApp.id,
          profileId: activeProfile?.id,
          qualitativeScores: qualScores,
          illustrativePdPct: pdInput,
          illustrativeLgdPct: lgdInput,
          analystComments,
        }),
      });
      toast(
        tr(
          `Saved ${INSTITUTION_TYPE_LABELS[activeInstType]} evaluation for ${company?.legalName ?? selectedApp.id}.`,
          `Évaluation ${instLabel(activeInstType)} enregistrée pour ${company?.legalName ?? selectedApp.id}.`
        ),
        'success'
      );
    } catch {
      // handled
    } finally {
      setSubmittingMulti(false);
    }
  };

  const handleOverrideClass = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEval = existingEvaluation;
    if (!targetEval) {
      toast(
        tr(
          'Save an institution evaluation first before recording a manual risk class override.',
          'Enregistrez d’abord une évaluation d’établissement avant d’appliquer une dérogation manuelle.'
        ),
        'error'
      );
      return;
    }
    if (!overrideJustification.trim()) {
      toast(
        tr(
          'Mandatory justification is required to override risk classification.',
          'Une justification obligatoire est requise pour modifier manuellement la classe de risque.'
        ),
        'error'
      );
      return;
    }
    setSubmittingOverride(true);
    try {
      await apiRequest(`/api/risk/evaluations/${targetEval.id}/override`, {
        method: 'POST',
        body: JSON.stringify({
          newClass: overrideClass,
          justification: overrideJustification.trim(),
        }),
      });
      setOverrideJustification('');
      toast(
        tr(
          `Risk class manually overridden to ${overrideClass} (audit logged).`,
          `Classe de risque modifiée manuellement vers « ${riskClassLabel(overrideClass)} » (journalisée).`
        ),
        'success'
      );
    } catch {
      // handled
    } finally {
      setSubmittingOverride(false);
    }
  };

  // Guarantee Fund Standalone Calculator
  const companySize = company?.companySize || 'small';
  const guaranteeCaps: Record<string, number> = { micro: 75, small: 65, medium: 50, large: 0 };
  const maxGuaranteeCap = guaranteeCaps[companySize] ?? 0;
  const effectiveGuaranteePct = companySize === 'large' ? 0 : Math.min(maxGuaranteeCap, requestedGuaranteePct);
  const guaranteeAmountCovered = selectedApp ? Math.round((selectedApp.amount * effectiveGuaranteePct) / 100) : 0;
  const guaranteeResidualUncovered = selectedApp ? Math.max(0, selectedApp.amount - guaranteeAmountCovered) : 0;

  // Expected Loss Preview
  const eadAmount = selectedApp?.amount ?? 300_000;
  const expectedLossValue = Math.round((pdInput / 100) * (lgdInput / 100) * eadAmount);

  // Legacy Snapshot Heuristic State (preserved for ML Governance continuity)
  const [dscr, setDscr] = useState<number>(1.5);
  const [debtToEquity, setDebtToEquity] = useState<number>(1.13);
  const [currentRatio, setCurrentRatio] = useState<number>(1.4);
  const [ebitdaMarginPct, setEbitdaMarginPct] = useState<number>(15.0);
  const [revenueGrowthPct, setRevenueGrowthPct] = useState<number>(10.1);
  const [companyAgeYears, setCompanyAgeYears] = useState<number>(10);
  const [collateralCoveragePct, setCollateralCoveragePct] = useState<number>(85);
  const [paymentHistoryClean, setPaymentHistoryClean] = useState<boolean>(true);
  const [customerConcentrationHigh, setCustomerConcentrationHigh] = useState<boolean>(false);
  const [savingSnapshot, setSavingSnapshot] = useState(false);

  const liveHeuristic = computeDemoRiskHeuristic({
    dscr,
    debtToEquity,
    currentRatio,
    ebitdaMarginPct,
    revenueGrowthPct,
    companyAgeYears,
    collateralCoveragePct,
    paymentHistoryClean,
    customerConcentrationHigh,
  });

  const latestPrediction = workspace?.predictions.find((p) => p.applicationId === selectedApp?.id);
  const latestSnapshot = workspace?.featureSnapshots.find((fs) => fs.id === latestPrediction?.featureSnapshotId);
  const modelInfo = workspace?.modelVersions[0];

  const handleSaveSnapshot = async () => {
    if (!selectedApp) return;
    setSavingSnapshot(true);
    try {
      await apiRequest('/api/risk/evaluate', {
        method: 'POST',
        body: JSON.stringify({
          applicationId: selectedApp.id,
          inputs: {
            dscr,
            debtToEquity,
            currentRatio,
            ebitdaMarginPct,
            revenueGrowthPct,
            companyAgeYears,
            collateralCoveragePct,
            paymentHistoryClean,
            customerConcentrationHigh,
          },
        }),
      });
      toast(
        tr(
          'Captured FeatureSnapshot and logged illustrative heuristic.',
          'Instantané FeatureSnapshot capturé et heuristique indicative journalisée.'
        ),
        'success'
      );
    } catch {
      // handled
    } finally {
      setSavingSnapshot(false);
    }
  };

  const displayedEval = existingEvaluation || liveInstEval;

  return (
    <PortalLayout portalType="lender">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-bold text-[#10233F]">
                {tr(
                  'Multi-Institution Risk Assessment & Decision Support',
                  'Évaluation des risques multi-établissements & Aide à la décision'
                )}
              </h1>
              <StatusText label={instLabel(activeInstType)} tone="info" />
            </div>
            <p className="mt-1 text-sm text-slate-600">
              {activeOrg?.name} ·{' '}
              {tr(
                'Institution-specific weighting segmented by SME size tier, illustrative Expected Loss, and explainable risk governance.',
                'Pondération spécifique à l’établissement segmentée par taille d’entreprise, perte attendue indicative et gouvernance explicable des risques.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {grantedApps.length > 0 && (
              <select
                aria-label={tr('Select application for risk evaluation', 'Sélectionner un dossier pour l’évaluation des risques')}
                value={selectedApp?.id || ''}
                onChange={(e) => setSelectedAppId(e.target.value)}
                className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-[#10233F]"
              >
                {grantedApps.map((a) => {
                  const c = workspace?.companies.find((comp) => comp.id === a.companyId);
                  return (
                    <option key={a.id} value={a.id}>
                      {a.id} · {c?.legalName ?? a.publicTeaser.anonymizedLabel} ({formatMoney(a.amount, a.currency, activeUser?.preferredLocale)})
                    </option>
                  );
                })}
              </select>
            )}
            <Link
              to="/admin/methodology"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#10233F] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#9C7A3E]" />
              <span>{tr('Configure Weights', 'Configurer les pondérations')}</span>
            </Link>
          </div>
        </div>

        {/* Mandatory Disclaimer */}
        <div className="rounded-xl border border-amber-300 bg-[#F6EFE2] px-5 py-3.5 text-xs font-medium text-[#10233F]">
          {tr(
            'Illustrative risk assessment — not a validated predictive model or an automated credit decision. Scoring weights depend on Institution Type and SME Size Tier; final decisions belong exclusively to authorized analysts and Credit Committee.',
            'Évaluation indicative des risques — ni un modèle prédictif validé ni une décision automatisée d’octroi. Les pondérations dépendent du type d’établissement et de la taille d’entreprise ; les décisions finales appartiennent exclusivement aux analystes habilités et au Comité de crédit.'
          )}
        </div>

        {/* INSTITUTION-SPECIFIC MULTI-METHODOLOGY ENGINE */}
        {selectedApp && company && activeProfile && displayedEval && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Score Summary Card */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-medium text-[#9C7A3E]">{activeProfile.name}</span>
                  <h2 className="font-display text-lg font-bold text-[#10233F] mt-0.5">
                    {company.legalName} ({sizeLabel(company.companySize)})
                  </h2>
                </div>
                <StatusText
                  label={riskClassLabel(displayedEval.riskClass)}
                  tone={
                    displayedEval.riskClass === 'Low'
                      ? 'success'
                      : displayedEval.riskClass === 'High'
                      ? 'danger'
                      : 'warning'
                  }
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200">
                  <div className="text-[11px] text-slate-500">{tr('Weighted Score', 'Score pondéré')}</div>
                  <div className="mt-1 font-mono text-2xl font-bold text-[#10233F] tabular-nums">
                    {liveInstEval?.overallScore !== null && liveInstEval?.overallScore !== undefined
                      ? `${liveInstEval.overallScore}/100`
                      : tr('Data Feed', 'Flux données')}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200">
                  <div className="text-[11px] text-slate-500">{tr('Quant / Qual Mix', 'Mix Quanti / Quali')}</div>
                  <div className="mt-1 font-mono text-sm font-bold text-[#10233F] tabular-nums">
                    {activeProfile.quantQualWeightsBySize[company.companySize].quantitativePct}% /{' '}
                    {activeProfile.quantQualWeightsBySize[company.companySize].qualitativePct}%
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200">
                  <div className="text-[11px] text-slate-500">{tr('Delegation', 'Délégation')}</div>
                  <div className="mt-1 text-xs font-bold text-[#10233F] capitalize">
                    {displayedEval.delegationLevel.replace(/_/g, ' ')}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-[#F6F8FB] border border-slate-200 text-xs space-y-1">
                <div className="font-semibold text-[#10233F]">{tr('Policy Recommendation:', 'Recommandation politique interne :')}</div>
                <div className="text-slate-700">{displayedEval.recommendation}</div>
                {displayedEval.manualReviewRequired && (
                  <div className="pt-1 text-amber-800 font-medium flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>
                      {tr(
                        `Manual analyst review flagged (${displayedEval.thresholdWarnings.length} alert(s), ${displayedEval.missingValues.length} missing value(s)).`,
                        `Revue manuelle de l’analyste requise (${displayedEval.thresholdWarnings.length} alerte(s), ${displayedEval.missingValues.length} donnée(s) manquante(s)).`
                      )}
                    </span>
                  </div>
                )}
              </div>

              {displayedEval.thresholdWarnings.length > 0 && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                  <div className="font-semibold">{tr('Threshold Warnings:', 'Alertes de seuils :')}</div>
                  {displayedEval.thresholdWarnings.map((w) => (
                    <div key={w}>• {w}</div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={submittingMulti}
                  onClick={handleSaveMultiEval}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>
                    {submittingMulti
                      ? tr('Saving...', 'Enregistrement...')
                      : tr('Run & Save Institution Evaluation', 'Calculer & enregistrer l’évaluation')}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setCalcModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  <Info className="w-3.5 h-3.5" />
                  <span>{tr('Calculation Details', 'Détails du calcul')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReportModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{tr('20-Section Report', 'Rapport 20 sections')}</span>
                </button>
              </div>
            </div>

            {/* Interactive Qualitative / Criterion Controls + Breakdown */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#10233F]">
                  {tr(
                    `${INSTITUTION_TYPE_LABELS[activeInstType]} Criterion Scoring Inputs`,
                    `Critères de notation · ${instLabel(activeInstType)}`
                  )}
                </h2>
                <span className="text-xs font-mono text-slate-500">
                  {tr('Size tier:', 'Segment taille :')} {sizeLabel(company.companySize)}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {(activeProfile.criteriaWeightsBySize[company.companySize] || []).map((c) => (
                  <div key={c.key} className="p-3 rounded-lg border border-slate-200 space-y-1.5">
                    <div className="flex justify-between font-medium text-[#10233F]">
                      <span>{c.label}</span>
                      <span className="font-mono text-[#9C7A3E]">
                        {qualScores[c.key] ?? 75}/100 ({c.weightPct}% {tr('w', 'poids')})
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={qualScores[c.key] ?? 75}
                      onChange={(e) => setQualScores((prev) => ({ ...prev, [c.key]: Number(e.target.value) }))}
                      className="w-full accent-[#10233F]"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Analyst Assessment Narrative', 'Commentaire d’analyse du chargé d’affaires')}
                </label>
                <input
                  type="text"
                  value={analystComments}
                  onChange={(e) => setAnalystComments(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-[#F6F8FB] text-slate-600">
                      <th className="py-2 px-3">{tr('Dimension', 'Critère')}</th>
                      <th className="py-2 px-3">{tr('Raw Evidence', 'Données observées')}</th>
                      <th className="py-2 px-3 text-right">{tr('Score', 'Note')}</th>
                      <th className="py-2 px-3 text-right">{tr('Weight', 'Poids')}</th>
                      <th className="py-2 px-3 text-right">{tr('Contribution', 'Contribution')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(liveInstEval?.breakdown ?? []).map((b) => (
                      <tr key={b.criterionKey}>
                        <td className="py-2 px-3 font-medium text-[#10233F]">{b.label}</td>
                        <td className="py-2 px-3 text-slate-600">{b.rawInputSummary}</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">
                          {b.criterionScore0to100 !== null ? b.criterionScore0to100 : 'N/A'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums">{b.weightPct}%</td>
                        <td className="py-2 px-3 text-right font-mono font-semibold text-[#10233F] tabular-nums">
                          {b.weightedContribution.toFixed(1)} pts
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* EXPECTED LOSS + GUARANTEE CALCULATOR + MANUAL RISK OVERRIDE */}
        {selectedApp && company && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Expected Loss */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#10233F] flex items-center gap-1.5">
                  <Calculator className="w-4 h-4 text-[#9C7A3E]" />
                  <span>{tr('Expected Loss Calculator', 'Calculateur de perte attendue')}</span>
                </h2>
                <StatusText label={tr('Illustrative Only', 'Indicatif uniquement')} tone="warning" />
              </div>
              <p className="text-xs text-slate-600">
                {tr('Formula:', 'Formule :')} <span className="font-mono text-[#10233F]">EL = PD × LGD × EAD</span>.{' '}
                {tr(
                  'Illustrative inputs only until institution historical calibration is approved.',
                  'Paramètres indicatifs tant que le calibrage historique de l’établissement n’est pas validé.'
                )}
              </p>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-600 mb-1">{tr('Illustrative PD (%)', 'PD indicative (%)')}</label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={100}
                    value={pdInput}
                    onChange={(e) => setPdInput(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 font-mono border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">{tr('Illustrative LGD (%)', 'LGD indicative (%)')}</label>
                  <input
                    type="number"
                    step="1"
                    min={0}
                    max={100}
                    value={lgdInput}
                    onChange={(e) => setLgdInput(Number(e.target.value) || 0)}
                    className="w-full px-2.5 py-1.5 font-mono border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div className="p-4 rounded-lg bg-[#F6F8FB] border border-slate-200 flex items-center justify-between">
                <span className="text-xs text-slate-600">{tr('Illustrative Expected Loss', 'Perte attendue indicative')}</span>
                <span className="font-mono text-lg font-bold text-[#10233F] tabular-nums">
                  {formatMoney(expectedLossValue, selectedApp.currency, activeUser?.preferredLocale)}
                </span>
              </div>
            </div>

            {/* Guarantee Fund Coverage Calculator */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#10233F] flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-[#2563EB]" />
                  <span>{tr('Guarantee Fund Mitigation', 'Couverture par fonds de garantie')}</span>
                </h2>
                <StatusText label={sizeLabel(companySize)} tone="info" />
              </div>
              <p className="text-xs text-slate-600">
                {tr(
                  'Assesses eligibility & residual risk separately from creditworthiness (Micro 70–80%, Small 60–70%, Medium 50%, Large ineligible).',
                  'Évalue l’éligibilité et le risque résiduel séparément de la solvabilité (Micro 70–80 %, Petite 60–70 %, Moyenne 50 %, Grande non éligible).'
                )}
              </p>
              <div className="text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-600">{tr('Requested Guarantee (%)', 'Quotité garantie demandée (%)')}</span>
                  <span className="font-mono font-semibold text-[#10233F]">
                    {effectiveGuaranteePct}% ({tr('Max tier cap:', 'Plafond segment :')} {maxGuaranteeCap}%)
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={80}
                  step={5}
                  disabled={companySize === 'large'}
                  value={requestedGuaranteePct}
                  onChange={(e) => setRequestedGuaranteePct(Number(e.target.value))}
                  className="w-full accent-[#10233F]"
                />
              </div>
              <div className="p-3.5 rounded-lg bg-[#F6F8FB] border border-slate-200 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">{tr('Covered Principal:', 'Capital couvert :')}</span>
                  <span className="font-mono font-bold text-emerald-700 tabular-nums">
                    {formatMoney(guaranteeAmountCovered, selectedApp.currency, activeUser?.preferredLocale)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">{tr('Residual Bank Exposure:', 'Exposition résiduelle banque :')}</span>
                  <span className="font-mono font-bold text-[#10233F] tabular-nums">
                    {formatMoney(guaranteeResidualUncovered, selectedApp.currency, activeUser?.preferredLocale)}
                  </span>
                </div>
              </div>
            </div>

            {/* Manual Risk Classification Override */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Manual Risk Classification Override', 'Dérogation manuelle de classe de risque')}
              </h2>
              <p className="text-xs text-slate-600">
                {tr(
                  'Authorized Risk Officers & Credit Committee may override the computed risk class with mandatory justification.',
                  'Les responsables risques et le Comité de crédit habilités peuvent modifier la classe calculée avec justification obligatoire.'
                )}
              </p>
              <form onSubmit={handleOverrideClass} className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-600 mb-1">{tr('Override Risk Class', 'Nouvelle classe de risque')}</label>
                  <select
                    value={overrideClass}
                    onChange={(e) => setOverrideClass(e.target.value as RiskEvaluationRecord['riskClass'])}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="Low">{tr('Low Risk', 'Risque faible')}</option>
                    <option value="Moderate">{tr('Moderate Risk', 'Risque modéré')}</option>
                    <option value="Watchlist">{tr('Watchlist (Manual Review)', 'Sous surveillance (revue manuelle)')}</option>
                    <option value="High">{tr('High Risk', 'Risque élevé')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">{tr('Mandatory Justification *', 'Justification obligatoire *')}</label>
                  <input
                    type="text"
                    value={overrideJustification}
                    onChange={(e) => setOverrideJustification(e.target.value)}
                    placeholder={tr('e.g., Adjusted per collateral appraisal & backlog', 'ex. Ajusté selon expertise sûreté et carnet de commandes')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingOverride}
                  className="w-full px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
                >
                  {submittingOverride
                    ? tr('Recording...', 'Enregistrement...')
                    : tr('Record Audited Risk Override', 'Enregistrer la dérogation auditée')}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* CROSS-INSTITUTION METHODOLOGY COMPARISON TABLE (READ-ONLY ILLUSTRATION) */}
        {crossInstPreview.length > 0 && company && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-[#10233F]">
                  {tr(
                    'Why One Universal Scoring Model Never Works · Same Borrower Across 7 Institution Types',
                    'Pourquoi un modèle unique ne suffit pas · Même emprunteur évalué par 7 types d’établissements'
                  )}
                </h2>
                <p className="text-xs text-slate-500">
                  {tr(
                    `Illustrative reference simulation comparing how different institution mandates evaluate ${company.legalName} (${sizeLabel(company.companySize)}).`,
                    `Simulation indicative comparant l’analyse de ${company.legalName} (${sizeLabel(company.companySize)}) selon le mandat de chaque établissement.`
                  )}
                </p>
              </div>
              <StatusText label={tr('Reference Simulation Preview', 'Simulation de référence')} tone="info" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F6F8FB] text-slate-600">
                    <th className="py-2.5 px-4">{tr('Institution Type', 'Type d’établissement')}</th>
                    <th className="py-2.5 px-4">{tr('Primary Assessment Focus', 'Axes principaux d’analyse')}</th>
                    <th className="py-2.5 px-4 text-right">{tr('Illustrative Score', 'Score indicatif')}</th>
                    <th className="py-2.5 px-4">{tr('Risk / Output Class', 'Classe de risque')}</th>
                    <th className="py-2.5 px-4">{tr('Policy Recommendation', 'Recommandation')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {crossInstPreview.map((ev) => (
                    <tr key={ev.institutionType} className={ev.institutionType === activeInstType ? 'bg-blue-50/40' : ''}>
                      <td className="py-2.5 px-4 font-semibold text-[#10233F]">
                        {instLabel(ev.institutionType)}
                        {ev.institutionType === activeInstType ? tr(' (Active)', ' (Actif)') : ''}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">
                        {ev.breakdown.map((b) => `${b.label} (${b.weightPct}%)`).slice(0, 3).join(' · ')}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-[#10233F] tabular-nums">
                        {ev.overallScore !== null ? `${ev.overallScore}/100` : tr('Informational', 'Informatif')}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-[#10233F]">{riskClassLabel(ev.riskClass)}</td>
                      <td className="py-2.5 px-4 text-slate-600">{ev.recommendation}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SNAPSHOT HEURISTIC & HONEST ML GOVERNANCE PLACEHOLDERS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#9C7A3E]">
                {tr('Point-in-Time FeatureSnapshot Heuristic', 'Heuristique FeatureSnapshot figée')}
              </span>
              <span className="text-xs font-mono text-slate-500">{tr('Rule-based', 'Règles')}</span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200">
                <div className="text-[11px] text-slate-500">{tr('Heuristic Score', 'Score heuristique')}</div>
                <div className="mt-1 font-mono text-xl font-bold text-[#10233F] tabular-nums">
                  {liveHeuristic.heuristicScore}/100
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200">
                <div className="text-[11px] text-slate-500">{tr('Illustrative PD', 'PD indicative')}</div>
                <div className="mt-1 font-mono text-xl font-bold text-[#10233F] tabular-nums">
                  {liveHeuristic.illustrativePdPct}%
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200">
                <div className="text-[11px] text-slate-500">{tr('Demo Band', 'Tranche démo')}</div>
                <div className="mt-1 text-sm font-bold text-[#10233F]">{liveHeuristic.riskBand}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-2 border-t border-slate-100">
              <label className="text-slate-600">
                DSCR
                <input
                  type="number"
                  step="0.05"
                  value={dscr}
                  onChange={(e) => setDscr(Number(e.target.value))}
                  className="mt-1 w-full px-2 py-1 font-mono border border-slate-200 rounded"
                />
              </label>
              <label className="text-slate-600">
                {tr('Debt/Eq', 'Dette/FP')}
                <input
                  type="number"
                  step="0.1"
                  value={debtToEquity}
                  onChange={(e) => setDebtToEquity(Number(e.target.value))}
                  className="mt-1 w-full px-2 py-1 font-mono border border-slate-200 rounded"
                />
              </label>
              <label className="text-slate-600">
                {tr('Curr Ratio', 'Liquidité')}
                <input
                  type="number"
                  step="0.05"
                  value={currentRatio}
                  onChange={(e) => setCurrentRatio(Number(e.target.value))}
                  className="mt-1 w-full px-2 py-1 font-mono border border-slate-200 rounded"
                />
              </label>
              <label className="text-slate-600">
                {tr('EBITDA %', 'EBE / EBITDA %')}
                <input
                  type="number"
                  step="0.5"
                  value={ebitdaMarginPct}
                  onChange={(e) => setEbitdaMarginPct(Number(e.target.value))}
                  className="mt-1 w-full px-2 py-1 font-mono border border-slate-200 rounded"
                />
              </label>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">{tr('Model Version', 'Version modèle')}</span>
                <span className="font-mono">{modelInfo?.version ?? 'demo-rules-1.0'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{tr('Latest Bound Snapshot', 'Dernier instantané lié')}</span>
                <span className="font-mono">{latestSnapshot?.id ?? tr('Unsaved preview', 'Aperçu non enregistré')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{tr('Timestamp', 'Horodatage')}</span>
                <span className="tabular-nums">
                  {latestPrediction
                    ? formatLocalizedDateTime(latestPrediction.createdAt, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)
                    : tr('Live preview', 'Aperçu en direct')}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={savingSnapshot}
              onClick={handleSaveSnapshot}
              className="w-full px-4 py-2 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50"
            >
              {savingSnapshot
                ? tr('Capturing...', 'Capture...')
                : tr('Capture point-in-time FeatureSnapshot', 'Capturer un instantané FeatureSnapshot')}
            </button>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Supervised ML Governance & Model Evaluation Placeholders', 'Gouvernance ML supervisée & indicateurs en attente')}
              </h2>
              <span className="text-xs font-medium text-amber-700">
                {tr('No trained model / no real metrics yet', 'Aucun modèle entraîné / aucune métrique réelle')}
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {tr(
                'Supervised PD calibration requires verified historical default labels (e.g., 90+ days past due over 12 months) separated by country and product. Validation metrics remain intentionally unpopulated rather than fabricated.',
                'La calibration supervisée de la PD requiert des historiques vérifiés de défaut (ex. impayés > 90 jours sur 12 mois) par pays et produit. Les métriques de validation restent volontairement vides plutôt que simulées.'
              )}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-[#F6F8FB] border border-slate-200">
              <button
                type="button"
                disabled
                className="px-3.5 py-1.5 text-xs font-medium text-slate-400 bg-slate-100 border border-slate-200 rounded-lg cursor-not-allowed"
              >
                {tr('Train supervised PD model (Disabled)', 'Entraîner un modèle PD supervisé (désactivé)')}
              </button>
              <span className="text-[11px] text-slate-500">
                {tr(
                  'Requires labeled repayment outcome history & model governance approval.',
                  'Requiert un historique de remboursements labellisé et l’accord du comité modèles.'
                )}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="space-y-1 text-xs">
                <div className="font-semibold text-[#10233F] mb-1.5">
                  {tr('Evaluation Metric Placeholders', 'Métriques d’évaluation en attente')}
                </div>
                {EVALUATION_PLACEHOLDERS.map((metricName) => (
                  <div key={metricName} className="py-1.5 border-b border-slate-100 flex justify-between">
                    <span className="text-slate-700">{metricName}</span>
                    <span className="font-mono text-slate-400">{tr('No trained model', 'Aucun modèle entraîné')}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-1 text-xs">
                <div className="font-semibold text-[#10233F] mb-1.5">
                  {tr('Candidate Feature Snapshot Schema', 'Schéma des variables candidates')}
                </div>
                {CANDIDATE_ML_FEATURES.slice(0, 8).map((f) => (
                  <div key={f} className="py-1.5 border-b border-slate-100 text-slate-600">
                    {f}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* CALCULATION DETAILS MODAL */}
        {calcModalOpen && liveInstEval && activeProfile && company && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
            <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-display text-lg font-semibold text-[#10233F]">
                  {tr('Calculation Audit Formula', 'Formule d’audit du calcul')} · {activeProfile.name}
                </h3>
                <button
                  type="button"
                  onClick={() => setCalcModalOpen(false)}
                  className="text-xs text-slate-500 hover:text-[#10233F]"
                >
                  {tr('Close', 'Fermer')}
                </button>
              </div>
              <div className="p-3.5 rounded-lg bg-[#F6F8FB] border border-slate-200 text-xs font-mono text-[#10233F]">
                {tr('Weighted Score', 'Score pondéré')} = Sum(Weight_i * Score_i) / Sum(ActiveWeights_i) * 100 ={' '}
                <strong>{liveInstEval.overallScore ?? tr('Informational', 'Informatif')}/100</strong>
              </div>
              <div className="space-y-2 text-xs">
                <div className="font-semibold text-[#10233F]">
                  {tr('Company Size Tier:', 'Segment taille :')} {sizeLabel(company.companySize)} · {tr('Quant/Qual Split:', 'Répartition Quanti/Quali :')}{' '}
                  {activeProfile.quantQualWeightsBySize[company.companySize].quantitativePct}% /{' '}
                  {activeProfile.quantQualWeightsBySize[company.companySize].qualitativePct}%
                </div>
                {liveInstEval.breakdown.map((b) => (
                  <div key={b.criterionKey} className="p-2.5 rounded border border-slate-200 flex justify-between gap-4">
                    <div>
                      <div className="font-semibold text-[#10233F]">{b.label}</div>
                      <div className="text-slate-500">{b.rawInputSummary} · {b.explanation}</div>
                    </div>
                    <div className="text-right font-mono shrink-0">
                      <div>{tr('Score:', 'Note :')} {b.criterionScore0to100 ?? 'N/A'} × {b.weightPct}%</div>
                      <div className="font-bold text-[#10233F]">+{b.weightedContribution.toFixed(2)} pts</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* PRINTABLE 20-SECTION RISK ASSESSMENT REPORT MODAL */}
        {reportModalOpen && displayedEval && selectedApp && company && activeProfile && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true">
            <div className="bg-white border border-slate-200 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-8 space-y-5 shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 print:hidden">
                <h3 className="font-display text-lg font-bold text-[#10233F]">
                  {tr('20-Section Institutional Risk Assessment Report', 'Rapport institutionnel d’analyse des risques (20 sections)')}
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{tr('Print / Save PDF', 'Imprimer / Enregistrer en PDF')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportModalOpen(false)}
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg"
                  >
                    {tr('Close', 'Fermer')}
                  </button>
                </div>
              </div>

              <div className="space-y-4 text-xs text-slate-700">
                <div className="border-b border-slate-200 pb-3">
                  <div className="text-sm font-bold text-[#10233F]">
                    {activeOrg?.name} — {tr('Credit & Counterparty Risk Memorandum', 'Note d’analyse du risque de crédit & de contrepartie')}
                  </div>
                  <div className="text-slate-500">
                    {tr('Borrower:', 'Emprunteur :')} {company.legalName} ({company.registrationIdentifier}) · {tr('Request:', 'Dossier :')} {selectedApp.id} ·{' '}
                    {tr('Generated', 'Généré le')} {formatLocalizedDateTime(displayedEval.evaluatedAt, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    [
                      tr('01. Evaluating Institution & Mandate', '01. Établissement évaluateur & mandat'),
                      `${activeOrg?.name} (${instLabel(activeInstType)})`,
                    ],
                    [
                      tr('02. Borrower Identity & Registry', '02. Identité & immatriculation'),
                      `${company.legalName} · ${company.country} (${company.registryOutcome || 'verified'} DEMO)`,
                    ],
                    [
                      tr('03. SME Size Classification', '03. Classification taille PME'),
                      `${sizeLabel(company.companySize)} · ${tr('Status:', 'Statut :')} ${company.sizeClassificationStatus}`,
                    ],
                    [
                      tr('04. Financing Request Scope', '04. Périmètre de la demande'),
                      `${formatMoney(selectedApp.amount, selectedApp.currency, activeUser?.preferredLocale)} · ${selectedApp.desiredTermMonths} ${tr('mo', 'mois')} · ${getFinancingTypeLabel(selectedApp.financingType, lang)}`,
                    ],
                    [
                      tr('05. Credit Bureau Exposure', '05. Engagement bureau de crédit'),
                      bureau
                        ? tr(
                            `${bureau.paymentIncidents12m} incidents (12m) · ${formatMoney(bureau.outstandingReportedExposures, bureau.currency, activeUser?.preferredLocale)} exposure`,
                            `${bureau.paymentIncidents12m} incident(s) (12 mois) · encours ${formatMoney(bureau.outstandingReportedExposures, bureau.currency, activeUser?.preferredLocale)}`
                          )
                        : tr('Unverified / No feed connected', 'Non vérifié / Aucun flux connecté'),
                    ],
                    [
                      tr('06. Latest Fiscal Performance', '06. Dernier exercice fiscal'),
                      fySummary
                        ? `${tr('Rev', 'CA')} ${formatMoney(financialYears[0]?.revenue, fySummary.currency, activeUser?.preferredLocale)} · EBITDA ${formatMoney(fySummary.ebitda, fySummary.currency, activeUser?.preferredLocale)}`
                        : tr('Refer to spread statements', 'Voir états financiers retraités'),
                    ],
                    [
                      tr('07. Multi-Year Trend', '07. Tendance pluriannuelle'),
                      tr(
                        `${financialYears.length} fiscal years evaluated (${financialYears.map((y) => y.label).join(', ')})`,
                        `${financialYears.length} exercice(s) analysé(s) (${financialYears.map((y) => y.label).join(', ')})`
                      ),
                    ],
                    [
                      tr('08. Liquidity & Working Capital', '08. Liquidité & BFR'),
                      `${tr('Current Ratio:', 'Liquidité générale :')} ${fySummary?.indicators.find((i) => i.key === 'currentRatio')?.formatted ?? '—'}`,
                    ],
                    [
                      tr('09. Solvency & Debt Capacity', '09. Solvabilité & capacité d’endettement'),
                      `${tr('Equity/Assets:', 'Autonomie fin. :')} ${fySummary?.indicators.find((i) => i.key === 'financialAutonomy')?.formatted ?? '—'} · ${tr('Debt/EBITDA:', 'Dette/EBE :')} ${fySummary?.indicators.find((i) => i.key === 'debtToEbitda')?.formatted ?? '—'}`,
                    ],
                    [
                      tr('10. Cash Flow & DSCR Analysis', '10. Flux de trésorerie & DSCR'),
                      `DSCR: ${fySummary?.indicators.find((i) => i.key === 'dscr')?.formatted ?? '—'}`,
                    ],
                    [
                      tr('11. Applied Methodology Profile', '11. Profil méthodologique appliqué'),
                      `${activeProfile.name} (${activeProfile.version})`,
                    ],
                    [
                      tr('12. Size-Based Quant / Qual Mix', '12. Pondération Quanti / Quali selon taille'),
                      `${activeProfile.quantQualWeightsBySize[company.companySize].quantitativePct}% ${tr('Quantitative', 'Quantitatif')} / ${activeProfile.quantQualWeightsBySize[company.companySize].qualitativePct}% ${tr('Qualitative', 'Qualitatif')}`,
                    ],
                    [
                      tr('13. Overall Weighted Score', '13. Score pondéré global'),
                      `${displayedEval.overallScore !== null ? `${displayedEval.overallScore}/100` : tr('Informational Only', 'Informatif uniquement')} · ${tr('Class:', 'Classe :')} ${riskClassLabel(displayedEval.riskClass)}`,
                    ],
                    [
                      tr('14. Institution Overlay Context', '14. Paramètres spécifiques établissement'),
                      selectedApp.assetLeaseDetails
                        ? `${tr('Leasing Residual:', 'Valeur résiduelle :')} ${formatMoney(selectedApp.assetLeaseDetails.estimatedResidualValue, selectedApp.currency, activeUser?.preferredLocale)}`
                        : selectedApp.factoringDetails
                        ? `${tr('Factoring Conc:', 'Concentration débiteur :')} ${selectedApp.factoringDetails.topDebtorConcentrationPct}%`
                        : tr('Standard commercial mandate', 'Mandat commercial standard'),
                    ],
                    [
                      tr('15. Threshold Policy Compliance', '15. Conformité aux seuils internes'),
                      displayedEval.thresholdWarnings.length > 0
                        ? displayedEval.thresholdWarnings.join(' | ')
                        : tr('All size thresholds satisfied', 'Tous les seuils du segment respectés'),
                    ],
                    [
                      tr('16. Missing / Unverified Data', '16. Données manquantes / non vérifiées'),
                      displayedEval.missingValues.length > 0
                        ? displayedEval.missingValues.join(', ')
                        : tr('None flagged', 'Aucune anomalie signalée'),
                    ],
                    [
                      tr('17. Illustrative EL & Guarantee', '17. EL indicative & garantie'),
                      `EL: ${formatMoney(expectedLossValue, selectedApp.currency, activeUser?.preferredLocale)} (PD ${pdInput}% × LGD ${lgdInput}%) · ${tr('Tier Guarantee Cap:', 'Plafond garantie :')} ${maxGuaranteeCap}%`,
                    ],
                    [
                      tr('18. Key Strengths & Mitigants', '18. Points forts & atténuants'),
                      displayedEval.strengths.join(' · ') || tr('No strengths logged', 'Aucun point fort saisi'),
                    ],
                    [
                      tr('19. Analyst Narrative & Override', '19. Commentaire analyste & dérogation'),
                      `${displayedEval.analystComments}${displayedEval.overrideApplied ? ` [${tr('OVERRIDE:', 'DÉROGATION :')} ${displayedEval.overrideApplied.justification}]` : ''}`,
                    ],
                    [
                      tr('20. Delegation & Governance Disclaimer', '20. Délégation & gouvernance'),
                      tr(
                        `Delegation: ${displayedEval.delegationLevel.replace(/_/g, ' ')}. Illustrative assessment only; binding decisions remain with authorized officers.`,
                        `Délégation : ${displayedEval.delegationLevel.replace(/_/g, ' ')}. Évaluation indicative uniquement ; les décisions engageantes appartiennent aux décideurs habilités.`
                      ),
                    ],
                  ].map(([title, content]) => (
                    <div key={title} className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200">
                      <div className="font-semibold text-[#10233F]">{title}</div>
                      <div className="mt-1 text-slate-600">{content}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </PortalLayout>
  );
};
