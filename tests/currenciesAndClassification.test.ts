import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatIntlCurrency,
  isValidCurrencyCode,
} from '../src/utils/currencies.ts';
import { formatCompactMoney, formatMoney } from '../src/utils/localization.ts';
import { classifyCompanySize } from '../src/services/companyClassification.ts';

test('ISO 4217 validation accepts 3-letter codes and rejects malformed values', () => {
  assert.equal(isValidCurrencyCode('CHF'), true);
  assert.equal(isValidCurrencyCode('EUR'), true);
  assert.equal(isValidCurrencyCode('TND'), true);
  assert.equal(isValidCurrencyCode('usd'), true);

  assert.equal(isValidCurrencyCode(''), false);
  assert.equal(isValidCurrencyCode(null), false);
  assert.equal(isValidCurrencyCode(undefined), false);
  assert.equal(isValidCurrencyCode('EURO'), false);
  assert.equal(isValidCurrencyCode('US'), false);
  assert.equal(isValidCurrencyCode('123'), false);
});

test('formatIntlCurrency returns em-dash without defaulting to CHF/USD when currency is missing', () => {
  assert.equal(formatIntlCurrency(100_000, null), '—');
  assert.equal(formatIntlCurrency(100_000, undefined), '—');
  assert.equal(formatIntlCurrency(100_000, ''), '—');
  assert.equal(formatIntlCurrency(100_000, 'INVALID'), '—');

  assert.equal(formatIntlCurrency(Number.NaN, 'EUR'), 'EUR —');
  const formattedEur = formatIntlCurrency(250_000, 'EUR', 0, 'en-US');
  assert.match(formattedEur, /250,000/);
  assert.match(formattedEur, /EUR/);
});

test('formatIntlCurrency, formatMoney, and formatCompactMoney display explicit ISO 4217 codes instead of ambiguous $ symbols', () => {
  const sgd = formatIntlCurrency(500_000, 'SGD', 0, 'en-SG');
  assert.match(sgd, /\bSGD\b/, `Expected explicit SGD code, got: ${sgd}`);
  assert.doesNotMatch(sgd, /^\$/, `Must not render bare $ for SGD: ${sgd}`);

  const cad = formatMoney(250_000, 'CAD', 'en-CA', 0);
  assert.match(cad, /\bCAD\b/, `Expected explicit CAD code, got: ${cad}`);

  const compactSgd = formatCompactMoney(500_000, 'SGD', 'en-SG');
  assert.match(compactSgd, /\bSGD\b/, `Expected explicit SGD code in compact format, got: ${compactSgd}`);
});

test('classifyCompanySize accurately assigns micro, small, medium, and large EU SME tiers', () => {
  const micro = classifyCompanySize({
    employeeCount: 6,
    annualTurnover: 1_200_000,
    balanceSheetTotal: 900_000,
  });
  assert.equal(micro.size, 'micro');
  assert.equal(micro.ambiguousFlag, false);
  assert.equal(micro.status, 'confirmed');

  const small = classifyCompanySize({
    employeeCount: 30,
    annualTurnover: 7_500_000,
    balanceSheetTotal: 6_000_000,
  });
  assert.equal(small.size, 'small');
  assert.equal(small.ambiguousFlag, false);

  const medium = classifyCompanySize({
    employeeCount: 150,
    annualTurnover: 35_000_000,
    balanceSheetTotal: 25_000_000,
  });
  assert.equal(medium.size, 'medium');
  assert.equal(medium.ambiguousFlag, false);

  const large = classifyCompanySize({
    employeeCount: 400,
    annualTurnover: 80_000_000,
    balanceSheetTotal: 65_000_000,
  });
  assert.equal(large.size, 'large');
  assert.equal(large.ambiguousFlag, false);
});

test('classifyCompanySize flags ambiguity when headcount and financial bands diverge', () => {
  const divergent = classifyCompanySize({
    employeeCount: 8,
    annualTurnover: 25_000_000,
    balanceSheetTotal: 25_000_000,
  });
  assert.equal(divergent.size, 'medium');
  assert.equal(divergent.ambiguousFlag, true);
  assert.equal(divergent.status, 'ambiguous_review_required');
  assert.equal(divergent.employeeBand, 'micro');
  assert.equal(divergent.financialBand, 'medium');
});

test('classifyCompanySize flags completeness review when financial metrics are missing', () => {
  const missingFin = classifyCompanySize({
    employeeCount: 20,
    annualTurnover: null,
    balanceSheetTotal: null,
  });
  assert.equal(missingFin.size, 'small');
  assert.equal(missingFin.ambiguousFlag, true);
  assert.equal(missingFin.status, 'ambiguous_review_required');
});
