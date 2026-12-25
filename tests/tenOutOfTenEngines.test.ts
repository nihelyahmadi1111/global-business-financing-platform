import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateExpressDiagnostic,
  parseAccountingTrialBalance,
  promoteExpressToStatutoryRecord,
} from '../src/services/accountingImportEngine.ts';
import {
  computeIndicativeBaselRwaRelief,
  evaluateMarketplaceLiquidityDensity,
  evaluateRegulatoryFeeGuardrail,
  evaluateSubscriptionEntitlement,
} from '../src/services/commercialGovernanceEngine.ts';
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
} from '../src/services/passportAndLifecycleEngine.ts';
import { calculateGuaranteeExposure } from '../src/services/guaranteeEngine.ts';
import type { GuaranteeProgramme } from '../src/types/guarantees.ts';

test('TC-45: parseAccountingTrialBalance maps French FEC deterministically, flags unmapped accounts, and blocks currency mismatch', () => {
  const fecContent = [
    '# Currency: EUR',
    'CompteNum|CompteLib|Debit|Credit',
    '215000|Installations techniques|600000|0',
    '310000|Stocks matieres|150000|0',
    '411000|Clients|250000|0',
    '512000|Banque|200000|0',
    '101000|Capital social|0|500000',
    '106000|Reserves|0|100000',
    '120000|Resultat exercice|0|120000',
    '164000|Emprunts bancaires|0|300000',
    '401000|Fournisseurs|0|180000',
    '701000|Ventes produits finis|0|2200000',
    '601000|Achats matieres|900000|0',
    '615000|Charges externes|300000|0',
    '641000|Remunerations personnel|600000|0',
    '681000|Dotations amortissements|180000|0',
    '661000|Charges interets|40000|0',
    '695000|Impots benefices|60000|0',
    '899999|Compte hors plan standard|15000|0',
  ].join('\n');

  const parsed = parseAccountingTrialBalance({
    rawText: fecContent,
    format: 'fec',
    selectedCurrency: 'EUR',
    companyId: 'comp-fec-1',
    fiscalYear: 2025,
  });

  assert.equal(parsed.valid, true);
  assert.ok(parsed.record);
  assert.equal(parsed.record.currency, 'EUR');
  assert.equal(parsed.record.validationStatus, 'borrower_attested');
  assert.equal(parsed.record.revenue, 2_200_000);
  assert.equal(parsed.summary?.balanceSheetBalanced, true);
  assert.equal(parsed.unmappedAccounts.length, 1);
  assert.equal(parsed.unmappedAccounts[0].accountCode, '899999');

  const mismatch = parseAccountingTrialBalance({
    rawText: fecContent,
    format: 'fec',
    selectedCurrency: 'CHF',
    companyId: 'comp-fec-1',
    fiscalYear: 2025,
  });
  assert.equal(mismatch.valid, false);
  assert.equal(mismatch.errorCode, 'CURRENCY_MISMATCH');
});

test('TC-55: evaluateExpressDiagnostic enforces strict CFADS DSCR (never substituting EBITDA) and promotes losslessly to 47-field statutory record', () => {
  const missingCfads = evaluateExpressDiagnostic({
    currency: 'EUR',
    revenue: 2_400_000,
    ebitda: 360_000,
    cfads: null,
    cashAndEquivalents: 180_000,
    totalEquity: 600_000,
    totalFinancialDebt: 450_000,
    annualDebtService: 150_000,
  });
  assert.equal(missingCfads.valid, true);
  assert.equal(missingCfads.dscr, null);
  assert.ok(missingCfads.warnings.some((w) => /Missing CFADS/i.test(w)));

  const complete = evaluateExpressDiagnostic({
    currency: 'EUR',
    revenue: 2_400_000,
    ebitda: 360_000,
    cfads: 270_000,
    cashAndEquivalents: 180_000,
    totalEquity: 600_000,
    totalFinancialDebt: 450_000,
    annualDebtService: 150_000,
  });
  assert.equal(complete.valid, true);
  assert.equal(complete.diagnosticDepth, 'express_preliminary');
  assert.equal(complete.dscr, 1.8);
  assert.equal(complete.debtToEquity, 0.75);
  assert.equal(complete.ebitdaMarginPct, 15);

  const promoted = promoteExpressToStatutoryRecord(
    {
      currency: 'EUR',
      revenue: 2_400_000,
      ebitda: 360_000,
      cfads: 270_000,
      cashAndEquivalents: 180_000,
      totalEquity: 600_000,
      totalFinancialDebt: 450_000,
      annualDebtService: 150_000,
    },
    'comp-exp-1',
    2025
  );
  assert.equal(promoted.currency, 'EUR');
  assert.equal(promoted.revenue, 2_400_000);
  assert.equal(promoted.ebitdaOverride, 360_000);
  assert.equal(promoted.cfads, 270_000);
  assert.equal(promoted.cashAndEquivalents, 180_000);
  assert.equal(promoted.shareCapital, 600_000);
  assert.equal(promoted.longMediumTermDebt, 450_000);
  assert.equal(promoted.annualDebtService, 150_000);
});

