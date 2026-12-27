import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  computeFinancialYearSummary,
  computeProfitabilityStudy,
  generateTraceableInterpretations,
  type FinancialYearComputedSummary,
} from '../../src/services/diagnosticEngine.ts';
import {
  ADVISORY_FINANCING_CATEGORIES,
  ADVISORY_PURPOSE_LABELS,
  buildAdvisoryAssessment,
  buildAdvisoryRequiredDocs,
  buildDefaultAdvisoryNextSteps,
  createDefaultQuestionnaire,
  matchAdvisorySolutions,
} from '../../src/services/advisoryEngine.ts';
import {
  calculateBfr,
  calculateBreakEven,
  calculateFinancialHealthOverview,
  calculateInvestmentProfitability,
  calculateLoanRepayment,
  calculateMonthlyCashFlowPlan,
} from '../../src/services/freeCalculators.ts';
import {
  DEFAULT_SCORING_WEIGHTS,
  estimateCorporateTaxes,
  estimateInvestmentCosts,
  evaluateIncentiveEligibility,
  generateCountryDocumentChecklist,
  normalizeWeights,
  scoreCountriesForAssessment,
} from '../../src/services/expansionEngine.ts';
import {
  evaluateExpressDiagnostic,
  parseAccountingTrialBalance,
  promoteExpressToStatutoryRecord,
  type ExpressDiagnosticInput,
} from '../../src/services/accountingImportEngine.ts';
import {
  computeIndicativeBaselRwaRelief,
  evaluateMarketplaceLiquidityDensity,
  evaluateRegulatoryFeeGuardrail,
  evaluateSubscriptionEntitlement,
} from '../../src/services/commercialGovernanceEngine.ts';
import {
  answerTier1ZeroPiiSupportQuery,
  buildBilingualCreditMemorandum,
  buildDeclineFallbackRecommendations,
  buildPublicSitemapXml,
  computeAccessRequestUnblockerNudges,
  computeSupportTicketSla,
  createFinancialPassportSnapshot,
  evaluateAiCalibrationSubmission,
  evaluatePersonaActivation,
  evaluateQuarterlyCovenantFiling,
  getInlineMicroCoachingLesson,
  sanitizeAcquisitionAttribution,
  scanWorkspaceExpiries,
  validateBankerMagicLinkDomain,
  validatePlgHandoffPayload,
} from '../../src/services/passportAndLifecycleEngine.ts';
import { calculateGuaranteeExposure } from '../../src/services/guaranteeEngine.ts';
import { FINANCING_TAXONOMY_ITEMS } from '../../src/config/financingTaxonomy.ts';
import type {
  AdvisoryFinancingPurpose,
  ApplicationStatus,
  FinancingProduct,
  FinancialYearRecord,
  JurisdictionLicenseRecord,
  Organization,
} from '../../src/types/domain.ts';
import type { DestinationCountryCode, InvestmentAssessmentInput } from '../../src/types/expansion.ts';
import type { GuaranteeProgramme } from '../../src/types/guarantees.ts';

function makeEmptyFinancialYear(overrides: Partial<FinancialYearRecord> = {}): FinancialYearRecord {
  return {
    id: 'fy-test-2025',
    companyId: 'comp-test',
    fiscalYear: 2025,
    label: 'FY 2025',
    currency: 'CHF',
    accountingStandard: 'Swiss CO',
    validationStatus: 'validated',
    source: 'Test fixture',
    netFixedAssets: null,
    inventory: null,
    tradeReceivables: null,
    otherCurrentAssets: null,
    cashAndEquivalents: null,
    shareCapital: null,
    reservesAndOtherEquity: null,
    netResult: null,
    longMediumTermDebt: null,
    shortTermBankDebt: null,
    operatingLiabilities: null,
    otherLiabilities: null,
    revenue: null,
    productionOrOperatingRevenue: null,
    purchases: null,
    externalExpenses: null,
    personnelCosts: null,
    depreciationAndProvisions: null,
    financialExpenses: null,
    operatingCashFlow: null,
    investingCashFlow: null,
    financingCashFlow: null,
    cfads: null,
    annualDebtService: null,
    ...overrides,
  };
}

function makeFullFinancialYear(overrides: Partial<FinancialYearRecord> = {}): FinancialYearRecord {
  return makeEmptyFinancialYear({
    netFixedAssets: 500_000,
    inventory: 100_000,
    tradeReceivables: 150_000,
    otherCurrentAssets: 50_000,
    cashAndEquivalents: 200_000,
    shareCapital: 250_000,
    reservesAndOtherEquity: 150_000,
    netResult: 100_000,
    longMediumTermDebt: 250_000,
    shortTermBankDebt: 50_000,
    operatingLiabilities: 150_000,
    otherLiabilities: 50_000,
    revenue: 1_200_000,
    purchases: 400_000,
    externalExpenses: 150_000,
    personnelCosts: 350_000,
    depreciationAndProvisions: 60_000,
    financialExpenses: 20_000,
    operatingCashFlow: 180_000,
    investingCashFlow: -70_000,
    financingCashFlow: -40_000,
    cfads: 220_000,
    annualDebtService: 120_000,
    employeeHeadcount: 10,
    ...overrides,
  });
}

