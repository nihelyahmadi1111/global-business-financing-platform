import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ALL_PLATFORM_CURRENCIES,
  SELECTABLE_CURRENCIES,
  findCurrencyOption,
  formatIntlCurrency,
  isValidCurrencyCode,
} from '../../src/utils/currencies.ts';
import {
  buildDemoMetricSeries,
  calculateFinancialRatios,
  computeDemoRiskHeuristic,
  reconcileSourcesUses,
  simulateRepaymentSchedule,
  type RatioInputs,
  type RepaymentSimulationParams,
  type RiskHeuristicInputs,
} from '../../src/utils/financialCalculations.ts';
import {
  FINANCING_TYPE_LABELS,
  FINANCING_TYPE_LABELS_FR,
  STATUS_LABELS,
  STATUS_LABELS_FR,
  convertCurrencyIllustrative,
  formatCompactMoney,
  formatLocalizedDate,
  formatLocalizedDateTime,
  formatMoney,
  getFinancingTypeLabel,
  getStatusLabel,
  validateIdentifierDemo,
} from '../../src/utils/localization.ts';
import {
  buildAmortizationSchedule,
  computeCurrentRatio,
  computeDebtToEquity,
  computeDscr,
  computeEbitdaMarginPct,
  computeEquityToAssetsPct,
  computeIrrPct,
  computeNpv,
  computePaybackYears,
  computePeriodicAnnuityPayment,
  computeSafeRatio,
  computeWorkingCapitalRequirement,
  projectFiveYearForecast,
} from '../../src/services/financialMath.ts';
import {
  COMPANY_SIZE_LABELS,
  DEFAULT_CLASSIFICATION_RULE,
  classifyCompanySize,
  simulateCompanyRegistryCheck,
} from '../../src/services/companyClassification.ts';
import {
  INSTITUTION_TYPE_LABELS,
  createDefaultRiskProfiles,
  evaluateInstitutionSpecificRisk,
} from '../../src/services/riskEngine.ts';
import {
  GUARANTEE_DISCLAIMER_TEXT,
  calculateGuaranteeExposure,
  deriveCompanySizeFromAnswers,
  evaluateProgrammeEligibility,
  formatGuaranteeDisclaimer,
  isProgrammeStale,
  isProgrammeVerified,
  isUnavailableStatus,
  matchTradeProtectionProducts,
  parseProgrammeImportBatch,
  runGuidedEligibilityAssessment,
} from '../../src/services/guaranteeEngine.ts';
import type {
  ClassificationThresholdRule,
  Company,
  CreditBureauReportRecord,
  CurrencyMetadata,
  FinancialMetric,
  FinancingApplication,
  JurisdictionConfig,
  RiskMethodologyProfile,
} from '../../src/types/domain.ts';
import type { FinancialYearComputedSummary } from '../../src/services/diagnosticEngine.ts';
import type {
  GuaranteeConfig,
  GuaranteeCountry,
  GuaranteeInstitution,
  GuaranteeProgramme,
  GuidedCheckAnswers,
  InsuranceProduct,
  InsuranceProvider,
  ProgrammeRule,
} from '../../src/types/guarantees.ts';

afterEach(() => {
  vi.restoreAllMocks();
});

// ============================================================================
// 1. src/utils/currencies.ts
// ============================================================================
describe('src/utils/currencies.ts', () => {
  it('exposes selectable and full platform currency catalogs without duplicates', () => {
    expect(SELECTABLE_CURRENCIES.length).toBeGreaterThanOrEqual(10);
    expect(ALL_PLATFORM_CURRENCIES.length).toBe(SELECTABLE_CURRENCIES.length + 2);
    expect(ALL_PLATFORM_CURRENCIES.map((c) => c.code)).toEqual(
      expect.arrayContaining(['CHF', 'EUR', 'USD', 'TND', 'GBP', 'SGD', 'AUD'])
    );
  });

  it('finds currency options across default and custom catalogs with case/whitespace tolerance', () => {
    expect(findCurrencyOption(null)).toBeUndefined();
    expect(findCurrencyOption(undefined)).toBeUndefined();
    expect(findCurrencyOption('')).toBeUndefined();
    expect(findCurrencyOption('  chf ')).toEqual({ code: 'CHF', name: 'Swiss Franc', defaultDecimals: 2 });
    expect(findCurrencyOption('sgd')).toEqual({ code: 'SGD', name: 'Singapore Dollar', defaultDecimals: 2 });
    expect(findCurrencyOption('SGD', SELECTABLE_CURRENCIES)).toBeUndefined();
    expect(findCurrencyOption('EUR', SELECTABLE_CURRENCIES)?.name).toBe('Euro');
    expect(findCurrencyOption('ZZZ')).toBeUndefined();
  });

  it('validates strict 3-letter ISO 4217 currency codes', () => {
    expect(isValidCurrencyCode('EUR')).toBe(true);
    expect(isValidCurrencyCode(' chf ')).toBe(true);
    expect(isValidCurrencyCode(null)).toBe(false);
    expect(isValidCurrencyCode(undefined)).toBe(false);
    expect(isValidCurrencyCode('')).toBe(false);
    expect(isValidCurrencyCode('EU')).toBe(false);
    expect(isValidCurrencyCode('EURO')).toBe(false);
    expect(isValidCurrencyCode('12A')).toBe(false);
    expect(isValidCurrencyCode(123 as unknown as string)).toBe(false);
  });

  it('formats currency via Intl.NumberFormat and never falls back to a default currency when empty/invalid', () => {
    expect(formatIntlCurrency(1000, null)).toBe('—');
    expect(formatIntlCurrency(1000, undefined)).toBe('—');
    expect(formatIntlCurrency(1000, '')).toBe('—');
    expect(formatIntlCurrency(1000, 'BAD1')).toBe('—');

    expect(formatIntlCurrency(null, 'EUR')).toBe('EUR —');
    expect(formatIntlCurrency(undefined, 'CHF')).toBe('CHF —');
    expect(formatIntlCurrency(Number.NaN, 'USD')).toBe('USD —');
    expect(formatIntlCurrency(Number.POSITIVE_INFINITY, 'USD')).toBe('USD —');
    expect(formatIntlCurrency(Number.NEGATIVE_INFINITY, 'USD')).toBe('USD —');

    const formattedDefault = formatIntlCurrency(12500, ' eur ');
    expect(formattedDefault).toContain('EUR');
    expect(formattedDefault).toContain('12,500');

    const formattedDecimals = formatIntlCurrency(1250.5, 'CHF', 2, 'en-US');
    expect(formattedDecimals).toContain('CHF');
    expect(formattedDecimals).toContain('1,250.50');
  });

  it('falls back gracefully to toLocaleString if Intl.NumberFormat throws', () => {
    const RealNumberFormat = Intl.NumberFormat;
    const spy = vi.spyOn(Intl, 'NumberFormat').mockImplementationOnce(function () {
      throw new RangeError('Simulated currency formatting failure');
    } as unknown as typeof RealNumberFormat);

    const out = formatIntlCurrency(2500.5, 'TND', 2, 'en-US');
    expect(spy).toHaveBeenCalledTimes(1);
    expect(out).toBe('TND 2,500.50');
  });
});

// ============================================================================
// 2. src/utils/localization.ts
// ============================================================================
describe('src/utils/localization.ts', () => {
  const sampleCurrencies: CurrencyMetadata[] = [
    {
      code: 'EUR',
      name: 'Euro',
      symbol: '€',
      decimals: 2,
      illustrativeUsdRate: 1.08,
      rateSourceLabel: 'ECB Reference Demo',
      rateTimestamp: '2026-11-10',
    },
    {
      code: 'CHF',
      name: 'Swiss Franc',
      symbol: 'CHF',
      decimals: 2,
      illustrativeUsdRate: 1.12,
      rateSourceLabel: 'SNB Reference Demo',
      rateTimestamp: '2026-11-10',
    },
  ];

  const sampleJurisdiction: JurisdictionConfig = {
    code: 'CH',
    countryName: 'Switzerland',
    region: 'DACH',
    defaultCurrency: 'CHF',
    registrationIdLabel: 'UID',
    registrationIdPatternHint: 'CHE-000.000.000',
    taxIdLabel: 'VAT',
    taxIdPatternHint: 'CHE-000.000.000 MWST',
    regulatoryContextSummary: 'FINMA / Swiss FADP',
    consentNoticeTemplate: 'Consent required',
    requiredBaselineDocuments: ['Balance Sheet'],
    dataResidencyNote: 'CH',
  };

  it('formats standard and compact money safely with ISO 4217 guards and catch fallback', () => {
    expect(formatMoney(5000, '')).toBe('—');
    expect(formatMoney(5000, 'BAD')).toContain('BAD');
    expect(formatMoney(5000, 'BAD1')).toBe('—');
    expect(formatMoney(1234.56, 'EUR', 'en-US', 2)).toContain('1,234.56');
    expect(formatMoney(5000, 'USD')).toContain('5,000');

    expect(formatCompactMoney(1_500_000, null)).toBe('—');
    expect(formatCompactMoney(1_500_000, 'XX')).toBe('—');
    expect(formatCompactMoney(null, 'EUR')).toBe('EUR —');
    expect(formatCompactMoney(undefined, 'EUR')).toBe('EUR —');
    expect(formatCompactMoney(Number.NaN, 'EUR')).toBe('EUR —');

    const compact = formatCompactMoney(1_500_000, ' eur ', 'en-US');
    expect(compact).toContain('EUR');
    expect(compact).toMatch(/1\.5M/);

    const compactDefaultLocale = formatCompactMoney(250_000, 'CHF');
    expect(compactDefaultLocale).toContain('CHF');

    // Trigger catch block in formatCompactMoney
    const RealNumberFormat = Intl.NumberFormat;
    vi.spyOn(Intl, 'NumberFormat').mockImplementationOnce(function () {
      throw new RangeError('Simulated compact currency error');
    } as unknown as typeof RealNumberFormat);
    const fallbackCompact = formatCompactMoney(2_400_000, 'TND', 'en-US');
    expect(fallbackCompact).toBe('TND 2.4M');
  });

  it('formats localized dates and datetimes across formats, timezones, invalid dates, and missing parts', () => {
    expect(formatLocalizedDate(undefined)).toBe('—');
    expect(formatLocalizedDate('')).toBe('—');
    expect(formatLocalizedDate('not-a-date')).toBe('not-a-date');

    const iso = '2026-11-16T23:30:00.000Z';
    expect(formatLocalizedDate(iso)).toBe('2026-11-16');
    expect(formatLocalizedDate(iso, 'DD/MM/YYYY', 'UTC')).toBe('16/11/2026');
    expect(formatLocalizedDate(iso, 'MM/DD/YYYY', 'UTC')).toBe('11/16/2026');
    // Europe/Zurich is UTC+1 in November -> rolls over to 17th
    expect(formatLocalizedDate(iso, 'YYYY-MM-DD', 'Europe/Zurich')).toBe('2026-11-17');

    // Defensive nullish fallback branches when formatToParts omits year/month/day
    vi.spyOn(Intl.DateTimeFormat.prototype, 'formatToParts').mockReturnValueOnce([]);
    expect(formatLocalizedDate(iso, 'YYYY-MM-DD', 'UTC')).toBe('2026-01-01');

    expect(formatLocalizedDateTime(undefined)).toBe('—');
    expect(formatLocalizedDateTime('')).toBe('—');
    expect(formatLocalizedDateTime('bad-timestamp')).toBe('bad-timestamp');
    expect(formatLocalizedDateTime('2026-06-15T14:05:00.000Z')).toBe('2026-06-15 14:05 (UTC)');
    expect(formatLocalizedDateTime('2026-06-15T14:05:00.000Z', 'DD/MM/YYYY', 'Europe/Zurich')).toBe(
      '15/06/2026 16:05 (Europe/Zurich)'
    );
  });

  it('converts currencies illustratively with native bypass, catalog lookup, and missing-metadata fallback', () => {
    const same = convertCurrencyIllustrative(1000, 'EUR', 'EUR', sampleCurrencies);
    expect(same).toEqual({
      convertedAmount: 1000,
      rate: 1,
      disclaimer: 'Native currency (no conversion applied).',
    });

    const converted = convertCurrencyIllustrative(1000, 'EUR', 'CHF', sampleCurrencies);
    expect(converted.rate).toBeCloseTo(1.08 / 1.12, 4);
    expect(converted.convertedAmount).toBe(Math.round(1000 * (1.08 / 1.12)));
    expect(converted.disclaimer).toContain('ECB Reference Demo');
    expect(converted.disclaimer).toContain('2026-11-10');

    const fallback = convertCurrencyIllustrative(500, 'XXX', 'YYY', []);
    expect(fallback.rate).toBe(1);
    expect(fallback.convertedAmount).toBe(500);
    expect(fallback.disclaimer).toContain('Static demo table');
    expect(fallback.disclaimer).toContain('2026-11-16');
  });

  it('validates registration identifiers in demo mode with and without jurisdiction metadata', () => {
    expect(validateIdentifierDemo('   ')).toEqual({
      valid: false,
      note: 'Identifier is required.',
    });

    const shortNoJur = validateIdentifierDemo('AB');
    expect(shortNoJur.valid).toBe(false);
    expect(shortNoJur.note).toContain('Configurable');
    expect(shortNoJur.note).toContain('alphanumeric');

    const shortWithJur = validateIdentifierDemo('AB', sampleJurisdiction);
    expect(shortWithJur.valid).toBe(false);
    expect(shortWithJur.note).toContain('Switzerland');
    expect(shortWithJur.note).toContain('CHE-000.000.000');

    const validNoJur = validateIdentifierDemo('REG-9988');
    expect(validNoJur.valid).toBe(true);
    expect(validNoJur.note).toContain('selected jurisdiction');

    const validWithJur = validateIdentifierDemo('CHE-123.456.789', sampleJurisdiction);
    expect(validWithJur.valid).toBe(true);
    expect(validWithJur.note).toContain('Switzerland');
  });

  it('resolves EN/FR financing type and status labels with graceful fallbacks', () => {
    expect(Object.keys(FINANCING_TYPE_LABELS)).toEqual(Object.keys(FINANCING_TYPE_LABELS_FR));
    expect(Object.keys(STATUS_LABELS)).toEqual(Object.keys(STATUS_LABELS_FR));

    expect(getFinancingTypeLabel('debt_loan')).toBe('Term Loan (Debt)');
    expect(getFinancingTypeLabel('debt_loan', 'en')).toBe('Term Loan (Debt)');
    expect(getFinancingTypeLabel('debt_loan', 'fr')).toBe('Prêt à terme (dette)');
    expect(getFinancingTypeLabel('unmapped_instrument', 'en')).toBe('unmapped_instrument');
    expect(getFinancingTypeLabel('unmapped_instrument', 'fr')).toBe('unmapped_instrument');

    expect(getStatusLabel('under_review')).toBe('Under review');
    expect(getStatusLabel('under_review', 'en')).toBe('Under review');
    expect(getStatusLabel('under_review', 'fr')).toBe('En cours d’examen');
    expect(getStatusLabel('custom_pending_state', 'en')).toBe('custom pending state');
    expect(getStatusLabel('custom_pending_state', 'fr')).toBe('custom pending state');
  });
});

