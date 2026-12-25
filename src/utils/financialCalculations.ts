import type { FinancialMetric } from '../types/domain.ts';
import {
  buildAmortizationSchedule,
  computeCurrentRatio,
  computeDebtToEquity,
  computeDscr,
  computeEbitdaMarginPct,
} from '../services/financialMath.ts';

export interface RatioInputs {
  revenue: number | null;
  ebitda: number | null;
  currentAssets: number | null;
  currentLiabilities: number | null;
  interestBearingDebt: number | null;
  totalEquity: number | null;
  cashFlowAvailableForDebtService: number | null;
  scheduledPrincipalAndInterest: number | null;
  operatingCashFlow: number | null;
  currency: string;
  reportingPeriod: string;
}

export interface ComputedRatio {
  key: 'currentRatio' | 'debtToEquity' | 'ebitdaMarginPct' | 'dscr';
  label: string;
  value: number | null;
  formatted: string;
  formula: string;
  definitionNote: string;
  numeratorLabel: string;
  numeratorValue: number | null;
  denominatorLabel: string;
  denominatorValue: number | null;
  currency: string;
  reportingPeriod: string;
  warnings: string[];
}

export function calculateFinancialRatios(inputs: RatioInputs): ComputedRatio[] {
  const {
    revenue,
    ebitda,
    currentAssets,
    currentLiabilities,
    interestBearingDebt,
    totalEquity,
    cashFlowAvailableForDebtService,
    scheduledPrincipalAndInterest,
    currency,
    reportingPeriod,
  } = inputs;

  // 1. Current Ratio = Current Assets / Current Liabilities
  const crWarnings: string[] = [];
  const currentRatio = computeCurrentRatio(currentAssets, currentLiabilities);
  if (currentAssets === null || currentLiabilities === null) {
    crWarnings.push('Missing current assets or current liabilities input.');
  } else if (currentLiabilities <= 0) {
    crWarnings.push('Current liabilities must be greater than zero to compute Current Ratio.');
  }

  // 2. Debt / Equity = Interest-Bearing Debt / Total Equity
  const deWarnings: string[] = [];
  const debtToEquity = computeDebtToEquity(interestBearingDebt, totalEquity);
  if (interestBearingDebt === null || totalEquity === null) {
    deWarnings.push('Missing interest-bearing debt or equity input.');
  } else if (totalEquity < 0) {
    deWarnings.push('Negative equity detected; Debt/Equity ratio is not meaningful.');
  } else if (totalEquity === 0) {
    deWarnings.push('Total equity is zero; divide-by-zero safeguard triggered.');
  }

  // 3. EBITDA Margin = (EBITDA / Revenue) * 100
  const emWarnings: string[] = [];
  const ebitdaMarginPct = computeEbitdaMarginPct(ebitda, revenue);
  if (ebitda === null || revenue === null) {
    emWarnings.push('Missing EBITDA or revenue input.');
  } else if (revenue <= 0) {
    emWarnings.push('Revenue must be positive to compute EBITDA margin.');
  }

  // 4. DSCR = Cash Flow Available for Debt Service / (Scheduled Principal + Interest)
  const dscrWarnings: string[] = [];
  const dscr = computeDscr(cashFlowAvailableForDebtService, scheduledPrincipalAndInterest);
  if (cashFlowAvailableForDebtService === null || scheduledPrincipalAndInterest === null) {
    dscrWarnings.push('Missing CFADS or scheduled debt service input.');
  } else if (scheduledPrincipalAndInterest <= 0) {
    dscrWarnings.push('Scheduled principal and interest must be positive to compute DSCR.');
  } else if (dscr !== null && dscr < 1.0) {
    dscrWarnings.push('DSCR is below 1.00x; cash flow does not fully cover scheduled debt service.');
  }

  return [
    {
      key: 'currentRatio',
      label: 'Current Ratio',
      value: currentRatio,
      formatted: currentRatio !== null ? `${currentRatio.toFixed(2)}x` : 'N/A',
      formula: 'Current Assets / Current Liabilities',
      definitionNote: 'Measures short-term liquidity coverage.',
      numeratorLabel: 'Current Assets',
      numeratorValue: currentAssets,
      denominatorLabel: 'Current Liabilities',
      denominatorValue: currentLiabilities,
      currency,
      reportingPeriod,
      warnings: crWarnings,
    },
    {
      key: 'debtToEquity',
      label: 'Debt / Equity',
      value: debtToEquity,
      formatted: debtToEquity !== null ? `${debtToEquity.toFixed(2)}x` : 'N/A',
      formula: 'Interest-Bearing Debt / Total Equity',
      definitionNote: 'Uses interest-bearing debt only (excludes trade payables).',
      numeratorLabel: 'Interest-Bearing Debt',
      numeratorValue: interestBearingDebt,
      denominatorLabel: 'Total Equity',
      denominatorValue: totalEquity,
      currency,
      reportingPeriod,
      warnings: deWarnings,
    },
    {
      key: 'ebitdaMarginPct',
      label: 'EBITDA Margin',
      value: ebitdaMarginPct,
      formatted: ebitdaMarginPct !== null ? `${ebitdaMarginPct.toFixed(1)}%` : 'N/A',
      formula: '(EBITDA / Revenue) × 100',
      definitionNote: 'Operating profitability before interest, taxes, depreciation, and amortization.',
      numeratorLabel: 'EBITDA',
      numeratorValue: ebitda,
      denominatorLabel: 'Revenue',
      denominatorValue: revenue,
      currency,
      reportingPeriod,
      warnings: emWarnings,
    },
    {
      key: 'dscr',
      label: 'DSCR',
      value: dscr,
      formatted: dscr !== null ? `${dscr.toFixed(2)}x` : 'N/A',
      formula: 'CFADS / (Scheduled Principal + Interest)',
      definitionNote: 'Numerator strictly uses Cash Flow Available for Debt Service (CFADS), never substituted silently with EBITDA.',
      numeratorLabel: 'Cash Flow Available for Debt Service (CFADS)',
      numeratorValue: cashFlowAvailableForDebtService,
      denominatorLabel: 'Scheduled Principal + Interest',
      denominatorValue: scheduledPrincipalAndInterest,
      currency,
      reportingPeriod,
      warnings: dscrWarnings,
    },
  ];
}

