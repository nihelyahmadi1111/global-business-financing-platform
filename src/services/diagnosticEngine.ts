import type { FinancialYearRecord, StrategicDiagnosticRecord } from '../types/domain.ts';

export type IndicatorState = 'computed' | 'zero' | 'missing' | 'not_applicable' | 'unverified';

export interface DiagnosticIndicator {
  key: string;
  category: 'liquidity' | 'solvency' | 'profitability' | 'operational' | 'cash_flow' | 'debt_service';
  label: string;
  value: number | null;
  unit: 'x' | '%' | 'currency' | 'days';
  formatted: string;
  formula: string;
  explanation: string;
  reportingPeriod: string;
  currency: string;
  state: IndicatorState;
  dataCompleteness: 'complete' | 'partial' | 'missing' | 'unverified';
  warning?: string;
}

export interface FinancialYearComputedSummary {
  fiscalYear: number;
  label: string;
  currency: string;
  validationStatus: FinancialYearRecord['validationStatus'];
  totalNonCurrentAssets: number | null;
  totalCurrentAssets: number | null;
  totalAssets: number | null;
  totalEquity: number | null;
  totalNonCurrentLiabilities: number | null;
  totalCurrentLiabilities: number | null;
  totalLiabilities: number | null;
  totalFinancialDebt: number | null;
  totalEquityAndLiabilities: number | null;
  balanceSheetBalanced: boolean | null;
  balanceSheetDifference: number | null;
  valueAdded: number | null;
  ebitda: number | null;
  operatingResult: number | null;
  profitBeforeTax: number | null;
  computedNetResult: number | null;
  operatingCashFlowComputed: number | null;
  investingCashFlowComputed: number | null;
  financingCashFlowComputed: number | null;
  netChangeInCash: number | null;
  closingCashBalance: number | null;
  caf: number | null; // Cash flow from operations / Capacité d'autofinancement
  workingCapitalFdr: number | null; // Fonds de Roulement
  bfrWorkingCapitalReq: number | null; // BFR
  netCashPosition: number | null;
  indicators: DiagnosticIndicator[];
}

export interface TraceableInterpretation {
  id: string;
  severity: 'positive' | 'caution' | 'warning';
  category: string;
  title: string;
  message: string;
  triggeredBy: string[];
}

function sumNullable(values: (number | null | undefined)[]): number | null {
  const present = values.filter((v): v is number => v !== null && v !== undefined && Number.isFinite(v));
  if (present.length === 0) return null;
  return present.reduce((acc, v) => acc + v, 0);
}