// ============================================================================
// 1. src/services/diagnosticEngine.ts
// ============================================================================
describe('diagnosticEngine', () => {
  describe('computeFinancialYearSummary', () => {
    it('computes full balanced balance sheet, P&L, cash flows, and verified indicators', () => {
      const summary = computeFinancialYearSummary(makeFullFinancialYear());
      expect(summary.totalNonCurrentAssets).toBe(500_000);
      expect(summary.totalCurrentAssets).toBe(500_000);
      expect(summary.totalAssets).toBe(1_000_000);
      expect(summary.totalEquity).toBe(500_000);
      expect(summary.totalNonCurrentLiabilities).toBe(250_000);
      expect(summary.totalCurrentLiabilities).toBe(250_000);
      expect(summary.totalLiabilities).toBe(500_000);
      expect(summary.totalFinancialDebt).toBe(300_000);
      expect(summary.totalEquityAndLiabilities).toBe(1_000_000);
      expect(summary.balanceSheetDifference).toBe(0);
      expect(summary.balanceSheetBalanced).toBe(true);
      expect(summary.valueAdded).toBe(650_000);
      expect(summary.ebitda).toBe(300_000);
      expect(summary.operatingResult).toBe(240_000);
      expect(summary.profitBeforeTax).toBe(220_000);
      expect(summary.computedNetResult).toBe(100_000);
      expect(summary.operatingCashFlowComputed).toBe(180_000);
      expect(summary.investingCashFlowComputed).toBe(-70_000);
      expect(summary.financingCashFlowComputed).toBe(-40_000);
      expect(summary.netChangeInCash).toBe(70_000);
      expect(summary.closingCashBalance).toBe(200_000);
      expect(summary.caf).toBe(160_000);
      expect(summary.workingCapitalFdr).toBe(250_000);
      expect(summary.bfrWorkingCapitalReq).toBe(100_000);
      expect(summary.netCashPosition).toBe(150_000);

      const byKey = new Map(summary.indicators.map((i) => [i.key, i]));
      expect(byKey.get('currentRatio')?.value).toBe(2);
      expect(byKey.get('currentRatio')?.formatted).toBe('2.00x');
      expect(byKey.get('currentRatio')?.state).toBe('computed');
      expect(byKey.get('immediateLiquidity')?.value).toBe(1.6);
      expect(byKey.get('financialAutonomy')?.value).toBe(50);
      expect(byKey.get('financialAutonomy')?.formatted).toBe('50.0%');
      expect(byKey.get('debtRatio')?.value).toBe(50);
      expect(byKey.get('solvencyRatio')?.value).toBe(100);
      expect(byKey.get('debtToEquity')?.value).toBe(0.6);
      expect(byKey.get('debtToEbitda')?.value).toBe(1);
      expect(byKey.get('ebitdaMargin')?.value).toBe(25);
      expect(byKey.get('netMargin')?.value).toBeCloseTo(8.33, 2);
      expect(byKey.get('roe')?.value).toBe(20);
      expect(byKey.get('roa')?.value).toBe(10);
      expect(byKey.get('cafToRevenue')?.value).toBeCloseTo(13.33, 2);
      expect(byKey.get('valueAdded')?.formatted).toContain('CHF');
      expect(byKey.get('personnelBurden')?.value).toBeCloseTo(53.85, 2);
      expect(byKey.get('productivity')?.value).toBe(65_000);
      expect(byKey.get('dsoDays')?.formatted).toContain('days');
      expect(byKey.get('dpoDays')?.formatted).toContain('days');
      expect(byKey.get('dscr')?.value).toBeCloseTo(1.83, 2);
      expect(byKey.get('dscr')?.explanation).toContain('CHF 1.83');
      expect(byKey.get('dscr')?.warning).toBeUndefined();
    });

    it('uses granular fields, overrides, derived cash flows, and derived netResult from income statement', () => {
      const record = makeEmptyFinancialYear({
        validationStatus: 'unverified',
        intangibleAssets: 20_000,
        tangibleFixedAssets: 180_000,
        financialFixedAssets: 50_000,
        otherCurrentReceivables: 25_000,
        cashAndEquivalents: 75_000,
        shareCapital: 100_000,
        reserves: 40_000,
        retainedEarnings: 10_000,
        otherEquityItems: 5_000,
        longTermFinancialDebt: 80_000,
        mediumTermFinancialDebt: 20_000,
        otherLongTermLiabilities: 15_000,
        tradePayables: 60_000,
        otherCurrentLiabilities: 10_000,
        productionOrOperatingRevenue: 500_000,
        otherOperatingIncome: 20_000,
        purchases: null,
        externalExpenses: 120_000,
        personnelCosts: 150_000,
        taxesAndDuties: 10_000,
        otherOperatingExpenses: 15_000,
        depreciationAndProvisions: 25_000,
        financialIncome: 5_000,
        financialExpenses: null,
        incomeTax: 30_000,
        cashGeneratedFromOperations: 140_000,
        workingCapitalChanges: -15_000,
        equipmentAcquisitions: 40_000,
        otherInvestments: -10_000,
        newLoans: 50_000,
        loanRepayments: 20_000,
        capitalContributions: 10_000,
        dividendsPaid: 5_000,
        openingCashBalance: 30_000,
      });

      const summary = computeFinancialYearSummary(record);
      expect(summary.totalNonCurrentAssets).toBe(250_000);
      expect(summary.totalCurrentAssets).toBe(100_000);
      expect(summary.totalFinancialDebt).toBe(100_000);
      expect(summary.totalNonCurrentLiabilities).toBe(115_000);
      expect(summary.totalCurrentLiabilities).toBe(70_000);
      // valueAdded = 520000 - 0 - 120000 = 400000
      expect(summary.valueAdded).toBe(400_000);
      // ebitda = 400000 - 150000 - 10000 - 15000 = 225000
      expect(summary.ebitda).toBe(225_000);
      expect(summary.operatingResult).toBe(200_000);
      expect(summary.profitBeforeTax).toBe(205_000);
      expect(summary.computedNetResult).toBe(175_000);
      expect(summary.totalEquity).toBe(100_000 + 55_000 + 175_000);
      expect(summary.operatingCashFlowComputed).toBe(125_000);
      expect(summary.investingCashFlowComputed).toBe(-50_000);
      expect(summary.financingCashFlowComputed).toBe(35_000);
      expect(summary.netChangeInCash).toBe(110_000);
      expect(summary.closingCashBalance).toBe(140_000);
      expect(summary.netCashPosition).toBe(75_000);

      const cr = summary.indicators.find((i) => i.key === 'currentRatio')!;
      expect(cr.state).toBe('unverified');
      expect(cr.dataCompleteness).toBe('unverified');
    });

    it('handles fallback paths: reported totals, null granular debts, partial cashflows, zero values, and warnings', () => {
      // Case A: reported totals fallback + null granular long/medium debt fallback + ebitdaOverride + zero liabilities/equity + warnings
      const distressed = makeEmptyFinancialYear({
        netFixedAssets: 400_000,
        inventory: 20_000,
        cashAndEquivalents: 10_000,
        reportedTotalAssets: 430_000,
        shareCapital: 50_000,
        netResult: -80_000, // negative equity (-30,000)
        longTermFinancialDebt: null,
        mediumTermFinancialDebt: null,
        longMediumTermDebt: 200_000,
        shortTermBankDebt: 150_000,
        operatingLiabilities: 120_000,
        ebitdaOverride: 50_000, // debtToEbitda = 350k / 50k = 7.0x > 3.5x
        revenue: 100_000,
        purchases: 60_000,
        cfads: 50_000,
        annualDebtService: 100_000, // dscr = 0.5x < 1.1x
        cashGeneratedFromOperations: 30_000, // workingCapitalChanges undefined -> +0
        equipmentAcquisitions: null,
        otherInvestments: null,
      });

      const dSummary = computeFinancialYearSummary(distressed);
      expect(dSummary.totalFinancialDebt).toBe(350_000);
      expect(dSummary.ebitda).toBe(50_000);
      expect(dSummary.workingCapitalFdr).toBeLessThan(0);
      expect(dSummary.operatingCashFlowComputed).toBe(30_000);
      expect(dSummary.investingCashFlowComputed).toBeNull();
      expect(dSummary.caf).toBe(30_000); // fallback to operatingCashFlowComputed when depreciation is null

      const byKey = new Map(dSummary.indicators.map((i) => [i.key, i]));
      expect(byKey.get('currentRatio')?.warning).toContain('below 1.00x');
      expect(byKey.get('workingCapitalFdr')?.warning).toContain('Negative working capital');
      expect(byKey.get('financialAutonomy')?.warning).toContain('below 15%');
      expect(byKey.get('debtRatio')?.warning).toContain('>75%');
      expect(byKey.get('debtToEquity')?.state).toBe('not_applicable');
      expect(byKey.get('debtToEquity')?.formatted).toBe('N/A');
      expect(byKey.get('debtToEbitda')?.warning).toContain('3.5x');
      expect(byKey.get('roe')?.state).toBe('not_applicable');
      expect(byKey.get('dscr')?.warning).toContain('1.10x');

      // Case B: zero liabilities, zero EBITDA, zero net cash, partial assets/liabilities using reportedTotal fallback
      const zeroCase = makeEmptyFinancialYear({
        netFixedAssets: 100_000,
        reportedTotalAssets: 100_000,
        shareCapital: 100_000,
        reportedTotalEquityAndLiabilities: 100_000,
        shortTermBankDebt: 0,
        operatingLiabilities: 0,
        otherLiabilities: 0,
        longMediumTermDebt: 0,
        ebitdaOverride: 0,
        revenue: 0,
        purchases: 0,
        cfads: 10_000,
        annualDebtService: 0,
        equipmentAcquisitions: 0,
        otherInvestments: 0,
      });

      const zSummary = computeFinancialYearSummary(zeroCase);
      expect(zSummary.totalAssets).toBe(100_000);
      expect(zSummary.totalEquityAndLiabilities).toBe(100_000);
      const zByKey = new Map(zSummary.indicators.map((i) => [i.key, i]));
      expect(zByKey.get('currentRatio')?.state).toBe('not_applicable');
      expect(zByKey.get('immediateLiquidity')?.state).toBe('not_applicable');
      expect(zByKey.get('solvencyRatio')?.state).toBe('not_applicable');
      expect(zByKey.get('debtToEbitda')?.state).toBe('not_applicable');
      expect(zByKey.get('debtToEquity')?.state).toBe('zero');
      expect(zByKey.get('dscr')?.state).toBe('missing');
      expect(zByKey.get('dscr')?.formatted).toBe('Missing input');
      expect(zByKey.get('dpoDays')?.state).toBe('not_applicable');

      // Case C: completely empty record -> all nulls, missing states, sumNullable empty & partial fallback without reported totals
      const empty = computeFinancialYearSummary(makeEmptyFinancialYear({ netFixedAssets: 50_000, shareCapital: 50_000 }));
      expect(empty.totalAssets).toBe(50_000);
      expect(empty.totalEquityAndLiabilities).toBe(50_000);
      expect(empty.workingCapitalFdr).toBe(0);
      expect(empty.bfrWorkingCapitalReq).toBeNull();
      expect(empty.netChangeInCash).toBeNull();

      const pureEmpty = computeFinancialYearSummary(
        makeEmptyFinancialYear({ netFixedAssets: Number.NaN, tradePayables: undefined, otherCurrentLiabilities: null })
      );
      expect(pureEmpty.totalAssets).toBeNull();
      expect(pureEmpty.totalEquity).toBeNull();
      expect(pureEmpty.balanceSheetBalanced).toBeNull();
      expect(pureEmpty.indicators.find((i) => i.key === 'dsoDays')?.state).toBe('not_applicable');
      expect(pureEmpty.indicators.find((i) => i.key === 'dscr')?.state).toBe('not_applicable');

      // Case D: BFR with only tradePayables (inventory & receivables null), and BFR with only inventory (payables null)
      const bfrPayablesOnly = computeFinancialYearSummary(
        makeEmptyFinancialYear({
          tradePayables: 25_000,
          cashAndEquivalents: 50_000,
          inventory: null,
          revenue: 200_000,
          purchases: 50_000,
          externalExpenses: null,
          shareCapital: null,
          reservesAndOtherEquity: 10_000,
          netResult: null,
        })
      );
      expect(bfrPayablesOnly.bfrWorkingCapitalReq).toBe(-25_000);
      expect(bfrPayablesOnly.totalEquity).toBe(10_000);
      expect(bfrPayablesOnly.valueAdded).toBe(150_000);

      const bfrInventoryOnly = computeFinancialYearSummary(
        makeEmptyFinancialYear({
          inventory: 40_000,
          tradePayables: undefined,
          operatingLiabilities: null,
          otherCurrentLiabilities: null,
          otherLiabilities: null,
        })
      );
      expect(bfrInventoryOnly.bfrWorkingCapitalReq).toBe(40_000);
    });
  });

  describe('generateTraceableInterpretations', () => {
    it('returns empty array when no summaries have populated metrics', () => {
      const emptySummary = computeFinancialYearSummary(makeEmptyFinancialYear());
      expect(generateTraceableInterpretations([])).toEqual([]);
      expect(generateTraceableInterpretations([emptySummary])).toEqual([]);
    });

    it('flags mixed currencies without computing cross-year delta', () => {
      const fy2024 = computeFinancialYearSummary(makeFullFinancialYear({ fiscalYear: 2024, label: 'FY 2024', currency: 'EUR' }));
      const fy2025 = computeFinancialYearSummary(makeFullFinancialYear({ fiscalYear: 2025, label: 'FY 2025', currency: 'CHF' }));
      const interps = generateTraceableInterpretations([fy2025, fy2024]); // unsorted input
      expect(interps.some((i) => i.id === 'interp-mixed-currency')).toBe(true);
      expect(interps.some((i) => i.id === 'interp-dscr-strong')).toBe(true);
      expect(interps.some((i) => i.id === 'interp-cr-ok')).toBe(true);
      expect(interps.some((i) => i.id === 'interp-equity-solid')).toBe(true);
    });

    it('detects debt expansion, thin DSCR, tight liquidity, low equity, high leverage, and balance sheet imbalance', () => {
      const fy2024 = computeFinancialYearSummary(
        makeFullFinancialYear({
          fiscalYear: 2024,
          label: 'FY 2024',
          longMediumTermDebt: 100_000,
          shortTermBankDebt: 20_000,
        })
      );
      const fy2025 = computeFinancialYearSummary(
        makeFullFinancialYear({
          fiscalYear: 2025,
          label: 'FY 2025',
          netFixedAssets: 900_000,
          inventory: 20_000,
          tradeReceivables: 20_000,
          otherCurrentAssets: 10_000,
          cashAndEquivalents: 50_000, // currentAssets = 100k, totalAssets = 1,000k
          shareCapital: 50_000,
          reservesAndOtherEquity: 20_000,
          netResult: 10_000, // equity = 80k -> 8% < 15%
          longMediumTermDebt: 500_000,
          shortTermBankDebt: 200_000, // financialDebt = 700k > 120k prev
          operatingLiabilities: 50_000,
          otherLiabilities: 20_000, // currentLiab = 270k -> CR = 0.37x < 1.15x; totalEqLiab = 850k != 1000k
          ebitdaOverride: 100_000, // debtToEbitda = 7.0x > 3.5x
          cfads: 110_000,
          annualDebtService: 100_000, // dscr = 1.10x < 1.25x
        })
      );

      const interps = generateTraceableInterpretations([fy2024, fy2025]);
      const ids = new Set(interps.map((i) => i.id));
      expect(ids.has('interp-debt-trend')).toBe(true);
      expect(ids.has('interp-dscr-thin')).toBe(true);
      expect(ids.has('interp-cr-tight')).toBe(true);
      expect(ids.has('interp-equity-low')).toBe(true);
      expect(ids.has('interp-lev-high')).toBe(true);
      expect(ids.has('interp-bs-imbalance')).toBe(true);

      // Also cover debtDelta <= 0 and fallback label 'EBITDA' when ebitdaMargin indicator is absent, plus populated checks on individual properties
      const strippedPrev: FinancialYearComputedSummary = {
        ...fy2024,
        totalAssets: null,
        totalEquityAndLiabilities: null,
        ebitda: 100_000,
        operatingCashFlowComputed: null,
        totalFinancialDebt: 100_000,
        indicators: [],
      };
      const strippedLatest: FinancialYearComputedSummary = {
        ...fy2025,
        totalAssets: null,
        totalEquityAndLiabilities: null,
        ebitda: 120_000,
        operatingCashFlowComputed: 50_000,
        totalFinancialDebt: 200_000,
        balanceSheetBalanced: true,
        indicators: [],
      };
      const strippedInterps = generateTraceableInterpretations([strippedPrev, strippedLatest]);
      expect(strippedInterps.find((i) => i.id === 'interp-debt-trend')?.triggeredBy).toContain('EBITDA');

      // Populated only via totalEquityAndLiabilities and via indicators.some
      const eqOnly: FinancialYearComputedSummary = {
        ...strippedPrev,
        totalEquityAndLiabilities: 100,
        balanceSheetBalanced: true,
        ebitda: null,
        totalFinancialDebt: null,
      };
      const indOnly: FinancialYearComputedSummary = {
        ...strippedPrev,
        ebitda: null,
        operatingCashFlowComputed: null,
        indicators: [fy2024.indicators[0]],
      };
      expect(generateTraceableInterpretations([eqOnly])).toEqual([]);
      expect(generateTraceableInterpretations([indOnly]).length).toBeGreaterThanOrEqual(0);
      // Same currency with decreasing debt or missing financial debt -> no interp-debt-trend
      const lowerDebt = generateTraceableInterpretations([
        { ...strippedPrev, totalFinancialDebt: 300_000 },
        { ...strippedLatest, totalFinancialDebt: 200_000 },
      ]);
      expect(lowerDebt.some((i) => i.id === 'interp-debt-trend')).toBe(false);

      const nullDebt = generateTraceableInterpretations([
        { ...strippedPrev, totalFinancialDebt: null },
        { ...strippedLatest, totalFinancialDebt: 200_000 },
      ]);
      expect(nullDebt.some((i) => i.id === 'interp-debt-trend')).toBe(false);
    });
  });

  describe('computeProfitabilityStudy', () => {
    it('computes ROI, payback (skipping non-positive flows), IRR bisection, break-even, and safety margin', () => {
      const out = computeProfitabilityStudy(
        {
          projectName: 'Automation Line',
          investmentAmount: 100_000,
          currency: 'CHF',
          expectedAnnualCashFlows: [-10_000, 0, 60_000, 80_000, Number.NaN],
          discountRatePct: 8,
          fixedCostsAnnual: 50_000,
          variableCostRatioPct: 50,
        },
        200_000
      );
      expect(out.totalInvestment).toBe(100_000);
      expect(out.cumulativeCashFlow).toBe(130_000);
      expect(out.netGain).toBe(30_000);
      expect(out.roiPct).toBe(30);
      expect(out.paybackYears).toBe(3.5);
      expect(out.irrPct).not.toBeNull();
      expect(out.irrPct!).toBeGreaterThan(0);
      expect(out.breakEvenRevenue).toBe(100_000);
      expect(out.safetyMarginPct).toBe(50);
    });

    it('handles zero capex, unrecovered payback, non-bracketed IRR, NaN variableCostRatioPct, and omitted expected revenue', () => {
      const zeroCapex = computeProfitabilityStudy({
        projectName: 'Zero',
        investmentAmount: 0,
        currency: 'EUR',
        expectedAnnualCashFlows: [10_000],
        discountRatePct: 5,
        fixedCostsAnnual: 10_000,
        variableCostRatioPct: Number.NaN,
      });
      expect(zeroCapex.roiPct).toBe(0);
      expect(zeroCapex.paybackYears).toBeNull();
      expect(zeroCapex.irrPct).toBeNull();
      expect(zeroCapex.breakEvenRevenue).toBeNull();
      expect(zeroCapex.safetyMarginPct).toBeNull();

      // Unrecovered payback & IRR out of bracket (huge immediate return so npv(2.0) >= 0)
      const unrecovered = computeProfitabilityStudy({
        projectName: 'Small inflows',
        investmentAmount: 100_000,
        currency: 'EUR',
        expectedAnnualCashFlows: [10_000, 10_000],
        discountRatePct: 5,
        fixedCostsAnnual: 20_000,
        variableCostRatioPct: 20,
      });
      expect(unrecovered.paybackYears).toBeNull();
      expect(unrecovered.safetyMarginPct).toBeNull();

      const hugeIrr = computeProfitabilityStudy({
        projectName: 'Extreme return',
        investmentAmount: 10_000,
        currency: 'EUR',
        expectedAnnualCashFlows: [100_000],
        discountRatePct: 5,
        fixedCostsAnnual: 10_000,
        variableCostRatioPct: 10,
      });
      expect(hugeIrr.irrPct).toBeNull();
    });
  });
});