export interface RepaymentSimulationParams {
  principal: number;
  currency: string;
  termMonths: number;
  annualInterestRatePct: number;
  amortizationType: 'annuity' | 'straight_line';
  gracePeriodMonths: number;
  paymentFrequency: 'monthly' | 'quarterly';
  baseAnnualRevenue: number;
  revenueGrowthPct: number;
  operatingMarginPct: number;
  cfadsConversionRatio: number; // fraction of EBITDA available for debt service (e.g. 0.605)
  existingAnnualDebtService: number;
}

export interface AmortizationPeriodRow {
  periodIndex: number;
  periodLabel: string;
  beginningBalance: number;
  payment: number;
  principal: number;
  interest: number;
  endingBalance: number;
  annualizedProjectedRevenue: number;
  annualizedProjectedCfads: number;
  totalAnnualizedDebtService: number;
  projectedDscr: number | null;
}

export interface RepaymentSimulationResult {
  schedule: AmortizationPeriodRow[];
  totalInterest: number;
  totalPayments: number;
  firstRegularPayment: number;
  minDscr: number | null;
  avgDscr: number | null;
  warnings: string[];
}

export function simulateRepaymentSchedule(params: RepaymentSimulationParams): RepaymentSimulationResult {
  const {
    principal,
    termMonths,
    annualInterestRatePct,
    amortizationType,
    gracePeriodMonths,
    paymentFrequency,
    baseAnnualRevenue,
    revenueGrowthPct,
    operatingMarginPct,
    cfadsConversionRatio,
    existingAnnualDebtService,
  } = params;

  const warnings: string[] = [];
  if (principal <= 0 || termMonths <= 0) {
    return {
      schedule: [],
      totalInterest: 0,
      totalPayments: 0,
      firstRegularPayment: 0,
      minDscr: null,
      avgDscr: null,
      warnings: ['Principal and term must be greater than zero.'],
    };
  }

  const periodsPerYear = paymentFrequency === 'quarterly' ? 4 : 12;
  const monthsPerPeriod = paymentFrequency === 'quarterly' ? 3 : 1;
  const totalPeriods = Math.max(1, Math.round(termMonths / monthsPerPeriod));
  const gracePeriods = Math.min(totalPeriods - 1, Math.max(0, Math.round(gracePeriodMonths / monthsPerPeriod)));

  const built = buildAmortizationSchedule({
    principal,
    annualRatePct: annualInterestRatePct,
    totalPeriods,
    periodsPerYear,
    amortizationType,
    gracePeriods,
  });

  const schedule: AmortizationPeriodRow[] = [];
  let minDscr: number | null = null;
  let dscrSum = 0;
  let dscrCount = 0;

  for (const row of built.rows) {
    const yearElapsed = (row.period - 1) / periodsPerYear;
    const annualizedProjectedRevenue = baseAnnualRevenue * Math.pow(1 + revenueGrowthPct / 100, yearElapsed);
    const annualizedEbitda = annualizedProjectedRevenue * (operatingMarginPct / 100);
    const annualizedProjectedCfads = annualizedEbitda * cfadsConversionRatio;
    const newFacilityAnnualizedDs = row.payment * periodsPerYear;
    const totalAnnualizedDebtService = existingAnnualDebtService + newFacilityAnnualizedDs;
    const projectedDscr = computeDscr(annualizedProjectedCfads, totalAnnualizedDebtService);

    if (projectedDscr !== null) {
      if (minDscr === null || projectedDscr < minDscr) minDscr = projectedDscr;
      dscrSum += projectedDscr;
      dscrCount += 1;
    }

    schedule.push({
      periodIndex: row.period,
      periodLabel: paymentFrequency === 'quarterly' ? `Q${row.period}` : `M${row.period}`,
      beginningBalance: row.beginningBalance,
      payment: row.payment,
      principal: row.principal,
      interest: row.interest,
      endingBalance: row.remainingBalance,
      annualizedProjectedRevenue: Number(annualizedProjectedRevenue.toFixed(0)),
      annualizedProjectedCfads: Number(annualizedProjectedCfads.toFixed(0)),
      totalAnnualizedDebtService: Number(totalAnnualizedDebtService.toFixed(0)),
      projectedDscr,
    });
  }

  if (minDscr !== null && minDscr < 1.0) {
    warnings.push(`Minimum projected DSCR (${minDscr.toFixed(2)}x) falls below 1.00x under these assumptions.`);
  } else if (minDscr !== null && minDscr < 1.15) {
    warnings.push(`Minimum projected DSCR (${minDscr.toFixed(2)}x) leaves narrow cash-flow buffer (<1.15x).`);
  }

  return {
    schedule,
    totalInterest: built.totalInterest,
    totalPayments: built.totalPayment,
    firstRegularPayment: built.firstRegularPayment,
    minDscr,
    avgDscr: dscrCount > 0 ? Number((dscrSum / dscrCount).toFixed(2)) : null,
    warnings,
  };
}