// ============================================================================
// 3. src/services/financialMath.ts
// ============================================================================
describe('src/services/financialMath.ts', () => {
  it('computes periodic annuity payments with guards and zero-rate handling', () => {
    expect(computePeriodicAnnuityPayment(0, 5, 12, 12)).toBe(0);
    expect(computePeriodicAnnuityPayment(-1000, 5, 12, 12)).toBe(0);
    expect(computePeriodicAnnuityPayment(Number.NaN, 5, 12, 12)).toBe(0);
    expect(computePeriodicAnnuityPayment(10000, 5, 0, 12)).toBe(0);
    expect(computePeriodicAnnuityPayment(10000, 5, 12, 0)).toBe(0);

    // 0% and negative rates clamp to 0 periodic rate
    expect(computePeriodicAnnuityPayment(12000, 0, 12, 12)).toBe(1000);
    expect(computePeriodicAnnuityPayment(12000, -3, 12, 12)).toBe(1000);

    // Standard 12% annual -> 1% monthly over 12 months
    const pmt = computePeriodicAnnuityPayment(10000, 12, 12, 12);
    expect(pmt).toBeCloseTo(888.4879, 3);
  });

  it('builds annuity and straight-line amortization schedules with grace periods and edge guards', () => {
    expect(
      buildAmortizationSchedule({ principal: 0, annualRatePct: 5, totalPeriods: 12, periodsPerYear: 12 })
    ).toEqual({ rows: [], firstRegularPayment: 0, totalInterest: 0, totalPayment: 0 });
    expect(
      buildAmortizationSchedule({ principal: Number.POSITIVE_INFINITY, annualRatePct: 5, totalPeriods: 12, periodsPerYear: 12 })
    ).toEqual({ rows: [], firstRegularPayment: 0, totalInterest: 0, totalPayment: 0 });
    expect(
      buildAmortizationSchedule({ principal: 1000, annualRatePct: 5, totalPeriods: 0, periodsPerYear: 12 })
    ).toEqual({ rows: [], firstRegularPayment: 0, totalInterest: 0, totalPayment: 0 });
    expect(
      buildAmortizationSchedule({ principal: 1000, annualRatePct: 5, totalPeriods: 12, periodsPerYear: 0 })
    ).toEqual({ rows: [], firstRegularPayment: 0, totalInterest: 0, totalPayment: 0 });

    // Default annuity, no grace
    const annuity = buildAmortizationSchedule({
      principal: 12000,
      annualRatePct: 6,
      totalPeriods: 12,
      periodsPerYear: 12,
    });
    expect(annuity.rows).toHaveLength(12);
    expect(annuity.rows[0].beginningBalance).toBe(12000);
    expect(annuity.rows[11].remainingBalance).toBe(0);
    expect(annuity.totalInterest).toBeGreaterThan(0);
    expect(annuity.totalPayment).toBeCloseTo(12000 + annuity.totalInterest, 1);
    expect(annuity.firstRegularPayment).toBeCloseTo(1032.8, 1);

    // Annuity with grace periods clamped above totalPeriods - 1
    const annuityClampedGrace = buildAmortizationSchedule({
      principal: 10000,
      annualRatePct: 12,
      totalPeriods: 4,
      periodsPerYear: 4,
      amortizationType: 'annuity',
      gracePeriods: 10, // clamped to 3
    });
    expect(annuityClampedGrace.rows[0].principal).toBe(0);
    expect(annuityClampedGrace.rows[1].principal).toBe(0);
    expect(annuityClampedGrace.rows[2].principal).toBe(0);
    expect(annuityClampedGrace.rows[3].principal).toBe(10000);
    expect(annuityClampedGrace.rows[3].remainingBalance).toBe(0);

    // Straight-line with grace periods
    const straight = buildAmortizationSchedule({
      principal: 10000,
      annualRatePct: 8,
      totalPeriods: 5,
      periodsPerYear: 4,
      amortizationType: 'straight_line',
      gracePeriods: 1,
    });
    expect(straight.rows).toHaveLength(5);
    expect(straight.rows[0].principal).toBe(0);
    expect(straight.rows[0].interest).toBe(200);
    expect(straight.rows[1].principal).toBe(2500);
    expect(straight.rows[1].interest).toBe(200);
    expect(straight.firstRegularPayment).toBe(2700);
    expect(straight.rows[4].remainingBalance).toBe(0);

    // Negative grace periods clamp to 0
    const straightNoGrace = buildAmortizationSchedule({
      principal: 4000,
      annualRatePct: 0,
      totalPeriods: 2,
      periodsPerYear: 2,
      amortizationType: 'straight_line',
      gracePeriods: -2,
    });
    expect(straightNoGrace.firstRegularPayment).toBe(2000);
    expect(straightNoGrace.totalInterest).toBe(0);

    // Defensive boundary: NaN gracePeriods falls back to rows[0].payment; fractional totalPeriods < 1 yields 0
    const straightNanGrace = buildAmortizationSchedule({
      principal: 4000,
      annualRatePct: 6,
      totalPeriods: 2,
      periodsPerYear: 2,
      amortizationType: 'straight_line',
      gracePeriods: Number.NaN,
    });
    expect(straightNanGrace.rows).toHaveLength(2);
    expect(straightNanGrace.firstRegularPayment).toBe(straightNanGrace.rows[0].payment);

    const fractionalPeriods = buildAmortizationSchedule({
      principal: 4000,
      annualRatePct: 6,
      totalPeriods: 0.5,
      periodsPerYear: 12,
      amortizationType: 'straight_line',
    });
    expect(fractionalPeriods.rows).toEqual([]);
    expect(fractionalPeriods.firstRegularPayment).toBe(0);
  });

  it('computes working capital requirement with default args, full args, and NaN fallbacks', () => {
    expect(computeWorkingCapitalRequirement(100, 200, 120)).toBe(180);
    expect(computeWorkingCapitalRequirement(100, 200, 120, 30, 50)).toBe(160);
    expect(
      computeWorkingCapitalRequirement(Number.NaN, Number.NaN, Number.NaN, Number.NaN, Number.NaN)
    ).toBe(0);
  });

  it('computes safe ratios and specialized ratio wrappers with divide-by-zero & negative safeguards', () => {
    expect(computeSafeRatio(null, 10)).toBeNull();
    expect(computeSafeRatio(10, null)).toBeNull();
    expect(computeSafeRatio(Number.NaN, 10)).toBeNull();
    expect(computeSafeRatio(10, Number.POSITIVE_INFINITY)).toBeNull();
    expect(computeSafeRatio(10, 0)).toBeNull();
    expect(computeSafeRatio(10, -5)).toBeNull();
    expect(computeSafeRatio(10, 0, 2, { allowZeroOrNegativeDenominator: true })).toBeNull();
    expect(computeSafeRatio(10, -4, 2, { allowZeroOrNegativeDenominator: true })).toBe(-2.5);
    expect(computeSafeRatio(1, 3, 3, { multiplier: 100 })).toBe(33.333);

    expect(computeCurrentRatio(300, 150)).toBe(2);
    expect(computeCurrentRatio(300, 0)).toBeNull();

    expect(computeDebtToEquity(450, 300)).toBe(1.5);
    expect(computeDebtToEquity(450, -10)).toBeNull();

    expect(computeEquityToAssetsPct(350, 1000)).toBe(35);
    expect(computeEquityToAssetsPct(350, 0)).toBeNull();

    expect(computeEbitdaMarginPct(180, 1000)).toBe(18);
    expect(computeEbitdaMarginPct(180, -100)).toBeNull();

    expect(computeDscr(250, 200)).toBe(1.25);
    expect(computeDscr(250, 0)).toBeNull();
  });

  it('computes payback years, NPV, and IRR across valid, invalid, and boundary scenarios', () => {
    // Payback
    expect(computePaybackYears(0, [100])).toBeNull();
    expect(computePaybackYears(-50, [100])).toBeNull();
    expect(computePaybackYears(Number.NaN, [100])).toBeNull();
    expect(computePaybackYears(100, [0, -20, Number.NaN, 50, 100])).toBe(4.5);
    expect(computePaybackYears(500, [100, 100])).toBeNull();

    // NPV
    expect(computeNpv(Number.NaN, [100], 10)).toBeNull();
    expect(computeNpv(100, [100], Number.POSITIVE_INFINITY)).toBeNull();
    expect(computeNpv(100, [100], -99)).toBeNull();
    expect(computeNpv(100, [100], -100)).toBeNull();
    expect(computeNpv(1000, [600, 600], 10)).toBeCloseTo(41.32, 2);
    expect(computeNpv(100, [Number.NaN, 120], 0)).toBe(20);

    // IRR
    expect(computeIrrPct(0, [100])).toBeNull();
    expect(computeIrrPct(-100, [100])).toBeNull();
    expect(computeIrrPct(Number.NaN, [100])).toBeNull();
    expect(computeIrrPct(100, [])).toBeNull();
    expect(computeIrrPct(100, [0, -50, Number.NaN])).toBeNull();
    // Unbracketed too low (npvAt(-0.75) <= 0)
    expect(computeIrrPct(10000, [10])).toBeNull();
    // Unbracketed too high (npvAt(3.0) >= 0)
    expect(computeIrrPct(100, [1000, 1000])).toBeNull();
    // Valid IRR (~21.9%) with a NaN cash flow entry exercising fallback
    const irr = computeIrrPct(1000, [400, 400, 400, 400, Number.NaN]);
    expect(irr).toBeCloseTo(21.9, 1);
  });

  it('projects multi-year forecasts with profitable, loss-making, and zero-duration financing branches', () => {
    const standard = projectFiveYearForecast({
      baseRevenue: 1_000_000,
      annualRevenueGrowthPct: 10,
      operatingExpenseRatioPct: 80,
      plannedCapexTotal: 120_000,
      requestedFinancingAmount: 300_000,
      financingDurationYears: 3,
      assumedInterestRatePct: 5,
      taxRatePct: 20,
    });
    expect(standard).toHaveLength(5);
    expect(standard[0].revenue).toBe(1_100_000);
    expect(standard[0].ebitda).toBe(220_000);
    expect(standard[0].dscr).toBeGreaterThan(1.5);
    // After year 3, remainingPrincipal reaches 0
    expect(standard[3].debtService).toBe(100_000); // principalYr still constant, interest = 0

    // Loss-making (ebt <= 0 -> tax = 0) & zero financing duration (principalYr = 0, debtService = 0 -> dscr = null)
    const lossMaking = projectFiveYearForecast({
      baseRevenue: 100_000,
      annualRevenueGrowthPct: 0,
      operatingExpenseRatioPct: 95,
      plannedCapexTotal: 600_000, // depreciation 100k -> ebt negative
      requestedFinancingAmount: 0,
      financingDurationYears: 0,
      assumedInterestRatePct: 5,
      taxRatePct: 25,
      years: 2,
    });
    expect(lossMaking).toHaveLength(2);
    expect(lossMaking[0].ebitda).toBe(5000);
    expect(lossMaking[0].netIncome).toBe(-95_000);
    expect(lossMaking[0].cfads).toBe(5000);
    expect(lossMaking[0].debtService).toBe(0);
    expect(lossMaking[0].dscr).toBeNull();
  });
});

