import { formatIntlCurrency, isValidCurrencyCode } from '../utils/currencies.ts';
import {
  buildAmortizationSchedule,
  computeIrrPct,
  computeNpv,
  computePaybackYears,
  computeWorkingCapitalRequirement,
} from './financialMath.ts';

export type RepaymentFrequency = 'monthly' | 'quarterly' | 'semi_annual' | 'annual';

export interface AmortisationRow {
  period: number;
  payment: number;
  principal: number;
  interest: number;
  remainingBalance: number;
}

export interface LoanCalculationResult {
  valid: boolean;
  error?: string;
  periodsCount: number;
  periodsPerYear: number;
  periodicPayment: number;
  totalRepayment: number;
  totalInterest: number;
  schedule: AmortisationRow[];
}

export function calculateLoanRepayment(params: {
  amount: number;
  annualInterestRatePct: number;
  durationMonths: number;
  frequency: RepaymentFrequency;
}): LoanCalculationResult {
  const { amount, annualInterestRatePct, durationMonths, frequency } = params;
  if (!Number.isFinite(amount) || amount <= 0) {
    return { valid: false, error: 'Enter a positive financing amount.', periodsCount: 0, periodsPerYear: 12, periodicPayment: 0, totalRepayment: 0, totalInterest: 0, schedule: [] };
  }
  if (!Number.isFinite(annualInterestRatePct) || annualInterestRatePct < 0 || annualInterestRatePct > 60) {
    return { valid: false, error: 'Enter a realistic annual interest rate between 0% and 60%.', periodsCount: 0, periodsPerYear: 12, periodicPayment: 0, totalRepayment: 0, totalInterest: 0, schedule: [] };
  }
  if (!Number.isFinite(durationMonths) || durationMonths < 1 || durationMonths > 360) {
    return { valid: false, error: 'Enter a loan duration between 1 and 360 months.', periodsCount: 0, periodsPerYear: 12, periodicPayment: 0, totalRepayment: 0, totalInterest: 0, schedule: [] };
  }

  const monthsPerPeriod =
    frequency === 'monthly' ? 1 : frequency === 'quarterly' ? 3 : frequency === 'semi_annual' ? 6 : 12;
  const periodsPerYear = 12 / monthsPerPeriod;
  const periodsCount = Math.max(1, Math.round(durationMonths / monthsPerPeriod));

  const built = buildAmortizationSchedule({
    principal: amount,
    annualRatePct: annualInterestRatePct,
    totalPeriods: periodsCount,
    periodsPerYear,
    amortizationType: 'annuity',
  });

  return {
    valid: true,
    periodsCount,
    periodsPerYear,
    periodicPayment: built.firstRegularPayment,
    totalRepayment: Number((amount + built.totalInterest).toFixed(2)),
    totalInterest: built.totalInterest,
    schedule: built.rows.map((r) => ({
      period: r.period,
      payment: r.payment,
      principal: r.principal,
      interest: r.interest,
      remainingBalance: r.remainingBalance,
    })),
  };
}

export interface BreakEvenResult {
  valid: boolean;
  error?: string;
  contributionMarginPerUnit: number;
  contributionMarginRatioPct: number;
  breakEvenUnits: number;
  breakEvenRevenue: number;
}

export function calculateBreakEven(params: {
  fixedCosts: number;
  variableCostPerUnit: number;
  sellingPricePerUnit: number;
}): BreakEvenResult {
  const { fixedCosts, variableCostPerUnit, sellingPricePerUnit } = params;
  if (fixedCosts < 0 || variableCostPerUnit < 0 || sellingPricePerUnit <= 0) {
    return {
      valid: false,
      error: 'Fixed and variable costs must be non-negative and selling price must exceed 0.',
      contributionMarginPerUnit: 0,
      contributionMarginRatioPct: 0,
      breakEvenUnits: 0,
      breakEvenRevenue: 0,
    };
  }
  const margin = sellingPricePerUnit - variableCostPerUnit;
  if (margin <= 0) {
    return {
      valid: false,
      error: 'Selling price per unit must exceed variable cost per unit to cover fixed costs.',
      contributionMarginPerUnit: Number(margin.toFixed(2)),
      contributionMarginRatioPct: 0,
      breakEvenUnits: 0,
      breakEvenRevenue: 0,
    };
  }
  const ratioPct = (margin / sellingPricePerUnit) * 100;
  const breakEvenUnits = Math.ceil(fixedCosts / margin);
  const breakEvenRevenue = (fixedCosts / margin) * sellingPricePerUnit;
  return {
    valid: true,
    contributionMarginPerUnit: Number(margin.toFixed(2)),
    contributionMarginRatioPct: Number(ratioPct.toFixed(1)),
    breakEvenUnits,
    breakEvenRevenue: Number(breakEvenRevenue.toFixed(2)),
  };
}

export interface BfrCalculationResult {
  valid: boolean;
  bfr: number;
  operatingAssets: number;
  interpretation: string;
}

