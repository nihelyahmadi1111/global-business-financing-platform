import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Info } from 'lucide-react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { DemoNoticeBanner } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import {
  findSectorBenchmarkCohort,
  ILLUSTRATIVE_SECTOR_BENCHMARKS,
} from '../../data/sectorBenchmarks.ts';
import { computeFinancialYearSummary } from '../../services/diagnosticEngine.ts';
import {
  buildDemoMetricSeries,
  calculateFinancialRatios,
  reconcileSourcesUses,
  simulateRepaymentSchedule,
} from '../../utils/financialCalculations.ts';
import { formatMoney } from '../../utils/localization.ts';

export const LenderFinancialAnalysis: React.FC = () => {
  const { workspace, apiRequest, toast } = useWorkspace();
  const { tr } = useLanguage();
  const [searchParams] = useSearchParams();
  const initialAppId = searchParams.get('appId') || 'APP-2026-014';

  const grantedApps = (workspace?.applications ?? []).filter((a) => a.accessGrantedForViewer);
  const [selectedAppId, setSelectedAppId] = useState(initialAppId);

  const application = grantedApps.find((a) => a.id === selectedAppId) ?? grantedApps[0];
  const company = workspace?.companies.find((c) => c.id === application?.companyId);
  const financialYears = (workspace?.financialYears ?? [])
    .filter((fy) => fy.companyId === application?.companyId)
    .sort((a, b) => a.fiscalYear - b.fiscalYear);
  const latestFy = financialYears[financialYears.length - 1] ?? null;
  const latestFySummary = latestFy ? computeFinancialYearSummary(latestFy) : null;
  const statement = workspace?.financialStatements.find((s) => s.applicationId === application?.id);
  const metric = workspace?.financialMetrics.find((m) => m.companyId === application?.companyId);
  const suRecord = workspace?.sourcesUses.find((s) => s.applicationId === application?.id);

  // Editable deterministic ratio inputs seeded from canonical FinancialYearRecord first, then statement
  const [rev, setRev] = useState(0);
  const [ebitda, setEbitda] = useState(0);
  const [currAssets, setCurrAssets] = useState(0);
  const [currLiab, setCurrLiab] = useState(0);
  const [debt, setDebt] = useState(0);
  const [equity, setEquity] = useState(0);
  const [ocf, setOcf] = useState(0);
  const [cfads, setCfads] = useState(0);
  const [debtService, setDebtService] = useState(0);

  // Repayment simulation controls (debt products only)
  const [principal, setPrincipal] = useState(250000);
  const [termMonths, setTermMonths] = useState(36);
  const [interestRate, setInterestRate] = useState(6.0);
  const [amortType, setAmortType] = useState<'annuity' | 'straight_line'>('annuity');
  const [graceMonths, setGraceMonths] = useState(0);
  const [frequency, setFrequency] = useState<'monthly' | 'quarterly'>('quarterly');
  const [revGrowth, setRevGrowth] = useState(4.0);
  const [opMargin, setOpMargin] = useState(12.4);
  const [activeScenario, setActiveScenario] = useState<'Base' | 'Downside' | 'Rate shock'>('Base');

  // Sources & Uses editable state
  const [uses, setUses] = useState(
    suRecord?.uses ?? [
      { id: 'u-1', label: 'Equipment & fit-out', amount: 145000, evidenceAttached: true },
      { id: 'u-2', label: 'Working capital', amount: 95000, evidenceAttached: true },
      { id: 'u-3', label: 'Installation / services', amount: 65000, evidenceAttached: true },
      { id: 'u-4', label: 'Contingency', amount: 45000, evidenceAttached: false },
    ]
  );
  const [sources, setSources] = useState(
    suRecord?.sources ?? [
      { id: 's-1', label: 'Own contribution', amount: 100000, evidenceAttached: true },
      { id: 's-2', label: 'Requested financing', amount: 250000, evidenceAttached: true },
    ]
  );

  // Benchmark cohort filters
  const [benchSector, setBenchSector] = useState(findSectorBenchmarkCohort(company?.sector).id);
  const [benchGeo, setBenchGeo] = useState('Europe / Configurable');
  const [benchPeriod, setBenchPeriod] = useState(latestFy?.label || 'FY 2025');

  // Sync inputs when switching selected application or canonical financial record
  useEffect(() => {
    if (!application) return;
    setPrincipal(application.amount);
    setTermMonths(application.desiredTermMonths);
    if (company?.sector) {
      setBenchSector(findSectorBenchmarkCohort(company.sector).id);
    }
    if (latestFy && latestFySummary) {
      const nextRev = latestFy.revenue ?? latestFy.productionOrOperatingRevenue ?? 0;
      const nextEbitda = latestFySummary.ebitda ?? 0;
      const nextOcf = latestFy.operatingCashFlow ?? latestFySummary.operatingCashFlowComputed ?? 0;
      const nextCfads = latestFy.cfads ?? latestFySummary.operatingCashFlowComputed ?? latestFySummary.ebitda ?? 0;
      setRev(nextRev);
      setEbitda(nextEbitda);
      setCurrAssets(latestFySummary.totalCurrentAssets ?? 0);
      setCurrLiab(latestFySummary.totalCurrentLiabilities ?? 0);
      setDebt(latestFySummary.totalFinancialDebt ?? 0);
      setEquity(latestFySummary.totalEquity ?? 0);
      setOcf(nextOcf);
      setCfads(nextCfads);
      setDebtService(latestFy.annualDebtService ?? 0);
      setBenchPeriod(latestFy.label);
      if (nextRev > 0) {
        setOpMargin(Number(((nextEbitda / nextRev) * 100).toFixed(1)));
      }
    } else if (statement) {
      const getV = (k: string) => statement.items.find((i) => i.key === k)?.value;
      const nextRev = getV('revenue') ?? metric?.revenue ?? 0;
      const nextEbitda = getV('ebitda') ?? metric?.ebitda ?? 0;
      setRev(nextRev);
      setEbitda(nextEbitda);
      setCurrAssets(getV('currentAssets') ?? 0);
      setCurrLiab(getV('currentLiabilities') ?? 0);
      setDebt(getV('interestBearingDebt') ?? 0);
      setEquity(getV('totalEquity') ?? 0);
      setOcf(getV('operatingCashFlow') ?? metric?.operatingCashFlow ?? 0);
      setCfads(getV('cfads') ?? nextEbitda);
      setDebtService(getV('scheduledDebtService') ?? 0);
      setBenchPeriod(statement.reportingPeriod);
    } else if (metric) {
      setRev(metric.revenue);
      setEbitda(metric.ebitda);
      setOcf(metric.operatingCashFlow);
      setCfads(metric.ebitda);
      setBenchPeriod(metric.reportingPeriod);
    }
    if (suRecord) {
      setUses(suRecord.uses);
      setSources(suRecord.sources);
    }
  }, [application?.id, latestFy?.id, statement?.id]);

  const currency = latestFy?.currency || application?.currency || '';
  const reportingPeriodLabel = latestFy?.label || statement?.reportingPeriod || 'FY 2025';
  const dataSourceLabel = latestFy
    ? tr(
        `Canonical Financial Diagnostic (${latestFy.label} · ${latestFy.validationStatus})`,
        `Diagnostic financier canonique (${latestFy.label} · ${latestFy.validationStatus})`
      )
    : statement
    ? tr(
        `Application Financial Statement (${statement.reportingPeriod})`,
        `État financier du dossier (${statement.reportingPeriod})`
      )
    : tr('No filed financial statements (manual modeling)', 'Aucun état financier déposé (modélisation manuelle)');

  const ratios = calculateFinancialRatios({
    revenue: rev,
    ebitda,
    currentAssets: currAssets,
    currentLiabilities: currLiab,
    interestBearingDebt: debt,
    totalEquity: equity,
    cashFlowAvailableForDebtService: cfads,
    scheduledPrincipalAndInterest: debtService,
    operatingCashFlow: ocf,
    currency,
    reportingPeriod: reportingPeriodLabel,
  });

  const applyScenarioPreset = (scenario: 'Base' | 'Downside' | 'Rate shock') => {
    setActiveScenario(scenario);
    const baselineMargin = rev > 0 ? Number(((ebitda / rev) * 100).toFixed(1)) : 12.4;
    if (scenario === 'Base') {
      setRevGrowth(4.0);
      setInterestRate(6.0);
      setOpMargin(baselineMargin);
    } else if (scenario === 'Downside') {
      setRevGrowth(-10.0);
      setInterestRate(6.0);
      setOpMargin(Number(Math.max(1, baselineMargin - 2.0).toFixed(1)));
    } else {
      setRevGrowth(4.0);
      setInterestRate(8.0);
      setOpMargin(baselineMargin);
    }
  };

  const simResult = simulateRepaymentSchedule({
    principal,
    currency,
    termMonths,
    annualInterestRatePct: interestRate,
    amortizationType: amortType,
    gracePeriodMonths: graceMonths,
    paymentFrequency: frequency,
    baseAnnualRevenue: rev,
    revenueGrowthPct: revGrowth,
    operatingMarginPct: opMargin,
    cfadsConversionRatio: ebitda > 0 ? cfads / ebitda : 0.6,
    existingAnnualDebtService: debtService,
  });

  const suReconciliation = reconcileSourcesUses(sources, uses);
  const series =
    financialYears.length > 0
      ? financialYears.map((fy) => {
          const s = computeFinancialYearSummary(fy);
          return {
            id: fy.id,
            reportingPeriod: fy.label,
            revenue: fy.revenue ?? fy.productionOrOperatingRevenue ?? 0,
            ebitda: s.ebitda ?? 0,
            currency: fy.currency || currency,
            isCanonical: true,
          };
        })
      : metric
      ? buildDemoMetricSeries(metric).map((m) => ({
          id: m.id,
          reportingPeriod: m.reportingPeriod,
          revenue: m.revenue,
          ebitda: m.ebitda,
          currency: m.currency,
          isCanonical: false,
        }))
      : [];

  const handleSaveSourcesUses = async () => {
    if (!application) return;
    await apiRequest(`/api/sources-uses/${application.id}`, {
      method: 'PUT',
      body: JSON.stringify({ currency, sources, uses }),
    });
    toast(tr('Sources & Uses saved and reconciled.', 'Emplois & Ressources enregistrés et équilibrés.'), 'success');
  };

  const currentRatioVal = ratios.find((r) => r.key === 'currentRatio')?.value ?? null;
  const debtEqVal = ratios.find((r) => r.key === 'debtToEquity')?.value ?? null;
  const ebitdaMarginVal = ratios.find((r) => r.key === 'ebitdaMarginPct')?.value ?? null;
  const activeCohort = findSectorBenchmarkCohort(benchSector);

  const benchmarks = [
    {
      metric: tr('EBITDA Margin (%)', 'Marge EBITDA (%)'),
      company: ebitdaMarginVal !== null ? `${ebitdaMarginVal.toFixed(1)}%` : 'N/A',
      peer: `${activeCohort.ebitdaMarginPct.toFixed(1)}%`,
    },
    {
      metric: tr('Revenue Growth (%)', 'Croissance du CA (%)'),
      company: `${revGrowth.toFixed(1)}%`,
      peer: `${activeCohort.revenueGrowthPct.toFixed(1)}%`,
    },
    {
      metric: tr('Debt / Equity', 'Dette / Fonds propres'),
      company: debtEqVal !== null ? `${debtEqVal.toFixed(2)}x` : 'N/A',
      peer: `${activeCohort.debtToEquity.toFixed(2)}x`,
    },
    {
      metric: tr('Current Ratio', 'Ratio de liquidité générale'),
      company: currentRatioVal !== null ? `${currentRatioVal.toFixed(2)}x` : 'N/A',
      peer: `${activeCohort.currentRatio.toFixed(2)}x`,
    },
  ];

  return (
    <PortalLayout portalType="lender">
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#10233F]">{tr('Financial Analysis & Modeling', 'Analyse & Modélisation financière')}</h1>
            <p className="mt-1 text-sm text-slate-600">
              {tr(
                'Deterministic ratio engine, multi-year statements, debt repayment stress testing, Sources & Uses, and illustrative benchmarking.',
                'Calcul déterministe des ratios, états pluriannuels, simulation de remboursement, Emplois & Ressources et comparatifs sectoriels indicatifs.'
              )}
            </p>
          </div>
          <select
            aria-label={tr('Select application case', 'Sélectionner un dossier')}
            value={application?.id ?? ''}
            onChange={(e) => setSelectedAppId(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-[#10233F]"
          >
            {grantedApps.map((a) => (
              <option key={a.id} value={a.id}>
                {a.id} ({a.currency} {a.amount.toLocaleString()})
              </option>
            ))}
          </select>
        </div>

        <DemoNoticeBanner
          text={tr(
            'All financial ratios and amortization schedules are computed deterministically in TypeScript utility functions—never by LLM text generation. Seeded data and scenarios are illustrative demo assumptions, not market quotes.',
            'Tous les ratios et tableaux d’amortissement sont calculés de façon déterministe par formules — jamais par génération de texte. Les données et scénarios sont purement illustratifs.'
          )}
        />

        {/* B. KPI Cards & Multi-Year Chart */}
        <section className="space-y-4">
          <div className="text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg px-3.5 py-2 flex items-center justify-between gap-3">
            <span>
              {tr('Active data source:', 'Source active des données :')} <strong className="text-[#10233F]">{dataSourceLabel}</strong>
            </span>
            {company && <span className="text-slate-500">{company.legalName}</span>}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">{tr('Revenue', 'Chiffre d’affaires')}</div>
              <div className="mt-1.5 font-mono text-lg font-bold text-[#10233F] tabular-nums">
                {formatMoney(rev, currency)}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">{reportingPeriodLabel}</div>
            </div>
            {ratios.map((r) => (
              <div key={r.key} className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="flex items-center justify-between gap-1 text-xs text-slate-500">
                  <span>{r.label}</span>
                  <span title={`${r.formula} — ${r.definitionNote}`}>
                    <Info className="w-3.5 h-3.5 text-slate-400" />
                  </span>
                </div>
                <div className="mt-1.5 font-mono text-lg font-bold text-[#10233F] tabular-nums">
                  {r.formatted}
                </div>
                <div className="mt-1 text-[11px] text-slate-500 truncate" title={r.formula}>
                  {r.formula}
                </div>
                {r.warnings.length > 0 && (
                  <div className="mt-1 text-[11px] text-amber-700">{r.warnings[0]}</div>
                )}
              </div>
            ))}
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">{tr('Operating Cash Flow', 'Flux de trésorerie d’exploitation')}</div>
              <div className="mt-1.5 font-mono text-lg font-bold text-[#10233F] tabular-nums">
                {formatMoney(ocf, currency)}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">{reportingPeriodLabel}</div>
            </div>
          </div>

          {/* Multi-year SVG bar chart */}
          {series.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-base font-semibold text-[#10233F]">
                  {tr('Multi-Year Revenue & EBITDA Trend', 'Évolution pluriannuelle CA & EBITDA')} ({currency || tr('Currency pending', 'Devise requise')} · {series[0]?.isCanonical ? tr('Canonical Diagnostic', 'Diagnostic canonique') : tr('Illustrative extrapolated', 'Extrapolation indicative')})
                </h2>
                <span className="text-xs text-slate-500">{series.length} {tr('period(s)', 'exercice(s)')}</span>
              </div>
              <div
                className="grid gap-6 items-end h-44 pt-4 border-b border-slate-200 pb-2"
                style={{ gridTemplateColumns: `repeat(${Math.max(1, series.length)}, minmax(0, 1fr))` }}
              >
                {series.map((row) => {
                  const maxRev = Math.max(...series.map((s) => s.revenue), 1);
                  const revH = Math.round((row.revenue / maxRev) * 100);
                  const ebitdaH = Math.max(8, Math.round((Math.max(0, row.ebitda) / maxRev) * 100));
                  return (
                    <div key={row.id} className="flex flex-col items-center h-full justify-end">
                      <div className="flex items-end gap-2 w-full justify-center h-32">
                        <div
                          style={{ height: `${revH}%` }}
                          className="w-10 bg-[#10233F] rounded-t"
                          title={`${tr('Revenue', 'CA')}: ${formatMoney(row.revenue, row.currency)}`}
                        />
                        <div
                          style={{ height: `${ebitdaH}%` }}
                          className="w-10 bg-[#B89555] rounded-t"
                          title={`EBITDA: ${formatMoney(row.ebitda, row.currency)}`}
                        />
                      </div>
                      <div className="mt-2 text-xs font-medium text-[#10233F]">{row.reportingPeriod}</div>
                      <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                        {formatMoney(row.revenue, row.currency)}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 flex items-center gap-6 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 bg-[#10233F] inline-block rounded-sm" /> {tr('Revenue', 'Chiffre d’affaires')}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 bg-[#B89555] inline-block rounded-sm" /> EBITDA
                </span>
              </div>
            </div>
          )}
        </section>

        {/* A & C: Editable Structured Statement Inputs & Deterministic Ratio Inspection */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {tr('A. Structured Statement Inputs & Deterministic Ratio Definitions', 'A. Données financières structurées & Ratios déterministes')} ({currency || tr('No currency', 'Aucune devise')})
              </h2>
              <p className="text-xs text-slate-500">
                {tr(
                  'Edit any figure below to verify divide-by-zero safeguards, negative-equity handling, and CFADS-strict DSCR.',
                  'Modifiez tout montant ci-dessous pour vérifier la gestion des divisions par zéro, fonds propres négatifs et DSCR sur CFADS.'
                )}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              [tr('Revenue', 'Chiffre d’affaires'), rev, setRev],
              ['EBITDA', ebitda, setEbitda],
              [tr('Current Assets', 'Actif circulant'), currAssets, setCurrAssets],
              [tr('Current Liabilities', 'Passif circulant'), currLiab, setCurrLiab],
              [tr('Interest-Bearing Debt', 'Dette financière'), debt, setDebt],
              [tr('Total Equity', 'Fonds propres'), equity, setEquity],
              [tr('Operating Cash Flow', 'Flux d’exploitation'), ocf, setOcf],
              [tr('CFADS (DSCR Numerator)', 'CFADS (numérateur DSCR)'), cfads, setCfads],
              [tr('Scheduled P+I Service', 'Service de dette (K+I)'), debtService, setDebtService],
            ].map(([label, val, setter]) => (
              <div key={String(label)}>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  {String(label)} ({currency || '—'})
                </label>
                <input
                  type="number"
                  value={Number(val)}
                  onChange={(e) => (setter as React.Dispatch<React.SetStateAction<number>>)(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-lg"
                />
              </div>
            ))}
          </div>

          <div className="overflow-x-auto pt-2">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F8FB] text-slate-600">
                  <th className="py-2.5 px-3">{tr('Ratio', 'Ratio')}</th>
                  <th className="py-2.5 px-3">{tr('Formula & Definition', 'Formule & Définition')}</th>
                  <th className="py-2.5 px-3 text-right">{tr('Numerator', 'Numérateur')}</th>
                  <th className="py-2.5 px-3 text-right">{tr('Denominator', 'Dénominateur')}</th>
                  <th className="py-2.5 px-3 text-right">{tr('Computed Value', 'Valeur calculée')}</th>
                  <th className="py-2.5 px-3">{tr('Data Quality / Safeguard', 'Qualité / Garde-fou')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ratios.map((r) => (
                  <tr key={r.key}>
                    <td className="py-2.5 px-3 font-semibold text-[#10233F]">{r.label}</td>
                    <td className="py-2.5 px-3 text-slate-600">
                      <div className="font-mono text-[11px]">{r.formula}</div>
                      <div className="text-[11px] text-slate-500">{r.definitionNote}</div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatMoney(r.numeratorValue, r.currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatMoney(r.denominatorValue, r.currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-[#10233F] tabular-nums">
                      {r.formatted}
                    </td>
                    <td className="py-2.5 px-3">
                      {r.warnings.length === 0 ? (
                        <span className="text-emerald-700">{tr('Valid', 'Valide')} · {r.reportingPeriod}</span>
                      ) : (
                        <span className="text-amber-700 font-medium">{r.warnings.join(' ')}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* D. Debt Repayment Simulation */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-100">
            <div>
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {tr('D. Repayment Simulation (Debt Products Only · Illustrative)', 'D. Simulation de remboursement (Produits de dette · Indicatif)')}
              </h2>
              <p className="text-xs text-slate-500">
                {tr(
                  'Editable demo assumptions (not market quotes or guaranteed outcomes). Equity instruments do not use debt amortization.',
                  'Hypothèses de démonstration modifiables (sans valeur d’offre bancaire). Les prises de participation ne suivent pas un tableau d’amortissement.'
                )}
              </p>
            </div>
            <div className="inline-flex p-1 bg-[#F6F8FB] border border-slate-200 rounded-lg">
              {(['Base', 'Downside', 'Rate shock'] as const).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => applyScenarioPreset(sc)}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors ${
                    activeScenario === sc ? 'bg-[#10233F] text-white' : 'text-slate-600'
                  }`}
                >
                  {sc === 'Base'
                    ? tr('Base (+4% rev, 6.0%)', 'Base (+4 % CA, 6,0 %)')
                    : sc === 'Downside'
                    ? tr('Downside (-10% rev, 6.0%)', 'Dégradé (-10 % CA, 6,0 %)')
                    : tr('Rate shock (+4% rev, 8.0%)', 'Choc taux (+4 % CA, 8,0 %)')}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">{tr('Principal', 'Capital')} ({currency || '—'})</label>
              <input
                type="number"
                value={principal}
                onChange={(e) => setPrincipal(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">{tr('Term (Months)', 'Durée (mois)')}</label>
              <input
                type="number"
                value={termMonths}
                onChange={(e) => setTermMonths(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">{tr('Interest Rate (%)', 'Taux d’intérêt (%)')}</label>
              <input
                type="number"
                step="0.25"
                value={interestRate}
                onChange={(e) => setInterestRate(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">{tr('Amortization', 'Amortissement')}</label>
              <select
                value={amortType}
                onChange={(e) => setAmortType(e.target.value as 'annuity' | 'straight_line')}
                className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="annuity">{tr('Annuity', 'Échéances constantes')}</option>
                <option value="straight_line">{tr('Straight-line', 'Amortissement linéaire')}</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">{tr('Grace (Months)', 'Différé (mois)')}</label>
              <input
                type="number"
                min={0}
                value={graceMonths}
                onChange={(e) => setGraceMonths(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">{tr('Frequency', 'Périodicité')}</label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as 'monthly' | 'quarterly')}
                className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="quarterly">{tr('Quarterly', 'Trimestrielle')}</option>
                <option value="monthly">{tr('Monthly', 'Mensuelle')}</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">{tr('Rev Growth (%)', 'Croissance CA (%)')}</label>
              <input
                type="number"
                step="0.5"
                value={revGrowth}
                onChange={(e) => setRevGrowth(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-[#F6F8FB] border border-slate-200 rounded-lg p-4 text-xs">
            <div>
              <div className="text-slate-500">{tr('First Regular Payment', 'Première échéance normale')}</div>
              <div className="font-mono font-bold text-sm text-[#10233F] tabular-nums">
                {formatMoney(Math.round(simResult.firstRegularPayment), currency)}
              </div>
            </div>
            <div>
              <div className="text-slate-500">{tr('Total Interest', 'Total des intérêts')}</div>
              <div className="font-mono font-bold text-sm text-[#10233F] tabular-nums">
                {formatMoney(Math.round(simResult.totalInterest), currency)}
              </div>
            </div>
            <div>
              <div className="text-slate-500">{tr('Minimum Projected DSCR', 'DSCR prévisionnel min')}</div>
              <div className={`font-mono font-bold text-sm tabular-nums ${(simResult.minDscr ?? 0) < 1.0 ? 'text-red-700' : 'text-[#10233F]'}`}>
                {simResult.minDscr !== null ? `${simResult.minDscr.toFixed(2)}x` : tr('N/A', 'N/D')}
              </div>
            </div>
            <div>
              <div className="text-slate-500">{tr('Average Projected DSCR', 'DSCR prévisionnel moyen')}</div>
              <div className="font-mono font-bold text-sm text-[#10233F] tabular-nums">
                {simResult.avgDscr !== null ? `${simResult.avgDscr.toFixed(2)}x` : tr('N/A', 'N/D')}
              </div>
            </div>
          </div>

          {simResult.warnings.length > 0 && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
              {simResult.warnings.join(' ')}
            </div>
          )}

          <div className="overflow-x-auto max-h-64 overflow-y-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-[#F6F8FB] border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2 px-3">{tr('Period', 'Période')}</th>
                  <th className="py-2 px-3 text-right">{tr('Beg Balance', 'Capital début')}</th>
                  <th className="py-2 px-3 text-right">{tr('Payment', 'Échéance')}</th>
                  <th className="py-2 px-3 text-right">{tr('Principal', 'Capital')}</th>
                  <th className="py-2 px-3 text-right">{tr('Interest', 'Intérêts')}</th>
                  <th className="py-2 px-3 text-right">{tr('End Balance', 'Capital fin')}</th>
                  <th className="py-2 px-3 text-right">{tr('Proj. CFADS', 'CFADS prév.')}</th>
                  <th className="py-2 px-3 text-right">{tr('Proj. DSCR', 'DSCR prév.')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {simResult.schedule.slice(0, 16).map((row) => (
                  <tr key={row.periodIndex}>
                    <td className="py-2 px-3 font-semibold text-[#10233F]">{row.periodLabel}</td>
                    <td className="py-2 px-3 text-right">{formatMoney(Math.round(row.beginningBalance), currency)}</td>
                    <td className="py-2 px-3 text-right">{formatMoney(Math.round(row.payment), currency)}</td>
                    <td className="py-2 px-3 text-right">{formatMoney(Math.round(row.principal), currency)}</td>
                    <td className="py-2 px-3 text-right">{formatMoney(Math.round(row.interest), currency)}</td>
                    <td className="py-2 px-3 text-right">{formatMoney(Math.round(row.endingBalance), currency)}</td>
                    <td className="py-2 px-3 text-right">{formatMoney(row.annualizedProjectedCfads, currency)}</td>
                    <td className={`py-2 px-3 text-right font-semibold ${(row.projectedDscr ?? 0) < 1.0 ? 'text-red-700' : 'text-[#10233F]'}`}>
                      {row.projectedDscr !== null ? `${row.projectedDscr.toFixed(2)}x` : tr('N/A', 'N/D')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* E & F: Sources & Uses + Benchmarking */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* E. Sources & Uses */}
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {tr('E. Sources & Uses', 'E. Plan de financement (Emplois & Ressources)')} ({currency || tr('No currency', 'Aucune devise')})
              </h2>
              <button
                type="button"
                onClick={handleSaveSourcesUses}
                className="px-3 py-1.5 text-xs font-medium text-white bg-[#10233F] rounded-lg"
              >
                {tr('Save Sources & Uses', 'Enregistrer')}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <div className="font-semibold text-[#10233F] mb-2">{tr('Uses', 'Emplois (Besoins)')}</div>
                <div className="space-y-2">
                  {uses.map((u, idx) => (
                    <div key={u.id} className="flex items-center gap-2">
                      <span className="flex-1 truncate text-slate-700">{u.label}</span>
                      <input
                        type="number"
                        value={u.amount}
                        onChange={(e) => {
                          const next = [...uses];
                          next[idx] = { ...next[idx], amount: Number(e.target.value) };
                          setUses(next);
                        }}
                        className="w-24 px-2 py-1 font-mono tabular-nums border border-slate-200 rounded text-right"
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-3 pt-2 border-t border-slate-100 font-mono font-semibold text-[#10233F]">
                  {tr('Total Uses:', 'Total emplois :')} {formatMoney(suReconciliation.totalUses, currency)}
                </div>
              </div>

              <div>
                <div className="font-semibold text-[#10233F] mb-2">{tr('Sources', 'Ressources')}</div>
                <div className="space-y-2">
                  {sources.map((s, idx) => (
                    <div key={s.id} className="flex items-center gap-2">
                      <span className="flex-1 truncate text-slate-700">{s.label}</span>
                      <input
                        type="number"
                        value={s.amount}
                        onChange={(e) => {
                          const next = [...sources];
                          next[idx] = { ...next[idx], amount: Number(e.target.value) };
                          setSources(next);
                        }}
                        className="w-24 px-2 py-1 font-mono tabular-nums border border-slate-200 rounded text-right"
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-3 pt-2 border-t border-slate-100 font-mono font-semibold text-[#10233F]">
                  {tr('Total Sources:', 'Total ressources :')} {formatMoney(suReconciliation.totalSources, currency)}
                </div>
              </div>
            </div>

            <div
              className={`p-3 rounded-lg border text-xs ${
                suReconciliation.isReconciled
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              {suReconciliation.isReconciled
                ? tr('Reconciled: Total Sources match Total Uses.', 'Équilibré : le total des ressources correspond aux emplois.')
                : `${tr('Unreconciled difference:', 'Écart non équilibré :')} ${formatMoney(suReconciliation.difference, currency)}.`}
              {suReconciliation.missingEvidenceItems.length > 0 && (
                <div className="mt-1 text-amber-800">
                  {tr('Evidence missing for:', 'Justificatifs manquants pour :')} {suReconciliation.missingEvidenceItems.join(', ')}
                </div>
              )}
            </div>
          </section>

          {/* F. Illustrative Peer Benchmarking */}
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {tr('F. Peer Benchmarking (Illustrative Demo Only)', 'F. Comparatif sectoriel (Démo illustrative)')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {tr(activeCohort.note_en, activeCohort.note_fr)}{' '}
                {tr(
                  'Comparisons use dimensionless ratios only to avoid misleading cross-currency nominal comparisons.',
                  'Les comparaisons reposent uniquement sur des ratios sans dimension pour éviter tout biais inter-devises.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <select
                value={benchSector}
                onChange={(e) => setBenchSector(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {ILLUSTRATIVE_SECTOR_BENCHMARKS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {tr(c.label_en, c.label_fr)}
                  </option>
                ))}
              </select>
              <select
                value={benchGeo}
                onChange={(e) => setBenchGeo(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="Europe / Configurable">{tr('Europe / Configurable', 'Europe / Configurable')}</option>
                <option value="North America / Configurable">{tr('North America / Configurable', 'Amérique du Nord / Configurable')}</option>
                <option value="Asia-Pacific / Configurable">{tr('Asia-Pacific / Configurable', 'Asie-Pacifique / Configurable')}</option>
              </select>
              <select
                value={benchPeriod}
                onChange={(e) => setBenchPeriod(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {financialYears.length > 0 ? (
                  financialYears.map((fy) => (
                    <option key={fy.id} value={fy.label}>
                      {fy.label}
                    </option>
                  ))
                ) : (
                  <>
                    <option value="FY 2025">{tr('FY 2025', 'Exercice 2025')}</option>
                    <option value="FY 2024">{tr('FY 2024', 'Exercice 2024')}</option>
                  </>
                )}
              </select>
            </div>

            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F8FB] text-slate-600">
                  <th className="py-2.5 px-3">{tr('Ratio / Relative Metric', 'Ratio / Indicateur relatif')}</th>
                  <th className="py-2.5 px-3 text-right">{tr('Company', 'Entreprise')}</th>
                  <th className="py-2.5 px-3 text-right">{tr('Illustrative Peer Median', 'Médiane sectorielle indicative')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {benchmarks.map((b) => (
                  <tr key={b.metric}>
                    <td className="py-2.5 px-3 font-medium text-[#10233F]">{b.metric}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-[#10233F]">
                      {b.company}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                      {b.peer}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      </div>
    </PortalLayout>
  );
};