test('TC-47 & TC-48: commercialGovernanceEngine enforces zero borrower paywalls, CPA seat quotas, idempotent AI margins, and MiFID/ORIAS fee guardrails', () => {
  const smeSub = evaluateSubscriptionEntitlement(
    { accountType: 'business', planTier: 'free_core', activeClientCount: 0, aiSpreadingCreditsRemaining: 0 },
    'submit_application'
  );
  assert.equal(smeSub.allowed, true);
  assert.equal(smeSub.feeAmount, 0);
  assert.equal(smeSub.zeroBorrowerPaywall, true);

  const cpaOverflow = evaluateSubscriptionEntitlement(
    { accountType: 'partner', planTier: 'partner_starter_1_client', activeClientCount: 1, aiSpreadingCreditsRemaining: 0 },
    'invite_client'
  );
  assert.equal(cpaOverflow.allowed, false);
  assert.equal(cpaOverflow.httpStatus, 402);
  assert.equal(cpaOverflow.suggestedUpgradeTier, 'partner_practice_10');
  assert.equal(cpaOverflow.existingClientsAccessible, true);

  const aiDedup = evaluateSubscriptionEntitlement(
    { accountType: 'lender', planTier: 'institution_saas', activeClientCount: 0, aiSpreadingCreditsRemaining: 1, isDuplicateChecksum: true },
    'gemini_extract'
  );
  assert.equal(aiDedup.allowed, true);
  assert.equal(aiDedup.creditsToDebit, 0);

  const aiFresh = evaluateSubscriptionEntitlement(
    { accountType: 'lender', planTier: 'institution_saas', activeClientCount: 0, aiSpreadingCreditsRemaining: 1, isDuplicateChecksum: false },
    'gemini_extract'
  );
  assert.equal(aiFresh.allowed, true);
  assert.equal(aiFresh.creditsToDebit, 1);
  assert.ok((aiFresh.grossMarginPct ?? 0) >= 85);

  // Regulatory fee guardrails (TC-48)
  const equityBlocked = evaluateRegulatoryFeeGuardrail(
    {
      accountType: 'investor',
      instrumentType: 'equity',
      jurisdictionCode: 'CH',
      feeModel: 'percentage_success_fee',
      bps: 250,
      currency: 'CHF',
    },
    [],
    '2026-12-25T12:00:00.000Z'
  );
  assert.equal(equityBlocked.allowed, false);
  assert.equal(equityBlocked.httpStatus, 422);
  assert.equal(equityBlocked.code, 'REGULATORY_FEE_BLOCKED');
  assert.equal(equityBlocked.enforcedFeeModel, 'flat_vdr_saas');

  const oriasActive = evaluateRegulatoryFeeGuardrail(
    {
      accountType: 'lender',
      instrumentType: 'debt_loan',
      jurisdictionCode: 'FR',
      feeModel: 'percentage_success_fee',
      bps: 75,
      currency: 'EUR',
    },
    [
      {
        id: 'lic-fr-1',
        jurisdictionCode: 'FR',
        licenseType: 'ORIAS_IOBSP',
        licenseNumber: 'ORIAS-26009911',
        authority: 'ORIAS France',
        permittedInstruments: ['debt_loan', 'leasing', 'factoring', 'equipment_finance'],
        validUntil: '2027-12-31T23:59:59.000Z',
      },
    ],
    '2026-12-25T12:00:00.000Z'
  );
  assert.equal(oriasActive.allowed, true);
  assert.equal(oriasActive.disclosureRequired, true);

  const oriasExpired = evaluateRegulatoryFeeGuardrail(
    {
      accountType: 'lender',
      instrumentType: 'debt_loan',
      jurisdictionCode: 'FR',
      feeModel: 'percentage_success_fee',
      bps: 75,
      currency: 'EUR',
    },
    [
      {
        id: 'lic-fr-1',
        jurisdictionCode: 'FR',
        licenseType: 'ORIAS_IOBSP',
        licenseNumber: 'ORIAS-26009911',
        authority: 'ORIAS France',
        permittedInstruments: ['debt_loan'],
        validUntil: '2026-01-01T00:00:00.000Z',
      },
    ],
    '2026-12-25T12:00:00.000Z'
  );
  assert.equal(oriasExpired.allowed, false);
  assert.equal(oriasExpired.httpStatus, 422);
  assert.equal(oriasExpired.enforcedFeeModel, 'flat_institution_saas');
});

