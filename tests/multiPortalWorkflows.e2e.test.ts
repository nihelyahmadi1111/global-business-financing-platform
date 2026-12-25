import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { startIsolatedServer, type IsolatedServerHandle } from './helpers/e2eServerHarness.ts';

let srv: IsolatedServerHandle;

before(async () => {
  srv = await startIsolatedServer();
});

after(async () => {
  await srv?.stop();
});

describe('Multi-Portal End-to-End Business Workflows', () => {
  test('Journey 1: Borrower -> Lender -> Committee -> Separate Loan -> Portfolio Alert -> Admin Audit', async () => {
    const bizToken = await srv.issueDemoToken('usr-biz-1', 'org-biz-northstar', 'business_owner');
    const analystToken = await srv.issueDemoToken('usr-lender-1', 'org-lender-atlantic', 'credit_analyst');
    const committeeToken = await srv.issueDemoToken('usr-lender-2', 'org-lender-atlantic', 'credit_committee');
    const portfolioToken = await srv.issueDemoToken('usr-lender-1', 'org-lender-atlantic', 'portfolio_manager');
    const adminToken = await srv.issueDemoToken('usr-admin-1', 'org-platform-admin', 'operations_admin');

    // 1. Business creates FinancingApplication
    const appRes = await srv.apiJson<{ application: { id: string; currency: string } }>('/api/applications', {
      method: 'POST',
      token: bizToken,
      body: {
        financingType: 'debt_loan',
        amount: 350_000,
        currency: 'USD',
        purpose: 'Automated warehouse expansion',
        desiredTermMonths: 60,
        visibilityScope: 'selected_institutions',
        selectedTargetOrgIds: ['org-lender-atlantic'],
        sector: 'Logistics',
        operatingCountry: 'Canada',
        jurisdictionCode: 'CA',
        projectTotalCost: 420_000,
        ownFunds: 70_000,
        repaymentOrEquityPlan: 'Operating cash flow coverage.',
      },
    });
    assert.equal(appRes.status, 200);
    const appId = appRes.data.application.id;

    // 2. Lender requests access & Business approves
    const arRes = await srv.apiJson<{ accessRequest: { id: string } }>('/api/access-requests', {
      method: 'POST',
      token: analystToken,
      body: { applicationId: appId, requestedCategories: ['Company Profile', 'Financial Statements', 'Documents'], purpose: 'Full credit review' },
    });
    assert.equal(arRes.status, 200);
    const grantRes = await srv.apiJson(`/api/access-requests/${arRes.data.accessRequest.id}/respond`, {
      method: 'POST',
      token: bizToken,
      body: { decision: 'approved', grantedCategories: ['Company Profile', 'Financial Statements', 'Documents'] },
    });
    assert.equal(grantRes.status, 200);

    // 3. Analyst logs private internal note (must stay hidden from borrower!)
    const noteRes = await srv.apiJson(`/api/applications/${appId}/internal-notes`, {
      method: 'POST',
      token: analystToken,
      body: { note: 'Private bank committee remark — confidential.', strengths: 'Strong backlog' },
    });
    assert.equal(noteRes.status, 200);

    const bizWs = await srv.apiJson<{ lenderInternalNotes: unknown[] }>('/api/workspace', { token: bizToken });
    assert.equal(bizWs.data.lenderInternalNotes.length, 0);

    // 4. Analyst runs Multi-Institution Risk v2 evaluation & issues indicative offer
    const riskRes = await srv.apiJson<{ evaluation: { isIllustrativeDemo: boolean; companySize: string } }>(
      '/api/risk/multi-evaluate',
      {
        method: 'POST',
        token: analystToken,
        body: { applicationId: appId, qualitativeScores: { character: 78, capacity: 72, capital: 70, collateral: 68, conditions: 75 } },
      }
    );
    assert.equal(riskRes.status, 200);
    assert.equal(riskRes.data.evaluation.isIllustrativeDemo, true);

    const offerRes = await srv.apiJson<{ offer: { id: string; currency: string } }>('/api/offers', {
      method: 'POST',
      token: analystToken,
      body: { applicationId: appId, interestRatePct: 5.75, durationMonths: 60 },
    });
    assert.equal(offerRes.status, 200);
    assert.equal(offerRes.data.offer.currency, 'USD');

    // 5. Business selects offer; Credit Committee approves and creates separate Loan entity
    assert.equal(
      (await srv.apiJson(`/api/offers/${offerRes.data.offer.id}/select`, { method: 'POST', token: bizToken })).status,
      200
    );

    const decisionRes = await srv.apiJson<{
      decision: { id: string; applicationId: string; decisionStatus: string };
      loan: { id: string; applicationId: string; decisionId: string; currency: string };
    }>(`/api/applications/${appId}/decision`, {
      method: 'POST',
      token: committeeToken,
      body: {
        recommendation: 'recommend_approve',
        decisionStatus: 'approved',
        conditions: ['Quarterly CFADS reporting'],
        rationale: 'Meets DSCR policy and collateral thresholds.',
        createLoanIfApproved: true,
        interestRatePct: 5.75,
      },
    });
    assert.equal(decisionRes.status, 200);
    assert.equal(decisionRes.data.decision.decisionStatus, 'approved');
    assert.ok(decisionRes.data.loan);
    assert.equal(decisionRes.data.loan.applicationId, appId);
    assert.equal(decisionRes.data.loan.decisionId, decisionRes.data.decision.id);
    assert.equal(decisionRes.data.loan.currency, 'USD');
    assert.notEqual(decisionRes.data.loan.id, appId);
    assert.notEqual(decisionRes.data.decision.id, appId);

    // 6. Portfolio manager creates & resolves early-warning alert (TC-33 multi-currency preservation)
    const alertRes = await srv.apiJson<{ alert: { id: string; currency: string; status: string } }>('/api/portfolio/alerts', {
      method: 'POST',
      token: portfolioToken,
      body: {
        entityType: 'loan',
        entityId: decisionRes.data.loan.id,
        entityName: 'Northstar Automation Loan',
        indicatorType: 'dscr_breach',
        severity: 'high',
        currency: 'USD',
        metricValueLabel: 'DSCR 1.05x',
        thresholdLabel: 'Min 1.15x',
      },
    });
    assert.equal(alertRes.status, 200);
    assert.equal(alertRes.data.alert.currency, 'USD');

    const resolvedRes = await srv.apiJson<{ alert: { status: string; resolvedAt?: string } }>(
      `/api/portfolio/alerts/${alertRes.data.alert.id}`,
      {
        method: 'PATCH',
        token: portfolioToken,
        body: { status: 'resolved', notes: 'Cash reserve covenant cured.' },
      }
    );
    assert.equal(resolvedRes.status, 200);
    assert.equal(resolvedRes.data.alert.status, 'resolved');

    // 7. Operations Admin verifies AuditLog records exist with zero secret leakage
    const adminWs = await srv.apiJson<{ auditLogs: Record<string, unknown>[] }>('/api/workspace', { token: adminToken });
    assert.ok(adminWs.data.auditLogs.length >= 6);
    const logsText = JSON.stringify(adminWs.data.auditLogs);
    assert.ok(!logsText.includes('e2e-isolated-test-session-secret'), 'Audit logs must never leak session secret');
    assert.ok(!logsText.includes('passwordHash'), 'Audit logs must never leak password hashes');
  });

  test('Journey 2: Expansion Scoring/Projects CRUD + Guided Advisory Consultation + B2B Collaboration', async () => {
    const bizToken = await srv.issueDemoToken('usr-biz-1', 'org-biz-northstar', 'business_owner');
    const otherBizToken = await srv.issueDemoToken('usr-biz-2', 'org-biz-meridian', 'business_owner');

    // Expansion scoring & guide
    const scoreRes = await srv.apiJson<{ results: { countryCode: string; rank: number }[] }>('/api/expansion/score', {
      method: 'POST',
      body: {
        input: {
          industryId: 'technology',
          preferredRegion: 'Western Europe',
          targetMarket: 'Regional bloc (EU / North America)',
          workforceImportance: 'High',
          taxIncentiveImportance: 'Medium',
          operatingCostImportance: 'Medium',
        },
      },
    });
    assert.equal(scoreRes.status, 200);
    assert.equal(scoreRes.data.results[0].rank, 1);

    const guideRes = await srv.apiJson<{ country: { code: string } }>('/api/expansion/guide/CH/technology');
    assert.equal(guideRes.status, 200);
    assert.equal(guideRes.data.country.code, 'CH');

    // InvestmentProject CRUD + cross-org delete protection
    const projCreate = await srv.apiJson<{ project: { id: string } }>('/api/expansion/projects', {
      method: 'POST',
      token: bizToken,
      body: {
        title: 'EU Subsidiary E2E',
        destinationCountryCode: 'CH',
        industryId: 'technology',
        objectiveId: 'subsidiary',
        currency: 'CHF',
        budgetAmount: 250_000,
      },
    });
    assert.equal(projCreate.status, 200);
    const projId = projCreate.data.project.id;

    const projUpdate = await srv.apiJson<{ project: { status: string } }>(`/api/expansion/projects/${projId}`, {
      method: 'PUT',
      token: bizToken,
      body: { status: 'Comparing countries', notes: 'Shortlisted Zurich & Geneva' },
    });
    assert.equal(projUpdate.status, 200);
    assert.equal(projUpdate.data.project.status, 'Comparing countries');

    const crossDelete = await srv.apiJson(`/api/expansion/projects/${projId}`, {
      method: 'DELETE',
      token: otherBizToken,
    });
    assert.ok(crossDelete.status === 403 || crossDelete.status === 404);

    assert.equal((await srv.apiJson(`/api/expansion/projects/${projId}`, { method: 'DELETE', token: bizToken })).status, 200);

    // Guided Advisory Case + Consultation + Collaboration Opportunity
    const advRes = await srv.apiJson<{ advisoryCase: { id: string; assessment: { preliminaryNotice_en: string; preliminaryNotice_fr: string } } }>(
      '/api/advisory',
      {
        method: 'POST',
        token: bizToken,
        body: {
          questionnaire: {
            companyName: 'Northstar Build Group Ltd',
            country: 'Canada',
            jurisdictionCode: 'CA',
            industry: 'Construction',
            businessActivity: 'Commercial build',
            companySize: 'medium',
            financingPurpose: 'equipment',
            requiredAmount: 300_000,
            currency: 'USD',
            desiredDurationMonths: 48,
            financialSituation: 'profitable_growing',
            annualRevenueApprox: 4_000_000,
            hasExistingCommitments: false,
            existingLoansSummary: '',
            existingAnnualDebtService: 0,
            availableGuarantees: 'Equipment',
            collateralTypes: ['machinery'],
            projectSummary: 'Fleet upgrade',
          },
        },
      }
    );
    assert.equal(advRes.status, 200);
    assert.ok(advRes.data.advisoryCase.assessment.preliminaryNotice_en.length > 0);
    assert.ok(advRes.data.advisoryCase.assessment.preliminaryNotice_fr.length > 0);

    const consultRes = await srv.apiJson(`/api/advisory/${advRes.data.advisoryCase.id}/request-consultation`, {
      method: 'POST',
      token: bizToken,
      body: { notes: 'Please review equipment leasing vs loan options.' },
    });
    assert.equal(consultRes.status, 200);

    const collabRes = await srv.apiJson<{ opportunity: { id: string } }>('/api/collaboration/opportunities', {
      method: 'POST',
      token: bizToken,
      body: {
        type: 'business-partner',
        title: 'E2E Consortium Partner Search',
        description: 'Looking for specialized engineering partner.',
        country: 'CH',
        sector: 'Construction',
      },
    });
    assert.equal(collabRes.status, 200);
    assert.ok(collabRes.data.opportunity.id);
  });
});
