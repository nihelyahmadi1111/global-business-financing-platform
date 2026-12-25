import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultRiskProfiles,
  evaluateInstitutionSpecificRisk,
} from '../src/services/riskEngine.ts';
import {
  calculateGuaranteeExposure,
  deriveCompanySizeFromAnswers,
  isProgrammeStale,
  isProgrammeVerified,
} from '../src/services/guaranteeEngine.ts';
import {
  DEFAULT_SCORING_WEIGHTS,
  normalizeWeights,
  scoreCountriesForAssessment,
} from '../src/services/expansionEngine.ts';

test('Commercial bank risk methodology applies distinct size-specific quantitative/qualitative weights', () => {
  const profiles = createDefaultRiskProfiles();
  const commercial = profiles.find((p) => p.institutionType === 'commercial_bank');
  assert.ok(commercial, 'Commercial bank profile must exist');

  assert.deepEqual(commercial.quantQualWeightsBySize.micro, { quantitativePct: 30, qualitativePct: 70 });
  assert.deepEqual(commercial.quantQualWeightsBySize.large, { quantitativePct: 70, qualitativePct: 30 });
});

test('Factoring evaluation triggers mandatory manual fraud warning on duplicate invoice alert', () => {
  const profiles = createDefaultRiskProfiles();
  const factoringProfile = profiles.find((p) => p.institutionType === 'factoring');
  assert.ok(factoringProfile, 'Factoring profile must exist');

  const evaluation = evaluateInstitutionSpecificRisk({
    company: {
      id: 'cmp-test',
      organizationId: 'org-test',
      legalName: 'Test Logistics SA',
      companySize: 'small',
    } as unknown as Parameters<typeof evaluateInstitutionSpecificRisk>[0]['company'],
    application: {
      id: 'app-test',
      companyId: 'cmp-test',
      factoringDetails: {
        duplicateInvoiceAlert: true,
        topDebtorConcentrationPct: 55,
      },
    } as unknown as Parameters<typeof evaluateInstitutionSpecificRisk>[0]['application'],
    institutionOrgId: 'org-factor',
    institutionOrgName: 'Demo Factoring SA',
    institutionType: 'factoring',
    profile: factoringProfile,
    financialSummary: null,
    evaluatorName: 'Analyst Demo',
    evaluatorRole: 'credit_analyst',
    qualitativeScores: {},
  });

  assert.ok(
    evaluation.thresholdWarnings.some((w) => /duplicate invoice/i.test(w)),
    'Duplicate invoice alert must produce a threshold warning'
  );
  assert.equal(evaluation.isIllustrativeDemo, true);
});

test('Guarantee eligibility refuses silent FX comparison for non-EUR turnover', () => {
  const config = {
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
  } as Parameters<typeof deriveCompanySizeFromAnswers>[1];

  const nonEurMicro = deriveCompanySizeFromAnswers(
    {
      employees: 5,
      annualTurnover: 999_000_000,
      turnoverCurrency: 'TND',
      balanceSheetTotal: 999_000_000,
    } as Parameters<typeof deriveCompanySizeFromAnswers>[0],
    config
  );
  // Because turnover is in TND rather than EUR, engine does not silently convert to EUR and classifies by headcount only.
  assert.equal(nonEurMicro, 'micro');

  const eurLarge = deriveCompanySizeFromAnswers(
    {
      employees: 5,
      annualTurnover: 999_000_000,
      turnoverCurrency: 'EUR',
      balanceSheetTotal: 999_000_000,
    } as Parameters<typeof deriveCompanySizeFromAnswers>[0],
    config
  );
  assert.equal(eurLarge, 'large');
});

test('isProgrammeVerified and isProgrammeStale enforce non-demo status, official URL, and freshness window', () => {
  const freshDate = new Date(Date.now() - 5 * 86_400_000).toISOString();
  const staleDate = new Date(Date.now() - 120 * 86_400_000).toISOString();

  const verifiedProgramme = {
    isDemo: false,
    status: 'active',
    lastVerifiedAt: freshDate,
    officialSourceUrl: 'https://example.gov/guarantee-programme',
  } as Parameters<typeof isProgrammeVerified>[0];

  const missingUrl = { ...verifiedProgramme, officialSourceUrl: '' };
  const demoProgramme = { ...verifiedProgramme, isDemo: true };
  const staleProgramme = { ...verifiedProgramme, lastVerifiedAt: staleDate };

  assert.equal(isProgrammeVerified(verifiedProgramme), true);
  assert.equal(isProgrammeVerified(missingUrl), false);
  assert.equal(isProgrammeVerified(demoProgramme), false);

  assert.equal(isProgrammeStale(verifiedProgramme, 90), false);
  assert.equal(isProgrammeStale(staleProgramme, 90), true);
});