// ============================================================================
// 4. src/utils/financialCalculations.ts
// ============================================================================
describe('src/utils/financialCalculations.ts', () => {
  const healthyRatioInputs: RatioInputs = {
    revenue: 2_000_000,
    ebitda: 400_000,
    currentAssets: 600_000,
    currentLiabilities: 300_000,
    interestBearingDebt: 400_000,
    totalEquity: 800_000,
    cashFlowAvailableForDebtService: 300_000,
    scheduledPrincipalAndInterest: 200_000,
    operatingCashFlow: 320_000,
    currency: 'EUR',
    reportingPeriod: 'FY 2025',
  };

  it('calculates all 4 financial ratios cleanly and emits exact warnings on edge cases', () => {
    const healthy = calculateFinancialRatios(healthyRatioInputs);
    expect(healthy.map((r) => [r.key, r.value, r.formatted, r.warnings.length])).toEqual([
      ['currentRatio', 2, '2.00x', 0],
      ['debtToEquity', 0.5, '0.50x', 0],
      ['ebitdaMarginPct', 20, '20.0%', 0],
      ['dscr', 1.5, '1.50x', 0],
    ]);

    // Missing inputs
    const missing = calculateFinancialRatios({
      ...healthyRatioInputs,
      revenue: null,
      ebitda: null,
      currentAssets: null,
      currentLiabilities: null,
      interestBearingDebt: null,
      totalEquity: null,
      cashFlowAvailableForDebtService: null,
      scheduledPrincipalAndInterest: null,
    });
    for (const r of missing) {
      expect(r.value).toBeNull();
      expect(r.formatted).toBe('N/A');
      expect(r.warnings.length).toBe(1);
    }

    // Zero denominators & negative equity
    const zeroDenom = calculateFinancialRatios({
      ...healthyRatioInputs,
      currentLiabilities: 0,
      totalEquity: 0,
      revenue: 0,
      scheduledPrincipalAndInterest: 0,
    });
    expect(zeroDenom.find((r) => r.key === 'currentRatio')?.warnings[0]).toContain('greater than zero');
    expect(zeroDenom.find((r) => r.key === 'debtToEquity')?.warnings[0]).toContain('divide-by-zero');
    expect(zeroDenom.find((r) => r.key === 'ebitdaMarginPct')?.warnings[0]).toContain('positive');
    expect(zeroDenom.find((r) => r.key === 'dscr')?.warnings[0]).toContain('positive');

    // Negative equity + DSCR below 1.00x
    const stressed = calculateFinancialRatios({
      ...healthyRatioInputs,
      totalEquity: -50_000,
      cashFlowAvailableForDebtService: 160_000,
      scheduledPrincipalAndInterest: 200_000,
    });
    expect(stressed.find((r) => r.key === 'debtToEquity')?.warnings[0]).toContain('Negative equity');
    const dscrItem = stressed.find((r) => r.key === 'dscr');
    expect(dscrItem?.value).toBe(0.8);
    expect(dscrItem?.formatted).toBe('0.80x');
    expect(dscrItem?.warnings[0]).toContain('below 1.00x');
  });

  it('simulates repayment schedules across monthly/quarterly, annuity/straight-line, and all DSCR warning tiers', () => {
    const baseSim: RepaymentSimulationParams = {
      principal: 120_000,
      currency: 'EUR',
      termMonths: 12,
      annualInterestRatePct: 6,
      amortizationType: 'annuity',
      gracePeriodMonths: 0,
      paymentFrequency: 'monthly',
      baseAnnualRevenue: 2_000_000,
      revenueGrowthPct: 5,
      operatingMarginPct: 20,
      cfadsConversionRatio: 0.7,
      existingAnnualDebtService: 50_000,
    };

    // Guard: principal <= 0 or termMonths <= 0
    expect(simulateRepaymentSchedule({ ...baseSim, principal: 0 }).warnings).toEqual([
      'Principal and term must be greater than zero.',
    ]);
    expect(simulateRepaymentSchedule({ ...baseSim, termMonths: 0 }).schedule).toEqual([]);

    // Comfortable DSCR >= 1.15 -> no warnings, monthly labels M1..M12
    const healthySim = simulateRepaymentSchedule(baseSim);
    expect(healthySim.schedule).toHaveLength(12);
    expect(healthySim.schedule[0].periodLabel).toBe('M1');
    expect(healthySim.warnings).toEqual([]);
    expect(healthySim.minDscr).toBeGreaterThan(1.15);
    expect(healthySim.avgDscr).toBeGreaterThan(1.15);

    // Narrow DSCR (1.0 <= minDscr < 1.15) with quarterly straight-line + grace period
    const narrowSim = simulateRepaymentSchedule({
      ...baseSim,
      paymentFrequency: 'quarterly',
      amortizationType: 'straight_line',
      gracePeriodMonths: 3,
      annualInterestRatePct: 0,
      baseAnnualRevenue: 1_000_000,
      revenueGrowthPct: 0,
      operatingMarginPct: 20,
      cfadsConversionRatio: 0.9, // CFADS = 180,000
      existingAnnualDebtService: 0, // Q1 grace payment = 0 -> projectedDscr = null; Q2..Q4 payment = 40,000 -> annualized DS = 160,000 -> DSCR = 1.13
    });
    expect(narrowSim.schedule[0].periodLabel).toBe('Q1');
    expect(narrowSim.schedule[0].projectedDscr).toBeNull();
    expect(narrowSim.minDscr).toBeGreaterThanOrEqual(1.0);
    expect(narrowSim.minDscr).toBeLessThan(1.15);
    expect(narrowSim.warnings[0]).toContain('narrow cash-flow buffer');

    // Stressed DSCR < 1.0
    const stressedSim = simulateRepaymentSchedule({
      ...baseSim,
      baseAnnualRevenue: 500_000,
      operatingMarginPct: 10,
      cfadsConversionRatio: 0.5,
      existingAnnualDebtService: 50_000,
    });
    expect(stressedSim.minDscr).toBeLessThan(1.0);
    expect(stressedSim.warnings[0]).toContain('falls below 1.00x');

    // All projected DSCR null (NaN revenue -> dscrCount === 0 -> avgDscr: null)
    const nullDscrSim = simulateRepaymentSchedule({
      ...baseSim,
      baseAnnualRevenue: Number.NaN,
    });
    expect(nullDscrSim.minDscr).toBeNull();
    expect(nullDscrSim.avgDscr).toBeNull();
    expect(nullDscrSim.warnings).toEqual([]);
  });

  it('reconciles sources & uses with currency integrity, invalid currency detection, and evidence checks', () => {
    const ok = reconcileSourcesUses(
      [{ id: 's1', label: 'Bank Loan', amount: 100_000, evidenceAttached: true, currency: 'EUR' }],
      [{ id: 'u1', label: 'Equipment', amount: 100_000, evidenceAttached: true, currency: 'eur' }],
      'EUR'
    );
    expect(ok).toEqual({
      totalSources: 100_000,
      totalUses: 100_000,
      difference: 0,
      isReconciled: true,
      currencyMismatch: false,
      currencyWarnings: [],
      missingEvidenceItems: [],
    });

    // Unbalanced, missing evidence, NaN fallback, and omitted currencies
    const unbalanced = reconcileSourcesUses(
      [
        { id: 's1', label: 'Equity', amount: 50_000, evidenceAttached: false },
        { id: 's2', label: 'Blank', amount: Number.NaN, evidenceAttached: true, currency: '   ' },
      ],
      [
        { id: 'u1', label: 'Capex', amount: 80_000, evidenceAttached: false },
        { id: 'u2', label: 'Zero', amount: Number.NaN, evidenceAttached: true },
      ]
    );
    expect(unbalanced.difference).toBe(-30_000);
    expect(unbalanced.isReconciled).toBe(false);
    expect(unbalanced.currencyMismatch).toBe(false);
    expect(unbalanced.missingEvidenceItems).toEqual(['Source: Equity', 'Use: Capex']);

    // Cross-currency mismatch even when numbers match
    const mismatch = reconcileSourcesUses(
      [{ id: 's1', label: 'CHF Loan', amount: 100_000, evidenceAttached: true, currency: 'CHF' }],
      [{ id: 'u1', label: 'EUR Machinery', amount: 100_000, evidenceAttached: true, currency: 'EUR' }],
      'EUR'
    );
    expect(mismatch.isReconciled).toBe(false);
    expect(mismatch.currencyMismatch).toBe(true);
    expect(mismatch.currencyWarnings[0]).toContain('CHF, EUR');

    // Invalid ISO currency codes
    const invalidCurr = reconcileSourcesUses(
      [{ id: 's1', label: 'Bad Source', amount: 100, evidenceAttached: true, currency: 'EU' }],
      [{ id: 'u1', label: 'Bad Use', amount: 100, evidenceAttached: true, currency: '123' }],
      'BAD1'
    );
    expect(invalidCurr.currencyMismatch).toBe(true);
    expect(invalidCurr.currencyWarnings).toHaveLength(3);
  });

  it('computes demo risk heuristic across all scoring buckets, missing inputs, clamps, and risk bands', () => {
    // Best possible inputs -> raw = 25 - 6 - 4 - 5 - 4 - 3 = 3 -> clamped to 5 ('Low risk')
    const lowInputs: RiskHeuristicInputs = {
      dscr: 1.8,
      debtToEquity: 0.5,
      currentRatio: 2.0,
      ebitdaMarginPct: 15,
      revenueGrowthPct: 8,
      companyAgeYears: 10,
      collateralCoveragePct: 80,
      paymentHistoryClean: true,
      customerConcentrationHigh: false,
    };
    const low = computeDemoRiskHeuristic(lowInputs);
    expect(low.heuristicScore).toBe(5);
    expect(low.riskBand).toBe('Low risk');
    expect(low.illustrativePdPct).toBe(0.9);
    expect(low.missingInputs).toEqual([]);
    expect(low.rules.some((r) => r.factor === 'Operating Stability & Margin')).toBe(true);

    // Medium risk: moderate DSCR (1.10-1.29), moderate leverage (1.25-2.0), moderate liquidity (1.0-1.49), null margin
    const medium = computeDemoRiskHeuristic({
      ...lowInputs,
      dscr: 1.2,
      debtToEquity: 1.5,
      currentRatio: 1.2,
      ebitdaMarginPct: null,
      revenueGrowthPct: 5,
      customerConcentrationHigh: true,
      paymentHistoryClean: true,
    });
    // 25 + 10 + 12 + 4 + 6 - 3 = 54
    expect(medium.heuristicScore).toBe(54);
    expect(medium.riskBand).toBe('Medium risk');

    // Worst possible inputs -> raw = 25 + 22 + 18 + 15 + 6 + 15 = 101 -> clamped to 95 ('Elevated risk')
    const high = computeDemoRiskHeuristic({
      ...lowInputs,
      dscr: 0.9,
      debtToEquity: 2.5,
      currentRatio: 0.8,
      ebitdaMarginPct: 5,
      revenueGrowthPct: -2,
      customerConcentrationHigh: true,
      paymentHistoryClean: false,
    });
    expect(high.heuristicScore).toBe(95);
    expect(high.riskBand).toBe('Elevated risk');

    // Missing DSCR, Debt/Equity, Current Ratio
    const missing = computeDemoRiskHeuristic({
      ...lowInputs,
      dscr: null,
      debtToEquity: null,
      currentRatio: null,
      revenueGrowthPct: null,
    });
    expect(missing.missingInputs).toEqual(['DSCR', 'Debt / Equity', 'Current Ratio']);
    // 25 + 10 + 8 + 6 - 3 = 46
    expect(missing.heuristicScore).toBe(46);
    expect(missing.riskBand).toBe('Medium risk');
  });

  it('builds a 3-year demo financial metric series anchored on base metrics', () => {
    const base: FinancialMetric = {
      id: 'fm-1',
      companyId: 'co-1',
      reportingPeriod: 'FY 2025',
      currency: 'EUR',
      revenue: 1_080_000,
      ebitda: 220_000,
      ebitdaMarginPct: 20.4,
      currentRatio: 1.8,
      debtToEquity: 0.7,
      dscr: 1.6,
      operatingCashFlow: 200_000,
      revenueGrowthPct: 4.0,
    };
    const series = buildDemoMetricSeries(base);
    expect(series).toHaveLength(3);
    expect(series[0]).toMatchObject({
      id: 'fm-1-y1',
      reportingPeriod: 'FY 2023',
      revenue: 1_000_000,
      ebitda: 200_000,
      operatingCashFlow: 176_000,
      revenueGrowthPct: 2.8,
    });
    expect(series[1]).toMatchObject({
      id: 'fm-1-y2',
      reportingPeriod: 'FY 2024',
      operatingCashFlow: 188_000,
      revenueGrowthPct: 3.5,
    });
    expect(series[2]).toBe(base);
  });
});