export function reconcileSourcesUses(
  sources: { id: string; label: string; amount: number; evidenceAttached: boolean; currency?: string }[],
  uses: { id: string; label: string; amount: number; evidenceAttached: boolean; currency?: string }[],
  expectedCurrency?: string
) {
  const totalSources = sources.reduce((acc, s) => acc + (Number(s.amount) || 0), 0);
  const totalUses = uses.reduce((acc, u) => acc + (Number(u.amount) || 0), 0);
  const difference = totalSources - totalUses;

  const currencyWarnings: string[] = [];
  const validCurrencies = new Set<string>();
  const checkCurrency = (label: string, raw?: string) => {
    if (raw === undefined || raw === null || raw.trim() === '') return;
    const norm = raw.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(norm)) {
      currencyWarnings.push(`Invalid ISO 4217 currency code "${raw}" on ${label}.`);
      return;
    }
    validCurrencies.add(norm);
  };

  checkCurrency('expected reconciliation currency', expectedCurrency);
  for (const s of sources) checkCurrency(`Source "${s.label}"`, s.currency);
  for (const u of uses) checkCurrency(`Use "${u.label}"`, u.currency);

  if (validCurrencies.size > 1) {
    currencyWarnings.push(
      `Cross-currency mismatch detected (${Array.from(validCurrencies).sort().join(', ')}). Reconcile all Sources & Uses in a single explicit ISO 4217 currency.`
    );
  }
  const currencyMismatch = currencyWarnings.length > 0;
  const isReconciled = Math.abs(difference) < 0.01 && !currencyMismatch;
  const missingEvidenceItems = [
    ...sources.filter((s) => !s.evidenceAttached).map((s) => `Source: ${s.label}`),
    ...uses.filter((u) => !u.evidenceAttached).map((u) => `Use: ${u.label}`),
  ];
  return {
    totalSources,
    totalUses,
    difference,
    isReconciled,
    currencyMismatch,
    currencyWarnings,
    missingEvidenceItems,
  };
}