test('normalizeWeights sums positive weights to 100 and falls back on all-zero input', () => {
  const normalized = normalizeWeights({
    industryEcosystemPct: 2,
    marketPotentialPct: 2,
    taxationAndIncentivesPct: 2,
    operatingCostsPct: 2,
    regulatoryAccessibilityPct: 1,
    infrastructurePct: 1,
  });
  const total = Object.values(normalized).reduce((acc, v) => acc + v, 0);
  assert.equal(Math.round(total * 10) / 10, 100);

  const fallback = normalizeWeights({
    industryEcosystemPct: 0,
    marketPotentialPct: 0,
    taxationAndIncentivesPct: 0,
    operatingCostsPct: 0,
    regulatoryAccessibilityPct: 0,
    infrastructurePct: 0,
  });
  assert.deepEqual(fallback, DEFAULT_SCORING_WEIGHTS);
});

test('scoreCountriesForAssessment returns deterministically ranked results with contiguous ranks', () => {
  const results = scoreCountriesForAssessment({
    industryId: 'fintech',
    preferredRegion: 'Any',
    targetMarket: 'Domestic',
    workforceImportance: 'Medium',
    taxIncentiveImportance: 'High',
    operatingCostImportance: 'High',
  } as unknown as Parameters<typeof scoreCountriesForAssessment>[0]);

  assert.ok(results.length > 0);
  results.forEach((entry, idx) => {
    assert.equal(entry.rank, idx + 1);
    if (idx > 0) {
      assert.ok(results[idx - 1].suitabilityScore >= entry.suitabilityScore);
    }
  });
});

test('calculateGuaranteeExposure blocks silent FX cap mismatch and supports Mode A and Mode B calculations', () => {
  const mismatch = calculateGuaranteeExposure({
    currency: 'CHF',
    mode: 'principal_based',
    requestedLoanAmount: 500_000,
    guaranteePct: 80,
    capAmount: 300_000,
    capCurrency: 'EUR',
  });
  assert.equal(mismatch.valid, false);
  assert.ok(mismatch.currencyMismatchWarning);
  assert.ok(mismatch.errors.some((e) => /currency mismatch/i.test(e)));

  const withExplicitFx = calculateGuaranteeExposure({
    currency: 'CHF',
    mode: 'principal_based',
    requestedLoanAmount: 500_000,
    guaranteePct: 80,
    capAmount: 300_000,
    capCurrency: 'EUR',
    explicitFxRate: 0.95,
  });
  assert.equal(withExplicitFx.valid, true);
  assert.equal(withExplicitFx.capApplied, true);
  assert.equal(withExplicitFx.effectiveCoveredAmount, 285_000);
  assert.equal(withExplicitFx.uncoveredExposure, 215_000);

  const lossBased = calculateGuaranteeExposure({
    currency: 'EUR',
    mode: 'loss_based',
    requestedLoanAmount: 500_000,
    guaranteePct: 70,
    capAmount: null,
    recoveryAmount: 200_000,
  });
  assert.equal(lossBased.valid, true);
  assert.equal(lossBased.netLossBeforeGuarantee, 300_000);
  assert.equal(lossBased.effectiveCoveredAmount, 210_000);
  assert.equal(lossBased.lenderResidualLoss, 90_000);

  const badRecovery = calculateGuaranteeExposure({
    currency: 'EUR',
    mode: 'loss_based',
    requestedLoanAmount: 100_000,
    guaranteePct: 70,
    capAmount: null,
    recoveryAmount: 150_000,
  });
  assert.equal(badRecovery.valid, false);

  const badPct = calculateGuaranteeExposure({
    currency: 'EUR',
    mode: 'principal_based',
    requestedLoanAmount: 100_000,
    guaranteePct: 120,
    capAmount: null,
  });
  assert.equal(badPct.valid, false);
});

test('Credit bureau evaluation remains strictly informational with null overallScore', () => {
  const profiles = createDefaultRiskProfiles();
  const bureauProfile = profiles.find((p) => p.institutionType === 'credit_bureau');
  assert.ok(bureauProfile, 'Credit bureau profile must exist');

  const evalRes = evaluateInstitutionSpecificRisk({
    company: {
      id: 'cmp-bureau',
      organizationId: 'org-bureau',
      legalName: 'Bureau Sample Ltd',
      companySize: 'medium',
    } as unknown as Parameters<typeof evaluateInstitutionSpecificRisk>[0]['company'],
    application: {
      id: 'app-bureau',
      companyId: 'cmp-bureau',
    } as unknown as Parameters<typeof evaluateInstitutionSpecificRisk>[0]['application'],
    institutionOrgId: 'org-cb',
    institutionOrgName: 'Demo Credit Bureau',
    institutionType: 'credit_bureau',
    profile: bureauProfile,
    financialSummary: null,
    evaluatorName: 'Officer Demo',
    evaluatorRole: 'risk_officer',
    qualitativeScores: {},
  });

  assert.equal(evalRes.overallScore, null);
  assert.equal(evalRes.riskClass, 'Informational Only');
});