// ============================================================================
// 5. src/services/companyClassification.ts
// ============================================================================
describe('src/services/companyClassification.ts', () => {
  const customRules: ClassificationThresholdRule[] = [
    {
      ...DEFAULT_CLASSIFICATION_RULE,
      countryCode: 'CH',
      currency: 'CHF',
      microMaxEmployees: 5,
      smallMaxEmployees: 40,
      mediumMaxEmployees: 200,
    },
    {
      ...DEFAULT_CLASSIFICATION_RULE,
      countryCode: 'DEFAULT',
    },
  ];

  it('classifies company size across all employee & financial tiers, rule lookups, and ambiguity cases', () => {
    expect(COMPANY_SIZE_LABELS.large).toBe('Large / Key Account');

    // Missing financial metrics -> ambiguous, fallback to DEFAULT_CLASSIFICATION_RULE
    const noFinancials = classifyCompanySize({
      employeeCount: 8,
      annualTurnover: null,
      balanceSheetTotal: undefined,
    });
    expect(noFinancials.size).toBe('micro');
    expect(noFinancials.ambiguousFlag).toBe(true);
    expect(noFinancials.status).toBe('ambiguous_review_required');
    expect(noFinancials.financialBand).toBeNull();
    expect(noFinancials.ruleUsed.countryCode).toBe('DEFAULT');

    // Confirmed Micro using both turnover and balance sheet (EU favorable min band)
    const microFavorable = classifyCompanySize({
      employeeCount: 9,
      annualTurnover: 5_000_000, // small
      balanceSheetTotal: 1_500_000, // micro -> min(small, micro) = micro
    });
    expect(microFavorable.size).toBe('micro');
    expect(microFavorable.ambiguousFlag).toBe(false);
    expect(microFavorable.status).toBe('confirmed');

    // Confirmed Small using turnover only (hits balanceSheetTotal ?? 'N/A')
    const smallTurnoverOnly = classifyCompanySize({
      employeeCount: 25,
      annualTurnover: 8_000_000,
    });
    expect(smallTurnoverOnly.size).toBe('small');
    expect(smallTurnoverOnly.status).toBe('confirmed');
    expect(smallTurnoverOnly.explanation).toContain('N/A');

    // Confirmed Medium using balance sheet only (hits annualTurnover ?? 'N/A')
    const mediumBsOnly = classifyCompanySize({
      employeeCount: 120,
      balanceSheetTotal: 30_000_000,
    });
    expect(mediumBsOnly.size).toBe('medium');
    expect(mediumBsOnly.status).toBe('confirmed');
    expect(mediumBsOnly.explanation).toContain('N/A');

    // Confirmed Large with negative/NaN employee count edge also tested separately
    const largeConfirmed = classifyCompanySize({
      employeeCount: 400,
      annualTurnover: 80_000_000,
      balanceSheetTotal: 70_000_000,
    });
    expect(largeConfirmed.size).toBe('large');
    expect(largeConfirmed.status).toBe('confirmed');

    // Disagreement between employee band (micro via NaN -> 0) and financial band (large)
    const ambiguousDisagreement = classifyCompanySize({
      employeeCount: Number.NaN,
      annualTurnover: 90_000_000,
      balanceSheetTotal: 90_000_000,
      countryCode: 'CH',
      rules: customRules,
    });
    expect(ambiguousDisagreement.employeeBand).toBe('micro');
    expect(ambiguousDisagreement.financialBand).toBe('large');
    expect(ambiguousDisagreement.size).toBe('large');
    expect(ambiguousDisagreement.ambiguousFlag).toBe(true);
    expect(ambiguousDisagreement.ruleUsed.countryCode).toBe('CH');

    // Custom rules without matching countryCode falls back to rules' DEFAULT
    const fallbackToRulesDefault = classifyCompanySize({
      employeeCount: 7,
      annualTurnover: 1_000_000,
      countryCode: 'FR',
      rules: customRules,
    });
    expect(fallbackToRulesDefault.ruleUsed.countryCode).toBe('DEFAULT');
    expect(fallbackToRulesDefault.size).toBe('micro');

    // Custom rules with neither countryCode nor DEFAULT falls back to DEFAULT_CLASSIFICATION_RULE
    const fallbackToHardDefault = classifyCompanySize({
      employeeCount: 7,
      annualTurnover: 1_000_000,
      countryCode: 'FR',
      rules: [customRules[0]],
    });
    expect(fallbackToHardDefault.ruleUsed).toEqual(DEFAULT_CLASSIFICATION_RULE);
  });

  it('simulates company registry checks across explicit scenarios, keyword triggers, and jurisdictions', () => {
    const chCheck = simulateCompanyRegistryCheck({
      companyName: 'Helvetia Tech AG',
      registrationIdentifier: 'CHE-101.202.303',
      jurisdictionCode: 'CH',
    });
    expect(chCheck.outcome).toBe('verified');
    expect(chCheck.badgeTone).toBe('success');
    expect(chCheck.adapterArchitectureTarget).toContain('Zefix / UID');
    expect(chCheck.countryName).toBe('CH');

    const tnMismatch = simulateCompanyRegistryCheck({
      companyName: 'Carthage Export SARL',
      registrationIdentifier: 'TN-MISMATCH-01',
      jurisdictionCode: 'TN',
    });
    expect(tnMismatch.outcome).toBe('mismatch');
    expect(tnMismatch.badgeTone).toBe('danger');
    expect(tnMismatch.adapterArchitectureTarget).toContain('RNE');

    const pendingByKeyword = simulateCompanyRegistryCheck({
      companyName: 'Nordic Co',
      registrationIdentifier: 'FR-PENDING-99',
      jurisdictionCode: 'FR',
      jurisdiction: {
        code: 'FR',
        countryName: 'France',
        region: 'EU',
        defaultCurrency: 'EUR',
        registrationIdLabel: 'SIREN',
        registrationIdPatternHint: '9 digits',
        taxIdLabel: 'TVA',
        taxIdPatternHint: 'FR',
        regulatoryContextSummary: 'ACPR',
        consentNoticeTemplate: 'Consent',
        requiredBaselineDocuments: [],
        dataResidencyNote: 'EU',
      },
    });
    expect(pendingByKeyword.outcome).toBe('pending_review');
    expect(pendingByKeyword.countryName).toBe('France');
    expect(pendingByKeyword.adapterArchitectureTarget).toContain('France');

    expect(
      simulateCompanyRegistryCheck({
        companyName: 'Review Co',
        registrationIdentifier: 'ID-REVIEW-1',
        jurisdictionCode: 'DE',
      }).outcome
    ).toBe('pending_review');

    expect(
      simulateCompanyRegistryCheck({
        companyName: 'Down Co',
        registrationIdentifier: 'ID-DOWN-1',
        jurisdictionCode: 'DE',
      }).outcome
    ).toBe('unavailable');

    expect(
      simulateCompanyRegistryCheck({
        companyName: 'Err Co',
        registrationIdentifier: 'ID-ERR-1',
        jurisdictionCode: 'DE',
      }).outcome
    ).toBe('unavailable');

    // Explicit simulatedScenario overrides identifier keywords
    const explicitOverride = simulateCompanyRegistryCheck({
      companyName: 'Override Co',
      registrationIdentifier: 'ID-MISMATCH-99',
      jurisdictionCode: 'CH',
      simulatedScenario: 'verified',
    });
    expect(explicitOverride.outcome).toBe('verified');
  });
});