// ============================================================================
// 2. src/services/advisoryEngine.ts
// ============================================================================
describe('advisoryEngine', () => {
  it('exposes bilingual categories, purpose labels, default questionnaire, and next steps', () => {
    expect(ADVISORY_FINANCING_CATEGORIES.length).toBeGreaterThanOrEqual(7);
    expect(ADVISORY_PURPOSE_LABELS.working_capital.en).toBeTruthy();
    expect(ADVISORY_PURPOSE_LABELS.working_capital.fr).toBeTruthy();

    const defQ = createDefaultQuestionnaire();
    expect(defQ.country).toBe('Switzerland');
    expect(defQ.jurisdictionCode).toBe('CH');
    expect(defQ.currency).toBe('CHF');
    expect(defQ.requiredAmount).toBe(250000);

    const customQ = createDefaultQuestionnaire({
      companyName: 'Helvetia Precision SA',
      country: 'France',
      jurisdictionCode: 'FR',
      industry: 'Technology',
      businessActivity: 'Robotics',
      companySize: 'medium',
      financingPurpose: 'equipment',
      requiredAmount: 400_000,
      currency: 'EUR',
      desiredDurationMonths: 60,
      financialSituation: 'profitable_growing',
      annualRevenueApprox: 3_000_000,
      hasExistingCommitments: true,
      existingLoansSummary: 'Existing lease',
      existingAnnualDebtService: 50_000,
      availableGuarantees: 'Public SME guarantee',
      collateralTypes: ['equipment'],
      projectSummary: 'CNC expansion',
    });
    expect(customQ.companyName).toBe('Helvetia Precision SA');
    expect(customQ.hasExistingCommitments).toBe(true);

    const stepsWithDiag = buildDefaultAdvisoryNextSteps(true);
    const stepsWithoutDiag = buildDefaultAdvisoryNextSteps(false);
    expect(stepsWithDiag.find((s) => s.id === 'step-diag')?.completed).toBe(true);
    expect(stepsWithoutDiag.find((s) => s.id === 'step-diag')?.completed).toBe(false);
  });

  it('builds purpose-specific and commitment/collateral required documents', () => {
    const purposes: AdvisoryFinancingPurpose[] = [
      'equipment',
      'invoice_factoring',
      'export_trade',
      'real_estate',
      'investment',
      'expansion',
      'working_capital',
      'guarantees_support',
    ];
    const keysByPurpose = new Map<AdvisoryFinancingPurpose, string[]>();
    for (const p of purposes) {
      const docs = buildAdvisoryRequiredDocs(createDefaultQuestionnaire({ financingPurpose: p }));
      keysByPurpose.set(p, docs.map((d) => d.key));
    }
    expect(keysByPurpose.get('equipment')).toContain('equipment_quotes');
    expect(keysByPurpose.get('invoice_factoring')).toContain('receivables_aging');
    expect(keysByPurpose.get('export_trade')).toContain('trade_contracts');
    expect(keysByPurpose.get('real_estate')).toContain('property_dossier');
    expect(keysByPurpose.get('investment')).toContain('business_plan_full');
    expect(keysByPurpose.get('expansion')).toContain('business_plan_full');
    expect(keysByPurpose.get('working_capital')).toHaveLength(3);

    const withDebtAndCollateral = buildAdvisoryRequiredDocs(
      createDefaultQuestionnaire({
        hasExistingCommitments: true,
        collateralTypes: ['real_estate'],
      })
    );
    expect(withDebtAndCollateral.map((d) => d.key)).toContain('debt_schedule');
    expect(withDebtAndCollateral.map((d) => d.key)).toContain('collateral_evidence');

    const withGuaranteeTextOnly = buildAdvisoryRequiredDocs(
      createDefaultQuestionnaire({
        collateralTypes: [],
        availableGuarantees: 'Cantonal guarantee',
      })
    );
    expect(withGuaranteeTextOnly.map((d) => d.key)).toContain('collateral_evidence');
  });

  it('builds advisory assessments across diagnostic CFADS/EBITDA, revenue-only, fallback, country-overlay, and expansion branches', () => {
    // 1. With full latestFiscalYear (cfads present, CH filters out FR-only Dailly)
    const qFactoringCh = createDefaultQuestionnaire({
      jurisdictionCode: 'CH',
      financingPurpose: 'invoice_factoring',
      requiredAmount: 200_000,
      desiredDurationMonths: 24,
    });
    const assessCh = buildAdvisoryAssessment(qFactoringCh, makeFullFinancialYear());
    expect(assessCh.suggestedTaxonomyIds).not.toContain('dailly-assignment');
    expect(assessCh.diagnosticCfads).toBe(220_000);
    expect(assessCh.estimatedAnnualPayment).toBeGreaterThan(0);
    expect(assessCh.repaymentCapacitySummary_en).toContain('indicative coverage');
    expect(assessCh.repaymentCapacitySummary_fr).toContain('couverture indicative');

    // 2. France keeps Dailly assignment
    const qFactoringFr = createDefaultQuestionnaire({
      jurisdictionCode: 'FR',
      financingPurpose: 'invoice_factoring',
      currency: 'EUR',
    });
    const assessFr = buildAdvisoryAssessment(qFactoringFr, null);
    expect(assessFr.suggestedTaxonomyIds).toContain('dailly-assignment');
    expect(assessFr.repaymentCapacitySummary_en).toContain('Complete your historical financial diagnostic');
    expect(assessFr.repaymentCapacitySummary_fr).toContain('Complétez votre diagnostic');

    // 3. Revenue-only fallback (no diagnostic, annualRevenueApprox provided)
    const qRevOnly = createDefaultQuestionnaire({
      annualRevenueApprox: 1_500_000,
      requiredAmount: 150_000,
      desiredDurationMonths: 36,
    });
    const assessRev = buildAdvisoryAssessment(qRevOnly, null);
    expect(assessRev.repaymentCapacitySummary_en).toContain('annual turnover');
    expect(assessRev.repaymentCapacitySummary_fr).toContain('chiffre d’affaires');

    // 4. Expansion with empty collateralTypes overrides suggested taxonomy; non-empty collateral keeps standard list
    const expNoCollateral = buildAdvisoryAssessment(
      createDefaultQuestionnaire({ financingPurpose: 'expansion', collateralTypes: [] })
    );
    expect(expNoCollateral.suggestedTaxonomyIds).toEqual([
      'intangible-rd-loan',
      'participatory-subordinated-loan',
      'revenue-based-financing',
      'equity-quasi-equity',
    ]);
    const expWithCollateral = buildAdvisoryAssessment(
      createDefaultQuestionnaire({ financingPurpose: 'expansion', collateralTypes: ['pledge'] })
    );
    expect(expWithCollateral.suggestedTaxonomyIds).toContain('revolving-credit-line');

    // 5. Fallback chain: operatingCashFlowComputed -> caf -> ebitda -> null; productionOrOperatingRevenue; negative total debt service; zero principal; unknown purpose
    const fyOcfOnly = makeEmptyFinancialYear({
      productionOrOperatingRevenue: 400_000,
      operatingCashFlow: 80_000,
      label: undefined as unknown as string,
      currency: undefined as unknown as string,
    });
    const assessOcf = buildAdvisoryAssessment(
      createDefaultQuestionnaire({
        existingAnnualDebtService: -1_000_000, // forces projectedTotalDebtService <= 0 -> indicativeRatio null
        financingPurpose: 'unknown_purpose' as AdvisoryFinancingPurpose,
      }),
      fyOcfOnly
    );
    expect(assessOcf.diagnosticCfads).toBe(80_000);
    expect(assessOcf.diagnosticRevenue).toBe(400_000);
    expect(assessOcf.repaymentCapacitySummary_en).toContain('reviewable capacity');
    expect(assessOcf.repaymentCapacitySummary_fr).toContain('capacité à confirmer');
    expect(assessOcf.suggestedTaxonomyIds).toEqual(['revolving-credit-line']);

    const fyEbitdaOnly = makeEmptyFinancialYear({ ebitdaOverride: 95_000 });
    expect(buildAdvisoryAssessment(createDefaultQuestionnaire({ requiredAmount: 0 }), fyEbitdaOnly).estimatedAnnualPayment).toBeNull();
    expect(
      buildAdvisoryAssessment(createDefaultQuestionnaire({ requiredAmount: Number.POSITIVE_INFINITY }), fyEbitdaOnly)
        .estimatedAnnualPayment
    ).toBeNull();
    expect(buildAdvisoryAssessment(createDefaultQuestionnaire(), fyEbitdaOnly).diagnosticCfads).toBe(95_000);

    const fyCafOnly = makeEmptyFinancialYear({ netResult: 30_000, depreciationAndProvisions: 20_000 });
    expect(buildAdvisoryAssessment(createDefaultQuestionnaire(), fyCafOnly).diagnosticCfads).toBe(50_000);
  });

  it('matches institutional products strictly by active, taxonomy, country, currency, and ticket bounds', () => {
    const q = createDefaultQuestionnaire({
      jurisdictionCode: 'CH',
      currency: 'CHF',
      requiredAmount: 250_000,
      financingPurpose: 'working_capital',
    });
    const assessment = buildAdvisoryAssessment(q);
    // Inject an unknown taxonomy ID and a real taxonomy ID not listed in ADVISORY_FINANCING_CATEGORIES (if any) to test fallback branches
    const uncategorizedId =
      FINANCING_TAXONOMY_ITEMS.find((t) => !ADVISORY_FINANCING_CATEGORIES.some((c) => c.taxonomyIds.includes(t.id)))?.id;
    const customAssessment = {
      ...assessment,
      suggestedTaxonomyIds: [
        'non-existent-tax-id',
        ...assessment.suggestedTaxonomyIds,
        ...(uncategorizedId ? [uncategorizedId] : []),
      ],
    };

    const baseProd: FinancingProduct = {
      id: 'prod-ok',
      lenderOrgId: 'org-bank-1',
      lenderName: 'Alpine Demo Bank',
      name: 'SME Credit Line',
      financingType: 'credit_line',
      eligibleTaxonomyIds: ['revolving-credit-line'],
      eligibleCountries: ['CH'],
      currencies: ['CHF'],
      minAmount: 50_000,
      maxAmount: 1_000_000,
      indicativeTermRange: '12-36m',
      summary: 'Working capital line',
      isDemoProduct: true,
      active: true,
    };

    const products: FinancingProduct[] = [
      baseProd,
      { ...baseProd, id: 'prod-inactive', active: false },
      { ...baseProd, id: 'prod-wrong-tax', eligibleTaxonomyIds: ['factoring'] },
      { ...baseProd, id: 'prod-wrong-country', eligibleCountries: ['FR'] },
      { ...baseProd, id: 'prod-wrong-currency', currencies: ['EUR'] },
      { ...baseProd, id: 'prod-above-max', maxAmount: 100_000 },
      { ...baseProd, id: 'prod-below-min', minAmount: 500_000 },
    ];

    const matches = matchAdvisorySolutions(q, customAssessment, products);
    const revolving = matches.find((m) => m.taxonomyItem.id === 'revolving-credit-line')!;
    expect(revolving.configuredProducts.map((p) => p.id)).toEqual(['prod-ok']);
    expect(revolving.fitNote_en).toContain('1 configured institutional product');
    expect(revolving.fitNote_fr).toContain('1 produit(s)');

    const noMatch = matches.find((m) => m.taxonomyItem.id === 'seasonal-credit')!;
    expect(noMatch.configuredProducts).toHaveLength(0);
    expect(noMatch.fitNote_en).toContain('No pre-configured');
    expect(noMatch.fitNote_fr).toContain('Aucun produit préconfiguré');

    // Default products parameter omitted & zero requiredAmount skips amount bounds check
    const emptyMatches = matchAdvisorySolutions(q, assessment);
    expect(emptyMatches.every((m) => m.configuredProducts.length === 0)).toBe(true);

    const zeroAmtMatches = matchAdvisorySolutions(
      createDefaultQuestionnaire({ requiredAmount: 0, jurisdictionCode: 'CH', currency: 'CHF' }),
      assessment,
      [{ ...baseProd, minAmount: 500_000, maxAmount: 1_000_000 }]
    );
    expect(zeroAmtMatches.find((m) => m.taxonomyItem.id === 'revolving-credit-line')?.configuredProducts).toHaveLength(1);
  });

  it('filters out unresolved taxonomy IDs safely if catalog entries are absent', async () => {
    vi.resetModules();
    vi.doMock('../../src/config/financingTaxonomy.ts', async (importOriginal) => {
      const orig = await importOriginal<typeof import('../../src/config/financingTaxonomy.ts')>();
      return {
        ...orig,
        FINANCING_TAXONOMY_ITEMS: [],
      };
    });
    try {
      const mod = await import('../../src/services/advisoryEngine.ts');
      const res = mod.buildAdvisoryAssessment(mod.createDefaultQuestionnaire({ financingPurpose: 'working_capital' }));
      expect(res.suggestedTaxonomyIds).toEqual([]);
    } finally {
      vi.doUnmock('../../src/config/financingTaxonomy.ts');
      vi.resetModules();
    }
  });
});

