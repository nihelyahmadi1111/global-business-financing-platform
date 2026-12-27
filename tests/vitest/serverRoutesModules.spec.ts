import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('vite', () => ({
  createServer: vi.fn(async () => ({
    middlewares: (req: http.IncomingMessage, res: http.ServerResponse, next: () => void) => {
      if (req.url === '/__vite-dev-check') {
        res.statusCode = 200;
        res.setHeader('content-type', 'text/plain');
        res.end('vite-dev-middleware-ok');
        return;
      }
      next();
    },
  })),
}));

import { createApp, startServer } from '../../server.ts';
import { demoStore } from '../../server/store.ts';
import {
  nodeHttpRequest,
  startInProcessServer,
  type InProcessServer,
} from './helpers/inProcessServer.ts';
import type {
  Collateral,
  FinancingAdvisoryCase,
  FinancingAdvisoryQuestionnaire,
  FinancingProduct,
  GuaranteeCertificateRecord,
  Loan,
} from '../../src/types/domain.ts';
import type {
  GuaranteeApplication,
  GuaranteeApplicationDocument,
  GuaranteeProgramme,
} from '../../src/types/guarantees.ts';

const tempDbPath = path.join(os.tmpdir(), `gbfp-wave2b-${process.pid}-${Date.now()}.json`);
const origDbFilePath = (demoStore as unknown as { dbFilePath?: string }).dbFilePath;
const PRIVATE_UPLOAD_DIR = path.resolve(process.cwd(), '.private-uploads');

function makeAdvisoryQuestionnaire(
  overrides: Partial<FinancingAdvisoryQuestionnaire> = {}
): FinancingAdvisoryQuestionnaire {
  return {
    companyName: 'Alpine Manufacturing AG',
    country: 'Switzerland',
    jurisdictionCode: 'CH',
    industry: 'Industrial Manufacturing',
    businessActivity: 'Precision CNC aerospace and medical components',
    companySize: 'small',
    financingPurpose: 'equipment',
    requiredAmount: 300_000,
    currency: 'CHF',
    desiredDurationMonths: 60,
    financialSituation: 'profitable_growing',
    annualRevenueApprox: 2_800_000,
    hasExistingCommitments: true,
    existingLoansSummary: 'Existing CHF 150k machinery lease',
    existingAnnualDebtService: 45_000,
    availableGuarantees: 'Swiss SME regional guarantee candidate',
    collateralTypes: ['machinery', 'receivables'],
    projectSummary: 'Purchase 5-axis automated CNC cell to double output.',
    ...overrides,
  };
}

async function getEphemeralFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.listen(0, '127.0.0.1', () => {
      const addr = s.address() as AddressInfo;
      const port = addr.port;
      s.close((err) => (err ? reject(err) : resolve(port)));
    });
    s.on('error', reject);
  });
}

