import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const geminiRejectState = {
  rejectWithNonError: false,
};

vi.mock('../../server/gemini.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../server/gemini.ts')>();
  return {
    ...actual,
    extractFinancialCandidatesWithGemini: vi.fn(async (params) => {
      if (geminiRejectState.rejectWithNonError) {
        throw 'raw-non-error-rejection';
      }
      return actual.extractFinancialCandidatesWithGemini(params);
    }),
  };
});

import {
  clearPrivateUploadDir,
  ensurePrivateUploadDir,
  handleCliStartupError,
  loadOrCreateSessionSecret,
  resolveServerPort,
  runCliEntrypoint,
  verifySessionToken,
} from '../../server.ts';
import { demoStore } from '../../server/store.ts';
import { startInProcessServer, type InProcessServer } from './helpers/inProcessServer.ts';

function sendRawHttp10(port: number, rawRequest: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host: '127.0.0.1', port }, () => {
      socket.write(rawRequest);
    });
    const chunks: Buffer[] = [];
    socket.on('data', (chunk) => chunks.push(chunk));
    socket.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    socket.on('error', reject);
  });
}

describe('Wave 5A Gap Closure — server.ts 100% Statements / Branches / Functions / Lines', () => {
  let srv: InProcessServer;
  const originalSessionSecret = process.env.SESSION_SECRET;
  const createdTempPaths: string[] = [];
  const createdUploadDocIds: string[] = [];

  async function issueTokens() {
    const [
      bizNorthstar,
      lenderAtlantic,
      lenderCommittee,
      lenderRiskOfficer,
      lenderHelvetia,
      investorHorizon,
      partnerAcc,
      admin,
    ] = await Promise.all([
      srv.issueDemoToken('usr-biz-1', 'org-biz-northstar', 'business_owner'),
      srv.issueDemoToken('usr-lender-1', 'org-lender-atlantic', 'credit_analyst'),
      srv.issueDemoToken('usr-lender-2', 'org-lender-atlantic', 'credit_committee'),
      srv.issueDemoToken('usr-lender-2', 'org-lender-atlantic', 'risk_officer'),
      srv.issueDemoToken('usr-lender-helvetia', 'org-lender-helvetia', 'credit_analyst'),
      srv.issueDemoToken('usr-inv-1', 'org-inv-horizon', 'investor_analyst'),
      srv.issueDemoToken('usr-partner-accountant', 'org-partner-accountant', 'accountant'),
      srv.issueDemoToken('usr-admin-1', 'org-platform-admin', 'operations_admin'),
    ]);
    return {
      bizNorthstar,
      lenderAtlantic,
      lenderCommittee,
      lenderRiskOfficer,
      lenderHelvetia,
      investorHorizon,
      partnerAcc,
      admin,
    };
  }

  beforeAll(async () => {
    srv = await startInProcessServer();
  });

  beforeEach(() => {
    geminiRejectState.rejectWithNonError = false;
    srv.resetDb();
  });

  afterEach(() => {
    if (originalSessionSecret === undefined) {
      delete process.env.SESSION_SECRET;
    } else {
      process.env.SESSION_SECRET = originalSessionSecret;
    }
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await srv?.close();
    demoStore.resetToSeed();

    for (const p of createdTempPaths) {
      try {
        fs.rmSync(p, { recursive: true, force: true });
      } catch {
        // ignore cleanup failure
      }
    }
    const uploadDir = path.resolve(process.cwd(), '.private-uploads');
    if (fs.existsSync(uploadDir) && createdUploadDocIds.length > 0) {
      for (const fname of fs.readdirSync(uploadDir)) {
        if (createdUploadDocIds.some((id) => fname.startsWith(`${id}_`))) {
          try {
            fs.unlinkSync(path.join(uploadDir, fname));
          } catch {
            // ignore cleanup failure
          }
        }
      }
    }
  });

  // =========================================================================
  // 1. Startup, Session Secret, Token Verification, Port & CLI Helpers
  // =========================================================================
  describe('Startup, Session Security, Upload Dir & CLI Entrypoint Helpers', () => {
    it('ensurePrivateUploadDir creates missing directories and is idempotent when present', () => {
      const tmpDir = path.join(os.tmpdir(), `gbfp-upload-dir-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
      createdTempPaths.push(tmpDir);
      expect(fs.existsSync(tmpDir)).toBe(false);
      ensurePrivateUploadDir(tmpDir);
      expect(fs.existsSync(tmpDir)).toBe(true);
      // Idempotent when already existing
      ensurePrivateUploadDir(tmpDir);
      expect(fs.existsSync(tmpDir)).toBe(true);
    });

    it('loadOrCreateSessionSecret handles env override, short env secret, file creation, regeneration, reuse, and fs error fallback', () => {
      const baseDir = path.join(os.tmpdir(), `gbfp-secret-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
      fs.mkdirSync(baseDir, { recursive: true });
      createdTempPaths.push(baseDir);

      // 1. Valid SESSION_SECRET env (>= 16 chars)
      process.env.SESSION_SECRET = 'valid-env-session-secret-123456';
      expect(loadOrCreateSessionSecret(path.join(baseDir, 'unused-secret'))).toBe('valid-env-session-secret-123456');

      // 2. Short SESSION_SECRET env (< 16 chars) -> falls through to file creation
      process.env.SESSION_SECRET = 'short';
      const newSecretPath = path.join(baseDir, '.session-secret-new');
      const created = loadOrCreateSessionSecret(newSecretPath);
      expect(created.length).toBe(64);
      expect(fs.readFileSync(newSecretPath, 'utf-8').trim()).toBe(created);

      // 3. Reuse valid existing secret (>= 32 chars)
      delete process.env.SESSION_SECRET;
      expect(loadOrCreateSessionSecret(newSecretPath)).toBe(created);

      // 4. Short existing secret file (< 32 chars) -> regenerates
      const shortSecretPath = path.join(baseDir, '.session-secret-short');
      fs.writeFileSync(shortSecretPath, 'too-short', 'utf-8');
      const regenerated = loadOrCreateSessionSecret(shortSecretPath);
      expect(regenerated.length).toBe(64);
      expect(regenerated).not.toBe('too-short');

      // 5. FS read/write error (passing a directory path as file path) -> catch fallback returns 64-char hex
      const fallback = loadOrCreateSessionSecret(baseDir);
      expect(fallback.length).toBe(64);
    });

    it('verifySessionToken returns null when HMAC-signed payload contains malformed JSON', () => {
      const secret = 'unit-test-hmac-secret-32-bytes-min!!';
      const encoded = Buffer.from('{not-valid-json', 'utf-8').toString('base64url');
      const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
      expect(verifySessionToken(`${encoded}.${sig}`, secret)).toBeNull();
    });

    it('clearPrivateUploadDir handles missing directories and existing files cleanly', () => {
      const missingDir = path.join(os.tmpdir(), `gbfp-missing-clear-${Date.now()}`);
      expect(() => clearPrivateUploadDir(missingDir)).not.toThrow();

      const tempDir = path.join(os.tmpdir(), `gbfp-clear-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
      fs.mkdirSync(path.join(tempDir, 'nested-subdir'), { recursive: true });
      fs.writeFileSync(path.join(tempDir, 'sample.txt'), 'demo', 'utf-8');
      createdTempPaths.push(tempDir);

      clearPrivateUploadDir(tempDir);
      expect(fs.existsSync(path.join(tempDir, 'sample.txt'))).toBe(false);
    });

    it('resolveServerPort, runCliEntrypoint, and handleCliStartupError cover default port and CLI failure paths', async () => {
      expect(resolveServerPort(undefined)).toBe(3000);
      expect(resolveServerPort('')).toBe(3000);
      expect(resolveServerPort('4123')).toBe(4123);

      const errSpy = vi.fn();
      runCliEntrypoint(false, () => Promise.resolve(), errSpy);
      expect(errSpy).not.toHaveBeenCalled();

      const boom = new Error('Simulated startup failure');
      runCliEntrypoint(true, () => Promise.reject(boom), errSpy);
      await new Promise((r) => setTimeout(r, 15));
      expect(errSpy).toHaveBeenCalledWith(boom);

      const consoleErrSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => undefined as never);
      handleCliStartupError(boom);
      expect(consoleErrSpy).toHaveBeenCalledWith('Failed to start server:', boom);
      expect(exitSpy).toHaveBeenCalledWith(1);
    });
  });

  // =========================================================================
  // 2. HTTP/1.0 Host Header Fallback & AccessGrant Limited / Expired Branches
  // =========================================================================
  describe('SEO Host Fallback & AccessGrant Expiration / Limited Branches', () => {
    it('falls back to localhost:3000 in /sitemap.xml and /robots.txt when Host header is absent (HTTP/1.0)', async () => {
      const { port } = srv.server.address() as AddressInfo;
      const sitemapRaw = await sendRawHttp10(port, 'GET /sitemap.xml HTTP/1.0\r\n\r\n');
      expect(sitemapRaw).toContain('200 OK');
      expect(sitemapRaw).toContain('http://localhost:3000');

      const robotsRaw = await sendRawHttp10(port, 'GET /robots.txt HTTP/1.0\r\n\r\n');
      expect(robotsRaw).toContain('200 OK');
      expect(robotsRaw).toContain('Sitemap: http://localhost:3000/sitemap.xml');
    });

    it('evaluates limited and expired AccessGrants in both workspace visibility and document downloads', async () => {
      const t = await issueTokens();
      const db = demoStore.getDatabase();
      const targetApp = db.applications.find((a) => a.organizationId === 'org-biz-northstar')!;
      const targetDoc = db.documents.find((d) => d.applicationId === targetApp.id)!;
      targetDoc.sharedWithOrgIds = [];

      // Remove existing grants for Helvetia on targetApp
      db.accessGrants = db.accessGrants.filter(
        (g) => !(g.applicationId === targetApp.id && g.granteeOrgId === 'org-lender-helvetia')
      );

      // 1. Add a 'limited' future grant
      const limitedGrant: (typeof db.accessGrants)[number] = {
        id: 'ag-gap-limited',
        applicationId: targetApp.id,
        granteeOrgId: 'org-lender-helvetia',
        granteeOrgName: 'Helvetia Bank',
        grantedByOrgId: 'org-biz-northstar',
        grantedCategories: ['Documents'],
        purpose: 'Limited review',
        consentTimestamp: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 86400_000).toISOString(),
        status: 'limited',
      };
      db.accessGrants.unshift(limitedGrant);

      const wsLimited = await srv.apiJson<{ applications: Array<{ id: string; accessGrantedForViewer?: boolean }> }>(
        '/api/workspace',
        { token: t.lenderHelvetia }
      );
      expect(wsLimited.status).toBe(200);
      expect(wsLimited.data.applications.find((a) => a.id === targetApp.id)?.accessGrantedForViewer).toBe(true);

      const dlLimited = await srv.requestRaw(`/api/documents/${targetDoc.id}/download`, {
        headers: { authorization: `Bearer ${t.lenderHelvetia}` },
      });
      expect(dlLimited.status).toBe(200);

      // 2. Expire the grant -> both hasActiveAccessToApplication and getActiveGrantForApplication return false/undefined
      limitedGrant.status = 'active';
      limitedGrant.expiresAt = '2020-01-01T00:00:00.000Z';

      const wsExpired = await srv.apiJson<{ applications: Array<{ id: string; accessGrantedForViewer?: boolean }> }>(
        '/api/workspace',
        { token: t.lenderHelvetia }
      );
      expect(wsExpired.status).toBe(200);
      const appInExpired = wsExpired.data.applications.find((a) => a.id === targetApp.id);
      expect(appInExpired?.accessGrantedForViewer ?? false).toBe(false);

      const dlExpired = await srv.requestRaw(`/api/documents/${targetDoc.id}/download`, {
        headers: { authorization: `Bearer ${t.lenderHelvetia}` },
      });
      expect(dlExpired.status).toBe(403);
    });
  });

  // =========================================================================
  // 3. /api/public/meta & /api/workspace Missing Optional Collections & Edges
  // =========================================================================
  describe('Public Meta & Workspace Defensive Fallbacks + Partner/Collateral Branches', () => {
    it('handles undefined optional collections cleanly across /api/public/meta and /api/workspace', async () => {
      const t = await issueTokens();
      const db = demoStore.getDatabase() as unknown as Record<string, unknown>;

      const optionalArrayKeys = [
        'products',
        'collaboratorAuthorizations',
        'financialYears',
        'strategicDiagnostics',
        'businessPlans',
        'applicationParticipations',
        'riskEvaluations',
        'creditBureauReports',
        'lenderInternalNotes',
        'offers',
        'classificationRules',
        'classificationHistory',
        'documentRequirementRules',
        'contactInquiries',
        'riskMethodologyProfiles',
        'investmentProjects',
        'expansionEnquiries',
        'expansionOverrides',
        'guaranteeApplications',
        'guaranteeApplicationDocuments',
        'guaranteeApplicationEvents',
        'bankGuaranteeReviews',
        'eligibilityAssessments',
        'advisoryCases',
      ];
      for (const k of optionalArrayKeys) {
        db[k] = undefined;
      }

      const metaRes = await srv.apiJson<{ products: unknown[] }>('/api/public/meta');
      expect(metaRes.status).toBe(200);
      expect(metaRes.data.products).toEqual([]);

      const wsAdmin = await srv.apiJson<Record<string, unknown>>('/api/workspace', { token: t.admin });
      expect(wsAdmin.status).toBe(200);
      expect(wsAdmin.data.contactInquiries).toEqual([]);
      expect(wsAdmin.data.offers).toEqual([]);

      const wsPartner = await srv.apiJson<Record<string, unknown>>('/api/workspace', { token: t.partnerAcc });
      expect(wsPartner.status).toBe(200);
      expect(wsPartner.data.collaboratorAuthorizations).toEqual([]);
    });

    it('handles guaranteeApplicationDocuments/Events with undefined guaranteeApplications, partner doc redaction, and sparse collaterals', async () => {
      const t = await issueTokens();
      const db = demoStore.getDatabase();

      // Guarantee docs/events non-empty while guaranteeApplications is undefined (hits L910 & L929)
      (db as unknown as Record<string, unknown>).guaranteeApplications = undefined;
      db.guaranteeApplicationDocuments = [
        {
          id: 'gdoc-orphan',
          guaranteeApplicationId: 'gapp-missing',
          programmeDocumentId: 'pdoc-1',
          documentName: 'Orphan.pdf',
          category: 'Legal',
          isMandatory: true,
          status: 'missing',
          updatedAt: new Date().toISOString(),
        },
      ];
      db.guaranteeApplicationEvents = [
        {
          id: 'gevt-orphan',
          guaranteeApplicationId: 'gapp-missing',
          eventType: 'created',
          summary: 'Orphan event',
          actorName: 'Admin',
          actorRole: 'operations_admin',
          createdAt: new Date().toISOString(),
        },
      ];

      // Partner collab with canAccessConfidentialDocs = false (hits L669)
      const northstarComp = db.companies.find((c) => c.organizationId === 'org-biz-northstar')!;
      db.collaboratorAuthorizations = [
        {
          id: 'collab-no-docs',
          companyId: northstarComp.id,
          partnerOrgId: 'org-partner-accountant',
          partnerOrgName: 'Accountant Partner',
          partnerType: 'chartered_accountant',
          canEditFinancials: true,
          canEditBusinessPlan: true,
          canAccessFinancingDecisions: false,
          canAccessConfidentialDocs: false,
          status: 'active',
          grantedAt: new Date().toISOString(),
        },
      ];

      // Sparse collateral with undefined companyId and bankAssessments (hits L739, L743, L754)
      db.collaterals.unshift({
        id: 'col-sparse-gap',
        applicationId: 'APP-NONEXISTENT',
        companyId: undefined,
        organizationId: 'org-other-biz',
        assetCategory: 'equipment',
        title: 'Sparse Asset',
        assetType: 'equipment',
        description: 'Sparse',
        estimatedValue: 50000,
        currency: 'CHF',
        valuationBasis: 'Declared estimate',
        lienPriority: 'First-ranking charge',
        sharedWithOrgIds: ['org-lender-atlantic'],
        bankAssessments: undefined,
      });

      const [wsBiz, wsPartner, wsLender] = await Promise.all([
        srv.apiJson<{ collaterals: unknown[] }>('/api/workspace', { token: t.bizNorthstar }),
        srv.apiJson<{ documents: unknown[]; guaranteeApplicationDocuments: unknown[]; guaranteeApplicationEvents: unknown[] }>(
          '/api/workspace',
          { token: t.partnerAcc }
        ),
        srv.apiJson<{ collaterals: Array<{ id: string; bankAssessments: unknown[] }> }>('/api/workspace', {
          token: t.lenderAtlantic,
        }),
      ]);

      expect(wsBiz.status).toBe(200);
      expect(wsPartner.status).toBe(200);
      expect(wsPartner.data.documents).toEqual([]);
      expect(wsPartner.data.guaranteeApplicationDocuments).toEqual([]);
      expect(wsPartner.data.guaranteeApplicationEvents).toEqual([]);

      expect(wsLender.status).toBe(200);
      const sparseInLender = wsLender.data.collaterals.find((c) => c.id === 'col-sparse-gap');
      expect(sparseInLender?.bankAssessments).toEqual([]);
    });
  });

  // =========================================================================
  // 4. Auth, Registration, Organization Profile & Company Endpoints
  // =========================================================================
  describe('Auth, Registration, Org Profile & Company Branch Coverage', () => {
    it('covers missing email on password-reset, login org[0] fallback, and register fallbacks', async () => {
      // L1081: password-reset/request with missing email
      const prEmpty = await srv.apiJson('/api/auth/password-reset/request', {
        method: 'POST',
        body: {},
      });
      expect(prEmpty.status).toBe(400);

      // L1144: login fallback to db.organizations[0] when user has no membership & unmatched accountType
      const db = demoStore.getDatabase();
      db.users.push({
        id: 'usr-orphan-fallback',
        email: 'orphan@example.com',
        fullName: 'Orphan User',
        accountType: 'unmatched_type' as never,
        preferredLocale: 'en-US',
        preferredTimeZone: 'UTC',
        preferredDateFormat: 'YYYY-MM-DD',
        preferredCurrencyDisplay: 'USD',
        emailVerified: true,
        legalAuthorityDeclared: true,
        status: 'active',
        demoPassword: 'password123',
        createdAt: new Date().toISOString(),
      });
      const loginRes = await srv.apiJson<{ organization: { id: string } }>('/api/auth/login', {
        method: 'POST',
        body: { email: 'orphan@example.com', password: 'password123' },
      });
      expect(loginRes.status).toBe(200);
      expect(loginRes.data.organization.id).toBe(db.organizations[0].id);

      // L1288, L1397, L1425: register business with empty fullName, '@example.com' email, invalid establishmentDate, undefined classificationHistory
      (db as unknown as Record<string, unknown>).classificationHistory = undefined;
      const regRes = await srv.apiJson<{ user: { fullName: string } }>('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: '',
          email: '@gap-fallback.test',
          password: 'password123',
          accountType: 'business',
          organizationName: 'Gap Fallback Co',
          country: 'Switzerland',
          jurisdictionCode: 'CH',
          primaryCurrency: 'CHF',
          establishmentDate: 'xxxx-01-01',
          emailVerified: true,
        },
      });
      expect(regRes.status).toBe(200);
      expect(regRes.data.user.fullName).toBe('Authorized Representative');
    });

    it('covers org profile without mandate, opportunity save with undefined savedOpportunityIds, company verify/update/override edges', async () => {
      const t = await issueTokens();
      const db = demoStore.getDatabase();

      // L1475: PUT /api/organizations/profile without mandate
      const profNoMandate = await srv.apiJson('/api/organizations/profile', {
        method: 'PUT',
        token: t.lenderAtlantic,
        body: { name: 'Atlantic Bank Renamed' },
      });
      expect(profNoMandate.status).toBe(200);

      // L1492: POST /api/opportunities/save when savedOpportunityIds is undefined
      const atlanticOrg = db.organizations.find((o) => o.id === 'org-lender-atlantic')!;
      atlanticOrg.savedOpportunityIds = undefined;
      const saveRes = await srv.apiJson<{ saved: boolean }>('/api/opportunities/save', {
        method: 'POST',
        token: t.lenderAtlantic,
        body: { itemId: 'inv-opp-1' },
      });
      expect(saveRes.status).toBe(200);
      expect(saveRes.data.saved).toBe(true);

      // L1520, L1522, L1528: POST /api/company/:id/verify
      const comp = db.companies.find((c) => c.organizationId === 'org-biz-northstar')!;
      const verifyEmailOnly = await srv.apiJson('/api/company/' + comp.id + '/verify', {
        method: 'POST',
        token: t.bizNorthstar,
        body: { emailVerified: true },
      });
      expect(verifyEmailOnly.status).toBe(200);

      comp.emailVerified = undefined;
      comp.verificationChecklist.push({
        id: 'vc-email-gap',
        label: 'Account email verified',
        completed: false,
        demoNote: 'Email verification check',
      });
      const verifyRegOnly = await srv.apiJson('/api/company/' + comp.id + '/verify', {
        method: 'POST',
        token: t.bizNorthstar,
        body: { registryVerified: true },
      });
      expect(verifyRegOnly.status).toBe(200);

      // L1587: PUT /api/company/:id triggering balanceSheetTotal and jurisdictionCode branches individually
      const putBs = await srv.apiJson(`/api/company/${comp.id}`, {
        method: 'PUT',
        token: t.bizNorthstar,
        body: { balanceSheetTotal: 3500000 },
      });
      expect(putBs.status).toBe(200);

      const putJur = await srv.apiJson(`/api/company/${comp.id}`, {
        method: 'PUT',
        token: t.bizNorthstar,
        body: { jurisdictionCode: 'FR' },
      });
      expect(putJur.status).toBe(200);

      // L1634: POST /api/company/:id/classify-override with undefined classificationHistory
      (db as unknown as Record<string, unknown>).classificationHistory = undefined;
      const overrideRes = await srv.apiJson(`/api/company/${comp.id}/classify-override`, {
        method: 'POST',
        token: t.admin,
        body: { newSize: 'medium', overrideReason: 'Verified statutory threshold' },
      });
      expect(overrideRes.status).toBe(200);
    });
  });

  // =========================================================================
  // 5. Applications, Guarantee Interest, Advisory Link, Participations & Notes
  // =========================================================================
  describe('Applications, Guarantee Interest, Advisory Link, Participations & Notes', () => {
    it('covers non-string currency, missing companySize/jurisdiction/contactPhone, draft updates, participations, guaranteeInterest & advisoryId edges', async () => {
      const t = await issueTokens();
      const db = demoStore.getDatabase();

      // L1677: non-string currency -> 400
      const badCurr = await srv.apiJson('/api/applications', {
        method: 'POST',
        token: t.bizNorthstar,
        body: { currency: 123, amount: 100000 },
      });
      expect(badCurr.status).toBe(400);

      // L1716, L1718, L1731, L1767: sparse company + unknown jurisdiction + undefined participations
      const comp = db.companies.find((c) => c.organizationId === 'org-biz-northstar')!;
      (comp as unknown as Record<string, unknown>).companySize = '';
      comp.contactPhone = '';
      (db as unknown as Record<string, unknown>).applicationParticipations = undefined;

      const draftCreate = await srv.apiJson<{ application: { id: string } }>('/api/applications', {
        method: 'POST',
        token: t.bizNorthstar,
        body: {
          currency: 'EUR',
          amount: 150000,
          jurisdictionCode: 'ZZ',
          status: 'draft',
          purpose: 'Working capital expansion',
        },
      });
      expect(draftCreate.status).toBe(200);
      const appId = draftCreate.data.application.id;

      // L1743: update existing draft -> draft AND existing draft -> new
      const draftUpdate = await srv.apiJson('/api/applications', {
        method: 'POST',
        token: t.bizNorthstar,
        body: {
          id: appId,
          currency: 'EUR',
          amount: 175000,
          status: 'draft',
        },
      });
      expect(draftUpdate.status).toBe(200);

      // L1798, L1821-1825, L1903, L1906: submit existing app with undefined lender institutionType, undefined guarantee tables, undefined advisoryCases
      const atlanticOrg = db.organizations.find((o) => o.id === 'org-lender-atlantic')!;
      atlanticOrg.institutionType = undefined;
      (db as unknown as Record<string, unknown>).guaranteeApplications = undefined;
      (db as unknown as Record<string, unknown>).guaranteeApplicationDocuments = undefined;
      (db as unknown as Record<string, unknown>).guaranteeApplicationEvents = undefined;
      (db as unknown as Record<string, unknown>).guaranteeProgrammes = undefined;
      (db as unknown as Record<string, unknown>).advisoryCases = undefined;

      const submitRes = await srv.apiJson('/api/applications', {
        method: 'POST',
        token: t.bizNorthstar,
        body: {
          id: appId,
          currency: 'EUR',
          amount: 200000,
          status: 'new',
          selectedTargetOrgIds: ['org-lender-atlantic'],
          guaranteeInterest: {
            enabled: true,
            candidateProgrammeIds: ['prog-missing'],
            consentSharedWithBanks: false,
          },
          advisoryId: 'adv-missing',
        },
      });
      expect(submitRes.status).toBe(200);

      // L1831, L1848 (calc.valid === false), L1859, L1877, L1911: valid guarantee programme with invalid coveragePctMax (150%) + undefined institutions/docs + valid advisory case with multiple steps
      db.guaranteeProgrammes = [
        {
          id: 'prog-invalid-calc',
          institutionId: 'inst-fallback-id',
          countryCode: 'FR',
          regionIds: [],
          name: 'Invalid Pct Test Programme',
          summary: 'Test programme with invalid coverage pct',
          instrumentType: 'loan_guarantee',
          status: 'active',
          coveragePctMin: 50,
          coveragePctMax: 150, // > 100 triggers calculateGuaranteeExposure valid=false
          coverageBasis: 'principal_based',
          capAmount: 500000,
          minLoanAmount: 10000,
          maxLoanAmount: 1000000,
          currency: 'EUR',
          feeDescription: null,
          feeRatePct: null,
          maxTermMonths: 60,
          deadlineDate: null,
          eligibleCompanySizes: ['small'],
          eligibleSectors: null,
          excludedSectors: [],
          officialSourceUrl: 'https://example.org/prog',
          lastVerifiedAt: new Date().toISOString(),
          verifiedBy: 'Curator',
          version: 1,
          isDemo: true,
        },
      ];
      (db as unknown as Record<string, unknown>).guaranteeInstitutions = undefined;
      (db as unknown as Record<string, unknown>).guaranteeProgrammeDocuments = undefined;
      db.advisoryCases = [
        {
          id: 'adv-gap-1',
          companyId: comp.id,
          organizationId: 'org-biz-northstar',
          status: 'in_preparation',
          advisorStatus: 'assigned',
          questionnaire: {} as never,
          assessment: {} as never,
          recommendations: [],
          documentRequests: [],
          communications: [],
          nextSteps: [
            { id: 'step-docs', label_en: 'Upload Docs', label_fr: 'Téléverser', completed: false, linkTo: '/docs' },
            { id: 'step-submit', label_en: 'Submit App', label_fr: 'Soumettre', completed: false, linkTo: '/submit' },
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ];

      const submitWithGuarAndAdv = await srv.apiJson('/api/applications', {
        method: 'POST',
        token: t.bizNorthstar,
        body: {
          currency: 'EUR',
          amount: 250000,
          status: 'new',
          guaranteeInterest: {
            enabled: true,
            candidateProgrammeIds: ['prog-invalid-calc'],
            consentSharedWithBanks: true,
          },
          advisoryId: 'adv-gap-1',
        },
      });
      expect(submitWithGuarAndAdv.status).toBe(200);
    });

    it('covers PATCH /api/applications/:id lender/business status edges and internal-notes fallbacks', async () => {
      const t = await issueTokens();
      const db = demoStore.getDatabase();
      const appRecord = db.applications.find((a) => a.organizationId === 'org-biz-northstar')!;

      // Ensure Atlantic has active access grant
      db.accessGrants.unshift({
        id: 'ag-gap-atlantic',
        applicationId: appRecord.id,
        granteeOrgId: 'org-lender-atlantic',
        granteeOrgName: 'Atlantic',
        grantedByOrgId: 'org-biz-northstar',
        grantedCategories: ['Company Profile', 'Documents'],
        purpose: 'Underwriting',
        consentTimestamp: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 86400_000).toISOString(),
        status: 'active',
      });

      // L1999, L2009, L2027 (awaiting_decision & else-if false), L2036 (no note)
      (db as unknown as Record<string, unknown>).applicationParticipations = undefined;
      const atlanticOrg = db.organizations.find((o) => o.id === 'org-lender-atlantic')!;
      atlanticOrg.name = '';

      const p1 = await srv.apiJson(`/api/applications/${appRecord.id}`, {
        method: 'PATCH',
        token: t.lenderAtlantic,
        body: { status: 'awaiting_decision' },
      });
      expect(p1.status).toBe(200);

      const p2 = await srv.apiJson(`/api/applications/${appRecord.id}`, {
        method: 'PATCH',
        token: t.lenderAtlantic,
        body: { status: 'withdrawn' },
      });
      expect(p2.status).toBe(200);

      // L2075: business owner status change without note
      appRecord.status = 'new';
      const p3 = await srv.apiJson(`/api/applications/${appRecord.id}`, {
        method: 'PATCH',
        token: t.bizNorthstar,
        body: { status: 'under_review' },
      });
      expect(p3.status).toBe(200);

      // L2117, L2126: internal-notes with undefined array and no strengths
      (db as unknown as Record<string, unknown>).lenderInternalNotes = undefined;
      const noteRes = await srv.apiJson(`/api/applications/${appRecord.id}/internal-notes`, {
        method: 'POST',
        token: t.lenderAtlantic,
        body: { note: 'Confidential analyst observation' },
      });
      expect(noteRes.status).toBe(200);
    });
  });

  // =========================================================================
  // 6. Access Respond, Documents, Extraction, Candidate Review & Request Docs
  // =========================================================================
  describe('Documents, Access Respond, AI Extraction Fallback & Candidate Review Gaps', () => {
    it('covers access-request respond null grant, document upload/sharing/status/preview/download/extract/review & request-documents edges', async () => {
      const t = await issueTokens();
      const db = demoStore.getDatabase();
      const appRecord = db.applications.find((a) => a.organizationId === 'org-biz-northstar')!;

      // L2246: respond with non-approved/limited/rejected decision so grant is null
      const ar = db.accessRequests.find((r) => r.applicationId === appRecord.id) ?? db.accessRequests[0];
      const arApp = db.applications.find((a) => a.id === ar.applicationId)!;
      const respondToken = arApp.organizationId === 'org-biz-northstar' ? t.bizNorthstar : t.admin;
      const respOther = await srv.apiJson(`/api/access-requests/${ar.id}/respond`, {
        method: 'POST',
        token: respondToken,
        body: { decision: 'deferred' },
      });
      expect(respOther.status).toBe(200);

      // L2347, L2511, L2536, L2589, L2653: partner with undefined collaboratorAuthorizations -> 403 across document endpoints
      (db as unknown as Record<string, unknown>).collaboratorAuthorizations = undefined;
      const sampleDoc = db.documents[0];

      const pUp = await srv.apiMultipart(
        '/api/documents/upload',
        { applicationId: 'GENERAL-VAULT' },
        { fieldName: 'file', filename: 'p.csv', contentType: 'text/csv', content: 'a,b\n1,2' },
        { token: t.partnerAcc }
      );
      expect(pUp.status).toBe(403);

      expect(
        (await srv.apiJson(`/api/documents/${sampleDoc.id}/status`, { method: 'PATCH', token: t.partnerAcc, body: { status: 'validated' } })).status
      ).toBe(403);
      expect((await srv.apiJson(`/api/documents/${sampleDoc.id}/preview`, { token: t.partnerAcc })).status).toBe(403);
      expect(
        (await srv.requestRaw(`/api/documents/${sampleDoc.id}/download`, { headers: { authorization: `Bearer ${t.partnerAcc}` } })).status
      ).toBe(403);
      expect(
        (await srv.apiJson(`/api/documents/${sampleDoc.id}/extract`, { method: 'POST', token: t.partnerAcc, body: { consentConfirmed: true } })).status
      ).toBe(403);

      // L2366: admin uploading to GENERAL-VAULT hits 'comp-general'
      const adminUp = await srv.apiMultipart<{ document: { id: string; companyId: string } }>(
        '/api/documents/upload',
        { applicationId: 'GENERAL-VAULT', fulfillsDocId: 'missing-req-slot', linkedCollateralId: 'missing-col-id' },
        { fieldName: 'file', filename: 'admin-vault.csv', contentType: 'text/csv', content: 'Revenue,1000' },
        { token: t.admin }
      );
      expect(adminUp.status).toBe(200);
      expect(adminUp.data.document.companyId).toBe('comp-general');
      createdUploadDocIds.push(adminUp.data.document.id);

      // L2378, L2443: upload replacing a doc with undefined version AND linking to collateral with undefined documentIds
      const prevDoc = db.documents.find((d) => d.organizationId === 'org-biz-northstar')!;
      prevDoc.version = undefined;
      const col = db.collaterals.find((c) => c.organizationId === 'org-biz-northstar') ?? db.collaterals[0];
      col.documentIds = undefined;

      const verUp = await srv.apiMultipart<{ document: { id: string; version: number } }>(
        '/api/documents/upload',
        {
          applicationId: 'GENERAL-VAULT',
          replacesDocId: prevDoc.id,
          linkedCollateralId: col.id,
        },
        { fieldName: 'file', filename: 'v2-doc.csv', contentType: 'text/csv', content: 'Revenue,2000' },
        { token: t.bizNorthstar }
      );
      expect(verUp.status).toBe(200);
      expect(verUp.data.document.version).toBe(2);
      createdUploadDocIds.push(verUp.data.document.id);

      // L2496: PATCH /api/documents/:id/sharing when doc.sharedWithOrgIds is undefined
      const uploadedRec = db.documents.find((d) => d.id === verUp.data.document.id)!;
      uploadedRec.sharedWithOrgIds = undefined;
      const shareRes = await srv.apiJson(`/api/documents/${uploadedRec.id}/sharing`, {
        method: 'PATCH',
        token: t.bizNorthstar,
        body: { category: 'Tax' },
      });
      expect(shareRes.status).toBe(200);

      // L2629: GET /api/documents/:id/download with empty mimeType -> application/octet-stream
      uploadedRec.mimeType = '';
      const dlRes = await srv.requestRaw(`/api/documents/${uploadedRec.id}/download`, {
        headers: { authorization: `Bearer ${t.bizNorthstar}` },
      });
      expect(dlRes.status).toBe(200);
      expect(dlRes.headers['content-type']).toContain('application/octet-stream');

      // L2671, L2679, L2734: extract on doc without buffer/file, no financialStatements, empty filename, non-Error rejection
      const synthDocId = 'doc-gap-extract-empty';
      db.documents.unshift({
        id: synthDocId,
        applicationId: 'APP-NO-STMTS',
        companyId: appRecord.companyId,
        organizationId: 'org-biz-northstar',
        filename: '',
        mimeType: 'text/csv',
        sizeBytes: 10,
        category: 'Financial',
        reportingPeriod: 'FY 2025',
        currency: 'CHF',
        status: 'uploaded',
        checksum: 'sha256-empty',
        isDuplicate: false,
        uploadedAt: new Date().toISOString(),
        uploadedBy: 'Owner',
        extractedCandidates: [
          {
            id: 'cand-gap-1',
            fieldKey: 'revenue',
            label: 'Revenue',
            value: 500000,
            currency: 'CHF',
            reportingPeriod: 'FY 2025',
            sourceFilename: 'statement.csv',
            sourceLocation: 'A1',
            confidence: 0.9,
            reviewStatus: 'pending_review',
          },
        ],
      });
      geminiRejectState.rejectWithNonError = true;
      const extRes = await srv.apiJson<{ usedFallback: boolean; modelUsed: string }>(`/api/documents/${synthDocId}/extract`, {
        method: 'POST',
        token: t.bizNorthstar,
        body: { consentConfirmed: true },
      });
      expect(extRes.status).toBe(200);
      expect(extRes.data.usedFallback).toBe(true);
      expect(extRes.data.modelUsed).toContain('Structured fallback applied');

      // Re-attach candidate for review test
      const synthDoc = db.documents.find((d) => d.id === synthDocId)!;
      synthDoc.extractedCandidates = [
        {
          id: 'cand-gap-review',
          fieldKey: 'revenue',
          label: 'Revenue',
          value: 500000,
          currency: 'CHF',
          reportingPeriod: 'FY 2025',
          sourceFilename: 'statement.csv',
          sourceLocation: 'A1',
          confidence: 0.9,
          reviewStatus: 'pending_review',
        },
      ];

      // L2757: risk_officer uncalibrated -> 428; calibrated + edited without optional fields -> hits L2789-2791
      const riskUser = db.users.find((u) => u.id === 'usr-lender-2')!;
      riskUser.aiCalibrationCompletedAt = null;
      const uncalRes = await srv.apiJson(`/api/documents/${synthDocId}/candidates/cand-gap-review/review`, {
        method: 'POST',
        token: t.lenderRiskOfficer,
        body: { action: 'validated' },
      });
      expect(uncalRes.status).toBe(428);

      riskUser.aiCalibrationCompletedAt = new Date().toISOString();
      const editRes = await srv.apiJson(`/api/documents/${synthDocId}/candidates/cand-gap-review/review`, {
        method: 'POST',
        token: t.lenderRiskOfficer,
        body: { action: 'edited', overrideReason: 'Confirmed unchanged values' },
      });
      expect(editRes.status).toBe(200);

      // L2875, L2885, L2886, L2899, L2901: request-documents
      db.accessGrants.unshift({
        id: 'ag-gap-reqdoc',
        applicationId: appRecord.id,
        granteeOrgId: 'org-lender-atlantic',
        granteeOrgName: 'Atlantic',
        grantedByOrgId: 'org-biz-northstar',
        grantedCategories: ['Documents'],
        purpose: 'Review',
        consentTimestamp: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 86400_000).toISOString(),
        status: 'active',
      });
      (db as unknown as Record<string, unknown>).applicationParticipations = undefined;
      const atlanticOrg = db.organizations.find((o) => o.id === 'org-lender-atlantic')!;
      atlanticOrg.name = '';
      atlanticOrg.institutionType = undefined;

      const reqDoc1 = await srv.apiJson(`/api/applications/${appRecord.id}/request-documents`, {
        method: 'POST',
        token: t.lenderAtlantic,
        body: { documentName: 'Tax.pdf', category: 'Tax', note: 'Needed' },
      });
      expect(reqDoc1.status).toBe(200);

      // Second request when existing participation has undefined requestedDocumentIds (L2899)
      const part = db.applicationParticipations!.find(
        (p) => p.applicationId === appRecord.id && p.bankOrgId === 'org-lender-atlantic'
      )!;
      (part as unknown as Record<string, unknown>).requestedDocumentIds = undefined;
      const reqDoc2 = await srv.apiJson(`/api/applications/${appRecord.id}/request-documents`, {
        method: 'POST',
        token: t.lenderAtlantic,
        body: { documentName: 'Audit.pdf', category: 'Audit', note: 'Needed' },
      });
      expect(reqDoc2.status).toBe(200);

      // Admin request (non-lender org) when status is already 'documents_requested' (L2899 false branch)
      const adminOrg = db.organizations.find((o) => o.id === 'org-platform-admin')!;
      adminOrg.accountType = 'investor';
      appRecord.status = 'documents_requested';
      const reqDocAdmin = await srv.apiJson(`/api/applications/${appRecord.id}/request-documents`, {
        method: 'POST',
        token: t.admin,
        body: { documentName: 'Extra.pdf', category: 'Other', note: 'Admin check' },
      });
      expect(reqDocAdmin.status).toBe(200);
    });
  });

  // =========================================================================
  // 7. Decisions, Offers, Investor Interest & Portfolio Alerts
  // =========================================================================
  describe('Decisions, Offers, Investor Interest & Portfolio Alerts Gaps', () => {
    it('covers decision fallbacks, offer fallbacks, investor interest partial update, and alert empty PATCH', async () => {
      const t = await issueTokens();
      const db = demoStore.getDatabase();
      const appRecord = db.applications.find((a) => a.organizationId === 'org-biz-northstar')!;

      // L3084, L3094, L3148: lender decision with undefined participations, empty bank name, missing company
      (db as unknown as Record<string, unknown>).applicationParticipations = undefined;
      const atlanticOrg = db.organizations.find((o) => o.id === 'org-lender-atlantic')!;
      atlanticOrg.name = '';
      appRecord.companyId = 'comp-missing-borrower';

      const decRes = await srv.apiJson<{ loan: { borrowerName: string } }>(`/api/applications/${appRecord.id}/decision`, {
        method: 'POST',
        token: t.lenderCommittee,
        body: {
          recommendation: 'recommend_approve',
          decisionStatus: 'approved',
          conditions: [],
          rationale: 'Approved for loan booking',
          createLoanIfApproved: true,
        },
      });
      expect(decRes.status).toBe(200);
      expect(decRes.data.loan.borrowerName).toBe('Borrower (Demo)');

      // L3128: admin decision with non-standard status hits else-if false branch
      const decAdmin = await srv.apiJson(`/api/applications/${appRecord.id}/decision`, {
        method: 'POST',
        token: t.admin,
        body: {
          recommendation: 'recommend_conditional',
          decisionStatus: 'draft',
          conditions: [],
          rationale: 'Draft admin record',
        },
      });
      expect(decAdmin.status).toBe(200);

      // L3196, L3199, L3204, L3216, L3226, L3227: offers with desiredTermMonths=0, undefined offers/participations, empty lender name/type
      appRecord.desiredTermMonths = 0;
      (db as unknown as Record<string, unknown>).offers = undefined;
      (db as unknown as Record<string, unknown>).applicationParticipations = undefined;
      atlanticOrg.name = '';
      atlanticOrg.institutionType = undefined;

      const offerRes = await srv.apiJson<{ offer: { durationMonths: number; lenderName: string } }>('/api/offers', {
        method: 'POST',
        token: t.lenderAtlantic,
        body: { applicationId: appRecord.id, interestRatePct: 5.5 },
      });
      expect(offerRes.status).toBe(200);
      expect(offerRes.data.offer.durationMonths).toBe(36);
      expect(offerRes.data.offer.lenderName).toBe('Commercial Lender (Demo)');

      // L3249: select offer when db.offers is undefined -> 404
      (db as unknown as Record<string, unknown>).offers = undefined;
      const selMissing = await srv.apiJson('/api/offers/off-missing/select', {
        method: 'POST',
        token: t.bizNorthstar,
      });
      expect(selMissing.status).toBe(404);

      // L3291-3294, L3305: investor interest create with undefined org name, then update omitting optional fields
      const invOrg = db.organizations.find((o) => o.id === 'org-inv-horizon')!;
      (invOrg as unknown as Record<string, unknown>).name = undefined;
      const oppId = 'opp-gap-interest';
      const intCreate = await srv.apiJson<{ interest: { investorOrgName: string } }>('/api/investor/interest', {
        method: 'POST',
        token: t.investorHorizon,
        body: { opportunityId: oppId, indicativeTicket: 250000, currency: 'EUR', pipelineStage: 'shortlisted', notes: 'Initial' },
      });
      expect(intCreate.status).toBe(200);
      expect(intCreate.data.interest.investorOrgName).toBe('Investor (Demo)');

      const intPatch = await srv.apiJson<{ interest: { indicativeTicket: number } }>('/api/investor/interest', {
        method: 'POST',
        token: t.investorHorizon,
        body: { opportunityId: oppId },
      });
      expect(intPatch.status).toBe(200);
      expect(intPatch.data.interest.indicativeTicket).toBe(250000);

      // L3369-3375: PATCH /api/portfolio/alerts/:id with empty body hits all 7 false branches
      const alert = db.portfolioAlerts[0];
      const alertPatch = await srv.apiJson(`/api/portfolio/alerts/${alert.id}`, {
        method: 'PATCH',
        token: t.admin,
        body: {},
      });
      expect(alertPatch.status).toBe(200);
    });
  });

  // =========================================================================
  // 8. Diagnostics, Business Plans, Collaborators & Multi-Institution Risk
  // =========================================================================
  describe('Diagnostics, Business Plans, Collaborators & Risk Engine Gaps', () => {
    it('covers financial-years, strategic diagnostics, business-plans, collaborators & risk multi-evaluate fallbacks', async () => {
      const t = await issueTokens();
      const db = demoStore.getDatabase();
      const comp = db.companies.find((c) => c.organizationId === 'org-biz-northstar')!;

      // L3396, L3464, L3499: partner with undefined collaboratorAuthorizations -> 403
      (db as unknown as Record<string, unknown>).collaboratorAuthorizations = undefined;
      expect(
        (
          await srv.apiJson('/api/diagnostics/financial-years', {
            method: 'PUT',
            token: t.partnerAcc,
            body: { companyId: comp.id, fiscalYear: 2025, currency: 'CHF' },
          })
        ).status
      ).toBe(403);
      expect(
        (
          await srv.apiJson(`/api/diagnostics/strategic/${comp.id}`, {
            method: 'PUT',
            token: t.partnerAcc,
            body: { notes: 'x' },
          })
        ).status
      ).toBe(403);
      expect(
        (
          await srv.apiJson('/api/business-plans', {
            method: 'PUT',
            token: t.partnerAcc,
            body: { companyId: comp.id, title: 'Plan' },
          })
        ).status
      ).toBe(403);

      // L3404: financial-years non-string currency -> 400
      expect(
        (
          await srv.apiJson('/api/diagnostics/financial-years', {
            method: 'PUT',
            token: t.bizNorthstar,
            body: { companyId: comp.id, fiscalYear: 2025, currency: 999 },
          })
        ).status
      ).toBe(400);

      // L3409, L3426-3428, L3435, L3436, L3441: financial-years with undefined array & all-null financials
      (db as unknown as Record<string, unknown>).financialYears = undefined;
      const fySave = await srv.apiJson('/api/diagnostics/financial-years', {
        method: 'PUT',
        token: t.bizNorthstar,
        body: {
          companyId: comp.id,
          fiscalYear: 2025,
          currency: 'CHF',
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
          incomeTax: null,
          operatingCashFlow: null,
          investingCashFlow: null,
          financingCashFlow: null,
          cfads: null,
          annualDebtService: null,
        },
      });
      expect(fySave.status).toBe(200);

      // L3472: strategic diagnostic when db.strategicDiagnostics is undefined
      (db as unknown as Record<string, unknown>).strategicDiagnostics = undefined;
      expect(
        (
          await srv.apiJson(`/api/diagnostics/strategic/${comp.id}`, {
            method: 'PUT',
            token: t.bizNorthstar,
            body: { swot: { strengths: [], weaknesses: [], opportunities: [], threats: [] } },
          })
        ).status
      ).toBe(200);

      // L3506, L3509-3513, L3519, L3523: business-plans projectionInputs subfield checks & undefined arrays
      expect(
        (
          await srv.apiJson('/api/business-plans', {
            method: 'PUT',
            token: t.bizNorthstar,
            body: {
              companyId: comp.id,
              title: 'Invalid Currency Plan',
              currency: 42,
              projectionInputs: {
                baseRevenue: 0,
                plannedCapexTotal: 50000,
                requestedFinancingAmount: 0,
                ownContributionAmount: 0,
              },
            },
          })
        ).status
      ).toBe(400);

      expect(
        (
          await srv.apiJson('/api/business-plans', {
            method: 'PUT',
            token: t.bizNorthstar,
            body: {
              companyId: comp.id,
              title: 'Requested Financing Plan',
              currency: 'CHF',
              projectionInputs: {
                baseRevenue: 0,
                plannedCapexTotal: 0,
                requestedFinancingAmount: 80000,
                ownContributionAmount: 0,
              },
            },
          })
        ).status
      ).toBe(200);

      expect(
        (
          await srv.apiJson('/api/business-plans', {
            method: 'PUT',
            token: t.bizNorthstar,
            body: {
              companyId: comp.id,
              title: 'Own Contribution Plan',
              currency: 'CHF',
              projectionInputs: {
                baseRevenue: 0,
                plannedCapexTotal: 0,
                requestedFinancingAmount: 0,
                ownContributionAmount: 30000,
              },
            },
          })
        ).status
      ).toBe(200);

      (db as unknown as Record<string, unknown>).businessPlans = undefined;
      const bpZeroRes = await srv.apiJson<{ businessPlan: { id: string } }>('/api/business-plans', {
        method: 'PUT',
        token: t.bizNorthstar,
        body: {
          companyId: comp.id,
          title: 'Zero Projections Plan',
          currency: '',
          projectionInputs: {
            baseRevenue: 0,
            plannedCapexTotal: 0,
            requestedFinancingAmount: 0,
            ownContributionAmount: 0,
          },
        },
      });
      expect(bpZeroRes.status).toBe(200);
      const bpId = bpZeroRes.data.businessPlan.id;

      // L3557, L3577: share bp without targetOrgIds
      expect(
        (await srv.apiJson(`/api/business-plans/${bpId}/share`, { method: 'POST', token: t.bizNorthstar, body: {} })).status
      ).toBe(200);
      // L3592: revoke org not in sharedWith
      expect(
        (
          await srv.apiJson(`/api/business-plans/${bpId}/revoke`, {
            method: 'POST',
            token: t.bizNorthstar,
            body: { orgId: 'org-never-shared' },
          })
        ).status
      ).toBe(200);

      // L3550, L3586: share & revoke when db.businessPlans is undefined -> 404
      (db as unknown as Record<string, unknown>).businessPlans = undefined;
      expect(
        (await srv.apiJson('/api/business-plans/bp-missing/share', { method: 'POST', token: t.bizNorthstar, body: {} })).status
      ).toBe(404);
      expect(
        (await srv.apiJson('/api/business-plans/bp-missing/revoke', { method: 'POST', token: t.bizNorthstar, body: { orgId: 'x' } })).status
      ).toBe(404);

      // L3617, L3623, L3641: collaborators with undefined array and undefined partnerSubcategory
      (db as unknown as Record<string, unknown>).collaboratorAuthorizations = undefined;
      const partnerOrg = db.organizations.find((o) => o.id === 'org-partner-accountant')!;
      partnerOrg.partnerSubcategory = undefined;
      const collabCreate = await srv.apiJson<{ collaborator: { partnerType: string } }>('/api/collaborators', {
        method: 'POST',
        token: t.bizNorthstar,
        body: { partnerOrgId: 'org-partner-accountant' },
      });
      expect(collabCreate.status).toBe(200);
      expect(collabCreate.data.collaborator.partnerType).toBe('chartered_accountant');

      (db as unknown as Record<string, unknown>).collaboratorAuthorizations = undefined;
      expect(
        (await srv.apiJson('/api/collaborators/collab-missing/revoke', { method: 'POST', token: t.bizNorthstar })).status
      ).toBe(404);

      // L3687-3690: risk/multi-evaluate when riskMethodologyProfiles is undefined -> 400
      const appRecord = db.applications.find((a) => a.organizationId === 'org-biz-northstar')!;
      const savedProfiles = db.riskMethodologyProfiles;
      (db as unknown as Record<string, unknown>).riskMethodologyProfiles = undefined;
      expect(
        (
          await srv.apiJson('/api/risk/multi-evaluate', {
            method: 'POST',
            token: t.lenderAtlantic,
            body: { applicationId: appRecord.id },
          })
        ).status
      ).toBe(400);

      // L3694, L3697, L3698, L3704, L3717, L3726: risk/multi-evaluate with credit_bureau (overallScore=null), null summary, empty org name, undefined arrays
      db.riskMethodologyProfiles = savedProfiles;
      (db as unknown as Record<string, unknown>).financialYears = undefined;
      (db as unknown as Record<string, unknown>).creditBureauReports = undefined;
      (db as unknown as Record<string, unknown>).riskEvaluations = undefined;
      const atlanticOrg = db.organizations.find((o) => o.id === 'org-lender-atlantic')!;
      atlanticOrg.name = '';

      const riskRes = await srv.apiJson<{ evaluation: { overallScore: number | null; riskClass: string } }>(
        '/api/risk/multi-evaluate',
        {
          method: 'POST',
          token: t.lenderAtlantic,
          body: { applicationId: appRecord.id, institutionTypeOverride: 'credit_bureau' },
        }
      );
      expect(riskRes.status).toBe(200);
      expect(riskRes.data.evaluation.overallScore).toBeNull();
      expect(riskRes.data.evaluation.riskClass).toBe('Informational Only');

      // L3747: override when db.riskEvaluations is undefined -> 404
      (db as unknown as Record<string, unknown>).riskEvaluations = undefined;
      expect(
        (
          await srv.apiJson('/api/risk/evaluations/reval-missing/override', {
            method: 'POST',
            token: t.admin,
            body: { newClass: 'Low', justification: 'Audit check' },
          })
        ).status
      ).toBe(404);
    });
  });
});