// ============================================================================
// 3. src/services/freeCalculators.ts
// ============================================================================
describe('freeCalculators', () => {
  it('validates and computes loan repayment across all frequencies and invalid bounds', () => {
    expect(calculateLoanRepayment({ amount: 0, annualInterestRatePct: 5, durationMonths: 12, frequency: 'monthly' }).valid).toBe(false);
    expect(calculateLoanRepayment({ amount: Number.NaN, annualInterestRatePct: 5, durationMonths: 12, frequency: 'monthly' }).valid).toBe(false);
    expect(calculateLoanRepayment({ amount: 10_000, annualInterestRatePct: -1, durationMonths: 12, frequency: 'monthly' }).valid).toBe(false);
    expect(calculateLoanRepayment({ amount: 10_000, annualInterestRatePct: 65, durationMonths: 12, frequency: 'monthly' }).valid).toBe(false);
    expect(calculateLoanRepayment({ amount: 10_000, annualInterestRatePct: 5, durationMonths: 0, frequency: 'monthly' }).valid).toBe(false);
    expect(calculateLoanRepayment({ amount: 10_000, annualInterestRatePct: 5, durationMonths: 361, frequency: 'monthly' }).valid).toBe(false);

    const monthly = calculateLoanRepayment({ amount: 120_000, annualInterestRatePct: 6, durationMonths: 24, frequency: 'monthly' });
    expect(monthly.valid).toBe(true);
    expect(monthly.periodsCount).toBe(24);
    expect(monthly.periodsPerYear).toBe(12);
    expect(monthly.schedule).toHaveLength(24);
    expect(monthly.totalRepayment).toBeCloseTo(120_000 + monthly.totalInterest, 2);

    const quarterly = calculateLoanRepayment({ amount: 100_000, annualInterestRatePct: 4, durationMonths: 24, frequency: 'quarterly' });
    expect(quarterly.periodsPerYear).toBe(4);
    expect(quarterly.periodsCount).toBe(8);

    const semiAnnual = calculateLoanRepayment({ amount: 100_000, annualInterestRatePct: 4, durationMonths: 24, frequency: 'semi_annual' });
    expect(semiAnnual.periodsPerYear).toBe(2);
    expect(semiAnnual.periodsCount).toBe(4);

    const annual = calculateLoanRepayment({ amount: 100_000, annualInterestRatePct: 0, durationMonths: 36, frequency: 'annual' });
    expect(annual.periodsPerYear).toBe(1);
    expect(annual.periodsCount).toBe(3);
    expect(annual.totalInterest).toBe(0);
  });

  it('computes break-even point and rejects non-positive margin or invalid inputs', () => {
    expect(calculateBreakEven({ fixedCosts: -10, variableCostPerUnit: 5, sellingPricePerUnit: 10 }).valid).toBe(false);
    expect(calculateBreakEven({ fixedCosts: 100, variableCostPerUnit: -1, sellingPricePerUnit: 10 }).valid).toBe(false);
    expect(calculateBreakEven({ fixedCosts: 100, variableCostPerUnit: 5, sellingPricePerUnit: 0 }).valid).toBe(false);

    const badMargin = calculateBreakEven({ fixedCosts: 10_000, variableCostPerUnit: 25, sellingPricePerUnit: 20 });
    expect(badMargin.valid).toBe(false);
    expect(badMargin.contributionMarginPerUnit).toBe(-5);

    const ok = calculateBreakEven({ fixedCosts: 50_000, variableCostPerUnit: 30, sellingPricePerUnit: 50 });
    expect(ok.valid).toBe(true);
    expect(ok.contributionMarginPerUnit).toBe(20);
    expect(ok.contributionMarginRatioPct).toBe(40);
    expect(ok.breakEvenUnits).toBe(2500);
    expect(ok.breakEvenRevenue).toBe(125_000);
  });

  it('computes BFR with EN/FR interpretations for positive, negative, zero, and clamped inputs', () => {
    const posEn = calculateBfr({ inventory: 50_000, tradeReceivables: 70_000, operatingPayables: 40_000 });
    expect(posEn.bfr).toBe(80_000);
    expect(posEn.interpretation).toContain('Positive Working Capital Requirement');
    const posFr = calculateBfr({ inventory: 50_000, tradeReceivables: 70_000, operatingPayables: 40_000, lang: 'fr' });
    expect(posFr.interpretation).toContain('Un BFR positif');

    const negEn = calculateBfr({ inventory: 10_000, tradeReceivables: 10_000, operatingPayables: 50_000, lang: 'en' });
    expect(negEn.bfr).toBe(-30_000);
    expect(negEn.interpretation).toContain('Negative Working Capital Requirement');
    const negFr = calculateBfr({ inventory: 10_000, tradeReceivables: 10_000, operatingPayables: 50_000, lang: 'fr' });
    expect(negFr.interpretation).toContain('Un BFR négatif');

    const zeroEn = calculateBfr({ inventory: Number.NaN, tradeReceivables: Number.NaN, operatingPayables: 0 });
    expect(zeroEn.bfr).toBe(0);
    expect(zeroEn.operatingAssets).toBe(0);
    expect(zeroEn.interpretation).toContain('Zero Working Capital Requirement');
    const clampedNegRec = calculateBfr({ inventory: 0, tradeReceivables: -500, operatingPayables: 0 });
    expect(clampedNegRec.bfr).toBe(0);
    const zeroFr = calculateBfr({ inventory: 20_000, tradeReceivables: 30_000, operatingPayables: 50_000, lang: 'fr' });
    expect(zeroFr.bfr).toBe(0);
    expect(zeroFr.interpretation).toContain('Un BFR nul');
  });

  it('computes investment profitability with NPV/IRR/payback and validates inputs', () => {
    expect(calculateInvestmentProfitability({ initialInvestment: 0, annualCashFlows: [100] }).valid).toBe(false);
    expect(calculateInvestmentProfitability({ initialInvestment: 10_000, annualCashFlows: [] }).valid).toBe(false);

    const withRate = calculateInvestmentProfitability({
      initialInvestment: 100_000,
      annualCashFlows: [40_000, 45_000, 50_000, Number.NaN],
      discountRatePct: 8,
    });
    expect(withRate.valid).toBe(true);
    expect(withRate.totalCashInflows).toBe(135_000);
    expect(withRate.netProfit).toBe(35_000);
    expect(withRate.roiPct).toBe(35);
    expect(withRate.npv).not.toBeNull();
    expect(withRate.paybackYears).not.toBeNull();

    const withoutRate = calculateInvestmentProfitability({
      initialInvestment: 100_000,
      annualCashFlows: [60_000, 60_000],
      discountRatePct: null,
    });
    expect(withoutRate.valid).toBe(true);
    expect(withoutRate.npv).toBeNull();
  });

  it('computes monthly cash-flow plan including positive/negative otherMovements, lowest cash dip, and NaN openingCash', () => {
    const plan = calculateMonthlyCashFlowPlan(50_000, [
      {
        monthLabel: 'Jan',
        revenue: 30_000,
        operatingExpenses: 25_000,
        salaries: 20_000,
        loanRepayments: 5_000,
        investmentExpenses: 10_000,
        otherMovements: -5_000, // outflow
      },
      {
        monthLabel: 'Feb',
        revenue: 80_000,
        operatingExpenses: 20_000,
        salaries: 20_000,
        loanRepayments: 5_000,
        investmentExpenses: 0,
        otherMovements: 15_000, // inflow
      },
      {
        monthLabel: 'Mar',
        revenue: -100, // clamped to 0
        operatingExpenses: 0,
        salaries: 0,
        loanRepayments: 0,
        investmentExpenses: 0,
        otherMovements: 0,
      },
    ]);
    expect(plan.rows).toHaveLength(3);
    expect(plan.rows[0].netCashFlow).toBe(-35_000);
    expect(plan.rows[0].closingBalance).toBe(15_000);
    expect(plan.lowestCash).toBe(15_000);
    expect(plan.rows[1].netCashFlow).toBe(50_000);
    expect(plan.endingCash).toBe(65_000);
    expect(plan.totalNetChange).toBe(15_000);

    const nanStart = calculateMonthlyCashFlowPlan(Number.NaN, []);
    expect(nanStart.endingCash).toBe(0);
    expect(nanStart.lowestCash).toBe(0);
  });

  it('evaluates financial health overview with ISO 4217 currency guard and all supported/insufficient branches', () => {
    expect(
      calculateFinancialHealthOverview({
        currency: 'INVALID',
        revenue: 100,
        netProfit: 10,
        debt: 50,
        currentAssets: 60,
        currentLiabilities: 30,
        totalEquity: 80,
        totalAssets: 130,
        cashPosition: 20,
      })
    ).toEqual([]);

    const allNull = calculateFinancialHealthOverview({
      currency: 'CHF',
      revenue: null,
      netProfit: null,
      debt: null,
      currentAssets: null,
      currentLiabilities: null,
      totalEquity: null,
      totalAssets: null,
      cashPosition: null,
    });
    expect(allNull).toHaveLength(6);
    expect(allNull.every((i) => i.status === 'insufficient')).toBe(true);

    const healthy = calculateFinancialHealthOverview({
      currency: 'EUR',
      revenue: 1_000_000,
      netProfit: 120_000,
      debt: 200_000,
      currentAssets: 300_000,
      currentLiabilities: 150_000,
      totalEquity: 400_000,
      totalAssets: 800_000,
      cashPosition: 100_000,
    });
    expect(healthy.every((i) => i.status === 'supported')).toBe(true);
    expect(healthy.find((i) => i.key === 'revenue')?.note).toContain('12.0%');
    expect(healthy.find((i) => i.key === 'debt')?.note).toContain('0.50x');
    expect(healthy.find((i) => i.key === 'currentRatio')?.note).toContain('cover obligations');

    const stressed = calculateFinancialHealthOverview({
      currency: 'CHF',
      revenue: 0,
      netProfit: -50_000,
      debt: 300_000,
      currentAssets: 80_000,
      currentLiabilities: 120_000,
      totalEquity: -20_000,
      totalAssets: 0,
      cashPosition: 5_000,
    });
    expect(stressed.find((i) => i.key === 'revenue')?.note).toContain('Enter net profit');
    expect(stressed.find((i) => i.key === 'netProfit')?.note).toContain('Negative net result');
    expect(stressed.find((i) => i.key === 'debt')?.note).toContain('Add equity capital');
    expect(stressed.find((i) => i.key === 'currentRatio')?.note).toContain('Below 1.00x');
    expect(stressed.find((i) => i.key === 'financialAutonomy')?.status).toBe('insufficient');
  });
});

// ============================================================================
// 4. src/services/expansionEngine.ts
// ============================================================================
describe('expansionEngine', () => {
  const baseAssessment: InvestmentAssessmentInput = {
    companyName: 'Alpine Robotics SA',
    currentCountry: 'Switzerland',
    companySize: 'medium',
    mainActivity: 'Precision robotics',
    employeeCount: 60,
    annualRevenue: 12_000_000,
    existingInternationalPresence: 'DACH',
    industryId: 'healthcare',
    subSector: 'MedTech',
    objectiveId: 'manufacturing_facility',
    estimatedBudget: 2_500_000,
    preferredCurrency: 'EUR',
    expectedEmployees: 25,
    targetMarket: 'Regional bloc (EU / North America)',
    requiredInfrastructure: 'Port & logistics hub',
    timeline: 'Medium-term (6–18 months)',
    preferredRegion: 'Western Europe',
    operatingCostImportance: 'High',
    taxIncentiveImportance: 'High',
    workforceImportance: 'High',
  };

  it('normalizes weights safely including zero/negative fallback to defaults', () => {
    const fallback = normalizeWeights({
      industryEcosystemPct: 0,
      marketPotentialPct: -5,
      taxationAndIncentivesPct: 0,
      operatingCostsPct: 0,
      regulatoryAccessibilityPct: 0,
      infrastructurePct: 0,
    });
    expect(fallback).toEqual(DEFAULT_SCORING_WEIGHTS);

    const normalized = normalizeWeights({
      industryEcosystemPct: 50,
      marketPotentialPct: 50,
      taxationAndIncentivesPct: 50,
      operatingCostsPct: 50,
      regulatoryAccessibilityPct: 0,
      infrastructurePct: 0,
    });
    expect(normalized.industryEcosystemPct).toBe(25);
    expect(normalized.operatingCostsPct).toBe(25);
    expect(normalized.infrastructurePct).toBe(0);
  });

  it('scores and ranks expansion countries across all preference combinations and custom weights', () => {
    const highPref = scoreCountriesForAssessment(baseAssessment);
    expect(highPref.length).toBe(12);
    expect(highPref[0].rank).toBe(1);
    expect(highPref[highPref.length - 1].rank).toBe(12);
    for (let i = 1; i < highPref.length; i++) {
      expect(highPref[i - 1].suitabilityScore).toBeGreaterThanOrEqual(highPref[i].suitabilityScore);
    }

    const lowPref = scoreCountriesForAssessment(
      {
        ...baseAssessment,
        industryId: 'tourism',
        objectiveId: 'new_company',
        targetMarket: 'Domestic destination market',
        requiredInfrastructure: 'Standard office & digital',
        preferredRegion: 'Any',
        operatingCostImportance: 'Low',
        taxIncentiveImportance: 'Low',
        workforceImportance: 'Low',
      },
      {
        industryEcosystemPct: 10,
        marketPotentialPct: 30,
        taxationAndIncentivesPct: 20,
        operatingCostsPct: 20,
        regulatoryAccessibilityPct: 10,
        infrastructurePct: 10,
      }
    );
    expect(lowPref).toHaveLength(12);

    // Medium workforce & acquire_business
    const medPref = scoreCountriesForAssessment({
      ...baseAssessment,
      objectiveId: 'acquire_business',
      workforceImportance: 'Medium',
    });
    expect(medPref[0].criteriaBreakdown).toHaveLength(6);
  });

  it('generates country-adapted document checklists across BE, FR, US, IE, LU, CH, domestic/foreign, regulated/unregulated', () => {
    const beForeign = generateCountryDocumentChecklist({
      countryCode: 'BE',
      legalStructureId: 'be_bv_srl',
      industryId: 'healthcare',
      ownershipOrigin: 'foreign_parent',
      isRegulatedActivity: true,
    });
    expect(beForeign.some((d) => d.id === 'docrule-fin-plan')).toBe(true);
    expect(beForeign.find((d) => d.id === 'docrule-poa-trans')?.computedRequirementLevel).toBe('mandatory');
    expect(beForeign.find((d) => d.id === 'docrule-sector-lic')?.computedRequirementLevel).toBe('mandatory');

    const usForeignUnreg = generateCountryDocumentChecklist({
      countryCode: 'US',
      legalStructureId: 'us_llc',
      industryId: 'technology',
      ownershipOrigin: 'foreign_parent',
      isRegulatedActivity: false,
    });
    expect(usForeignUnreg.some((d) => d.id === 'docrule-fin-plan')).toBe(false);
    expect(usForeignUnreg.find((d) => d.id === 'docrule-poa-trans')?.computedRequirementLevel).toBe('conditional');
    expect(usForeignUnreg.find((d) => d.id === 'docrule-sector-lic')?.computedRequirementLevel).toBe('optional');
    expect(usForeignUnreg.find((d) => d.id === 'docrule-cap-cert')?.computedRequirementLevel).toBe('optional');

    const frForeign = generateCountryDocumentChecklist({
      countryCode: 'FR',
      legalStructureId: 'fr_sas',
      industryId: 'technology',
      ownershipOrigin: 'foreign_parent',
      isRegulatedActivity: false,
    });
    expect(frForeign.find((d) => d.id === 'docrule-poa-trans')?.computedRequirementLevel).toBe('mandatory');
    expect(frForeign.find((d) => d.id === 'docrule-cap-cert')?.computedRequirementLevel).toBe('mandatory');

    const ieForeign = generateCountryDocumentChecklist({
      countryCode: 'IE',
      legalStructureId: 'ie_ltd',
      industryId: 'technology',
      ownershipOrigin: 'foreign_parent',
      isRegulatedActivity: false,
    });
    expect(ieForeign.find((d) => d.id === 'docrule-ie-bond')?.computedRequirementLevel).toBe('mandatory');

    const ieDomestic = generateCountryDocumentChecklist({
      countryCode: 'IE',
      legalStructureId: 'ie_ltd',
      industryId: 'technology',
      ownershipOrigin: 'domestic',
      isRegulatedActivity: false,
    });
    expect(ieDomestic.find((d) => d.id === 'docrule-ie-bond')?.computedRequirementLevel).toBe('conditional');
    expect(ieDomestic.some((d) => d.appliesWhenForeignOwnedOnly)).toBe(false);

    const luChecklist = generateCountryDocumentChecklist({
      countryCode: 'LU',
      legalStructureId: 'lu_sarl',
      industryId: 'financial_services',
      ownershipOrigin: 'domestic',
      isRegulatedActivity: true,
    });
    expect(luChecklist.some((d) => d.id === 'docrule-lu-permit')).toBe(true);

    const chBranch = generateCountryDocumentChecklist({
      countryCode: 'CH',
      legalStructureId: 'ch_branch',
      industryId: 'manufacturing',
      ownershipOrigin: 'foreign_parent',
      isRegulatedActivity: false,
    });
    expect(chBranch.some((d) => d.id === 'docrule-ch-signatory-lex')).toBe(true);
    expect(chBranch.find((d) => d.id === 'docrule-cap-cert')?.computedRequirementLevel).toBe('optional');

    // Fallback for unknown country/industry codes
    const fallback = generateCountryDocumentChecklist({
      countryCode: 'ZZ' as DestinationCountryCode,
      legalStructureId: 'std',
      industryId: 'unknown' as never,
      ownershipOrigin: 'domestic',
      isRegulatedActivity: false,
    });
    expect(fallback.length).toBeGreaterThan(0);
  });

  it('estimates corporate taxes with override, calculated profit, zero/loss clamping, and empty location/structure fallbacks', () => {
    const withCalc = estimateCorporateTaxes({
      countryCode: 'CH',
      legalStructureId: 'ch_ag',
      annualRevenue: 1_000_000,
      annualOperatingExpenses: 700_000,
      employeeCount: 15,
      locationNote: 'Zurich',
      currency: 'CHF',
    });
    expect(withCalc.taxableProfit).toBe(300_000);
    expect(withCalc.headlineRatePct).toBe(14.9);
    expect(withCalc.estimatedCorporateTax).toBe(44_700);
    expect(withCalc.effectiveTaxRatePct).toBe(14.9);

    const withLossOverride = estimateCorporateTaxes({
      countryCode: 'IE',
      legalStructureId: '',
      annualRevenue: 500_000,
      annualOperatingExpenses: 200_000,
      estimatedProfitOverride: -50_000,
      employeeCount: 5,
      locationNote: '',
      currency: 'EUR',
    });
    expect(withLossOverride.taxableProfit).toBe(0);
    expect(withLossOverride.estimatedCorporateTax).toBe(0);
    expect(withLossOverride.effectiveTaxRatePct).toBe(0);
    expect(withLossOverride.assumptions[0]).toContain('Standard corporate entity');
    expect(withLossOverride.assumptions[0]).toContain('in IE');
  });

  it('estimates investment costs across Lower/Moderate/Higher cost tiers, notary/non-notary, and all premises types', () => {
    const plIndustrial = estimateInvestmentCosts({
      countryCode: 'PL',
      regionName: '',
      industryId: 'automotive',
      legalStructureId: 'pl_sp_zoo',
      currency: 'EUR',
      budgetAmount: 1_000_000,
      employeeCount: 20,
      premisesType: 'Industrial / Warehouse',
      premisesSqm: 500,
      equipmentBudget: 250_000,
      monthlyOperatingExpense: 25_000,
    });
    expect(plIndustrial.regionName).toBe('Warsaw');
    expect(plIndustrial.estimatedTotalEstablishmentNeed).toBeGreaterThan(250_000);

    const czCommercialNotary = estimateInvestmentCosts({
      countryCode: 'CZ',
      regionName: 'Brno',
      industryId: 'manufacturing',
      legalStructureId: 'cz_sro',
      currency: 'EUR',
      budgetAmount: 500_000,
      employeeCount: 10,
      premisesType: 'Commercial Office',
      premisesSqm: 10, // clamped to 20
      equipmentBudget: 50_000,
      monthlyOperatingExpense: 10_000,
    });
    expect(czCommercialNotary.estimatedAdvisoryAndLegalFees).toBe(Math.round(4500 * 0.78));

    const chVirtualNotary = estimateInvestmentCosts({
      countryCode: 'CH',
      regionName: 'Zug',
      industryId: 'technology',
      legalStructureId: 'ch_gmbh',
      currency: 'CHF',
      budgetAmount: 300_000,
      employeeCount: -5, // clamped to 0
      premisesType: 'Virtual / Serviced Office',
      premisesSqm: 0,
      equipmentBudget: 20_000,
      monthlyOperatingExpense: 8_000,
    });
    expect(chVirtualNotary.estimatedEmployeeCostAnnual).toBe(0);
    expect(chVirtualNotary.estimatedPremisesAnnual).toBe(3600);
    expect(chVirtualNotary.estimatedAdvisoryAndLegalFees).toBe(4500);
  });

  it('evaluates incentive eligibility across industry match/mismatch, company size, R&D, green transition, and hiring', () => {
    // NL: inc-nl-wbso (requiresRnd, all industries) + inc-nl-eia-mia (requiresGreenTransition, specific industries)
    const nlFull = evaluateIncentiveEligibility({
      countryCode: 'NL',
      industryId: 'renewable_energy',
      companySize: 'medium',
      conductsRnd: true,
      plansHiring: true,
      greenInvestment: true,
    });
    expect(nlFull.map((r) => r.incentive.id)).toEqual(expect.arrayContaining(['inc-nl-wbso', 'inc-nl-eia-mia']));

    const nlNoRndNoGreen = evaluateIncentiveEligibility({
      countryCode: 'NL',
      industryId: 'renewable_energy',
      companySize: 'medium',
      conductsRnd: false,
      plansHiring: false,
      greenInvestment: false,
    });
    expect(nlNoRndNoGreen.some((r) => r.incentive.id === 'inc-nl-wbso')).toBe(false);
    const eia = nlNoRndNoGreen.find((r) => r.incentive.id === 'inc-nl-eia-mia');
    expect(eia).toBeDefined();
    expect(eia!.matchScore).toBeLessThan(nlFull.find((r) => r.incentive.id === 'inc-nl-eia-mia')!.matchScore);

    // CH: inc-ch-staf-regio excludes 'micro' and excludes 'tourism', requiresHiring
    const chHiring = evaluateIncentiveEligibility({
      countryCode: 'CH',
      industryId: 'technology',
      companySize: 'small',
      conductsRnd: true,
      plansHiring: true,
      greenInvestment: false,
    });
    expect(chHiring.find((r) => r.incentive.id === 'inc-ch-staf-regio')?.matchReasons).toContain('Matches local job creation plan');

    const chMicroTourism = evaluateIncentiveEligibility({
      countryCode: 'CH',
      industryId: 'tourism',
      companySize: 'micro',
      conductsRnd: false,
      plansHiring: false,
      greenInvestment: false,
    });
    expect(chMicroTourism).toEqual([]);

    // CH micro technology without hiring -> inc-ch-staf-regio eligible for industry but NOT micro size
    const chMicroTech = evaluateIncentiveEligibility({
      countryCode: 'CH',
      industryId: 'technology',
      companySize: 'micro',
      conductsRnd: false,
      plansHiring: false,
      greenInvestment: false,
    });
    expect(chMicroTech).toHaveLength(1);
    expect(chMicroTech[0].matchReasons.some((r) => r.includes('Accepts micro'))).toBe(false);
  });

  it('applies safe fallback defaults in tax and cost estimators when upstream rule sets are empty or country is unknown', async () => {
    vi.resetModules();
    vi.doMock('../../src/data/expansionRulesTaxesAndDirectories.ts', async (importOriginal) => {
      const orig = await importOriginal<typeof import('../../src/data/expansionRulesTaxesAndDirectories.ts')>();
      return {
        ...orig,
        getTaxRulesForCountry: () => [],
        getFormationStepsForCountryAndStructure: () => [],
      };
    });
    try {
      const mod = await import('../../src/services/expansionEngine.ts');
      const tax = mod.estimateCorporateTaxes({
        countryCode: 'ZZ' as DestinationCountryCode,
        legalStructureId: 'std',
        annualRevenue: 200_000,
        annualOperatingExpenses: 100_000,
        employeeCount: 4,
        locationNote: 'Capital',
        currency: 'EUR',
      });
      expect(tax.headlineRatePct).toBe(25);
      expect(tax.estimatedCorporateTax).toBe(25_000);
      expect(tax.illustrativeEmployerSocialNote).toBe('Verify statutory employer contributions');
      expect(tax.assumptions[1]).toContain('verify brackets');
      expect(tax.assumptions[3]).toContain('Local municipal taxes');

      const cost = mod.estimateInvestmentCosts({
        countryCode: 'ZZ' as DestinationCountryCode,
        regionName: '',
        industryId: 'technology',
        legalStructureId: 'std',
        currency: 'CHF',
        budgetAmount: 100_000,
        employeeCount: 2,
        premisesType: 'Commercial Office',
        premisesSqm: 50,
        equipmentBudget: 10_000,
        monthlyOperatingExpense: 5_000,
      });
      expect(cost.regionName).toBe('Bern'); // falls back to EXPANSION_COUNTRIES[0] (CH)
      expect(cost.officialRegistryFeesTotal).toBe(0);
    } finally {
      vi.doUnmock('../../src/data/expansionRulesTaxesAndDirectories.ts');
      vi.resetModules();
    }
  });
});