export interface RiskHeuristicInputs {
  dscr: number | null;
  debtToEquity: number | null;
  currentRatio: number | null;
  ebitdaMarginPct: number | null;
  revenueGrowthPct: number | null;
  companyAgeYears: number;
  collateralCoveragePct: number | null;
  paymentHistoryClean: boolean;
  customerConcentrationHigh: boolean;
}

export interface RiskRuleResult {
  factor: string;
  ruleApplied: string;
  impactPoints: number;
  direction: 'positive' | 'negative' | 'neutral';
  explanation: string;
}

export interface DemoRiskHeuristicOutput {
  heuristicScore: number; // 0 (lowest risk) to 100 (highest risk)
  illustrativePdPct: number;
  riskBand: 'Low risk' | 'Medium risk' | 'Elevated risk';
  rules: RiskRuleResult[];
  missingInputs: string[];
}

export function computeDemoRiskHeuristic(inputs: RiskHeuristicInputs): DemoRiskHeuristicOutput {
  let score = 25; // Neutral baseline
  const rules: RiskRuleResult[] = [];
  const missingInputs: string[] = [];

  if (inputs.dscr === null) {
    missingInputs.push('DSCR');
    score += 10;
    rules.push({
      factor: 'Debt Service Coverage (DSCR)',
      ruleApplied: 'Missing DSCR (+10 risk pts)',
      impactPoints: 10,
      direction: 'negative',
      explanation: 'Missing coverage metric increases uncertainty.',
    });
  } else if (inputs.dscr < 1.1) {
    score += 22;
    rules.push({
      factor: 'Debt Service Coverage (DSCR)',
      ruleApplied: 'DSCR < 1.10x (+22 risk pts)',
      impactPoints: 22,
      direction: 'negative',
      explanation: `DSCR of ${inputs.dscr.toFixed(2)}x indicates thin coverage.`,
    });
  } else if (inputs.dscr < 1.3) {
    score += 10;
    rules.push({
      factor: 'Debt Service Coverage (DSCR)',
      ruleApplied: 'DSCR 1.10x–1.29x (+10 risk pts)',
      impactPoints: 10,
      direction: 'neutral',
      explanation: `DSCR of ${inputs.dscr.toFixed(2)}x is moderate; requires sensitivity review.`,
    });
  } else {
    score -= 6;
    rules.push({
      factor: 'Debt Service Coverage (DSCR)',
      ruleApplied: 'DSCR ≥ 1.30x (-6 risk pts)',
      impactPoints: -6,
      direction: 'positive',
      explanation: `DSCR of ${inputs.dscr.toFixed(2)}x provides comfortable coverage buffer.`,
    });
  }

  if (inputs.debtToEquity === null) {
    missingInputs.push('Debt / Equity');
    score += 8;
  } else if (inputs.debtToEquity > 2.0) {
    score += 18;
    rules.push({
      factor: 'Leverage (Debt / Equity)',
      ruleApplied: 'Debt/Equity > 2.00x (+18 risk pts)',
      impactPoints: 18,
      direction: 'negative',
      explanation: `Leverage at ${inputs.debtToEquity.toFixed(2)}x is high.`,
    });
  } else if (inputs.debtToEquity >= 1.25) {
    score += 12;
    rules.push({
      factor: 'Leverage (Debt / Equity)',
      ruleApplied: 'Debt/Equity 1.25x–2.00x (+12 risk pts)',
      impactPoints: 12,
      direction: 'negative',
      explanation: `Elevated leverage at ${inputs.debtToEquity.toFixed(2)}x adds debt-load sensitivity.`,
    });
  } else {
    score -= 4;
    rules.push({
      factor: 'Leverage (Debt / Equity)',
      ruleApplied: 'Debt/Equity < 1.25x (-4 risk pts)',
      impactPoints: -4,
      direction: 'positive',
      explanation: `Conservative leverage at ${inputs.debtToEquity.toFixed(2)}x.`,
    });
  }

  if (inputs.currentRatio === null) {
    missingInputs.push('Current Ratio');
    score += 6;
  } else if (inputs.currentRatio < 1.0) {
    score += 15;
    rules.push({
      factor: 'Liquidity (Current Ratio)',
      ruleApplied: 'Current Ratio < 1.00x (+15 risk pts)',
      impactPoints: 15,
      direction: 'negative',
      explanation: 'Short-term obligations exceed current assets.',
    });
  } else if (inputs.currentRatio < 1.5) {
    score += 4;
    rules.push({
      factor: 'Liquidity (Current Ratio)',
      ruleApplied: 'Current Ratio 1.00x–1.49x (+4 risk pts)',
      impactPoints: 4,
      direction: 'neutral',
      explanation: `Moderate liquidity (${inputs.currentRatio.toFixed(2)}x).`,
    });
  } else {
    score -= 5;
    rules.push({
      factor: 'Liquidity (Current Ratio)',
      ruleApplied: 'Current Ratio ≥ 1.50x (-5 risk pts)',
      impactPoints: -5,
      direction: 'positive',
      explanation: `Strong short-term liquidity (${inputs.currentRatio.toFixed(2)}x).`,
    });
  }

  if (inputs.revenueGrowthPct !== null && inputs.revenueGrowthPct > 0 && (inputs.ebitdaMarginPct ?? 0) >= 10) {
    score -= 4;
    rules.push({
      factor: 'Operating Stability & Margin',
      ruleApplied: 'Positive growth & EBITDA ≥ 10% (-4 risk pts)',
      impactPoints: -4,
      direction: 'positive',
      explanation: `Stable revenue (+${inputs.revenueGrowthPct.toFixed(1)}%) and ${inputs.ebitdaMarginPct?.toFixed(1)}% EBITDA margin.`,
    });
  }

  if (inputs.customerConcentrationHigh) {
    score += 6;
    rules.push({
      factor: 'Business Concentration',
      ruleApplied: 'Elevated top-customer concentration (+6 risk pts)',
      impactPoints: 6,
      direction: 'negative',
      explanation: 'Revenue dependence on top project clients requires contract review.',
    });
  }

  if (!inputs.paymentHistoryClean) {
    score += 15;
    rules.push({
      factor: 'Repayment History',
      ruleApplied: 'Prior arrears noted (+15 risk pts)',
      impactPoints: 15,
      direction: 'negative',
      explanation: 'Historical delayed obligation observed in demo inputs.',
    });
  } else {
    score -= 3;
    rules.push({
      factor: 'Repayment History',
      ruleApplied: 'No prior arrears reported (-3 risk pts)',
      impactPoints: -3,
      direction: 'positive',
      explanation: 'Clean reported historical payment track record.',
    });
  }

  const boundedScore = Math.max(5, Math.min(95, score));
  // Illustrative monotonic mapping for demo visualization ONLY (not a calibrated PD)
  const illustrativePdPct = Number((boundedScore * 0.17).toFixed(1));
  const riskBand: DemoRiskHeuristicOutput['riskBand'] =
    boundedScore < 35 ? 'Low risk' : boundedScore <= 65 ? 'Medium risk' : 'Elevated risk';

  return {
    heuristicScore: boundedScore,
    illustrativePdPct,
    riskBand,
    rules,
    missingInputs,
  };
}

export function buildDemoMetricSeries(base: FinancialMetric): FinancialMetric[] {
  return [
    {
      ...base,
      id: `${base.id}-y1`,
      reportingPeriod: 'FY 2023',
      revenue: Math.round(base.revenue / 1.08),
      ebitda: Math.round(base.ebitda / 1.1),
      operatingCashFlow: Math.round(base.operatingCashFlow * 0.88),
      revenueGrowthPct: 2.8,
    },
    {
      ...base,
      id: `${base.id}-y2`,
      reportingPeriod: 'FY 2024',
      revenue: Math.round(base.revenue / 1.04),
      ebitda: Math.round(base.ebitda / 1.05),
      operatingCashFlow: Math.round(base.operatingCashFlow * 0.94),
      revenueGrowthPct: 3.5,
    },
    base,
  ];
}
