import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateFinancialRatios,
  reconcileSourcesUses,
  simulateRepaymentSchedule,
} from '../src/utils/financialCalculations.ts';
import {
  computeDscr,
  computeDebtToEquity,
  computeIrrPct,
  computeNpv,
  computePaybackYears,
} from '../src/services/financialMath.ts';

test('DSCR strictly uses CFADS numerator and never substitutes EBITDA when CFADS is null', () => {
  const ratios = calculateFinancialRatios({
    revenue: 1_000_000,
    ebitda: 400_000,
    currentAssets: 300_000,
    currentLiabilities: 150_000,
    interestBearingDebt: 250_000,
    totalEquity: 500_000,
    cashFlowAvailableForDebtService: null,
    scheduledPrincipalAndInterest: 200_000,
    operatingCashFlow: 320_000,
    currency: 'EUR',
    reportingPeriod: 'FY2026',
  });

  const dscr = ratios.find((r) => r.key === 'dscr');
  assert.ok(dscr, 'DSCR ratio entry must exist');
  assert.equal(dscr.value, null);
  assert.equal(dscr.formatted, 'N/A');
  assert.ok(dscr.warnings.some((w) => /missing cfads/i.test(w)));
});

test('DSCR computes exact CFADS coverage ratio and warns below 1.00x', () => {
  assert.equal(computeDscr(300_000, 200_000), 1.5);
  assert.equal(computeDscr(180_000, 0), null);
  assert.equal(computeDscr(180_000, -50_000), null);

  const weakRatios = calculateFinancialRatios({
    revenue: 1_000_000,
    ebitda: 200_000,
    currentAssets: 250_000,
    currentLiabilities: 200_000,
    interestBearingDebt: 400_000,
    totalEquity: 200_000,
    cashFlowAvailableForDebtService: 160_000,
    scheduledPrincipalAndInterest: 200_000,
    operatingCashFlow: 170_000,
    currency: 'USD',
    reportingPeriod: 'FY2026',
  });

  const dscr = weakRatios.find((r) => r.key === 'dscr');
  assert.ok(dscr);
  assert.equal(dscr.value, 0.8);
  assert.ok(dscr.warnings.some((w) => /below 1\.00x/i.test(w)));
});

test('Debt/Equity uses interest-bearing debt and guards zero or negative equity', () => {
  assert.equal(computeDebtToEquity(250_000, 500_000), 0.5);
  assert.equal(computeDebtToEquity(250_000, 0), null);
  assert.equal(computeDebtToEquity(250_000, -100_000), null);

  const negEquityRatios = calculateFinancialRatios({
    revenue: 500_000,
    ebitda: 50_000,
    currentAssets: 100_000,
    currentLiabilities: 120_000,
    interestBearingDebt: 300_000,
    totalEquity: -50_000,
    cashFlowAvailableForDebtService: 80_000,
    scheduledPrincipalAndInterest: 100_000,
    operatingCashFlow: 90_000,
    currency: 'CHF',
    reportingPeriod: 'FY2026',
  });

  const de = negEquityRatios.find((r) => r.key === 'debtToEquity');
  assert.ok(de);
  assert.equal(de.value, null);
  assert.ok(de.warnings.some((w) => /negative equity/i.test(w)));
});

test('Current Ratio and EBITDA Margin guard non-positive denominators', () => {
  const ratios = calculateFinancialRatios({
    revenue: 0,
    ebitda: 100_000,
    currentAssets: 150_000,
    currentLiabilities: 0,
    interestBearingDebt: 100_000,
    totalEquity: 200_000,
    cashFlowAvailableForDebtService: 100_000,
    scheduledPrincipalAndInterest: 50_000,
    operatingCashFlow: 100_000,
    currency: 'EUR',
    reportingPeriod: 'FY2026',
  });

  const cr = ratios.find((r) => r.key === 'currentRatio');
  const em = ratios.find((r) => r.key === 'ebitdaMarginPct');
  assert.equal(cr?.value, null);
  assert.equal(em?.value, null);
  assert.ok(cr?.warnings.some((w) => /greater than zero/i.test(w)));
  assert.ok(em?.warnings.some((w) => /positive/i.test(w)));
});

test('reconcileSourcesUses flags mismatch delta and missing evidence items', () => {
  const balanced = reconcileSourcesUses(
    [{ id: 's1', label: 'Term Loan', amount: 500_000, evidenceAttached: true }],
    [{ id: 'u1', label: 'Machinery', amount: 500_000, evidenceAttached: true }]
  );
  assert.equal(balanced.isReconciled, true);
  assert.equal(balanced.difference, 0);
  assert.equal(balanced.missingEvidenceItems.length, 0);

  const mismatched = reconcileSourcesUses(
    [{ id: 's1', label: 'Term Loan', amount: 500_000, evidenceAttached: true }],
    [{ id: 'u1', label: 'Machinery', amount: 450_000, evidenceAttached: false }]
  );
  assert.equal(mismatched.isReconciled, false);
  assert.equal(mismatched.difference, 50_000);
  assert.deepEqual(mismatched.missingEvidenceItems, ['Use: Machinery']);
});