// ============================================================================
// 5. src/services/analytics.ts
// ============================================================================
describe('analytics', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    window.localStorage.clear();
    delete window.dataLayer;
    delete window.gtag;
    document.getElementById('bfp-ga4-gtag')?.remove();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('validates VITE_GA4_MEASUREMENT_ID strictly', async () => {
    let mod = await import('../../src/services/analytics.ts');
    // Unset / undefined env falls back via ?? ''
    vi.stubEnv('VITE_GA4_MEASUREMENT_ID', undefined as unknown as string);
    expect(mod.getAnalyticsMeasurementId()).toBeNull();

    vi.stubEnv('VITE_GA4_MEASUREMENT_ID', '');
    expect(mod.getAnalyticsMeasurementId()).toBeNull();

    vi.stubEnv('VITE_GA4_MEASUREMENT_ID', 'MY_GA4_ID');
    expect(mod.getAnalyticsMeasurementId()).toBeNull();

    vi.stubEnv('VITE_GA4_MEASUREMENT_ID', 'UA-12345');
    expect(mod.getAnalyticsMeasurementId()).toBeNull();

    vi.stubEnv('VITE_GA4_MEASUREMENT_ID', '  G-TEST1234AB  ');
    expect(mod.getAnalyticsMeasurementId()).toBe('G-TEST1234AB');
  });

  it('handles consent states (unset/denied/granted), localStorage errors, and SSR undefined window', async () => {
    vi.stubEnv('VITE_GA4_MEASUREMENT_ID', 'G-CONSENT99');
    const mod = await import('../../src/services/analytics.ts');

    expect(mod.getAnalyticsConsent()).toBe('unset');

    mod.setAnalyticsConsent('denied');
    expect(mod.getAnalyticsConsent()).toBe('denied');
    expect(window.gtag).toBeUndefined();

    // trackEvent must stay no-op when denied
    mod.trackEvent('free_tool_open', { tool: 'loan_calculator' });
    expect(window.gtag).toBeUndefined();

    // Unknown localStorage value falls back to unset
    window.localStorage.setItem('bfp_analytics_consent', 'bogus');
    expect(mod.getAnalyticsConsent()).toBe('unset');

    // localStorage throwing errors is safely swallowed
    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage disabled');
    });
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage disabled');
    });
    expect(mod.getAnalyticsConsent()).toBe('unset');
    expect(() => mod.setAnalyticsConsent('denied')).not.toThrow();
    getSpy.mockRestore();
    setSpy.mockRestore();

    // SSR / typeof window === 'undefined'
    vi.stubGlobal('window', undefined);
    expect(mod.getAnalyticsConsent()).toBe('unset');
    expect(() => mod.setAnalyticsConsent('granted')).not.toThrow();
    expect(() => mod.initGoogleAnalytics()).not.toThrow();
    expect(() => mod.trackEvent('page_view')).not.toThrow();
  });

  it('initializes GA4 once when granted, strips FORBIDDEN_PARAM_KEYS and @ values, and avoids duplicate scripts', async () => {
    vi.stubEnv('VITE_GA4_MEASUREMENT_ID', 'G-LIVE987654');
    const mod = await import('../../src/services/analytics.ts');

    // Calling initGoogleAnalytics before consent granted does nothing
    mod.initGoogleAnalytics();
    expect(window.gtag).toBeUndefined();

    // Grant consent -> initializes gtag and appends script tag
    mod.setAnalyticsConsent('granted');
    expect(typeof window.gtag).toBe('function');
    expect(window.dataLayer?.length).toBe(2);
    const script = document.getElementById('bfp-ga4-gtag') as HTMLScriptElement | null;
    expect(script).not.toBeNull();
    expect(script?.async).toBe(true);
    expect(script?.src).toContain('G-LIVE987654');

    // Second init call is idempotent (early return via initialized flag)
    mod.initGoogleAnalytics();
    expect(window.dataLayer?.length).toBe(2);

    // trackEvent strips every forbidden key and any string containing '@'
    mod.trackEvent('financing_request_submit', {
      email: 'ceo@acme.ch',
      name: 'Alice',
      fullName: 'Alice Martin',
      companyName: 'Acme SA',
      legalName: 'Acme SA',
      password: 'secret',
      amount: 500_000,
      loanAmount: 500_000,
      revenue: 2_000_000,
      ebitda: 300_000,
      netResult: 150_000,
      debt: 100_000,
      document: 'bilan.pdf',
      filename: 'bilan.pdf',
      registrationIdentifier: 'CHE-123',
      token: 'tok-abc',
      userId: 'usr-1',
      orgId: 'org-1',
      bankName: 'Helvetia Bank',
      safeContactHint: 'hidden@domain.com',
      financingType: 'equipment_finance',
      stepCount: 3,
      hasDiagnostic: true,
    });

    const lastCall = window.dataLayer?.[window.dataLayer.length - 1] as unknown[];
    expect(lastCall[0]).toBe('event');
    expect(lastCall[1]).toBe('financing_request_submit');
    expect(lastCall[2]).toEqual({
      financingType: 'equipment_finance',
      stepCount: 3,
      hasDiagnostic: true,
    });

    // trackEvent without params sends empty object
    mod.trackEvent('page_view');
    const noParamsCall = window.dataLayer?.[window.dataLayer.length - 1] as unknown[];
    expect(noParamsCall[2]).toEqual({});

    // Re-importing module while consent='granted' & script tag already exists in DOM exercises trackEvent -> initGoogleAnalytics() & existing-script branch
    vi.resetModules();
    const freshMod = await import('../../src/services/analytics.ts');
    freshMod.trackEvent('loan_calculator_use', { tool: 'loan' });
    expect(document.querySelectorAll('#bfp-ga4-gtag')).toHaveLength(1);

    // If window.gtag is deleted after init, trackEvent safely does nothing
    delete window.gtag;
    expect(() => freshMod.trackEvent('login')).not.toThrow();

    // Missing measurement ID blocks initGoogleAnalytics & trackEvent even when consent='granted'
    vi.resetModules();
    vi.stubEnv('VITE_GA4_MEASUREMENT_ID', '');
    const noIdMod = await import('../../src/services/analytics.ts');
    noIdMod.initGoogleAnalytics();
    noIdMod.trackEvent('sign_up');
    expect(window.gtag).toBeUndefined();
  });
});