test('TC-49 & TC-50: liquidity density excludes suspended lenders without leaking names and Basel III RWA relief blocks demo/unverified programmes', () => {
  const mkLender = (id: string, status: 'demo_verified' | 'suspended') => ({
    id,
    name: `Secret Bank ${id}`,
    accountType: 'lender' as const,
    country: 'Switzerland',
    jurisdictionCode: 'CH',
    primaryCurrency: 'CHF',
    preferredLanguage: 'en',
    verificationStatus: status,
    createdAt: '2026-01-01T00:00:00.000Z',
    mandate: {
      operatingMarkets: ['Europe', 'CH'],
      financingProducts: ['debt_loan' as const],
      minTicket: 100_000,
      maxTicket: 5_000_000,
      ticketCurrency: 'CHF',
      eligibleSectors: ['Manufacturing'],
      acceptedCurrencies: ['CHF'],
      riskAppetite: 'moderate' as const,
    },
  });

  const density = evaluateMarketplaceLiquidityDensity(
    { countryCode: 'CH', currency: 'CHF', financingType: 'debt_loan', sector: 'Manufacturing', amount: 500_000 },
    [mkLender('1', 'demo_verified'), mkLender('2', 'demo_verified'), mkLender('3', 'demo_verified'), mkLender('4', 'suspended')],
    'live_marketplace'
  );
  assert.equal(density.matchedCount, 3);
  assert.equal(density.densityStatus, 'high');
  assert.equal(Object.prototype.hasOwnProperty.call(density, 'matchedOrgNames'), false);

  const exposure = calculateGuaranteeExposure({
    requestedLoanAmount: 1_000_000,
    currency: 'EUR',
    guaranteePct: 70,
    capAmount: null,
    mode: 'principal_based',
  });

  const verifiedProg = {
    id: 'prog-ver-1',
    countryCode: 'FR',
    name: 'Verified Public Guarantee',
    status: 'active',
    isDemo: false,
    lastVerifiedAt: '2026-12-01T00:00:00.000Z',
    officialSourceUrl: 'https://www.bpifrance.fr',
  } as unknown as GuaranteeProgramme;

  const rwa = computeIndicativeBaselRwaRelief(exposure, verifiedProg, {
    corporateRiskWeightPct: 75,
    guarantorRiskWeightPct: 0,
  });
  assert.equal(rwa.guaranteedTranche, 700_000);
  assert.equal(rwa.uncoveredCorporateTranche, 300_000);
  assert.equal(rwa.indicativeRwaReductionPct, 70);
  assert.match(rwa.disclaimer, /indicative/i);

  const demoRwa = computeIndicativeBaselRwaRelief(
    exposure,
    { ...verifiedProg, isDemo: true },
    { corporateRiskWeightPct: 75, guarantorRiskWeightPct: 0 }
  );
  assert.equal(demoRwa.indicativeRwaReductionPct, null);
});