// ============================================================================
// 6. src/services/riskEngine.ts
// ============================================================================
describe('src/services/riskEngine.ts', () => {
  const profiles = createDefaultRiskProfiles();
  const profileByType = (t: RiskMethodologyProfile['institutionType']) =>
    profiles.find((p) => p.institutionType === t)!;

  const makeCompany = (overrides: Partial<Company> = {}): Company => ({
    id: 'co-test-1',
    organizationId: 'org-sme-1',
    legalName: 'Alpine Precision SA',
    registrationIdentifier: 'CHE-111.222.333',
    taxIdentifier: 'CHE-111.222.333 MWST',
    country: 'Switzerland',
    jurisdictionCode: 'CH',
    sector: 'Manufacturing',
    incorporationYear: 2018,
    employeeCount: 35,
    employeeRange: '10-49',
    revenueRange: '2M-10M',
    companySize: 'small',
    sizeClassificationStatus: 'confirmed',
    sizeClassificationExplanation: 'Confirmed small SME',
    beneficialOwnersCount: 2,
    contactName: 'Alice Martin',
    contactEmail: 'alice@example.test',
    contactPhone: '+41 22 000 00 00',
    businessSummary: 'Precision components',
    preferredCurrency: 'CHF',
    preferredLanguage: 'en',
    verificationStatus: 'demo_verified',
    verificationChecklist: [],
    isDemoFictional: true,
    ...overrides,
  });

  const makeApp = (overrides: Partial<FinancingApplication> = {}): FinancingApplication => ({
    id: 'app-test-1',
    companyId: 'co-test-1',
    organizationId: 'org-sme-1',
    financingType: 'debt_loan',
    amount: 500_000,
    currency: 'CHF',
    purpose: 'CNC equipment expansion',
    desiredTermMonths: 60,
    repaymentStructure: 'monthly',
    targetDate: '2026-12-31',
    operatingCountry: 'Switzerland',
    jurisdictionCode: 'CH',
    projectTotalCost: 650_000,
    ownFunds: 150_000,
    repaymentOrEquityPlan: 'Operating cash flow',
    status: 'financial_analysis',
    priority: 'standard',
    visibilityScope: 'selected_institutions',
    selectedTargetOrgIds: ['org-bank-1'],
    publicTeaser: {
      anonymizedLabel: 'Swiss Mfg SME',
      sector: 'Manufacturing',
      companySize: 'small',
      country: 'Switzerland',
      region: 'DACH',
      financingType: 'debt_loan',
      amountRangeLabel: 'CHF 500k',
      currency: 'CHF',
      highLevelPurpose: 'Equipment',
      termLabel: '60m',
    },
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
    statusHistory: [],
    ...overrides,
  });

  const makeSummary = (values: Partial<Record<string, number | null>>): FinancialYearComputedSummary => {
    const indicators = Object.entries(values).map(([key, value]) => ({
      key,
      category: 'solvency' as const,
      label: key,
      value: value ?? null,
      unit: 'x' as const,
      formatted: value !== null && value !== undefined ? String(value) : 'N/A',
      formula: key,
      explanation: key,
      reportingPeriod: 'FY 2025',
      currency: 'CHF',
      state: value !== null && value !== undefined ? ('computed' as const) : ('missing' as const),
      dataCompleteness: value !== null && value !== undefined ? ('complete' as const) : ('missing' as const),
    }));
    return {
      fiscalYear: 2025,
      label: 'FY 2025',
      currency: 'CHF',
      validationStatus: 'validated',
      totalNonCurrentAssets: 1_000_000,
      totalCurrentAssets: 500_000,
      totalAssets: 1_500_000,
      totalEquity: 600_000,
      totalNonCurrentLiabilities: 500_000,
      totalCurrentLiabilities: 400_000,
      totalLiabilities: 900_000,
      totalFinancialDebt: 600_000,
      totalEquityAndLiabilities: 1_500_000,
      balanceSheetBalanced: true,
      balanceSheetDifference: 0,
      valueAdded: 800_000,
      ebitda: 300_000,
      operatingResult: 220_000,
      profitBeforeTax: 200_000,
      computedNetResult: 160_000,
      operatingCashFlowComputed: 250_000,
      investingCashFlowComputed: -100_000,
      financingCashFlowComputed: -50_000,
      netChangeInCash: 100_000,
      closingCashBalance: 250_000,
      caf: 240_000,
      workingCapitalFdr: 100_000,
      bfrWorkingCapitalReq: 80_000,
      netCashPosition: 20_000,
      indicators,
    };
  };

  const cleanBureau: CreditBureauReportRecord = {
    id: 'cb-1',
    companyId: 'co-test-1',
    providerName: 'Swiss Bureau Demo',
    reportingDate: '2026-11-01',
    currency: 'CHF',
    paymentIncidents12m: 0,
    historicalDefaultsCount: 0,
    outstandingReportedExposures: 120_000,
    activeCreditCommitmentsCount: 2,
    paymentHistorySummary: 'Clean',
    isDemoData: true,
  };

  it('creates all 9 default risk methodology profiles and institution labels', () => {
    expect(profiles).toHaveLength(9);
    expect(INSTITUTION_TYPE_LABELS.commercial_bank).toBe('Commercial Bank');
    expect(INSTITUTION_TYPE_LABELS.credit_bureau).toBe('Credit Bureau (Data Provider)');
    for (const p of profiles) {
      expect(p.approvalStatus).toBe('demo_template');
      expect(p.ratingBands).toHaveLength(4);
      for (const sz of ['micro', 'small', 'medium', 'large'] as const) {
        const sum = p.criteriaWeightsBySize[sz].reduce((acc, c) => acc + c.weightPct, 0);
        expect(sum).toBe(100);
      }
    }
  });

  it('evaluates commercial_bank across every quantitative tier, qualitative bucket, bureau status, and EL calculation', () => {
    const profile = profileByType('commercial_bank');

    // Tier 1 (top quant scores -> Low risk, manualReviewRequired: false)
    const topRes = evaluateInstitutionSpecificRisk({
      company: makeCompany(),
      application: makeApp(),
      institutionOrgId: 'org-bank-1',
      institutionOrgName: 'Helvetia Bank',
      institutionType: 'commercial_bank',
      profile,
      financialSummary: makeSummary({
        dscr: 1.75,
        financialAutonomy: 40,
        debtToEbitda: 1.5,
        ebitdaMargin: 22,
        currentRatio: 1.8,
      }),
      bureauReport: cleanBureau,
      evaluatorName: 'Claire Analyst',
      evaluatorRole: 'credit_analyst',
      qualitativeScores: {
        character: 85,
        capacity: 82,
        capital: 75, // 70..77 positive (not >=78 strength)
        collateral: 80,
        conditions: 84,
      },
      analystComments: 'Strong credit profile.',
    });
    expect(topRes.riskClass).toBe('Low');
    expect(topRes.manualReviewRequired).toBe(false);
    expect(topRes.thresholdWarnings).toEqual([]);
    expect(topRes.expectedLoss?.lgdPct).toBe(40);
    expect(topRes.analystComments).toBe('Strong credit profile.');

    // Tier 2 (mid-high quant scores -> Moderate/neutral)
    const midHighRes = evaluateInstitutionSpecificRisk({
      company: makeCompany({ companySize: 'medium' }),
      application: makeApp(),
      institutionOrgId: 'org-bank-1',
      institutionOrgName: 'Helvetia Bank',
      institutionType: 'commercial_bank',
      profile,
      financialSummary: makeSummary({
        dscr: 1.4,
        financialAutonomy: 25,
        debtToEbitda: 2.6,
        ebitdaMargin: 14,
        currentRatio: 1.25,
      }),
      evaluatorName: 'Claire Analyst',
      evaluatorRole: 'credit_analyst',
      qualitativeScores: {
        character: 65, // neutral (55..69)
        capacity: 60,
        capital: 68,
        collateral: 62,
        conditions: 64,
      },
    });
    expect(midHighRes.overallScore).toBeGreaterThanOrEqual(65);
    expect(midHighRes.breakdown.find((b) => b.criterionKey === 'character')?.impactDirection).toBe('neutral');

    // Tier 3 (borderline quant scores -> 60s neutral quantScore)
    const borderlineRes = evaluateInstitutionSpecificRisk({
      company: makeCompany({ companySize: 'micro' }),
      application: makeApp(),
      institutionOrgId: 'org-bank-1',
      institutionOrgName: 'Helvetia Bank',
      institutionType: 'commercial_bank',
      profile,
      financialSummary: makeSummary({
        dscr: 1.15,
        financialAutonomy: 12,
        debtToEbitda: 3.5,
        ebitdaMargin: 8,
        currentRatio: 1.05,
      }),
      evaluatorName: 'Claire Analyst',
      evaluatorRole: 'credit_analyst',
      qualitativeScores: {
        character: 50, // weakness (<55)
        capacity: null, // missing
        capital: 58,
        collateral: 52,
        conditions: 56,
      },
    });
    expect(borderlineRes.breakdown.find((b) => b.criterionKey === 'quantitative_ratios')?.impactDirection).toBe('neutral');
    expect(borderlineRes.weaknesses.length).toBeGreaterThan(0);
    expect(borderlineRes.missingValues).toContain('Capacity');
    expect(borderlineRes.manualReviewRequired).toBe(true);

    // Tier 4 (weak quant scores + bureau incidents -> High risk, negative quantScore)
    const weakRes = evaluateInstitutionSpecificRisk({
      company: makeCompany({ companySize: 'large', sizeClassificationStatus: 'ambiguous_review_required' }),
      application: makeApp(),
      institutionOrgId: 'org-bank-1',
      institutionOrgName: 'Helvetia Bank',
      institutionType: 'commercial_bank',
      profile,
      financialSummary: makeSummary({
        dscr: 0.85,
        financialAutonomy: 5,
        debtToEbitda: 5.5,
        ebitdaMargin: 3,
        currentRatio: 0.7,
      }),
      bureauReport: { ...cleanBureau, paymentIncidents12m: 2 },
      evaluatorName: 'Claire Analyst',
      evaluatorRole: 'credit_analyst',
      qualitativeScores: {
        character: -10, // clamped to 0
        capacity: 30,
        capital: 40,
        collateral: 35,
        conditions: 45,
      },
      illustrativePdPct: 8.5,
      illustrativeLgdPct: 50,
    });
    expect(weakRes.riskClass).toBe('High');
    expect(weakRes.breakdown.find((b) => b.criterionKey === 'quantitative_ratios')?.impactDirection).toBe('negative');
    expect(weakRes.thresholdWarnings).toHaveLength(4);
    expect(weakRes.expectedLoss?.pdPct).toBe(8.5);
    expect(weakRes.expectedLoss?.lgdPct).toBe(50);

    // Partial financialSummary (missing dscr/equity/debtToEbitda, present ebitdaMargin only -> hits N/A template branches)
    const partialQuant = evaluateInstitutionSpecificRisk({
      company: makeCompany(),
      application: makeApp(),
      institutionOrgId: 'org-bank-1',
      institutionOrgName: 'Helvetia Bank',
      institutionType: 'commercial_bank',
      profile,
      financialSummary: makeSummary({ ebitdaMargin: 15 }),
      evaluatorName: 'Claire Analyst',
      evaluatorRole: 'credit_analyst',
      qualitativeScores: {},
    });
    const quantItem = partialQuant.breakdown.find((b) => b.criterionKey === 'quantitative_ratios');
    expect(quantItem?.rawInputSummary).toContain('N/A');

    // Empty indicators on financialSummary -> qCount === 0 -> quantScore === null
    const emptyIndicators = evaluateInstitutionSpecificRisk({
      company: makeCompany(),
      application: makeApp(),
      institutionOrgId: 'org-bank-1',
      institutionOrgName: 'Helvetia Bank',
      institutionType: 'commercial_bank',
      profile,
      financialSummary: makeSummary({}),
      evaluatorName: 'Claire Analyst',
      evaluatorRole: 'credit_analyst',
      qualitativeScores: {},
    });
    expect(emptyIndicators.overallScore).toBeNull();
    expect(emptyIndicators.riskClass).toBe('Watchlist');
    expect(emptyIndicators.expectedLoss?.pdPct).toBe(3.0);
    expect(emptyIndicators.missingValues).toContain('Quantitative Financial Diagnostic');
  });

  it('evaluates development_bank socio-economic overlay (present & missing) and empty criteria/band fallbacks', () => {
    const devProfile = profileByType('development_bank');
    const devRes = evaluateInstitutionSpecificRisk({
      company: makeCompany(),
      application: makeApp(),
      institutionOrgId: 'org-dev-1',
      institutionOrgName: 'DevBank',
      institutionType: 'development_bank',
      profile: devProfile,
      financialSummary: null,
      evaluatorName: 'Dev Analyst',
      evaluatorRole: 'risk_officer',
      qualitativeScores: {
        character: 80,
        capacity: 75,
        capital: 70,
        collateral: 65,
        conditions: 60,
        socio_economic: 92,
      },
    });
    const socioItem = devRes.breakdown.find((b) => b.criterionKey === 'socio_economic');
    expect(socioItem?.category).toBe('socio_economic');
    expect(socioItem?.explanation).toContain('socio-economic impact');

    const devMissingSocio = evaluateInstitutionSpecificRisk({
      company: makeCompany(),
      application: makeApp(),
      institutionOrgId: 'org-dev-1',
      institutionOrgName: 'DevBank',
      institutionType: 'development_bank',
      profile: devProfile,
      financialSummary: null,
      evaluatorName: 'Dev Analyst',
      evaluatorRole: 'risk_officer',
      qualitativeScores: {
        character: 80,
        socio_economic: null,
      },
    });
    expect(devMissingSocio.breakdown.find((b) => b.criterionKey === 'socio_economic')?.impactDirection).toBe('missing');

    // Custom profile with missing criteriaWeightsBySize entry & gapped ratingBands to hit defensive fallbacks
    const customGapProfile: RiskMethodologyProfile = {
      ...devProfile,
      criteriaWeightsBySize: {
        ...devProfile.criteriaWeightsBySize,
        small: [],
      },
      ratingBands: [
        {
          minScore: 95,
          maxScore: 100,
          riskClass: 'Low',
          recommendation: 'Auto-approve',
          defaultDelegation: 'local_branch',
        },
        {
          minScore: 85,
          maxScore: 94,
          riskClass: 'Moderate',
          recommendation: 'Fallback band',
          defaultDelegation: 'regional_committee',
        },
      ],
    };
    const gapRes = evaluateInstitutionSpecificRisk({
      company: makeCompany({ companySize: 'small' }),
      application: makeApp(),
      institutionOrgId: 'org-dev-1',
      institutionOrgName: 'DevBank',
      institutionType: 'development_bank',
      profile: customGapProfile,
      financialSummary: makeSummary({ dscr: 1.2 }), // quantScore = 64 -> falls outside [85..100] -> fallback to last band
      evaluatorName: 'Dev Analyst',
      evaluatorRole: 'risk_officer',
      qualitativeScores: {},
    });
    expect(gapRes.recommendation).toBe('Fallback band');

    // Also undefined criteriaWeightsBySize[size]
    const undefCriteriaProfile: RiskMethodologyProfile = {
      ...devProfile,
      criteriaWeightsBySize: {} as RiskMethodologyProfile['criteriaWeightsBySize'],
    };
    const undefRes = evaluateInstitutionSpecificRisk({
      company: makeCompany({ companySize: 'small' }),
      application: makeApp(),
      institutionOrgId: 'org-dev-1',
      institutionOrgName: 'DevBank',
      institutionType: 'development_bank',
      profile: undefCriteriaProfile,
      financialSummary: null,
      evaluatorName: 'Dev Analyst',
      evaluatorRole: 'risk_officer',
      qualitativeScores: {},
    });
    expect(undefRes.overallScore).toBeNull();
  });

  it('evaluates credit_bureau informational-only mode with and without bureau reports', () => {
    const bureauProfile = profileByType('credit_bureau');

    const withIncidents = evaluateInstitutionSpecificRisk({
      company: makeCompany(),
      application: makeApp(),
      institutionOrgId: 'org-cb-1',
      institutionOrgName: 'Bureau SA',
      institutionType: 'credit_bureau',
      profile: bureauProfile,
      financialSummary: null,
      bureauReport: { ...cleanBureau, paymentIncidents12m: 1 },
      evaluatorName: 'Bureau Ops',
      evaluatorRole: 'risk_officer',
      qualitativeScores: {},
      analystComments: 'Attached bureau extract.',
    });
    expect(withIncidents.overallScore).toBeNull();
    expect(withIncidents.riskClass).toBe('Informational Only');
    expect(withIncidents.manualReviewRequired).toBe(true);
    expect(withIncidents.missingValues).toEqual([]);
    expect(withIncidents.analystComments).toBe('Attached bureau extract.');

    const noBureau = evaluateInstitutionSpecificRisk({
      company: makeCompany(),
      application: makeApp(),
      institutionOrgId: 'org-cb-1',
      institutionOrgName: 'Bureau SA',
      institutionType: 'credit_bureau',
      profile: bureauProfile,
      financialSummary: null,
      evaluatorName: 'Bureau Ops',
      evaluatorRole: 'risk_officer',
      qualitativeScores: {},
    });
    expect(noBureau.manualReviewRequired).toBe(false);
    expect(noBureau.missingValues).toEqual(['Credit Bureau Exposure Feed']);
    expect(noBureau.breakdown[0].impactDirection).toBe('missing');
  });

  it('evaluates dedicated institution models: factoring, leasing, sicar_pe, and guarantee_fund', () => {
    // Factoring with duplicate alert + high debtor concentration + mixed criterion buckets
    const factoringProfile = profileByType('factoring');
    const factRes = evaluateInstitutionSpecificRisk({
      company: makeCompany(),
      application: makeApp({
        financingType: 'factoring',
        factoringDetails: {
          totalReceivablesSubmitted: 800_000,
          numberOfDebtors: 4,
          topDebtorConcentrationPct: 55,
          disputedInvoicesAmount: 10_000,
          duplicateInvoiceAlert: true,
        },
      }),
      institutionOrgId: 'org-fac-1',
      institutionOrgName: 'EuroFactor',
      institutionType: 'factoring',
      profile: factoringProfile,
      financialSummary: makeSummary({ dscr: 1.5, financialAutonomy: 30, debtToEbitda: 2.0 }),
      evaluatorName: 'Factor Risk',
      evaluatorRole: 'risk_officer',
      qualitativeScores: {
        receivables_quality: 85, // strength, positive
        debtor_solvency: 72, // positive
        fraud_operational: 60, // neutral
        disputes_credit_notes: 40, // weakness, negative
      },
    });
    expect(factRes.expectedLoss).toBeUndefined();
    expect(factRes.thresholdWarnings.some((w) => w.includes('Duplicate invoice'))).toBe(true);
    expect(factRes.thresholdWarnings.some((w) => w.includes('concentration'))).toBe(true);
    expect(factRes.weaknesses.some((w) => w.includes('Disputes'))).toBe(true);

    // Factoring without alerts + missing criterion
    const factClean = evaluateInstitutionSpecificRisk({
      company: makeCompany(),
      application: makeApp({
        financingType: 'factoring',
        factoringDetails: {
          totalReceivablesSubmitted: 400_000,
          numberOfDebtors: 15,
          topDebtorConcentrationPct: 20,
          disputedInvoicesAmount: 0,
          duplicateInvoiceAlert: false,
        },
      }),
      institutionOrgId: 'org-fac-1',
      institutionOrgName: 'EuroFactor',
      institutionType: 'factoring',
      profile: factoringProfile,
      financialSummary: makeSummary({ dscr: 1.5, financialAutonomy: 30, debtToEbitda: 2.0 }),
      evaluatorName: 'Factor Risk',
      evaluatorRole: 'risk_officer',
      qualitativeScores: {
        receivables_quality: 80,
        debtor_solvency: null,
      },
    });
    expect(factClean.thresholdWarnings).toEqual([]);
    expect(factClean.missingValues).toContain('Assigned Debtor Solvency');

    // Leasing with assetLeaseDetails (positive assetPrice and zero assetPrice) -> LGD default 25%
    const leasingProfile = profileByType('leasing');
    const leaseRes = evaluateInstitutionSpecificRisk({
      company: makeCompany(),
      application: makeApp({
        financingType: 'leasing',
        assetLeaseDetails: {
          assetCategory: 'Industrial CNC',
          assetPrice: 400_000,
          estimatedResidualValue: 160_000,
          secondHandLiquidity: 'high',
        },
      }),
      institutionOrgId: 'org-lease-1',
      institutionOrgName: 'Alpine Lease',
      institutionType: 'leasing',
      profile: leasingProfile,
      financialSummary: makeSummary({ dscr: 1.4, financialAutonomy: 25, debtToEbitda: 2.5 }),
      evaluatorName: 'Lease Officer',
      evaluatorRole: 'credit_analyst',
      qualitativeScores: {
        residual_liquidity: 82,
        customer_solvency: 78,
        payment_history: 85,
        asset_sector: 75,
      },
    });
    expect(leaseRes.expectedLoss?.lgdPct).toBe(25);
    expect(leaseRes.strengths.some((s) => s.includes('40% estimated residual coverage'))).toBe(true);

    const leaseZeroPrice = evaluateInstitutionSpecificRisk({
      company: makeCompany(),
      application: makeApp({
        financingType: 'leasing',
        assetLeaseDetails: {
          assetCategory: 'Special Tooling',
          assetPrice: 0,
          estimatedResidualValue: 0,
          secondHandLiquidity: 'low',
        },
      }),
      institutionOrgId: 'org-lease-1',
      institutionOrgName: 'Alpine Lease',
      institutionType: 'leasing',
      profile: leasingProfile,
      financialSummary: null,
      evaluatorName: 'Lease Officer',
      evaluatorRole: 'credit_analyst',
      qualitativeScores: { residual_liquidity: 60 },
    });
    expect(leaseZeroPrice.strengths.some((s) => s.includes('0% estimated residual coverage'))).toBe(true);

    // Guarantee Fund: eligible SME (with & without requestedGuaranteePct), Large ineligible, and missing guaranteeCoverageMaxBySize
    const gfProfile = profileByType('guarantee_fund');
    const gfSmall = evaluateInstitutionSpecificRisk({
      company: makeCompany({ companySize: 'small' }),
      application: makeApp({ amount: 200_000 }),
      institutionOrgId: 'org-gf-1',
      institutionOrgName: 'BG Mitte',
      institutionType: 'guarantee_fund',
      profile: gfProfile,
      financialSummary: null,
      evaluatorName: 'GF Analyst',
      evaluatorRole: 'risk_officer',
      qualitativeScores: {
        eligibility_mandate: 85,
        additionality: 80,
        residual_viability: 75,
      },
      requestedGuaranteePct: 50, // below small cap of 65
    });
    expect(gfSmall.guaranteeSummary?.coveragePct).toBe(50);
    expect(gfSmall.guaranteeSummary?.coveredAmount).toBe(100_000);
    expect(gfSmall.guaranteeSummary?.residualUncoveredAmount).toBe(100_000);

    const gfSmallDefaultPct = evaluateInstitutionSpecificRisk({
      company: makeCompany({ companySize: 'small' }),
      application: makeApp({ amount: 200_000 }),
      institutionOrgId: 'org-gf-1',
      institutionOrgName: 'BG Mitte',
      institutionType: 'guarantee_fund',
      profile: { ...gfProfile, guaranteeCoverageMaxBySize: undefined },
      financialSummary: null,
      evaluatorName: 'GF Analyst',
      evaluatorRole: 'risk_officer',
      qualitativeScores: { eligibility_mandate: 80 },
    });
    expect(gfSmallDefaultPct.guaranteeSummary?.coveragePct).toBe(0);

    const gfLarge = evaluateInstitutionSpecificRisk({
      company: makeCompany({ companySize: 'large' }),
      application: makeApp({ amount: 2_000_000 }),
      institutionOrgId: 'org-gf-1',
      institutionOrgName: 'BG Mitte',
      institutionType: 'guarantee_fund',
      profile: gfProfile,
      financialSummary: null,
      evaluatorName: 'GF Analyst',
      evaluatorRole: 'risk_officer',
      qualitativeScores: { eligibility_mandate: 50, residual_viability: 70 },
    });
    expect(gfLarge.guaranteeSummary?.eligibleAmount).toBe(0);
    expect(gfLarge.guaranteeSummary?.coveragePct).toBe(0);
    expect(gfLarge.guaranteeSummary?.eligibilityNote).toContain('generally ineligible');
  });
});