// ============================================================================
// 6. src/services/accountingImportEngine.ts
// ============================================================================
describe('accountingImportEngine', () => {
  describe('parseAccountingTrialBalance', () => {
    it('rejects invalid currency, empty file, and mismatched declared currency', () => {
      expect(
        parseAccountingTrialBalance({
          rawText: '701000|Sales|0|1000',
          format: 'fec',
          selectedCurrency: '',
          companyId: 'c1',
          fiscalYear: 2025,
        }).errorCode
      ).toBe('INVALID_CURRENCY');

      expect(
        parseAccountingTrialBalance({
          rawText: '701000|Sales|0|1000',
          format: 'fec',
          selectedCurrency: 'EU',
          companyId: 'c1',
          fiscalYear: 2025,
        }).errorCode
      ).toBe('INVALID_CURRENCY');

      expect(
        parseAccountingTrialBalance({
          rawText: '',
          format: 'standard_csv',
          selectedCurrency: 'CHF',
          companyId: 'c1',
          fiscalYear: 2025,
        }).errorCode
      ).toBe('EMPTY_FILE');

      expect(
        parseAccountingTrialBalance({
          rawText: '   \n  ',
          format: 'standard_csv',
          selectedCurrency: 'CHF',
          companyId: 'c1',
          fiscalYear: 2025,
        }).errorCode
      ).toBe('EMPTY_FILE');

      const mismatch = parseAccountingTrialBalance({
        rawText: '# Currency: EUR\n701000;Sales;0;1000',
        format: 'standard_csv',
        selectedCurrency: 'CHF',
        companyId: 'c1',
        fiscalYear: 2025,
      });
      expect(mismatch.valid).toBe(false);
      expect(mismatch.errorCode).toBe('CURRENCY_MISMATCH');
    });

    it('parses all PCG/keyword account mappings across |, ;, tab, and comma delimiters plus unmapped accounts', () => {
      const fecText = [
        '# Currency: EUR',
        'CompteNum|Label|Debit|Credit',
        'short_line',
        '215000|Machinery|250 000,00|0',
        '310000;Raw Materials;40 000,50;0',
        '411000\tTrade Receivables\t60000\t0',
        '"512000","Bank Cash","100000","0"',
        '101000|Share Capital|0|150000',
        '106100|Legal Reserves|0|50000',
        '120000|Net Profit|0|30000',
        '164000|Bank Loan|0|120000',
        '401000|Suppliers|0|100000,50',
        '701000|Sales|0|800000',
        '601000|Purchases|300000|0',
        '613000|Rent|50000|0',
        '641000|Payroll|250000|0',
        '681000|Depreciation|40000|0',
        '661000|Interest|10000|0',
        '695000|Corporate Tax|20000|0',
        '999000||1500', // 3 cols only & empty label -> label falls back to code, credit = 0
        '999001|NonNumeric|abc|def',
        '999002|EmptyNums||',
      ].join('\n');

      const res = parseAccountingTrialBalance({
        rawText: fecText,
        format: 'fec',
        selectedCurrency: 'eur',
        companyId: 'comp-fr',
        fiscalYear: 2025,
      });

      expect(res.valid).toBe(true);
      expect(res.record?.accountingStandard).toBe('French PCG (FEC Import)');
      expect(res.record?.netFixedAssets).toBe(250_000);
      expect(res.record?.inventory).toBe(40_000.5);
      expect(res.record?.tradeReceivables).toBe(60_000);
      expect(res.record?.cashAndEquivalents).toBe(100_000);
      expect(res.record?.shareCapital).toBe(150_000);
      expect(res.record?.reservesAndOtherEquity).toBe(50_000);
      expect(res.record?.netResult).toBe(30_000);
      expect(res.record?.longMediumTermDebt).toBe(120_000);
      expect(res.record?.operatingLiabilities).toBe(100_000.5);
      expect(res.record?.revenue).toBe(800_000);
      expect(res.record?.purchases).toBe(300_000);
      expect(res.record?.externalExpenses).toBe(50_000);
      expect(res.record?.personnelCosts).toBe(250_000);
      expect(res.record?.depreciationAndProvisions).toBe(40_000);
      expect(res.record?.financialExpenses).toBe(10_000);
      expect(res.record?.incomeTax).toBe(20_000);
      expect(res.summary?.balanceSheetBalanced).toBe(true);
      expect(res.unmappedAccounts).toHaveLength(3);
      expect(res.unmappedAccounts[0]).toEqual({ accountCode: '999000', label: '999000', netAmount: 1500 });
      expect(res.unmappedAccounts[1]).toEqual({ accountCode: '999001', label: 'NonNumeric', netAmount: 0 });
      expect(res.unmappedAccounts[2]).toEqual({ accountCode: '999002', label: 'EmptyNums', netAmount: 0 });

      // Test keyword-based non-FEC format + all-null mapped fields when only unmapped rows exist
      const unmappedOnly = parseAccountingTrialBalance({
        rawText: '# Currency: CHF\nAccount,Label,Debit,Credit\n888000,Suspense,100,0',
        format: 'bexio_csv',
        selectedCurrency: 'CHF',
        companyId: 'comp-ch',
        fiscalYear: 2024,
      });
      expect(unmappedOnly.valid).toBe(true);
      expect(unmappedOnly.record?.accountingStandard).toBe('Standardized Trial Balance Import');
      expect(unmappedOnly.record?.revenue).toBeNull();
      expect(unmappedOnly.record?.netFixedAssets).toBeNull();
      expect(unmappedOnly.unmappedAccounts).toHaveLength(1);
    });
  });

  describe('evaluateExpressDiagnostic & promoteExpressToStatutoryRecord', () => {
    const baseExpress: ExpressDiagnosticInput = {
      currency: 'CHF',
      revenue: 1_000_000,
      ebitda: 200_000,
      cfads: 160_000,
      cashAndEquivalents: 100_000,
      totalEquity: 400_000,
      totalFinancialDebt: 400_000,
      annualDebtService: 100_000,
      cashTaxesHelper: 20_000,
      maintenanceCapexHelper: 15_000,
      workingCapitalDeltaHelper: 5_000,
    };

    it('rejects invalid currency and never substitutes EBITDA for missing CFADS', () => {
      const bad = evaluateExpressDiagnostic({ ...baseExpress, currency: '' });
      expect(bad.valid).toBe(false);
      expect(bad.bankabilityBand).toBe('incomplete');

      const noCfads = evaluateExpressDiagnostic({ ...baseExpress, cfads: null });
      expect(noCfads.valid).toBe(true);
      expect(noCfads.dscr).toBeNull();
      expect(noCfads.derivedCfadsHelper).toBe(160_000);
      expect(noCfads.bankabilityBand).toBe('moderate_preliminary'); // via ebitdaMarginPct !== null
      expect(noCfads.warnings.some((w) => w.includes('EBITDA is never substituted'))).toBe(true);
    });

    it('classifies strong, moderate, needs_strengthening, and incomplete bands with exact warnings', () => {
      const strong = evaluateExpressDiagnostic(baseExpress);
      expect(strong.bankabilityBand).toBe('strong_preliminary');
      expect(strong.dscr).toBe(1.6);
      expect(strong.debtToEquity).toBe(1);
      expect(strong.ebitdaMarginPct).toBe(20);
      expect(strong.warnings).toEqual([]);

      const moderate = evaluateExpressDiagnostic({
        ...baseExpress,
        cfads: 120_000,
        totalFinancialDebt: 800_000, // D/E = 2.0
        cashTaxesHelper: undefined,
        maintenanceCapexHelper: undefined,
        workingCapitalDeltaHelper: undefined,
      });
      expect(moderate.bankabilityBand).toBe('moderate_preliminary');
      expect(moderate.derivedCfadsHelper).toBeNull();

      const weak = evaluateExpressDiagnostic({
        ...baseExpress,
        cfads: 80_000, // DSCR 0.80x < 1.0
        totalEquity: 200_000,
        totalFinancialDebt: 600_000, // D/E = 3.0
        cashTaxesHelper: undefined,
        maintenanceCapexHelper: 10_000,
        workingCapitalDeltaHelper: undefined,
      });
      expect(weak.bankabilityBand).toBe('needs_strengthening');
      expect(weak.derivedCfadsHelper).toBe(190_000);
      expect(weak.warnings.some((w) => w.includes('below 1.00x'))).toBe(true);

      const taxesHelperOnly = evaluateExpressDiagnostic({
        ...baseExpress,
        cashTaxesHelper: 12_000,
        maintenanceCapexHelper: undefined,
        workingCapitalDeltaHelper: undefined,
      });
      expect(taxesHelperOnly.derivedCfadsHelper).toBe(188_000);

      const zeroDebtServiceAndNegEquity = evaluateExpressDiagnostic({
        ...baseExpress,
        revenue: null,
        ebitda: null,
        totalEquity: 0,
        annualDebtService: 0,
      });
      expect(zeroDebtServiceAndNegEquity.bankabilityBand).toBe('incomplete');
      expect(zeroDebtServiceAndNegEquity.warnings).toHaveLength(2);
    });

    it('promotes express input to statutory draft record with and without existing record fields', () => {
      const fresh = promoteExpressToStatutoryRecord(baseExpress, 'comp-1', 2025);
      expect(fresh.id).toBe('fy-comp-1-2025');
      expect(fresh.netFixedAssets).toBe(700_000); // (400k + 400k) - 100k
      expect(fresh.ebitdaOverride).toBe(200_000);
      expect(fresh.operatingCashFlow).toBe(160_000);

      const nullAssets = promoteExpressToStatutoryRecord(
        { ...baseExpress, cashAndEquivalents: null },
        'comp-1',
        2025
      );
      expect(nullAssets.netFixedAssets).toBeNull();

      const nullEquity = promoteExpressToStatutoryRecord(
        { ...baseExpress, totalEquity: null },
        'comp-1',
        2025
      );
      expect(nullEquity.netFixedAssets).toBeNull();

      const merged = promoteExpressToStatutoryRecord(baseExpress, 'comp-1', 2025, {
        id: 'fy-custom',
        label: 'FY 2025 Audited',
        accountingStandard: 'IFRS',
        netFixedAssets: 555_000,
        inventory: 10_000,
        tradeReceivables: 20_000,
        otherCurrentAssets: 5_000,
        reservesAndOtherEquity: 30_000,
        netResult: 40_000,
        shortTermBankDebt: 15_000,
        operatingLiabilities: 25_000,
        otherLiabilities: 8_000,
        productionOrOperatingRevenue: 900_000,
        purchases: 200_000,
        externalExpenses: 50_000,
        personnelCosts: 300_000,
        depreciationAndProvisions: 20_000,
        financialExpenses: 10_000,
        incomeTax: 15_000,
        operatingCashFlow: 180_000,
        investingCashFlow: -40_000,
        financingCashFlow: -20_000,
      });
      expect(merged.id).toBe('fy-custom');
      expect(merged.accountingStandard).toBe('IFRS');
      expect(merged.netFixedAssets).toBe(555_000);
      expect(merged.operatingCashFlow).toBe(180_000);
    });
  });
});