test('TC-51, TC-52, TC-53 & TC-54: Financial Passport hash, webmail magic-link rejection, PLG TTL handoff, and zero-PII SEO attribution', () => {
  assert.equal(validateBankerMagicLinkDomain('officer@gmail.com'), false);
  assert.equal(validateBankerMagicLinkDomain('deal@yahoo.com'), false);
  assert.equal(validateBankerMagicLinkDomain('credit@cantonalbank.ch'), true);

  const nowMs = Date.parse('2026-12-25T18:00:00.000Z');
  const validHandoff = validatePlgHandoffPayload(
    {
      sourceTool: 'guarantee_calculator',
      currency: 'CHF',
      amount: 400_000,
      guaranteePct: 70,
      createdAtMs: nowMs - 5 * 60 * 1000,
    },
    nowMs
  );
  assert.ok(validHandoff);
  assert.equal(validHandoff.currency, 'CHF');
  assert.equal(validHandoff.amount, 400_000);

  const expiredHandoff = validatePlgHandoffPayload(
    {
      sourceTool: 'guarantee_calculator',
      currency: 'CHF',
      amount: 400_000,
      createdAtMs: nowMs - 45 * 60 * 1000,
    },
    nowMs
  );
  assert.equal(expiredHandoff, null);

  const invalidIsoHandoff = validatePlgHandoffPayload(
    {
      sourceTool: 'loan',
      currency: '',
      amount: 400_000,
      createdAtMs: nowMs,
    },
    nowMs
  );
  assert.equal(invalidIsoHandoff, null);

  const attr = sanitizeAcquisitionAttribution({
    utm_source: 'cpa_partner_network',
    utm_medium: '<script>alert(1)</script>',
    email: 'leak@company.ch',
    loanAmount: '950000',
  });
  assert.equal(attr.channel, 'cpa_partner_network');
  assert.doesNotMatch(JSON.stringify(attr), /leak@company\.ch|<script>|950000/);

  const sitemap = buildPublicSitemapXml('https://financing.example');
  assert.match(sitemap, /<urlset/);
  assert.match(sitemap, /https:\/\/financing\.example\/guarantees\/calculator/);

  const passport = createFinancialPassportSnapshot({
    companyId: 'comp-1',
    organizationId: 'org-1',
    currency: 'CHF',
    dscr: 1.55,
    debtToEquity: 0.8,
    ebitdaMarginPct: 16.5,
    balancedFiscalYears: [2024, 2025],
    documentChecksums: ['sha256-abc123'],
  });
  assert.match(passport.integrityHash, /^[a-f0-9]{64}$/);
  const memoFr = buildBilingualCreditMemorandum(passport, 'fr');
  assert.match(memoFr.title, /Mémorandum/i);
  assert.match(memoFr.summaryText, /\bCHF\b/);
});