export function calculateBfr(params: {
  inventory: number;
  tradeReceivables: number;
  operatingPayables: number;
  lang?: 'en' | 'fr';
}): BfrCalculationResult {
  const inv = Math.max(0, Number(params.inventory) || 0);
  const rec = Math.max(0, Number(params.tradeReceivables) || 0);
  const pay = Math.max(0, Number(params.operatingPayables) || 0);
  const operatingAssets = inv + rec;
  const bfr = computeWorkingCapitalRequirement(inv, rec, pay);
  const isFr = params.lang === 'fr';

  const interpretation =
    bfr > 0
      ? isFr
        ? 'Un BFR positif signifie qu’une trésorerie est immobilisée entre le paiement des fournisseurs/le stockage et l’encaissement client. Un fonds de roulement ou une ligne de crédit d’exploitation permet de financer cet écart.'
        : 'Positive Working Capital Requirement (WCR) means cash is tied up between paying suppliers/holding inventory and collecting customer invoices. You need working capital or an operating line to fund this gap.'
      : bfr < 0
      ? isFr
        ? 'Un BFR négatif signifie que les encaissements clients et les délais fournisseurs dégagent un excédent structurel de trésorerie qui contribue à financer l’activité.'
        : 'Negative Working Capital Requirement (WCR) means customer collections and supplier credit terms generate a structural cash surplus that helps self-finance operations.'
      : isFr
      ? 'Un BFR nul signifie que les actifs circulants d’exploitation équilibrent exactement les dettes fournisseurs et d’exploitation.'
      : 'Zero Working Capital Requirement (WCR) means short-term operating assets match supplier and operating payables evenly.';

  return {
    valid: true,
    bfr: Number(bfr.toFixed(2)),
    operatingAssets: Number(operatingAssets.toFixed(2)),
    interpretation,
  };
}

export interface InvestmentCalculationResult {
  valid: boolean;
  error?: string;
  totalCashInflows: number;
  netProfit: number;
  roiPct: number | null;
  paybackYears: number | null;
  npv: number | null;
  irrPct: number | null;
}

export function calculateInvestmentProfitability(params: {
  initialInvestment: number;
  annualCashFlows: number[];
  discountRatePct?: number | null;
}): InvestmentCalculationResult {
  const capex = Number(params.initialInvestment);
  const flows = params.annualCashFlows.map((v) => Number(v) || 0);
  if (!Number.isFinite(capex) || capex <= 0) {
    return {
      valid: false,
      error: 'Enter a positive initial investment amount.',
      totalCashInflows: 0,
      netProfit: 0,
      roiPct: null,
      paybackYears: null,
      npv: null,
      irrPct: null,
    };
  }
  if (flows.length === 0) {
    return {
      valid: false,
      error: 'Provide at least one annual expected cash flow.',
      totalCashInflows: 0,
      netProfit: 0,
      roiPct: null,
      paybackYears: null,
      npv: null,
      irrPct: null,
    };
  }

  const totalCashInflows = flows.reduce((acc, v) => acc + v, 0);
  const netProfit = totalCashInflows - capex;
  const roiPct = Number(((netProfit / capex) * 100).toFixed(1));

  const paybackYears = computePaybackYears(capex, flows);
  const npv =
    params.discountRatePct !== undefined && params.discountRatePct !== null
      ? computeNpv(capex, flows, params.discountRatePct)
      : null;
  const irrPct = computeIrrPct(capex, flows);

  return {
    valid: true,
    totalCashInflows: Number(totalCashInflows.toFixed(2)),
    netProfit: Number(netProfit.toFixed(2)),
    roiPct,
    paybackYears,
    npv,
    irrPct,
  };
}

export interface MonthlyCashFlowInput {
  monthLabel: string;
  revenue: number;
  operatingExpenses: number;
  salaries: number;
  loanRepayments: number;
  investmentExpenses: number;
  otherMovements: number; // positive = inflow, negative = outflow
}

export interface MonthlyCashFlowRow extends MonthlyCashFlowInput {
  totalInflows: number;
  totalOutflows: number;
  netCashFlow: number;
  closingBalance: number;
}

export function calculateMonthlyCashFlowPlan(
  openingCash: number,
  months: MonthlyCashFlowInput[]
): {
  rows: MonthlyCashFlowRow[];
  endingCash: number;
  lowestCash: number;
  totalNetChange: number;
} {
  let running = Number(openingCash) || 0;
  let lowestCash = running;
  let totalNetChange = 0;

  const rows: MonthlyCashFlowRow[] = months.map((m) => {
    const extraIn = m.otherMovements > 0 ? m.otherMovements : 0;
    const extraOut = m.otherMovements < 0 ? Math.abs(m.otherMovements) : 0;
    const totalInflows = Math.max(0, m.revenue) + extraIn;
    const totalOutflows =
      Math.max(0, m.operatingExpenses) +
      Math.max(0, m.salaries) +
      Math.max(0, m.loanRepayments) +
      Math.max(0, m.investmentExpenses) +
      extraOut;
    const netCashFlow = totalInflows - totalOutflows;
    running += netCashFlow;
    totalNetChange += netCashFlow;
    if (running < lowestCash) lowestCash = running;
    return {
      ...m,
      totalInflows: Number(totalInflows.toFixed(2)),
      totalOutflows: Number(totalOutflows.toFixed(2)),
      netCashFlow: Number(netCashFlow.toFixed(2)),
      closingBalance: Number(running.toFixed(2)),
    };
  });

  return {
    rows,
    endingCash: Number(running.toFixed(2)),
    lowestCash: Number(lowestCash.toFixed(2)),
    totalNetChange: Number(totalNetChange.toFixed(2)),
  };
}