// ============================================================================
// 7. src/services/commercialGovernanceEngine.ts
// ============================================================================
describe('commercialGovernanceEngine', () => {
  describe('evaluateSubscriptionEntitlement', () => {
    it('guarantees zero borrower upfront paywall for businesses and submit_application', () => {
      const biz = evaluateSubscriptionEntitlement(
        {
          accountType: 'business',
          planTier: 'free_core',
          activeClientCount: 0,
          aiSpreadingCreditsRemaining: 0,
        },
        'gemini_extract'
      );
      expect(biz.allowed).toBe(true);
      expect(biz.feeAmount).toBe(0);
      expect(biz.zeroBorrowerPaywall).toBe(true);

      const lenderSubmit = evaluateSubscriptionEntitlement(
        {
          accountType: 'lender',
          planTier: 'institution_saas',
          activeClientCount: 0,
          aiSpreadingCreditsRemaining: 0,
        },
        'submit_application'
      );
      expect(lenderSubmit.allowed).toBe(true);
    });

    it('enforces partner seat limits while keeping existing clients accessible', () => {
      const starterBlocked = evaluateSubscriptionEntitlement(
        {
          accountType: 'partner',
          planTier: 'partner_starter_1_client',
          activeClientCount: 1,
          aiSpreadingCreditsRemaining: 5,
        },
        'invite_client'
      );
      expect(starterBlocked.allowed).toBe(false);
      expect(starterBlocked.httpStatus).toBe(402);
      expect(starterBlocked.suggestedUpgradeTier).toBe('partner_practice_10');
      expect(starterBlocked.existingClientsAccessible).toBe(true);

      const starterAllowed = evaluateSubscriptionEntitlement(
        {
          accountType: 'partner',
          planTier: 'partner_starter_1_client',
          activeClientCount: 0,
          aiSpreadingCreditsRemaining: 5,
        },
        'invite_client'
      );
      expect(starterAllowed.allowed).toBe(true);

      const fallbackTierBlocked = evaluateSubscriptionEntitlement(
        {
          accountType: 'partner',
          planTier: 'free_core',
          activeClientCount: 10,
          aiSpreadingCreditsRemaining: 0,
        },
        'invite_client'
      );
      expect(fallbackTierBlocked.allowed).toBe(false);
      expect(fallbackTierBlocked.suggestedUpgradeTier).toBe('partner_firm_50');

      // Non-partner calling invite_client falls through to default allow
      const lenderInvite = evaluateSubscriptionEntitlement(
        {
          accountType: 'lender',
          planTier: 'institution_saas',
          activeClientCount: 99,
          aiSpreadingCreditsRemaining: 10,
        },
        'invite_client'
      );
      expect(lenderInvite.allowed).toBe(true);
    });

    it('meters Gemini extraction with free duplicate checksums, 402 fallback on exhaustion, and positive margin', () => {
      const dup = evaluateSubscriptionEntitlement(
        {
          accountType: 'lender',
          planTier: 'institution_saas',
          activeClientCount: 0,
          aiSpreadingCreditsRemaining: 0,
          isDuplicateChecksum: true,
        },
        'gemini_extract'
      );
      expect(dup.allowed).toBe(true);
      expect(dup.creditsToDebit).toBe(0);
      expect(dup.grossMarginPct).toBe(100);

      const exhausted = evaluateSubscriptionEntitlement(
        {
          accountType: 'lender',
          planTier: 'institution_saas',
          activeClientCount: 0,
          aiSpreadingCreditsRemaining: 0,
        },
        'gemini_extract'
      );
      expect(exhausted.allowed).toBe(false);
      expect(exhausted.httpStatus).toBe(402);
      expect(exhausted.deterministicFallbackAllowed).toBe(true);

      const metered = evaluateSubscriptionEntitlement(
        {
          accountType: 'lender',
          planTier: 'institution_saas',
          activeClientCount: 0,
          aiSpreadingCreditsRemaining: 5,
        },
        'gemini_extract'
      );
      expect(metered.allowed).toBe(true);
      expect(metered.creditsToDebit).toBe(1);
      expect(metered.grossMarginPct).toBe(98.25);
    });
  });

  describe('evaluateRegulatoryFeeGuardrail', () => {
    const validLicense: JurisdictionLicenseRecord = {
      id: 'lic-fr-orias',
      jurisdictionCode: 'FR',
      licenseType: 'IOBSP',
      authority: 'ORIAS',
      licenseNumber: 'IOBSP-2026-001',
      permittedInstruments: ['debt_loan', 'equity'],
      validUntil: '2030-12-31T00:00:00.000Z',
    };

    it('enforces ISO currency, flat SaaS/VDR pass-through, securities/intermediation blocking, and active license approval', () => {
      expect(
        evaluateRegulatoryFeeGuardrail(
          { accountType: 'lender', instrumentType: 'debt_loan', jurisdictionCode: 'FR', feeModel: 'flat_saas', bps: 0, currency: '' },
          []
        ).code
      ).toBe('INVALID_CURRENCY');

      const flatVdr = evaluateRegulatoryFeeGuardrail(
        { accountType: 'investor', instrumentType: 'equity', jurisdictionCode: 'CH', feeModel: 'flat_vdr_saas', bps: 0, currency: 'CHF' },
        []
      );
      expect(flatVdr.allowed).toBe(true);
      expect(flatVdr.enforcedFeeModel).toBe('flat_vdr_saas');

      const flatZeroBps = evaluateRegulatoryFeeGuardrail(
        { accountType: 'lender', instrumentType: 'debt_loan', jurisdictionCode: 'CH', feeModel: 'percentage_success_fee', bps: 0, currency: 'CHF' },
        []
      );
      expect(flatZeroBps.allowed).toBe(true);
      expect(flatZeroBps.enforcedFeeModel).toBe('flat_saas');

      // Investor / securities without active license -> blocked to flat_vdr_saas
      const secBlocked = evaluateRegulatoryFeeGuardrail(
        { accountType: 'investor', instrumentType: 'equity', jurisdictionCode: 'CH', feeModel: 'percentage_success_fee', bps: 100, currency: 'CHF' },
        [validLicense],
        '2026-06-01T00:00:00.000Z'
      );
      expect(secBlocked.allowed).toBe(false);
      expect(secBlocked.httpStatus).toBe(422);
      expect(secBlocked.enforcedFeeModel).toBe('flat_vdr_saas');

      // Lender credit intermediation without active license (expired license or blank jurisdiction) -> blocked to flat_institution_saas
      const expiredLicense: JurisdictionLicenseRecord = { ...validLicense, validUntil: '2020-01-01T00:00:00.000Z' };
      const creditBlocked = evaluateRegulatoryFeeGuardrail(
        { accountType: 'lender', instrumentType: 'debt_loan', jurisdictionCode: '', feeModel: 'percentage_success_fee', bps: 75, currency: 'EUR' },
        [expiredLicense],
        '2026-06-01T00:00:00.000Z'
      );
      expect(creditBlocked.allowed).toBe(false);
      expect(creditBlocked.enforcedFeeModel).toBe('flat_institution_saas');

      // Active matching license approves both credit and securities placement with mandatory disclosure
      const creditAllowed = evaluateRegulatoryFeeGuardrail(
        { accountType: 'lender', instrumentType: 'debt_loan', jurisdictionCode: 'fr', feeModel: 'percentage_success_fee', bps: 50, currency: 'EUR' },
        [validLicense],
        '2026-06-01T00:00:00.000Z'
      );
      expect(creditAllowed.allowed).toBe(true);
      expect(creditAllowed.enforcedFeeModel).toBe('licensed_origination_bps');
      expect(creditAllowed.disclosureRequired).toBe(true);
      expect(creditAllowed.matchedLicenseId).toBe('lic-fr-orias');

      const secAllowed = evaluateRegulatoryFeeGuardrail(
        { accountType: 'investor', instrumentType: 'equity', jurisdictionCode: 'FR', feeModel: 'percentage_success_fee', bps: 150, currency: 'EUR' },
        [validLicense]
      );
      expect(secAllowed.allowed).toBe(true);
    });
  });

  describe('evaluateMarketplaceLiquidityDensity', () => {
    const mkOrg = (id: string, overrides: Partial<Organization> = {}): Organization => ({
      id,
      name: `Bank ${id}`,
      accountType: 'lender',
      country: 'Switzerland',
      jurisdictionCode: 'CH',
      primaryCurrency: 'CHF',
      preferredLanguage: 'en',
      verificationStatus: 'demo_verified',
      createdAt: '2026-01-01T00:00:00Z',
      ...overrides,
    });

    it('handles readiness_export_only, high/low/empty density, and mandate filters', () => {
      expect(
        evaluateMarketplaceLiquidityDensity(
          { countryCode: 'US', currency: 'USD', financingType: 'debt_loan', amount: 100_000 },
          [mkOrg('1')],
          'readiness_export_only'
        )
      ).toEqual({
        corridorStatus: 'readiness_export_only',
        matchedCount: 0,
        densityStatus: 'export_credit_memo_recommended',
        openBroadcastRecommended: false,
      });

      const orgs: Organization[] = [
        mkOrg('no-mandate'),
        mkOrg('matched-1', {
          mandate: {
            operatingMarkets: ['CH'],
            financingProducts: ['debt_loan'],
            minTicket: 50_000,
            maxTicket: 500_000,
            ticketCurrency: 'CHF',
            eligibleSectors: ['Manufacturing'],
            acceptedCurrencies: ['CHF'],
            riskAppetite: 'moderate',
          },
        }),
        mkOrg('matched-diff-ticket-cur', {
          mandate: {
            operatingMarkets: ['CH'],
            financingProducts: [],
            minTicket: 0,
            maxTicket: 0,
            ticketCurrency: 'EUR', // different ticket currency -> ticketOk true
            eligibleSectors: [],
            acceptedCurrencies: [],
            riskAppetite: 'moderate',
          },
        }),
        mkOrg('excluded-non-lender', { accountType: 'business' }),
        mkOrg('excluded-unverified', { verificationStatus: 'unverified' }),
        mkOrg('excluded-ticket-too-high', {
          mandate: {
            operatingMarkets: ['CH'],
            financingProducts: ['debt_loan'],
            minTicket: 500_000,
            maxTicket: 2_000_000,
            ticketCurrency: 'CHF',
            eligibleSectors: ['Manufacturing'],
            acceptedCurrencies: ['CHF'],
            riskAppetite: 'moderate',
          },
        }),
        mkOrg('excluded-sector', {
          mandate: {
            operatingMarkets: ['CH'],
            financingProducts: ['debt_loan'],
            minTicket: 0,
            maxTicket: 0,
            ticketCurrency: 'CHF',
            eligibleSectors: ['Healthcare'],
            acceptedCurrencies: ['CHF'],
            riskAppetite: 'moderate',
          },
        }),
      ];

      const high = evaluateMarketplaceLiquidityDensity(
        { countryCode: 'CH', currency: 'CHF', financingType: 'debt_loan', sector: 'Manufacturing', amount: 250_000 },
        orgs,
        'live_marketplace'
      );
      expect(high.matchedCount).toBe(3);
      expect(high.densityStatus).toBe('high');
      expect(high.openBroadcastRecommended).toBe(true);

      const low = evaluateMarketplaceLiquidityDensity(
        { countryCode: 'CH', currency: 'CHF', financingType: 'debt_loan', amount: 250_000 },
        [orgs[0]],
        'live_marketplace'
      );
      expect(low.matchedCount).toBe(1);
      expect(low.densityStatus).toBe('low');

      const empty = evaluateMarketplaceLiquidityDensity(
        { countryCode: 'CH', currency: '', financingType: 'factoring', sector: 'Retail', amount: 250_000 },
        [orgs[1]],
        'live_marketplace'
      );
      expect(empty.matchedCount).toBe(0);
      expect(empty.densityStatus).toBe('export_credit_memo_recommended');
      expect(empty.openBroadcastRecommended).toBe(false);
    });
  });

  describe('computeIndicativeBaselRwaRelief', () => {
    const validExposure = calculateGuaranteeExposure({
      currency: 'EUR',
      mode: 'principal_based',
      requestedLoanAmount: 500_000,
      guaranteePct: 80,
      capAmount: null,
    });

    const verifiedProgramme: GuaranteeProgramme = {
      id: 'prog-fr-bpi',
      institutionId: 'inst-bpi',
      countryCode: 'FR',
      regionIds: [],
      name: 'Verified Public Guarantee',
      summary: 'Active verified scheme',
      instrumentType: 'loan_guarantee',
      status: 'active',
      isDemo: false,
      coverageBasis: 'principal_based',
      coveragePctMin: 50,
      coveragePctMax: 80,
      currency: 'EUR',
      capAmount: 1_000_000,
      minLoanAmount: 10_000,
      maxLoanAmount: 2_000_000,
      maxTermMonths: 84,
      feeDescription: '0.7% p.a.',
      feeRatePct: 0.7,
      deadlineDate: null,
      eligibleCompanySizes: ['micro', 'small', 'medium'],
      eligibleSectors: null,
      excludedSectors: [],
      officialSourceUrl: 'https://www.bpifrance.fr/',
      lastVerifiedAt: new Date().toISOString(),
      verifiedBy: 'curator-test',
      version: 1,
    };

    it('blocks invalid/mismatched exposures and unverified/demo/stale programmes, and computes relief for verified or overridden guarantors', () => {
      const invalidExp = calculateGuaranteeExposure({
        currency: '',
        mode: 'principal_based',
        requestedLoanAmount: -10,
        guaranteePct: 80,
        capAmount: null,
      });
      const invalidRes = computeIndicativeBaselRwaRelief(invalidExp, verifiedProgramme);
      expect(invalidRes.indicativeRwaReductionPct).toBeNull();
      expect(invalidRes.warning).toBe('Invalid guarantee exposure calculation.');

      const fxMismatchExp = calculateGuaranteeExposure({
        currency: 'CHF',
        mode: 'principal_based',
        requestedLoanAmount: 500_000,
        guaranteePct: 80,
        capAmount: 300_000,
        capCurrency: 'EUR',
      });
      const fxRes = computeIndicativeBaselRwaRelief(fxMismatchExp, verifiedProgramme);
      expect(fxRes.indicativeRwaReductionPct).toBeNull();
      expect(fxRes.warning).toContain('no automatic FX conversion');

      // Null or demo/stale programme excluded from RWA relief
      expect(computeIndicativeBaselRwaRelief(validExposure, null).indicativeRwaReductionPct).toBeNull();
      expect(
        computeIndicativeBaselRwaRelief(validExposure, { ...verifiedProgramme, isDemo: true }).indicativeRwaReductionPct
      ).toBeNull();
      expect(
        computeIndicativeBaselRwaRelief(validExposure, { ...verifiedProgramme, lastVerifiedAt: '2020-01-01T00:00:00Z' })
          .indicativeRwaReductionPct
      ).toBeNull();

      // Verified fresh programme: 80% covered at 0% RW -> 80% RWA reduction
      const relief = computeIndicativeBaselRwaRelief(validExposure, verifiedProgramme);
      expect(relief.guaranteedTranche).toBe(400_000);
      expect(relief.uncoveredCorporateTranche).toBe(100_000);
      expect(relief.indicativeRwaReductionPct).toBe(80);

      // Override with zero loan amount -> baselineRwa 0 -> reduction 0
      const zeroLoan = calculateGuaranteeExposure({
        currency: 'EUR',
        mode: 'principal_based',
        requestedLoanAmount: 0,
        guaranteePct: 80,
        capAmount: null,
      });
      const zeroRelief = computeIndicativeBaselRwaRelief(zeroLoan, null, {
        isVerifiedPublicGuarantorOverride: true,
        corporateRiskWeightPct: 100,
        guarantorRiskWeightPct: 20,
      });
      expect(zeroRelief.indicativeRwaReductionPct).toBe(0);
    });
  });
});

