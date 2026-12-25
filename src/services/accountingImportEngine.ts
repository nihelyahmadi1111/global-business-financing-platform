import type { FinancialYearRecord } from '../types/domain.ts';
import { isValidCurrencyCode } from '../utils/currencies.ts';
import { computeFinancialYearSummary, type FinancialYearComputedSummary } from './diagnosticEngine.ts';
import { computeDebtToEquity, computeDscr } from './financialMath.ts';

export interface UnmappedAccountEntry {
  accountCode: string;
  label: string;
  netAmount: number;
}

export interface AccountingImportResult {
  valid: boolean;
  errorCode?: 'INVALID_CURRENCY' | 'CURRENCY_MISMATCH' | 'EMPTY_FILE';
  errorMessage?: string;
  record?: FinancialYearRecord;
  summary?: FinancialYearComputedSummary;
  unmappedAccounts: UnmappedAccountEntry[];
}

export interface ExpressDiagnosticInput {
  currency: string;
  revenue: number | null;
  ebitda: number | null;
  cfads: number | null;
  cashAndEquivalents: number | null;
  totalEquity: number | null;
  totalFinancialDebt: number | null;
  annualDebtService: number | null;
  cashTaxesHelper?: number | null;
  maintenanceCapexHelper?: number | null;
  workingCapitalDeltaHelper?: number | null;
}

export interface ExpressDiagnosticEvaluation {
  valid: boolean;
  diagnosticDepth: 'express_preliminary';
  currency: string;
  dscr: number | null;
  debtToEquity: number | null;
  ebitdaMarginPct: number | null;
  derivedCfadsHelper: number | null;
  bankabilityBand: 'strong_preliminary' | 'moderate_preliminary' | 'needs_strengthening' | 'incomplete';
  warnings: string[];
}