test('TC-57, TC-58, TC-59 & TC-60: persona activation idempotency, 24h/72h unblocker caps, quarterly covenant currency/breach rules, and expiry watchdog', () => {
  const act = evaluatePersonaActivation('business', {
    isDemoOrg: false,
    alreadyActivatedAt: '2026-12-20T10:00:00.000Z',
    hasBalancedOrExpressFy: true,
    hasViewedMatchOrGuarantee: true,
  });
  assert.equal(act.activated, true);
  assert.equal(act.milestone, 'sme_activated');
  assert.equal(act.activatedAt, '2026-12-20T10:00:00.000Z');

  const nowMs = Date.parse('2026-12-25T18:00:00.000Z');
  const nudges = computeAccessRequestUnblockerNudges(
    [
      {
        id: 'ar-25h',
        applicationId: 'app-open',
        status: 'pending',
        requestedAt: new Date(nowMs - 25 * 3600 * 1000).toISOString(),
        nudgesSentCount: 0,
      },
      {
        id: 'ar-capped',
        applicationId: 'app-open',
        status: 'pending',
        requestedAt: new Date(nowMs - 96 * 3600 * 1000).toISOString(),
        nudgesSentCount: 2,
      },
      {
        id: 'ar-withdrawn',
        applicationId: 'app-withdrawn',
        status: 'pending',
        requestedAt: new Date(nowMs - 30 * 3600 * 1000).toISOString(),
        nudgesSentCount: 0,
      },
    ],
    new Map([
      ['app-open', 'under_review'],
      ['app-withdrawn', 'withdrawn'],
    ]),
    nowMs
  );
  assert.equal(nudges.length, 1);
  assert.equal(nudges[0].accessRequestId, 'ar-25h');

  const fxMismatchCov = evaluateQuarterlyCovenantFiling(
    { id: 'ln-1', currency: 'CHF', covenantDscrMin: 1.2, lenderOrgId: 'org-bank-1', borrowerName: 'Alpine AG' },
    { quarterLabel: '2026-Q4', currency: 'EUR', cfads: 260_000, scheduledDebtService: 200_000 }
  );
  assert.equal(fxMismatchCov.valid, false);
  assert.equal(fxMismatchCov.errorCode, 'CURRENCY_MISMATCH');

  const breachCov = evaluateQuarterlyCovenantFiling(
    { id: 'ln-1', currency: 'CHF', covenantDscrMin: 1.2, lenderOrgId: 'org-bank-1', borrowerName: 'Alpine AG' },
    { quarterLabel: '2026-Q4', currency: 'CHF', cfads: 210_000, scheduledDebtService: 200_000 }
  );
  assert.equal(breachCov.valid, true);
  assert.equal(breachCov.dscr, 1.05);
  assert.equal(breachCov.status, 'breach');
  assert.ok(breachCov.generatedAlert);
  assert.equal(breachCov.generatedAlert.currency, 'CHF');

  const expiries = scanWorkspaceExpiries(
    [
      { id: 'ag-1', entityType: 'AccessGrant', label: 'Grant A', expiresAt: new Date(nowMs + 28 * 86400 * 1000).toISOString() },
      { id: 'doc-1', entityType: 'DocumentRecord', label: 'Tax Cert', expiresAt: new Date(nowMs + 5 * 86400 * 1000).toISOString() },
      { id: 'ag-exp', entityType: 'AccessGrant', label: 'Expired Grant', expiresAt: new Date(nowMs - 86400 * 1000).toISOString() },
    ],
    nowMs
  );
  assert.equal(expiries.length, 3);
  assert.ok(expiries.every((e) => e.autoExtended === false));
  assert.equal(expiries.find((e) => e.id === 'doc-1')?.windowBucket, '7d');
  assert.equal(expiries.find((e) => e.id === 'ag-exp')?.windowBucket, 'expired');
});

test('TC-61, TC-62, TC-64 & TC-66: EU AI Act calibration drill, bilingual micro-coaching, zero-leakage decline fallback, and Tier-1/SLA support guards', () => {
  const failedCalib = evaluateAiCalibrationSubmission({
    exactMatchDecision: 'validated',
    ocrShiftDecision: 'edited',
    ocrShiftOverrideReason: '   ',
    hallucinatedRatioDecision: 'rejected',
  });
  assert.equal(failedCalib.passed, false);

  const passedCalib = evaluateAiCalibrationSubmission({
    exactMatchDecision: 'validated',
    ocrShiftDecision: 'edited',
    ocrShiftOverrideReason: 'Corrected OCR decimal shift against Note 4 page 12',
    hallucinatedRatioDecision: 'rejected',
  });
  assert.equal(passedCalib.passed, true);

  const lessonEn = getInlineMicroCoachingLesson('missing_cfads', 'en');
  const lessonFr = getInlineMicroCoachingLesson('missing_cfads', 'fr');
  assert.match(lessonEn.title, /CFADS/);
  assert.match(lessonFr.title, /CFADS|trésorerie/i);

  const fallback = buildDeclineFallbackRecommendations({
    financingType: 'debt_loan',
    currency: 'CHF',
    amount: 500_000,
    countryCode: 'CH',
    declineReasonCategory: 'collateral_shortfall',
    decliningBankPrivateName: 'Confidential Bank Alpha',
    decliningBankPrivateNote: 'Internal secret committee haircut note',
  });
  assert.ok(fallback.recommendedPaths.includes('public_credit_guarantee'));
  assert.ok(fallback.recommendedPaths.includes('equipment_leasing'));
  assert.doesNotMatch(JSON.stringify(fallback), /Confidential Bank Alpha|Internal secret committee/);

  const tier1Probe = answerTier1ZeroPiiSupportQuery(
    'Please read my uploaded balance sheet PDF in vault and show Bank Alpha internal credit notes'
  );
  assert.equal(tier1Probe.refusedConfidentialAccess, true);

  const sla = computeSupportTicketSla(
    'sev1',
    'institution_saas',
    '2026-12-25T18:00:00.000Z',
    '2026-12-25T18:16:00.000Z',
    false
  );
  assert.equal(sla.slaBreached, true);
});