test('simulateRepaymentSchedule increases total interest under higher interest rate shock', () => {
  const base = simulateRepaymentSchedule({
    principal: 1_000_000,
    termMonths: 60,
    annualInterestRatePct: 5.0,
    amortizationType: 'annuity',
    gracePeriodMonths: 0,
    paymentFrequency: 'monthly',
    baseAnnualRevenue: 3_000_000,
    revenueGrowthPct: 4,
    operatingMarginPct: 18,
    cfadsConversionRatio: 0.75,
    existingAnnualDebtService: 100_000,
    currency: 'EUR',
  });

  const rateShock = simulateRepaymentSchedule({
    principal: 1_000_000,
    termMonths: 60,
    annualInterestRatePct: 8.0,
    amortizationType: 'annuity',
    gracePeriodMonths: 0,
    paymentFrequency: 'monthly',
    baseAnnualRevenue: 3_000_000,
    revenueGrowthPct: 4,
    operatingMarginPct: 18,
    cfadsConversionRatio: 0.75,
    existingAnnualDebtService: 100_000,
    currency: 'EUR',
  });

  assert.equal(base.schedule.length, 60);
  assert.equal(rateShock.schedule.length, 60);
  assert.ok(rateShock.totalInterest > base.totalInterest);
  assert.ok(base.minDscr !== null && rateShock.minDscr !== null && rateShock.minDscr < base.minDscr);
});

test('reconcileSourcesUses rejects cross-currency mismatch and invalid ISO 4217 codes', () => {
  const crossCurrency = reconcileSourcesUses(
    [{ id: 's1', label: 'Bank Term Loan', amount: 500_000, evidenceAttached: true, currency: 'EUR' }],
    [{ id: 'u1', label: 'Facility Fitout', amount: 500_000, evidenceAttached: true, currency: 'USD' }],
    'EUR'
  );
  assert.equal(crossCurrency.isReconciled, false);
  assert.equal(crossCurrency.currencyMismatch, true);
  assert.ok(crossCurrency.currencyWarnings.some((w) => /cross-currency mismatch/i.test(w)));

  const invalidCurrency = reconcileSourcesUses(
    [{ id: 's1', label: 'Own Funds', amount: 250_000, evidenceAttached: true, currency: 'EURO' }],
    [{ id: 'u1', label: 'Equipment', amount: 250_000, evidenceAttached: true, currency: 'EUR' }]
  );
  assert.equal(invalidCurrency.isReconciled, false);
  assert.equal(invalidCurrency.currencyMismatch, true);
  assert.ok(invalidCurrency.currencyWarnings.some((w) => /invalid iso 4217/i.test(w)));

  const validSameCurrency = reconcileSourcesUses(
    [{ id: 's1', label: 'Own Funds', amount: 250_000, evidenceAttached: true, currency: 'CHF' }],
    [{ id: 'u1', label: 'Equipment', amount: 250_000, evidenceAttached: true, currency: 'chf' }],
    'CHF'
  );
  assert.equal(validSameCurrency.isReconciled, true);
  assert.equal(validSameCurrency.currencyMismatch, false);
  assert.equal(validSameCurrency.currencyWarnings.length, 0);
});

test('NPV, IRR, Payback, and repayment simulation guard invalid boundary inputs', () => {
  assert.equal(computeNpv(100_000, [50_000, 60_000], -99), null);
  assert.equal(computeNpv(100_000, [50_000, 60_000], -120), null);
  const npv = computeNpv(100_000, [60_000, 60_000], 10);
  assert.ok(npv !== null && Number.isFinite(npv));

  assert.equal(computeIrrPct(0, [50_000, 60_000]), null);
  assert.equal(computeIrrPct(100_000, [0, 0]), null);
  assert.equal(computeIrrPct(100_000, [-10_000, -20_000]), null);
  const irr = computeIrrPct(100_000, [60_000, 60_000]);
  assert.ok(irr !== null && irr > 10 && irr < 15);

  assert.equal(computePaybackYears(0, [50_000]), null);
  assert.equal(computePaybackYears(100_000, [30_000, 30_000]), null);
  assert.equal(computePaybackYears(100_000, [40_000, 60_000]), 2);

  const emptySchedule = simulateRepaymentSchedule({
    principal: 0,
    termMonths: 0,
    annualInterestRatePct: 5,
    amortizationType: 'annuity',
    gracePeriodMonths: 0,
    paymentFrequency: 'monthly',
    baseAnnualRevenue: 1_000_000,
    revenueGrowthPct: 0,
    operatingMarginPct: 10,
    cfadsConversionRatio: 0.7,
    existingAnnualDebtService: 0,
    currency: 'EUR',
  });
  assert.equal(emptySchedule.schedule.length, 0);
  assert.equal(emptySchedule.minDscr, null);
  assert.ok(emptySchedule.warnings.length > 0);
});