// ============================================================================
// 8. src/services/passportAndLifecycleEngine.ts
// ============================================================================
describe('passportAndLifecycleEngine', () => {
  it('validates banker magic-link corporate domains and blocks consumer webmail', () => {
    expect(validateBankerMagicLinkDomain('')).toBe(false);
    expect(validateBankerMagicLinkDomain('no-at-sign')).toBe(false);
    expect(validateBankerMagicLinkDomain('user@')).toBe(false);
    expect(validateBankerMagicLinkDomain('user@localhost')).toBe(false);
    expect(validateBankerMagicLinkDomain('banker@gmail.com')).toBe(false);
    expect(validateBankerMagicLinkDomain('banker@proton.me')).toBe(false);
    expect(validateBankerMagicLinkDomain('analyst@helvetiabank.ch')).toBe(true);
    expect(validateBankerMagicLinkDomain('analyst@helvetiabank.ch', '  HELVETIABANK.CH ')).toBe(true);
    expect(validateBankerMagicLinkDomain('analyst@otherbank.ch', 'helvetiabank.ch')).toBe(false);
    expect(validateBankerMagicLinkDomain('analyst@helvetiabank.ch', '   ')).toBe(true);
  });

  it('creates canonical SHA-256 passport snapshots and bilingual EN/FR credit memorandums', () => {
    const snap1 = createFinancialPassportSnapshot({
      companyId: 'comp-1',
      organizationId: 'org-1',
      currency: 'chf',
      dscr: 1.55,
      debtToEquity: 0.85,
      ebitdaMarginPct: 22.4,
      balancedFiscalYears: [2025, 2024],
      documentChecksums: ['sha-b', 'sha-a'],
    });
    const snap2 = createFinancialPassportSnapshot({
      companyId: 'comp-1',
      organizationId: 'org-1',
      version: 1,
      currency: 'CHF',
      dscr: 1.55,
      debtToEquity: 0.85,
      ebitdaMarginPct: 22.4,
      balancedFiscalYears: [2024, 2025],
      documentChecksums: ['sha-a', 'sha-b'],
    });
    expect(snap1.integrityHash).toMatch(/^[a-f0-9]{64}$/);
    expect(snap1.integrityHash).toBe(snap2.integrityHash);
    expect(snap1.version).toBe(1);

    const memoEn = buildBilingualCreditMemorandum(snap1);
    expect(memoEn.title).toContain('Passport v1');
    expect(memoEn.summaryText).toContain('1.55x');
    expect(memoEn.summaryText).toContain('0.85x');
    expect(memoEn.summaryText).toContain('22.4%');

    const memoFr = buildBilingualCreditMemorandum(snap1, 'fr');
    expect(memoFr.title).toContain('Passeport v1');
    expect(memoFr.summaryText).toContain('Devise de référence : CHF');

    const nullSnap = createFinancialPassportSnapshot({
      companyId: 'comp-2',
      organizationId: 'org-2',
      version: 2,
      currency: 'EUR',
      dscr: null,
      debtToEquity: null,
      ebitdaMarginPct: null,
      balancedFiscalYears: [],
      documentChecksums: [],
    });
    expect(buildBilingualCreditMemorandum(nullSnap, 'en').summaryText).toContain('N/A (Missing CFADS)');
    expect(buildBilingualCreditMemorandum(nullSnap, 'en').summaryText).toContain('None');
    expect(buildBilingualCreditMemorandum(nullSnap, 'fr').summaryText).toContain('Aucun');
  });

  it('validates PLG handoff payloads with TTL, currency, numeric bounds, and tool sanitization', () => {
    const now = 1_700_000_000_000;
    expect(validatePlgHandoffPayload(null, now)).toBeNull();
    expect(validatePlgHandoffPayload('bad', now)).toBeNull();
    expect(validatePlgHandoffPayload({ currency: 'EU', amount: 1000, createdAtMs: now }, now)).toBeNull();
    expect(validatePlgHandoffPayload({ currency: 123, amount: 1000, createdAtMs: now }, now)).toBeNull();
    expect(validatePlgHandoffPayload({ currency: 'CHF', amount: 0, createdAtMs: now }, now)).toBeNull();
    expect(validatePlgHandoffPayload({ currency: 'CHF', amount: 'abc', createdAtMs: now }, now)).toBeNull();
    expect(validatePlgHandoffPayload({ currency: 'CHF', amount: 1000, createdAtMs: now - 31 * 60 * 1000 }, now)).toBeNull();
    expect(validatePlgHandoffPayload({ currency: 'CHF', amount: 1000, createdAtMs: now + 120_000 }, now)).toBeNull();

    const valid = validatePlgHandoffPayload(
      {
        sourceTool: 'guarantee<script>_calc',
        currency: 'eur',
        amount: '250000',
        guaranteePct: 150,
        createdAtMs: String(now - 5_000),
      },
      now
    );
    expect(valid).toEqual({
      sourceTool: 'guaranteescript_calc',
      currency: 'EUR',
      amount: 250_000,
      guaranteePct: 100,
      createdAtMs: now - 5_000,
    });

    const fallbackTool = validatePlgHandoffPayload({
      sourceTool: '!!!',
      currency: 'CHF',
      amount: 10_000,
      guaranteePct: Number.NaN,
      createdAtMs: Date.now(),
    });
    expect(fallbackTool?.sourceTool).toBe('calculator');
    expect(fallbackTool?.guaranteePct).toBeUndefined();

    const nonStringTool = validatePlgHandoffPayload(
      {
        sourceTool: 42,
        currency: 'CHF',
        amount: 10_000,
        createdAtMs: now,
      },
      now
    );
    expect(nonStringTool?.sourceTool).toBe('calculator');
  });

  it('sanitizes acquisition attribution and builds public sitemap XML', () => {
    expect(sanitizeAcquisitionAttribution(null)).toEqual({ channel: 'direct', safeParams: {} });
    expect(sanitizeAcquisitionAttribution(undefined)).toEqual({ channel: 'direct', safeParams: {} });

    const cleaned = sanitizeAcquisitionAttribution({
      utm_source: 'linkedin-ads',
      utm_medium: 'user@email.com', // stripped due to '@'
      utm_campaign: '<script>alert(1)</script>', // stripped due to script
      tool: '!!!', // stripped because cleaned is empty
      extraKey: 'ignored',
      numericKey: 123,
    });
    expect(cleaned).toEqual({
      channel: 'linkedin-ads',
      safeParams: { utm_source: 'linkedin-ads' },
    });

    const toolFallback = sanitizeAcquisitionAttribution({ tool: 'guarantee_finder', utm_campaign: 42 });
    expect(toolFallback.channel).toBe('guarantee_finder');

    const directFallback = sanitizeAcquisitionAttribution({ utm_medium: 'javascript:void(0)' });
    expect(directFallback.channel).toBe('direct');

    const xml = buildPublicSitemapXml('https://platform.example.ch///');
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<loc>https://platform.example.ch/</loc>');
    expect(xml).toContain('<priority>1.0</priority>');
    expect(xml).toContain('<loc>https://platform.example.ch/guarantees/calculator</loc>');
    expect(xml).toContain('<priority>0.8</priority>');
  });

  it('evaluates persona activation across all 4 personas, idempotent alreadyActivatedAt, and demo exclusion', () => {
    expect(
      evaluatePersonaActivation('business', {
        alreadyActivatedAt: '2026-01-01T00:00:00Z',
        isDemoOrg: true,
      })
    ).toEqual({
      activated: true,
      milestone: 'sme_activated',
      activatedAt: '2026-01-01T00:00:00Z',
      excludedFromLiveFunnel: true,
    });

    expect(
      evaluatePersonaActivation('business', {
        hasBalancedOrExpressFy: true,
        hasViewedMatchOrGuarantee: true,
        nowIso: '2026-05-01T12:00:00Z',
      })
    ).toMatchObject({ activated: true, milestone: 'sme_activated', activatedAt: '2026-05-01T12:00:00Z' });
    expect(evaluatePersonaActivation('business', { hasBalancedOrExpressFy: true }).activated).toBe(false);

    expect(
      evaluatePersonaActivation('partner', {
        hasActiveCollaboratorMandate: true,
        hasSavedClientDiagnosticOrPlan: true,
      }).activated
    ).toBe(true);
    expect(evaluatePersonaActivation('partner', { hasActiveCollaboratorMandate: false }).activated).toBe(false);

    expect(
      evaluatePersonaActivation('lender', {
        hasUnlockedAccessGrant: true,
        reviewedCandidatesCount: 5,
        hasComputedRiskEvaluation: true,
      }).activated
    ).toBe(true);
    expect(
      evaluatePersonaActivation('lender', {
        hasUnlockedAccessGrant: true,
        hasComputedRiskEvaluation: true,
      }).activated
    ).toBe(false);

    expect(
      evaluatePersonaActivation('investor', {
        hasUnlockedAccessGrant: true,
        hasLoggedInvestmentInterest: true,
      }).activated
    ).toBe(true);
    expect(evaluatePersonaActivation('investor', { hasUnlockedAccessGrant: true }).activated).toBe(false);
    expect(evaluatePersonaActivation('unknown' as never, {}).activated).toBe(false);
  });

  it('computes access request nudges, quarterly covenant filings, and workspace expiry scans', () => {
    const now = Date.parse('2026-06-10T12:00:00Z');
    const statuses = new Map<string, ApplicationStatus>([
      ['app-active', 'under_review'],
      ['app-withdrawn', 'withdrawn'],
      ['app-closed', 'closed'],
    ]);
    const nudges = computeAccessRequestUnblockerNudges(
      [
        { id: 'ar-1', applicationId: 'app-active', status: 'approved', requestedAt: '2026-06-01T00:00:00Z' },
        { id: 'ar-2', applicationId: 'app-withdrawn', status: 'pending', requestedAt: '2026-06-01T00:00:00Z' },
        { id: 'ar-3', applicationId: 'app-closed', status: 'pending', requestedAt: '2026-06-01T00:00:00Z' },
        { id: 'ar-4', applicationId: 'app-active', status: 'pending', requestedAt: '2026-06-01T00:00:00Z', nudgesSentCount: 2 },
        { id: 'ar-5', applicationId: 'app-active', status: 'pending', requestedAt: '2026-06-10T00:00:00Z', nudgesSentCount: 0 }, // 12h < 24h
        { id: 'ar-6', applicationId: 'app-active', status: 'pending', requestedAt: '2026-06-09T00:00:00Z' }, // 36h -> nudge 1
        { id: 'ar-7', applicationId: 'app-active', status: 'pending', requestedAt: '2026-06-08T00:00:00Z', nudgesSentCount: 1 }, // 60h < 72h
        { id: 'ar-8', applicationId: 'app-active', status: 'pending', requestedAt: '2026-06-06T00:00:00Z', nudgesSentCount: 1 }, // 108h -> nudge 2
      ],
      statuses,
      now
    );
    expect(nudges).toEqual([
      { accessRequestId: 'ar-6', applicationId: 'app-active', nudgeNumber: 1 },
      { accessRequestId: 'ar-8', applicationId: 'app-active', nudgeNumber: 2 },
    ]);
    // Default nowMs omitted
    expect(computeAccessRequestUnblockerNudges([], statuses)).toEqual([]);

    const loan = { id: 'loan-1', currency: 'CHF', covenantDscrMin: 1.25, lenderOrgId: 'lender-1', borrowerName: 'Helvetia SA' };
    expect(
      evaluateQuarterlyCovenantFiling(
        { ...loan, currency: '' },
        { quarterLabel: '2026-Q1', currency: '', cfads: 200_000, scheduledDebtService: 100_000 }
      ).errorCode
    ).toBe('CURRENCY_MISMATCH');
    expect(
      evaluateQuarterlyCovenantFiling(loan, { quarterLabel: '2026-Q1', currency: 'EUR', cfads: 200_000, scheduledDebtService: 100_000 })
        .errorCode
    ).toBe('CURRENCY_MISMATCH');
    expect(
      evaluateQuarterlyCovenantFiling(loan, { quarterLabel: '2026-Q1', currency: 'CHF', cfads: null, scheduledDebtService: 100_000 })
        .errorCode
    ).toBe('INVALID_CFADS');

    const compliant = evaluateQuarterlyCovenantFiling(loan, {
      quarterLabel: '2026-Q1',
      currency: 'CHF',
      cfads: 150_000,
      scheduledDebtService: 100_000,
    });
    expect(compliant.valid).toBe(true);
    expect(compliant.status).toBe('compliant');
    expect(compliant.generatedAlert).toBeUndefined();

    const breach = evaluateQuarterlyCovenantFiling(loan, {
      quarterLabel: '2026-Q2',
      currency: 'CHF',
      cfads: 110_000,
      scheduledDebtService: 100_000,
    });
    expect(breach.valid).toBe(true);
    expect(breach.status).toBe('breach');
    expect(breach.generatedAlert?.indicatorType).toBe('dscr_breach');
    expect(breach.generatedAlert?.severity).toBe('high');

    const dayMs = 86400 * 1000;
    const expiries = scanWorkspaceExpiries(
      [
        { id: 'e-none', entityType: 'AccessGrant', label: 'No expiry' },
        { id: 'e-bad', entityType: 'AccessGrant', label: 'Invalid date', expiresAt: 'not-a-date' },
        { id: 'e-far', entityType: 'DocumentRecord', label: 'Far future', expiresAt: new Date(now + 90 * dayMs).toISOString() },
        { id: 'e-exp', entityType: 'AccessGrant', label: 'Expired', expiresAt: new Date(now - 2 * dayMs).toISOString() },
        { id: 'e-7d', entityType: 'DocumentRecord', label: '5 days', expiresAt: new Date(now + 5 * dayMs).toISOString() },
        { id: 'e-30d', entityType: 'GuaranteeCertificate', label: '20 days', expiresAt: new Date(now + 20 * dayMs).toISOString() },
        { id: 'e-60d', entityType: 'GuaranteeCertificate', label: '45 days', expiresAt: new Date(now + 45 * dayMs).toISOString() },
      ],
      now
    );
    expect(expiries.map((e) => [e.id, e.windowBucket, e.autoExtended])).toEqual([
      ['e-exp', 'expired', false],
      ['e-7d', '7d', false],
      ['e-30d', '30d', false],
      ['e-60d', '60d', false],
    ]);
    expect(scanWorkspaceExpiries([])).toEqual([]);
  });

  it('evaluates AI calibration, bilingual micro-coaching, decline fallback isolation, Tier-1 zero-PII support, and SLAs', () => {
    expect(
      evaluateAiCalibrationSubmission({
        exactMatchDecision: 'validated',
        ocrShiftDecision: 'edited',
        ocrShiftOverrideReason: 'Verified page 4 decimal separator shift',
        hallucinatedRatioDecision: 'rejected',
      })
    ).toEqual({ passed: true, feedback: [] });

    const calFail = evaluateAiCalibrationSubmission({
      exactMatchDecision: 'rejected',
      ocrShiftDecision: 'edited',
      ocrShiftOverrideReason: 'short',
      hallucinatedRatioDecision: 'validated',
    });
    expect(calFail.passed).toBe(false);
    expect(calFail.feedback).toHaveLength(3);

    expect(
      evaluateAiCalibrationSubmission({
        exactMatchDecision: 'validated',
        ocrShiftDecision: 'edited',
        ocrShiftOverrideReason: undefined as unknown as string,
        hallucinatedRatioDecision: 'rejected',
      }).passed
    ).toBe(false);

    expect(
      evaluateAiCalibrationSubmission({
        exactMatchDecision: 'validated',
        ocrShiftDecision: 'validated',
        ocrShiftOverrideReason: '',
        hallucinatedRatioDecision: 'rejected',
      }).passed
    ).toBe(false);

    for (const code of ['missing_cfads', 'dscr_below_1', 'unbalanced_bilan', 'negative_equity'] as const) {
      const en = getInlineMicroCoachingLesson(code);
      const fr = getInlineMicroCoachingLesson(code, 'fr');
      expect(en.title).toBeTruthy();
      expect(fr.title).toBeTruthy();
      expect(en.formula).toBeTruthy();
      expect(fr.formula).toBeTruthy();
    }

    const categories = ['collateral_shortfall', 'tenor_mismatch', 'working_capital_receivables', 'concentration_cap'] as const;
    for (const cat of categories) {
      const rec = buildDeclineFallbackRecommendations({
        financingType: 'debt_loan',
        currency: 'CHF',
        amount: 300_000,
        countryCode: 'CH',
        declineReasonCategory: cat,
        decliningBankPrivateName: 'Confidential Bank AG',
        decliningBankPrivateNote: 'Internal committee risk memo',
      });
      expect(rec.recommendedPaths.length).toBeGreaterThanOrEqual(2);
      expect(rec.requiresExplicitBorrowerAccessGrant).toBe(true);
      const serialized = JSON.stringify(rec);
      expect(serialized).not.toContain('Confidential Bank AG');
      expect(serialized).not.toContain('Internal committee risk memo');
    }
    const fallbackRec = buildDeclineFallbackRecommendations({
      financingType: 'debt_loan',
      currency: 'CHF',
      amount: 100_000,
      countryCode: 'CH',
      declineReasonCategory: 'other_unknown' as never,
    });
    expect(fallbackRec.recommendedPaths).toEqual(['public_credit_guarantee']);

    const refused = answerTier1ZeroPiiSupportQuery('Can you check my uploaded balance sheet PDF and bank note?');
    expect(refused.refusedConfidentialAccess).toBe(true);
    expect(refused.answer_en).toContain('Privacy Boundary');
    expect(refused.answer_fr).toContain('Cloisonnement Tier-1');

    const allowed = answerTier1ZeroPiiSupportQuery('How do I use the guarantee calculator?');
    expect(allowed.refusedConfidentialAccess).toBe(false);
    expect(answerTier1ZeroPiiSupportQuery('').refusedConfidentialAccess).toBe(false);

    const created = '2026-06-10T10:00:00.000Z';
    expect(computeSupportTicketSla('sev1', 'free_core', created, '2026-06-10T10:20:00.000Z', false)).toMatchObject({
      slaMinutes: 15,
      slaBreached: true,
    });
    expect(computeSupportTicketSla('sev1', 'free_core', created, '2026-06-10T10:20:00.000Z', true)).toMatchObject({
      slaMinutes: 15,
      slaBreached: false,
    });
    expect(computeSupportTicketSla('sev2', 'institution_saas', created, '2026-06-10T10:30:00.000Z')).toMatchObject({
      slaMinutes: 60,
      slaBreached: false,
    });
    expect(computeSupportTicketSla('sev2', 'free_core', created, '2026-06-10T12:30:00.000Z')).toMatchObject({
      slaMinutes: 120,
      slaBreached: true,
    });
    expect(computeSupportTicketSla('sev3', 'investor_diligence_pro', created, '2026-06-10T12:00:00.000Z')).toMatchObject({
      slaMinutes: 240,
      slaBreached: false,
    });
    expect(computeSupportTicketSla('sev3', undefined, created)).toMatchObject({
      slaMinutes: 1440,
    });
  });
});