function parseLocalizedNum(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.trim().replace(/\s+/g, '').replace(',', '.');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

export function parseAccountingTrialBalance(input: {
  rawText: string;
  format: 'fec' | 'bexio_csv' | 'standard_csv';
  selectedCurrency: string;
  companyId: string;
  fiscalYear: number;
}): AccountingImportResult {
  const cur = (input.selectedCurrency || '').trim().toUpperCase();
  if (!isValidCurrencyCode(cur)) {
    return {
      valid: false,
      errorCode: 'INVALID_CURRENCY',
      errorMessage: 'A valid 3-letter ISO 4217 currency code is required before importing accounting data.',
      unmappedAccounts: [],
    };
  }

  const lines = (input.rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return {
      valid: false,
      errorCode: 'EMPTY_FILE',
      errorMessage: 'Uploaded accounting file contains no rows.',
      unmappedAccounts: [],
    };
  }

  // Check optional currency header comment or metadata line (e.g. "# Currency: EUR" or "Currency,EUR")
  for (const line of lines.slice(0, 5)) {
    const headerMatch = line.match(/currency\s*[:=|,;\t]\s*([A-Za-z]{3})\b/i);
    if (headerMatch) {
      const fileCur = headerMatch[1].toUpperCase();
      if (isValidCurrencyCode(fileCur) && fileCur !== cur) {
        return {
          valid: false,
          errorCode: 'CURRENCY_MISMATCH',
          errorMessage: `File declares currency ${fileCur}, which mismatches selected workspace currency ${cur}. Currencies are never converted silently.`,
          unmappedAccounts: [],
        };
      }
    }
  }

  let fixedAssets = 0;
  let hasFixedAssets = false;
  let inventory = 0;
  let hasInventory = false;
  let receivables = 0;
  let hasReceivables = false;
  let cash = 0;
  let hasCash = false;
  let shareCapital = 0;
  let hasShareCapital = false;
  let reserves = 0;
  let hasReserves = false;
  let netResult = 0;
  let hasNetResult = false;
  let financialDebt = 0;
  let hasFinancialDebt = false;
  let payables = 0;
  let hasPayables = false;
  let revenue = 0;
  let hasRevenue = false;
  let purchases = 0;
  let hasPurchases = false;
  let externalExpenses = 0;
  let hasExternalExpenses = false;
  let personnelCosts = 0;
  let hasPersonnel = false;
  let depreciation = 0;
  let hasDepreciation = false;
  let financialExpenses = 0;
  let hasFinExpenses = false;
  let incomeTax = 0;
  let hasIncomeTax = false;

  const unmappedAccounts: UnmappedAccountEntry[] = [];

  for (const line of lines) {
    if (line.startsWith('#')) continue;
    const delimiter = line.includes('|') ? '|' : line.includes(';') ? ';' : line.includes('\t') ? '\t' : ',';
    const cols = line.split(delimiter).map((c) => c.trim().replace(/^"|"$/g, ''));
    if (cols.length < 3) continue;

    const code = cols[0];
    if (/^(comptenum|account|code|currency)$/i.test(code)) continue;

    const label = cols[1] || code;
    const debit = parseLocalizedNum(cols[2]);
    const credit = cols.length >= 4 ? parseLocalizedNum(cols[3]) : 0;

    if (/^(20|21|22|23|24|25|26|27|28|15\d\d_fixed)/i.test(code) || /fixed_assets/i.test(code)) {
      fixedAssets += debit - credit;
      hasFixedAssets = true;
    } else if (/^(31|32|33|35|37)/i.test(code) || /inventory/i.test(code)) {
      inventory += debit - credit;
      hasInventory = true;
    } else if (/^41/i.test(code) || /receivables/i.test(code)) {
      receivables += debit - credit;
      hasReceivables = true;
    } else if (/^(51|53|1000|1020)/i.test(code) || /cash/i.test(code)) {
      cash += debit - credit;
      hasCash = true;
    } else if (/^101/i.test(code) || /share_capital/i.test(code)) {
      shareCapital += credit - debit;
      hasShareCapital = true;
    } else if (/^(106|11)/i.test(code) || /reserves/i.test(code)) {
      reserves += credit - debit;
      hasReserves = true;
    } else if (/^12/i.test(code) || /net_result/i.test(code)) {
      netResult += credit - debit;
      hasNetResult = true;
    } else if (/^16/i.test(code) || /financial_debt/i.test(code)) {
      financialDebt += credit - debit;
      hasFinancialDebt = true;
    } else if (/^(40|42|43|44|45)/i.test(code) || /payables/i.test(code)) {
      payables += credit - debit;
      hasPayables = true;
    } else if (/^70/i.test(code) || /revenue/i.test(code)) {
      revenue += credit - debit;
      hasRevenue = true;
    } else if (/^60/i.test(code) || /purchases/i.test(code)) {
      purchases += debit - credit;
      hasPurchases = true;
    } else if (/^(61|62)/i.test(code) || /external_expenses/i.test(code)) {
      externalExpenses += debit - credit;
      hasExternalExpenses = true;
    } else if (/^64/i.test(code) || /personnel/i.test(code)) {
      personnelCosts += debit - credit;
      hasPersonnel = true;
    } else if (/^68/i.test(code) || /depreciation/i.test(code)) {
      depreciation += debit - credit;
      hasDepreciation = true;
    } else if (/^66/i.test(code) || /financial_expenses/i.test(code)) {
      financialExpenses += debit - credit;
      hasFinExpenses = true;
    } else if (/^69/i.test(code) || /income_tax/i.test(code)) {
      incomeTax += debit - credit;
      hasIncomeTax = true;
    } else {
      unmappedAccounts.push({
        accountCode: code,
        label,
        netAmount: debit - credit,
      });
    }
  }

  const record: FinancialYearRecord = {
    id: `fy-${input.companyId}-${input.fiscalYear}`,
    companyId: input.companyId,
    fiscalYear: input.fiscalYear,
    label: `FY ${input.fiscalYear}`,
    currency: cur,
    accountingStandard: input.format === 'fec' ? 'French PCG (FEC Import)' : 'Standardized Trial Balance Import',
    validationStatus: 'borrower_attested',
    diagnosticDepth: 'statutory_full',
    source: `Accounting import (${input.format.toUpperCase()})`,
    netFixedAssets: hasFixedAssets ? fixedAssets : null,
    inventory: hasInventory ? inventory : null,
    tradeReceivables: hasReceivables ? receivables : null,
    otherCurrentAssets: null,
    cashAndEquivalents: hasCash ? cash : null,
    shareCapital: hasShareCapital ? shareCapital : null,
    reservesAndOtherEquity: hasReserves ? reserves : null,
    netResult: hasNetResult ? netResult : null,
    longMediumTermDebt: hasFinancialDebt ? financialDebt : null,
    shortTermBankDebt: null,
    operatingLiabilities: hasPayables ? payables : null,
    otherLiabilities: null,
    revenue: hasRevenue ? revenue : null,
    productionOrOperatingRevenue: null,
    purchases: hasPurchases ? purchases : null,
    externalExpenses: hasExternalExpenses ? externalExpenses : null,
    personnelCosts: hasPersonnel ? personnelCosts : null,
    depreciationAndProvisions: hasDepreciation ? depreciation : null,
    financialExpenses: hasFinExpenses ? financialExpenses : null,
    incomeTax: hasIncomeTax ? incomeTax : null,
    operatingCashFlow: null,
    investingCashFlow: null,
    financingCashFlow: null,
    cfads: null,
    annualDebtService: null,
  };

  const summary = computeFinancialYearSummary(record);

  return {
    valid: true,
    record,
    summary,
    unmappedAccounts,
  };
}

export function evaluateExpressDiagnostic(input: ExpressDiagnosticInput): ExpressDiagnosticEvaluation {
  const warnings: string[] = [];
  if (!isValidCurrencyCode(input.currency)) {
    return {
      valid: false,
      diagnosticDepth: 'express_preliminary',
      currency: '',
      dscr: null,
      debtToEquity: null,
      ebitdaMarginPct: null,
      derivedCfadsHelper: null,
      bankabilityBand: 'incomplete',
      warnings: ['Explicit 3-letter ISO 4217 currency code is required.'],
    };
  }

  const cur = input.currency.trim().toUpperCase();

  const derivedCfadsHelper =
    input.ebitda !== null &&
    (input.cashTaxesHelper !== undefined ||
      input.maintenanceCapexHelper !== undefined ||
      input.workingCapitalDeltaHelper !== undefined)
      ? input.ebitda -
        (input.cashTaxesHelper ?? 0) -
        (input.maintenanceCapexHelper ?? 0) -
        (input.workingCapitalDeltaHelper ?? 0)
      : null;

  // Constitutional Invariant 2: NEVER substitute EBITDA when CFADS is null!
  let dscr: number | null = null;
  if (input.cfads === null || input.cfads === undefined) {
    warnings.push('Missing CFADS: DSCR strictly requires Cash Flow Available for Debt Service (EBITDA is never substituted).');
  } else {
    dscr = computeDscr(input.cfads, input.annualDebtService);
    if (dscr === null) {
      warnings.push('Annual scheduled debt service must be positive to compute DSCR.');
    } else if (dscr < 1.0) {
      warnings.push(`DSCR (${dscr.toFixed(2)}x) is below 1.00x debt service coverage floor.`);
    }
  }

  const debtToEquity = computeDebtToEquity(input.totalFinancialDebt, input.totalEquity);
  if (input.totalEquity !== null && input.totalEquity <= 0) {
    warnings.push('Non-positive equity: Debt/Equity ratio is non-meaningful and requires capital strengthening.');
  }

  const ebitdaMarginPct =
    input.revenue !== null && input.revenue > 0 && input.ebitda !== null
      ? Number(((input.ebitda / input.revenue) * 100).toFixed(2))
      : null;

  let bankabilityBand: ExpressDiagnosticEvaluation['bankabilityBand'] = 'incomplete';
  if (dscr !== null && debtToEquity !== null) {
    if (dscr >= 1.35 && debtToEquity <= 1.5) bankabilityBand = 'strong_preliminary';
    else if (dscr >= 1.1 && debtToEquity <= 2.5) bankabilityBand = 'moderate_preliminary';
    else bankabilityBand = 'needs_strengthening';
  } else if (ebitdaMarginPct !== null) {
    bankabilityBand = 'moderate_preliminary';
  }

  return {
    valid: true,
    diagnosticDepth: 'express_preliminary',
    currency: cur,
    dscr,
    debtToEquity,
    ebitdaMarginPct,
    derivedCfadsHelper,
    bankabilityBand,
    warnings,
  };
}

export function promoteExpressToStatutoryRecord(
  express: ExpressDiagnosticInput,
  companyId: string,
  fiscalYear: number,
  existing?: Partial<FinancialYearRecord>
): FinancialYearRecord {
  const cur = express.currency.trim().toUpperCase();
  const totalLiabAndEq =
    express.totalEquity !== null && express.totalFinancialDebt !== null
      ? express.totalEquity + express.totalFinancialDebt
      : null;
  const impliedNonCashAssets =
    totalLiabAndEq !== null && express.cashAndEquivalents !== null
      ? Math.max(0, totalLiabAndEq - express.cashAndEquivalents)
      : null;

  return {
    id: existing?.id || `fy-${companyId}-${fiscalYear}`,
    companyId,
    fiscalYear,
    label: existing?.label || `FY ${fiscalYear}`,
    currency: cur,
    accountingStandard: existing?.accountingStandard || 'Express Preliminary -> Statutory Draft',
    validationStatus: 'borrower_attested',
    diagnosticDepth: 'express_preliminary',
    source: '6-Number Express Diagnostic',
    netFixedAssets: existing?.netFixedAssets ?? impliedNonCashAssets,
    inventory: existing?.inventory ?? null,
    tradeReceivables: existing?.tradeReceivables ?? null,
    otherCurrentAssets: existing?.otherCurrentAssets ?? null,
    cashAndEquivalents: express.cashAndEquivalents,
    shareCapital: express.totalEquity,
    reservesAndOtherEquity: existing?.reservesAndOtherEquity ?? null,
    netResult: existing?.netResult ?? null,
    longMediumTermDebt: express.totalFinancialDebt,
    shortTermBankDebt: existing?.shortTermBankDebt ?? null,
    operatingLiabilities: existing?.operatingLiabilities ?? null,
    otherLiabilities: existing?.otherLiabilities ?? null,
    revenue: express.revenue,
    productionOrOperatingRevenue: existing?.productionOrOperatingRevenue ?? null,
    purchases: existing?.purchases ?? null,
    externalExpenses: existing?.externalExpenses ?? null,
    personnelCosts: existing?.personnelCosts ?? null,
    ebitdaOverride: express.ebitda,
    depreciationAndProvisions: existing?.depreciationAndProvisions ?? null,
    financialExpenses: existing?.financialExpenses ?? null,
    incomeTax: existing?.incomeTax ?? null,
    operatingCashFlow: existing?.operatingCashFlow ?? express.cfads,
    investingCashFlow: existing?.investingCashFlow ?? null,
    financingCashFlow: existing?.financingCashFlow ?? null,
    cfads: express.cfads,
    annualDebtService: express.annualDebtService,
  };
}