export function computeFinancialYearSummary(record: FinancialYearRecord): FinancialYearComputedSummary {
  const {
    fiscalYear,
    label,
    currency,
    validationStatus,
    intangibleAssets,
    tangibleFixedAssets,
    financialFixedAssets,
    netFixedAssets,
    inventory,
    tradeReceivables,
    otherCurrentReceivables,
    otherCurrentAssets,
    cashAndEquivalents,
    longTermFinancialDebt,
    mediumTermFinancialDebt,
    longMediumTermDebt,
    otherLongTermLiabilities,
    shortTermBankDebt,
    tradePayables,
    operatingLiabilities,
    otherCurrentLiabilities,
    otherLiabilities,
    shareCapital,
    reserves,
    retainedEarnings,
    reservesAndOtherEquity,
    otherEquityItems,
    netResult,
    revenue,
    productionOrOperatingRevenue,
    otherOperatingIncome,
    purchases,
    externalExpenses,
    personnelCosts,
    taxesAndDuties,
    otherOperatingExpenses,
    ebitdaOverride,
    depreciationAndProvisions,
    financialIncome,
    financialExpenses,
    incomeTax,
    cashGeneratedFromOperations,
    workingCapitalChanges,
    operatingCashFlow,
    equipmentAcquisitions,
    otherInvestments,
    investingCashFlow,
    newLoans,
    loanRepayments,
    capitalContributions,
    dividendsPaid,
    financingCashFlow,
    openingCashBalance,
    cfads,
    annualDebtService,
    employeeHeadcount,
  } = record;

  // A. ACTIF — Non-current & Current Assets (never fabricate missing values)
  const granularNonCurrent = sumNullable([intangibleAssets, tangibleFixedAssets, financialFixedAssets]);
  const resolvedNetFixedAssets = granularNonCurrent !== null ? granularNonCurrent : netFixedAssets;

  const currentAssets = sumNullable([
    inventory,
    tradeReceivables,
    otherCurrentReceivables,
    otherCurrentAssets,
    cashAndEquivalents,
  ]);

  const totalAssets =
    resolvedNetFixedAssets !== null && currentAssets !== null
      ? resolvedNetFixedAssets + currentAssets
      : record.reportedTotalAssets ?? sumNullable([resolvedNetFixedAssets, currentAssets]);

  // B. PASSIF — Equity & Liabilities
  const granularReserves = sumNullable([reserves, retainedEarnings]);
  const resolvedReservesBase = granularReserves !== null ? granularReserves : reservesAndOtherEquity;
  const resolvedReservesCombined = sumNullable([resolvedReservesBase, otherEquityItems]);

  const resolvedLongMediumDebt =
    longTermFinancialDebt !== undefined || mediumTermFinancialDebt !== undefined
      ? sumNullable([longTermFinancialDebt, mediumTermFinancialDebt]) ?? longMediumTermDebt
      : longMediumTermDebt;

  const totalNonCurrentLiabilities = sumNullable([resolvedLongMediumDebt, otherLongTermLiabilities]);

  const resolvedOperatingPayables =
    tradePayables !== undefined || operatingLiabilities !== null
      ? sumNullable([tradePayables, operatingLiabilities])
      : operatingLiabilities;

  const resolvedOtherCurrentLiab =
    otherCurrentLiabilities !== undefined && otherCurrentLiabilities !== null
      ? otherCurrentLiabilities
      : otherLiabilities;

  const currentLiabilities = sumNullable([shortTermBankDebt, resolvedOperatingPayables, resolvedOtherCurrentLiab]);
  const totalLiabilities = sumNullable([totalNonCurrentLiabilities, currentLiabilities]);

  const totalFinancialDebt = sumNullable([resolvedLongMediumDebt, shortTermBankDebt]);

  // Note: Net result can be auto-derived from Income Statement only if explicitly entered or all P&L lines exist
  const totalOperatingRev = sumNullable([revenue ?? productionOrOperatingRevenue, otherOperatingIncome]);
  const baseRevenue = revenue ?? productionOrOperatingRevenue;

  const valueAdded =
    totalOperatingRev !== null && (purchases !== null || externalExpenses !== null)
      ? totalOperatingRev - (purchases ?? 0) - (externalExpenses ?? 0)
      : null;

  const computedEbitda =
    ebitdaOverride !== undefined && ebitdaOverride !== null
      ? ebitdaOverride
      : valueAdded !== null && personnelCosts !== null
      ? valueAdded - personnelCosts - (taxesAndDuties ?? 0) - (otherOperatingExpenses ?? 0)
      : null;

  const operatingResult =
    computedEbitda !== null && depreciationAndProvisions !== null
      ? computedEbitda - depreciationAndProvisions
      : null;

  const profitBeforeTax =
    operatingResult !== null && (financialIncome !== undefined || financialExpenses !== null)
      ? operatingResult + (financialIncome ?? 0) - (financialExpenses ?? 0)
      : null;

  const computedNetResult =
    netResult !== null
      ? netResult
      : profitBeforeTax !== null && incomeTax !== undefined && incomeTax !== null
      ? profitBeforeTax - incomeTax
      : null;

  const totalEquity =
    shareCapital !== null || resolvedReservesCombined !== null || computedNetResult !== null
      ? (shareCapital ?? 0) + (resolvedReservesCombined ?? 0) + (computedNetResult ?? 0)
      : null;

  const totalEquityAndLiabilities =
    totalEquity !== null && totalLiabilities !== null
      ? totalEquity + totalLiabilities
      : record.reportedTotalEquityAndLiabilities ?? sumNullable([totalEquity, totalLiabilities]);

  const balanceSheetDifference =
    totalAssets !== null && totalEquityAndLiabilities !== null
      ? Number((totalAssets - totalEquityAndLiabilities).toFixed(2))
      : null;
  const balanceSheetBalanced =
    totalAssets !== null && totalEquityAndLiabilities !== null && balanceSheetDifference !== null
      ? Math.abs(balanceSheetDifference) <= 1
      : null;

  // Cash flow derived or direct
  const operatingCashFlowComputed =
    operatingCashFlow !== null
      ? operatingCashFlow
      : cashGeneratedFromOperations !== undefined && cashGeneratedFromOperations !== null
      ? cashGeneratedFromOperations + (workingCapitalChanges ?? 0)
      : null;

  const investingCashFlowComputed =
    investingCashFlow !== null
      ? investingCashFlow
      : equipmentAcquisitions !== undefined || otherInvestments !== undefined
      ? sumNullable([
          equipmentAcquisitions !== null && equipmentAcquisitions !== undefined ? -Math.abs(equipmentAcquisitions) : null,
          otherInvestments !== null && otherInvestments !== undefined ? otherInvestments : null,
        ])
      : null;

  const financingCashFlowComputed =
    financingCashFlow !== null
      ? financingCashFlow
      : sumNullable([
          newLoans,
          loanRepayments !== null && loanRepayments !== undefined ? -Math.abs(loanRepayments) : null,
          capitalContributions,
          dividendsPaid !== null && dividendsPaid !== undefined ? -Math.abs(dividendsPaid) : null,
        ]);

  const netChangeInCash =
    operatingCashFlowComputed !== null && investingCashFlowComputed !== null && financingCashFlowComputed !== null
      ? operatingCashFlowComputed + investingCashFlowComputed + financingCashFlowComputed
      : null;

  const closingCashBalance =
    openingCashBalance !== undefined && openingCashBalance !== null && netChangeInCash !== null
      ? openingCashBalance + netChangeInCash
      : cashAndEquivalents;

  const caf =
    computedNetResult !== null && depreciationAndProvisions !== null
      ? computedNetResult + depreciationAndProvisions
      : operatingCashFlowComputed;

  // Fonds de Roulement = (Equity + Non-current Liabilities) - Net Fixed Assets
  const workingCapitalFdr =
    totalEquity !== null && resolvedNetFixedAssets !== null
      ? totalEquity + (totalNonCurrentLiabilities ?? 0) - resolvedNetFixedAssets
      : null;

  // BFR = (Inventory + Receivables + Other Current Assets) - (Operating Payables + Other Current Liabilities)
  const allReceivables = sumNullable([tradeReceivables, otherCurrentReceivables]);
  const bfrWorkingCapitalReq =
    inventory !== null || allReceivables !== null || resolvedOperatingPayables !== null
      ? (inventory ?? 0) + (allReceivables ?? 0) + (otherCurrentAssets ?? 0) - ((resolvedOperatingPayables ?? 0) + (resolvedOtherCurrentLiab ?? 0))
      : null;

  const netCashPosition =
    cashAndEquivalents !== null && shortTermBankDebt !== null
      ? cashAndEquivalents - shortTermBankDebt
      : cashAndEquivalents;

  const completenessBase: DiagnosticIndicator['dataCompleteness'] =
    validationStatus === 'unverified' ? 'unverified' : 'complete';

  const makeIndicator = (
    key: string,
    category: DiagnosticIndicator['category'],
    indLabel: string,
    val: number | null,
    unit: DiagnosticIndicator['unit'],
    formula: string,
    explanation: string,
    warning?: string,
    naReason?: string
  ): DiagnosticIndicator => {
    const state: IndicatorState =
      val === null
        ? naReason
          ? 'not_applicable'
          : 'missing'
        : validationStatus === 'unverified'
        ? 'unverified'
        : val === 0
        ? 'zero'
        : 'computed';

    let formatted = 'Missing input';
    if (state === 'not_applicable') formatted = 'N/A';
    else if (val !== null) {
      if (unit === 'x') formatted = `${val.toFixed(2)}x`;
      else if (unit === '%') formatted = `${val.toFixed(1)}%`;
      else if (unit === 'days') formatted = `${Math.round(val)} days`;
      else formatted = `${currency} ${Math.round(val).toLocaleString()}`;
    }

    return {
      key,
      category,
      label: indLabel,
      value: val !== null ? Number(val.toFixed(2)) : null,
      unit,
      formatted,
      formula,
      explanation,
      reportingPeriod: label,
      currency,
      state,
      dataCompleteness: val === null ? 'missing' : completenessBase,
      warning: warning || naReason,
    };
  };

  const indicators: DiagnosticIndicator[] = [];

  // Liquidity indicators
  indicators.push(
    makeIndicator(
      'currentRatio',
      'liquidity',
      'Current Ratio',
      currentAssets !== null && currentLiabilities !== null && currentLiabilities > 0
        ? currentAssets / currentLiabilities
        : null,
      'x',
      'Current Assets / Current Liabilities',
      'Measures short-term liquidity capacity to meet obligations due within 12 months.',
      currentAssets !== null && currentLiabilities !== null && currentAssets < currentLiabilities
        ? 'Current ratio below 1.00x indicates tight short-term liquidity.'
        : undefined,
      currentLiabilities === 0 ? 'Current liabilities are zero.' : undefined
    )
  );

  const quickNumerator =
    currentAssets !== null ? Math.max(0, currentAssets - (inventory ?? 0)) : null;
  indicators.push(
    makeIndicator(
      'immediateLiquidity',
      'liquidity',
      'Immediate Liquidity (Quick Ratio)',
      quickNumerator !== null && currentLiabilities !== null && currentLiabilities > 0
        ? quickNumerator / currentLiabilities
        : null,
      'x',
      '(Current Assets - Inventory) / Current Liabilities',
      'Tests ability to cover short-term liabilities without selling inventory.',
      undefined,
      currentLiabilities === 0 ? 'Current liabilities are zero.' : undefined
    )
  );

  indicators.push(
    makeIndicator(
      'workingCapitalFdr',
      'liquidity',
      'Working Capital (Net Long-Term Capital)',
      workingCapitalFdr,
      'currency',
      '(Equity + Long/Medium Debt) - Net Fixed Assets',
      'Long-term capital surplus available to finance day-to-day operations.',
      workingCapitalFdr !== null && workingCapitalFdr < 0
        ? 'Negative working capital: long-term assets exceed permanent capital.'
        : undefined
    )
  );

  indicators.push(
    makeIndicator(
      'bfr',
      'liquidity',
      'Working Capital Requirement (WCR)',
      bfrWorkingCapitalReq,
      'currency',
      '(Inventory + Receivables + Other Current Assets) - Operating Liabilities',
      'Cash tied up in the operating cycle before supplier credit offsets.'
    )
  );

  indicators.push(
    makeIndicator(
      'netCash',
      'liquidity',
      'Net Cash Position',
      netCashPosition,
      'currency',
      'Cash & Equivalents - Short-Term Bank Debt',
      'Immediate net treasury buffer after deducting short-term bank facilities.'
    )
  );

  // Solvency & debt
  const equityToAssets =
    totalEquity !== null && totalAssets !== null && totalAssets > 0 ? (totalEquity / totalAssets) * 100 : null;
  indicators.push(
    makeIndicator(
      'financialAutonomy',
      'solvency',
      'Financial Autonomy (Equity / Total Assets)',
      equityToAssets,
      '%',
      '(Total Equity / Total Assets) × 100',
      'Share of total balance sheet funded by shareholders rather than creditors.',
      equityToAssets !== null && equityToAssets < 15
        ? 'Equity ratio below 15% increases solvency sensitivity.'
        : undefined
    )
  );

  const debtRatio =
    totalLiabilities !== null && totalAssets !== null && totalAssets > 0 ? (totalLiabilities / totalAssets) * 100 : null;
  indicators.push(
    makeIndicator(
      'debtRatio',
      'solvency',
      'Debt Ratio (Total Liabilities / Total Assets)',
      debtRatio,
      '%',
      '(Total Liabilities / Total Assets) × 100',
      'Share of total assets financed by external short-term and long-term obligations.',
      debtRatio !== null && debtRatio > 75 ? 'High total debt ratio (>75%) limits borrowing headroom.' : undefined
    )
  );

  indicators.push(
    makeIndicator(
      'solvencyRatio',
      'solvency',
      'Solvency Ratio (Equity / Total Liabilities)',
      totalEquity !== null && totalLiabilities !== null && totalLiabilities > 0
        ? (totalEquity / totalLiabilities) * 100
        : null,
      '%',
      '(Total Equity / Total Liabilities) × 100',
      'Measures net equity buffer covering total external liabilities.',
      undefined,
      totalLiabilities === 0 ? 'Total liabilities are zero.' : undefined
    )
  );

  indicators.push(
    makeIndicator(
      'debtToEquity',
      'solvency',
      'Debt-to-Equity Ratio',
      totalFinancialDebt !== null && totalEquity !== null && totalEquity > 0
        ? totalFinancialDebt / totalEquity
        : null,
      'x',
      'Financial Debt / Total Equity',
      'Measures financial leverage relative to shareholder equity.',
      totalEquity !== null && totalEquity <= 0 ? 'Negative or zero equity makes D/E non-meaningful.' : undefined,
      totalEquity !== null && totalEquity <= 0 ? 'Equity is <= 0.' : undefined
    )
  );

  const debtToEbitda =
    totalFinancialDebt !== null && computedEbitda !== null && computedEbitda > 0
      ? totalFinancialDebt / computedEbitda
      : null;
  indicators.push(
    makeIndicator(
      'debtToEbitda',
      'solvency',
      'Financial Debt / EBITDA',
      debtToEbitda,
      'x',
      'Financial Debt / EBITDA',
      'Approximate number of years of EBITDA required to retire gross financial debt.',
      debtToEbitda !== null && debtToEbitda > 3.5 ? 'Leverage exceeds 3.5x EBITDA reference threshold.' : undefined,
      computedEbitda !== null && computedEbitda <= 0 ? 'EBITDA must be positive.' : undefined
    )
  );

  // Profitability
  indicators.push(
    makeIndicator(
      'ebitdaMargin',
      'profitability',
      'EBITDA Margin',
      computedEbitda !== null && baseRevenue !== null && baseRevenue > 0
        ? (computedEbitda / baseRevenue) * 100
        : null,
      '%',
      '(EBITDA / Revenue) × 100',
      'Operating cash profitability before financing, depreciation, and taxes.'
    )
  );

  indicators.push(
    makeIndicator(
      'netMargin',
      'profitability',
      'Net Profit Margin',
      computedNetResult !== null && baseRevenue !== null && baseRevenue > 0 ? (computedNetResult / baseRevenue) * 100 : null,
      '%',
      '(Net Profit / Revenue) × 100',
      'Bottom-line profit share retained per unit of revenue.'
    )
  );

  indicators.push(
    makeIndicator(
      'roe',
      'profitability',
      'Return on Equity (ROE)',
      computedNetResult !== null && totalEquity !== null && totalEquity > 0 ? (computedNetResult / totalEquity) * 100 : null,
      '%',
      '(Net Result / Total Equity) × 100',
      'Profit return generated on shareholders’ invested capital.',
      undefined,
      totalEquity !== null && totalEquity <= 0 ? 'Requires positive equity.' : undefined
    )
  );

  indicators.push(
    makeIndicator(
      'roa',
      'profitability',
      'Return on Assets (ROA)',
      computedNetResult !== null && totalAssets !== null && totalAssets > 0 ? (computedNetResult / totalAssets) * 100 : null,
      '%',
      '(Net Result / Total Assets) × 100',
      'Efficiency of total balance-sheet assets in generating net income.'
    )
  );

  indicators.push(
    makeIndicator(
      'cafToRevenue',
      'profitability',
      'CAF / Revenue',
      caf !== null && baseRevenue !== null && baseRevenue > 0 ? (caf / baseRevenue) * 100 : null,
      '%',
      '(Cash Flow from Operations / Revenue) × 100',
      'Internal self-financing cash capacity generated relative to turnover.'
    )
  );

  // Operational performance
  indicators.push(
    makeIndicator(
      'valueAdded',
      'operational',
      'Value Added',
      valueAdded,
      'currency',
      'Revenue - (Purchases + External Expenses)',
      'Economic wealth created by company operations prior to staff and capital costs.'
    )
  );

  indicators.push(
    makeIndicator(
      'personnelBurden',
      'operational',
      'Personnel Cost Burden',
      personnelCosts !== null && valueAdded !== null && valueAdded > 0 ? (personnelCosts / valueAdded) * 100 : null,
      '%',
      '(Personnel Costs / Value Added) × 100',
      'Share of enterprise value added consumed by payroll expenses.'
    )
  );

  indicators.push(
    makeIndicator(
      'productivity',
      'operational',
      'Productivity (Value Added / Employee)',
      valueAdded !== null && employeeHeadcount && employeeHeadcount > 0 ? valueAdded / employeeHeadcount : null,
      'currency',
      'Value Added / Employee Headcount',
      'Average annual value added generated per full-time equivalent employee.'
    )
  );

  // DSO / DPO strictly guarded
  indicators.push(
    makeIndicator(
      'dsoDays',
      'operational',
      'Customer Payment Days (DSO)',
      tradeReceivables !== null && baseRevenue !== null && baseRevenue > 0
        ? (tradeReceivables / baseRevenue) * 365
        : null,
      'days',
      '(Trade Receivables / Annual Revenue) × 365',
      'Average collection period from customers (computed only when receivables and revenue are supplied).',
      undefined,
      tradeReceivables === null || baseRevenue === null ? 'Requires receivables and turnover inputs.' : undefined
    )
  );

  indicators.push(
    makeIndicator(
      'dpoDays',
      'operational',
      'Supplier Payment Days (DPO)',
      resolvedOperatingPayables !== null && purchases !== null && purchases > 0
        ? (resolvedOperatingPayables / purchases) * 365
        : null,
      'days',
      '(Trade & Operating Payables / Annual Purchases) × 365',
      'Average payment term obtained from suppliers (computed only when payables and purchases are supplied).',
      undefined,
      resolvedOperatingPayables === null || purchases === null || purchases <= 0
        ? 'Requires payables and purchases inputs.'
        : undefined
    )
  );

  // Cash flow & DSCR
  indicators.push(
    makeIndicator(
      'operatingCashFlow',
      'cash_flow',
      'Operating Cash Flow',
      operatingCashFlowComputed,
      'currency',
      'Net Operating Cash Inflow / Outflow',
      'Actual operating liquidity generated after working capital movements.'
    )
  );

  const dscrVal =
    cfads !== null && annualDebtService !== null && annualDebtService > 0 ? cfads / annualDebtService : null;
  indicators.push(
    makeIndicator(
      'dscr',
      'debt_service',
      'Debt Service Coverage Ratio (DSCR)',
      dscrVal,
      'x',
      'Cash Flow Available for Debt Service (CFADS) / Annual Debt Service',
      dscrVal !== null
        ? `DSCR measures whether the company's available cash flow is sufficient to cover its debt repayments. At ${dscrVal.toFixed(2)}x, the company generates ${currency} ${dscrVal.toFixed(2)} for each ${currency} 1.00 of scheduled debt service, based on supplied assumptions.`
        : "DSCR measures whether the company's available cash flow is sufficient to cover its debt repayments.",
      dscrVal !== null && dscrVal < 1.1
        ? `DSCR (${dscrVal.toFixed(2)}x) is below 1.10x cushion threshold; review repayment capacity.`
        : undefined,
      cfads === null || annualDebtService === null ? 'Requires CFADS and scheduled debt service.' : undefined
    )
  );

  return {
    fiscalYear,
    label,
    currency,
    validationStatus,
    totalNonCurrentAssets: resolvedNetFixedAssets,
    totalCurrentAssets: currentAssets,
    totalAssets,
    totalEquity,
    totalNonCurrentLiabilities,
    totalCurrentLiabilities: currentLiabilities,
    totalLiabilities,
    totalFinancialDebt,
    totalEquityAndLiabilities,
    balanceSheetBalanced,
    balanceSheetDifference,
    valueAdded,
    ebitda: computedEbitda,
    operatingResult,
    profitBeforeTax,
    computedNetResult,
    operatingCashFlowComputed,
    investingCashFlowComputed,
    financingCashFlowComputed,
    netChangeInCash,
    closingCashBalance,
    caf,
    workingCapitalFdr,
    bfrWorkingCapitalReq,
    netCashPosition,
    indicators,
  };
}

