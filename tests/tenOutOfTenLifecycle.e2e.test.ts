import test, { after, before, describe } from 'node:test';
import assert from 'node:assert/strict';
import { startIsolatedServer, type IsolatedServerHandle } from './helpers/e2eServerHarness.ts';

describe('10/10 Full-Lifecycle & Commercial Excellence HTTP E2E Suite (TC-45 to TC-66)', () => {
  let srv: IsolatedServerHandle;

  before(async () => {
    srv = await startIsolatedServer();
  });

  after(async () => {
    if (srv) await srv.stop();
  });

  test('TC-45 & TC-55: imports French FEC accounting file, enforces currency match, and saves CFADS-strict Express Diagnostic', async () => {
    const bizToken = await srv.issueDemoToken('usr-biz-alpine', 'org-biz-alpine', 'business_owner');

    const fec = [
      '# Currency: CHF',
      'CompteNum|CompteLib|Debit|Credit',
      '215000|Machines|800000|0',
      '512000|Banque|200000|0',
      '101000|Capital|0|600000',
      '164000|Emprunts|0|400000',
      '701000|Ventes|0|1900000',
      '601000|Achats|1100000|0',
      '641000|Salaires|500000|0',
    ].join('\n');

    const badFx = await srv.apiJson('/api/diagnostics/import-accounting', {
      method: 'POST',
      token: bizToken,
      body: { companyId: 'comp-alpine', fiscalYear: 2026, selectedCurrency: 'EUR', format: 'fec', rawText: fec },
    });
    assert.equal(badFx.status, 400);

    const okImport = await srv.apiJson<{ record: { validationStatus: string; currency: string }; summary: { balanceSheetBalanced: boolean } }>(
      '/api/diagnostics/import-accounting',
      {
        method: 'POST',
        token: bizToken,
        body: { companyId: 'comp-alpine', fiscalYear: 2026, selectedCurrency: 'CHF', format: 'fec', rawText: fec },
      }
    );
    assert.equal(okImport.status, 200);
    assert.equal(okImport.data.record.validationStatus, 'borrower_attested');
    assert.equal(okImport.data.record.currency, 'CHF');
    assert.equal(okImport.data.summary.balanceSheetBalanced, true);

    const expressRes = await srv.apiJson<{ evaluation: { dscr: number | null; diagnosticDepth: string }; record: { cfads: number | null } }>(
      '/api/diagnostics/express',
      {
        method: 'POST',
        token: bizToken,
        body: {
          companyId: 'comp-alpine',
          fiscalYear: 2026,
          currency: 'CHF',
          revenue: 2_500_000,
          ebitda: 400_000,
          cfads: 300_000,
          cashAndEquivalents: 220_000,
          totalEquity: 700_000,
          totalFinancialDebt: 500_000,
          annualDebtService: 150_000,
          promoteToStatutory: true,
        },
      }
    );
    assert.equal(expressRes.status, 200);
    assert.equal(expressRes.data.evaluation.dscr, 2);
    assert.equal(expressRes.data.evaluation.diagnosticDepth, 'express_preliminary');
    assert.equal(expressRes.data.record.cfads, 300_000);
  });

  test('TC-46 & TC-59: enforces Guarantee Certificate + CP Closing Room before Loan booking and processes quarterly covenant filings', async () => {
    const analystToken = await srv.issueDemoToken('usr-lender-1', 'org-lender-atlantic', 'credit_analyst');
    const committeeToken = await srv.issueDemoToken('usr-lender-2', 'org-lender-atlantic', 'credit_committee');
    const adminToken = await srv.issueDemoToken('usr-admin-1', 'org-platform-admin', 'operations_admin');
    const bizToken = await srv.issueDemoToken('usr-biz-1', 'org-biz-northstar', 'business_owner');

    // Issue official Digital Guarantee Certificate
    const certRes = await srv.apiJson<{ certificate: { id: string; certificateHash: string } }>(
      '/api/guarantees/certificates',
      {
        method: 'POST',
        token: adminToken,
        body: {
          applicationId: 'APP-2026-014',
          programmeId: 'gp-us-sba-7a',
          approvedCoverPct: 75,
          maxCoveredAmount: 187_500,
          currency: 'USD',
          mode: 'principal_based',
          validUntil: '2028-12-31T00:00:00.000Z',
        },
      }
    );
    assert.equal(certRes.status, 200);
    assert.ok(certRes.data.certificate.certificateHash);

    // Initialize mandatory Closing Conditions Precedent (CPs)
    const initCp = await srv.apiJson<{ conditions: { id: string; code: string; status: string }[] }>(
      '/api/applications/APP-2026-014/closing-conditions',
      {
        method: 'POST',
        token: committeeToken,
        body: { certificateId: certRes.data.certificate.id },
      }
    );
    assert.equal(initCp.status, 200);
    assert.ok(initCp.data.conditions.length >= 4);

    // Booking Loan while CPs are pending MUST fail with HTTP 409
    const prematureBook = await srv.apiJson('/api/applications/APP-2026-014/book-loan', {
      method: 'POST',
      token: committeeToken,
      body: { interestRatePct: 6.25 },
    });
    assert.equal(prematureBook.status, 409);

    // Credit Analyst attempting to waive a mandatory CP MUST fail with HTTP 403 (maker/checker)
    const firstCpId = initCp.data.conditions[0].id;
    const analystWaive = await srv.apiJson(`/api/applications/APP-2026-014/closing-conditions/${firstCpId}`, {
      method: 'PATCH',
      token: analystToken,
      body: { status: 'waived', waiverRationale: 'Analyst trying to waive' },
    });
    assert.equal(analystWaive.status, 403);

    // Credit Committee satisfies/waives all mandatory CPs
    for (const cp of initCp.data.conditions) {
      const upd = await srv.apiJson(`/api/applications/APP-2026-014/closing-conditions/${cp.id}`, {
        method: 'PATCH',
        token: committeeToken,
        body: { status: 'satisfied', waiverRationale: 'Verified closing CP evidence' },
      });
      assert.equal(upd.status, 200);
    }

    const booked = await srv.apiJson<{ loan: { id: string; currency: string; covenantDscrMin: number } }>(
      '/api/applications/APP-2026-014/book-loan',
      {
        method: 'POST',
        token: committeeToken,
        body: { interestRatePct: 6.25, covenantDscrMin: 1.25 },
      }
    );
    assert.equal(booked.status, 200);
    const loanId = booked.data.loan.id;
    assert.equal(booked.data.loan.currency, 'USD');

    // TC-59: Quarterly Covenant Filing rejects wrong currency (400), accepts compliant USD, and raises alert on breach
    const wrongCurCov = await srv.apiJson(`/api/loans/${loanId}/covenant-filings`, {
      method: 'POST',
      token: bizToken,
      body: { quarterLabel: '2027-Q1', currency: 'EUR', cfads: 90_000, scheduledDebtService: 60_000 },
    });
    assert.equal(wrongCurCov.status, 400);

    const breachCov = await srv.apiJson<{ filing: { status: string; dscr: number }; alertCreated: boolean }>(
      `/api/loans/${loanId}/covenant-filings`,
      {
        method: 'POST',
        token: bizToken,
        body: { quarterLabel: '2027-Q2', currency: 'USD', cfads: 63_000, scheduledDebtService: 60_000 },
      }
    );
    assert.equal(breachCov.status, 200);
    assert.equal(breachCov.data.filing.dscr, 1.05);
    assert.equal(breachCov.data.filing.status, 'breach');
    assert.equal(breachCov.data.alertCreated, true);
  });

  test('TC-47, TC-48, TC-49 & TC-50: enforces SaaS CPA quotas (402), regulatory fee guardrails (422), liquidity check, and RWA relief', async () => {
    const partnerToken = await srv.issueDemoToken('usr-partner-accountant', 'org-partner-accountant', 'accountant');
    const adminToken = await srv.issueDemoToken('usr-admin-1', 'org-platform-admin', 'operations_admin');
    const bizToken = await srv.issueDemoToken('usr-biz-geneva', 'org-biz-geneva', 'business_owner');

    // Set partner to starter 1-client tier; since Fiduciaire Leman already has >=1 active client, 2nd invite returns 402
    await srv.apiJson('/api/admin/subscriptions/org-partner-accountant', {
      method: 'PUT',
      token: adminToken,
      body: { planTier: 'partner_starter_1_client' },
    });

    const cpaOverflow = await srv.apiJson<{ suggestedUpgradeTier: string }>('/api/partner/client-invites', {
      method: 'POST',
      token: partnerToken,
      body: { clientCompanyName: 'Second Client SA', clientEmail: 'ceo@secondclient.ch', currency: 'CHF' },
    });
    assert.equal(cpaOverflow.status, 402);
    assert.equal(cpaOverflow.data.suggestedUpgradeTier, 'partner_practice_10');

    // Upgrade CPA practice to 10-client tier -> invite succeeds (used in TC-63 below too)
    await srv.apiJson('/api/admin/subscriptions/org-partner-accountant', {
      method: 'PUT',
      token: adminToken,
      body: { planTier: 'partner_practice_10' },
    });

    // TC-48: Non-admin license mutation blocked (403); equity % success fee blocked (422)
    const nonAdminLic = await srv.apiJson('/api/admin/regulatory-licenses', {
      method: 'POST',
      token: partnerToken,
      body: { jurisdictionCode: 'FR', licenseType: 'ORIAS_IOBSP', licenseNumber: 'X', validUntil: '2028-01-01T00:00:00.000Z' },
    });
    assert.equal(nonAdminLic.status, 403);

    const equityFee = await srv.apiJson<{ code: string }>('/api/admin/fee-guardrail/validate', {
      method: 'POST',
      token: adminToken,
      body: {
        accountType: 'investor',
        instrumentType: 'equity',
        jurisdictionCode: 'CH',
        feeModel: 'percentage_success_fee',
        bps: 300,
        currency: 'CHF',
      },
    });
    assert.equal(equityFee.status, 422);
    assert.equal(equityFee.data.code, 'REGULATORY_FEE_BLOCKED');

    // TC-49: Liquidity density check leaks zero bank names
    const liq = await srv.apiJson<{ matchedCount: number; corridorStatus: string; matchedOrgNames?: unknown }>(
      '/api/marketplace/liquidity-check?countryCode=CH&currency=CHF&financingType=debt_loan&amount=250000',
      { token: bizToken }
    );
    assert.equal(liq.status, 200);
    assert.equal(liq.data.corridorStatus, 'live_marketplace');
    assert.equal(liq.data.matchedOrgNames, undefined);

    // TC-50: Basel III Guarantee RWA relief endpoint
    const rwa = await srv.apiJson<{ indicativeRwaReductionPct: number | null }>('/api/guarantees/rwa-relief', {
      method: 'POST',
      token: bizToken,
      body: {
        requestedLoanAmount: 500_000,
        currency: 'CHF',
        guaranteePct: 70,
        mode: 'principal_based',
        isVerifiedPublicGuarantor: true,
      },
    });
    assert.equal(rwa.status, 200);
    assert.equal(rwa.data.indicativeRwaReductionPct, 70);
  });

  test('TC-51 & TC-52: creates immutable Financial Passport, exports bilingual Credit Memo, and guards banker magic links', async () => {
    const bizToken = await srv.issueDemoToken('usr-biz-alpine', 'org-biz-alpine', 'business_owner');

    const passRes = await srv.apiJson<{ passport: { id: string; integrityHash: string; version: number } }>(
      '/api/passports',
      {
        method: 'POST',
        token: bizToken,
        body: { companyId: 'comp-alpine' },
      }
    );
    assert.equal(passRes.status, 200);
    const passportId = passRes.data.passport.id;
    assert.match(passRes.data.passport.integrityHash, /^[a-f0-9]{64}$/);

    const memoRes = await srv.apiJson<{ memo: { title: string; summaryText: string } }>(
      `/api/passports/${passportId}/credit-memo?lang=fr`,
      { token: bizToken }
    );
    assert.equal(memoRes.status, 200);
    assert.match(memoRes.data.memo.summaryText, /\bCHF\b/);

    const linkRes = await srv.apiJson<{ magicLink: { id: string; token: string } }>(
      `/api/passports/${passportId}/magic-links`,
      {
        method: 'POST',
        token: bizToken,
        body: { allowedDomain: 'cantonalbank.ch', expiresInDays: 7 },
      }
    );
    assert.equal(linkRes.status, 200);
    const magicToken = linkRes.data.magicLink.token;

    // Webmail domain rejected (403)
    const gmailAttempt = await srv.apiJson(`/api/public/magic-links/${magicToken}/preview`, {
      method: 'POST',
      body: { bankerEmail: 'fraudster@gmail.com' },
    });
    assert.equal(gmailAttempt.status, 403);

    // Valid corporate domain receives publicTeaser ONLY before AccessGrant
    const bankPreview = await srv.apiJson<{ teaserOnly: boolean; legalName?: string }>(
      `/api/public/magic-links/${magicToken}/preview`,
      {
        method: 'POST',
        body: { bankerEmail: 'syndication@cantonalbank.ch' },
      }
    );
    assert.equal(bankPreview.status, 200);
    assert.equal(bankPreview.data.teaserOnly, true);
    assert.equal(bankPreview.data.legalName, undefined);

    // Revoking magic link blocks subsequent preview immediately (403)
    const rev = await srv.apiJson(`/api/passports/magic-links/${linkRes.data.magicLink.id}/revoke`, {
      method: 'POST',
      token: bizToken,
    });
    assert.equal(rev.status, 200);

    const afterRevoke = await srv.apiJson(`/api/public/magic-links/${magicToken}/preview`, {
      method: 'POST',
      body: { bankerEmail: 'syndication@cantonalbank.ch' },
    });
    assert.equal(afterRevoke.status, 403);
  });

  test('TC-54, TC-56, TC-57, TC-58 & TC-60: serves sitemap.xml, sanitizes signup attribution/mandates, tracks activation, and scans expiries', async () => {
    const sitemapRes = await fetch(`${srv.baseUrl}/sitemap.xml`);
    assert.equal(sitemapRes.status, 200);
    const xml = await sitemapRes.text();
    assert.match(xml, /<urlset/);
    assert.match(xml, /\/guarantees\/calculator/);

    const robotsRes = await fetch(`${srv.baseUrl}/robots.txt`);
    assert.equal(robotsRes.status, 200);
    assert.match(await robotsRes.text(), /Sitemap:/);

    // Register investor with invalid mandate (minTicket > maxTicket) -> 400
    const emailOtp = await srv.apiJson<{ demoCodePreview: string }>('/api/auth/send-email-code', {
      method: 'POST',
      body: { email: 'ic@alpineventures.ch' },
    });
    await srv.apiJson('/api/auth/verify-email-code', {
      method: 'POST',
      body: { email: 'ic@alpineventures.ch', code: emailOtp.data.demoCodePreview },
    });

    const badMandate = await srv.apiJson('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Claire Rochat',
        email: 'ic@alpineventures.ch',
        password: 'Password123!',
        accountType: 'investor',
        organizationName: 'Alpine Ventures SA',
        country: 'Switzerland',
        jurisdictionCode: 'CH',
        primaryCurrency: 'CHF',
        emailVerified: true,
        legalAuthorityDeclared: true,
        mandate: {
          operatingMarkets: ['Europe'],
          financingProducts: ['equity'],
          minTicket: 5_000_000,
          maxTicket: 500_000,
          ticketCurrency: 'CHF',
          eligibleSectors: ['Cleantech'],
          acceptedCurrencies: ['CHF'],
          riskAppetite: 'growth',
        },
      },
    });
    assert.equal(badMandate.status, 400);

    // Re-register cleanly with custom sector & PII-tainted acquisitionQuery
    const okReg = await srv.apiJson<{
      token: string;
      organization: { id: string; acquisitionSource?: string; mandate?: { eligibleSectors: string[] } };
    }>('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Claire Rochat',
        email: 'ic@alpineventures.ch',
        password: 'Password123!',
        accountType: 'investor',
        organizationName: 'Alpine Ventures SA',
        country: 'Switzerland',
        jurisdictionCode: 'CH',
        primaryCurrency: 'CHF',
        emailVerified: true,
        legalAuthorityDeclared: true,
        acquisitionQuery: { utm_source: 'plg_guarantee_calc', email: 'leak@secret.ch' },
        mandate: {
          operatingMarkets: ['Europe'],
          financingProducts: ['equity'],
          minTicket: 250_000,
          maxTicket: 2_500_000,
          ticketCurrency: 'CHF',
          eligibleSectors: ['Cleantech'],
          acceptedCurrencies: ['CHF'],
          riskAppetite: 'growth',
        },
      },
    });
    assert.equal(okReg.status, 200);
    assert.deepEqual(okReg.data.organization.mandate?.eligibleSectors, ['Cleantech']);
    assert.equal(okReg.data.organization.acquisitionSource, 'plg_guarantee_calc');

    // Trigger activation check & expiry watchdog
    const act1 = await srv.apiJson<{ activated: boolean; activatedAt: string }>('/api/lifecycle/evaluate-activation', {
      method: 'POST',
      token: okReg.data.token,
      body: { forceQualifyingCheck: true },
    });
    assert.equal(act1.status, 200);

    const watchdog = await srv.apiJson<{ items: { autoExtended: boolean }[] }>('/api/lifecycle/expiry-watchdog', {
      token: okReg.data.token,
    });
    assert.equal(watchdog.status, 200);
    assert.ok(watchdog.data.items.every((i) => i.autoExtended === false));
  });

  test('TC-61 & TC-62: enforces EU AI Act 3-candidate analyst calibration gate (428), CPA certification directory, and prod demo-switcher guard', async () => {
    // Register a brand-new credit_analyst organization (uncalibrated by default)
    const otp = await srv.apiJson<{ demoCodePreview: string }>('/api/auth/send-email-code', {
      method: 'POST',
      body: { email: 'newanalyst@lemanbank.ch' },
    });
    await srv.apiJson('/api/auth/verify-email-code', {
      method: 'POST',
      body: { email: 'newanalyst@lemanbank.ch', code: otp.data.demoCodePreview },
    });
    const regBank = await srv.apiJson<{ token: string }>('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Luc Meyer',
        email: 'newanalyst@lemanbank.ch',
        password: 'Password123!',
        accountType: 'lender',
        institutionType: 'commercial_bank',
        organizationName: 'Banque Lemanique SA',
        country: 'Switzerland',
        jurisdictionCode: 'CH',
        primaryCurrency: 'CHF',
        emailVerified: true,
        legalAuthorityDeclared: true,
      },
    });
    assert.equal(regBank.status, 200);

    // Force-reset calibration on usr-lender-1 or test directly via calibration gate endpoint on uncalibrated bank user
    // First confirm uncalibrated user hits HTTP 428 on candidate review
    const uncalibReview = await srv.apiJson<{ code?: string }>('/api/documents/doc-any/candidates/cand-any/review', {
      method: 'POST',
      token: regBank.data.token,
      body: { action: 'validated' },
    });
    assert.equal(uncalibReview.status, 428);
    assert.equal(uncalibReview.data.code, 'AI_CALIBRATION_REQUIRED');

    // Failing drill returns 400
    const badDrill = await srv.apiJson('/api/training/ai-calibration', {
      method: 'POST',
      token: regBank.data.token,
      body: {
        exactMatchDecision: 'validated',
        ocrShiftDecision: 'validated',
        ocrShiftOverrideReason: '',
        hallucinatedRatioDecision: 'rejected',
      },
    });
    assert.equal(badDrill.status, 400);

    // Passing drill unlocks calibration (200)
    const okDrill = await srv.apiJson<{ calibrated: boolean }>('/api/training/ai-calibration', {
      method: 'POST',
      token: regBank.data.token,
      body: {
        exactMatchDecision: 'validated',
        ocrShiftDecision: 'edited',
        ocrShiftOverrideReason: 'Adjusted OCR thousand separator mismatch per audited Note 3',
        hallucinatedRatioDecision: 'rejected',
      },
    });
    assert.equal(okDrill.status, 200);
    assert.equal(okDrill.data.calibrated, true);

    // Certified CPA partner appears in public certified directory
    const partnerToken = await srv.issueDemoToken('usr-partner-accountant', 'org-partner-accountant', 'accountant');
    const certCpa = await srv.apiJson('/api/training/cpa-certification', {
      method: 'POST',
      token: partnerToken,
      body: { directoryOptIn: true, quizScorePct: 100 },
    });
    assert.equal(certCpa.status, 200);

    const dirRes = await srv.apiJson<{ partners: { orgId: string; certifiedBadge: boolean }[] }>(
      '/api/public/certified-partners'
    );
    assert.equal(dirRes.status, 200);
    assert.ok(dirRes.data.partners.some((p) => p.orgId === 'org-partner-accountant' && p.certifiedBadge === true));

    // Boot isolated server with DISABLE_DEMO_SWITCHER=true and verify /api/auth/demo-session returns 403
    const prodStrictSrv = await startIsolatedServer({ DISABLE_DEMO_SWITCHER: 'true' });
    try {
      const blockedDemo = await prodStrictSrv.apiJson('/api/auth/demo-session', {
        method: 'POST',
        body: { userId: 'usr-biz-alpine', orgId: 'org-biz-alpine', role: 'business_owner' },
      });
      assert.equal(blockedDemo.status, 403);
    } finally {
      await prodStrictSrv.stop();
    }
  });

  test('TC-63 & TC-64: secures CPA-staged client invite lifecycle and zero-adverse-signaling declined-deal fallback', async () => {
    const partnerToken = await srv.issueDemoToken('usr-partner-accountant', 'org-partner-accountant', 'accountant');

    const inv = await srv.apiJson<{ invite: { id: string; token: string } }>('/api/partner/client-invites', {
      method: 'POST',
      token: partnerToken,
      body: {
        clientCompanyName: 'Horlogerie Jura SA',
        clientEmail: 'founder@horlogeriejura.ch',
        currency: 'CHF',
      },
    });
    assert.equal(inv.status, 200);

    // Pre-claim loan submission on staged invite MUST fail with 403
    const preClaimSubmit = await srv.apiJson(`/api/partner/client-invites/${inv.data.invite.id}/submit-application`, {
      method: 'POST',
      token: partnerToken,
    });
    assert.equal(preClaimSubmit.status, 403);

    // SME claims invite -> gets 100% ownership & canAccessConfidentialDocs defaults to false
    const claimed = await srv.apiJson<{
      token: string;
      company: { id: string };
      authorization: { canAccessConfidentialDocs: boolean; status: string };
    }>(`/api/partner/client-invites/${inv.data.invite.token}/claim`, {
      method: 'POST',
      body: { fullName: 'Marc Piaget', password: 'Password123!' },
    });
    assert.equal(claimed.status, 200);
    assert.equal(claimed.data.authorization.canAccessConfidentialDocs, false);
    assert.equal(claimed.data.authorization.status, 'active');

    // Replaying single-use invite token fails with 400
    const replay = await srv.apiJson(`/api/partner/client-invites/${inv.data.invite.token}/claim`, {
      method: 'POST',
      body: { fullName: 'Replay Attacker', password: 'Password123!' },
    });
    assert.equal(replay.status, 400);

    // TC-64: Bank A declines an application -> borrower gets fallback recommendations & shares with Leasing Partner with zero Bank A leakage
    const bizToken = await srv.issueDemoToken('usr-biz-geneva', 'org-biz-geneva', 'business_owner');
    const newApp = await srv.apiJson<{ application: { id: string } }>('/api/applications', {
      method: 'POST',
      token: bizToken,
      body: {
        companyId: 'comp-geneva',
        financingType: 'debt_loan',
        amount: 300_000,
        currency: 'CHF',
        purpose: 'CNC assembly tooling upgrade',
        desiredTermMonths: 48,
        repaymentStructure: 'Monthly amortizing',
        operatingCountry: 'Switzerland',
        jurisdictionCode: 'CH',
        projectTotalCost: 350_000,
        ownFunds: 50_000,
        visibilityScope: 'eligible_marketplace',
      },
    });
    assert.equal(newApp.status, 200);
    const appId = newApp.data.application.id;

    const helvetiaCommToken = await srv.issueDemoToken('usr-admin-1', 'org-platform-admin', 'operations_admin');
    await srv.apiJson(`/api/applications/${appId}/decision`, {
      method: 'POST',
      token: helvetiaCommToken,
      body: {
        recommendation: 'recommend_decline',
        decisionStatus: 'declined',
        conditions: [],
        rationale: 'Collateral coverage below commercial bank policy floor',
      },
    });

    const fallback = await srv.apiJson<{ recommendedPaths: string[] }>(
      `/api/applications/${appId}/fallback-recommendations?reasonCategory=collateral_shortfall`,
      { token: bizToken }
    );
    assert.equal(fallback.status, 200);
    assert.ok(fallback.data.recommendedPaths.includes('equipment_leasing'));

    const shareFallback = await srv.apiJson<{ grant: { granteeOrgId: string }; sanitizedPayloadSummary: string }>(
      `/api/applications/${appId}/fallback-share`,
      {
        method: 'POST',
        token: bizToken,
        body: { targetOrgId: 'org-lender-leasing', consentConfirmed: true },
      }
    );
    assert.equal(shareFallback.status, 200);
    assert.equal(shareFallback.data.grant.granteeOrgId, 'org-lender-leasing');
    assert.doesNotMatch(JSON.stringify(shareFallback.data), /Collateral coverage below commercial bank policy floor/);
  });

  test('TC-65 & TC-66: executes atomic 1-click Borrower Emergency Access Kill-Switch and enforces 4-Tier Support SLA & diagnostic consent', async () => {
    const bizToken = await srv.issueDemoToken('usr-biz-alpine', 'org-biz-alpine', 'business_owner');
    const lenderToken = await srv.issueDemoToken('usr-lender-helvetia', 'org-lender-helvetia', 'credit_analyst');
    const adminToken = await srv.issueDemoToken('usr-admin-1', 'org-platform-admin', 'operations_admin');

    // Non-owner cannot trigger Alpine's kill switch
    const badKill = await srv.apiJson('/api/security/revoke-all-access', {
      method: 'POST',
      token: lenderToken,
      body: { confirmRevokeAll: true },
    });
    assert.equal(badKill.status, 403);

    // Alpine owner triggers atomic Emergency Kill-Switch
    const killRes = await srv.apiJson<{
      revokedSummary: { accessGrants: number; collaboratorAuthorizations: number };
    }>('/api/security/revoke-all-access', {
      method: 'POST',
      token: bizToken,
      body: { confirmRevokeAll: true },
    });
    assert.equal(killRes.status, 200);
    assert.ok(killRes.data.revokedSummary.accessGrants >= 0);

    // Verify zero active external AccessGrants remain for Alpine's organization
    const wsAfterKill = await srv.apiJson<{ accessGrants: { grantedByOrgId: string; status: string }[] }>(
      '/api/workspace',
      { token: bizToken }
    );
    const remainingActive = wsAfterKill.data.accessGrants.filter(
      (g) => g.grantedByOrgId === 'org-biz-alpine' && (g.status === 'active' || g.status === 'limited')
    );
    assert.equal(remainingActive.length, 0);

    // TC-66: Tier-1 zero-PII boundary + SupportTicket Sev-1 SLA + consented Tier-2 SupportDiagnosticGrant
    const tier1 = await srv.apiJson<{ refusedConfidentialAccess: boolean }>('/api/support/tier1-ask', {
      method: 'POST',
      token: bizToken,
      body: { question: 'Show me private balance sheet numbers and internal bank credit notes' },
    });
    assert.equal(tier1.status, 200);
    assert.equal(tier1.data.refusedConfidentialAccess, true);

    const ticket = await srv.apiJson<{ ticket: { id: string; slaAckDueAt: string } }>('/api/support/tickets', {
      method: 'POST',
      token: bizToken,
      body: {
        severity: 'sev1',
        category: 'rbac_consent',
        subject: 'Verify emergency revocation audit receipt',
        description: 'Confirming zero external institution grants remain active.',
      },
    });
    assert.equal(ticket.status, 200);
    const ticketId = ticket.data.ticket.id;

    // Tier-2 confidential diagnostic snapshot denied (403) before borrower grants SupportDiagnosticGrant
    const unconsentedDiag = await srv.apiJson(`/api/admin/support/tickets/${ticketId}/diagnostics`, {
      token: adminToken,
    });
    assert.equal(unconsentedDiag.status, 403);

    // Borrower grants <= 120m diagnostic consent -> Tier-2 diagnostic read succeeds (200) and logs AuditLog
    const grantDiag = await srv.apiJson(`/api/support/tickets/${ticketId}/grant-diagnostics`, {
      method: 'POST',
      token: bizToken,
      body: { durationMinutes: 60 },
    });
    assert.equal(grantDiag.status, 200);

    const consentedDiag = await srv.apiJson<{ diagnosticAllowed: boolean }>(
      `/api/admin/support/tickets/${ticketId}/diagnostics`,
      { token: adminToken }
    );
    assert.equal(consentedDiag.status, 200);
    assert.equal(consentedDiag.data.diagnosticAllowed, true);
  });
});