export interface HealthCheckIndicator {
  key: string;
  label: string;
  valueText: string;
  status: 'supported' | 'insufficient';
  note: string;
}

export function calculateFinancialHealthOverview(params: {
  currency: string;
  revenue: number | null;
  netProfit: number | null;
  debt: number | null;
  currentAssets: number | null;
  currentLiabilities: number | null;
  totalEquity: number | null;
  totalAssets: number | null;
  cashPosition: number | null;
}): HealthCheckIndicator[] {
  const { currency, revenue, netProfit, debt, currentAssets, currentLiabilities, totalEquity, totalAssets, cashPosition } =
    params;

  if (!isValidCurrencyCode(currency)) {
    return [];
  }

  const fmt = (n: number) => formatIntlCurrency(Math.round(n), currency, 0);

  const results: HealthCheckIndicator[] = [];

  results.push(
    revenue !== null
      ? {
          key: 'revenue',
          label: 'Annual Revenue',
          valueText: fmt(revenue),
          status: 'supported',
          note:
            netProfit !== null && revenue > 0
              ? `Net profit margin: ${((netProfit / revenue) * 100).toFixed(1)}% based on supplied figures.`
              : 'Enter net profit to compute operating profitability margin.',
        }
      : {
          key: 'revenue',
          label: 'Annual Revenue',
          valueText: 'Insufficient inputs',
          status: 'insufficient',
          note: 'Provide annual revenue to view turnover scale and margin calculations.',
        }
  );

  results.push(
    netProfit !== null
      ? {
          key: 'netProfit',
          label: 'Net Profit',
          valueText: fmt(netProfit),
          status: 'supported',
          note: netProfit >= 0 ? 'Positive bottom-line earnings before dividend distributions.' : 'Negative net result indicates an operating or financing loss.',
        }
      : {
          key: 'netProfit',
          label: 'Net Profit',
          valueText: 'Insufficient inputs',
          status: 'insufficient',
          note: 'Enter net profit or loss for the period.',
        }
  );

  results.push(
    debt !== null
      ? {
          key: 'debt',
          label: 'Total Debt',
          valueText: fmt(debt),
          status: 'supported',
          note:
            totalEquity !== null && totalEquity > 0
              ? `Debt-to-Equity ratio: ${(debt / totalEquity).toFixed(2)}x.`
              : 'Add equity capital to measure leverage against shareholder funds.',
        }
      : {
          key: 'debt',
          label: 'Total Debt',
          valueText: 'Insufficient inputs',
          status: 'insufficient',
          note: 'Enter short-term and long-term debt obligations.',
        }
  );

  results.push(
    currentAssets !== null && currentLiabilities !== null && currentLiabilities > 0
      ? {
          key: 'currentRatio',
          label: 'Current Ratio',
          valueText: `${(currentAssets / currentLiabilities).toFixed(2)}x`,
          status: 'supported',
          note:
            currentAssets >= currentLiabilities
              ? 'Current assets cover obligations maturing within 12 months.'
              : 'Below 1.00x suggests short-term liquidity pressure.',
        }
      : {
          key: 'currentRatio',
          label: 'Current Ratio',
          valueText: 'Insufficient inputs',
          status: 'insufficient',
          note: 'Requires both Current Assets and Current Liabilities (> 0).',
        }
  );

  results.push(
    totalEquity !== null && totalAssets !== null && totalAssets > 0
      ? {
          key: 'financialAutonomy',
          label: 'Financial Autonomy',
          valueText: `${((totalEquity / totalAssets) * 100).toFixed(1)}%`,
          status: 'supported',
          note: 'Share of balance sheet funded by equity capital.',
        }
      : {
          key: 'financialAutonomy',
          label: 'Financial Autonomy',
          valueText: 'Insufficient inputs',
          status: 'insufficient',
          note: 'Requires both Total Equity and Total Assets (> 0).',
        }
  );

  results.push(
    cashPosition !== null
      ? {
          key: 'cashPosition',
          label: 'Available Cash Position',
          valueText: fmt(cashPosition),
          status: 'supported',
          note: 'Reported cash and bank liquidity available.',
        }
      : {
          key: 'cashPosition',
          label: 'Available Cash Position',
          valueText: 'Insufficient inputs',
          status: 'insufficient',
          note: 'Enter cash and cash equivalents.',
        }
  );

  return results;
}