// ============================================================================
// 7. src/services/guaranteeEngine.ts
// ============================================================================
describe('src/services/guaranteeEngine.ts', () => {
  const baseConfig: GuaranteeConfig = {
    staleThresholdDays: 90,
    startupMaxAgeYears: 5,
    euSmeRules: {
      microMaxEmployees: 9,
      microMaxTurnoverEur: 2_000_000,
      microMaxBalanceEur: 2_000_000,
      smallMaxEmployees: 49,
      smallMaxTurnoverEur: 10_000_000,
      smallMaxBalanceEur: 10_000_000,
      mediumMaxEmployees: 249,
      mediumMaxTurnoverEur: 50_000_000,
      mediumMaxBalanceEur: 43_000_000,
    },
    swissCantonToInstitution: {
      BE: 'inst-ch-bg-mitte',
      ZH: 'inst-ch-bg-ost-sued',
      VD: 'inst-ch-cautionnement-romand',
      TI: 'inst-ch-custom-ticino',
    },
  };

  const makeProgramme = (overrides: Partial<GuaranteeProgramme> = {}): GuaranteeProgramme => ({
    id: 'prog-fr-1',
    institutionId: 'inst-fr-bpi',
    countryCode: 'FR',
    regionIds: [],
    name: 'Bpifrance SME Guarantee',
    summary: 'SME loan guarantee',
    instrumentType: 'loan_guarantee',
    status: 'active',
    coveragePctMin: 40,
    coveragePctMax: 70,
    coverageBasis: 'principal_based',
    capAmount: 1_500_000,
    minLoanAmount: 50_000,
    maxLoanAmount: 3_000_000,
    currency: 'EUR',
    feeDescription: '0.8% p.a.',
    feeRatePct: 0.8,
    maxTermMonths: 84,
    deadlineDate: null,
    eligibleCompanySizes: ['micro', 'small', 'medium'],
    eligibleSectors: null,
    excludedSectors: [],
    officialSourceUrl: 'https://www.bpifrance.fr',
    lastVerifiedAt: new Date().toISOString(),
    verifiedBy: 'Curator',
    version: 1,
    isDemo: false,
    ...overrides,
  });

  const makeInstitution = (overrides: Partial<GuaranteeInstitution> = {}): GuaranteeInstitution => ({
    id: 'inst-fr-bpi',
    countryCode: 'FR',
    name: 'Bpifrance',
    shortName: 'Bpi',
    officialDomain: 'bpifrance.fr',
    officialUrl: 'https://www.bpifrance.fr',
    institutionKind: 'public_guarantee',
    verificationStatus: 'verified',
    lastVerifiedAt: '2026-11-01T00:00:00Z',
    verifiedBy: 'Curator',
    notes: '',
    isDemo: false,
    ...overrides,
  });

  const makeAnswers = (overrides: Partial<GuidedCheckAnswers> = {}): GuidedCheckAnswers => ({
    countryCode: 'FR',
    regionCode: '',
    companyAgeYears: 4,
    employees: 25,
    annualTurnover: 5_000_000,
    balanceSheetTotal: 4_000_000,
    turnoverCurrency: 'EUR',
    sector: 'Manufacturing',
    financingPurpose: 'Equipment Expansion',
    requestedAmount: 300_000,
    requestedCurrency: 'EUR',
    termMonths: 60,
    exportSharePct: 30,
    isWomanLed: true,
    isViableOrPositiveCashflow: true,
    hasCollateralAvailable: true,
    hasExistingPublicGuarantee: false,
    ...overrides,
  });

  it('handles disclaimers, verification status, staleness checks, and unavailable statuses', () => {
    expect(GUARANTEE_DISCLAIMER_TEXT).toContain('Indicative result');
    expect(formatGuaranteeDisclaimer('2026-11-16T10:00:00Z')).toContain('2026-11-16');
    expect(formatGuaranteeDisclaimer(null)).toContain('Unverified (Requires Confirmation)');

    expect(isProgrammeVerified(makeProgramme())).toBe(true);
    expect(isProgrammeVerified(makeProgramme({ isDemo: true }))).toBe(false);
    expect(isProgrammeVerified(makeProgramme({ status: 'paused' }))).toBe(false);
    expect(isProgrammeVerified(makeProgramme({ lastVerifiedAt: null }))).toBe(false);
    expect(isProgrammeVerified(makeProgramme({ officialSourceUrl: null }))).toBe(false);

    expect(isProgrammeStale(makeProgramme({ isDemo: true, lastVerifiedAt: null }), 30)).toBe(false);
    expect(isProgrammeStale(makeProgramme({ lastVerifiedAt: null }), 30)).toBe(true);
    expect(isProgrammeStale(makeProgramme({ lastVerifiedAt: 'invalid-date' }), 30)).toBe(true);
    expect(isProgrammeStale(makeProgramme({ lastVerifiedAt: new Date().toISOString() }), 30)).toBe(false);
    expect(isProgrammeStale(makeProgramme({ lastVerifiedAt: '2020-01-01T00:00:00Z' }), 0)).toBe(true);

    expect(isUnavailableStatus('closed')).toBe(true);
    expect(isUnavailableStatus('expired')).toBe(true);
    expect(isUnavailableStatus('paused')).toBe(true);
    expect(isUnavailableStatus('suspended')).toBe(true);
    expect(isUnavailableStatus('active')).toBe(false);
    expect(isUnavailableStatus('requires_confirmation')).toBe(false);
  });

  it('derives company size from answers without silent FX conversions on non-EUR amounts', () => {
    expect(deriveCompanySizeFromAnswers(makeAnswers({ employees: null }), baseConfig)).toBe('unknown');

    // Non-EUR currency -> monetary figures ignored, headcount alone determines tier
    expect(
      deriveCompanySizeFromAnswers(
        makeAnswers({ employees: 5, annualTurnover: 999_000_000, balanceSheetTotal: 999_000_000, turnoverCurrency: 'CHF' }),
        baseConfig
      )
    ).toBe('micro');
    expect(
      deriveCompanySizeFromAnswers(makeAnswers({ employees: 30, turnoverCurrency: 'USD' }), baseConfig)
    ).toBe('small');
    expect(
      deriveCompanySizeFromAnswers(makeAnswers({ employees: 150, turnoverCurrency: 'CHF' }), baseConfig)
    ).toBe('medium');
    expect(
      deriveCompanySizeFromAnswers(makeAnswers({ employees: 300, turnoverCurrency: 'CHF' }), baseConfig)
    ).toBe('large');

    // EUR currency with null monetary fields
    expect(
      deriveCompanySizeFromAnswers(
        makeAnswers({ employees: 5, annualTurnover: null, balanceSheetTotal: null, turnoverCurrency: 'EUR' }),
        baseConfig
      )
    ).toBe('micro');

    // EUR currency: micro employees, turnover exceeds micro, balanceSheet fits micro -> micro
    expect(
      deriveCompanySizeFromAnswers(
        makeAnswers({ employees: 5, annualTurnover: 5_000_000, balanceSheetTotal: 1_500_000, turnoverCurrency: 'EUR' }),
        baseConfig
      )
    ).toBe('micro');

    // EUR currency: micro employees, both exceed micro but fit small -> small
    expect(
      deriveCompanySizeFromAnswers(
        makeAnswers({ employees: 5, annualTurnover: 8_000_000, balanceSheetTotal: 9_000_000, turnoverCurrency: 'EUR' }),
        baseConfig
      )
    ).toBe('small');

    // EUR currency: fits medium by balance sheet
    expect(
      deriveCompanySizeFromAnswers(
        makeAnswers({ employees: 100, annualTurnover: 60_000_000, balanceSheetTotal: 40_000_000, turnoverCurrency: 'EUR' }),
        baseConfig
      )
    ).toBe('medium');

    // EUR currency: exceeds all SME ceilings -> large
    expect(
      deriveCompanySizeFromAnswers(
        makeAnswers({ employees: 50, annualTurnover: 80_000_000, balanceSheetTotal: 60_000_000, turnoverCurrency: 'EUR' }),
        baseConfig
      )
    ).toBe('large');
  });

  it('evaluates every ProgrammeRule fieldKey and operator (PASS, FAIL, UNKNOWN) and country/region/sector checks', () => {
    const programme = makeProgramme({
      excludedSectors: ['Gambling', 'Weapons'],
    });
    const inst = makeInstitution();

    const fullRules: ProgrammeRule[] = [
      // country rule is intentionally skipped in evaluateProgrammeEligibility loop
      { id: 'r-country', programmeId: programme.id, fieldKey: 'country', operator: 'eq', value: 'FR', label: 'Country', isRequired: true },
      { id: 'r-reg-eq', programmeId: programme.id, fieldKey: 'region', operator: 'eq', value: 'IDF', label: 'Region eq', isRequired: true },
      { id: 'r-reg-in', programmeId: programme.id, fieldKey: 'region', operator: 'in', value: ['IDF', 'ARA'], label: 'Region in', isRequired: true },
      { id: 'r-size-in', programmeId: programme.id, fieldKey: 'company_size', operator: 'in', value: ['micro', 'small', 'medium'], label: 'Size', isRequired: true },
      { id: 'r-age-lte', programmeId: programme.id, fieldKey: 'company_age_years', operator: 'lte', value: 5, label: 'Max age', isRequired: true },
      { id: 'r-age-lte-str', programmeId: programme.id, fieldKey: 'company_age_years', operator: 'lte', value: 'startup', label: 'Startup max age', isRequired: true },
      { id: 'r-age-gte', programmeId: programme.id, fieldKey: 'company_age_years', operator: 'gte', value: 2, label: 'Min age', isRequired: true },
      { id: 'r-emp-lte', programmeId: programme.id, fieldKey: 'employees', operator: 'lte', value: 250, label: 'Max emp', isRequired: true },
      { id: 'r-emp-gte', programmeId: programme.id, fieldKey: 'employees', operator: 'gte', value: 5, label: 'Min emp', isRequired: true },
      { id: 'r-purpose', programmeId: programme.id, fieldKey: 'financing_purpose', operator: 'in', value: ['equipment', 'working_capital'], label: 'Purpose', isRequired: true },
      { id: 'r-amt', programmeId: programme.id, fieldKey: 'requested_amount', operator: 'between', value: [50_000, 1_000_000], currency: 'EUR', label: 'Amount', isRequired: true },
      { id: 'r-term', programmeId: programme.id, fieldKey: 'term_months', operator: 'lte', value: 84, label: 'Term', isRequired: true },
      { id: 'r-exp', programmeId: programme.id, fieldKey: 'export_share_pct', operator: 'gte', value: 20, label: 'Export', isRequired: true },
      { id: 'r-women', programmeId: programme.id, fieldKey: 'women_led', operator: 'eq', value: true, label: 'Women-led', isRequired: true },
      { id: 'r-viable', programmeId: programme.id, fieldKey: 'profitable_or_viable', operator: 'bool_true', value: true, label: 'Viable', isRequired: true },
      { id: 'r-sec-not', programmeId: programme.id, fieldKey: 'sector', operator: 'not_in', value: ['tobacco'], label: 'Not excluded', isRequired: true },
      { id: 'r-sec-in', programmeId: programme.id, fieldKey: 'sector', operator: 'in', value: ['manufacturing', 'cleantech'], label: 'Included sector', isRequired: true },
    ];

    // All PASS -> Potential Match
    const passRes = evaluateProgrammeEligibility({
      programme,
      institution: inst,
      rules: fullRules,
      answers: makeAnswers({ regionCode: 'IDF' }),
      config: baseConfig,
    });
    expect(passRes.outcome).toBe('Potential Match');
    expect(passRes.institutionName).toBe('Bpifrance');
    expect(passRes.ruleBreakdown.every((b) => b.status === 'PASS')).toBe(true);

    // All FAIL branches
    const failRes = evaluateProgrammeEligibility({
      programme,
      rules: fullRules, // omit institution to test fallback to programme.institutionId
      answers: makeAnswers({
        countryCode: 'DE',
        regionCode: 'PAC',
        companyAgeYears: 10,
        employees: 500,
        annualTurnover: 100_000_000,
        balanceSheetTotal: 100_000_000,
        financingPurpose: 'Refinancing',
        requestedAmount: 5_000_000,
        termMonths: 120,
        exportSharePct: 5,
        isWomanLed: false,
        isViableOrPositiveCashflow: false,
        sector: 'Gambling & Tobacco',
      }),
      config: baseConfig,
    });
    expect(failRes.outcome).toBe('Not Matching Current Criteria');
    expect(failRes.institutionName).toBe('inst-fr-bpi');
    const byId = Object.fromEntries(failRes.ruleBreakdown.map((b) => [b.ruleId, b.status]));
    expect(byId['country-match']).toBe('FAIL');
    expect(byId['excluded-sectors']).toBe('FAIL');
    expect(byId['r-reg-eq']).toBe('FAIL');
    expect(byId['r-reg-in']).toBe('FAIL');
    expect(byId['r-size-in']).toBe('FAIL');
    expect(byId['r-age-lte']).toBe('FAIL');
    expect(byId['r-age-lte-str']).toBe('FAIL');
    expect(byId['r-emp-lte']).toBe('FAIL');
    expect(byId['r-purpose']).toBe('FAIL');
    expect(byId['r-amt']).toBe('FAIL');
    expect(byId['r-term']).toBe('FAIL');
    expect(byId['r-exp']).toBe('FAIL');
    expect(byId['r-women']).toBe('FAIL');
    expect(byId['r-viable']).toBe('FAIL');
    expect(byId['r-sec-not']).toBe('FAIL');
    expect(byId['r-sec-in']).toBe('FAIL');

    // Separate check for gte FAILs on company_age_years and employees
    const gteFailRes = evaluateProgrammeEligibility({
      programme,
      rules: [
        { id: 'r-age-gte', programmeId: programme.id, fieldKey: 'company_age_years', operator: 'gte', value: 3, label: 'Min age', isRequired: true },
        { id: 'r-emp-gte', programmeId: programme.id, fieldKey: 'employees', operator: 'gte', value: 10, label: 'Min emp', isRequired: true },
      ],
      answers: makeAnswers({ companyAgeYears: 1, employees: 2 }),
      config: baseConfig,
    });
    expect(gteFailRes.ruleBreakdown.find((b) => b.ruleId === 'r-age-gte')?.status).toBe('FAIL');
    expect(gteFailRes.ruleBreakdown.find((b) => b.ruleId === 'r-emp-gte')?.status).toBe('FAIL');

    // All UNKNOWN branches (empty/null answers)
    const unknownAnswersRes = evaluateProgrammeEligibility({
      programme,
      rules: fullRules,
      answers: makeAnswers({
        countryCode: '',
        regionCode: '',
        companyAgeYears: null,
        employees: null,
        financingPurpose: '',
        requestedAmount: null,
        requestedCurrency: '',
        termMonths: null,
        exportSharePct: null,
        isWomanLed: null,
        isViableOrPositiveCashflow: null,
        sector: '',
      }),
      config: baseConfig,
    });
    expect(unknownAnswersRes.outcome).toBe('Further Information Required');
    expect(unknownAnswersRes.ruleBreakdown.every((b) => b.status === 'UNKNOWN')).toBe(true);

    // Requested amount UNKNOWN cases: missing/invalid currency, and currency mismatch (no automatic FX)
    const amountUnknowns = evaluateProgrammeEligibility({
      programme: makeProgramme(),
      rules: [
        { id: 'r-amt-eur', programmeId: 'prog-fr-1', fieldKey: 'requested_amount', operator: 'between', value: [10_000, 500_000], currency: 'EUR', label: 'Amt EUR', isRequired: true },
      ],
      answers: makeAnswers({ requestedAmount: 100_000, requestedCurrency: 'BAD1' }),
      config: baseConfig,
    });
    expect(amountUnknowns.ruleBreakdown.find((b) => b.ruleId === 'r-amt-eur')?.detail).toContain('not selected');

    const amountMismatch = evaluateProgrammeEligibility({
      programme: makeProgramme(),
      rules: [
        { id: 'r-amt-eur', programmeId: 'prog-fr-1', fieldKey: 'requested_amount', operator: 'between', value: [10_000, 500_000], currency: 'EUR', label: 'Amt EUR', isRequired: true },
      ],
      answers: makeAnswers({ requestedAmount: 100_000, requestedCurrency: 'CHF' }),
      config: baseConfig,
    });
    expect(amountMismatch.ruleBreakdown.find((b) => b.ruleId === 'r-amt-eur')?.detail).toContain('No automatic FX');

    // Unsupported operators & default fieldKey -> UNKNOWN fallbacks in evaluateSingleRule
    const fallbackOpRules: ProgrammeRule[] = [
      { id: 'u1', programmeId: 'prog-fr-1', fieldKey: 'region', operator: 'not_in', value: ['X'], label: 'u1', isRequired: false },
      { id: 'u2', programmeId: 'prog-fr-1', fieldKey: 'company_size', operator: 'eq', value: 'small', label: 'u2', isRequired: false },
      { id: 'u3', programmeId: 'prog-fr-1', fieldKey: 'company_age_years', operator: 'eq', value: 4, label: 'u3', isRequired: false },
      { id: 'u4', programmeId: 'prog-fr-1', fieldKey: 'employees', operator: 'eq', value: 25, label: 'u4', isRequired: false },
      { id: 'u5', programmeId: 'prog-fr-1', fieldKey: 'financing_purpose', operator: 'eq', value: 'eq', label: 'u5', isRequired: false },
      { id: 'u6', programmeId: 'prog-fr-1', fieldKey: 'requested_amount', operator: 'lte', value: 500_000, label: 'u6', isRequired: false },
      { id: 'u7', programmeId: 'prog-fr-1', fieldKey: 'term_months', operator: 'gte', value: 12, label: 'u7', isRequired: false },
      { id: 'u8', programmeId: 'prog-fr-1', fieldKey: 'export_share_pct', operator: 'lte', value: 50, label: 'u8', isRequired: false },
      { id: 'u9', programmeId: 'prog-fr-1', fieldKey: 'sector', operator: 'eq', value: 'mfg', label: 'u9', isRequired: false },
      { id: 'u10', programmeId: 'prog-fr-1', fieldKey: 'startup_stage', operator: 'bool_true', value: true, label: 'u10', isRequired: false },
    ];
    const opFallbackRes = evaluateProgrammeEligibility({
      programme: makeProgramme(),
      rules: [
        ...fallbackOpRules,
        // Empty rule value exercises normalizeText falsy fallback
        { id: 'u-empty-reg', programmeId: 'prog-fr-1', fieldKey: 'region', operator: 'eq', value: '', label: 'Empty reg', isRequired: false },
      ],
      answers: makeAnswers({ regionCode: 'IDF' }),
      config: baseConfig,
    });
    for (const r of fallbackOpRules) {
      expect(opFallbackRes.ruleBreakdown.find((b) => b.ruleId === r.id)?.status).toBe('UNKNOWN');
    }
    expect(opFallbackRes.ruleBreakdown.find((b) => b.ruleId === 'u-empty-reg')?.status).toBe('FAIL');
  });

  it('handles Swiss canton routing, Belgian regional routing, unavailable statuses, and curator confirmation', () => {
    // Swiss canton routing across all 4 cooperative mappings + SAFFA + missing canton
    const chCantonProg = makeProgramme({
      id: 'prog-ch-canton-sme',
      institutionId: 'inst-ch-bg-mitte',
      countryCode: 'CH',
      regionIds: ['reg-ch-BE', 'reg-ch-ZH', 'reg-ch-VD', 'reg-ch-TI'],
    });
    expect(
      evaluateProgrammeEligibility({
        programme: chCantonProg,
        rules: [],
        answers: makeAnswers({ countryCode: 'CH', regionCode: 'BE', isWomanLed: true }),
        config: baseConfig,
      }).routingNote
    ).toContain('BG Mitte (plus SAFFA');

    expect(
      evaluateProgrammeEligibility({
        programme: chCantonProg,
        rules: [],
        answers: makeAnswers({ countryCode: 'CH', regionCode: 'ZH', isWomanLed: false }),
        config: baseConfig,
      }).routingNote
    ).toContain('BG Ost-Süd');

    expect(
      evaluateProgrammeEligibility({
        programme: chCantonProg,
        rules: [],
        answers: makeAnswers({ countryCode: 'CH', regionCode: 'VD', isWomanLed: false }),
        config: baseConfig,
      }).routingNote
    ).toContain('Cautionnement Romand');

    expect(
      evaluateProgrammeEligibility({
        programme: chCantonProg,
        rules: [],
        answers: makeAnswers({ countryCode: 'CH', regionCode: 'TI', isWomanLed: false }),
        config: baseConfig,
      }).routingNote
    ).toContain('inst-ch-custom-ticino');

    // Missing Swiss canton
    const chNoRegion = evaluateProgrammeEligibility({
      programme: chCantonProg,
      rules: [],
      answers: makeAnswers({ countryCode: 'CH', regionCode: '' }),
      config: baseConfig,
    });
    expect(chNoRegion.routingNote).toContain('Select your Swiss canton');
    expect(chNoRegion.ruleBreakdown.find((b) => b.ruleId === 'region-routing')?.status).toBe('UNKNOWN');

    // SAFFA routing (women-led true & false)
    const saffaProg = makeProgramme({ id: 'prog-ch-saffa', countryCode: 'CH', regionIds: [] });
    expect(
      evaluateProgrammeEligibility({
        programme: saffaProg,
        rules: [],
        answers: makeAnswers({ countryCode: 'CH', regionCode: 'BE', isWomanLed: true }),
        config: baseConfig,
      }).routingNote
    ).toContain('nationwide Swiss coverage');
    expect(
      evaluateProgrammeEligibility({
        programme: saffaProg,
        rules: [],
        answers: makeAnswers({ countryCode: 'CH', regionCode: 'BE', isWomanLed: false }),
        config: baseConfig,
      }).routingNote
    ).toContain('women-owned/led');

    // CH nationwide programme without regionIds & without regionCode -> no routingNote
    expect(
      evaluateProgrammeEligibility({
        programme: saffaProg,
        rules: [],
        answers: makeAnswers({ countryCode: 'CH', regionCode: '' }),
        config: baseConfig,
      }).routingNote
    ).toBeUndefined();

    // CH other programme with regionCode set -> neither prog-ch-canton-sme nor prog-ch-saffa
    expect(
      evaluateProgrammeEligibility({
        programme: makeProgramme({ id: 'prog-ch-other', countryCode: 'CH', regionIds: [] }),
        rules: [],
        answers: makeAnswers({ countryCode: 'CH', regionCode: 'BE' }),
        config: baseConfig,
      }).routingNote
    ).toBeUndefined();

    // Belgian regional routing: missing, VLA, WAL, BRU, mismatch
    const beFlanders = makeProgramme({
      id: 'prog-be-pmv',
      countryCode: 'BE',
      regionIds: ['reg-be-flanders'],
    });
    const beWallonia = makeProgramme({
      id: 'prog-be-we',
      countryCode: 'BE',
      regionIds: ['reg-be-wallonia'],
    });
    const beBrussels = makeProgramme({
      id: 'prog-be-bru',
      countryCode: 'BE',
      regionIds: ['reg-be-brussels'],
    });
    expect(
      evaluateProgrammeEligibility({
        programme: beFlanders,
        rules: [],
        answers: makeAnswers({ countryCode: 'BE', regionCode: '' }),
        config: baseConfig,
      }).routingNote
    ).toContain('Select Belgian region');
    expect(
      evaluateProgrammeEligibility({
        programme: beFlanders,
        rules: [],
        answers: makeAnswers({ countryCode: 'BE', regionCode: 'VLA' }),
        config: baseConfig,
      }).ruleBreakdown.find((b) => b.ruleId === 'region-routing')?.status
    ).toBe('PASS');
    expect(
      evaluateProgrammeEligibility({
        programme: beWallonia,
        rules: [],
        answers: makeAnswers({ countryCode: 'BE', regionCode: 'WAL' }),
        config: baseConfig,
      }).ruleBreakdown.find((b) => b.ruleId === 'region-routing')?.status
    ).toBe('PASS');
    expect(
      evaluateProgrammeEligibility({
        programme: beBrussels,
        rules: [],
        answers: makeAnswers({ countryCode: 'BE', regionCode: 'BRU' }),
        config: baseConfig,
      }).ruleBreakdown.find((b) => b.ruleId === 'region-routing')?.status
    ).toBe('PASS');
    const beMismatch = evaluateProgrammeEligibility({
      programme: beFlanders,
      rules: [],
      answers: makeAnswers({ countryCode: 'BE', regionCode: 'WAL' }),
      config: baseConfig,
    });
    expect(beMismatch.routingNote).toContain('different Belgian region');
    expect(beMismatch.ruleBreakdown.find((b) => b.ruleId === 'region-routing')?.status).toBe('FAIL');

    const beBruMismatch = evaluateProgrammeEligibility({
      programme: beFlanders,
      rules: [],
      answers: makeAnswers({ countryCode: 'BE', regionCode: 'BRU' }),
      config: baseConfig,
    });
    expect(beBruMismatch.routingNote).toContain('different Belgian region');
    expect(beBruMismatch.ruleBreakdown.find((b) => b.ruleId === 'region-routing')?.status).toBe('FAIL');

    // Unavailable status (with and without institution)
    const closedRes = evaluateProgrammeEligibility({
      programme: makeProgramme({ status: 'closed' }),
      institution: makeInstitution(),
      rules: [],
      answers: makeAnswers(),
      config: baseConfig,
    });
    expect(closedRes.outcome).toBe('Not Currently Available');
    expect(closedRes.institutionName).toBe('Bpifrance');

    const pausedNoInst = evaluateProgrammeEligibility({
      programme: makeProgramme({ status: 'paused' }),
      rules: [],
      answers: makeAnswers(),
      config: baseConfig,
    });
    expect(pausedNoInst.outcome).toBe('Not Currently Available');
    expect(pausedNoInst.institutionName).toBe('inst-fr-bpi');

    // requires_confirmation status adds curator-verification check
    const reqConf = evaluateProgrammeEligibility({
      programme: makeProgramme({ status: 'requires_confirmation' }),
      rules: [{ id: 'r1', programmeId: 'prog-fr-1', fieldKey: 'profitable_or_viable', operator: 'bool_true', value: true, label: 'Viable', isRequired: true }],
      answers: makeAnswers(),
      config: baseConfig,
    });
    expect(reqConf.outcome).toBe('Further Information Required');
    expect(reqConf.ruleBreakdown.some((b) => b.ruleId === 'curator-verification')).toBe(true);

    // runGuidedEligibilityAssessment filters demo programmes and associates rules by programmeId
    const progs = [makeProgramme({ id: 'p-real', isDemo: false }), makeProgramme({ id: 'p-demo', isDemo: true })];
    const guidedRules: ProgrammeRule[] = [
      { id: 'gr-1', programmeId: 'p-real', fieldKey: 'profitable_or_viable', operator: 'bool_true', value: true, label: 'Viable', isRequired: true },
      { id: 'gr-2', programmeId: 'p-demo', fieldKey: 'profitable_or_viable', operator: 'bool_true', value: true, label: 'Viable Demo', isRequired: true },
    ];
    const withoutDemo = runGuidedEligibilityAssessment({
      programmes: progs,
      institutions: [makeInstitution()],
      rules: guidedRules,
      answers: makeAnswers(),
      config: baseConfig,
      includeDemo: false,
    });
    expect(withoutDemo).toHaveLength(1);
    expect(withoutDemo[0].programmeId).toBe('p-real');
    expect(withoutDemo[0].outcome).toBe('Potential Match');

    const withDemo = runGuidedEligibilityAssessment({
      programmes: progs,
      institutions: [makeInstitution()],
      rules: guidedRules,
      answers: makeAnswers(),
      config: baseConfig,
      includeDemo: true,
    });
    expect(withDemo).toHaveLength(2);
  });

  it('calculates principal-based and loss-based guarantee exposure with validation and FX guardrails', () => {
    // Validation errors
    const invalidAll = calculateGuaranteeExposure({
      currency: '',
      mode: 'loss_based',
      requestedLoanAmount: Number.NaN,
      guaranteePct: 120,
      capAmount: -50,
      recoveryAmount: Number.NaN,
    });
    expect(invalidAll.valid).toBe(false);
    expect(invalidAll.errors.length).toBeGreaterThanOrEqual(5);
    expect(invalidAll.requestedLoanAmount).toBe(0);
    expect(invalidAll.recoveryAmount).toBe(0);

    // Recovery exceeding loan amount
    const recTooHigh = calculateGuaranteeExposure({
      currency: 'EUR',
      mode: 'loss_based',
      requestedLoanAmount: 100_000,
      guaranteePct: 70,
      capAmount: null,
      recoveryAmount: 150_000,
    });
    expect(recTooHigh.valid).toBe(false);
    expect(recTooHigh.errors[0]).toContain('cannot exceed');

    // Currency mismatch without explicitFxRate -> blocked
    const fxBlocked = calculateGuaranteeExposure({
      currency: 'CHF',
      mode: 'principal_based',
      requestedLoanAmount: 500_000,
      guaranteePct: 70,
      capAmount: 300_000,
      capCurrency: 'EUR',
    });
    expect(fxBlocked.valid).toBe(false);
    expect(fxBlocked.currencyMismatchWarning).toContain('no automatic FX');

    // Currency mismatch WITH explicitFxRate -> cap converted cleanly & applied
    const fxExplicit = calculateGuaranteeExposure({
      currency: 'CHF',
      mode: 'principal_based',
      requestedLoanAmount: 500_000,
      guaranteePct: 80, // raw = 400,000
      capAmount: 300_000,
      capCurrency: 'EUR',
      explicitFxRate: 0.95, // effective cap = 285,000 CHF
    });
    expect(fxExplicit.valid).toBe(true);
    expect(fxExplicit.capApplied).toBe(true);
    expect(fxExplicit.effectiveCapInLoanCurrency).toBe(285_000);
    expect(fxExplicit.effectiveCoveredAmount).toBe(285_000);
    expect(fxExplicit.uncoveredExposure).toBe(215_000);
    expect(fxExplicit.effectiveCoveragePct).toBe(57);

    // Principal-based without cap + loan = 0 edge
    const principalNoCap = calculateGuaranteeExposure({
      currency: 'EUR',
      mode: 'principal_based',
      requestedLoanAmount: 200_000,
      guaranteePct: 60,
      capAmount: null,
    });
    expect(principalNoCap.valid).toBe(true);
    expect(principalNoCap.effectiveCoveredAmount).toBe(120_000);
    expect(principalNoCap.capApplied).toBe(false);

    const principalZeroLoan = calculateGuaranteeExposure({
      currency: 'EUR',
      mode: 'principal_based',
      requestedLoanAmount: 0,
      guaranteePct: 60,
      capAmount: null,
    });
    expect(principalZeroLoan.valid).toBe(true);
    expect(principalZeroLoan.effectiveCoveragePct).toBe(0);

    // Loss-based with recovery and cap applied
    const lossCapped = calculateGuaranteeExposure({
      currency: 'EUR',
      mode: 'loss_based',
      requestedLoanAmount: 1_000_000,
      guaranteePct: 80,
      capAmount: 500_000,
      recoveryAmount: 200_000, // netLoss = 800,000 -> raw = 640,000 -> capped at 500,000
    });
    expect(lossCapped.valid).toBe(true);
    expect(lossCapped.capApplied).toBe(true);
    expect(lossCapped.netLossBeforeGuarantee).toBe(800_000);
    expect(lossCapped.effectiveCoveredAmount).toBe(500_000);
    expect(lossCapped.lenderResidualLoss).toBe(300_000);

    // Loss-based without cap, omitted recoveryAmount (defaults to 0), loan = 0
    const lossZeroLoan = calculateGuaranteeExposure({
      currency: 'EUR',
      mode: 'loss_based',
      requestedLoanAmount: 0,
      guaranteePct: 50,
      capAmount: null,
    });
    expect(lossZeroLoan.valid).toBe(true);
    expect(lossZeroLoan.effectiveCoveragePct).toBe(0);
    expect(lossZeroLoan.recoveryAmount).toBe(0);
  });

  it('matches trade credit protection products across filters, availability, and demo toggles', () => {
    const providers: InsuranceProvider[] = [
      {
        id: 'prov-atradius',
        name: 'Atradius',
        providerKind: 'trade_credit_insurer',
        officialDomain: 'atradius.com',
        officialUrl: 'https://atradius.com',
        countryAvailability: { FR: 'verified' },
        verificationStatus: 'verified',
        lastVerifiedAt: '2026-11-01',
        notes: '',
        isDemo: false,
      },
      {
        id: 'prov-demo',
        name: 'Demo Insurer',
        providerKind: 'demo_insurer',
        officialDomain: 'demo.test',
        officialUrl: 'https://demo.test',
        countryAvailability: {},
        verificationStatus: 'requires_confirmation',
        lastVerifiedAt: null,
        notes: '',
        isDemo: true,
      },
    ];

    const baseProd: InsuranceProduct = {
      id: 'ip-1',
      providerId: 'prov-atradius',
      name: 'Whole Turnover TCI',
      productType: 'whole_turnover_tci',
      categoryGroup: 'trade_credit',
      supportedCountries: ['FR', 'BE'],
      coversDomestic: true,
      coversExport: true,
      minTurnoverCurrency: 'EUR',
      minAnnualTurnover: 1_000_000,
      summary: 'TCI',
      officialSourceUrl: 'https://atradius.com/tci',
      lastVerifiedAt: '2026-11-01',
      status: 'active',
      isDemo: false,
    };

    const products: InsuranceProduct[] = [
      baseProd,
      { ...baseProd, id: 'ip-biz', categoryGroup: 'business_insurance' },
      { ...baseProd, id: 'ip-demo', providerId: 'prov-missing', isDemo: true, officialSourceUrl: null, lastVerifiedAt: null, supportedCountries: [] },
      { ...baseProd, id: 'ip-closed', status: 'closed' },
      { ...baseProd, id: 'ip-unverified', officialSourceUrl: null },
      { ...baseProd, id: 'ip-export-only', coversDomestic: false, coversExport: true },
      { ...baseProd, id: 'ip-dom-only', coversDomestic: true, coversExport: false },
      { ...baseProd, id: 'ip-neither', coversDomestic: false, coversExport: false },
      { ...baseProd, id: 'ip-nl-only', supportedCountries: ['NL'] },
    ];

    // Domestic need, FR, EUR 2M, exclude demo -> ip-1 + ip-dom-only
    const domRes = matchTradeProtectionProducts({
      products,
      providers,
      protectionNeed: 'domestic',
      countryCode: 'FR',
      annualTurnover: 2_000_000,
      turnoverCurrency: 'EUR',
      includeDemo: false,
    });
    expect(domRes.matchedProducts.map((p) => p.id)).toEqual(['ip-1', 'ip-dom-only']);
    expect(domRes.matchedProducts[0].providerName).toBe('Atradius');
    expect(domRes.matchedProducts[0].providerAvailability).toBe('verified');
    expect(domRes.unverifiedProviders.map((p) => p.id)).toEqual(['prov-atradius']);

    // Export need, turnover below minAnnualTurnover -> excluded when currency matches
    const belowMin = matchTradeProtectionProducts({
      products,
      providers,
      protectionNeed: 'export',
      countryCode: 'FR',
      annualTurnover: 500_000,
      turnoverCurrency: 'EUR',
      includeDemo: false,
    });
    expect(belowMin.matchedProducts).toEqual([]);

    // Both need + includeDemo + unknown provider fallback + country without explicit availability
    const bothDemo = matchTradeProtectionProducts({
      products,
      providers,
      protectionNeed: 'both',
      countryCode: 'BE',
      annualTurnover: 2_000_000,
      turnoverCurrency: 'EUR',
      includeDemo: true,
    });
    const demoMatch = bothDemo.matchedProducts.find((p) => p.id === 'ip-demo');
    expect(demoMatch?.providerName).toBe('prov-missing');
    expect(demoMatch?.providerAvailability).toBe('requires_confirmation');
    expect(bothDemo.matchedProducts.some((p) => p.id === 'ip-neither')).toBe(false);
  });

  it('parses JSON and CSV programme import batches with validation, quoted CSV escaping, and defaults', () => {
    const validInsts = new Set(['inst-fr-bpi', 'inst-ch-bg-mitte']);
    const countries: GuaranteeCountry[] = [];

    // Empty input
    expect(parseProgrammeImportBatch({ rawText: '   ', format: 'json', validInstitutionIds: validInsts, countries })).toEqual([]);

    // JSON errors: non-array, SyntaxError, and non-Error throw fallback
    expect(
      parseProgrammeImportBatch({ rawText: '{"a":1}', format: 'json', validInstitutionIds: validInsts, countries })[0].errors[0]
    ).toContain('must be an array');
    expect(
      parseProgrammeImportBatch({ rawText: '{invalid', format: 'json', validInstitutionIds: validInsts, countries })[0].errors[0]
    ).toContain('Invalid JSON syntax');
    vi.spyOn(JSON, 'parse').mockImplementationOnce(() => {
      throw 'raw-non-error';
    });
    expect(
      parseProgrammeImportBatch({ rawText: '[]', format: 'json', validInstitutionIds: validInsts, countries })[0].errors[0]
    ).toBe('Invalid JSON syntax: parse error');

    // JSON mixed valid (full + minimal defaults + pipe regionIds) and invalid rows
    const jsonRows = parseProgrammeImportBatch({
      rawText: JSON.stringify([
        {
          id: 'prog-custom-1',
          name: 'Full Active Programme',
          countryCode: 'FR',
          institutionId: 'inst-fr-bpi',
          regionIds: ['reg-fr-idf'],
          summary: 'Full summary',
          instrumentType: 'working_capital_guarantee',
          status: 'active',
          coveragePctMin: 50,
          coveragePctMax: 80,
          coverageBasis: 'principal_based',
          capAmount: 1000000,
          minLoanAmount: 50000,
          maxLoanAmount: 2000000,
          currency: 'EUR',
          feeDescription: '1% annual',
          feeRatePct: 1,
          maxTermMonths: 60,
          deadlineDate: '2027-12-31',
          officialSourceUrl: 'https://bpifrance.fr/prog',
          lastVerifiedAt: '2026-11-16',
          verifiedBy: 'Curator',
          curatorNotes: 'Verified note',
        },
        {
          name: 'Minimal Defaults Programme',
          countryCode: 'CH',
          institutionId: 'inst-ch-bg-mitte',
          regionIds: 'reg-ch-BE | reg-ch-ZH',
        },
        {
          name: '',
          countryCode: 'ZZ',
          institutionId: 'unknown-inst',
          status: 'active',
          coverageBasis: 'bogus_basis',
          currency: 'BAD1',
          coveragePctMin: 120,
          coveragePctMax: 110,
          capAmount: -10,
          feeRatePct: 'not-a-num',
        },
        {
          name: 'Invalid Status + Min > Max',
          countryCode: 'FR',
          institutionId: 'inst-fr-bpi',
          status: 'unknown_status',
          coveragePctMin: 80,
          coveragePctMax: 40,
        },
        {},
      ]),
      format: 'json',
      validInstitutionIds: validInsts,
      countries,
    });
    expect(jsonRows).toHaveLength(5);
    expect(jsonRows[4].valid).toBe(false);
    expect(jsonRows[4].errors).toEqual(
      expect.arrayContaining([
        'Missing programme name.',
        'Invalid countryCode "".',
        'Unknown institutionId "".',
      ])
    );
    expect(jsonRows[0].valid).toBe(true);
    expect(jsonRows[0].programme?.regionIds).toEqual(['reg-fr-idf']);
    expect(jsonRows[0].programme?.feeDescription).toBe('1% annual');
    expect(jsonRows[1].valid).toBe(true);
    expect(jsonRows[1].programme?.status).toBe('requires_confirmation');
    expect(jsonRows[1].programme?.regionIds).toEqual(['reg-ch-BE', 'reg-ch-ZH']);
    expect(jsonRows[1].programme?.currency).toBeNull();
    expect(jsonRows[2].valid).toBe(false);
    expect(jsonRows[2].errors).toEqual(
      expect.arrayContaining([
        'Missing programme name.',
        'Invalid countryCode "ZZ".',
        'Unknown institutionId "unknown-inst".',
        'Invalid coverageBasis "bogus_basis".',
        'Invalid ISO currency "BAD1".',
        'coveragePctMin cannot exceed 100.',
        'coveragePctMax cannot exceed 100.',
        'coveragePctMin cannot exceed coveragePctMax.',
        'capAmount must be blank or a non-negative number.',
        'feeRatePct must be blank or a non-negative number.',
        'Active programmes require an officialSourceUrl.',
      ])
    );
    expect(jsonRows[3].valid).toBe(false);
    expect(jsonRows[3].errors).toEqual(
      expect.arrayContaining(['Invalid status "unknown_status".', 'coveragePctMin cannot exceed coveragePctMax.'])
    );

    // CSV header-only error
    expect(
      parseProgrammeImportBatch({
        rawText: 'name,countryCode,institutionId',
        format: 'csv',
        validInstitutionIds: validInsts,
        countries,
      })[0].errors[0]
    ).toContain('header row and at least one data row');

    // CSV with quoted fields containing commas & escaped double quotes, plus trailing missing column
    const csvText = [
      'name,countryCode,institutionId,status,coverageBasis,currency,officialSourceUrl,regionIds,extraCol',
      '"SME ""Prime"" Guarantee, Tier 1",FR,inst-fr-bpi,active,principal_based,EUR,https://bpifrance.fr/p1,"reg-fr-1 | reg-fr-2"',
      'Simple Row,CH,inst-ch-bg-mitte,requires_confirmation,loss_percent,CHF,,',
    ].join('\r\n');
    const csvRows = parseProgrammeImportBatch({
      rawText: csvText,
      format: 'csv',
      validInstitutionIds: validInsts,
      countries,
    });
    expect(csvRows).toHaveLength(2);
    expect(csvRows[0].valid).toBe(true);
    expect(csvRows[0].programme?.name).toBe('SME "Prime" Guarantee, Tier 1');
    expect(csvRows[0].programme?.regionIds).toEqual(['reg-fr-1', 'reg-fr-2']);
    expect(csvRows[1].valid).toBe(true);
    expect(csvRows[1].programme?.regionIds).toEqual([]);
  });
});