export function generateTraceableInterpretations(
  summaries: FinancialYearComputedSummary[]
): TraceableInterpretation[] {
  const populated = summaries.filter(
    (s) =>
      s.totalAssets !== null ||
      s.totalEquityAndLiabilities !== null ||
      s.ebitda !== null ||
      s.operatingCashFlowComputed !== null ||
      s.indicators.some((i) => i.value !== null)
  );
  if (populated.length === 0) return [];
  const sorted = [...populated].sort((a, b) => a.fiscalYear - b.fiscalYear);
  const latest = sorted[sorted.length - 1];
  const prev = sorted.length >= 2 ? sorted[sorted.length - 2] : null;

  const results: TraceableInterpretation[] = [];
  const getVal = (s: FinancialYearComputedSummary, key: string) =>
    s.indicators.find((i) => i.key === key)?.value ?? null;

  const dscrLatest = getVal(latest, 'dscr');
  const crLatest = getVal(latest, 'currentRatio');
  const debtToEbitdaLatest = getVal(latest, 'debtToEbitda');
  const equityLatest = getVal(latest, 'financialAutonomy');

  if (prev && latest.currency && prev.currency && latest.currency !== prev.currency) {
    results.push({
      id: 'interp-mixed-currency',
      severity: 'caution',
      category: 'Currency Separation',
      title: `Statements span multiple currencies (${prev.currency} vs ${latest.currency})`,
      message: `${prev.label} (${prev.currency}) and ${latest.label} (${latest.currency}) are stored in different currencies. Cross-year monetary differences are not calculated without an explicit, documented exchange rate.`,
      triggeredBy: [`${prev.label} (${prev.currency})`, `${latest.label} (${latest.currency})`],
    });
  } else if (prev && latest.ebitda !== null && prev.ebitda !== null) {
    const revCurr = latest.indicators.find((i) => i.key === 'ebitdaMargin');
    const debtDelta =
      latest.totalFinancialDebt !== null && prev.totalFinancialDebt !== null
        ? latest.totalFinancialDebt - prev.totalFinancialDebt
        : null;
    if (debtDelta !== null && debtDelta > 0) {
      results.push({
        id: 'interp-debt-trend',
        severity: 'caution',
        category: 'Solvency Trend',
        title: 'Debt expanded alongside operations',
        message: `Financial debt increased by ${latest.currency} ${Math.round(debtDelta).toLocaleString()} between ${prev.label} and ${latest.label}. Review your repayment schedule and projected DSCR before adding new facilities.`,
        triggeredBy: [`Financial Debt (${prev.label} vs ${latest.label})`, revCurr?.label || 'EBITDA'],
      });
    }
  }

  if (dscrLatest !== null) {
    if (dscrLatest >= 1.25) {
      results.push({
        id: 'interp-dscr-strong',
        severity: 'positive',
        category: 'Debt Repayment Capacity',
        title: `Healthy DSCR coverage (${dscrLatest.toFixed(2)}x)`,
        message: `Available cash flow covers annual scheduled debt service ${dscrLatest.toFixed(2)} times in ${latest.label}, providing operating cushion above 1.25x.`,
        triggeredBy: ['DSCR (CFADS / Annual Debt Service)'],
      });
    } else {
      results.push({
        id: 'interp-dscr-thin',
        severity: 'warning',
        category: 'Debt Repayment Capacity',
        title: `Thin debt service buffer (${dscrLatest.toFixed(2)}x)`,
        message: `DSCR of ${dscrLatest.toFixed(2)}x leaves limited margin above scheduled debt service. Stress-test new loan installments before submission.`,
        triggeredBy: ['DSCR (CFADS / Annual Debt Service)'],
      });
    }
  }

  if (crLatest !== null && crLatest < 1.15) {
    results.push({
      id: 'interp-cr-tight',
      severity: 'warning',
      category: 'Short-Term Liquidity',
      title: `Tight short-term liquidity (${crLatest.toFixed(2)}x)`,
      message: `Current ratio of ${crLatest.toFixed(2)}x indicates current liabilities nearly match or exceed current assets. Consider matching financing tenor to asset life.`,
      triggeredBy: ['Current Ratio'],
    });
  } else if (crLatest !== null) {
    results.push({
      id: 'interp-cr-ok',
      severity: 'positive',
      category: 'Short-Term Liquidity',
      title: `Adequate short-term liquidity (${crLatest.toFixed(2)}x)`,
      message: `Current assets cover current liabilities ${crLatest.toFixed(2)}x in ${latest.label}.`,
      triggeredBy: ['Current Ratio', 'Working Capital (Net Long-Term Capital)'],
    });
  }

  if (equityLatest !== null && equityLatest >= 30) {
    results.push({
      id: 'interp-equity-solid',
      severity: 'positive',
      category: 'Capital Structure',
      title: `Strong equity capitalization (${equityLatest.toFixed(1)}%)`,
      message: `Equity funds ${equityLatest.toFixed(1)}% of total assets, comfortably exceeding standard SME solvency warning thresholds.`,
      triggeredBy: ['Financial Autonomy (Equity / Total Assets)'],
    });
  } else if (equityLatest !== null && equityLatest < 15) {
    results.push({
      id: 'interp-equity-low',
      severity: 'warning',
      category: 'Capital Structure',
      title: `Low equity ratio (${equityLatest.toFixed(1)}%)`,
      message: `Equity / Total Assets is ${equityLatest.toFixed(1)}%. Strengthen own contribution or consider guarantee backing / equity finance.`,
      triggeredBy: ['Financial Autonomy (Equity / Total Assets)'],
    });
  }

  if (debtToEbitdaLatest !== null && debtToEbitdaLatest > 3.5) {
    results.push({
      id: 'interp-lev-high',
      severity: 'warning',
      category: 'Leverage',
      title: `Elevated Financial Debt / EBITDA (${debtToEbitdaLatest.toFixed(2)}x)`,
      message: `Debt exceeds 3.5x EBITDA (${debtToEbitdaLatest.toFixed(2)}x). Commercial banks typically apply heightened covenant scrutiny above 3.5x–4.0x.`,
      triggeredBy: ['Financial Debt / EBITDA'],
    });
  }

  if (latest.balanceSheetBalanced === false) {
    results.push({
      id: 'interp-bs-imbalance',
      severity: 'warning',
      category: 'Data Consistency',
      title: 'Balance sheet totals do not match',
      message: `Total assets and Total equity + liabilities differ by ${latest.currency} ${latest.balanceSheetDifference?.toLocaleString()}. Reconcile inputs before sharing with lenders.`,
      triggeredBy: ['Total Assets', 'Total Equity & Liabilities'],
    });
  }

  return results;
}