describe('Server Routes — Wave 2B Modules (server.ts lines 3800–7326)', () => {
  let srv: InProcessServer;

  // Reusable session tokens
  let adminToken: string;
  let bizNorthstarToken: string;
  let bizNorthstarFmToken: string;
  let bizMeridianToken: string;
  let bizAlpineToken: string;
  let bizGenevaToken: string;
  let lenderAtlanticAnalystToken: string;
  let lenderAtlanticCommitteeToken: string;
  let lenderAtlanticRiskToken: string;
  let lenderAtlanticInstAdminToken: string;
  let lenderHelvetiaAnalystToken: string;
  let lenderHelvetiaCommitteeToken: string;
  let investorToken: string;
  let partnerToken: string;

  beforeAll(async () => {
    // Isolate disk persistence into os.tmpdir() so repo .demo-db.json is never touched
    (demoStore as unknown as { dbFilePath: string }).dbFilePath = tempDbPath;
    srv = await startInProcessServer();

    adminToken = await srv.issueDemoToken('usr-admin-1', 'org-platform-admin', 'operations_admin');
    bizNorthstarToken = await srv.issueDemoToken('usr-biz-1', 'org-biz-northstar', 'business_owner');
    bizNorthstarFmToken = await srv.issueDemoToken('usr-biz-1', 'org-biz-northstar', 'business_finance_manager');
    bizMeridianToken = await srv.issueDemoToken('usr-biz-2', 'org-biz-meridian', 'business_owner');
    bizAlpineToken = await srv.issueDemoToken('usr-biz-alpine', 'org-biz-alpine', 'business_owner');
    bizGenevaToken = await srv.issueDemoToken('usr-biz-geneva', 'org-biz-geneva', 'business_owner');
    lenderAtlanticAnalystToken = await srv.issueDemoToken('usr-lender-1', 'org-lender-atlantic', 'credit_analyst');
    lenderAtlanticCommitteeToken = await srv.issueDemoToken('usr-lender-2', 'org-lender-atlantic', 'credit_committee');
    lenderAtlanticRiskToken = await srv.issueDemoToken('usr-lender-2', 'org-lender-atlantic', 'risk_officer');
    lenderAtlanticInstAdminToken = await srv.issueDemoToken('usr-lender-1', 'org-lender-atlantic', 'institution_admin');
    lenderHelvetiaAnalystToken = await srv.issueDemoToken('usr-lender-helvetia', 'org-lender-helvetia', 'credit_analyst');
    lenderHelvetiaCommitteeToken = await srv.issueDemoToken('usr-lender-helvetia', 'org-lender-helvetia', 'credit_committee');
    investorToken = await srv.issueDemoToken('usr-inv-1', 'org-inv-horizon', 'investor_analyst');
    partnerToken = await srv.issueDemoToken('usr-partner-accountant', 'org-partner-accountant', 'accountant');
  });

  beforeEach(() => {
    srv.resetDb();
  });

  afterAll(async () => {
    await srv?.close();
    if (origDbFilePath !== undefined) {
      (demoStore as unknown as { dbFilePath: string }).dbFilePath = origDbFilePath;
    }
    try {
      if (fs.existsSync(tempDbPath)) fs.unlinkSync(tempDbPath);
    } catch {
      // ignore cleanup error
    }
  });

  // =========================================================================
  // 1. MESSAGING & NOTIFICATIONS
  // =========================================================================
  describe('Messaging & Notifications (/api/messages, /api/notifications/read-all)', () => {
    it('enforces auth, validates message body, resolves counterparty org & defaults', async () => {
      const unauth = await srv.apiJson('/api/messages', { method: 'POST', body: { body: 'hi' } });
      expect(unauth.status).toBe(401);

      const emptyBody = await srv.apiJson('/api/messages', {
        method: 'POST',
        token: bizNorthstarToken,
        body: { body: '   ' },
      });
      expect(emptyBody.status).toBe(400);

      // Explicit counterparty and applicationId
      const ok1 = await srv.apiJson<{ message: { recipientName: string; threadSubject: string; senderOrgId: string } }>(
        '/api/messages',
        {
          method: 'POST',
          token: bizNorthstarToken,
          body: {
            applicationId: 'APP-2026-014',
            threadSubject: 'Covenant clarification',
            recipientOrgId: 'org-lender-atlantic',
            body: '  Uploaded equity proof.  ',
          },
        }
      );
      expect(ok1.status).toBe(200);
      expect(ok1.data.message.recipientName).toContain('Atlantic');
      expect(ok1.data.message.threadSubject).toBe('Covenant clarification');
      expect(ok1.data.message.senderOrgId).toBe('org-biz-northstar');

      // Omitted optional fields + unknown recipient fallback
      const ok2 = await srv.apiJson<{ message: { recipientName: string; threadSubject: string; recipientOrgId: string } }>(
        '/api/messages',
        {
          method: 'POST',
          token: bizNorthstarToken,
          body: { body: 'General inquiry message' },
        }
      );
      expect(ok2.status).toBe(200);
      expect(ok2.data.message.threadSubject).toBe('Financing Workspace Inquiry');
      expect(ok2.data.message.recipientOrgId).toBe('org-lender-atlantic');
      expect(ok2.data.message.recipientName).toBe('Counterparty Organization');
    });

    it('marks only actor organization notifications as read', async () => {
      const unauth = await srv.apiJson('/api/notifications/read-all', { method: 'POST' });
      expect(unauth.status).toBe(401);

      const res = await srv.apiJson<{ ok: boolean }>('/api/notifications/read-all', {
        method: 'POST',
        token: bizNorthstarToken,
      });
      expect(res.status).toBe(200);
      expect(res.data.ok).toBe(true);

      const db = demoStore.getDatabase();
      const northstarUnread = db.notifications.filter((n) => n.organizationId === 'org-biz-northstar' && !n.read);
      const lenderUnread = db.notifications.filter((n) => n.organizationId === 'org-lender-atlantic' && !n.read);
      expect(northstarUnread.length).toBe(0);
      expect(lenderUnread.length).toBeGreaterThan(0);
    });
  });

  // =========================================================================
  // 2. ADMIN GOVERNANCE
  // =========================================================================
  describe('Admin Governance endpoints', () => {
    it('POST /api/admin/users/:id/status handles auth, RBAC, validation, self-suspend block, and status toggle', async () => {
      expect((await srv.apiJson('/api/admin/users/usr-biz-2/status', { method: 'POST', body: { status: 'suspended' } })).status).toBe(401);
      expect((await srv.apiJson('/api/admin/users/usr-biz-2/status', { method: 'POST', token: bizNorthstarToken, body: { status: 'suspended' } })).status).toBe(403);
      expect((await srv.apiJson('/api/admin/users/usr-biz-2/status', { method: 'POST', token: adminToken, body: { status: 'banned' } })).status).toBe(400);
      expect((await srv.apiJson('/api/admin/users/usr-missing/status', { method: 'POST', token: adminToken, body: { status: 'suspended' } })).status).toBe(404);
      expect((await srv.apiJson('/api/admin/users/usr-admin-1/status', { method: 'POST', token: adminToken, body: { status: 'suspended' } })).status).toBe(400);

      // Admin setting own status to active is permitted
      const selfActive = await srv.apiJson<{ user: { status: string; passwordHash?: string } }>(
        '/api/admin/users/usr-admin-1/status',
        { method: 'POST', token: adminToken, body: { status: 'active' } }
      );
      expect(selfActive.status).toBe(200);
      expect(selfActive.data.user.status).toBe('active');
      expect(selfActive.data.user.passwordHash).toBeUndefined();

      const suspendRes = await srv.apiJson<{ user: { status: string } }>(
        '/api/admin/users/usr-biz-2/status',
        { method: 'POST', token: adminToken, body: { status: 'suspended' } }
      );
      expect(suspendRes.status).toBe(200);
      expect(suspendRes.data.user.status).toBe('suspended');

      const reactivateRes = await srv.apiJson<{ user: { status: string } }>(
        '/api/admin/users/usr-biz-2/status',
        { method: 'POST', token: adminToken, body: { status: 'active' } }
      );
      expect(reactivateRes.status).toBe(200);
      expect(reactivateRes.data.user.status).toBe('active');
    });

    it('POST /api/admin/organizations/:id/verify updates organization and linked company verification status', async () => {
      expect((await srv.apiJson('/api/admin/organizations/org-biz-coastline/verify', { method: 'POST', body: { verificationStatus: 'demo_verified' } })).status).toBe(401);
      expect((await srv.apiJson('/api/admin/organizations/org-biz-coastline/verify', { method: 'POST', token: lenderAtlanticAnalystToken, body: { verificationStatus: 'demo_verified' } })).status).toBe(403);
      expect((await srv.apiJson('/api/admin/organizations/org-missing/verify', { method: 'POST', token: adminToken, body: { verificationStatus: 'demo_verified' } })).status).toBe(404);

      const withNote = await srv.apiJson<{ organization: { verificationStatus: string; verificationNote?: string } }>(
        '/api/admin/organizations/org-biz-coastline/verify',
        { method: 'POST', token: adminToken, body: { verificationStatus: 'demo_verified', note: 'Registry validated' } }
      );
      expect(withNote.status).toBe(200);
      expect(withNote.data.organization.verificationStatus).toBe('demo_verified');
      expect(withNote.data.organization.verificationNote).toBe('Registry validated');
      expect(demoStore.getDatabase().companies.find((c) => c.organizationId === 'org-biz-coastline')?.verificationStatus).toBe('demo_verified');

      // Pending without note keeps previous verificationNote
      const pendingNoNote = await srv.apiJson<{ organization: { verificationStatus: string; verificationNote?: string } }>(
        '/api/admin/organizations/org-biz-coastline/verify',
        { method: 'POST', token: adminToken, body: { verificationStatus: 'demo_pending' } }
      );
      expect(pendingNoNote.status).toBe(200);
      expect(pendingNoNote.data.organization.verificationNote).toBe('Registry validated');

      // Rejected does not overwrite company verificationStatus to rejected
      const rejected = await srv.apiJson<{ organization: { verificationStatus: string } }>(
        '/api/admin/organizations/org-biz-coastline/verify',
        { method: 'POST', token: adminToken, body: { verificationStatus: 'rejected', note: 'Incomplete UBO' } }
      );
      expect(rejected.status).toBe(200);
      expect(demoStore.getDatabase().companies.find((c) => c.organizationId === 'org-biz-coastline')?.verificationStatus).toBe('demo_pending');

      // Non-company lender org
      const lenderOrg = await srv.apiJson<{ organization: { verificationStatus: string } }>(
        '/api/admin/organizations/org-lender-mercantile/verify',
        { method: 'POST', token: adminToken, body: { verificationStatus: 'demo_verified' } }
      );
      expect(lenderOrg.status).toBe(200);
    });

    it('POST /api/admin/applications/:id/flag sets and clears review flag', async () => {
      expect((await srv.apiJson('/api/admin/applications/APP-2026-014/flag', { method: 'POST', body: { flaggedReason: 'AML check' } })).status).toBe(401);
      expect((await srv.apiJson('/api/admin/applications/APP-2026-014/flag', { method: 'POST', token: bizNorthstarToken, body: { flaggedReason: 'AML check' } })).status).toBe(403);
      expect((await srv.apiJson('/api/admin/applications/APP-MISSING/flag', { method: 'POST', token: adminToken, body: { flaggedReason: 'AML check' } })).status).toBe(404);

      const flagged = await srv.apiJson<{ application: { flaggedReason?: string } }>(
        '/api/admin/applications/APP-2026-014/flag',
        { method: 'POST', token: adminToken, body: { flaggedReason: '  Requires enhanced KYB  ' } }
      );
      expect(flagged.status).toBe(200);
      expect(flagged.data.application.flaggedReason).toBe('Requires enhanced KYB');

      const cleared = await srv.apiJson<{ application: { flaggedReason?: string } }>(
        '/api/admin/applications/APP-2026-014/flag',
        { method: 'POST', token: adminToken, body: { flaggedReason: '   ' } }
      );
      expect(cleared.status).toBe(200);
      expect(cleared.data.application.flaggedReason).toBeUndefined();
    });

    it('PATCH /api/admin/contact-inquiries/:id updates inquiry status', async () => {
      expect((await srv.apiJson('/api/admin/contact-inquiries/inq-1', { method: 'PATCH', body: { status: 'reviewed' } })).status).toBe(401);
      expect((await srv.apiJson('/api/admin/contact-inquiries/inq-1', { method: 'PATCH', token: bizNorthstarToken, body: { status: 'reviewed' } })).status).toBe(403);

      // Test undefined contactInquiries fallback
      const db = demoStore.getDatabase();
      (db as { contactInquiries?: unknown[] }).contactInquiries = undefined;
      expect((await srv.apiJson('/api/admin/contact-inquiries/inq-missing', { method: 'PATCH', token: adminToken, body: { status: 'reviewed' } })).status).toBe(404);

      const created = await srv.apiJson<{ inquiry: { id: string } }>('/api/public/contact', {
        method: 'POST',
        body: { name: 'Jane Doe', email: 'jane@corp.example', message: 'Need enterprise demo' },
      });
      expect(created.status).toBe(200);

      const patched = await srv.apiJson<{ inquiry: { status: string } }>(
        `/api/admin/contact-inquiries/${created.data.inquiry.id}`,
        { method: 'PATCH', token: adminToken, body: { status: 'resolved' } }
      );
      expect(patched.status).toBe(200);
      expect(patched.data.inquiry.status).toBe('resolved');
    });

    it('PUT /api/admin/risk-profiles/:id enforces allowed roles and updates profile', async () => {
      const profiles = demoStore.getDatabase().riskMethodologyProfiles ?? [];
      expect(profiles.length).toBeGreaterThan(0);
      const profileId = profiles[0].id;

      expect((await srv.apiJson(`/api/admin/risk-profiles/${profileId}`, { method: 'PUT', body: { version: '2.0' } })).status).toBe(401);
      expect((await srv.apiJson(`/api/admin/risk-profiles/${profileId}`, { method: 'PUT', token: bizNorthstarToken, body: { version: '2.0' } })).status).toBe(403);
      expect((await srv.apiJson(`/api/admin/risk-profiles/${profileId}`, { method: 'PUT', token: lenderAtlanticAnalystToken, body: { version: '2.0' } })).status).toBe(403);

      const byRiskOfficer = await srv.apiJson<{ profile: { id: string; version: string } }>(
        `/api/admin/risk-profiles/${profileId}`,
        { method: 'PUT', token: lenderAtlanticRiskToken, body: { id: 'tampered', version: '2.1-risk' } }
      );
      expect(byRiskOfficer.status).toBe(200);
      expect(byRiskOfficer.data.profile.id).toBe(profileId);
      expect(byRiskOfficer.data.profile.version).toBe('2.1-risk');

      const byInstAdmin = await srv.apiJson<{ profile: { version: string } }>(
        `/api/admin/risk-profiles/${profileId}`,
        { method: 'PUT', token: lenderAtlanticInstAdminToken, body: { version: '2.2-inst' } }
      );
      expect(byInstAdmin.status).toBe(200);
      expect(byInstAdmin.data.profile.version).toBe('2.2-inst');

      // Test undefined riskMethodologyProfiles fallback + 404
      (demoStore.getDatabase() as { riskMethodologyProfiles?: unknown[] }).riskMethodologyProfiles = undefined;
      expect((await srv.apiJson('/api/admin/risk-profiles/nonexistent', { method: 'PUT', token: adminToken, body: {} })).status).toBe(404);
    });

    it('PUT /api/admin/classification-rules validates, updates existing, and inserts new rule', async () => {
      expect((await srv.apiJson('/api/admin/classification-rules', { method: 'PUT', body: { countryCode: 'CH' } })).status).toBe(401);
      expect((await srv.apiJson('/api/admin/classification-rules', { method: 'PUT', token: lenderAtlanticRiskToken, body: { countryCode: 'CH' } })).status).toBe(403);
      expect((await srv.apiJson('/api/admin/classification-rules', { method: 'PUT', token: adminToken, body: {} })).status).toBe(400);

      const existingRule = demoStore.getDatabase().classificationRules[0];
      const updated = await srv.apiJson<{ rule: { countryCode: string } }>('/api/admin/classification-rules', {
        method: 'PUT',
        token: adminToken,
        body: { ...existingRule, notes: 'Updated SME threshold' },
      });
      expect(updated.status).toBe(200);
      expect(updated.data.rule.countryCode).toBe(existingRule.countryCode);

      // Insert new country rule with undefined classificationRules fallback
      (demoStore.getDatabase() as { classificationRules?: unknown[] }).classificationRules = undefined;
      const inserted = await srv.apiJson<{ rule: { countryCode: string } }>('/api/admin/classification-rules', {
        method: 'PUT',
        token: adminToken,
        body: { ...existingRule, countryCode: 'JP', currency: 'JPY' },
      });
      expect(inserted.status).toBe(200);
      expect(inserted.data.rule.countryCode).toBe('JP');
    });
  });

  // =========================================================================
  // 3. GLOBAL INVESTMENT & EXPANSION MODULE
  // =========================================================================
  describe('Expansion Module (/api/expansion/* & /api/admin/expansion/verify/*)', () => {
    it('GET /api/expansion/catalog applies overrides (portal URL, website URL, source URL, and no URL) and defaults', async () => {
      // Unmodified catalog with undefined overrides & weights fallback
      const db = demoStore.getDatabase();
      (db as { expansionOverrides?: unknown }).expansionOverrides = undefined;
      (db as { expansionWeightsConfig?: unknown }).expansionWeightsConfig = undefined;

      const baseRes = await srv.apiJson<{
        countries: { code: string; verificationStatus: string }[];
        banks: { id: string }[];
        rules: { id: string }[];
        incentives: { id: string }[];
        defaultWeights: { industryEcosystemPct: number };
      }>('/api/expansion/catalog');
      expect(baseRes.status).toBe(200);
      expect(baseRes.data.countries.length).toBeGreaterThan(0);
      expect(baseRes.data.defaultWeights.industryEcosystemPct).toBeGreaterThan(0);

      const bankId = baseRes.data.banks[0].id;
      const ruleId = baseRes.data.rules[0].id;
      const incId = baseRes.data.incentives[0].id;

      // Apply verification overrides across entity types
      expect((await srv.apiJson('/api/admin/expansion/verify/country/NL', { method: 'PUT', body: { verificationStatus: 'Verified' } })).status).toBe(401);
      expect((await srv.apiJson('/api/admin/expansion/verify/country/NL', { method: 'PUT', token: bizAlpineToken, body: { verificationStatus: 'Verified' } })).status).toBe(403);
      expect((await srv.apiJson('/api/admin/expansion/verify/country/NL', { method: 'PUT', token: adminToken, body: { verificationStatus: 'Bogus' } })).status).toBe(400);

      // Country override with officialSourceUrl (hits officialInvestmentPortalUrl branch)
      const ovCountry = await srv.apiJson('/api/admin/expansion/verify/country/NL', {
        method: 'PUT',
        token: adminToken,
        body: { verificationStatus: 'Verified', officialSourceUrl: 'https://investinholland.example', reviewerNote: 'Checked 2026' },
      });
      expect(ovCountry.status).toBe(200);

      // Bank override with officialSourceUrl (hits officialWebsite branch)
      expect((await srv.apiJson(`/api/admin/expansion/verify/bank/${bankId}`, {
        method: 'PUT',
        token: adminToken,
        body: { verificationStatus: 'Verified', officialSourceUrl: 'https://bank-official.example' },
      })).status).toBe(200);

      // Rule override with officialSourceUrl (neither portalUrl nor website)
      expect((await srv.apiJson(`/api/admin/expansion/verify/rule/${ruleId}`, {
        method: 'PUT',
        token: adminToken,
        body: { verificationStatus: 'Requires Review', officialSourceUrl: 'https://rule-source.example' },
      })).status).toBe(200);

      // Incentive override WITHOUT officialSourceUrl or reviewerNote
      expect((await srv.apiJson(`/api/admin/expansion/verify/incentive/${incId}`, {
        method: 'PUT',
        token: adminToken,
        body: { verificationStatus: 'Outdated' },
      })).status).toBe(200);

      const overriddenRes = await srv.apiJson<{
        countries: { code: string; verificationStatus: string; officialInvestmentPortalUrl?: string }[];
        banks: { id: string; officialWebsite?: string }[];
        incentives: { id: string; verificationStatus: string }[];
      }>('/api/expansion/catalog');
      expect(overriddenRes.status).toBe(200);
      expect(overriddenRes.data.countries.find((c) => c.code === 'NL')?.officialInvestmentPortalUrl).toBe('https://investinholland.example');
      expect(overriddenRes.data.banks.find((b) => b.id === bankId)?.officialWebsite).toBe('https://bank-official.example');
      expect(overriddenRes.data.incentives.find((i) => i.id === incId)?.verificationStatus).toBe('Outdated');
    });

    it('POST /api/expansion/score validates input and supports explicit, db, and default weights', async () => {
      expect((await srv.apiJson('/api/expansion/score', { method: 'POST', body: {} })).status).toBe(400);

      const validInput = {
        industryId: 'healthcare',
        objectiveId: 'subsidiary',
        budgetCurrency: 'EUR',
        budgetAmount: 500_000,
        priorityTaxIncentives: true,
      };
      const withCustomWeights = await srv.apiJson<{ results: unknown[] }>('/api/expansion/score', {
        method: 'POST',
        body: {
          input: validInput,
          weights: {
            industryEcosystemPct: 30,
            marketPotentialPct: 20,
            taxationAndIncentivesPct: 15,
            operatingCostsPct: 15,
            regulatoryAccessibilityPct: 10,
            infrastructurePct: 10,
          },
        },
      });
      expect(withCustomWeights.status).toBe(200);
      expect(withCustomWeights.data.results.length).toBeGreaterThan(0);

      // DB weights
      const withDbWeights = await srv.apiJson<{ results: unknown[] }>('/api/expansion/score', {
        method: 'POST',
        body: { input: validInput },
      });
      expect(withDbWeights.status).toBe(200);

      // Default weights fallback when db.expansionWeightsConfig is undefined
      (demoStore.getDatabase() as { expansionWeightsConfig?: unknown }).expansionWeightsConfig = undefined;
      const withFallbackWeights = await srv.apiJson<{ results: unknown[] }>('/api/expansion/score', {
        method: 'POST',
        body: { input: validInput },
      });
      expect(withFallbackWeights.status).toBe(200);
    });

    it('GET /api/expansion/guide/:countryCode/:industryId handles 404 and query variants', async () => {
      expect((await srv.apiJson('/api/expansion/guide/ZZ/healthcare')).status).toBe(404);
      expect((await srv.apiJson('/api/expansion/guide/NL/unknown_ind')).status).toBe(404);

      (demoStore.getDatabase() as { expansionOverrides?: unknown }).expansionOverrides = undefined;
      const defaultGuide = await srv.apiJson<{ country: { code: string }; selectedStructureId: string; requiredDocuments: unknown[] }>(
        '/api/expansion/guide/nl/healthcare'
      );
      expect(defaultGuide.status).toBe(200);
      expect(defaultGuide.data.country.code).toBe('NL');
      expect(defaultGuide.data.selectedStructureId.length).toBeGreaterThan(0);

      const customGuide = await srv.apiJson<{ selectedStructureId: string }>(
        '/api/expansion/guide/NL/healthcare?structure=nl_bv&ownership=domestic&regulated=false'
      );
      expect(customGuide.status).toBe(200);
      expect(customGuide.data.selectedStructureId).toBe('nl_bv');
    });

    it('GET/POST/PUT/DELETE /api/expansion/projects enforces tenant isolation, roles, and CRUD', async () => {
      expect((await srv.apiJson('/api/expansion/projects')).status).toBe(401);
      expect((await srv.apiJson('/api/expansion/projects', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/expansion/projects/proj-exp-nl-medtech', { method: 'PUT', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/expansion/projects/proj-exp-nl-medtech', { method: 'DELETE' })).status).toBe(401);

      // GET scoped vs admin
      const bizList = await srv.apiJson<{ projects: { organizationId: string }[] }>('/api/expansion/projects', {
        token: bizAlpineToken,
      });
      expect(bizList.status).toBe(200);
      expect(bizList.data.projects.every((p) => p.organizationId === 'org-biz-alpine')).toBe(true);

      const adminList = await srv.apiJson<{ projects: unknown[] }>('/api/expansion/projects', { token: adminToken });
      expect(adminList.status).toBe(200);
      expect(adminList.data.projects.length).toBeGreaterThanOrEqual(bizList.data.projects.length);

      // POST RBAC & validation
      expect((await srv.apiJson('/api/expansion/projects', {
        method: 'POST',
        token: lenderAtlanticAnalystToken,
        body: { destinationCountryCode: 'NL', industryId: 'healthcare' },
      })).status).toBe(403);

      expect((await srv.apiJson('/api/expansion/projects', {
        method: 'POST',
        token: bizAlpineToken,
        body: { destinationCountryCode: 'NL' },
      })).status).toBe(400);

      // Minimal business creation (defaults)
      const createdMin = await srv.apiJson<{ project: { id: string; title: string; budgetAmount: number | null } }>(
        '/api/expansion/projects',
        {
          method: 'POST',
          token: bizAlpineToken,
          body: { destinationCountryCode: 'FR', industryId: 'technology' },
        }
      );
      expect(createdMin.status).toBe(200);
      expect(createdMin.data.project.title).toContain('France');
      expect(createdMin.data.project.budgetAmount).toBeNull();

      // Partner/Admin creation with full arrays & unknown country/industry fallback in title
      (demoStore.getDatabase() as { investmentProjects?: unknown[] }).investmentProjects = undefined;
      const createdFull = await srv.apiJson<{ project: { id: string; title: string; budgetAmount: number } }>(
        '/api/expansion/projects',
        {
          method: 'POST',
          token: partnerToken,
          body: {
            companyId: 'comp-alpine',
            destinationCountryCode: 'XX',
            industryId: 'custom_sector',
            destinationRegion: 'Zurich',
            subSector: 'Robotics',
            objectiveId: 'branch',
            legalStructureId: 'custom_struct',
            currency: 'EUR',
            budgetAmount: 500_000,
            status: 'Comparing options',
            notes: 'Partner-staged expansion',
            comparedCountries: ['CH', 'FR'],
            completedFormationStepIds: ['s1'],
            checkedDocumentIds: ['d1'],
            savedIncentiveIds: ['i1'],
            savedBankIds: ['b1'],
            savedContactIds: ['c1'],
          },
        }
      );
      expect(createdFull.status).toBe(200);
      expect(createdFull.data.project.title).toBe('XX — custom_sector');
      expect(createdFull.data.project.budgetAmount).toBe(500_000);

      // PUT / DELETE cross-org & 404
      const projId = createdFull.data.project.id;
      expect((await srv.apiJson('/api/expansion/projects/missing', { method: 'PUT', token: bizAlpineToken, body: {} })).status).toBe(404);
      expect((await srv.apiJson(`/api/expansion/projects/${projId}`, { method: 'PUT', token: bizGenevaToken, body: { status: 'Archived' } })).status).toBe(403);

      const updatedByAdmin = await srv.apiJson<{ project: { status: string } }>(`/api/expansion/projects/${projId}`, {
        method: 'PUT',
        token: adminToken,
        body: { status: 'Executing setup' },
      });
      expect(updatedByAdmin.status).toBe(200);
      expect(updatedByAdmin.data.project.status).toBe('Executing setup');

      expect((await srv.apiJson('/api/expansion/projects/missing', { method: 'DELETE', token: adminToken })).status).toBe(404);
      expect((await srv.apiJson(`/api/expansion/projects/${projId}`, { method: 'DELETE', token: bizGenevaToken })).status).toBe(403);

      const deleted = await srv.apiJson<{ ok: boolean }>(`/api/expansion/projects/${projId}`, {
        method: 'DELETE',
        token: adminToken,
      });
      expect(deleted.status).toBe(200);
      expect(deleted.data.ok).toBe(true);

      // Undefined investmentProjects on GET / PUT / DELETE and empty companies 404 on POST
      const db = demoStore.getDatabase();
      (db as { investmentProjects?: unknown[] }).investmentProjects = undefined;
      expect((await srv.apiJson<{ projects: unknown[] }>('/api/expansion/projects', { token: adminToken })).data.projects).toEqual([]);
      (db as { investmentProjects?: unknown[] }).investmentProjects = undefined;
      expect((await srv.apiJson('/api/expansion/projects/any', { method: 'PUT', token: adminToken, body: {} })).status).toBe(404);
      (db as { investmentProjects?: unknown[] }).investmentProjects = undefined;
      expect((await srv.apiJson('/api/expansion/projects/any', { method: 'DELETE', token: adminToken })).status).toBe(404);

      db.companies = [];
      expect((await srv.apiJson('/api/expansion/projects', {
        method: 'POST',
        token: adminToken,
        body: { destinationCountryCode: 'NL', industryId: 'healthcare' },
      })).status).toBe(404);
    });

    it('POST /api/expansion/enquiries handles validation, anonymous and authenticated enquiries', async () => {
      expect((await srv.apiJson('/api/expansion/enquiries', { method: 'POST', body: { contactId: 'c1' } })).status).toBe(400);

      (demoStore.getDatabase() as { expansionEnquiries?: unknown[] }).expansionEnquiries = undefined;
      const anonRes = await srv.apiJson<{ enquiry: { contactName: string; countryCode: string; companyName: string } }>(
        '/api/expansion/enquiries',
        {
          method: 'POST',
          body: {
            contactId: 'cnt-nl-nfia',
            senderName: 'Visitor One',
            senderEmail: 'visitor@corp.example',
            projectSummary: 'Exploring Benelux logistics warehouse.',
          },
        }
      );
      expect(anonRes.status).toBe(200);
      expect(anonRes.data.enquiry.contactName).toBe('Investment Contact');
      expect(anonRes.data.enquiry.countryCode).toBe('NL');
      expect(anonRes.data.enquiry.companyName).toBe('Prospective Investor');

      const authRes = await srv.apiJson<{ enquiry: { organizationId: string; countryCode: string } }>(
        '/api/expansion/enquiries',
        {
          method: 'POST',
          token: bizAlpineToken,
          body: {
            contactId: 'cnt-fr-bf',
            contactName: 'Business France',
            countryCode: 'FR',
            senderName: 'Lukas Meyer',
            senderEmail: 'lukas@alpine.example',
            companyName: 'Alpine Manufacturing AG',
            projectSummary: 'Setting up Lyon R&D SAS.',
          },
        }
      );
      expect(authRes.status).toBe(200);
      expect(authRes.data.enquiry.organizationId).toBe('org-biz-alpine');
      expect(authRes.data.enquiry.countryCode).toBe('FR');
    });
  });

  // =========================================================================
  // 4. GUARANTEES & TRADE PROTECTION + CURATOR ADMIN
  // =========================================================================
  describe('Guarantees, Trade Protection & Curator Admin', () => {
    it('GET /api/guarantees/catalogue respects includeDemo filter and undefined array fallbacks', async () => {
      const withDemo = await srv.apiJson<{ programmes: { isDemo: boolean }[]; countries: { verifiedProgrammesCount: number }[] }>(
        '/api/guarantees/catalogue'
      );
      expect(withDemo.status).toBe(200);
      expect(withDemo.data.programmes.some((p) => p.isDemo)).toBe(true);

      const withoutDemo = await srv.apiJson<{ programmes: { isDemo: boolean }[] }>(
        '/api/guarantees/catalogue?includeDemo=false'
      );
      expect(withoutDemo.status).toBe(200);
      expect(withoutDemo.data.programmes.every((p) => !p.isDemo)).toBe(true);

      // Undefined array fallbacks
      const db = demoStore.getDatabase();
      (db as { guaranteeInstitutions?: unknown[] }).guaranteeInstitutions = undefined;
      (db as { guaranteeProgrammes?: unknown[] }).guaranteeProgrammes = undefined;
      (db as { guaranteeProgrammeRules?: unknown[] }).guaranteeProgrammeRules = undefined;
      (db as { guaranteeProgrammeDocuments?: unknown[] }).guaranteeProgrammeDocuments = undefined;
      (db as { guaranteeProgrammeBanks?: unknown[] }).guaranteeProgrammeBanks = undefined;
      (db as { guaranteeProgrammeVersions?: unknown[] }).guaranteeProgrammeVersions = undefined;
      (db as { guaranteeProgrammeStatusHistory?: unknown[] }).guaranteeProgrammeStatusHistory = undefined;
      (db as { insuranceProviders?: unknown[] }).insuranceProviders = undefined;
      (db as { insuranceProducts?: unknown[] }).insuranceProducts = undefined;
      const emptyCat = await srv.apiJson<{ programmes: unknown[] }>('/api/guarantees/catalogue');
      expect(emptyCat.status).toBe(200);
      expect(emptyCat.data.programmes).toEqual([]);
    });

    it('POST /api/guarantees/assessments handles validation, visitor, business, and admin without company', async () => {
      expect((await srv.apiJson('/api/guarantees/assessments', { method: 'POST', body: {} })).status).toBe(400);

      const answers = {
        countryCode: 'CH',
        regionCode: 'ZH',
        sector: 'Precision Manufacturing & CNC',
        employees: 25,
        annualTurnover: 2_000_000,
        balanceSheetTotal: 1_500_000,
        turnoverCurrency: 'EUR',
        companyAgeYears: 6,
        financingPurpose: 'equipment',
        requestedAmount: 200_000,
        requestedCurrency: 'CHF',
        termMonths: 60,
        exportSharePct: 30,
        isWomanLed: false,
        isViableOrPositiveCashflow: true,
      };

      const guest = await srv.apiJson<{ assessment: { companyId: string; createdBy: string } }>(
        '/api/guarantees/assessments',
        { method: 'POST', body: { answers, includeDemo: true } }
      );
      expect(guest.status).toBe(200);
      expect(guest.data.assessment.companyId).toBe('guest');
      expect(guest.data.assessment.createdBy).toBe('Visitor');

      (demoStore.getDatabase() as { eligibilityAssessments?: unknown[] }).eligibilityAssessments = undefined;
      const biz = await srv.apiJson<{ assessment: { companyId: string; organizationId: string } }>(
        '/api/guarantees/assessments',
        { method: 'POST', token: bizAlpineToken, body: { answers, includeDemo: true } }
      );
      expect(biz.status).toBe(200);
      expect(biz.data.assessment.companyId).toBe('comp-alpine');

      // Admin without company + empty countryCode + undefined catalogue arrays
      const db = demoStore.getDatabase();
      (db as { guaranteeProgrammes?: unknown[] }).guaranteeProgrammes = undefined;
      (db as { guaranteeInstitutions?: unknown[] }).guaranteeInstitutions = undefined;
      (db as { guaranteeProgrammeRules?: unknown[] }).guaranteeProgrammeRules = undefined;
      const adminAssess = await srv.apiJson<{ assessment: { companyId: string } }>(
        '/api/guarantees/assessments',
        { method: 'POST', token: adminToken, body: { answers: { ...answers, countryCode: '' } } }
      );
      expect(adminAssess.status).toBe(200);
      expect(adminAssess.data.assessment.companyId).toBe('guest');
    });

    it('POST /api/guarantees/calculator & /api/guarantees/trade-protection/match cover valid & error paths', async () => {
      const badCalc = await srv.apiJson('/api/guarantees/calculator', {
        method: 'POST',
        body: { currency: 'INVALID', mode: 'principal_based', requestedLoanAmount: -10, guaranteePct: 120, capAmount: null },
      });
      expect(badCalc.status).toBe(400);

      const goodCalc = await srv.apiJson<{ result: { valid: boolean; effectiveCoveredAmount: number } }>(
        '/api/guarantees/calculator',
        {
          method: 'POST',
          body: { currency: 'CHF', mode: 'principal_based', requestedLoanAmount: 300_000, guaranteePct: 70, capAmount: 150_000 },
        }
      );
      expect(goodCalc.status).toBe(200);
      expect(goodCalc.data.result.valid).toBe(true);
      expect(goodCalc.data.result.effectiveCoveredAmount).toBe(150_000);

      // Trade protection: zero matches
      const noMatch = await srv.apiJson<{ verifiedMatchCount: number; message: string }>(
        '/api/guarantees/trade-protection/match',
        { method: 'POST', body: {} }
      );
      expect(noMatch.status).toBe(200);
      expect(noMatch.data.verifiedMatchCount).toBe(0);
      expect(noMatch.data.message).toMatch(/No verified trade credit insurance/i);

      // Trade protection: demo match
      const demoMatch = await srv.apiJson<{ products: unknown[]; message: string }>(
        '/api/guarantees/trade-protection/match',
        {
          method: 'POST',
          body: {
            protectionNeed: 'export',
            countryCode: 'CH',
            annualTurnover: 1_000_000,
            turnoverCurrency: 'EUR',
            includeDemo: true,
          },
        }
      );
      expect(demoMatch.status).toBe(200);
      expect(demoMatch.data.products.length).toBeGreaterThan(0);
      expect(demoMatch.data.message).toMatch(/DEMO sample product/i);

      // Undefined insuranceProducts / insuranceProviders fallback
      const db = demoStore.getDatabase();
      (db as { insuranceProducts?: unknown[] }).insuranceProducts = undefined;
      (db as { insuranceProviders?: unknown[] }).insuranceProviders = undefined;
      expect((await srv.apiJson('/api/guarantees/trade-protection/match', { method: 'POST', body: {} })).status).toBe(200);
    });

    it('POST/PATCH /api/guarantees/applications & link-vault cover full lifecycle, fallbacks, and isolation', async () => {
      expect((await srv.apiJson('/api/guarantees/applications', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/guarantees/applications', { method: 'POST', token: lenderAtlanticAnalystToken, body: { programmeId: 'demo-prog-equipment' } })).status).toBe(403);
      // Admin org has no company
      expect((await srv.apiJson('/api/guarantees/applications', { method: 'POST', token: adminToken, body: { programmeId: 'demo-prog-equipment' } })).status).toBe(400);
      // Unknown programme (also with undefined guaranteeProgrammes fallback)
      const db0 = demoStore.getDatabase();
      const savedProgs0 = db0.guaranteeProgrammes;
      (db0 as { guaranteeProgrammes?: unknown[] }).guaranteeProgrammes = undefined;
      expect((await srv.apiJson('/api/guarantees/applications', { method: 'POST', token: bizNorthstarToken, body: { programmeId: 'prog-nonexistent' } })).status).toBe(404);
      db0.guaranteeProgrammes = savedProgs0;
      expect((await srv.apiJson('/api/guarantees/applications', { method: 'POST', token: bizNorthstarToken, body: { programmeId: 'prog-nonexistent' } })).status).toBe(404);

      // Create with principal_based exposure calculation, progDocs, consent, notes
      const created1 = await srv.apiJson<{
        guaranteeApplication: GuaranteeApplication;
        documents: GuaranteeApplicationDocument[];
      }>('/api/guarantees/applications', {
        method: 'POST',
        token: bizNorthstarToken,
        body: {
          programmeId: 'demo-prog-equipment',
          linkedFinancingApplicationId: 'APP-2026-014',
          linkedLenderOrgIds: ['org-lender-atlantic'],
          financingCurrency: 'CHF',
          requestedFinancingAmount: 300_000,
          consentSharedWithBanks: true,
          notes: '  CNC guarantee checklist  ',
        },
      });
      expect(created1.status).toBe(200);
      expect(created1.data.guaranteeApplication.estimatedCoveredAmount).toBe(150_000);
      expect(created1.data.guaranteeApplication.consentSharedWithBanks).toBe(true);
      expect(created1.data.documents.length).toBeGreaterThan(0);

      // Create for a programme with NO programmeDocuments, no matching institution, and invalid currency for calc
      const db = demoStore.getDatabase();
      const customProg: GuaranteeProgramme = {
        id: 'prog-fallback-docs-test',
        institutionId: 'inst-orphan-id',
        countryCode: 'CH',
        regionIds: [],
        name: 'Fallback Docs Programme',
        summary: 'Test',
        instrumentType: 'loan_guarantee',
        status: 'active',
        coveragePctMin: 50,
        coveragePctMax: 150, // invalid > 100 triggers !calc.valid branch
        coverageBasis: 'principal_based',
        capAmount: null,
        minLoanAmount: null,
        maxLoanAmount: null,
        currency: null,
        feeDescription: null,
        feeRatePct: null,
        maxTermMonths: null,
        deadlineDate: null,
        eligibleCompanySizes: null,
        eligibleSectors: null,
        excludedSectors: [],
        officialSourceUrl: 'https://example.invalid',
        lastVerifiedAt: '2026-11-01T00:00:00Z',
        verifiedBy: 'Admin',
        version: 1,
        isDemo: false,
      };
      db.guaranteeProgrammes!.push(customProg);
      (db as { guaranteeApplications?: unknown[] }).guaranteeApplications = undefined;
      (db as { guaranteeApplicationDocuments?: unknown[] }).guaranteeApplicationDocuments = undefined;
      (db as { guaranteeApplicationEvents?: unknown[] }).guaranteeApplicationEvents = undefined;

      const created2 = await srv.apiJson<{
        guaranteeApplication: GuaranteeApplication;
        documents: GuaranteeApplicationDocument[];
      }>('/api/guarantees/applications', {
        method: 'POST',
        token: bizNorthstarToken,
        body: {
          programmeId: customProg.id,
          financingCurrency: 'USD',
          requestedFinancingAmount: 100_000,
          consentSharedWithBanks: false,
        },
      });
      expect(created2.status).toBe(200);
      expect(created2.data.guaranteeApplication.institutionName).toBe('inst-orphan-id');
      expect(created2.data.guaranteeApplication.estimatedCoveredAmount).toBeNull();
      expect(created2.data.documents.length).toBe(2); // fallbackDocs

      // Create omitting financingCurrency & requestedFinancingAmount with undefined guaranteeInstitutions & guaranteeProgrammeDocuments
      (db as { guaranteeInstitutions?: unknown[] }).guaranteeInstitutions = undefined;
      (db as { guaranteeProgrammeDocuments?: unknown[] }).guaranteeProgrammeDocuments = undefined;
      const createdMinimal = await srv.apiJson<{ guaranteeApplication: GuaranteeApplication }>(
        '/api/guarantees/applications',
        { method: 'POST', token: bizNorthstarToken, body: { programmeId: customProg.id } }
      );
      expect(createdMinimal.status).toBe(200);
      expect(createdMinimal.data.guaranteeApplication.financingCurrency).toBeNull();
      expect(createdMinimal.data.guaranteeApplication.requestedFinancingAmount).toBeNull();

      const gaId = created2.data.guaranteeApplication.id;
      const slotId = created2.data.documents[0].id;

      // PATCH /api/guarantees/applications/:id (including undefined collection fallbacks)
      expect((await srv.apiJson(`/api/guarantees/applications/${gaId}`, { method: 'PATCH', body: {} })).status).toBe(401);
      const savedGapps = db.guaranteeApplications;
      (db as { guaranteeApplications?: unknown[] }).guaranteeApplications = undefined;
      expect((await srv.apiJson('/api/guarantees/applications/missing', { method: 'PATCH', token: bizNorthstarToken, body: {} })).status).toBe(404);
      expect((await srv.apiJson(`/api/guarantees/applications/missing/documents/${slotId}/link-vault`, { method: 'POST', token: bizNorthstarToken, body: {} })).status).toBe(404);
      db.guaranteeApplications = savedGapps;

      expect((await srv.apiJson('/api/guarantees/applications/missing', { method: 'PATCH', token: bizNorthstarToken, body: {} })).status).toBe(404);
      expect((await srv.apiJson(`/api/guarantees/applications/${gaId}`, { method: 'PATCH', token: bizAlpineToken, body: { notes: 'hack' } })).status).toBe(403);

      // Update with status, link, lenders, consent true (with undefined events array fallback)
      (db as { guaranteeApplicationEvents?: unknown[] }).guaranteeApplicationEvents = undefined;
      const patch1 = await srv.apiJson<{ guaranteeApplication: GuaranteeApplication }>(
        `/api/guarantees/applications/${gaId}`,
        {
          method: 'PATCH',
          token: bizNorthstarToken,
          body: {
            manualStatus: 'prepared',
            notes: 'Updated notes',
            linkedFinancingApplicationId: 'APP-2026-014',
            linkedLenderOrgIds: ['org-lender-atlantic'],
            consentSharedWithBanks: true,
          },
        }
      );
      expect(patch1.status).toBe(200);
      expect(patch1.data.guaranteeApplication.manualStatus).toBe('prepared');
      expect(patch1.data.guaranteeApplication.consentSharedWithBanks).toBe(true);

      // Withdraw consent & clear link
      const patch2 = await srv.apiJson<{ guaranteeApplication: GuaranteeApplication }>(
        `/api/guarantees/applications/${gaId}`,
        {
          method: 'PATCH',
          token: adminToken,
          body: {
            linkedFinancingApplicationId: '',
            consentSharedWithBanks: false,
          },
        }
      );
      expect(patch2.status).toBe(200);
      expect(patch2.data.guaranteeApplication.consentSharedWithBanks).toBe(false);

      // Metadata-only update (summaries.length === 0)
      const patch3 = await srv.apiJson<{ guaranteeApplication: GuaranteeApplication }>(
        `/api/guarantees/applications/${gaId}`,
        {
          method: 'PATCH',
          token: bizNorthstarToken,
          body: { notes: 'Metadata only' },
        }
      );
      expect(patch3.status).toBe(200);

      // Link Vault Document (including undefined docs/events fallbacks)
      expect((await srv.apiJson(`/api/guarantees/applications/${gaId}/documents/${slotId}/link-vault`, { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson(`/api/guarantees/applications/missing/documents/${slotId}/link-vault`, { method: 'POST', token: bizNorthstarToken, body: {} })).status).toBe(404);
      expect((await srv.apiJson(`/api/guarantees/applications/${gaId}/documents/${slotId}/link-vault`, { method: 'POST', token: bizAlpineToken, body: {} })).status).toBe(403);
      const savedGdocs = db.guaranteeApplicationDocuments;
      (db as { guaranteeApplicationDocuments?: unknown[] }).guaranteeApplicationDocuments = undefined;
      expect((await srv.apiJson(`/api/guarantees/applications/${gaId}/documents/missing-slot/link-vault`, { method: 'POST', token: bizNorthstarToken, body: {} })).status).toBe(404);
      db.guaranteeApplicationDocuments = savedGdocs;
      expect((await srv.apiJson(`/api/guarantees/applications/${gaId}/documents/${slotId}/link-vault`, { method: 'POST', token: bizNorthstarToken, body: { vaultDocumentId: 'doc-018-1' } })).status).toBe(404);

      (db as { guaranteeApplicationEvents?: unknown[] }).guaranteeApplicationEvents = undefined;
      const linked1 = await srv.apiJson<{ documentSlot: GuaranteeApplicationDocument }>(
        `/api/guarantees/applications/${gaId}/documents/${slotId}/link-vault`,
        { method: 'POST', token: bizNorthstarToken, body: { vaultDocumentId: 'doc-014-1', markUploaded: false } }
      );
      expect(linked1.status).toBe(200);
      expect(linked1.data.documentSlot.status).toBe('linked_from_vault');

      const linked2 = await srv.apiJson<{ documentSlot: GuaranteeApplicationDocument }>(
        `/api/guarantees/applications/${gaId}/documents/${slotId}/link-vault`,
        { method: 'POST', token: adminToken, body: { vaultDocumentId: 'doc-014-2', markUploaded: true } }
      );
      expect(linked2.status).toBe(200);
      expect(linked2.data.documentSlot.status).toBe('uploaded');
    });

    it('POST /api/guarantees/bank/reviews enforces AccessGrant, bounds validation, create & update', async () => {
      expect((await srv.apiJson('/api/guarantees/bank/reviews', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/guarantees/bank/reviews', { method: 'POST', token: bizNorthstarToken, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/guarantees/bank/reviews', { method: 'POST', token: lenderAtlanticAnalystToken, body: { financingApplicationId: 'MISSING', reviewStatus: 'pending_review' } })).status).toBe(404);

      // Lender without active AccessGrant on FIN-2026-000145
      expect((await srv.apiJson('/api/guarantees/bank/reviews', {
        method: 'POST',
        token: lenderAtlanticAnalystToken,
        body: { financingApplicationId: 'FIN-2026-000145', reviewStatus: 'confirmed' },
      })).status).toBe(403);

      // Invalid coverage pct & cap
      expect((await srv.apiJson('/api/guarantees/bank/reviews', {
        method: 'POST',
        token: lenderAtlanticAnalystToken,
        body: { financingApplicationId: 'APP-2026-014', reviewStatus: 'confirmed', confirmedCoveragePct: 120 },
      })).status).toBe(400);
      expect((await srv.apiJson('/api/guarantees/bank/reviews', {
        method: 'POST',
        token: lenderAtlanticAnalystToken,
        body: { financingApplicationId: 'APP-2026-014', reviewStatus: 'confirmed', confirmedCoveragePct: -5 },
      })).status).toBe(400);
      expect((await srv.apiJson('/api/guarantees/bank/reviews', {
        method: 'POST',
        token: lenderAtlanticAnalystToken,
        body: { financingApplicationId: 'APP-2026-014', reviewStatus: 'confirmed', confirmedCapAmount: -1 },
      })).status).toBe(400);

      // Create new review (atlantic on APP-2026-014)
      const created = await srv.apiJson<{ review: { id: string; reviewStatus: string } }>(
        '/api/guarantees/bank/reviews',
        {
          method: 'POST',
          token: lenderAtlanticAnalystToken,
          body: {
            financingApplicationId: 'APP-2026-014',
            reviewStatus: 'confirmed',
            confirmedCoveragePct: 70,
            confirmedCapAmount: 150_000,
            currency: 'USD',
            internalNotes: 'Confirmed guarantee letter on file',
          },
        }
      );
      expect(created.status).toBe(200);
      expect(created.data.review.reviewStatus).toBe('confirmed');

      // Update existing review (same lender + app, undefined optional fields)
      const updated = await srv.apiJson<{ review: { id: string; reviewStatus: string } }>(
        '/api/guarantees/bank/reviews',
        {
          method: 'POST',
          token: lenderAtlanticAnalystToken,
          body: {
            financingApplicationId: 'APP-2026-014',
            reviewStatus: 'rejected',
          },
        }
      );
      expect(updated.status).toBe(200);
      expect(updated.data.review.id).toBe(created.data.review.id);
      expect(updated.data.review.reviewStatus).toBe('rejected');

      // Admin bypasses AccessGrant and creates review with guaranteeApplicationId (and org.name empty fallback)
      const bgrDb = demoStore.getDatabase();
      (bgrDb as { bankGuaranteeReviews?: unknown[] }).bankGuaranteeReviews = undefined;
      const adminOrgObj = bgrDb.organizations.find((o) => o.id === 'org-platform-admin')!;
      const savedAdminOrgName = adminOrgObj.name;
      adminOrgObj.name = '';
      const adminRev = await srv.apiJson<{ review: { guaranteeApplicationId?: string; lenderOrgName: string } }>(
        '/api/guarantees/bank/reviews',
        {
          method: 'POST',
          token: adminToken,
          body: {
            financingApplicationId: 'FIN-2026-000145',
            guaranteeApplicationId: 'gapp-demo-alpine-1',
            reviewStatus: 'pending_review',
          },
        }
      );
      adminOrgObj.name = savedAdminOrgName;
      expect(adminRev.status).toBe(200);
      expect(adminRev.data.review.guaranteeApplicationId).toBe('gapp-demo-alpine-1');
      expect(adminRev.data.review.lenderOrgName).toBe('org-platform-admin');
    });

    it('Curator Admin endpoints cover permission assignment, programme CRUD, verify, rules, docs, config, insurers, bulk import & demo clear', async () => {
      // Curator permission assignment
      expect((await srv.apiJson('/api/guarantees/admin/users/usr-lender-1/curator', { method: 'POST', body: { canCurateGuarantees: true } })).status).toBe(401);
      expect((await srv.apiJson('/api/guarantees/admin/users/usr-lender-1/curator', { method: 'POST', token: lenderAtlanticAnalystToken, body: { canCurateGuarantees: true } })).status).toBe(403);
      expect((await srv.apiJson('/api/guarantees/admin/users/usr-missing/curator', { method: 'POST', token: adminToken, body: { canCurateGuarantees: true } })).status).toBe(404);

      const grantCurator = await srv.apiJson<{ user: { canCurateGuarantees?: boolean } }>(
        '/api/guarantees/admin/users/usr-lender-1/curator',
        { method: 'POST', token: adminToken, body: { canCurateGuarantees: true } }
      );
      expect(grantCurator.status).toBe(200);
      expect(grantCurator.data.user.canCurateGuarantees).toBe(true);

      // Non-curator forbidden across curator routes
      expect((await srv.apiJson('/api/guarantees/admin/programmes', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/guarantees/admin/programmes', { method: 'POST', token: bizNorthstarToken, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/guarantees/admin/programmes/demo-prog-equipment', { method: 'PUT', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/guarantees/admin/programmes/demo-prog-equipment', { method: 'PUT', token: bizNorthstarToken, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/guarantees/admin/programmes/demo-prog-equipment/verify', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/guarantees/admin/programmes/demo-prog-equipment/verify', { method: 'POST', token: bizNorthstarToken, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/guarantees/admin/programmes/demo-prog-equipment/rules', { method: 'PUT', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/guarantees/admin/programmes/demo-prog-equipment/rules', { method: 'PUT', token: bizNorthstarToken, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/guarantees/admin/programmes/demo-prog-equipment/documents', { method: 'PUT', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/guarantees/admin/programmes/demo-prog-equipment/documents', { method: 'PUT', token: bizNorthstarToken, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/guarantees/admin/config', { method: 'PUT', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/guarantees/admin/config', { method: 'PUT', token: bizNorthstarToken, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/guarantees/admin/insurance-providers/ins-allianz-trade', { method: 'PUT', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/guarantees/admin/insurance-providers/ins-allianz-trade', { method: 'PUT', token: bizNorthstarToken, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/guarantees/admin/import/preview', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/guarantees/admin/import/preview', { method: 'POST', token: bizNorthstarToken, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/guarantees/admin/import/commit', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/guarantees/admin/import/commit', { method: 'POST', token: bizNorthstarToken, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/guarantees/admin/demo/clear', { method: 'POST' })).status).toBe(401);
      expect((await srv.apiJson('/api/guarantees/admin/demo/clear', { method: 'POST', token: bizNorthstarToken })).status).toBe(403);

      // Delegated curator (usr-lender-1) creates programme: validation failures first
      expect((await srv.apiJson('/api/guarantees/admin/programmes', {
        method: 'POST',
        token: lenderAtlanticAnalystToken,
        body: { name: 'Missing fields' },
      })).status).toBe(400);
      expect((await srv.apiJson('/api/guarantees/admin/programmes', {
        method: 'POST',
        token: lenderAtlanticAnalystToken,
        body: { name: 'Active No URL', countryCode: 'CH', institutionId: 'demo-inst-ch-fund', status: 'active' },
      })).status).toBe(400);

      // Create minimal requires_confirmation programme (with undefined catalogue array fallbacks)
      const curDb = demoStore.getDatabase();
      const savedProgs = curDb.guaranteeProgrammes ?? [];
      (curDb as { guaranteeProgrammes?: unknown[] }).guaranteeProgrammes = undefined;
      (curDb as { guaranteeProgrammeVersions?: unknown[] }).guaranteeProgrammeVersions = undefined;
      (curDb as { guaranteeProgrammeStatusHistory?: unknown[] }).guaranteeProgrammeStatusHistory = undefined;
      expect((await srv.apiJson('/api/guarantees/admin/programmes/missing', { method: 'PUT', token: adminToken, body: {} })).status).toBe(404);
      expect((await srv.apiJson('/api/guarantees/admin/programmes/missing/verify', { method: 'POST', token: adminToken, body: {} })).status).toBe(404);
      const progMin = await srv.apiJson<{ programme: GuaranteeProgramme }>('/api/guarantees/admin/programmes', {
        method: 'POST',
        token: lenderAtlanticAnalystToken,
        body: { name: 'Curated Draft Scheme', countryCode: 'CH', institutionId: 'demo-inst-ch-fund' },
      });
      expect(progMin.status).toBe(200);
      expect(progMin.data.programme.status).toBe('requires_confirmation');
      curDb.guaranteeProgrammes!.push(...savedProgs);
      const draftId = progMin.data.programme.id;

      // Create active programme with explicit ID & currency
      const progActive = await srv.apiJson<{ programme: GuaranteeProgramme }>('/api/guarantees/admin/programmes', {
        method: 'POST',
        token: adminToken,
        body: {
          id: 'prog-curated-active-1',
          name: 'Curated Active Scheme',
          summary: 'Verified active scheme',
          countryCode: 'FR',
          institutionId: 'demo-inst-eu-growth',
          status: 'active',
          currency: 'eur',
          officialSourceUrl: 'https://official-guarantor.example/scheme',
        },
      });
      expect(progActive.status).toBe(200);
      expect(progActive.data.programme.currency).toBe('EUR');
      expect(progActive.data.programme.verifiedBy).toBeTruthy();

      // PUT programme: 404, activation without URL 400, full update with status change, minimal name-only update, partial update clearing currency/URL
      expect((await srv.apiJson('/api/guarantees/admin/programmes/missing', { method: 'PUT', token: adminToken, body: {} })).status).toBe(404);
      expect((await srv.apiJson(`/api/guarantees/admin/programmes/${draftId}`, { method: 'PUT', token: adminToken, body: { status: 'active' } })).status).toBe(400);

      (curDb as { guaranteeProgrammeVersions?: unknown[] }).guaranteeProgrammeVersions = undefined;
      (curDb as { guaranteeProgrammeStatusHistory?: unknown[] }).guaranteeProgrammeStatusHistory = undefined;
      const fullPut = await srv.apiJson<{ programme: GuaranteeProgramme }>(`/api/guarantees/admin/programmes/${draftId}`, {
        method: 'PUT',
        token: adminToken,
        body: {
          name: 'Curated Active Updated',
          summary: 'Updated summary',
          status: 'active',
          coverageBasis: 'principal_based',
          coveragePctMin: 50,
          coveragePctMax: 75,
          capAmount: 250_000,
          minLoanAmount: 20_000,
          maxLoanAmount: 1_000_000,
          currency: 'chf',
          feeDescription: '1% p.a.',
          feeRatePct: 1.0,
          maxTermMonths: 60,
          deadlineDate: '2028-12-31',
          officialSourceUrl: 'https://official-ch.example/scheme',
          curatorNotes: 'Activated',
          regionIds: ['reg-ch-zh'],
          changeSummary: 'Activated after source check',
          statusReason: 'Source verified',
        },
      });
      expect(fullPut.status).toBe(200);
      expect(fullPut.data.programme.version).toBe(2);

      // Minimal PUT omitting status, currency, officialSourceUrl
      const minPut = await srv.apiJson<{ programme: GuaranteeProgramme }>(`/api/guarantees/admin/programmes/${draftId}`, {
        method: 'PUT',
        token: adminToken,
        body: { name: 'Curated Active Renamed' },
      });
      expect(minPut.status).toBe(200);

      // Partial PUT clearing currency/URL with status change
      const partialPut = await srv.apiJson<{ programme: GuaranteeProgramme }>(`/api/guarantees/admin/programmes/${draftId}`, {
        method: 'PUT',
        token: adminToken,
        body: { status: 'paused', currency: null, officialSourceUrl: '' },
      });
      expect(partialPut.status).toBe(200);
      expect(partialPut.data.programme.currency).toBeNull();
      expect(partialPut.data.programme.officialSourceUrl).toBeNull();

      // POST /verify: 404, missing URL 400, verify with status change & note, verify with status change & NO note, re-verify without status change
      expect((await srv.apiJson('/api/guarantees/admin/programmes/missing/verify', { method: 'POST', token: adminToken, body: {} })).status).toBe(404);
      expect((await srv.apiJson(`/api/guarantees/admin/programmes/${draftId}/verify`, { method: 'POST', token: adminToken, body: {} })).status).toBe(400);

      (curDb as { guaranteeProgrammeVersions?: unknown[] }).guaranteeProgrammeVersions = undefined;
      (curDb as { guaranteeProgrammeStatusHistory?: unknown[] }).guaranteeProgrammeStatusHistory = undefined;
      const ver1 = await srv.apiJson<{ programme: GuaranteeProgramme }>(`/api/guarantees/admin/programmes/${draftId}/verify`, {
        method: 'POST',
        token: adminToken,
        body: { officialSourceUrl: 'https://verified.example', status: 'active', note: 'Annual audit passed' },
      });
      expect(ver1.status).toBe(200);
      expect(ver1.data.programme.status).toBe('active');

      // Status change WITHOUT note (hits fallback 'Verification recorded by curator')
      const verNoNote = await srv.apiJson<{ programme: GuaranteeProgramme }>(`/api/guarantees/admin/programmes/${draftId}/verify`, {
        method: 'POST',
        token: adminToken,
        body: { status: 'paused' },
      });
      expect(verNoNote.status).toBe(200);
      expect(verNoNote.data.programme.status).toBe('paused');

      const ver2 = await srv.apiJson<{ programme: GuaranteeProgramme }>(`/api/guarantees/admin/programmes/${draftId}/verify`, {
        method: 'POST',
        token: adminToken,
      });
      expect(ver2.status).toBe(200);

      // PUT rules & documents (including undefined arrays fallbacks)
      (curDb as { guaranteeProgrammeRules?: unknown[] }).guaranteeProgrammeRules = undefined;
      const rulesRes = await srv.apiJson<{ rules: unknown[] }>(`/api/guarantees/admin/programmes/${draftId}/rules`, {
        method: 'PUT',
        token: adminToken,
        body: { rules: [{ id: 'r1', programmeId: 'ignored', fieldKey: 'country', operator: 'eq', value: 'CH', label: 'CH only', isRequired: true }] },
      });
      expect(rulesRes.status).toBe(200);
      expect(rulesRes.data.rules.length).toBe(1);
      expect((await srv.apiJson(`/api/guarantees/admin/programmes/${draftId}/rules`, { method: 'PUT', token: adminToken, body: {} })).status).toBe(200);

      (curDb as { guaranteeProgrammeDocuments?: unknown[] }).guaranteeProgrammeDocuments = undefined;
      const docsRes = await srv.apiJson<{ documents: unknown[] }>(`/api/guarantees/admin/programmes/${draftId}/documents`, {
        method: 'PUT',
        token: adminToken,
        body: { documents: [{ id: 'd1', programmeId: 'ignored', documentName: 'Tax Cert', category: 'Tax', isMandatory: true }] },
      });
      expect(docsRes.status).toBe(200);
      expect(docsRes.data.documents.length).toBe(1);
      expect((await srv.apiJson(`/api/guarantees/admin/programmes/${draftId}/documents`, { method: 'PUT', token: adminToken, body: {} })).status).toBe(200);

      // PUT config
      const cfgRes = await srv.apiJson<{ config: { staleThresholdDays: number } }>('/api/guarantees/admin/config', {
        method: 'PUT',
        token: adminToken,
        body: { staleThresholdDays: 120, euSmeRules: { microMaxEmployees: 10 }, swissCantonToInstitution: { ZH: 'inst-ch-bg-mitte' } },
      });
      expect(cfgRes.status).toBe(200);
      expect(cfgRes.data.config.staleThresholdDays).toBe(120);
      expect((await srv.apiJson('/api/guarantees/admin/config', { method: 'PUT', token: adminToken, body: {} })).status).toBe(200);

      // PUT insurance-providers/:id (including undefined fallback)
      const provId = curDb.insuranceProviders![0].id;
      const savedProvs = curDb.insuranceProviders;
      (curDb as { insuranceProviders?: unknown[] }).insuranceProviders = undefined;
      expect((await srv.apiJson('/api/guarantees/admin/insurance-providers/missing', { method: 'PUT', token: adminToken, body: {} })).status).toBe(404);
      curDb.insuranceProviders = savedProvs;
      const provUpd = await srv.apiJson<{ provider: { verificationStatus: string } }>(
        `/api/guarantees/admin/insurance-providers/${provId}`,
        { method: 'PUT', token: adminToken, body: { countryAvailability: { CH: 'available' }, verificationStatus: 'verified', notes: 'Confirmed CH desk' } }
      );
      expect(provUpd.status).toBe(200);
      expect(provUpd.data.provider.verificationStatus).toBe('verified');
      expect((await srv.apiJson(`/api/guarantees/admin/insurance-providers/${provId}`, { method: 'PUT', token: adminToken, body: {} })).status).toBe(200);

      // Import preview & commit (including undefined guaranteeInstitutions & empty body defaults)
      const instId = curDb.guaranteeInstitutions![0].id;
      const savedInsts = curDb.guaranteeInstitutions;
      (curDb as { guaranteeInstitutions?: unknown[] }).guaranteeInstitutions = undefined;
      expect((await srv.apiJson('/api/guarantees/admin/import/preview', { method: 'POST', token: adminToken, body: {} })).status).toBe(200);
      expect((await srv.apiJson('/api/guarantees/admin/import/commit', { method: 'POST', token: adminToken, body: {} })).status).toBe(400);
      curDb.guaranteeInstitutions = savedInsts;

      const batchJson = JSON.stringify([
        {
          id: 'prog-imp-new-1',
          name: 'Imported Guarantee 1',
          countryCode: 'CH',
          institutionId: instId,
          status: 'active',
          coverageBasis: 'principal_based',
          coveragePctMax: 65,
          capAmount: 100000,
          currency: 'CHF',
          officialSourceUrl: 'https://import.example/1',
        },
        {
          id: draftId, // existing programme update path
          name: 'Imported Update Existing',
          countryCode: 'CH',
          institutionId: instId,
          status: 'requires_confirmation',
          coverageBasis: 'requires_confirmation',
        },
        {
          name: '', // invalid row -> skippedCount = 1
          countryCode: 'ZZ',
          institutionId: 'unknown',
        },
      ]);
      const prevRes = await srv.apiJson<{ rows: { valid: boolean }[] }>('/api/guarantees/admin/import/preview', {
        method: 'POST',
        token: adminToken,
        body: { rawText: batchJson, format: 'json' },
      });
      expect(prevRes.status).toBe(200);
      expect(prevRes.data.rows.filter((r) => r.valid).length).toBe(2);

      // Commit once when guaranteeProgrammes/versions/statusHistory are undefined to cover ?? [] fallbacks
      const savedProgsBeforeImp = curDb.guaranteeProgrammes ?? [];
      (curDb as { guaranteeProgrammes?: unknown[] }).guaranteeProgrammes = undefined;
      (curDb as { guaranteeProgrammeVersions?: unknown[] }).guaranteeProgrammeVersions = undefined;
      (curDb as { guaranteeProgrammeStatusHistory?: unknown[] }).guaranteeProgrammeStatusHistory = undefined;
      const commitFirst = await srv.apiJson<{ importedCount: number }>('/api/guarantees/admin/import/commit', {
        method: 'POST',
        token: adminToken,
        body: { rawText: batchJson, format: 'json' },
      });
      expect(commitFirst.status).toBe(200);
      curDb.guaranteeProgrammes!.push(...savedProgsBeforeImp);

      // Commit again so draftId hits existing update branch
      const commitRes = await srv.apiJson<{ importedCount: number; skippedCount: number }>(
        '/api/guarantees/admin/import/commit',
        { method: 'POST', token: adminToken, body: { rawText: batchJson, format: 'json' } }
      );
      expect(commitRes.status).toBe(200);
      expect(commitRes.data.importedCount).toBe(2);
      expect(commitRes.data.skippedCount).toBe(1);

      // Revoke curator permission
      const revokeCurator = await srv.apiJson<{ user: { canCurateGuarantees?: boolean } }>(
        '/api/guarantees/admin/users/usr-lender-1/curator',
        { method: 'POST', token: adminToken, body: { canCurateGuarantees: false } }
      );
      expect(revokeCurator.status).toBe(200);
      expect(revokeCurator.data.user.canCurateGuarantees).toBe(false);

      // Clear demo data (first on fresh seeded data so rules/docs/statusHistory filter callbacks execute, then with undefined arrays)
      srv.resetDb();
      const clearRes = await srv.apiJson<{ ok: boolean; removedProgrammes: number; removedApplications: number }>(
        '/api/guarantees/admin/demo/clear',
        { method: 'POST', token: adminToken }
      );
      expect(clearRes.status).toBe(200);
      expect(clearRes.data.ok).toBe(true);
      expect(clearRes.data.removedProgrammes).toBeGreaterThan(0);

      const clearedDb = demoStore.getDatabase();
      (clearedDb as { guaranteeInstitutions?: unknown[] }).guaranteeInstitutions = undefined;
      (clearedDb as { guaranteeProgrammes?: unknown[] }).guaranteeProgrammes = undefined;
      (clearedDb as { guaranteeProgrammeRules?: unknown[] }).guaranteeProgrammeRules = undefined;
      (clearedDb as { guaranteeProgrammeDocuments?: unknown[] }).guaranteeProgrammeDocuments = undefined;
      (clearedDb as { guaranteeProgrammeBanks?: unknown[] }).guaranteeProgrammeBanks = undefined;
      (clearedDb as { guaranteeProgrammeVersions?: unknown[] }).guaranteeProgrammeVersions = undefined;
      (clearedDb as { guaranteeProgrammeStatusHistory?: unknown[] }).guaranteeProgrammeStatusHistory = undefined;
      (clearedDb as { insuranceProducts?: unknown[] }).insuranceProducts = undefined;
      (clearedDb as { guaranteeApplications?: unknown[] }).guaranteeApplications = undefined;
      (clearedDb as { guaranteeApplicationDocuments?: unknown[] }).guaranteeApplicationDocuments = undefined;
      (clearedDb as { guaranteeApplicationEvents?: unknown[] }).guaranteeApplicationEvents = undefined;
      (clearedDb as { bankGuaranteeReviews?: unknown[] }).bankGuaranteeReviews = undefined;
      expect((await srv.apiJson('/api/guarantees/admin/demo/clear', { method: 'POST', token: adminToken })).status).toBe(200);
    });
  });

  // =========================================================================
  // 5. COLLATERALS
  // =========================================================================
  describe('Collaterals (/api/collaterals*)', () => {
    it('GET/POST/PUT/DELETE/share/bank-assessment enforces bank isolation, doc sync, and notifications', async () => {
      // Unauthenticated checks
      expect((await srv.apiJson('/api/collaterals')).status).toBe(401);
      expect((await srv.apiJson('/api/collaterals', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/collaterals/col-1', { method: 'PUT', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/collaterals/col-1', { method: 'DELETE' })).status).toBe(401);
      expect((await srv.apiJson('/api/collaterals/col-1/share', { method: 'PATCH', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/collaterals/col-1/bank-assessment', { method: 'POST', body: {} })).status).toBe(401);

      // POST RBAC & validation
      expect((await srv.apiJson('/api/collaterals', { method: 'POST', token: lenderAtlanticAnalystToken, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/collaterals', { method: 'POST', token: adminToken, body: {} })).status).toBe(400);
      expect((await srv.apiJson('/api/collaterals', { method: 'POST', token: bizNorthstarToken, body: { title: 'No value', assetCategory: 'equipment', currency: 'USD' } })).status).toBe(400);

      // Create with linked docs & sharing + nonexistent docId to cover if (doc) false
      const created = await srv.apiJson<{ collateral: Collateral }>('/api/collaterals', {
        method: 'POST',
        token: bizNorthstarToken,
        body: {
          assetCategory: 'machinery',
          title: 'CNC Hydraulic Press',
          applicationId: 'APP-2026-014',
          estimatedValue: 320_000,
          currency: 'usd',
          documentIds: ['doc-014-1', 'doc-does-not-exist'],
          valuationDocumentIds: ['doc-014-2'],
          sharedWithOrgIds: ['org-lender-atlantic'],
        },
      });
      expect(created.status).toBe(200);
      expect(created.data.collateral.currency).toBe('USD');
      const colId = created.data.collateral.id;
      const syncedDoc = demoStore.getDatabase().documents.find((d) => d.id === 'doc-014-1');
      expect(syncedDoc?.linkedCollateralIds).toContain(colId);
      expect(syncedDoc?.sharedWithOrgIds).toContain('org-lender-atlantic');

      // Create with linked doc but empty sharedWithOrgIds (hits if (sharedWithOrgIds.length > 0) false)
      const createdUnshared = await srv.apiJson<{ collateral: Collateral }>('/api/collaterals', {
        method: 'POST',
        token: bizNorthstarToken,
        body: { assetCategory: 'inventory', title: 'Raw Stock', estimatedValue: 50_000, currency: 'USD', documentIds: ['doc-014-3'] },
      });
      expect(createdUnshared.status).toBe(200);

      // Create with minimal defaults (non-array docIds)
      const createdMin = await srv.apiJson<{ collateral: Collateral }>('/api/collaterals', {
        method: 'POST',
        token: bizNorthstarToken,
        body: { assetCategory: 'real_estate', title: 'Warehouse Unit B', estimatedValue: 500_000, currency: 'USD' },
      });
      expect(createdMin.status).toBe(200);
      expect(createdMin.data.collateral.applicationId).toBe('GENERAL-VAULT');

      // PUT: 404, 403, full update, minimal update, undefined arrays fallback
      expect((await srv.apiJson('/api/collaterals/missing', { method: 'PUT', token: bizNorthstarToken, body: {} })).status).toBe(404);
      expect((await srv.apiJson(`/api/collaterals/${colId}`, { method: 'PUT', token: bizAlpineToken, body: {} })).status).toBe(403);

      // Reset doc-014-3 linkedCollateralIds & sharedWithOrgIds to undefined before PUT
      const doc3 = demoStore.getDatabase().documents.find((d) => d.id === 'doc-014-3')!;
      doc3.linkedCollateralIds = undefined;
      doc3.sharedWithOrgIds = undefined;

      const updated = await srv.apiJson<{ collateral: Collateral }>(`/api/collaterals/${colId}`, {
        method: 'PUT',
        token: bizNorthstarToken,
        body: {
          assetCategory: 'equipment',
          title: 'CNC Hydraulic Press v2',
          assetType: 'Industrial Equipment',
          description: 'Updated valuation',
          estimatedValue: 350_000,
          currency: 'usd',
          valuationBasis: 'Independent appraisal',
          valuationDate: '2026-11-20',
          lienPriority: 'First-ranking',
          applicationId: 'APP-2026-014',
          documentIds: ['doc-014-3'],
          valuationDocumentIds: ['doc-014-2'],
          sharedWithOrgIds: ['org-lender-atlantic'],
        },
      });
      expect(updated.status).toBe(200);
      expect(updated.data.collateral.estimatedValue).toBe(350_000);

      // Minimal PUT (empty body) & undefined arrays on collateral -> covers body.title===undefined and ?? [] fallbacks
      const colRecord = demoStore.getDatabase().collaterals.find((c) => c.id === createdUnshared.data.collateral.id)!;
      colRecord.documentIds = undefined;
      colRecord.valuationDocumentIds = undefined;
      colRecord.sharedWithOrgIds = undefined;
      expect((await srv.apiJson(`/api/collaterals/${colRecord.id}`, { method: 'PUT', token: adminToken, body: {} })).status).toBe(200);
      // PUT with doc linked while col.sharedWithOrgIds is undefined (hits (col.sharedWithOrgIds ?? []).length > 0 fallback on PUT)
      colRecord.sharedWithOrgIds = undefined;
      expect((await srv.apiJson(`/api/collaterals/${colRecord.id}`, {
        method: 'PUT',
        token: bizNorthstarToken,
        body: { documentIds: ['doc-014-3'] },
      })).status).toBe(200);
      // PUT clearing title to empty string
      expect((await srv.apiJson(`/api/collaterals/${colId}`, { method: 'PUT', token: adminToken, body: { title: '' } })).status).toBe(200);

      // PATCH /share (including nonexistent docId, undefined doc.sharedWithOrgIds, and undefined col.documentIds)
      expect((await srv.apiJson('/api/collaterals/missing/share', { method: 'PATCH', token: bizNorthstarToken, body: {} })).status).toBe(404);
      expect((await srv.apiJson(`/api/collaterals/${colId}/share`, { method: 'PATCH', token: bizAlpineToken, body: {} })).status).toBe(403);

      doc3.sharedWithOrgIds = undefined;
      const colRef = demoStore.getDatabase().collaterals.find((c) => c.id === colId)!;
      colRef.documentIds = ['doc-014-3', 'doc-ghost'];
      const shared = await srv.apiJson<{ collateral: Collateral }>(`/api/collaterals/${colId}/share`, {
        method: 'PATCH',
        token: bizNorthstarToken,
        body: { sharedWithOrgIds: ['org-lender-atlantic', 'org-lender-helvetia'] },
      });
      expect(shared.status).toBe(200);
      expect(shared.data.collateral.sharedWithOrgIds).toContain('org-lender-helvetia');

      // Non-array sharedWithOrgIds on collateral with undefined documentIds/valuationDocumentIds
      const colMinRef = demoStore.getDatabase().collaterals.find((c) => c.id === createdMin.data.collateral.id)!;
      colMinRef.documentIds = undefined;
      colMinRef.valuationDocumentIds = undefined;
      const unshared = await srv.apiJson<{ collateral: Collateral }>(`/api/collaterals/${createdMin.data.collateral.id}/share`, {
        method: 'PATCH',
        token: adminToken,
        body: {},
      });
      expect(unshared.status).toBe(200);
      expect(unshared.data.collateral.sharedWithOrgIds).toEqual([]);

      // Bank assessments: RBAC, 404, 403 unshared (both with existing appRecord and missing appRecord), create with notification, update, defaults
      expect((await srv.apiJson(`/api/collaterals/${colId}/bank-assessment`, { method: 'POST', token: bizNorthstarToken, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/collaterals/missing/bank-assessment', { method: 'POST', token: lenderAtlanticAnalystToken, body: {} })).status).toBe(404);
      expect((await srv.apiJson('/api/collaterals/col-2/bank-assessment', { method: 'POST', token: lenderHelvetiaAnalystToken, body: {} })).status).toBe(403);
      // Collateral with applicationId='GENERAL-VAULT' (appRecord undefined) and not shared -> 403
      expect((await srv.apiJson(`/api/collaterals/${createdMin.data.collateral.id}/bank-assessment`, { method: 'POST', token: lenderHelvetiaAnalystToken, body: {} })).status).toBe(403);

      // Clear bankAssessments to undefined before first assessment
      colRef.bankAssessments = undefined;
      const notifBefore = demoStore.getDatabase().notifications.length;
      const assess1 = await srv.apiJson<{ assessment: { id: string; status: string; assessedValue: number | null } }>(
        `/api/collaterals/${colId}/bank-assessment`,
        {
          method: 'POST',
          token: lenderAtlanticAnalystToken,
          body: {
            assessedValue: 280_000,
            haircutPct: 20,
            status: 'additional_evidence_required',
            missingEvidenceRequest: 'Upload third-party serial appraisal',
            notes: '20% haircut applied',
          },
        }
      );
      expect(assess1.status).toBe(200);
      expect(assess1.data.assessment.status).toBe('additional_evidence_required');
      expect(demoStore.getDatabase().notifications.length).toBe(notifBefore + 1);

      // Update existing assessment (null values + fallback notes in notification)
      const assess2 = await srv.apiJson<{ assessment: { id: string; assessedValue: number | null; haircutPct: number | null } }>(
        `/api/collaterals/${colId}/bank-assessment`,
        {
          method: 'POST',
          token: lenderAtlanticAnalystToken,
          body: {
            assessedValue: null,
            haircutPct: null,
            status: 'additional_evidence_required',
            notes: 'Missing insurance certificate',
          },
        }
      );
      expect(assess2.status).toBe(200);
      expect(assess2.data.assessment.id).toBe(assess1.data.assessment.id);
      expect(assess2.data.assessment.assessedValue).toBeNull();

      // Second lender assessment with defaults + blank bankOrg.name fallback
      const helvOrg = demoStore.getDatabase().organizations.find((o) => o.id === 'org-lender-helvetia')!;
      const savedHelvName = helvOrg.name;
      helvOrg.name = '';
      const assessHelv = await srv.apiJson<{ assessment: { status: string; bankOrgName: string } }>(
        `/api/collaterals/${colId}/bank-assessment`,
        { method: 'POST', token: lenderHelvetiaAnalystToken, body: {} }
      );
      helvOrg.name = savedHelvName;
      expect(assessHelv.status).toBe(200);
      expect(assessHelv.data.assessment.status).toBe('pending_review');
      expect(assessHelv.data.assessment.bankOrgName).toBe('Financial Institution');

      // GET /api/collaterals isolation check + undefined companyId/organizationId & bankAssessments fallbacks:
      demoStore.getDatabase().collaterals.push({
        id: 'col-app-only-owner',
        applicationId: 'APP-2026-014',
        assetType: 'Pledge',
        description: 'App-linked only',
        estimatedValue: 10_000,
        currency: 'USD',
        valuationBasis: 'Book',
        lienPriority: 'Second',
        sharedWithOrgIds: ['org-lender-atlantic'],
      });
      // Business sees zero bankAssessments
      const bizCols = await srv.apiJson<{ collaterals: Collateral[] }>('/api/collaterals', { token: bizNorthstarToken });
      expect(bizCols.status).toBe(200);
      expect(bizCols.data.collaterals.find((c) => c.id === colId)?.bankAssessments).toEqual([]);
      expect(bizCols.data.collaterals.some((c) => c.id === 'col-app-only-owner')).toBe(true);

      // Lender Atlantic sees ONLY Atlantic's assessment (not Helvetia's)
      const atlCols = await srv.apiJson<{ collaterals: Collateral[] }>('/api/collaterals', { token: lenderAtlanticAnalystToken });
      const atlCol = atlCols.data.collaterals.find((c) => c.id === colId);
      expect(atlCol?.bankAssessments?.length).toBe(1);
      expect(atlCol?.bankAssessments?.[0].bankOrgId).toBe('org-lender-atlantic');

      // Admin sees ALL assessments
      const adminCols = await srv.apiJson<{ collaterals: Collateral[] }>('/api/collaterals', { token: adminToken });
      const adminCol = adminCols.data.collaterals.find((c) => c.id === colId);
      expect(adminCol?.bankAssessments?.length).toBe(2);

      // DELETE: 404, 403, success
      expect((await srv.apiJson('/api/collaterals/missing', { method: 'DELETE', token: bizNorthstarToken })).status).toBe(404);
      expect((await srv.apiJson(`/api/collaterals/${colId}`, { method: 'DELETE', token: bizAlpineToken })).status).toBe(403);
      expect((await srv.apiJson(`/api/collaterals/${colId}`, { method: 'DELETE', token: bizNorthstarToken })).status).toBe(200);
      expect((await srv.apiJson(`/api/collaterals/${createdMin.data.collateral.id}`, { method: 'DELETE', token: adminToken })).status).toBe(200);
    });
  });

  // =========================================================================
  // 6. PRODUCTS, DOCUMENT REQUIREMENTS & COLLABORATION
  // =========================================================================
  describe('Products, Document Requirements & Collaboration Opportunities', () => {
    it('GET/POST/PUT/DELETE /api/products covers RBAC, validation, cross-org block, and CRUD', async () => {
      const list = await srv.apiJson<{ products: FinancingProduct[] }>('/api/products');
      expect(list.status).toBe(200);
      expect(list.data.products.length).toBeGreaterThan(0);

      // Auth & RBAC
      expect((await srv.apiJson('/api/products', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/products', { method: 'POST', token: bizNorthstarToken, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/products/prod-1', { method: 'PUT', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/products/prod-1', { method: 'PUT', token: bizNorthstarToken, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/products/prod-1', { method: 'DELETE' })).status).toBe(401);
      expect((await srv.apiJson('/api/products/prod-1', { method: 'DELETE', token: bizNorthstarToken })).status).toBe(403);

      // POST validations
      expect((await srv.apiJson('/api/products', { method: 'POST', token: lenderAtlanticAnalystToken, body: { name: 'Bad Type', financingType: 'crypto_loan' } })).status).toBe(400);
      expect((await srv.apiJson('/api/products', { method: 'POST', token: adminToken, body: { name: 'Bad Org', financingType: 'debt_loan', lenderOrgId: 'org-nonexistent' } })).status).toBe(400);
      expect((await srv.apiJson('/api/products', { method: 'POST', token: lenderAtlanticAnalystToken, body: { name: 'Neg Min', financingType: 'debt_loan', minAmount: -5 } })).status).toBe(400);
      expect((await srv.apiJson('/api/products', { method: 'POST', token: lenderAtlanticAnalystToken, body: { name: 'Min > Max', financingType: 'debt_loan', minAmount: 500_000, maxAmount: 100_000 } })).status).toBe(400);

      // Valid full lender product
      const createdLender = await srv.apiJson<{ product: FinancingProduct }>('/api/products', {
        method: 'POST',
        token: lenderAtlanticAnalystToken,
        body: {
          name: 'Green Fleet Leasing',
          financingType: 'leasing',
          eligibleTaxonomyIds: ['equipment-leasing'],
          eligibleCountries: ['CH', 'DE'],
          currencies: ['chf', 'eur'],
          minAmount: 50_000,
          maxAmount: 2_000_000,
          indicativeTermRange: '24–60 months',
          summary: 'EV fleet leasing line',
          active: false,
        },
      });
      expect(createdLender.status).toBe(200);
      expect(createdLender.data.product.currencies).toEqual(['CHF', 'EUR']);
      expect(createdLender.data.product.active).toBe(false);
      const prodId = createdLender.data.product.id;

      // Valid minimal investor product & admin specifying lenderOrgId
      const createdInv = await srv.apiJson<{ product: FinancingProduct }>('/api/products', {
        method: 'POST',
        token: investorToken,
        body: { name: 'Mezzanine Note', financingType: 'revenue_based' },
      });
      expect(createdInv.status).toBe(200);
      expect(createdInv.data.product.minAmount).toBe(0);
      expect(createdInv.data.product.active).toBe(true);

      const createdAdmin = await srv.apiJson<{ product: FinancingProduct }>('/api/products', {
        method: 'POST',
        token: adminToken,
        body: { name: 'Admin Configured Facility', financingType: 'debt_loan', lenderOrgId: 'org-lender-helvetia' },
      });
      expect(createdAdmin.status).toBe(200);
      expect(createdAdmin.data.product.lenderOrgId).toBe('org-lender-helvetia');

      // PUT: 404, cross-org 403, min>max 400, full update, minimal update
      expect((await srv.apiJson('/api/products/missing', { method: 'PUT', token: lenderAtlanticAnalystToken, body: {} })).status).toBe(404);
      expect((await srv.apiJson(`/api/products/${prodId}`, { method: 'PUT', token: lenderHelvetiaAnalystToken, body: { name: 'Hijack' } })).status).toBe(403);
      expect((await srv.apiJson(`/api/products/${prodId}`, { method: 'PUT', token: lenderAtlanticAnalystToken, body: { minAmount: 9_000_000, maxAmount: 1_000_000 } })).status).toBe(400);

      const upd1 = await srv.apiJson<{ product: FinancingProduct }>(`/api/products/${prodId}`, {
        method: 'PUT',
        token: lenderAtlanticAnalystToken,
        body: {
          name: '   ', // fallback to existing name
          financingType: 'equipment_finance',
          eligibleTaxonomyIds: ['equipment-machinery-loan'],
          eligibleCountries: ['FR'],
          currencies: ['eur'],
          minAmount: 75_000,
          maxAmount: 2_500_000,
          indicativeTermRange: '36–72 months',
          summary: 'Updated EV summary',
          active: true,
        },
      });
      expect(upd1.status).toBe(200);
      expect(upd1.data.product.name).toBe('Green Fleet Leasing');
      expect(upd1.data.product.active).toBe(true);

      const upd2 = await srv.apiJson<{ product: FinancingProduct }>(`/api/products/${prodId}`, {
        method: 'PUT',
        token: adminToken,
        body: { minAmount: -10, maxAmount: -10 }, // invalid negatives preserve existing
      });
      expect(upd2.status).toBe(200);
      expect(upd2.data.product.minAmount).toBe(75_000);

      // PUT omitting minAmount/maxAmount and setting active: false (covers cond-expr fallbacks + 'inactive' audit)
      const updInactive = await srv.apiJson<{ product: FinancingProduct }>(`/api/products/${prodId}`, {
        method: 'PUT',
        token: adminToken,
        body: { active: false },
      });
      expect(updInactive.status).toBe(200);
      expect(updInactive.data.product.active).toBe(false);

      // DELETE: 404, cross-org 403, success
      expect((await srv.apiJson('/api/products/missing', { method: 'DELETE', token: adminToken })).status).toBe(404);
      expect((await srv.apiJson(`/api/products/${prodId}`, { method: 'DELETE', token: lenderHelvetiaAnalystToken })).status).toBe(403);
      expect((await srv.apiJson(`/api/products/${prodId}`, { method: 'DELETE', token: lenderAtlanticAnalystToken })).status).toBe(200);

      // Undefined db.products fallbacks across GET / POST / PUT / DELETE
      (demoStore.getDatabase() as { products?: unknown[] }).products = undefined;
      expect((await srv.apiJson<{ products: unknown[] }>('/api/products')).data.products).toEqual([]);
      expect((await srv.apiJson('/api/products/missing', { method: 'PUT', token: adminToken, body: {} })).status).toBe(404);
      expect((await srv.apiJson('/api/products/missing', { method: 'DELETE', token: adminToken })).status).toBe(404);
      expect((await srv.apiJson('/api/products', { method: 'POST', token: lenderAtlanticAnalystToken, body: { name: 'Fresh Product', financingType: 'debt_loan' } })).status).toBe(200);
    });

    it('GET/PUT /api/document-requirements enforces scoping for lenders vs admin', async () => {
      const get1 = await srv.apiJson<{ rules: unknown[] }>('/api/document-requirements');
      expect(get1.status).toBe(200);
      expect(get1.data.rules.length).toBeGreaterThan(0);

      expect((await srv.apiJson('/api/document-requirements', { method: 'PUT', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/document-requirements', { method: 'PUT', token: bizNorthstarToken, body: { rules: [] } })).status).toBe(403);
      expect((await srv.apiJson('/api/document-requirements', { method: 'PUT', token: adminToken, body: { rules: 'bad' } })).status).toBe(400);

      // Lender scopes update to own institutionOrgId (including undefined rules & blank org.name fallbacks)
      const drDb = demoStore.getDatabase();
      (drDb as { documentRequirementRules?: unknown[] }).documentRequirementRules = undefined;
      const atlOrg = drDb.organizations.find((o) => o.id === 'org-lender-atlantic')!;
      const savedAtlName = atlOrg.name;
      atlOrg.name = '';
      const lenderPut = await srv.apiJson<{ rules: { id: string; institutionOrgId?: string }[] }>(
        '/api/document-requirements',
        {
          method: 'PUT',
          token: lenderAtlanticAnalystToken,
          body: {
            rules: [
              {
                id: 'rule-atl-custom',
                documentType: 'Board Resolution',
                category: 'Corporate',
                mandatory: true,
                institutionOrgId: 'org-lender-atlantic',
              },
              {
                id: 'rule-spoof-other',
                documentType: 'Spoofed',
                category: 'Corporate',
                mandatory: true,
                institutionOrgId: 'org-lender-helvetia',
              },
            ],
          },
        }
      );
      atlOrg.name = savedAtlName;
      expect(lenderPut.status).toBe(200);
      expect(lenderPut.data.rules.some((r) => r.id === 'rule-atl-custom')).toBe(true);
      expect(lenderPut.data.rules.some((r) => r.id === 'rule-spoof-other')).toBe(false);

      // Admin full override + undefined fallback on GET
      const adminPut = await srv.apiJson<{ rules: unknown[] }>('/api/document-requirements', {
        method: 'PUT',
        token: adminToken,
        body: { rules: [] },
      });
      expect(adminPut.status).toBe(200);

      (demoStore.getDatabase() as { documentRequirementRules?: unknown[] }).documentRequirementRules = undefined;
      const getFallback = await srv.apiJson<{ rules: unknown[] }>('/api/document-requirements');
      expect(getFallback.data.rules.length).toBeGreaterThan(0);
    });

    it('GET/POST /api/collaboration/opportunities validates and persists listings', async () => {
      (demoStore.getDatabase() as { collaborationOpportunities?: unknown[] }).collaborationOpportunities = undefined;
      expect((await srv.apiJson<{ opportunities: unknown[] }>('/api/collaboration/opportunities')).data.opportunities).toEqual([]);
      expect((await srv.apiJson('/api/collaboration/opportunities', { method: 'POST', body: { title: 'Incomplete' } })).status).toBe(400);

      const opp1 = await srv.apiJson<{ opportunity: { country: string; createdBy: string } }>(
        '/api/collaboration/opportunities',
        {
          method: 'POST',
          body: {
            type: 'subcontracting',
            title: 'CNC Precision Subcontractor Needed',
            description: '5,000 anodized brackets per quarter.',
            sector: 'Manufacturing',
          },
        }
      );
      expect(opp1.status).toBe(200);
      expect(opp1.data.opportunity.country).toBe('CH');
      expect(opp1.data.opportunity.createdBy).toBe('Registered SME');

      const opp2 = await srv.apiJson<{ opportunity: { country: string; deadline?: string } }>(
        '/api/collaboration/opportunities',
        {
          method: 'POST',
          body: {
            type: 'joint_venture',
            title: 'Benelux Cold Chain JV',
            description: 'Joint warehouse distribution partner.',
            country: 'NL',
            sector: 'Logistics',
            deadline: '2027-03-01',
            contactPreference: 'Platform messaging',
            createdBy: 'Aeris Logistics Corp',
          },
        }
      );
      expect(opp2.status).toBe(200);
      expect(opp2.data.opportunity.country).toBe('NL');
      expect(opp2.data.opportunity.deadline).toBe('2027-03-01');
    });
  });

  // =========================================================================
  // 7. ADVISORY PORTAL & CONSULTATION WORKFLOW
  // =========================================================================
  describe('Advisory Portal (/api/advisory*)', () => {
    it('covers create, update, consultation request, communications, advisor review & document linking', async () => {
      // Unauthenticated checks
      expect((await srv.apiJson('/api/advisory', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/advisory/ADV-1/request-consultation', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/advisory/ADV-1/communications', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/advisory/ADV-1/advisor-review', { method: 'PATCH', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/advisory/ADV-1/documents/req-1', { method: 'POST', body: {} })).status).toBe(401);

      // POST /api/advisory RBAC & validation
      expect((await srv.apiJson('/api/advisory', { method: 'POST', token: lenderAtlanticAnalystToken, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/advisory', { method: 'POST', token: bizAlpineToken, body: {} })).status).toBe(400);

      // Create advisory case for Alpine (has financial years)
      const advDb = demoStore.getDatabase();
      (advDb as { advisoryCases?: unknown[] }).advisoryCases = undefined;
      // Undefined advisoryCases fallbacks across sub-routes
      expect((await srv.apiJson('/api/advisory/MISSING/request-consultation', { method: 'POST', token: bizAlpineToken, body: {} })).status).toBe(404);
      (advDb as { advisoryCases?: unknown[] }).advisoryCases = undefined;
      expect((await srv.apiJson('/api/advisory/MISSING/communications', { method: 'POST', token: bizAlpineToken, body: { body: 'hi' } })).status).toBe(404);
      (advDb as { advisoryCases?: unknown[] }).advisoryCases = undefined;
      expect((await srv.apiJson('/api/advisory/MISSING/advisor-review', { method: 'PATCH', token: partnerToken, body: {} })).status).toBe(404);
      (advDb as { advisoryCases?: unknown[] }).advisoryCases = undefined;
      expect((await srv.apiJson('/api/advisory/MISSING/documents/r1', { method: 'POST', token: bizAlpineToken, body: {} })).status).toBe(404);
      (advDb as { advisoryCases?: unknown[] }).advisoryCases = undefined;

      const created = await srv.apiJson<{ advisoryCase: FinancingAdvisoryCase }>('/api/advisory', {
        method: 'POST',
        token: bizAlpineToken,
        body: { questionnaire: makeAdvisoryQuestionnaire() },
      });
      expect(created.status).toBe(200);
      expect(created.data.advisoryCase.status).toBe('assessment_ready');
      const advId = created.data.advisoryCase.id;

      // Update cross-org blocked (and partner with undefined collaboratorAuthorizations)
      expect((await srv.apiJson('/api/advisory', {
        method: 'POST',
        token: bizNorthstarToken,
        body: { id: advId, questionnaire: makeAdvisoryQuestionnaire({ requiredAmount: 400_000 }) },
      })).status).toBe(403);

      const savedCollabs = advDb.collaboratorAuthorizations;
      (advDb as { collaboratorAuthorizations?: unknown[] }).collaboratorAuthorizations = undefined;
      expect((await srv.apiJson('/api/advisory', {
        method: 'POST',
        token: partnerToken,
        body: { id: advId, questionnaire: makeAdvisoryQuestionnaire({ requiredAmount: 400_000 }) },
      })).status).toBe(403);
      expect((await srv.apiJson(`/api/advisory/${advId}/communications`, { method: 'POST', token: partnerToken, body: { body: 'no mandate' } })).status).toBe(403);
      expect((await srv.apiJson(`/api/advisory/${advId}/advisor-review`, { method: 'PATCH', token: partnerToken, body: {} })).status).toBe(403);
      advDb.collaboratorAuthorizations = savedCollabs;

      // Update by authorized partner (Fiduciaire Leman has collab-1 on comp-alpine)
      const dbCase = demoStore.getDatabase().advisoryCases!.find((a) => a.id === advId)!;
      dbCase.status = 'draft'; // exercise 'draft' -> 'assessment_ready' branch
      const updPartner = await srv.apiJson<{ advisoryCase: FinancingAdvisoryCase }>('/api/advisory', {
        method: 'POST',
        token: partnerToken,
        body: { id: advId, questionnaire: makeAdvisoryQuestionnaire({ requiredAmount: 350_000 }) },
      });
      expect(updPartner.status).toBe(200);
      expect(updPartner.data.advisoryCase.status).toBe('assessment_ready');

      // Update again when status !== 'draft'
      const updAgain = await srv.apiJson<{ advisoryCase: FinancingAdvisoryCase }>('/api/advisory', {
        method: 'POST',
        token: bizAlpineToken,
        body: { id: advId, questionnaire: makeAdvisoryQuestionnaire({ requiredAmount: 360_000 }) },
      });
      expect(updAgain.status).toBe(200);

      // Create advisory case for Northstar (so we can link doc-014-1 and test partner without mandate!)
      const createdNs = await srv.apiJson<{ advisoryCase: FinancingAdvisoryCase }>('/api/advisory', {
        method: 'POST',
        token: bizNorthstarToken,
        body: { questionnaire: makeAdvisoryQuestionnaire({ companyName: 'Northstar Build Group Ltd', currency: 'USD' }) },
      });
      expect(createdNs.status).toBe(200);
      const nsAdvId = createdNs.data.advisoryCase.id;
      const nsDocReqId = createdNs.data.advisoryCase.documentRequests[0].id;

      // Admin creating advisory case without company profile (hits company?.id ?? fallback)
      const adminAdv = await srv.apiJson<{ advisoryCase: FinancingAdvisoryCase }>('/api/advisory', {
        method: 'POST',
        token: adminToken,
        body: { questionnaire: makeAdvisoryQuestionnaire({ companyName: 'AdHoc Prospect SA' }) },
      });
      expect(adminAdv.status).toBe(200);
      expect(adminAdv.data.advisoryCase.companyId).toContain('cmp-advisory-');

      // POST /api/advisory/:id/documents/:reqId
      expect((await srv.apiJson(`/api/advisory/MISSING/documents/${nsDocReqId}`, { method: 'POST', token: bizNorthstarToken, body: { linkedDocumentId: 'doc-014-1' } })).status).toBe(404);
      expect((await srv.apiJson(`/api/advisory/${nsAdvId}/documents/${nsDocReqId}`, { method: 'POST', token: bizAlpineToken, body: { linkedDocumentId: 'doc-014-1' } })).status).toBe(403);
      expect((await srv.apiJson(`/api/advisory/${nsAdvId}/documents/${nsDocReqId}`, { method: 'POST', token: bizNorthstarToken, body: {} })).status).toBe(400);
      expect((await srv.apiJson(`/api/advisory/${nsAdvId}/documents/${nsDocReqId}`, { method: 'POST', token: bizNorthstarToken, body: { linkedDocumentId: 'doc-018-1' } })).status).toBe(404);
      expect((await srv.apiJson(`/api/advisory/${nsAdvId}/documents/missing-req`, { method: 'POST', token: bizNorthstarToken, body: { linkedDocumentId: 'doc-014-1' } })).status).toBe(404);

      const docLink1 = await srv.apiJson<{ advisoryCase: FinancingAdvisoryCase }>(
        `/api/advisory/${nsAdvId}/documents/${nsDocReqId}`,
        { method: 'POST', token: bizNorthstarToken, body: { linkedDocumentId: 'doc-014-1' } }
      );
      expect(docLink1.status).toBe(200);
      expect(docLink1.data.advisoryCase.status).toBe('in_preparation');

      // Link second time when status !== 'assessment_ready' AND earlier docReq is 'verified' (hits r.status === 'verified')
      const nsCaseRef = demoStore.getDatabase().advisoryCases!.find((a) => a.id === nsAdvId)!;
      nsCaseRef.documentRequests[0].status = 'verified';
      const secondReqId = nsCaseRef.documentRequests[1]?.id || nsDocReqId;
      const docLink2 = await srv.apiJson<{ advisoryCase: FinancingAdvisoryCase }>(
        `/api/advisory/${nsAdvId}/documents/${secondReqId}`,
        { method: 'POST', token: adminToken, body: { linkedDocumentId: 'doc-014-2' } }
      );
      expect(docLink2.status).toBe(200);

      // POST /api/advisory/:id/request-consultation
      expect((await srv.apiJson('/api/advisory/MISSING/request-consultation', { method: 'POST', token: bizAlpineToken, body: {} })).status).toBe(404);
      expect((await srv.apiJson(`/api/advisory/${advId}/request-consultation`, { method: 'POST', token: bizNorthstarToken, body: {} })).status).toBe(403);

      const consultWithNotes = await srv.apiJson<{ advisoryCase: FinancingAdvisoryCase }>(
        `/api/advisory/${advId}/request-consultation`,
        { method: 'POST', token: bizAlpineToken, body: { notes: 'Please review CNC debt sizing' } }
      );
      expect(consultWithNotes.status).toBe(200);
      expect(consultWithNotes.data.advisoryCase.advisorStatus).toBe('pending_assignment');

      const consultNoNotes = await srv.apiJson<{ advisoryCase: FinancingAdvisoryCase }>(
        `/api/advisory/${nsAdvId}/request-consultation`,
        { method: 'POST', token: bizNorthstarToken, body: {} }
      );
      expect(consultNoNotes.status).toBe(200);

      // POST /api/advisory/:id/communications
      expect((await srv.apiJson('/api/advisory/MISSING/communications', { method: 'POST', token: bizAlpineToken, body: { body: 'hi' } })).status).toBe(404);
      expect((await srv.apiJson(`/api/advisory/${advId}/communications`, { method: 'POST', token: bizNorthstarToken, body: { body: 'hi' } })).status).toBe(403);
      expect((await srv.apiJson(`/api/advisory/${advId}/communications`, { method: 'POST', token: bizAlpineToken, body: { body: '  ' } })).status).toBe(400);

      const commBiz = await srv.apiJson<{ advisoryCase: FinancingAdvisoryCase }>(
        `/api/advisory/${advId}/communications`,
        { method: 'POST', token: bizAlpineToken, body: { body: 'Uploaded FY2025 balance sheet.' } }
      );
      expect(commBiz.status).toBe(200);
      expect(commBiz.data.advisoryCase.communications.at(-1)?.senderRole).toBe('Company Representative');

      const commPartner = await srv.apiJson<{ advisoryCase: FinancingAdvisoryCase }>(
        `/api/advisory/${advId}/communications`,
        { method: 'POST', token: partnerToken, body: { body: 'Reviewed DSCR and debt capacity.' } }
      );
      expect(commPartner.status).toBe(200);
      expect(commPartner.data.advisoryCase.communications.at(-1)?.senderRole).toBe('Advisor');

      // PATCH /api/advisory/:id/advisor-review
      expect((await srv.apiJson(`/api/advisory/${advId}/advisor-review`, { method: 'PATCH', token: bizAlpineToken, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/advisory/MISSING/advisor-review', { method: 'PATCH', token: partnerToken, body: {} })).status).toBe(404);
      // Partner without mandate on Northstar
      expect((await srv.apiJson(`/api/advisory/${nsAdvId}/advisor-review`, { method: 'PATCH', token: partnerToken, body: {} })).status).toBe(403);

      const revPartner = await srv.apiJson<{ advisoryCase: FinancingAdvisoryCase }>(
        `/api/advisory/${advId}/advisor-review`,
        {
          method: 'PATCH',
          token: partnerToken,
          body: {
            advisorStatus: 'assigned',
            status: 'in_preparation',
            recommendationTitle: 'Combine CNC Equipment Loan + Regional Guarantee',
            recommendationRationale: 'Reduces required collateral coverage to 30%.',
          },
        }
      );
      expect(revPartner.status).toBe(200);
      expect(revPartner.data.advisoryCase.assignedAdvisorOrgId).toBe('org-partner-accountant');
      expect(revPartner.data.advisoryCase.recommendations[0].authorRole).toBe('Authorized Advisor');

      // Admin review with default rationale (and empty recommendations array fallback)
      demoStore.getDatabase().advisoryCases!.find((a) => a.id === nsAdvId)!.recommendations = undefined as never;
      const revAdmin = await srv.apiJson<{ advisoryCase: FinancingAdvisoryCase }>(
        `/api/advisory/${nsAdvId}/advisor-review`,
        {
          method: 'PATCH',
          token: adminToken,
          body: { recommendationTitle: 'Admin Guidance Note' },
        }
      );
      expect(revAdmin.status).toBe(200);
      expect(revAdmin.data.advisoryCase.recommendations[0].authorRole).toBe('Operations Admin');

      // Advisor review WITHOUT recommendationTitle (covers if (recommendationTitle?.trim()) false)
      expect((await srv.apiJson(`/api/advisory/${nsAdvId}/advisor-review`, {
        method: 'PATCH',
        token: adminToken,
        body: { status: 'in_preparation' },
      })).status).toBe(200);
    });
  });

  // =========================================================================
  // 8. 10/10 COMMERCIAL, GTM & FULL-LIFECYCLE ROUTES (US-34 TO US-55)
  // =========================================================================
  describe('Diagnostics Import & Express Diagnostic (US-34, US-44)', () => {
    it('POST /api/diagnostics/import-accounting validates auth, tenancy, currency, and imports FEC & CSV', async () => {
      expect((await srv.apiJson('/api/diagnostics/import-accounting', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/diagnostics/import-accounting', { method: 'POST', token: bizAlpineToken, body: { companyId: 'comp-alpine' } })).status).toBe(400);
      expect((await srv.apiJson('/api/diagnostics/import-accounting', { method: 'POST', token: bizAlpineToken, body: { companyId: 'comp-missing', rawText: 'x' } })).status).toBe(404);
      expect((await srv.apiJson('/api/diagnostics/import-accounting', { method: 'POST', token: bizNorthstarToken, body: { companyId: 'comp-alpine', rawText: 'x' } })).status).toBe(403);

      // Invalid currency & omitted selectedCurrency trigger parsed.valid === false -> 400
      const badCur = await srv.apiJson('/api/diagnostics/import-accounting', {
        method: 'POST',
        token: bizAlpineToken,
        body: { companyId: 'comp-alpine', rawText: '701|Sales|0|500000' },
      });
      expect(badCur.status).toBe(400);

      // Partner with undefined collaboratorAuthorizations -> 403
      const impDb = demoStore.getDatabase();
      const savedImpCollabs = impDb.collaboratorAuthorizations;
      (impDb as { collaboratorAuthorizations?: unknown[] }).collaboratorAuthorizations = undefined;
      expect((await srv.apiJson('/api/diagnostics/import-accounting', {
        method: 'POST',
        token: partnerToken,
        body: { companyId: 'comp-alpine', selectedCurrency: 'CHF', rawText: '701|Sales|0|500000' },
      })).status).toBe(403);
      impDb.collaboratorAuthorizations = savedImpCollabs;

      const sampleFec = [
        'CompteNum|CompteLib|Debit|Credit',
        '215000|Equipment|400000|0',
        '512000|Bank|100000|0',
        '101000|Share Capital|0|300000',
        '164000|Bank Loans|0|200000',
        '701000|Sales|0|900000',
        '601000|Purchases|300000|0',
        '641000|Payroll|250000|0',
      ].join('\n');

      // Owning business default format + default fiscalYear + undefined financialYears fallback
      (impDb as { financialYears?: unknown[] }).financialYears = undefined;
      const okBiz = await srv.apiJson<{ record: { currency: string; revenue: number } }>(
        '/api/diagnostics/import-accounting',
        {
          method: 'POST',
          token: bizAlpineToken,
          body: { companyId: 'comp-alpine', selectedCurrency: 'CHF', rawText: sampleFec },
        }
      );
      expect(okBiz.status).toBe(200);
      expect(okBiz.data.record.currency).toBe('CHF');
      expect(okBiz.data.record.revenue).toBe(900_000);

      // Authorized partner importing with explicit format & fiscalYear
      const okPartner = await srv.apiJson<{ record: { fiscalYear: number } }>(
        '/api/diagnostics/import-accounting',
        {
          method: 'POST',
          token: partnerToken,
          body: {
            companyId: 'comp-alpine',
            fiscalYear: 2025,
            selectedCurrency: 'CHF',
            format: 'standard_csv',
            rawText: sampleFec.replace(/\|/g, ','),
          },
        }
      );
      expect(okPartner.status).toBe(200);
      expect(okPartner.data.record.fiscalYear).toBe(2025);
    });

    it('POST /api/diagnostics/express enforces strict CFADS DSCR, RBAC, and statutory promotion', async () => {
      expect((await srv.apiJson('/api/diagnostics/express', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/diagnostics/express', { method: 'POST', token: bizAlpineToken, body: {} })).status).toBe(400);
      expect((await srv.apiJson('/api/diagnostics/express', { method: 'POST', token: bizAlpineToken, body: { companyId: 'missing', currency: 'CHF' } })).status).toBe(404);
      expect((await srv.apiJson('/api/diagnostics/express', { method: 'POST', token: bizNorthstarToken, body: { companyId: 'comp-alpine', currency: 'CHF' } })).status).toBe(403);

      // Partner with undefined collaboratorAuthorizations -> 403
      const expDb = demoStore.getDatabase();
      const savedExpCollabs = expDb.collaboratorAuthorizations;
      (expDb as { collaboratorAuthorizations?: unknown[] }).collaboratorAuthorizations = undefined;
      expect((await srv.apiJson('/api/diagnostics/express', { method: 'POST', token: partnerToken, body: { companyId: 'comp-alpine', currency: 'CHF' } })).status).toBe(403);
      expDb.collaboratorAuthorizations = savedExpCollabs;

      // Invalid currency
      expect((await srv.apiJson('/api/diagnostics/express', {
        method: 'POST',
        token: bizAlpineToken,
        body: {
          companyId: 'comp-alpine',
          currency: '',
          revenue: 1_000_000,
          ebitda: 200_000,
          cfads: 180_000,
          cashAndEquivalents: 100_000,
          totalEquity: 400_000,
          totalFinancialDebt: 300_000,
          annualDebtService: 100_000,
        },
      })).status).toBe(400);

      // Valid express diagnostic by business (with CFADS + undefined financialYears fallback)
      (expDb as { financialYears?: unknown[] }).financialYears = undefined;
      const ok1 = await srv.apiJson<{ evaluation: { dscr: number }; record: { accountingStandard: string } }>(
        '/api/diagnostics/express',
        {
          method: 'POST',
          token: bizAlpineToken,
          body: {
            companyId: 'comp-alpine',
            fiscalYear: 2026,
            currency: 'CHF',
            revenue: 2_500_000,
            ebitda: 400_000,
            cfads: 300_000,
            cashAndEquivalents: 200_000,
            totalEquity: 800_000,
            totalFinancialDebt: 500_000,
            annualDebtService: 150_000,
          },
        }
      );
      expect(ok1.status).toBe(200);
      expect(ok1.data.evaluation.dscr).toBe(2);

      // Authorized partner with cfads: null (DSCR=N/A) and promoteToStatutory: true
      const ok2 = await srv.apiJson<{ evaluation: { dscr: number | null }; record: { accountingStandard: string } }>(
        '/api/diagnostics/express',
        {
          method: 'POST',
          token: partnerToken,
          body: {
            companyId: 'comp-alpine',
            currency: 'CHF',
            revenue: 2_500_000,
            ebitda: 400_000,
            cfads: null,
            cashAndEquivalents: 200_000,
            totalEquity: 800_000,
            totalFinancialDebt: 500_000,
            annualDebtService: 150_000,
            promoteToStatutory: true,
          },
        }
      );
      expect(ok2.status).toBe(200);
      expect(ok2.data.evaluation.dscr).toBeNull();
      expect(ok2.data.record.accountingStandard).toBe('Promoted Statutory 47-Field Draft');
    });
  });

  describe('Digital Guarantee Certificates, Closing Conditions Precedent & Loan Booking (US-35)', () => {
    it('enforces issuer authority, CP maker-checker waivers, currency/expiry checks, and books Loan', async () => {
      // Certificates: auth, RBAC, validation, issuance by admin & guarantee_fund credit_committee
      expect((await srv.apiJson('/api/guarantees/certificates', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/guarantees/certificates', {
        method: 'POST',
        token: lenderAtlanticCommitteeToken, // commercial bank, NOT guarantee_fund!
        body: { applicationId: 'APP-2026-014', programmeId: 'demo-prog-equipment', currency: 'USD' },
      })).status).toBe(403);
      expect((await srv.apiJson('/api/guarantees/certificates', {
        method: 'POST',
        token: adminToken,
        body: { applicationId: 'APP-2026-014', programmeId: 'demo-prog-equipment', currency: 'INVALID' },
      })).status).toBe(400);

      // Grant guarantee_fund credit_committee membership to usr-lender-2 for realistic test
      demoStore.getDatabase().memberships.push({
        id: 'mem-guar-cc-test',
        userId: 'usr-lender-2',
        organizationId: 'org-lender-guarantee',
        role: 'credit_committee',
        isPrimary: false,
      });
      const guarFundToken = await srv.issueDemoToken('usr-lender-2', 'org-lender-guarantee', 'credit_committee');

      const validCert = await srv.apiJson<{ certificate: GuaranteeCertificateRecord }>('/api/guarantees/certificates', {
        method: 'POST',
        token: guarFundToken,
        body: {
          applicationId: 'APP-2026-014',
          programmeId: 'demo-prog-equipment',
          approvedCoverPct: 75,
          maxCoveredAmount: 187_500,
          currency: 'usd',
          mode: 'principal_based',
        },
      });
      expect(validCert.status).toBe(200);
      expect(validCert.data.certificate.currency).toBe('USD');
      expect(validCert.data.certificate.certificateHash).toHaveLength(64);

      // Mismatched currency cert for testing 409 GUARANTEE_CERTIFICATE_INVALID
      const badCurrencyCert = await srv.apiJson<{ certificate: GuaranteeCertificateRecord }>('/api/guarantees/certificates', {
        method: 'POST',
        token: adminToken,
        body: {
          applicationId: 'APP-2026-014',
          programmeId: 'demo-prog-equipment',
          currency: 'EUR',
          validUntil: '2028-01-01T00:00:00Z',
        },
      });
      expect(badCurrencyCert.status).toBe(200);

      // Closing conditions init: auth, RBAC, 404, without cert, with cert
      expect((await srv.apiJson('/api/applications/APP-2026-014/closing-conditions', { method: 'POST' })).status).toBe(401);
      expect((await srv.apiJson('/api/applications/APP-2026-014/closing-conditions', { method: 'POST', token: lenderAtlanticAnalystToken })).status).toBe(403);
      expect((await srv.apiJson('/api/applications/MISSING/closing-conditions', { method: 'POST', token: lenderAtlanticCommitteeToken })).status).toBe(404);

      const cpNoCert = await srv.apiJson<{ conditions: { id: string; code: string }[] }>(
        '/api/applications/APP-2026-014/closing-conditions',
        { method: 'POST', token: lenderAtlanticRiskToken }
      );
      expect(cpNoCert.status).toBe(200);
      expect(cpNoCert.data.conditions.length).toBe(4);

      // Init with mismatched-currency cert first
      const cpBadCert = await srv.apiJson<{ conditions: { id: string; code: string }[] }>(
        '/api/applications/APP-2026-014/closing-conditions',
        { method: 'POST', token: adminToken, body: { certificateId: badCurrencyCert.data.certificate.id } }
      );
      expect(cpBadCert.status).toBe(200);
      expect(cpBadCert.data.conditions.length).toBe(5);

      const firstCpId = cpBadCert.data.conditions[0].id;

      // PATCH closing-conditions: auth, maker-checker 403, missing rationale 400, role 403, 404
      expect((await srv.apiJson(`/api/applications/APP-2026-014/closing-conditions/${firstCpId}`, { method: 'PATCH', body: { status: 'satisfied' } })).status).toBe(401);
      expect((await srv.apiJson(`/api/applications/APP-2026-014/closing-conditions/${firstCpId}`, { method: 'PATCH', token: lenderAtlanticRiskToken, body: { status: 'waived', waiverRationale: 'Risk cannot waive' } })).status).toBe(403);
      expect((await srv.apiJson(`/api/applications/APP-2026-014/closing-conditions/${firstCpId}`, { method: 'PATCH', token: lenderAtlanticCommitteeToken, body: { status: 'waived', waiverRationale: '  ' } })).status).toBe(400);
      expect((await srv.apiJson(`/api/applications/APP-2026-014/closing-conditions/${firstCpId}`, { method: 'PATCH', token: lenderAtlanticAnalystToken, body: { status: 'satisfied' } })).status).toBe(403);
      expect((await srv.apiJson('/api/applications/APP-2026-014/closing-conditions/missing-cp', { method: 'PATCH', token: lenderAtlanticCommitteeToken, body: { status: 'satisfied' } })).status).toBe(404);

      // Book loan while CPs pending -> 409 CLOSING_CONDITIONS_INCOMPLETE
      expect((await srv.apiJson('/api/applications/APP-2026-014/book-loan', { method: 'POST' })).status).toBe(401);
      expect((await srv.apiJson('/api/applications/APP-2026-014/book-loan', { method: 'POST', token: lenderAtlanticRiskToken })).status).toBe(403);
      expect((await srv.apiJson('/api/applications/MISSING/book-loan', { method: 'POST', token: lenderAtlanticCommitteeToken })).status).toBe(404);

      const blockedPending = await srv.apiJson<{ code: string }>('/api/applications/APP-2026-014/book-loan', {
        method: 'POST',
        token: lenderAtlanticCommitteeToken,
      });
      expect(blockedPending.status).toBe(409);
      expect(blockedPending.data.code).toBe('CLOSING_CONDITIONS_INCOMPLETE');

      // Satisfy all CPs on the mismatched-currency cert -> 409 GUARANTEE_CERTIFICATE_INVALID
      for (const cp of cpBadCert.data.conditions) {
        expect((await srv.apiJson(`/api/applications/APP-2026-014/closing-conditions/${cp.id}`, {
          method: 'PATCH',
          token: lenderAtlanticRiskToken,
          body: { status: 'satisfied' },
        })).status).toBe(200);
      }
      const blockedBadCert = await srv.apiJson<{ code: string }>('/api/applications/APP-2026-014/book-loan', {
        method: 'POST',
        token: lenderAtlanticCommitteeToken,
      });
      expect(blockedBadCert.status).toBe(409);
      expect(blockedBadCert.data.code).toBe('GUARANTEE_CERTIFICATE_INVALID');

      // Re-init with VALID matching USD cert, satisfy 4 and waive 1 with explicit rationale, then book Loan
      const cpGood = await srv.apiJson<{ conditions: { id: string }[] }>(
        '/api/applications/APP-2026-014/closing-conditions',
        { method: 'POST', token: lenderAtlanticCommitteeToken, body: { certificateId: validCert.data.certificate.id } }
      );
      for (let i = 0; i < cpGood.data.conditions.length; i++) {
        const cp = cpGood.data.conditions[i];
        if (i === 0) {
          expect((await srv.apiJson(`/api/applications/APP-2026-014/closing-conditions/${cp.id}`, {
            method: 'PATCH',
            token: lenderAtlanticCommitteeToken,
            body: { status: 'waived', waiverRationale: 'Credit committee approved deferred UBO filing' },
          })).status).toBe(200);
        } else {
          expect((await srv.apiJson(`/api/applications/APP-2026-014/closing-conditions/${cp.id}`, {
            method: 'PATCH',
            token: lenderAtlanticRiskToken,
            body: { status: 'satisfied' },
          })).status).toBe(200);
        }
      }
      // Empty patch hits `if (status)` false branch
      expect((await srv.apiJson(`/api/applications/APP-2026-014/closing-conditions/${cpGood.data.conditions[0].id}`, {
        method: 'PATCH',
        token: adminToken,
        body: {},
      })).status).toBe(200);

      const booked = await srv.apiJson<{ loan: Loan }>('/api/applications/APP-2026-014/book-loan', {
        method: 'POST',
        token: lenderAtlanticCommitteeToken,
        body: { interestRatePct: 6.1, covenantDscrMin: 1.25 },
      });
      expect(booked.status).toBe(200);
      expect(booked.data.loan.currency).toBe('USD');
      expect(booked.data.loan.interestRatePct).toBe(6.1);

      // Book another application without existing decisions or closing conditions (tests undefined closingConditions, fallback decisionId, missing company anonymizedLabel, & default rates)
      const bookDb = demoStore.getDatabase();
      (bookDb as { closingConditions?: unknown[] }).closingConditions = undefined;
      expect((await srv.apiJson('/api/applications/APP-2026-018/closing-conditions/missing', { method: 'PATCH', token: adminToken, body: { status: 'satisfied' } })).status).toBe(404);
      const app18 = bookDb.applications.find((a) => a.id === 'APP-2026-018')!;
      app18.companyId = 'comp-removed-for-label-fallback';
      const bookedNoDec = await srv.apiJson<{ loan: Loan }>('/api/applications/APP-2026-018/book-loan', {
        method: 'POST',
        token: adminToken,
      });
      expect(bookedNoDec.status).toBe(200);
      expect(bookedNoDec.data.loan.decisionId).toContain('dec-close-');
      expect(bookedNoDec.data.loan.interestRatePct).toBe(5.75);
      expect(bookedNoDec.data.loan.borrowerName).toBe(app18.publicTeaser.anonymizedLabel);

      // Book loan with satisfied CP referencing certificate when db.guaranteeCertificates is undefined -> 409
      bookDb.closingConditions = [
        {
          id: 'cp-orphan-cert',
          applicationId: 'APP-2026-022',
          code: 'guarantee_certificate_active',
          label: 'Cert',
          mandatory: true,
          status: 'satisfied',
          certificateId: 'gcert-missing',
          updatedAt: new Date().toISOString(),
        },
      ];
      (bookDb as { guaranteeCertificates?: unknown[] }).guaranteeCertificates = undefined;
      expect((await srv.apiJson('/api/applications/APP-2026-022/book-loan', { method: 'POST', token: adminToken })).status).toBe(409);
    });
  });

  describe('Subscriptions, Regulatory Licenses, Fee Guardrail, Liquidity & Basel III RWA (US-36 to US-39)', () => {
    it('PUT /api/admin/subscriptions/:orgId, POST /api/admin/regulatory-licenses & /api/admin/fee-guardrail/validate', async () => {
      // Subscriptions
      expect((await srv.apiJson('/api/admin/subscriptions/org-partner-accountant', { method: 'PUT', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/admin/subscriptions/org-partner-accountant', { method: 'PUT', token: partnerToken, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/admin/subscriptions/missing', { method: 'PUT', token: adminToken, body: {} })).status).toBe(404);

      const subUpd = await srv.apiJson<{ organization: { planTier: string; aiSpreadingCreditsRemaining: number } }>(
        '/api/admin/subscriptions/org-lender-atlantic',
        { method: 'PUT', token: adminToken, body: { planTier: 'institution_saas', aiSpreadingCreditsRemaining: 100 } }
      );
      expect(subUpd.status).toBe(200);
      expect(subUpd.data.organization.aiSpreadingCreditsRemaining).toBe(100);
      expect((await srv.apiJson('/api/admin/subscriptions/org-lender-atlantic', { method: 'PUT', token: adminToken, body: {} })).status).toBe(200);

      // Regulatory licenses
      expect((await srv.apiJson('/api/admin/regulatory-licenses', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/admin/regulatory-licenses', { method: 'POST', token: lenderAtlanticAnalystToken, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/admin/regulatory-licenses', { method: 'POST', token: adminToken, body: { jurisdictionCode: 'FR' } })).status).toBe(400);

      // Fee guardrail before license: blocked 422
      expect((await srv.apiJson('/api/admin/fee-guardrail/validate', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/admin/fee-guardrail/validate', { method: 'POST', token: bizNorthstarToken, body: {} })).status).toBe(403);

      const blockedFee = await srv.apiJson<{ allowed: boolean; code: string }>('/api/admin/fee-guardrail/validate', {
        method: 'POST',
        token: adminToken,
        body: {
          accountType: 'lender',
          instrumentType: 'debt_loan',
          jurisdictionCode: 'FR',
          feeModel: 'percentage_success_fee',
          bps: 75,
          currency: 'EUR',
        },
      });
      expect(blockedFee.status).toBe(422);
      expect(blockedFee.data.allowed).toBe(false);
      expect(blockedFee.data.code).toBe('REGULATORY_FEE_BLOCKED');

      // Register active FR license (with defaults) and CH license (with explicit authority & instruments)
      (demoStore.getDatabase() as { jurisdictionLicenses?: unknown[] }).jurisdictionLicenses = undefined;
      const licFr = await srv.apiJson<{ license: { id: string; authority: string } }>('/api/admin/regulatory-licenses', {
        method: 'POST',
        token: adminToken,
        body: {
          jurisdictionCode: 'fr',
          licenseType: 'credit_intermediary',
          licenseNumber: 'ORIAS-2026-9999',
          validUntil: '2029-12-31T00:00:00Z',
        },
      });
      expect(licFr.status).toBe(200);
      expect(licFr.data.license.authority).toBe('National Financial Authority');

      const licCh = await srv.apiJson<{ license: { id: string } }>('/api/admin/regulatory-licenses', {
        method: 'POST',
        token: adminToken,
        body: {
          jurisdictionCode: 'CH',
          licenseType: 'securities_broker',
          licenseNumber: 'FINMA-2026-001',
          authority: 'FINMA',
          permittedInstruments: ['equity', 'debt_loan'],
          validUntil: '2029-12-31T00:00:00Z',
        },
      });
      expect(licCh.status).toBe(200);

      // Re-validate FR fee now allowed 200
      const allowedFee = await srv.apiJson<{ allowed: boolean; enforcedFeeModel: string }>(
        '/api/admin/fee-guardrail/validate',
        {
          method: 'POST',
          token: adminToken,
          body: {
            accountType: 'lender',
            instrumentType: 'debt_loan',
            jurisdictionCode: 'FR',
            feeModel: 'percentage_success_fee',
            bps: 50,
            currency: 'EUR',
          },
        }
      );
      expect(allowedFee.status).toBe(200);
      expect(allowedFee.data.allowed).toBe(true);
      expect(allowedFee.data.enforcedFeeModel).toBe('licensed_origination_bps');
    });

    it('GET /api/marketplace/liquidity-check & POST /api/guarantees/rwa-relief', async () => {
      expect((await srv.apiJson('/api/marketplace/liquidity-check')).status).toBe(401);
      const liqDefault = await srv.apiJson<{ matchedCount: number; densityStatus: string }>(
        '/api/marketplace/liquidity-check',
        { token: bizAlpineToken }
      );
      expect(liqDefault.status).toBe(200);
      expect(typeof liqDefault.data.matchedCount).toBe('number');

      const liqExplicit = await srv.apiJson<{ densityStatus: string }>(
        '/api/marketplace/liquidity-check?countryCode=CH&currency=CHF&financingType=debt_loan&sector=Industrial%20Manufacturing&amount=300000',
        { token: bizAlpineToken }
      );
      expect(liqExplicit.status).toBe(200);

      // RWA relief
      expect((await srv.apiJson('/api/guarantees/rwa-relief', { method: 'POST', body: {} })).status).toBe(401);

      const rwaDemo = await srv.apiJson<{ indicativeRwaReductionPct: number | null; warning?: string }>(
        '/api/guarantees/rwa-relief',
        {
          method: 'POST',
          token: lenderHelvetiaAnalystToken,
          body: {
            requestedLoanAmount: 300_000,
            currency: 'CHF',
            guaranteePct: 70,
            capAmount: 150_000,
            programmeId: 'demo-prog-equipment',
          },
        }
      );
      expect(rwaDemo.status).toBe(200);
      expect(rwaDemo.data.indicativeRwaReductionPct).toBeNull();

      const rwaVerified = await srv.apiJson<{ indicativeRwaReductionPct: number | null; guaranteedTranche: number }>(
        '/api/guarantees/rwa-relief',
        {
          method: 'POST',
          token: lenderHelvetiaAnalystToken,
          body: {
            requestedLoanAmount: 300_000,
            currency: 'CHF',
            guaranteePct: 70,
            capAmount: 150_000,
            isVerifiedPublicGuarantor: true,
          },
        }
      );
      expect(rwaVerified.status).toBe(200);
      expect(rwaVerified.data.guaranteedTranche).toBe(150_000);
      expect(rwaVerified.data.indicativeRwaReductionPct).toBe(50);

      // Empty body defaults + unknown programmeId with undefined guaranteeProgrammes
      const rwaEmpty = await srv.apiJson<{ indicativeRwaReductionPct: number | null }>('/api/guarantees/rwa-relief', {
        method: 'POST',
        token: lenderHelvetiaAnalystToken,
        body: {},
      });
      expect(rwaEmpty.status).toBe(200);
      expect(rwaEmpty.data.indicativeRwaReductionPct).toBeNull();

      (demoStore.getDatabase() as { guaranteeProgrammes?: unknown[] }).guaranteeProgrammes = undefined;
      const rwaMissingProg = await srv.apiJson<{ indicativeRwaReductionPct: number | null }>('/api/guarantees/rwa-relief', {
        method: 'POST',
        token: lenderHelvetiaAnalystToken,
        body: { requestedLoanAmount: 100_000, currency: 'CHF', guaranteePct: 70, programmeId: 'prog-missing' },
      });
      expect(rwaMissingProg.status).toBe(200);
      expect(rwaMissingProg.data.indicativeRwaReductionPct).toBeNull();
    });
  });

  describe('Portable Financial Passport, Credit Memo & Banker Magic Links (US-40, US-41)', () => {
    it('covers passport creation, bilingual memo, magic link issuance, webmail block, preview & revocation', async () => {
      expect((await srv.apiJson('/api/passports', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/passports/fp-1/credit-memo')).status).toBe(401);
      expect((await srv.apiJson('/api/passports/fp-1/magic-links', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/passports/magic-links/pml-1/revoke', { method: 'POST' })).status).toBe(401);

      // Admin has no company -> 404 when companyId omitted
      expect((await srv.apiJson('/api/passports', { method: 'POST', token: adminToken, body: {} })).status).toBe(404);
      // Cross-org blocked -> 403 (and partner with undefined collaboratorAuthorizations)
      expect((await srv.apiJson('/api/passports', { method: 'POST', token: bizNorthstarToken, body: { companyId: 'comp-alpine' } })).status).toBe(403);

      const passDb = demoStore.getDatabase();
      const savedPassCollabs = passDb.collaboratorAuthorizations;
      (passDb as { collaboratorAuthorizations?: unknown[] }).collaboratorAuthorizations = undefined;
      expect((await srv.apiJson('/api/passports', { method: 'POST', token: partnerToken, body: { companyId: 'comp-alpine' } })).status).toBe(403);
      passDb.collaboratorAuthorizations = savedPassCollabs;

      // Undefined financialPassports / passportMagicLinks fallbacks on sub-routes
      (passDb as { financialPassports?: unknown[] }).financialPassports = undefined;
      (passDb as { passportMagicLinks?: unknown[] }).passportMagicLinks = undefined;
      expect((await srv.apiJson('/api/passports/missing/credit-memo', { token: bizAlpineToken })).status).toBe(404);
      expect((await srv.apiJson('/api/passports/missing/magic-links', { method: 'POST', token: bizAlpineToken, body: { allowedDomain: 'ubs.ch' } })).status).toBe(404);
      expect((await srv.apiJson('/api/public/magic-links/missing/preview', { method: 'POST', body: { bankerEmail: 'a@ubs.ch' } })).status).toBe(403);
      expect((await srv.apiJson('/api/passports/magic-links/missing/revoke', { method: 'POST', token: bizAlpineToken })).status).toBe(404);

      // Create passport for Northstar (has seeded documents in db.documents -> covers documentChecksums.map!)
      const pNorthstar = await srv.apiJson<{ passport: { id: string; documentChecksums: string[] } }>(
        '/api/passports',
        { method: 'POST', token: bizNorthstarToken, body: {} }
      );
      expect(pNorthstar.status).toBe(200);
      expect(pNorthstar.data.passport.documentChecksums.length).toBeGreaterThan(0);

      // Create passport as owning business (with financialYears)
      const p1 = await srv.apiJson<{ passport: { id: string; version: number; currency: string; integrityHash: string } }>(
        '/api/passports',
        { method: 'POST', token: bizAlpineToken, body: {} }
      );
      expect(p1.status).toBe(200);
      expect(p1.data.passport.version).toBe(1);
      expect(p1.data.passport.integrityHash).toHaveLength(64);
      const passportId = p1.data.passport.id;

      // Create v2 via authorized partner
      const p2 = await srv.apiJson<{ passport: { id: string; version: number } }>(
        '/api/passports',
        { method: 'POST', token: partnerToken, body: { companyId: 'comp-alpine' } }
      );
      expect(p2.status).toBe(200);
      expect(p2.data.passport.version).toBe(2);

      // Create passport for company with NO financialYears & empty then invalid preferredCurrency (covers both 'CHF' fallbacks)
      const savedFys = passDb.financialYears;
      (passDb as { financialYears?: unknown[] }).financialYears = undefined;
      passDb.companies.find((c) => c.id === 'comp-coastline')!.preferredCurrency = '';
      const pNoFyEmpty = await srv.apiJson<{ passport: { currency: string; dscr: number | null } }>(
        '/api/passports',
        { method: 'POST', token: adminToken, body: { companyId: 'comp-coastline' } }
      );
      expect(pNoFyEmpty.status).toBe(200);
      expect(pNoFyEmpty.data.passport.currency).toBe('CHF');

      passDb.companies.find((c) => c.id === 'comp-coastline')!.preferredCurrency = 'INVALID';
      const pNoFy = await srv.apiJson<{ passport: { currency: string; dscr: number | null } }>(
        '/api/passports',
        { method: 'POST', token: adminToken, body: { companyId: 'comp-coastline' } }
      );
      passDb.financialYears = savedFys;
      expect(pNoFy.status).toBe(200);
      expect(pNoFy.data.passport.currency).toBe('CHF');
      expect(pNoFy.data.passport.dscr).toBeNull();

      // Credit memo: 404, 403 (incl. partner without collaboratorAuthorizations), EN (owner), FR (partner)
      expect((await srv.apiJson('/api/passports/missing/credit-memo', { token: bizAlpineToken })).status).toBe(404);
      expect((await srv.apiJson(`/api/passports/${passportId}/credit-memo`, { token: bizNorthstarToken })).status).toBe(403);
      (passDb as { collaboratorAuthorizations?: unknown[] }).collaboratorAuthorizations = undefined;
      expect((await srv.apiJson(`/api/passports/${passportId}/credit-memo`, { token: partnerToken })).status).toBe(403);
      passDb.collaboratorAuthorizations = savedPassCollabs;

      const memoEn = await srv.apiJson<{ memo: { title: string } }>(`/api/passports/${passportId}/credit-memo`, {
        token: bizAlpineToken,
      });
      expect(memoEn.status).toBe(200);
      expect(memoEn.data.memo.title).toContain('Executive Credit');

      const memoFr = await srv.apiJson<{ memo: { title: string } }>(`/api/passports/${passportId}/credit-memo?lang=fr`, {
        token: partnerToken,
      });
      expect(memoFr.status).toBe(200);
      expect(memoFr.data.memo.title).toContain('Mémorandum');

      // Magic links: 404, 403, 400 consumer webmail, 200 corporate domain (with & without expiresInDays)
      expect((await srv.apiJson('/api/passports/missing/magic-links', { method: 'POST', token: bizAlpineToken, body: { allowedDomain: 'ubs.ch' } })).status).toBe(404);
      expect((await srv.apiJson(`/api/passports/${passportId}/magic-links`, { method: 'POST', token: bizNorthstarToken, body: { allowedDomain: 'ubs.ch' } })).status).toBe(403);
      expect((await srv.apiJson(`/api/passports/${passportId}/magic-links`, { method: 'POST', token: bizAlpineToken, body: { allowedDomain: 'gmail.com' } })).status).toBe(400);
      expect((await srv.apiJson(`/api/passports/${passportId}/magic-links`, { method: 'POST', token: bizAlpineToken, body: {} })).status).toBe(400);

      (passDb as { passportMagicLinks?: unknown[] }).passportMagicLinks = undefined;
      const ml = await srv.apiJson<{ magicLink: { id: string; token: string; allowedDomain: string } }>(
        `/api/passports/${passportId}/magic-links`,
        { method: 'POST', token: bizAlpineToken, body: { allowedDomain: 'UBS.CH' } }
      );
      expect(ml.status).toBe(200);
      expect(ml.data.magicLink.allowedDomain).toBe('ubs.ch');

      // Public preview: invalid token 403, webmail 403, wrong bank domain 403, valid institutional email 200
      expect((await srv.apiJson('/api/public/magic-links/badtoken/preview', { method: 'POST', body: { bankerEmail: 'a@ubs.ch' } })).status).toBe(403);
      expect((await srv.apiJson(`/api/public/magic-links/${ml.data.magicLink.token}/preview`, { method: 'POST', body: { bankerEmail: 'banker@gmail.com' } })).status).toBe(403);
      expect((await srv.apiJson(`/api/public/magic-links/${ml.data.magicLink.token}/preview`, { method: 'POST', body: { bankerEmail: 'banker@otherbank.ch' } })).status).toBe(403);

      const preview = await srv.apiJson<{ teaserOnly: boolean; integrityHash: string }>(
        `/api/public/magic-links/${ml.data.magicLink.token}/preview`,
        { method: 'POST', body: { bankerEmail: 'credit@ubs.ch' } }
      );
      expect(preview.status).toBe(200);
      expect(preview.data.teaserOnly).toBe(true);
      expect(preview.data.integrityHash).toBe(p1.data.passport.integrityHash);

      // Preview when linked company/passport missing (covers Corporate / International / CHF fallbacks)
      passDb.passportMagicLinks!.push({
        id: 'pml-orphan-1',
        passportId: 'fp-missing',
        companyId: 'comp-missing',
        organizationId: 'org-biz-alpine',
        token: 'tok-orphan-preview',
        allowedDomain: 'ubs.ch',
        expiresAt: new Date(Date.now() + 86400_000).toISOString(),
        status: 'active',
        createdAt: new Date().toISOString(),
      });
      const savedPassports = passDb.financialPassports;
      (passDb as { financialPassports?: unknown[] }).financialPassports = undefined;
      const orphanPreview = await srv.apiJson<{ anonymizedLabel: string; currency: string }>(
        '/api/public/magic-links/tok-orphan-preview/preview',
        { method: 'POST', body: { bankerEmail: 'credit@ubs.ch' } }
      );
      passDb.financialPassports = savedPassports;
      expect(orphanPreview.status).toBe(200);
      expect(orphanPreview.data.anonymizedLabel).toBe('Corporate SME (International)');
      expect(orphanPreview.data.currency).toBe('CHF');

      // Revoke magic link: 404, 403, 200, then preview returns 403
      expect((await srv.apiJson('/api/passports/magic-links/missing/revoke', { method: 'POST', token: bizAlpineToken })).status).toBe(404);
      expect((await srv.apiJson(`/api/passports/magic-links/${ml.data.magicLink.id}/revoke`, { method: 'POST', token: bizNorthstarToken })).status).toBe(403);

      const revoked = await srv.apiJson<{ ok: boolean; magicLink: { status: string } }>(
        `/api/passports/magic-links/${ml.data.magicLink.id}/revoke`,
        { method: 'POST', token: bizAlpineToken }
      );
      expect(revoked.status).toBe(200);
      expect(revoked.data.magicLink.status).toBe('revoked');

      expect((await srv.apiJson(`/api/public/magic-links/${ml.data.magicLink.token}/preview`, { method: 'POST', body: { bankerEmail: 'credit@ubs.ch' } })).status).toBe(403);
    });
  });

  describe('Lifecycle Activation, Unblockers, Expiry Watchdog & Quarterly Covenant Filings (US-46 to US-49)', () => {
    it('evaluates persona activation, computes unblocker nudges, and scans expiries', async () => {
      expect((await srv.apiJson('/api/lifecycle/evaluate-activation', { method: 'POST' })).status).toBe(401);
      expect((await srv.apiJson('/api/lifecycle/unblockers')).status).toBe(401);
      expect((await srv.apiJson('/api/lifecycle/expiry-watchdog')).status).toBe(401);

      // Business activation (persists activatedAt on first run, returns cached on second)
      const act1 = await srv.apiJson<{ activated: boolean; milestone: string }>('/api/lifecycle/evaluate-activation', {
        method: 'POST',
        token: bizAlpineToken,
      });
      expect(act1.status).toBe(200);
      expect(act1.data.activated).toBe(true);
      expect(act1.data.milestone).toBe('sme_activated');

      const act2 = await srv.apiJson<{ activated: boolean }>('/api/lifecycle/evaluate-activation', {
        method: 'POST',
        token: bizAlpineToken,
      });
      expect(act2.status).toBe(200);
      expect(act2.data.activated).toBe(true);

      // Lender activation without & with forceQualifyingCheck
      const lenderNoForce = await srv.apiJson<{ activated: boolean }>('/api/lifecycle/evaluate-activation', {
        method: 'POST',
        token: lenderAtlanticAnalystToken,
      });
      expect(lenderNoForce.status).toBe(200);
      const lenderForce = await srv.apiJson<{ activated: boolean }>('/api/lifecycle/evaluate-activation', {
        method: 'POST',
        token: lenderAtlanticAnalystToken,
        body: { forceQualifyingCheck: true },
      });
      expect(lenderForce.status).toBe(200);
      expect(lenderForce.data.activated).toBe(true);

      // Partner & Investor activation (including limited AccessGrant & undefined optional collections)
      const actDb = demoStore.getDatabase();
      actDb.accessGrants.forEach((ag) => {
        if (ag.granteeOrgId === 'org-inv-horizon') ag.status = 'limited';
      });
      expect((await srv.apiJson('/api/lifecycle/evaluate-activation', { method: 'POST', token: partnerToken })).status).toBe(200);
      expect((await srv.apiJson('/api/lifecycle/evaluate-activation', { method: 'POST', token: investorToken })).status).toBe(200);

      (actDb as { financialYears?: unknown[] }).financialYears = undefined;
      (actDb as { collaboratorAuthorizations?: unknown[] }).collaboratorAuthorizations = undefined;
      (actDb as { riskEvaluations?: unknown[] }).riskEvaluations = undefined;
      expect((await srv.apiJson('/api/lifecycle/evaluate-activation', { method: 'POST', token: bizNorthstarToken })).status).toBe(200);

      // Unblockers
      const unblockers = await srv.apiJson<{ nudges: { accessRequestId: string }[] }>('/api/lifecycle/unblockers', {
        token: bizNorthstarToken,
      });
      expect(unblockers.status).toBe(200);
      expect(Array.isArray(unblockers.data.nudges)).toBe(true);

      // Expiry watchdog: first with undefined guaranteeCertificates, then with expiring grant, doc & cert
      const db = demoStore.getDatabase();
      (db as { guaranteeCertificates?: unknown[] }).guaranteeCertificates = undefined;
      expect((await srv.apiJson('/api/lifecycle/expiry-watchdog', { token: bizNorthstarToken })).status).toBe(200);

      const soonIso = new Date(Date.now() + 5 * 86400 * 1000).toISOString();
      db.accessGrants[0].expiresAt = soonIso;
      db.documents[0].expiresAt = soonIso;
      db.guaranteeCertificates = [
        {
          id: 'gcert-soon',
          applicationId: 'APP-2026-014',
          programmeId: 'demo-prog-equipment',
          issuedByOrgId: 'org-biz-northstar',
          approvedCoverPct: 70,
          maxCoveredAmount: 100_000,
          currency: 'USD',
          mode: 'principal_based',
          validUntil: soonIso,
          certificateHash: 'abc',
          issuedAt: new Date().toISOString(),
        },
      ];
      const watchdog = await srv.apiJson<{ items: { entityType: string; windowBucket: string }[] }>(
        '/api/lifecycle/expiry-watchdog',
        { token: bizNorthstarToken }
      );
      expect(watchdog.status).toBe(200);
      expect(watchdog.data.items.some((i) => i.entityType === 'AccessGrant')).toBe(true);
      expect(watchdog.data.items.some((i) => i.entityType === 'DocumentRecord')).toBe(true);
      expect(watchdog.data.items.some((i) => i.entityType === 'GuaranteeCertificate')).toBe(true);
    });

    it('POST /api/loans/:id/covenant-filings enforces tenancy, currency lock, compliant vs breach alert', async () => {
      expect((await srv.apiJson('/api/loans/LN-2025-114/covenant-filings', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/loans/MISSING/covenant-filings', { method: 'POST', token: bizNorthstarToken, body: {} })).status).toBe(404);
      expect((await srv.apiJson('/api/loans/LN-2025-114/covenant-filings', { method: 'POST', token: bizAlpineToken, body: {} })).status).toBe(403);

      // Partner with undefined collaboratorAuthorizations -> 403
      const covDb = demoStore.getDatabase();
      const savedCovCollabs = covDb.collaboratorAuthorizations;
      (covDb as { collaboratorAuthorizations?: unknown[] }).collaboratorAuthorizations = undefined;
      expect((await srv.apiJson('/api/loans/LN-2025-114/covenant-filings', { method: 'POST', token: partnerToken, body: {} })).status).toBe(403);
      covDb.collaboratorAuthorizations = savedCovCollabs;

      // Omitted currency / cfads / scheduledDebtService -> 400
      expect((await srv.apiJson('/api/loans/LN-2025-114/covenant-filings', {
        method: 'POST',
        token: bizNorthstarToken,
        body: {},
      })).status).toBe(400);

      // Compliant filing
      (covDb as { covenantFilings?: unknown[] }).covenantFilings = undefined;
      const compliant = await srv.apiJson<{ filing: { status: string; dscr: number }; alertCreated: boolean }>(
        '/api/loans/LN-2025-114/covenant-filings',
        {
          method: 'POST',
          token: bizNorthstarToken,
          body: { quarterLabel: '2026-Q4', currency: 'USD', cfads: 240_000, scheduledDebtService: 120_000 },
        }
      );
      expect(compliant.status).toBe(200);
      expect(compliant.data.filing.status).toBe('compliant');
      expect(compliant.data.alertCreated).toBe(false);

      // Breach filing by admin on loan with missing borrowerCompany -> hits borrowerCompany?.organizationId || actor.organizationId
      const loan101 = covDb.loans.find((l) => l.id === 'LN-2025-101')!;
      loan101.borrowerCompanyId = 'comp-removed-covenant';
      const breach = await srv.apiJson<{ filing: { status: string; organizationId: string }; alertCreated: boolean }>(
        '/api/loans/LN-2025-101/covenant-filings',
        {
          method: 'POST',
          token: adminToken,
          body: { currency: 'EUR', cfads: 80_000, scheduledDebtService: 100_000 },
        }
      );
      expect(breach.status).toBe(200);
      expect(breach.data.filing.status).toBe('breach');
      expect(breach.data.filing.organizationId).toBe('org-platform-admin');
      expect(breach.data.alertCreated).toBe(true);
      expect(loan101.status).toBe('watchlist');

      // Authorized partner filing on an Alpine loan
      demoStore.getDatabase().loans.push({
        id: 'LN-ALPINE-1',
        applicationId: 'FIN-2026-000145',
        decisionId: 'DEC-1',
        lenderOrgId: 'org-lender-helvetia',
        borrowerCompanyId: 'comp-alpine',
        borrowerName: 'Alpine Manufacturing AG',
        country: 'Switzerland',
        principalAmount: 300_000,
        outstandingPrincipal: 280_000,
        currency: 'CHF',
        interestRatePct: 4.0,
        termMonths: 60,
        maturityDate: '2031-01-01',
        status: 'performing',
        covenantDscrMin: 1.2,
        latestDscr: 1.5,
        isDemoRecord: true,
      });
      const partnerFiling = await srv.apiJson<{ filing: { status: string } }>(
        '/api/loans/LN-ALPINE-1/covenant-filings',
        {
          method: 'POST',
          token: partnerToken,
          body: { quarterLabel: '2026-Q4', currency: 'CHF', cfads: 180_000, scheduledDebtService: 100_000 },
        }
      );
      expect(partnerFiling.status).toBe(200);
      expect(partnerFiling.data.filing.status).toBe('compliant');
    });
  });

  describe('Training, CPA Certification, Partner Client Invites & Decline Fallbacks (US-51 to US-53)', () => {
    it('covers AI calibration, CPA certification & public certified partners directory', async () => {
      expect((await srv.apiJson('/api/training/ai-calibration', { method: 'POST', body: {} })).status).toBe(401);

      const failCal = await srv.apiJson<{ calibrated: boolean; feedback: string[] }>('/api/training/ai-calibration', {
        method: 'POST',
        token: lenderAtlanticAnalystToken,
        body: { exactMatchDecision: 'rejected' },
      });
      expect(failCal.status).toBe(400);
      expect(failCal.data.calibrated).toBe(false);
      expect(failCal.data.feedback.length).toBeGreaterThan(0);

      const passCal = await srv.apiJson<{ calibrated: boolean; completedAt: string }>('/api/training/ai-calibration', {
        method: 'POST',
        token: lenderAtlanticAnalystToken,
        body: {
          exactMatchDecision: 'validated',
          ocrShiftDecision: 'edited',
          ocrShiftOverrideReason: 'Corrected decimal comma shift against audited PDF page 4',
          hallucinatedRatioDecision: 'rejected',
        },
      });
      expect(passCal.status).toBe(200);
      expect(passCal.data.calibrated).toBe(true);

      // CPA certification (including omitted quizScorePct -> 400)
      expect((await srv.apiJson('/api/training/cpa-certification', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/training/cpa-certification', { method: 'POST', token: bizNorthstarToken, body: { quizScorePct: 90 } })).status).toBe(403);
      expect((await srv.apiJson('/api/training/cpa-certification', { method: 'POST', token: partnerToken, body: {} })).status).toBe(400);

      const beforeDir = await srv.apiJson<{ partners: unknown[] }>('/api/public/certified-partners');
      expect(beforeDir.data.partners.length).toBe(0);

      const certOk = await srv.apiJson<{ certified: boolean }>('/api/training/cpa-certification', {
        method: 'POST',
        token: partnerToken,
        body: { quizScorePct: 92, directoryOptIn: true },
      });
      expect(certOk.status).toBe(200);
      expect(certOk.data.certified).toBe(true);

      // Test default partnerSubcategory fallback
      demoStore.getDatabase().organizations.find((o) => o.id === 'org-partner-accountant')!.partnerSubcategory = undefined;
      const afterDir = await srv.apiJson<{ partners: { orgId: string; partnerSubcategory: string }[] }>(
        '/api/public/certified-partners'
      );
      expect(afterDir.status).toBe(200);
      expect(afterDir.data.partners.length).toBe(1);
      expect(afterDir.data.partners[0].partnerSubcategory).toBe('chartered_accountant');
    });

    it('covers partner client invites, seat-cap 402, sovereign borrower authority block & workspace claim', async () => {
      expect((await srv.apiJson('/api/partner/client-invites', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/partner/client-invites', { method: 'POST', token: bizNorthstarToken, body: {} })).status).toBe(403);

      // Seat cap 402 when partner downgraded to 1-client starter tier (already has collab-1 active)
      demoStore.getDatabase().organizations.find((o) => o.id === 'org-partner-accountant')!.planTier = 'partner_starter_1_client';
      const capped = await srv.apiJson<{ allowed: boolean }>('/api/partner/client-invites', {
        method: 'POST',
        token: partnerToken,
        body: { clientCompanyName: 'Capped Co', clientEmail: 'ceo@capped.example', currency: 'CHF' },
      });
      expect(capped.status).toBe(402);
      expect(capped.data.allowed).toBe(false);

      // Restore undefined planTier fallback ('partner_practice_10') & undefined collaboratorAuthorizations
      const invDb = demoStore.getDatabase();
      invDb.organizations.find((o) => o.id === 'org-partner-accountant')!.planTier = undefined;
      (invDb as { collaboratorAuthorizations?: unknown[] }).collaboratorAuthorizations = undefined;

      // Validation 400
      expect((await srv.apiJson('/api/partner/client-invites', {
        method: 'POST',
        token: partnerToken,
        body: { clientCompanyName: 'No Email', clientEmail: 'invalid', currency: 'CHF' },
      })).status).toBe(400);

      // Claim when partnerClientInvites is undefined -> 400
      (invDb as { partnerClientInvites?: unknown[] }).partnerClientInvites = undefined;
      expect((await srv.apiJson('/api/partner/client-invites/unknown-token/claim', { method: 'POST', body: { fullName: 'CEO', password: 'Password123!' } })).status).toBe(400);

      // Valid invite
      const inv1 = await srv.apiJson<{ invite: { id: string; token: string } }>('/api/partner/client-invites', {
        method: 'POST',
        token: partnerToken,
        body: { clientCompanyName: 'Zurich MedTech GmbH', clientEmail: 'CFO@ZURICH-MED.EXAMPLE', currency: 'chf' },
      });
      expect(inv1.status).toBe(200);
      const invToken = inv1.data.invite.token;

      // Sovereign borrower authority blocks partner submission
      expect((await srv.apiJson(`/api/partner/client-invites/${inv1.data.invite.id}/submit-application`, { method: 'POST' })).status).toBe(401);
      expect((await srv.apiJson(`/api/partner/client-invites/${inv1.data.invite.id}/submit-application`, { method: 'POST', token: partnerToken })).status).toBe(403);

      // Claim validations
      expect((await srv.apiJson(`/api/partner/client-invites/${invToken}/claim`, { method: 'POST', body: { fullName: 'CEO', password: '123' } })).status).toBe(400);
      expect((await srv.apiJson('/api/partner/client-invites/unknown-token/claim', { method: 'POST', body: { fullName: 'CEO', password: 'Password123!' } })).status).toBe(400);

      // Valid claim (with collaboratorAuthorizations undefined -> hits ?? [])
      const claimed = await srv.apiJson<{
        token: string;
        user: { email: string };
        company: { legalName: string };
        authorization: { canAccessConfidentialDocs: boolean };
      }>(`/api/partner/client-invites/${invToken}/claim`, {
        method: 'POST',
        body: { fullName: 'Anna Keller', password: 'StrongPassword123', allowConfidentialDocs: true },
      });
      expect(claimed.status).toBe(200);
      expect(claimed.data.token.length).toBeGreaterThan(20);
      expect(claimed.data.company.legalName).toBe('Zurich MedTech GmbH');
      expect(claimed.data.authorization.canAccessConfidentialDocs).toBe(true);

      // Re-claiming same token -> 400
      expect((await srv.apiJson(`/api/partner/client-invites/${invToken}/claim`, {
        method: 'POST',
        body: { fullName: 'Anna Keller', password: 'StrongPassword123' },
      })).status).toBe(400);
    });

    it('covers zero-leakage declined-deal fallback recommendations and borrower-consented sharing', async () => {
      expect((await srv.apiJson('/api/applications/APP-2026-014/fallback-recommendations')).status).toBe(401);
      expect((await srv.apiJson('/api/applications/MISSING/fallback-recommendations', { token: bizNorthstarToken })).status).toBe(404);
      expect((await srv.apiJson('/api/applications/APP-2026-014/fallback-recommendations', { token: bizAlpineToken })).status).toBe(403);

      const recDefault = await srv.apiJson<{ reasonCategory: string; recommendedPaths: string[] }>(
        '/api/applications/APP-2026-014/fallback-recommendations',
        { token: bizNorthstarToken }
      );
      expect(recDefault.status).toBe(200);
      expect(recDefault.data.reasonCategory).toBe('collateral_shortfall');

      const recExplicit = await srv.apiJson<{ reasonCategory: string }>(
        '/api/applications/APP-2026-014/fallback-recommendations?reasonCategory=working_capital_receivables',
        { token: adminToken }
      );
      expect(recExplicit.status).toBe(200);
      expect(recExplicit.data.reasonCategory).toBe('working_capital_receivables');

      // Fallback share
      expect((await srv.apiJson('/api/applications/APP-2026-014/fallback-share', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/applications/MISSING/fallback-share', { method: 'POST', token: bizNorthstarToken, body: {} })).status).toBe(404);
      expect((await srv.apiJson('/api/applications/APP-2026-014/fallback-share', { method: 'POST', token: adminToken, body: { targetOrgId: 'org-lender-helvetia', consentConfirmed: true } })).status).toBe(403);
      expect((await srv.apiJson('/api/applications/APP-2026-014/fallback-share', { method: 'POST', token: bizNorthstarToken, body: { targetOrgId: 'org-lender-helvetia', consentConfirmed: false } })).status).toBe(400);
      expect((await srv.apiJson('/api/applications/APP-2026-014/fallback-share', { method: 'POST', token: bizNorthstarToken, body: { targetOrgId: 'org-missing', consentConfirmed: true } })).status).toBe(404);

      const shared = await srv.apiJson<{ grant: { granteeOrgId: string }; sanitizedPayloadSummary: string }>(
        '/api/applications/APP-2026-014/fallback-share',
        {
          method: 'POST',
          token: bizNorthstarToken,
          body: { targetOrgId: 'org-lender-helvetia', consentConfirmed: true },
        }
      );
      expect(shared.status).toBe(200);
      expect(shared.data.grant.granteeOrgId).toBe('org-lender-helvetia');
      expect(shared.data.sanitizedPayloadSummary).toMatch(/zero prior lender decisions/i);
    });
  });

  describe('Emergency Access Kill-Switch & 4-Tier Support Desk (US-54, US-55)', () => {
    it('POST /api/security/revoke-all-access enforces principal RBAC, confirmation, and revokes all 5 surfaces', async () => {
      expect((await srv.apiJson('/api/security/revoke-all-access', { method: 'POST', body: { confirmRevokeAll: true } })).status).toBe(401);
      // Finance manager or lender cannot trigger emergency kill-switch
      expect((await srv.apiJson('/api/security/revoke-all-access', { method: 'POST', token: bizNorthstarFmToken, body: { confirmRevokeAll: true } })).status).toBe(403);
      expect((await srv.apiJson('/api/security/revoke-all-access', { method: 'POST', token: lenderAtlanticAnalystToken, body: { confirmRevokeAll: true } })).status).toBe(403);
      // Missing confirmation
      expect((await srv.apiJson('/api/security/revoke-all-access', { method: 'POST', token: bizAlpineToken, body: { confirmRevokeAll: false } })).status).toBe(400);

      // Seed active + limited/revoked/other-org records across ALL 5 surfaces for org-biz-alpine
      const db = demoStore.getDatabase();
      const alpineGrant = db.accessGrants.find((g) => g.grantedByOrgId === 'org-biz-alpine');
      if (alpineGrant) alpineGrant.status = 'limited';
      if (db.businessPlans && db.businessPlans[0]) {
        db.businessPlans[0].organizationId = 'org-biz-alpine';
        db.businessPlans[0].sharedWith = [
          {
            orgId: 'org-lender-helvetia',
            orgName: 'Helvetia Commercial Bank',
            audienceType: 'lender',
            sharedAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 86400_000).toISOString(),
            status: 'active',
          },
          {
            orgId: 'org-lender-swissdev',
            orgName: 'Swiss Dev',
            audienceType: 'lender',
            sharedAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 86400_000).toISOString(),
            status: 'revoked',
          },
        ];
        db.businessPlans.push(
          { ...db.businessPlans[0], id: 'bp-alpine-noshare', organizationId: 'org-biz-alpine', sharedWith: undefined as never },
          { ...db.businessPlans[0], id: 'bp-other-org', organizationId: 'org-biz-northstar' }
        );
      }
      db.collaterals.push({
        id: 'col-alpine-empty-shares',
        applicationId: 'FIN-2026-000145',
        companyId: 'comp-alpine',
        organizationId: 'org-biz-alpine',
        assetType: 'Equipment',
        description: 'Unshared',
        estimatedValue: 10_000,
        currency: 'CHF',
        valuationBasis: 'Book',
        lienPriority: 'Second',
        sharedWithOrgIds: [],
      });
      db.documents.push({
        id: 'doc-alpine-shared-test',
        applicationId: 'FIN-2026-000145',
        companyId: 'comp-alpine',
        organizationId: 'org-biz-alpine',
        filename: 'Alpine_Private.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 1234,
        category: 'Financial Statements',
        reportingPeriod: 'FY 2025',
        currency: 'CHF',
        status: 'validated',
        checksum: 'sha256-alpine',
        isDuplicate: false,
        uploadedAt: new Date().toISOString(),
        uploadedBy: 'Lukas Meyer',
        sharedWithOrgIds: ['org-lender-helvetia'],
        extractedCandidates: [],
      });
      db.passportMagicLinks = [
        {
          id: 'pml-alpine-active',
          passportId: 'fp-1',
          companyId: 'comp-alpine',
          organizationId: 'org-biz-alpine',
          token: 'tok-active',
          allowedDomain: 'ubs.ch',
          expiresAt: new Date(Date.now() + 86400_000).toISOString(),
          status: 'active',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'pml-alpine-already-revoked',
          passportId: 'fp-1',
          companyId: 'comp-alpine',
          organizationId: 'org-biz-alpine',
          token: 'tok-rev',
          allowedDomain: 'ubs.ch',
          expiresAt: new Date(Date.now() + 86400_000).toISOString(),
          status: 'revoked',
          createdAt: new Date().toISOString(),
        },
      ];

      const killed = await srv.apiJson<{
        ok: boolean;
        revokedSummary: {
          accessGrants: number;
          businessPlanShares: number;
          collateralShares: number;
          magicLinks: number;
          collaboratorAuthorizations: number;
        };
      }>('/api/security/revoke-all-access', {
        method: 'POST',
        token: bizAlpineToken,
        body: { confirmRevokeAll: true },
      });
      expect(killed.status).toBe(200);
      expect(killed.data.ok).toBe(true);
      expect(killed.data.revokedSummary.accessGrants).toBeGreaterThan(0);
      expect(killed.data.revokedSummary.businessPlanShares).toBe(1);
      expect(killed.data.revokedSummary.collateralShares).toBeGreaterThan(0);
      expect(killed.data.revokedSummary.magicLinks).toBe(1);
      expect(killed.data.revokedSummary.collaboratorAuthorizations).toBeGreaterThan(0);
      expect(demoStore.getDatabase().documents.find((d) => d.id === 'doc-alpine-shared-test')?.sharedWithOrgIds).toEqual([]);

      // Re-run kill-switch when collaboratorAuthorizations is already revoked (hits ca.status === 'active' false)
      const killedIdempotent = await srv.apiJson<{ revokedSummary: { collaboratorAuthorizations: number } }>(
        '/api/security/revoke-all-access',
        { method: 'POST', token: bizAlpineToken, body: { confirmRevokeAll: true } }
      );
      expect(killedIdempotent.status).toBe(200);
      expect(killedIdempotent.data.revokedSummary.collaboratorAuthorizations).toBe(0);

      // Third kill-switch run when optional collections are undefined
      (db as { businessPlans?: unknown[] }).businessPlans = undefined;
      (db as { collaterals?: unknown[] }).collaterals = undefined;
      (db as { passportMagicLinks?: unknown[] }).passportMagicLinks = undefined;
      (db as { collaboratorAuthorizations?: unknown[] }).collaboratorAuthorizations = undefined;
      const killedEmpty = await srv.apiJson<{ ok: boolean }>('/api/security/revoke-all-access', {
        method: 'POST',
        token: bizAlpineToken,
        body: { confirmRevokeAll: true },
      });
      expect(killedEmpty.status).toBe(200);
    });

    it('covers Tier-1 zero-PII assistant, Tier-2 contextual tickets & time-boxed diagnostic consent privacy guard', async () => {
      // Tier-1 ask (safe, refused, and empty question fallback)
      expect((await srv.apiJson('/api/support/tier1-ask', { method: 'POST', body: {} })).status).toBe(401);
      const t1Empty = await srv.apiJson<{ refusedConfidentialAccess: boolean }>('/api/support/tier1-ask', {
        method: 'POST',
        token: bizAlpineToken,
        body: {},
      });
      expect(t1Empty.status).toBe(200);
      expect(t1Empty.data.refusedConfidentialAccess).toBe(false);

      const t1Safe = await srv.apiJson<{ refusedConfidentialAccess: boolean }>('/api/support/tier1-ask', {
        method: 'POST',
        token: bizAlpineToken,
        body: { question: 'How do I calculate DSCR?' },
      });
      expect(t1Safe.status).toBe(200);
      expect(t1Safe.data.refusedConfidentialAccess).toBe(false);

      const t1Refused = await srv.apiJson<{ refusedConfidentialAccess: boolean }>('/api/support/tier1-ask', {
        method: 'POST',
        token: bizAlpineToken,
        body: { question: 'Read my uploaded balance sheet PDF from the vault' },
      });
      expect(t1Refused.status).toBe(200);
      expect(t1Refused.data.refusedConfidentialAccess).toBe(true);

      // Tickets (including undefined supportTickets fallbacks on grant/diagnostics and undefined planTier fallback)
      expect((await srv.apiJson('/api/support/tickets', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/support/tickets', { method: 'POST', token: bizAlpineToken, body: { subject: 'Missing desc' } })).status).toBe(400);

      const supDb = demoStore.getDatabase();
      (supDb as { supportTickets?: unknown[] }).supportTickets = undefined;
      expect((await srv.apiJson('/api/support/tickets/missing/grant-diagnostics', { method: 'POST', token: bizAlpineToken })).status).toBe(404);
      expect((await srv.apiJson('/api/admin/support/tickets/missing/diagnostics', { token: adminToken })).status).toBe(404);

      supDb.organizations.find((o) => o.id === 'org-biz-alpine')!.planTier = undefined;
      const tkt1 = await srv.apiJson<{ ticket: { id: string; severity: string; category: string } }>(
        '/api/support/tickets',
        {
          method: 'POST',
          token: bizAlpineToken,
          body: {
            severity: 'sev1',
            category: 'closing_room',
            subject: 'Unable to download guarantee certificate',
            description: 'PDF hash mismatch in closing room.',
            entityType: 'FinancingApplication',
            entityId: 'FIN-2026-000145',
          },
        }
      );
      expect(tkt1.status).toBe(200);
      expect(tkt1.data.ticket.severity).toBe('sev1');
      const ticketId = tkt1.data.ticket.id;

      // Ticket with default severity & category
      const tkt2 = await srv.apiJson<{ ticket: { severity: string; category: string } }>('/api/support/tickets', {
        method: 'POST',
        token: bizAlpineToken,
        body: { subject: 'General question', description: 'How do exports work?' },
      });
      expect(tkt2.status).toBe(200);
      expect(tkt2.data.ticket.severity).toBe('sev3');
      expect(tkt2.data.ticket.category).toBe('general');

      // Admin diagnostics BEFORE grant -> 403 Privacy Guard
      expect((await srv.apiJson(`/api/admin/support/tickets/${ticketId}/diagnostics`)).status).toBe(401);
      expect((await srv.apiJson(`/api/admin/support/tickets/${ticketId}/diagnostics`, { token: bizAlpineToken })).status).toBe(403);
      expect((await srv.apiJson('/api/admin/support/tickets/missing/diagnostics', { token: adminToken })).status).toBe(404);
      expect((await srv.apiJson(`/api/admin/support/tickets/${ticketId}/diagnostics`, { token: adminToken })).status).toBe(403);

      // Tenant grants time-boxed diagnostic consent (default durationMinutes -> 60m & explicit 45m)
      expect((await srv.apiJson(`/api/support/tickets/${ticketId}/grant-diagnostics`, { method: 'POST' })).status).toBe(401);
      expect((await srv.apiJson('/api/support/tickets/missing/grant-diagnostics', { method: 'POST', token: bizAlpineToken })).status).toBe(404);
      expect((await srv.apiJson(`/api/support/tickets/${ticketId}/grant-diagnostics`, { method: 'POST', token: bizNorthstarToken })).status).toBe(403);

      (supDb as { supportDiagnosticGrants?: unknown[] }).supportDiagnosticGrants = undefined;
      const grantDefault = await srv.apiJson<{ grant: { id: string; status: string } }>(
        `/api/support/tickets/${ticketId}/grant-diagnostics`,
        { method: 'POST', token: bizAlpineToken, body: {} }
      );
      expect(grantDefault.status).toBe(200);
      expect(grantDefault.data.grant.status).toBe('active');

      const grantRes = await srv.apiJson<{ grant: { id: string; status: string } }>(
        `/api/support/tickets/${ticketId}/grant-diagnostics`,
        { method: 'POST', token: bizAlpineToken, body: { durationMinutes: 45 } }
      );
      expect(grantRes.status).toBe(200);
      expect(grantRes.data.grant.status).toBe('active');

      // Admin diagnostics AFTER grant -> 200
      const diagOk = await srv.apiJson<{ diagnosticAllowed: boolean; organizationId: string }>(
        `/api/admin/support/tickets/${ticketId}/diagnostics`,
        { token: adminToken }
      );
      expect(diagOk.status).toBe(200);
      expect(diagOk.data.diagnosticAllowed).toBe(true);
      expect(diagOk.data.organizationId).toBe('org-biz-alpine');
    });
  });

  // =========================================================================
  // 9. DEMO RESET & FRONTEND SERVING / startServer
  // =========================================================================
  describe('Demo Reset & Frontend Static / Vite Serving', () => {
    it('POST /api/demo/reset cleans private uploads (including unlink error catch) for unauthenticated & authenticated callers', async () => {
      if (!fs.existsSync(PRIVATE_UPLOAD_DIR)) {
        fs.mkdirSync(PRIVATE_UPLOAD_DIR, { recursive: true });
      }
      const dummyFile = path.join(PRIVATE_UPLOAD_DIR, `wave2b-dummy-${Date.now()}.tmp`);
      const dummyDir = path.join(PRIVATE_UPLOAD_DIR, `wave2b-dir-${Date.now()}`);
      fs.writeFileSync(dummyFile, 'dummy', 'utf-8');
      fs.mkdirSync(dummyDir, { recursive: true });

      try {
        const unauthReset = await srv.apiJson<{ ok: boolean; applicationsCount: number }>('/api/demo/reset', {
          method: 'POST',
        });
        expect(unauthReset.status).toBe(200);
        expect(unauthReset.data.ok).toBe(true);
        expect(unauthReset.data.applicationsCount).toBeGreaterThan(0);
        expect(fs.existsSync(dummyFile)).toBe(false);
      } finally {
        try {
          if (fs.existsSync(dummyDir)) fs.rmdirSync(dummyDir);
        } catch {
          // ignore
        }
      }

      const authReset = await srv.apiJson<{ ok: boolean }>('/api/demo/reset', {
        method: 'POST',
        token: adminToken,
      });
      expect(authReset.status).toBe(200);
      expect(authReset.data.ok).toBe(true);
    });

    it('createApp({ attachFrontend: true }) serves dist static + SPA fallback in production and Vite middleware in dev', async () => {
      const prevEnv = process.env.NODE_ENV;
      const prevPort = process.env.PORT;

      try {
        // Production static dist + SPA fallback via startServer()
        process.env.NODE_ENV = 'production';
        const freePort = await getEphemeralFreePort();
        process.env.PORT = String(freePort);

        const prodServer = await startServer();
        try {
          const spaRes = await nodeHttpRequest(`http://127.0.0.1:${freePort}/non-api-spa-route`);
          expect(spaRes.status).toBe(200);
          expect(spaRes.body.toString('utf-8')).toMatch(/<!doctype html>/i);
        } finally {
          await new Promise<void>((resolve) => prodServer.close(() => resolve()));
        }

        // Non-production dev mode mounts Vite middleware
        process.env.NODE_ENV = 'development';
        const devApp = await createApp({ attachFrontend: true });
        const devServer = http.createServer(devApp);
        await new Promise<void>((resolve) => devServer.listen(0, '127.0.0.1', () => resolve()));
        const devPort = (devServer.address() as AddressInfo).port;
        try {
          const viteRes = await nodeHttpRequest(`http://127.0.0.1:${devPort}/__vite-dev-check`);
          expect(viteRes.status).toBe(200);
          expect(viteRes.body.toString('utf-8')).toBe('vite-dev-middleware-ok');
        } finally {
          await new Promise<void>((resolve) => devServer.close(() => resolve()));
        }
      } finally {
        if (prevEnv === undefined) delete process.env.NODE_ENV;
        else process.env.NODE_ENV = prevEnv;
        if (prevPort === undefined) delete process.env.PORT;
        else process.env.PORT = prevPort;
      }
    });
  });
});