export interface ProfitabilityOutput {
  totalInvestment: number;
  cumulativeCashFlow: number;
  netGain: number;
  roiPct: number;
  irrPct: number | null;
  paybackYears: number | null;
  breakEvenRevenue: number | null;
  safetyMarginPct: number | null;
}

export function computeProfitabilityStudy(
  study: StrategicDiagnosticRecord['profitabilityStudy'],
  annualExpectedRevenue?: number
): ProfitabilityOutput {
  const capex = Math.max(0, Number(study.investmentAmount) || 0);
  const flows = study.expectedAnnualCashFlows.map((n) => Number(n) || 0);
  const cumulativeCashFlow = flows.reduce((a, b) => a + b, 0);
  const netGain = cumulativeCashFlow - capex;
  const roiPct = capex > 0 ? Number(((netGain / capex) * 100).toFixed(1)) : 0;

  // Payback period
  let paybackYears: number | null = null;
  if (capex > 0) {
    let remaining = capex;
    for (let i = 0; i < flows.length; i++) {
      if (flows[i] <= 0) continue;
      if (remaining <= flows[i]) {
        paybackYears = Number((i + remaining / flows[i]).toFixed(2));
        break;
      }
      remaining -= flows[i];
    }
  }

  // Approximate IRR via bisection on NPV = 0
  let irrPct: number | null = null;
  if (capex > 0 && cumulativeCashFlow > 0) {
    const npv = (rate: number) =>
      -capex + flows.reduce((acc, cf, idx) => acc + cf / Math.pow(1 + rate, idx + 1), 0);
    let low = -0.5;
    let high = 2.0;
    if (npv(low) > 0 && npv(high) < 0) {
      for (let iter = 0; iter < 50; iter++) {
        const mid = (low + high) / 2;
        if (npv(mid) > 0) low = mid;
        else high = mid;
      }
      irrPct = Number((((low + high) / 2) * 100).toFixed(1));
    }
  }

  const contribMarginRatio = 1 - Math.min(0.99, Math.max(0, study.variableCostRatioPct / 100));
  const breakEvenRevenue =
    contribMarginRatio > 0 ? Math.round(study.fixedCostsAnnual / contribMarginRatio) : null;
  const safetyMarginPct =
    breakEvenRevenue !== null && annualExpectedRevenue && annualExpectedRevenue > 0
      ? Number((((annualExpectedRevenue - breakEvenRevenue) / annualExpectedRevenue) * 100).toFixed(1))
      : null;

  return {
    totalInvestment: capex,
    cumulativeCashFlow,
    netGain,
    roiPct,
    irrPct,
    paybackYears,
    breakEvenRevenue,
    safetyMarginPct,
  };
}
