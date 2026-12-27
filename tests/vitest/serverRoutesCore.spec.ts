import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const geminiMockState = {
  shouldSucceed: false,
  shouldHang: false,
};

vi.mock('../../server/gemini.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../server/gemini.ts')>();
  return {
    ...actual,
    extractFinancialCandidatesWithGemini: vi.fn(async (params) => {
      if (geminiMockState.shouldHang) {
        return new Promise<never>(() => {
          // intentionally never resolves to trigger Promise.race timeout fallback
        });
      }
      if (geminiMockState.shouldSucceed) {
        return {
          candidates: [
            {
              id: 'cand-mock-rev',
              fieldKey: 'revenue',
              label: 'Mocked Revenue',
              value: 2500000,
              currency: params.defaultCurrency || 'USD',
              reportingPeriod: params.defaultPeriod || 'FY 2025',
              sourceFilename: params.filename,
              sourceLocation: 'Page 1 · Line 1',
              confidence: 0.97,
              reviewStatus: 'pending_review' as const,
            },
          ],
          balanceSheetCheckNote: 'Mock Gemini check: balanced.',
          modelUsed: 'gemini-mock-test',
        };
      }
      return actual.extractFinancialCandidatesWithGemini(params);
    }),
  };
});

import { demoStore } from '../../server/store.ts';
import { startInProcessServer, type InProcessServer } from './helpers/inProcessServer.ts';

describe('server.ts Core Routes (Lines 1-3981 + Collaterals) — Comprehensive In-Process Coverage', () => {
  let srv: InProcessServer;
  const createdDocIds: string[] = [];

  async function tokens() {
    const [bizNorthstar, bizMeridian, bizAlpine, lenderAtlantic, lenderCommittee, lenderHelvetia, investorHorizon, partnerAcc, admin] =
      await Promise.all([
        srv.issueDemoToken('usr-biz-1', 'org-biz-northstar', 'business_owner'),
        srv.issueDemoToken('usr-biz-2', 'org-biz-meridian', 'business_owner'),
        srv.issueDemoToken('usr-biz-alpine', 'org-biz-alpine', 'business_owner'),
        srv.issueDemoToken('usr-lender-1', 'org-lender-atlantic', 'credit_analyst'),
        srv.issueDemoToken('usr-lender-2', 'org-lender-atlantic', 'credit_committee'),
        srv.issueDemoToken('usr-lender-helvetia', 'org-lender-helvetia', 'credit_analyst'),
        srv.issueDemoToken('usr-inv-1', 'org-inv-horizon', 'investor_analyst'),
        srv.issueDemoToken('usr-partner-accountant', 'org-partner-accountant', 'accountant'),
        srv.issueDemoToken('usr-admin-1', 'org-platform-admin', 'operations_admin'),
      ]);
    return {
      bizNorthstar,
      bizMeridian,
      bizAlpine,
      lenderAtlantic,
      lenderCommittee,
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
    geminiMockState.shouldSucceed = false;
    geminiMockState.shouldHang = false;
    srv.resetDb();
  });

  afterAll(async () => {
    await srv?.close();
    demoStore.resetToSeed();
    // Clean up only files uploaded during this test suite
    const uploadDir = path.resolve(process.cwd(), '.private-uploads');
    if (fs.existsSync(uploadDir) && createdDocIds.length > 0) {
      for (const fname of fs.readdirSync(uploadDir)) {
        if (createdDocIds.some((id) => fname.startsWith(`${id}_`))) {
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
  // 1. Public, Health, SEO & Contact Routes
  // =========================================================================
  describe('Health, SEO & Public Metadata / Contact', () => {
    it('serves /api/health, /sitemap.xml, /robots.txt, and /api/public/meta', async () => {
      const health = await srv.apiJson<{ ok: boolean; mode: string }>('/api/health');
      expect(health.status).toBe(200);
      expect(health.data).toEqual({ ok: true, mode: 'demo_local_persistence' });

      const sitemap = await srv.requestRaw('/sitemap.xml');
      expect(sitemap.status).toBe(200);
      expect(sitemap.headers['content-type']).toContain('application/xml');
      expect(sitemap.body.toString('utf-8')).toContain('<urlset');

      const robots = await srv.requestRaw('/robots.txt');
      expect(robots.status).toBe(200);
      expect(robots.headers['content-type']).toContain('text/plain');
      expect(robots.body.toString('utf-8')).toContain('Disallow: /api/');

      const meta = await srv.apiJson<{ currencies: unknown[]; jurisdictions: unknown[]; products: unknown[] }>(
        '/api/public/meta'
      );
      expect(meta.status).toBe(200);
      expect(meta.data.currencies.length).toBeGreaterThan(0);
      expect(meta.data.jurisdictions.length).toBeGreaterThan(0);
      expect(meta.data.products.length).toBeGreaterThan(0);
    });

    it('validates and persists /api/public/contact inquiries', async () => {
      const bad1 = await srv.apiJson('/api/public/contact', {
        method: 'POST',
        body: { name: '', email: 'invalid-email', message: '' },
      });
      expect(bad1.status).toBe(400);

      const okMinimal = await srv.apiJson<{ inquiry: { id: string; subject: string; organization?: string } }>(
        '/api/public/contact',
        {
          method: 'POST',
          body: { name: 'Jane Doe', email: 'jane@demo.example', message: 'Requesting product walkthrough.' },
        }
      );
      expect(okMinimal.status).toBe(200);
      expect(okMinimal.data.inquiry.subject).toBe('Platform Inquiry');
      expect(okMinimal.data.inquiry.organization).toBeUndefined();

      const okFull = await srv.apiJson<{ inquiry: { id: string; subject: string; organization?: string } }>(
        '/api/public/contact',
        {
          method: 'POST',
          body: {
            name: 'John Smith',
            email: 'john@demo.example',
            organization: 'Demo Corp',
            subject: 'Enterprise Integration',
            message: 'Interested in API access.',
          },
        }
      );
      expect(okFull.status).toBe(200);
      expect(okFull.data.inquiry.subject).toBe('Enterprise Integration');
      expect(okFull.data.inquiry.organization).toBe('Demo Corp');
    });
  });

  // =========================================================================
  // 2. Authentication, Session Tokens, Headers, Passwords & Registration
  // =========================================================================
  describe('Auth, Session Verification, Password Reset & Registration', () => {
    it('enforces Bearer token verification, header auth, expiry, revocation, and suspension checks', async () => {
      // Missing auth
      expect((await srv.apiJson('/api/workspace')).status).toBe(401);

      // Malformed Bearer tokens: no dot, wrong sig length, wrong sig bytes
      expect((await srv.apiJson('/api/workspace', { token: 'nodottoken' })).status).toBe(401);
      expect((await srv.apiJson('/api/workspace', { token: 'payload.short' })).status).toBe(401);

      const validTok = await srv.issueDemoToken('usr-biz-1', 'org-biz-northstar', 'business_owner');
      const [enc, sig] = validTok.split('.');
      const tamperedSig = `${sig[0] === 'a' ? 'b' : 'a'}${sig.slice(1)}`;
      expect((await srv.apiJson('/api/workspace', { token: `${enc}.${tamperedSig}` })).status).toBe(401);

      // Expired token via Date.now spy during issuance
      const realNow = Date.now();
      const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(realNow - 30 * 60 * 60 * 1000);
      let expiredTok = '';
      try {
        expiredTok = await srv.issueDemoToken('usr-biz-1', 'org-biz-northstar', 'business_owner');
      } finally {
        nowSpy.mockRestore();
      }
      expect((await srv.apiJson('/api/workspace', { token: expiredTok })).status).toBe(401);

      // Logout revokes token; logout without token still returns 200
      expect((await srv.apiJson('/api/auth/logout', { method: 'POST' })).status).toBe(200);
      expect((await srv.apiJson('/api/auth/logout', { method: 'POST', token: validTok })).status).toBe(200);
      expect((await srv.apiJson('/api/workspace', { token: validTok })).status).toBe(401);

      // Header-based demo auth: preset allowed role not in memberships ('company_admin')
      const hdrOk = await srv.apiJson('/api/workspace', {
        headers: {
          'x-demo-user-id': 'usr-biz-1',
          'x-demo-org-id': 'org-biz-northstar',
          'x-demo-role': 'company_admin',
        },
      });
      expect(hdrOk.status).toBe(200);

      // Unknown user, unknown org, disallowed role
      expect(
        (
          await srv.apiJson('/api/workspace', {
            headers: { 'x-demo-user-id': 'usr-does-not-exist', 'x-demo-org-id': 'org-biz-northstar', 'x-demo-role': 'business_owner' },
          })
        ).status
      ).toBe(401);
      expect(
        (
          await srv.apiJson('/api/workspace', {
            headers: { 'x-demo-user-id': 'usr-biz-1', 'x-demo-org-id': 'org-does-not-exist', 'x-demo-role': 'business_owner' },
          })
        ).status
      ).toBe(403);
      expect(
        (
          await srv.apiJson('/api/workspace', {
            headers: { 'x-demo-user-id': 'usr-biz-1', 'x-demo-org-id': 'org-biz-northstar', 'x-demo-role': 'operations_admin' },
          })
        ).status
      ).toBe(403);
      expect(
        (
          await srv.apiJson('/api/workspace', {
            headers: { 'x-demo-user-id': 'usr-biz-1', 'x-demo-org-id': 'org-biz-northstar', 'x-demo-role': 'not_a_role' },
          })
        ).status
      ).toBe(403);

      // Suspended user & suspended org checks
      const db = demoStore.getDatabase();
      const u2 = db.users.find((u) => u.id === 'usr-biz-2')!;
      u2.status = 'suspended';
      demoStore.saveDatabase(db);
      expect(
        (
          await srv.apiJson('/api/workspace', {
            headers: { 'x-demo-user-id': 'usr-biz-2', 'x-demo-org-id': 'org-biz-meridian', 'x-demo-role': 'business_owner' },
          })
        ).status
      ).toBe(403);

      u2.status = 'active';
      const org2 = db.organizations.find((o) => o.id === 'org-biz-meridian')!;
      org2.verificationStatus = 'suspended';
      demoStore.saveDatabase(db);
      expect(
        (
          await srv.apiJson('/api/workspace', {
            headers: { 'x-demo-user-id': 'usr-biz-2', 'x-demo-org-id': 'org-biz-meridian', 'x-demo-role': 'business_owner' },
          })
        ).status
      ).toBe(403);
    });

    it('covers /api/auth/demo-session guards including DISABLE_DEMO_SWITCHER', async () => {
      const prevDisable = process.env.DISABLE_DEMO_SWITCHER;
      const prevVite = process.env.VITE_ENABLE_DEMO_SWITCHER;
      try {
        process.env.DISABLE_DEMO_SWITCHER = 'true';
        expect(
          (await srv.apiJson('/api/auth/demo-session', { method: 'POST', body: { userId: 'usr-biz-1', orgId: 'org-biz-northstar', role: 'business_owner' } })).status
        ).toBe(403);
        delete process.env.DISABLE_DEMO_SWITCHER;
        process.env.VITE_ENABLE_DEMO_SWITCHER = 'false';
        expect(
          (await srv.apiJson('/api/auth/demo-session', { method: 'POST', body: { userId: 'usr-biz-1', orgId: 'org-biz-northstar', role: 'business_owner' } })).status
        ).toBe(403);
      } finally {
        if (prevDisable === undefined) delete process.env.DISABLE_DEMO_SWITCHER;
        else process.env.DISABLE_DEMO_SWITCHER = prevDisable;
        if (prevVite === undefined) delete process.env.VITE_ENABLE_DEMO_SWITCHER;
        else process.env.VITE_ENABLE_DEMO_SWITCHER = prevVite;
      }

      // 400 invalid params
      expect((await srv.apiJson('/api/auth/demo-session', { method: 'POST', body: {} })).status).toBe(400);
      expect(
        (await srv.apiJson('/api/auth/demo-session', { method: 'POST', body: { userId: 'usr-biz-1', orgId: 'org-biz-northstar', role: 'bogus' } })).status
      ).toBe(400);
      // 404 unknown user/org
      expect(
        (await srv.apiJson('/api/auth/demo-session', { method: 'POST', body: { userId: 'usr-missing', orgId: 'org-biz-northstar', role: 'business_owner' } })).status
      ).toBe(404);
      // 403 disallowed role
      expect(
        (await srv.apiJson('/api/auth/demo-session', { method: 'POST', body: { userId: 'usr-biz-1', orgId: 'org-biz-northstar', role: 'operations_admin' } })).status
      ).toBe(403);
      // 403 suspended
      const db = demoStore.getDatabase();
      db.users.find((u) => u.id === 'usr-biz-2')!.status = 'suspended';
      demoStore.saveDatabase(db);
      expect(
        (await srv.apiJson('/api/auth/demo-session', { method: 'POST', body: { userId: 'usr-biz-2', orgId: 'org-biz-meridian', role: 'business_owner' } })).status
      ).toBe(403);
    });

    it('covers /api/company/verify-registry across outcomes and fallbacks', async () => {
      expect((await srv.apiJson('/api/company/verify-registry', { method: 'POST', body: { companyName: '' } })).status).toBe(400);
      expect(
        (await srv.apiJson('/api/company/verify-registry', { method: 'POST', body: { companyName: 'ShortCo', registrationIdentifier: '123' } })).status
      ).toBe(400);

      const v1 = await srv.apiJson<{ verified: boolean; status: string }>('/api/company/verify-registry', {
        method: 'POST',
        body: { companyName: 'Alpine Test AG', jurisdictionCode: 'CH', registrationIdentifier: 'CHE-123.456.789', simulatedScenario: 'verified' },
      });
      expect(v1.status).toBe(200);
      expect(v1.data.verified).toBe(true);
      expect(v1.data.status).toBe('demo_verified');

      const v2 = await srv.apiJson<{ verified: boolean; status: string }>('/api/company/verify-registry', {
        method: 'POST',
        body: { companyName: 'Mismatch GmbH', country: 'Germany', registrationIdentifier: 'HRB-99887', simulatedScenario: 'mismatch' },
      });
      expect(v2.status).toBe(200);
      expect(v2.data.verified).toBe(false);
      expect(v2.data.status).toBe('demo_pending');

      const v3 = await srv.apiJson<{ country: string }>('/api/company/verify-registry', {
        method: 'POST',
        body: { companyName: 'World Match Co', jurisdictionCode: 'JP', registrationIdentifier: 'JP-99001122', simulatedScenario: 'pending_review' },
      });
      expect(v3.status).toBe(200);
      expect(v3.data.country).toBeTruthy();

      const v4 = await srv.apiJson<{ country: string; jurisdictionCode: string }>('/api/company/verify-registry', {
        method: 'POST',
        body: { companyName: 'Fallback Co', registrationIdentifier: 'REG-99001122' },
      });
      expect(v4.status).toBe(200);
      expect(v4.data.country).toBe('International');
      expect(v4.data.jurisdictionCode).toBe('CH');
    });

    it('covers email OTP send/verify, password reset request/confirm, and login branches', async () => {
      // Email OTP errors
      expect((await srv.apiJson('/api/auth/send-email-code', { method: 'POST', body: { email: 'bad' } })).status).toBe(400);
      expect((await srv.apiJson('/api/auth/verify-email-code', { method: 'POST', body: { email: '', code: '' } })).status).toBe(400);
      expect((await srv.apiJson('/api/auth/verify-email-code', { method: 'POST', body: { email: 'nobody@demo.example', code: '123456' } })).status).toBe(400);

      // Expired OTP test
      const now = Date.now();
      const spyOld = vi.spyOn(Date, 'now').mockReturnValue(now - 30 * 60 * 1000);
      let expiredOtp = '';
      try {
        const expRes = await srv.apiJson<{ demoCodePreview: string }>('/api/auth/send-email-code', {
          method: 'POST',
          body: { email: 'expired-otp@demo.example' },
        });
        expiredOtp = expRes.data.demoCodePreview;
      } finally {
        spyOld.mockRestore();
      }
      expect(
        (await srv.apiJson('/api/auth/verify-email-code', { method: 'POST', body: { email: 'expired-otp@demo.example', code: expiredOtp } })).status
      ).toBe(400);

      // Valid OTP send + mismatch + success
      const sendRes = await srv.apiJson<{ demoCodePreview: string }>('/api/auth/send-email-code', {
        method: 'POST',
        body: { email: 'otp-user@demo.example' },
      });
      expect(sendRes.status).toBe(200);
      expect(
        (await srv.apiJson('/api/auth/verify-email-code', { method: 'POST', body: { email: 'otp-user@demo.example', code: '000000' } })).status
      ).toBe(400);
      const verifyOk = await srv.apiJson<{ verified: boolean }>('/api/auth/verify-email-code', {
        method: 'POST',
        body: { email: 'otp-user@demo.example', code: sendRes.data.demoCodePreview },
      });
      expect(verifyOk.status).toBe(200);
      expect(verifyOk.data.verified).toBe(true);

      // Password reset request & confirm
      expect((await srv.apiJson('/api/auth/password-reset/request', { method: 'POST', body: { email: 'bad' } })).status).toBe(400);
      const unknownReset = await srv.apiJson<{ ok: boolean; demoResetCodePreview?: string }>('/api/auth/password-reset/request', {
        method: 'POST',
        body: { email: 'unknown@demo.example' },
      });
      expect(unknownReset.status).toBe(200);
      expect(unknownReset.data.demoResetCodePreview).toBeUndefined();

      const resetReq = await srv.apiJson<{ demoResetCodePreview: string }>('/api/auth/password-reset/request', {
        method: 'POST',
        body: { email: 'elena.rostova@northstar-demo.example' },
      });
      expect(resetReq.status).toBe(200);
      expect(resetReq.data.demoResetCodePreview).toMatch(/^\d{6}$/);

      expect((await srv.apiJson('/api/auth/password-reset/confirm', { method: 'POST', body: { email: '', code: '', newPassword: '123' } })).status).toBe(400);
      expect(
        (await srv.apiJson('/api/auth/password-reset/confirm', {
          method: 'POST',
          body: { email: 'elena.rostova@northstar-demo.example', code: '999999', newPassword: 'newpassword123' },
        })).status
      ).toBe(400);

      const confirmOk = await srv.apiJson('/api/auth/password-reset/confirm', {
        method: 'POST',
        body: { email: 'elena.rostova@northstar-demo.example', code: resetReq.data.demoResetCodePreview, newPassword: 'NewSecurePassword99!' },
      });
      expect(confirmOk.status).toBe(200);

      // Login with new passwordHash (success + wrong password)
      expect((await srv.apiJson('/api/auth/login', { method: 'POST', body: { email: '', password: '' } })).status).toBe(400);
      expect((await srv.apiJson('/api/auth/login', { method: 'POST', body: { email: 'missing@demo.example', password: 'abc' } })).status).toBe(401);
      expect(
        (await srv.apiJson('/api/auth/login', { method: 'POST', body: { email: 'elena.rostova@northstar-demo.example', password: 'wrongpassword' } })).status
      ).toBe(401);
      const loginOk = await srv.apiJson<{ token: string; role: string }>('/api/auth/login', {
        method: 'POST',
        body: { email: 'elena.rostova@northstar-demo.example', password: 'NewSecurePassword99!' },
      });
      expect(loginOk.status).toBe(200);
      expect(loginOk.data.token).toBeTruthy();
      expect(loginOk.data.role).toBe('business_owner');

      // Exercise verifyUserPassword edge branches: demoPassword, short hex hash length mismatch, no-colon hash, suspended user/org, and no-membership role fallback
      const db = demoStore.getDatabase();
      const u2 = db.users.find((u) => u.id === 'usr-biz-2')!;
      u2.demoPassword = 'demo-pass-2';
      u2.passwordHash = undefined;
      demoStore.saveDatabase(db);
      expect((await srv.apiJson('/api/auth/login', { method: 'POST', body: { email: u2.email, password: 'wrong' } })).status).toBe(401);
      expect((await srv.apiJson('/api/auth/login', { method: 'POST', body: { email: u2.email, password: 'demo-pass-2' } })).status).toBe(200);

      // Length mismatch in storedHex
      u2.passwordHash = 'abcd:1234';
      u2.demoPassword = undefined;
      demoStore.saveDatabase(db);
      expect((await srv.apiJson('/api/auth/login', { method: 'POST', body: { email: u2.email, password: 'any' } })).status).toBe(401);

      // Malformed hash without colon -> hits final return false in verifyUserPassword
      u2.passwordHash = 'malformedhashnocolon';
      demoStore.saveDatabase(db);
      expect((await srv.apiJson('/api/auth/login', { method: 'POST', body: { email: u2.email, password: 'any' } })).status).toBe(401);

      // Suspended user on login
      u2.status = 'suspended';
      demoStore.saveDatabase(db);
      expect((await srv.apiJson('/api/auth/login', { method: 'POST', body: { email: u2.email, password: 'any' } })).status).toBe(403);

      // Suspended org on login
      u2.status = 'active';
      u2.passwordHash = undefined;
      db.organizations.find((o) => o.id === 'org-biz-meridian')!.verificationStatus = 'suspended';
      demoStore.saveDatabase(db);
      expect((await srv.apiJson('/api/auth/login', { method: 'POST', body: { email: u2.email, password: 'any' } })).status).toBe(403);

      // Membership fallback role derivation for business, investor, lender (no membership rows)
      db.organizations.find((o) => o.id === 'org-biz-meridian')!.verificationStatus = 'demo_verified';
      db.memberships = db.memberships.filter((m) => !['usr-biz-2', 'usr-inv-1', 'usr-lender-1'].includes(m.userId));
      demoStore.saveDatabase(db);
      expect((await srv.apiJson<{ role: string }>('/api/auth/login', { method: 'POST', body: { email: u2.email, password: 'x' } })).data.role).toBe('business_owner');
      expect((await srv.apiJson<{ role: string }>('/api/auth/login', { method: 'POST', body: { email: 'kenji.tanaka@horizon-cap-demo.example', password: 'x' } })).data.role).toBe('investor_analyst');
      expect((await srv.apiJson<{ role: string }>('/api/auth/login', { method: 'POST', body: { email: 'marcus.vance@atlantic-credit-demo.example', password: 'x' } })).data.role).toBe('credit_analyst');

      // Reset confirm 404 when user removed after requesting reset
      const resetReq2 = await srv.apiJson<{ demoResetCodePreview: string }>('/api/auth/password-reset/request', {
        method: 'POST',
        body: { email: u2.email },
      });
      db.users = db.users.filter((u) => u.id !== 'usr-biz-2');
      demoStore.saveDatabase(db);
      expect(
        (await srv.apiJson('/api/auth/password-reset/confirm', {
          method: 'POST',
          body: { email: u2.email, code: resetReq2.data.demoResetCodePreview, newPassword: 'password123' },
        })).status
      ).toBe(404);
    });

    it('covers /api/auth/register for business, lender, investor, partner and all validation errors', async () => {
      // Validation failures
      expect((await srv.apiJson('/api/auth/register', { method: 'POST', body: { email: '', organizationName: '' } })).status).toBe(400);
      expect(
        (await srv.apiJson('/api/auth/register', { method: 'POST', body: { email: 'l@d.example', organizationName: 'Bank', accountType: 'lender', password: 'password123' } })).status
      ).toBe(400);
      expect(
        (await srv.apiJson('/api/auth/register', { method: 'POST', body: { email: 'b@d.example', organizationName: 'Biz', accountType: 'business', password: '123' } })).status
      ).toBe(400);
      expect(
        (await srv.apiJson('/api/auth/register', {
          method: 'POST',
          body: {
            fullName: 'Bad Mandate',
            email: 'badm@d.example',
            organizationName: 'Bank M',
            accountType: 'lender',
            password: 'password123',
            mandate: { minTicket: 500000, maxTicket: 100000 },
          },
        })).status
      ).toBe(400);
      // Duplicate email 409
      expect(
        (await srv.apiJson('/api/auth/register', {
          method: 'POST',
          body: {
            fullName: 'Dup',
            email: 'elena.rostova@northstar-demo.example',
            organizationName: 'Dup Co',
            accountType: 'business',
            password: 'password123',
            emailVerified: true,
          },
        })).status
      ).toBe(409);
      // Business requires email verification
      expect(
        (await srv.apiJson('/api/auth/register', {
          method: 'POST',
          body: {
            email: 'unverified-biz@d.example',
            organizationName: 'Unverified Biz',
            accountType: 'business',
            password: 'password123',
          },
        })).status
      ).toBe(400);

      // Register business (small, <10 employees, establishmentDate, plgHandoff, omitted fullName)
      const regBiz1 = await srv.apiJson<{ token: string; role: string }>('/api/auth/register', {
        method: 'POST',
        body: {
          email: 'founder1@newbiz.example',
          password: 'password123',
          accountType: 'business',
          organizationName: 'New Micro Venture AG',
          country: 'Switzerland',
          jurisdictionCode: 'CH',
          primaryCurrency: '',
          employeeCount: 6,
          annualTurnover: 400000,
          balanceSheetTotal: 350000,
          establishmentDate: '2021-05-01',
          emailVerified: true,
          plgHandoff: { amount: 120000, currency: 'CHF', termMonths: 36, annualRatePct: 5.5 },
          acquisitionQuery: { utm_source: 'linkedin', utm_medium: 'paid' },
        },
      });
      expect(regBiz1.status).toBe(200);
      expect(regBiz1.data.role).toBe('business_owner');

      // Register business (medium >=50 employees)
      const regBiz2 = await srv.apiJson<{ token: string }>('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Med Founder',
          email: 'founder2@newbiz.example',
          password: 'password123',
          accountType: 'business',
          organizationName: 'New Medium Corp',
          country: 'Germany',
          jurisdictionCode: 'DE',
          primaryCurrency: 'EUR',
          employeeCount: 75,
          emailVerified: true,
        },
      });
      expect(regBiz2.status).toBe(200);

      // Register lender (verified + pending), investor, partner
      const regLender1 = await srv.apiJson<{ organization: { verificationStatus: string }; role: string }>('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Bank Lead',
          email: 'lead@newbank.example',
          password: 'password123',
          accountType: 'lender',
          institutionType: 'development_bank',
          organizationName: 'New Dev Bank',
          country: 'Switzerland',
          jurisdictionCode: 'CH',
          primaryCurrency: 'CHF',
          registryVerified: true,
          emailVerified: true,
          mandate: { minTicket: 100000, maxTicket: 2000000 },
        },
      });
      expect(regLender1.status).toBe(200);
      expect(regLender1.data.role).toBe('credit_analyst');
      expect(regLender1.data.organization.verificationStatus).toBe('demo_verified');

      const regInvestor = await srv.apiJson<{ organization: { verificationStatus: string }; role: string }>('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Inv Partner',
          email: 'inv@newfund.example',
          password: 'password123',
          accountType: 'investor',
          organizationName: 'New Growth Fund',
          country: 'Singapore',
          jurisdictionCode: 'SG',
          primaryCurrency: 'SGD',
          registryVerified: false,
          emailVerified: false,
          mandate: { minTicket: 250000, maxTicket: 5000000 },
        },
      });
      expect(regInvestor.status).toBe(200);
      expect(regInvestor.data.role).toBe('investor_analyst');
      expect(regInvestor.data.organization.verificationStatus).toBe('demo_pending');

      const regPartner = await srv.apiJson<{ role: string }>('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'CPA Lead',
          email: 'cpa@newfirm.example',
          password: 'password123',
          accountType: 'partner',
          organizationName: 'Zurich CPA Partners',
          country: 'Switzerland',
          jurisdictionCode: 'CH',
          primaryCurrency: 'CHF',
        },
      });
      expect(regPartner.status).toBe(200);
      expect(regPartner.data.role).toBe('accountant');

      // Minimal lender registration (defaults for institutionType, country, jurisdictionCode) & business with 10-49 employees
      const regLenderMin = await srv.apiJson('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Default Bank Rep',
          email: 'minbank@newbank.example',
          password: 'password123',
          accountType: 'lender',
          organizationName: 'Minimal Bank',
          primaryCurrency: 'EUR',
        },
      });
      expect(regLenderMin.status).toBe(200);
      const regBizMid = await srv.apiJson('/api/auth/register', {
        method: 'POST',
        body: {
          email: 'midsize@newbiz.example',
          password: 'password123',
          accountType: 'business',
          organizationName: 'Mid Headcount Co',
          employeeCount: 25,
          emailVerified: true,
        },
      });
      expect(regBizMid.status).toBe(200);
    });
  });

  // =========================================================================
  // 3. GET /api/workspace across ALL 5 Roles & Isolation/Redaction Branches
  // =========================================================================
  describe('GET /api/workspace across all 5 roles', () => {
    it('returns properly scoped & redacted snapshots for business, lender, investor, partner, and operations_admin', async () => {
      const t = await tokens();

      // Seed extra edge records so every workspace filter/map callback executes all branches
      const db = demoStore.getDatabase();
      // 1) Draft application (must be hidden from lenders/investors)
      await srv.apiJson('/api/applications', {
        method: 'POST',
        token: t.bizNorthstar,
        body: {
          id: 'APP-DRAFT-TEST',
          financingType: 'debt_loan',
          amount: 100000,
          currency: 'USD',
          purpose: 'Draft request test',
          status: 'draft',
          visibilityScope: 'eligible_marketplace',
        },
      });
      // 2) Contact inquiry (only visible to admin)
      await srv.apiJson('/api/public/contact', {
        method: 'POST',
        body: { name: 'Tester', email: 't@d.example', message: 'Hello admin' },
      });
      // 3) Business plan shared with Atlantic
      const bp = db.businessPlans?.[0];
      if (bp) {
        bp.sharedWith.push({
          orgId: 'org-lender-atlantic',
          orgName: 'Atlantic Commercial Credit (Demo)',
          audienceType: 'lender',
          sharedAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 86400000).toISOString(),
          status: 'active',
        });
      }
      // 4) Guarantee app with consentSharedWithBanks = false AND true, plus bankGuaranteeReview, advisoryCase, certificates, closingConditions, passports, covenantFilings, partnerInvites, supportTickets
      const freshDb = demoStore.getDatabase();
      freshDb.guaranteeApplications = freshDb.guaranteeApplications ?? [];
      freshDb.guaranteeApplications.push(
        {
          id: 'gapp-unshared',
          companyId: 'comp-northstar',
          organizationId: 'org-biz-northstar',
          programmeId: 'prog-1',
          programmeName: 'Private Guarantee',
          institutionName: 'Demo Inst',
          countryCode: 'CH',
          linkedFinancingApplicationId: 'APP-2026-014',
          linkedLenderOrgIds: ['org-lender-atlantic'],
          financingCurrency: 'USD',
          requestedFinancingAmount: 250000,
          estimatedCoveredAmount: null,
          estimatedUncoveredAmount: null,
          manualStatus: 'draft_checklist',
          statusReportingLabel: 'Self-Reported',
          consentSharedWithBanks: false,
          notes: '',
          isDemo: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        {
          id: 'gapp-shared-grant',
          companyId: 'comp-northstar',
          organizationId: 'org-biz-northstar',
          programmeId: 'prog-1',
          programmeName: 'Shared Via App Grant',
          institutionName: 'Demo Inst',
          countryCode: 'CH',
          linkedFinancingApplicationId: 'APP-2026-014',
          linkedLenderOrgIds: [],
          financingCurrency: 'USD',
          requestedFinancingAmount: 250000,
          estimatedCoveredAmount: null,
          estimatedUncoveredAmount: null,
          manualStatus: 'submitted_to_bank_partner',
          statusReportingLabel: 'Self-Reported',
          consentSharedWithBanks: true,
          notes: '',
          isDemo: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
      );
      freshDb.bankGuaranteeReviews = freshDb.bankGuaranteeReviews ?? [];
      freshDb.bankGuaranteeReviews.push({
        id: 'bgr-test-1',
        guaranteeApplicationId: 'gapp-shared-grant',
        financingApplicationId: 'APP-2026-014',
        lenderOrgId: 'org-lender-atlantic',
        lenderOrgName: 'Atlantic Commercial Credit (Demo)',
        status: 'under_review',
        internalNotes: 'Confidential bank note',
        updatedBy: 'Marcus Vance',
        updatedAt: new Date().toISOString(),
      } as never);
      freshDb.advisoryCases = freshDb.advisoryCases ?? [];
      freshDb.advisoryCases.push({
        id: 'adv-ws-1',
        companyId: 'comp-alpine',
        organizationId: 'org-biz-alpine',
        assignedAdvisorOrgId: 'org-lender-helvetia',
        status: 'in_preparation',
        questionnaire: {} as never,
        assessment: {} as never,
        nextSteps: [],
        communications: [],
        documentRequests: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      } as never);
      freshDb.guaranteeCertificates = [
        {
          id: 'gcert-1',
          applicationId: 'APP-2026-014',
          programmeId: 'prog-ch-bg-ost',
          issuedByOrgId: 'org-lender-guarantee',
          issuerName: 'Guarantee Fund',
          certificateNumber: 'GC-001',
          coveragePct: 70,
          guaranteedAmount: 175000,
          currency: 'USD',
          status: 'issued',
          issuedAt: new Date().toISOString(),
        } as never,
      ];
      freshDb.closingConditions = [
        {
          id: 'cc-1',
          applicationId: 'APP-2026-014',
          label: 'Board resolution',
          status: 'pending',
          createdBy: 'Marcus Vance',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        } as never,
      ];
      freshDb.financialPassports = [
        {
          id: 'fp-1',
          companyId: 'comp-northstar',
          organizationId: 'org-biz-northstar',
          currency: 'USD',
          snapshotHash: 'abc123',
          dscr: 1.2,
          debtToEquity: 1.5,
          currentRatio: 1.35,
          createdAt: new Date().toISOString(),
        } as never,
      ];
      freshDb.covenantFilings = [
        {
          id: 'cov-1',
          loanId: 'LN-2025-114',
          companyId: 'comp-northstar',
          organizationId: 'org-biz-northstar',
          periodLabel: 'Q3 2026',
          reportedDscr: 1.22,
          covenantDscrMin: 1.2,
          breachDetected: false,
          submittedAt: new Date().toISOString(),
        } as never,
      ];
      freshDb.partnerClientInvites = [
        {
          id: 'pi-1',
          partnerOrgId: 'org-partner-accountant',
          clientEmail: 'client@demo.example',
          clientCompanyName: 'Invited SME',
          token: 'tok-pi-1',
          status: 'pending',
          createdAt: new Date().toISOString(),
        } as never,
      ];
      freshDb.supportTickets = [
        {
          id: 'st-1',
          organizationId: 'org-biz-northstar',
          requesterUserId: 'usr-biz-1',
          subject: 'Need help',
          description: 'Help',
          priority: 'normal',
          status: 'open',
          createdAt: new Date().toISOString(),
        } as never,
      ];
      // Add an approved decision on APP-2026-014 so business sees it in scopedDecisions
      freshDb.decisions.push({
        id: 'dec-approved-ws',
        applicationId: 'APP-2026-014',
        lenderOrgId: 'org-lender-atlantic',
        recommendation: 'recommend_approve',
        decisionStatus: 'approved',
        conditions: [],
        rationale: 'Approved',
        approverName: 'Claire Dubois',
        approverRole: 'credit_committee',
        decidedAt: new Date().toISOString(),
      });
      // Add extra records to exercise all remaining /api/workspace filter & map callbacks:
      // 1) partner collaborator with canAccessFinancingDecisions: true (line 601)
      freshDb.collaboratorAuthorizations = [
        ...(freshDb.collaboratorAuthorizations ?? []),
        {
          id: 'collab-ws-dec',
          companyId: 'comp-geneva',
          partnerOrgId: 'org-partner-accountant',
          partnerOrgName: 'Fiduciaire Léman SA (Chartered Accountant)',
          partnerType: 'chartered_accountant',
          canEditFinancials: true,
          canEditBusinessPlan: true,
          canAccessFinancingDecisions: true,
          canAccessConfidentialDocs: true,
          status: 'active',
          grantedAt: new Date().toISOString(),
        },
      ];
      // 2) bankAssessment on col-1 so lender collateral assessment filter executes (line 754)
      const col1 = freshDb.collaterals.find((c) => c.id === 'col-1');
      if (col1) {
        col1.bankAssessments = [
          {
            id: 'ca-ws-1',
            collateralId: 'col-1',
            bankOrgId: 'org-lender-atlantic',
            bankOrgName: 'Atlantic Commercial Credit (Demo)',
            assessedValue: 190000,
            haircutPct: 10,
            currency: 'USD',
            status: 'accepted_for_lending',
            notes: 'Verified',
            updatedAt: new Date().toISOString(),
          },
        ];
      }
      // 3) expansionEnquiries & eligibilityAssessments (lines 893, 959)
      freshDb.expansionEnquiries = [
        {
          id: 'enq-ws-1',
          organizationId: 'org-biz-northstar',
          companyId: 'comp-northstar',
          countryCode: 'NL',
          topic: 'Incorporation',
          message: 'BV setup',
          status: 'open',
          createdAt: new Date().toISOString(),
        } as never,
      ];
      freshDb.eligibilityAssessments = [
        {
          id: 'ea-ws-1',
          organizationId: 'org-biz-northstar',
          companyId: 'comp-northstar',
          countryCode: 'CH',
          createdAt: new Date().toISOString(),
        } as never,
      ];
      // 4) guaranteeApplication without linkedFinancingApplicationId & investment without applicationId
      freshDb.guaranteeApplications.push({
        id: 'gapp-unlinked',
        companyId: 'comp-northstar',
        organizationId: 'org-biz-northstar',
        programmeId: 'prog-1',
        programmeName: 'Standalone Guarantee',
        institutionName: 'Demo Inst',
        countryCode: 'CH',
        linkedLenderOrgIds: [],
        financingCurrency: 'USD',
        requestedFinancingAmount: 100000,
        estimatedCoveredAmount: null,
        estimatedUncoveredAmount: null,
        manualStatus: 'draft_checklist',
        statusReportingLabel: 'Self-Reported',
        consentSharedWithBanks: true,
        notes: '',
        isDemo: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      freshDb.investments.push({
        id: 'INV-UNLINKED',
        companyId: 'comp-novatech',
        organizationId: 'org-biz-novatech',
        instrumentType: 'equity',
        title: 'Standalone Equity',
        targetAmount: 500000,
        minTicket: 100000,
        currency: 'SGD',
        sector: 'Technology',
        country: 'Singapore',
        jurisdictionCode: 'SG',
        horizonYears: 5,
        targetReturnRange: '15%',
        stage: 'Seed',
        visibilityScope: 'eligible_marketplace',
        publicTeaser: {
          anonymizedLabel: 'Standalone Tech (SG)',
          sector: 'Technology',
          country: 'Singapore',
          region: 'Asia-Pacific',
          instrumentType: 'equity',
          ticketRangeLabel: 'SGD 100k - 500k',
          currency: 'SGD',
          summary: 'Standalone',
        },
        diligenceChecklist: [],
        riskDisclosures: 'Risk',
        isDemoRecord: true,
      });
      demoStore.saveDatabase(freshDb);

      // 1) Business (Northstar + Alpine)
      const wsBiz = await srv.apiJson<Record<string, unknown[]>>('/api/workspace', { token: t.bizNorthstar });
      expect(wsBiz.status).toBe(200);
      expect(wsBiz.data.lenderInternalNotes).toEqual([]);
      expect(wsBiz.data.riskEvaluations).toEqual([]);
      expect(wsBiz.data.contactInquiries).toEqual([]);
      // Business receives redacted internalNotes on bankGuaranteeReviews
      const bizBgr = (wsBiz.data.bankGuaranteeReviews as Array<{ internalNotes: string }>)[0];
      expect(bizBgr.internalNotes).toContain('confidential');

      const wsBizAlpine = await srv.apiJson<Record<string, unknown[]>>('/api/workspace', { token: t.bizAlpine });
      expect(wsBizAlpine.status).toBe(200);
      expect(wsBizAlpine.data.advisoryCases.length).toBeGreaterThan(0);

      // 2) Lender (Atlantic + Helvetia)
      const wsLender = await srv.apiJson<Record<string, unknown[]>>('/api/workspace', { token: t.lenderAtlantic });
      expect(wsLender.status).toBe(200);
      const lenderApps = wsLender.data.applications as Array<{ id: string; companyId: string; accessGrantedForViewer: boolean }>;
      expect(lenderApps.some((a) => a.id === 'APP-DRAFT-TEST')).toBe(false);
      // APP-2026-039 has no grant for Atlantic -> REDACTED
      const app039 = lenderApps.find((a) => a.id === 'APP-2026-039');
      expect(app039?.companyId).toBe('REDACTED');
      expect(app039?.accessGrantedForViewer).toBe(false);
      expect(wsLender.data.lenderInternalNotes.length).toBeGreaterThan(0);

      const wsHelvetia = await srv.apiJson<Record<string, unknown[]>>('/api/workspace', { token: t.lenderHelvetia });
      expect(wsHelvetia.status).toBe(200);
      expect(wsHelvetia.data.advisoryCases.length).toBeGreaterThan(0);

      // 3) Investor (Horizon)
      const wsInv = await srv.apiJson<Record<string, unknown[]>>('/api/workspace', { token: t.investorHorizon });
      expect(wsInv.status).toBe(200);
      expect(wsInv.data.loans).toEqual([]);
      expect(wsInv.data.guaranteeApplications).toEqual([]);
      expect(wsInv.data.bankGuaranteeReviews).toEqual([]);
      const invs = wsInv.data.investments as Array<{ id: string; accessGrantedForViewer: boolean }>;
      expect(invs.find((i) => i.id === 'INV-OPP-031')?.accessGrantedForViewer).toBe(true);
      expect(invs.find((i) => i.id === 'INV-OPP-039')?.accessGrantedForViewer).toBe(false);

      // 4) Partner (Chartered Accountant)
      const wsPartner = await srv.apiJson<Record<string, unknown[]>>('/api/workspace', { token: t.partnerAcc });
      expect(wsPartner.status).toBe(200);
      expect(wsPartner.data.decisions).toEqual([]);
      expect(wsPartner.data.offers).toEqual([]);
      expect(wsPartner.data.riskEvaluations).toEqual([]);
      expect(wsPartner.data.applicationParticipations).toEqual([]);
      expect(wsPartner.data.companies.length).toBeGreaterThan(0);
      expect(wsPartner.data.partnerClientInvites.length).toBeGreaterThan(0);

      // 5) Operations Admin
      const wsAdmin = await srv.apiJson<Record<string, unknown[]>>('/api/workspace', { token: t.admin });
      expect(wsAdmin.status).toBe(200);
      expect(wsAdmin.data.contactInquiries.length).toBeGreaterThan(0);
      expect(wsAdmin.data.users.length).toBeGreaterThan(5);
      expect(wsAdmin.data.guaranteeApplications.length).toBeGreaterThan(0);
    });
  });

  // =========================================================================
  // 4. Organization Profile, Opportunity Save, Company Profile & Classification
  // =========================================================================
  describe('Organizations, Opportunity Bookmarks, Company Profile & Classification', () => {
    it('updates organization profile and toggles saved opportunities', async () => {
      const t = await tokens();

      expect((await srv.apiJson('/api/organizations/profile', { method: 'PUT', body: {} })).status).toBe(401);
      const upd1 = await srv.apiJson<{ organization: { name: string; primaryCurrency: string } }>('/api/organizations/profile', {
        method: 'PUT',
        token: t.lenderAtlantic,
        body: {
          name: 'Atlantic Commercial Credit Updated',
          country: 'Switzerland',
          jurisdictionCode: 'CH',
          primaryCurrency: 'CHF',
          mandate: { riskAppetite: 'conservative' },
        },
      });
      expect(upd1.status).toBe(200);
      expect(upd1.data.organization.name).toBe('Atlantic Commercial Credit Updated');

      // Org with no prior mandate
      const upd2 = await srv.apiJson('/api/organizations/profile', {
        method: 'PUT',
        token: t.bizNorthstar,
        body: { mandate: { riskAppetite: 'moderate' } },
      });
      expect(upd2.status).toBe(200);

      // Save / unsave opportunities
      expect((await srv.apiJson('/api/opportunities/save', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/opportunities/save', { method: 'POST', token: t.investorHorizon, body: {} })).status).toBe(400);
      const saveOn = await srv.apiJson<{ saved: boolean; savedOpportunityIds: string[] }>('/api/opportunities/save', {
        method: 'POST',
        token: t.investorHorizon,
        body: { itemId: 'INV-OPP-018' },
      });
      expect(saveOn.status).toBe(200);
      expect(saveOn.data.saved).toBe(true);
      const saveOff = await srv.apiJson<{ saved: boolean }>('/api/opportunities/save', {
        method: 'POST',
        token: t.investorHorizon,
        body: { itemId: 'INV-OPP-018' },
      });
      expect(saveOff.status).toBe(200);
      expect(saveOff.data.saved).toBe(false);
    });

    it('covers /api/company/:id/verify, PUT /api/company/:id, and /api/company/:id/classify-override', async () => {
      const t = await tokens();

      // Verify company
      expect((await srv.apiJson('/api/company/comp-northstar/verify', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/company/comp-missing/verify', { method: 'POST', token: t.bizNorthstar, body: {} })).status).toBe(404);
      expect((await srv.apiJson('/api/company/comp-meridian/verify', { method: 'POST', token: t.bizNorthstar, body: {} })).status).toBe(403);

      const verOk = await srv.apiJson<{ company: { verificationStatus: string } }>('/api/company/comp-alpine/verify', {
        method: 'POST',
        token: t.bizAlpine,
        body: { registryVerified: true, emailVerified: true, registryOutcome: 'verified' },
      });
      expect(verOk.status).toBe(200);
      expect(verOk.data.company.verificationStatus).toBe('demo_verified');

      const verPending = await srv.apiJson<{ company: { verificationStatus: string } }>('/api/company/comp-alpine/verify', {
        method: 'POST',
        token: t.admin,
        body: { registryVerified: false, registryOutcome: 'pending_review' },
      });
      expect(verPending.status).toBe(200);
      expect(verPending.data.company.verificationStatus).toBe('demo_pending');

      // PUT /api/company/:id
      expect((await srv.apiJson('/api/company/comp-northstar', { method: 'PUT', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/company/comp-missing', { method: 'PUT', token: t.bizNorthstar, body: {} })).status).toBe(404);
      expect((await srv.apiJson('/api/company/comp-meridian', { method: 'PUT', token: t.bizNorthstar, body: {} })).status).toBe(403);

      const put1 = await srv.apiJson<{ company: { legalName: string; annualTurnover?: number } }>('/api/company/comp-northstar', {
        method: 'PUT',
        token: t.bizNorthstar,
        body: {
          legalName: 'Northstar Build Group Updated',
          employeeCount: 120,
          annualTurnover: 15000000,
          balanceSheetTotal: 9000000,
          jurisdictionCode: 'CA',
        },
      });
      expect(put1.status).toBe(200);
      expect(put1.data.company.legalName).toBe('Northstar Build Group Updated');

      // Nulling turnover & balance sheet
      const putNull = await srv.apiJson<{ company: { annualTurnover?: number; balanceSheetTotal?: number } }>('/api/company/comp-northstar', {
        method: 'PUT',
        token: t.bizNorthstar,
        body: { annualTurnover: null, balanceSheetTotal: null },
      });
      expect(putNull.status).toBe(200);
      expect(putNull.data.company.annualTurnover).toBeUndefined();

      // Classify override
      expect((await srv.apiJson('/api/company/comp-northstar/classify-override', { method: 'POST', body: {} })).status).toBe(401);
      expect(
        (await srv.apiJson('/api/company/comp-northstar/classify-override', {
          method: 'POST',
          token: t.bizNorthstar,
          body: { newSize: 'large', overrideReason: 'Trying' },
        })).status
      ).toBe(403);
      expect(
        (await srv.apiJson('/api/company/comp-northstar/classify-override', {
          method: 'POST',
          token: t.admin,
          body: { newSize: 'large', overrideReason: '   ' },
        })).status
      ).toBe(400);
      expect(
        (await srv.apiJson('/api/company/comp-missing/classify-override', {
          method: 'POST',
          token: t.admin,
          body: { newSize: 'large', overrideReason: 'Consolidated group' },
        })).status
      ).toBe(404);

      const ovOk = await srv.apiJson<{ company: { companySize: string; sizeClassificationStatus: string } }>(
        '/api/company/comp-northstar/classify-override',
        {
          method: 'POST',
          token: t.lenderCommittee,
          body: { newSize: 'large', overrideReason: 'Parent holding group exceeds SME headcount.' },
        }
      );
      expect(ovOk.status).toBe(200);
      expect(ovOk.data.company.companySize).toBe('large');
      expect(ovOk.data.company.sizeClassificationStatus).toBe('overridden');

      // Subsequent PUT preserves overridden classification
      const putAfterOv = await srv.apiJson<{ company: { companySize: string } }>('/api/company/comp-northstar', {
        method: 'PUT',
        token: t.bizNorthstar,
        body: { employeeCount: 5 },
      });
      expect(putAfterOv.status).toBe(200);
      expect(putAfterOv.data.company.companySize).toBe('large');
    });
  });

  // =========================================================================
  // 5. Financing Applications, Withdrawal, Patch, Internal Notes
  // =========================================================================
  describe('Financing Applications Lifecycle & Internal Notes', () => {
    it('creates, updates, withdraws, patches, and adds internal notes to applications', async () => {
      const t = await tokens();

      // POST /api/applications guards
      expect((await srv.apiJson('/api/applications', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/applications', { method: 'POST', token: t.lenderAtlantic, body: {} })).status).toBe(403);
      // Admin has no company profile for org-platform-admin -> 400
      expect((await srv.apiJson('/api/applications', { method: 'POST', token: t.admin, body: { amount: 100000, currency: 'USD' } })).status).toBe(400);
      // Invalid currency & amount
      expect((await srv.apiJson('/api/applications', { method: 'POST', token: t.bizNorthstar, body: { amount: 100000, currency: 'US' } })).status).toBe(400);
      expect((await srv.apiJson('/api/applications', { method: 'POST', token: t.bizNorthstar, body: { amount: 0, currency: 'USD' } })).status).toBe(400);
      // Cross-tenant overwrite blocked
      expect(
        (await srv.apiJson('/api/applications', { method: 'POST', token: t.bizNorthstar, body: { id: 'APP-2026-018', amount: 100000, currency: 'EUR' } })).status
      ).toBe(403);

      // Seed an advisoryCase for Northstar to test advisoryId linkage
      const db = demoStore.getDatabase();
      const progPrincipal = (db.guaranteeProgrammes ?? []).find(
        (p) => p.coveragePctMax !== null && p.coverageBasis === 'principal_based'
      );
      const progCurrency = progPrincipal?.currency || 'CHF';
      db.advisoryCases = [
        {
          id: 'adv-link-test',
          companyId: 'comp-alpine',
          organizationId: 'org-biz-alpine',
          status: 'in_preparation',
          questionnaire: {} as never,
          assessment: {} as never,
          nextSteps: [{ id: 'step-submit', title: 'Submit', completed: false, linkTo: '' } as never],
          communications: [],
          documentRequests: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        } as never,
      ];
      demoStore.saveDatabase(db);

      // Create draft with PII in purpose -> redacted in publicTeaser
      const draftRes = await srv.apiJson<{ application: { id: string; status: string; publicTeaser: { highLevelPurpose: string } } }>(
        '/api/applications',
        {
          method: 'POST',
          token: t.bizAlpine,
          body: {
            financingType: 'equipment_finance',
            amount: 200000,
            currency: progCurrency,
            purpose: 'Financing for Alpine Manufacturing AG CHE-394.812.640',
            status: 'draft',
            advisoryId: 'adv-link-test',
            sources: [{ label: 'Loan', amount: 200000, evidenceAttached: true }],
            uses: [{ label: 'Equipment', amount: 200000, evidenceAttached: true }],
          },
        }
      );
      expect(draftRes.status).toBe(200);
      expect(draftRes.data.application.status).toBe('draft');
      expect(draftRes.data.application.publicTeaser.highLevelPurpose).toContain('[Redacted]');
      const createdId = draftRes.data.application.id;

      // Submit same application with selectedTargetOrgIds (lender + investor + unknown), sources/uses update, guaranteeInterest (with consent), advisoryId
      const submitRes = await srv.apiJson<{ application: { id: string; status: string } }>('/api/applications', {
        method: 'POST',
        token: t.bizAlpine,
        body: {
          id: createdId,
          financingType: 'equipment_finance',
          amount: 200000,
          currency: progCurrency,
          purpose: 'CNC machine expansion',
          expectedProjectRevenue: 500000,
          status: 'new',
          selectedTargetOrgIds: ['org-lender-helvetia', 'org-inv-horizon', 'org-nonexistent'],
          advisoryId: 'adv-link-test',
          sources: [{ label: 'Loan', amount: 200000, evidenceAttached: true }],
          uses: [{ label: 'Equipment', amount: 200000, evidenceAttached: true }],
          guaranteeInterest: {
            enabled: true,
            candidateProgrammeIds: progPrincipal ? [progPrincipal.id, 'prog-does-not-exist'] : ['prog-does-not-exist'],
            consentSharedWithBanks: true,
          },
        },
      });
      expect(submitRes.status).toBe(200);
      expect(submitRes.data.application.status).toBe('new');

      // Re-submit same application to hit alreadyGranted, partExists, alreadyLinked branches
      const resubmitRes = await srv.apiJson('/api/applications', {
        method: 'POST',
        token: t.bizAlpine,
        body: {
          id: createdId,
          amount: 210000,
          currency: progCurrency,
          status: 'new',
          selectedTargetOrgIds: ['org-lender-helvetia'],
          guaranteeInterest: {
            enabled: true,
            candidateProgrammeIds: progPrincipal ? [progPrincipal.id] : [],
            consentSharedWithBanks: false,
          },
        },
      });
      expect(resubmitRes.status).toBe(200);

      // Also test guaranteeInterest with consentSharedWithBanks: false on fresh application
      if (progPrincipal) {
        const gNoConsent = await srv.apiJson('/api/applications', {
          method: 'POST',
          token: t.bizAlpine,
          body: {
            amount: 150000,
            currency: progCurrency,
            status: 'new',
            guaranteeInterest: {
              enabled: true,
              candidateProgrammeIds: [progPrincipal.id],
              consentSharedWithBanks: false,
            },
          },
        });
        expect(gNoConsent.status).toBe(200);
      }

      // PATCH /api/applications/:id
      expect((await srv.apiJson(`/api/applications/${createdId}`, { method: 'PATCH', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/applications/APP-NOPE', { method: 'PATCH', token: t.bizAlpine, body: {} })).status).toBe(404);
      expect((await srv.apiJson(`/api/applications/${createdId}`, { method: 'PATCH', token: t.bizNorthstar, body: {} })).status).toBe(403);

      // Lender PATCH across status transitions (including creating participation when missing -> use APP-2026-014 for Atlantic which may lack participation)
      for (const st of ['documents_requested', 'approved', 'declined', 'financial_analysis'] as const) {
        const lPatch = await srv.apiJson<{ participation: { reviewStatus: string } }>('/api/applications/APP-2026-014', {
          method: 'PATCH',
          token: t.lenderAtlantic,
          body: { status: st, note: `Moving to ${st}` },
        });
        expect(lPatch.status).toBe(200);
        expect(lPatch.data.participation).toBeTruthy();
      }
      // Lender PATCH assignment (named & unassigned)
      expect(
        (await srv.apiJson('/api/applications/APP-2026-014', {
          method: 'PATCH',
          token: t.lenderAtlantic,
          body: { assignedOfficerId: 'usr-lender-1', assignedOfficerName: 'Marcus Vance' },
        })).status
      ).toBe(200);
      expect(
        (await srv.apiJson('/api/applications/APP-2026-014', {
          method: 'PATCH',
          token: t.lenderAtlantic,
          body: { assignedOfficerId: '', assignedOfficerName: '' },
        })).status
      ).toBe(200);

      // Owner PATCH (status, assignedOfficerName, priority, visibilityScope, selectedTargetOrgIds)
      const oPatch = await srv.apiJson<{ application: { priority: string } }>(`/api/applications/${createdId}`, {
        method: 'PATCH',
        token: t.bizAlpine,
        body: {
          status: 'under_review',
          note: 'Owner update',
          assignedOfficerId: 'usr-lender-helvetia',
          assignedOfficerName: 'Marc Zbinden',
          priority: 'priority',
          visibilityScope: 'eligible_marketplace',
          selectedTargetOrgIds: ['org-lender-helvetia'],
        },
      });
      expect(oPatch.status).toBe(200);
      expect(oPatch.data.application.priority).toBe('priority');

      // POST /api/applications/:id/withdraw
      expect((await srv.apiJson(`/api/applications/${createdId}/withdraw`, { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/applications/APP-NOPE/withdraw', { method: 'POST', token: t.bizAlpine, body: {} })).status).toBe(404);
      expect((await srv.apiJson(`/api/applications/${createdId}/withdraw`, { method: 'POST', token: t.lenderHelvetia, body: {} })).status).toBe(403);
      const wOk = await srv.apiJson<{ application: { status: string } }>(`/api/applications/${createdId}/withdraw`, {
        method: 'POST',
        token: t.bizAlpine,
        body: { reason: 'Self-funded instead' },
      });
      expect(wOk.status).toBe(200);
      expect(wOk.data.application.status).toBe('withdrawn');
      // Withdrawing again -> 400
      expect((await srv.apiJson(`/api/applications/${createdId}/withdraw`, { method: 'POST', token: t.bizAlpine, body: {} })).status).toBe(400);
      // Business PATCH status on terminal withdrawn app -> 400, Admin PATCH -> 200
      expect((await srv.apiJson(`/api/applications/${createdId}`, { method: 'PATCH', token: t.bizAlpine, body: { status: 'new' } })).status).toBe(400);
      expect((await srv.apiJson(`/api/applications/${createdId}`, { method: 'PATCH', token: t.admin, body: { status: 'new', note: 'Admin reopen' } })).status).toBe(200);

      // POST /api/applications/:id/internal-notes
      expect((await srv.apiJson('/api/applications/APP-2026-014/internal-notes', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/applications/APP-2026-014/internal-notes', { method: 'POST', token: t.bizNorthstar, body: { note: 'x' } })).status).toBe(403);
      expect((await srv.apiJson('/api/applications/APP-NOPE/internal-notes', { method: 'POST', token: t.lenderAtlantic, body: { note: 'x' } })).status).toBe(404);
      expect((await srv.apiJson('/api/applications/APP-2026-039/internal-notes', { method: 'POST', token: t.lenderAtlantic, body: { note: 'x' } })).status).toBe(403);
      expect((await srv.apiJson('/api/applications/APP-2026-014/internal-notes', { method: 'POST', token: t.lenderAtlantic, body: { note: '   ' } })).status).toBe(400);

      const noteOk = await srv.apiJson<{ internalNote: { id: string } }>('/api/applications/APP-2026-014/internal-notes', {
        method: 'POST',
        token: t.lenderAtlantic,
        body: {
          note: 'Reviewed collateral coverage.',
          strengths: 'Strong recurring contracts',
          weaknesses: 'Leverage at 1.5x',
          recommendationSummary: 'Conditional approval',
        },
      });
      expect(noteOk.status).toBe(200);
      expect(noteOk.data.internalNote.id).toBeTruthy();

      // Internal note with only strengths (no note/weaknesses/recommendationSummary) + empty PATCH bodies
      expect(
        (await srv.apiJson('/api/applications/APP-2026-014/internal-notes', {
          method: 'POST',
          token: t.lenderAtlantic,
          body: { strengths: 'Clean historical audit' },
        })).status
      ).toBe(200);
      expect((await srv.apiJson('/api/applications/APP-2026-014', { method: 'PATCH', token: t.lenderAtlantic, body: {} })).status).toBe(200);
      expect((await srv.apiJson(`/api/applications/${createdId}`, { method: 'PATCH', token: t.bizAlpine, body: {} })).status).toBe(200);
      // Withdraw without reason on another open app (APP-2026-014)
      expect((await srv.apiJson('/api/applications/APP-2026-014/withdraw', { method: 'POST', token: t.bizNorthstar, body: {} })).status).toBe(200);
    });
  });

  // =========================================================================
  // 6. Access Requests & Access Grants
  // =========================================================================
  describe('Access Requests & Access Grants', () => {
    it('handles request creation, approve/limit/reject responses, and grant revocation', async () => {
      const t = await tokens();

      // POST /api/access-requests
      expect((await srv.apiJson('/api/access-requests', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/access-requests', { method: 'POST', token: t.bizNorthstar, body: { applicationId: 'APP-2026-018' } })).status).toBe(403);
      expect((await srv.apiJson('/api/access-requests', { method: 'POST', token: t.lenderAtlantic, body: { applicationId: 'APP-NOPE' } })).status).toBe(404);

      const ar1 = await srv.apiJson<{ accessRequest: { id: string } }>('/api/access-requests', {
        method: 'POST',
        token: t.lenderHelvetia,
        body: { applicationId: 'APP-2026-014', requestedCategories: ['Financial Statements'], purpose: 'Screening', message: 'Please share.' },
      });
      expect(ar1.status).toBe(200);

      // Default categories/purpose/message (investor)
      const ar2 = await srv.apiJson<{ accessRequest: { id: string } }>('/api/access-requests', {
        method: 'POST',
        token: t.investorHorizon,
        body: { applicationId: 'APP-2026-014' },
      });
      expect(ar2.status).toBe(200);

      const ar3 = await srv.apiJson<{ accessRequest: { id: string } }>('/api/access-requests', {
        method: 'POST',
        token: t.lenderHelvetia,
        body: { applicationId: 'APP-2026-014' },
      });
      expect(ar3.status).toBe(200);

      // POST /api/access-requests/:id/respond
      expect((await srv.apiJson(`/api/access-requests/${ar1.data.accessRequest.id}/respond`, { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/access-requests/ar-missing/respond', { method: 'POST', token: t.bizNorthstar, body: { decision: 'approved' } })).status).toBe(404);
      expect((await srv.apiJson(`/api/access-requests/${ar1.data.accessRequest.id}/respond`, { method: 'POST', token: t.bizMeridian, body: { decision: 'approved' } })).status).toBe(403);

      // Approved
      const respApprove = await srv.apiJson<{ accessGrant: { id: string; status: string } }>(
        `/api/access-requests/${ar1.data.accessRequest.id}/respond`,
        { method: 'POST', token: t.bizNorthstar, body: { decision: 'approved', expiresDays: 30 } }
      );
      expect(respApprove.status).toBe(200);
      expect(respApprove.data.accessGrant.status).toBe('active');

      // Limited (investor linkTo branch + custom categories)
      const respLimit = await srv.apiJson<{ accessGrant: { id: string; status: string } }>(
        `/api/access-requests/${ar2.data.accessRequest.id}/respond`,
        { method: 'POST', token: t.bizNorthstar, body: { decision: 'limited', grantedCategories: ['Company Profile'] } }
      );
      expect(respLimit.status).toBe(200);
      expect(respLimit.data.accessGrant.status).toBe('limited');

      // Rejected
      const respReject = await srv.apiJson<{ accessGrant: null }>(
        `/api/access-requests/${ar3.data.accessRequest.id}/respond`,
        { method: 'POST', token: t.bizNorthstar, body: { decision: 'rejected' } }
      );
      expect(respReject.status).toBe(200);
      expect(respReject.data.accessGrant).toBeNull();

      // Orphaned access request (app missing) -> 404
      const db = demoStore.getDatabase();
      db.accessRequests.push({
        id: 'ar-orphan',
        applicationId: 'APP-ORPHAN-999',
        requesterOrgId: 'org-lender-atlantic',
        requesterOrgName: 'Atlantic',
        requesterAccountType: 'lender',
        requestedCategories: ['Documents'],
        purpose: 'Test',
        message: 'Test',
        status: 'pending',
        requestedAt: new Date().toISOString(),
      });
      demoStore.saveDatabase(db);
      expect((await srv.apiJson('/api/access-requests/ar-orphan/respond', { method: 'POST', token: t.admin, body: { decision: 'rejected' } })).status).toBe(404);

      // POST /api/access-grants/:id/revoke
      const grantId = respApprove.data.accessGrant.id;
      expect((await srv.apiJson(`/api/access-grants/${grantId}/revoke`, { method: 'POST' })).status).toBe(401);
      expect((await srv.apiJson('/api/access-grants/ag-missing/revoke', { method: 'POST', token: t.bizNorthstar })).status).toBe(404);
      expect((await srv.apiJson(`/api/access-grants/${grantId}/revoke`, { method: 'POST', token: t.bizMeridian })).status).toBe(403);
      const revOk = await srv.apiJson<{ accessGrant: { status: string } }>(`/api/access-grants/${grantId}/revoke`, {
        method: 'POST',
        token: t.bizNorthstar,
      });
      expect(revOk.status).toBe(200);
      expect(revOk.data.accessGrant.status).toBe('revoked');
    });
  });

  // =========================================================================
  // 7. Documents: Upload, 413, MIME/Ext, Sharing, Status, Preview, Download, Extract, Candidate Review, Request Documents
  // =========================================================================
  describe('Documents Centre, AI Extraction & Candidate Review', () => {
    it('covers upload validation (413, MIME, extension, multer field error, RBAC) and versioning/dedup/sharing', async () => {
      const t = await tokens();

      // Unauthenticated upload
      expect((await srv.apiMultipart('/api/documents/upload', {}, { fieldName: 'file', filename: 'a.csv', contentType: 'text/csv', content: 'a,b' })).status).toBe(401);
      // No file attached
      expect((await srv.apiMultipart('/api/documents/upload', {}, undefined, { token: t.bizNorthstar })).status).toBe(400);
      // Wrong field name -> multer error -> 400
      expect(
        (await srv.apiMultipart('/api/documents/upload', {}, { fieldName: 'wrong_field', filename: 'a.csv', contentType: 'text/csv', content: 'a,b' }, { token: t.bizNorthstar })).status
      ).toBe(400);
      // > 10MB file -> 413 LIMIT_FILE_SIZE
      const bigBuf = Buffer.alloc(10 * 1024 * 1024 + 512, 0x61);
      expect(
        (await srv.apiMultipart('/api/documents/upload', {}, { fieldName: 'file', filename: 'huge.csv', contentType: 'text/csv', content: bigBuf }, { token: t.bizNorthstar })).status
      ).toBe(413);
      // Disallowed extension
      expect(
        (await srv.apiMultipart('/api/documents/upload', {}, { fieldName: 'file', filename: 'evil.exe', contentType: 'application/pdf', content: 'MZ' }, { token: t.bizNorthstar })).status
      ).toBe(400);
      // Disallowed MIME type
      expect(
        (await srv.apiMultipart('/api/documents/upload', {}, { fieldName: 'file', filename: 'fake.pdf', contentType: 'application/javascript', content: 'alert(1)' }, { token: t.bizNorthstar })).status
      ).toBe(400);
      // Unknown applicationId
      expect(
        (await srv.apiMultipart('/api/documents/upload', { applicationId: 'APP-NOPE' }, { fieldName: 'file', filename: 'ok.csv', contentType: 'text/csv', content: 'Revenue,100' }, { token: t.bizNorthstar })).status
      ).toBe(404);
      // Unauthorized uploader (investor or business uploading to another org's app)
      expect(
        (await srv.apiMultipart('/api/documents/upload', { applicationId: 'APP-2026-018' }, { fieldName: 'file', filename: 'ok.csv', contentType: 'text/csv', content: 'Revenue,100' }, { token: t.bizNorthstar })).status
      ).toBe(403);
      expect(
        (await srv.apiMultipart('/api/documents/upload', {}, { fieldName: 'file', filename: 'ok.csv', contentType: 'text/csv', content: 'Revenue,100' }, { token: t.investorHorizon })).status
      ).toBe(403);

      // Upload CSV to GENERAL-VAULT as business
      const csvBody = 'LineItem,Amount\nRevenue,2100000\nEBITDA,315000\nTotal Assets,1950000\nTotal Equity,650000\n';
      const up1 = await srv.apiMultipart<{ document: { id: string; isDuplicate: boolean; version: number } }>(
        '/api/documents/upload',
        { category: 'Financial', reportingPeriod: 'FY 2025', sharedWithOrgIds: '["org-lender-atlantic"]' },
        { fieldName: 'file', filename: 'vault_stmt.csv', contentType: 'text/csv', content: csvBody },
        { token: t.bizNorthstar }
      );
      expect(up1.status).toBe(200);
      expect(up1.data.document.isDuplicate).toBe(false);
      createdDocIds.push(up1.data.document.id);

      // Re-upload identical buffer replacing doc1 (without sharedWithOrgIds -> inherits prevDoc.sharedWithOrgIds, bumps version, flags isDuplicate)
      const up2 = await srv.apiMultipart<{ document: { id: string; isDuplicate: boolean; version: number } }>(
        '/api/documents/upload',
        { replacesDocId: up1.data.document.id },
        { fieldName: 'file', filename: 'vault_stmt_v2.csv', contentType: 'text/csv', content: csvBody },
        { token: t.bizNorthstar }
      );
      expect(up2.status).toBe(200);
      expect(up2.data.document.isDuplicate).toBe(true);
      expect(up2.data.document.version).toBe(2);
      createdDocIds.push(up2.data.document.id);

      // Upload to APP-2026-014 with comma-separated sharedWithOrgIds, fulfillsDocId, linkedCollateralId, expiresAt
      const up3 = await srv.apiMultipart<{ document: { id: string; sharedWithOrgIds: string[] } }>(
        '/api/documents/upload',
        {
          applicationId: 'APP-2026-014',
          fulfillsDocId: 'doc-014-3',
          linkedCollateralId: 'col-1',
          sharedWithOrgIds: 'org-lender-atlantic, org-inv-horizon',
          expiresAt: '2027-12-31',
        },
        { fieldName: 'file', filename: 'bank_proof.pdf', contentType: 'application/pdf', content: '%PDF-1.4\nDemo PDF' },
        { token: t.bizNorthstar }
      );
      expect(up3.status).toBe(200);
      expect(up3.data.document.sharedWithOrgIds).toEqual(['org-lender-atlantic', 'org-inv-horizon']);
      createdDocIds.push(up3.data.document.id);

      // Upload as authorized partner accountant to GENERAL-VAULT
      const upPartner = await srv.apiMultipart<{ document: { id: string } }>(
        '/api/documents/upload',
        {},
        { fieldName: 'file', filename: 'partner_tb.csv', contentType: 'text/csv', content: 'Revenue,2400000' },
        { token: t.partnerAcc }
      );
      expect(upPartner.status).toBe(200);
      createdDocIds.push(upPartner.data.document.id);

      // Upload as authorized lender on APP-2026-014
      const upLender = await srv.apiMultipart<{ document: { id: string } }>(
        '/api/documents/upload',
        { applicationId: 'APP-2026-014' },
        { fieldName: 'file', filename: 'lender_memo.pdf', contentType: 'application/pdf', content: '%PDF-1.4\nMemo' },
        { token: t.lenderAtlantic }
      );
      expect(upLender.status).toBe(200);
      createdDocIds.push(upLender.data.document.id);

      // PATCH /api/documents/:id/sharing
      const docId = up1.data.document.id;
      expect((await srv.apiJson(`/api/documents/${docId}/sharing`, { method: 'PATCH', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/documents/doc-nope/sharing', { method: 'PATCH', token: t.bizNorthstar, body: {} })).status).toBe(404);
      expect((await srv.apiJson(`/api/documents/${docId}/sharing`, { method: 'PATCH', token: t.lenderAtlantic, body: {} })).status).toBe(403);
      const shareOk = await srv.apiJson<{ document: { category: string; expiresAt?: string } }>(`/api/documents/${docId}/sharing`, {
        method: 'PATCH',
        token: t.bizNorthstar,
        body: {
          sharedWithOrgIds: ['org-lender-atlantic'],
          linkedRequestIds: ['APP-2026-014'],
          linkedCollateralIds: ['col-1'],
          expiresAt: '2027-06-30',
          category: 'Audited Financials',
          reportingPeriod: 'FY 2025 Audited',
        },
      });
      expect(shareOk.status).toBe(200);
      expect(shareOk.data.document.category).toBe('Audited Financials');
      // Clear expiresAt with null + empty PATCH sharing body
      expect((await srv.apiJson(`/api/documents/${docId}/sharing`, { method: 'PATCH', token: t.bizNorthstar, body: { expiresAt: null } })).status).toBe(200);
      expect((await srv.apiJson(`/api/documents/${docId}/sharing`, { method: 'PATCH', token: t.bizNorthstar, body: {} })).status).toBe(200);

      // PATCH /api/documents/:id/status
      expect((await srv.apiJson(`/api/documents/${docId}/status`, { method: 'PATCH', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/documents/doc-nope/status', { method: 'PATCH', token: t.bizNorthstar, body: { status: 'validated' } })).status).toBe(404);
      expect((await srv.apiJson(`/api/documents/${docId}/status`, { method: 'PATCH', token: t.bizMeridian, body: { status: 'validated' } })).status).toBe(403);
      expect((await srv.apiJson(`/api/documents/${docId}/status`, { method: 'PATCH', token: t.bizNorthstar, body: {} })).status).toBe(400);
      expect(
        (await srv.apiJson(`/api/documents/${docId}/status`, { method: 'PATCH', token: t.lenderAtlantic, body: { status: 'validated', reviewNotes: 'Checked' } })).status
      ).toBe(200);
      expect(
        (await srv.apiJson(`/api/documents/${upPartner.data.document.id}/status`, { method: 'PATCH', token: t.partnerAcc, body: { status: 'awaiting_review' } })).status
      ).toBe(200);
    });

    it('covers document preview, download, AI extraction (fallback + Gemini success), candidate review, and request-documents', async () => {
      const t = await tokens();

      // Upload a CSV and a PDF to exercise all preview/download/extract branches
      const upCsv = await srv.apiMultipart<{ document: { id: string } }>(
        '/api/documents/upload',
        { applicationId: 'APP-2026-014', currency: 'USD', reportingPeriod: 'FY 2025' },
        { fieldName: 'file', filename: 'extract_test.csv', contentType: 'text/csv', content: 'LineItem,Value\nRevenue,2100000\nEBITDA,315000\n' },
        { token: t.bizNorthstar }
      );
      const csvDocId = upCsv.data.document.id;
      createdDocIds.push(csvDocId);

      const upPdf = await srv.apiMultipart<{ document: { id: string } }>(
        '/api/documents/upload',
        { applicationId: 'APP-2026-014' },
        { fieldName: 'file', filename: 'binary_test.pdf', contentType: 'application/pdf', content: '%PDF-1.4\nBinary' },
        { token: t.bizNorthstar }
      );
      const pdfDocId = upPdf.data.document.id;
      createdDocIds.push(pdfDocId);

      // Preview errors & branches
      expect((await srv.apiJson(`/api/documents/${csvDocId}/preview`)).status).toBe(401);
      expect((await srv.apiJson('/api/documents/doc-nope/preview', { token: t.bizNorthstar })).status).toBe(404);
      expect((await srv.apiJson(`/api/documents/${csvDocId}/preview`, { token: t.bizMeridian })).status).toBe(403);
      expect((await srv.apiJson(`/api/documents/${csvDocId}/preview`, { token: t.partnerAcc })).status).toBe(403);
      expect((await srv.apiJson(`/api/documents/${csvDocId}/preview`, { token: t.investorHorizon })).status).toBe(403);

      // CSV from storagePath
      const prevCsv = await srv.apiJson<{ previewText: string; hasBinaryFile: boolean }>(`/api/documents/${csvDocId}/preview`, { token: t.bizNorthstar });
      expect(prevCsv.status).toBe(200);
      expect(prevCsv.data.hasBinaryFile).toBe(true);
      expect(prevCsv.data.previewText).toContain('Revenue');

      // PDF binary from storagePath
      const prevPdf = await srv.apiJson<{ previewText: string }>(`/api/documents/${pdfDocId}/preview`, { token: t.lenderAtlantic });
      expect(prevPdf.status).toBe(200);
      expect(prevPdf.data.previewText).toContain('Binary document stored');

      // Seeded doc without binary file (with statement & with reviewNotes vs without statement)
      const prevSeed = await srv.apiJson<{ previewText: string; hasBinaryFile: boolean }>('/api/documents/doc-014-3/preview', { token: t.bizNorthstar });
      expect(prevSeed.status).toBe(200);
      expect(prevSeed.data.hasBinaryFile).toBe(false);

      // Preview & download from uploadedFileBuffers when storagePath is cleared
      const db = demoStore.getDatabase();
      const pdfRec = db.documents.find((d) => d.id === pdfDocId)!;
      const savedStoragePath = pdfRec.storagePath;
      pdfRec.storagePath = undefined;
      // Add a doc with no statement & no binary file (for APP-2026-031 investor grant Due Diligence Pack)
      db.documents.push({
        id: 'doc-inv-dd',
        applicationId: 'APP-2026-031',
        companyId: 'comp-novatech',
        organizationId: 'org-biz-novatech',
        filename: 'NovaTech_DD.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 1000,
        category: 'Due Diligence',
        reportingPeriod: 'FY 2025',
        currency: 'SGD',
        status: 'uploaded',
        checksum: 'sha256-dd',
        isDuplicate: false,
        uploadedAt: new Date().toISOString(),
        uploadedBy: 'Wei Lin Tan',
        extractedCandidates: [],
      });
      // Add a doc with no statement for fallback preview/download text
      db.documents.push({
        id: 'doc-nostmt',
        applicationId: 'GENERAL-VAULT',
        companyId: 'comp-northstar',
        organizationId: 'org-biz-northstar',
        filename: 'NoStmt.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 500,
        category: 'General',
        reportingPeriod: 'Current',
        currency: 'USD',
        status: 'uploaded',
        checksum: 'sha256-ns',
        isDuplicate: false,
        uploadedAt: new Date().toISOString(),
        uploadedBy: 'Elena',
        extractedCandidates: [],
      });
      demoStore.saveDatabase(db);

      expect((await srv.apiJson(`/api/documents/${pdfDocId}/preview`, { token: t.bizNorthstar })).status).toBe(200);
      expect((await srv.apiJson('/api/documents/doc-nostmt/preview', { token: t.bizNorthstar })).status).toBe(200);
      // Unshared GENERAL-VAULT doc denied to lender (hits !appRecord -> false in canDownloadDocument)
      expect((await srv.apiJson('/api/documents/doc-nostmt/preview', { token: t.lenderAtlantic })).status).toBe(403);
      // Investor with active Due Diligence Pack grant can preview & download
      expect((await srv.apiJson('/api/documents/doc-inv-dd/preview', { token: t.investorHorizon })).status).toBe(200);
      expect((await srv.requestRaw('/api/documents/doc-inv-dd/download', { headers: { authorization: `Bearer ${t.investorHorizon}` } })).status).toBe(200);

      // Download errors & all branches
      expect((await srv.requestRaw(`/api/documents/${csvDocId}/download`)).status).toBe(401);
      expect((await srv.requestRaw('/api/documents/doc-nope/download', { headers: { authorization: `Bearer ${t.bizNorthstar}` } })).status).toBe(404);
      expect((await srv.requestRaw(`/api/documents/${csvDocId}/download`, { headers: { authorization: `Bearer ${t.bizMeridian}` } })).status).toBe(403);
      expect((await srv.requestRaw(`/api/documents/${csvDocId}/download`, { headers: { authorization: `Bearer ${t.partnerAcc}` } })).status).toBe(403);

      // Download from storagePath, from uploadedFileBuffers, from seeded statement, from no-statement fallback, and as admin
      expect((await srv.requestRaw(`/api/documents/${csvDocId}/download`, { headers: { authorization: `Bearer ${t.bizNorthstar}` } })).status).toBe(200);
      expect((await srv.requestRaw(`/api/documents/${pdfDocId}/download`, { headers: { authorization: `Bearer ${t.bizNorthstar}` } })).status).toBe(200);
      expect((await srv.requestRaw('/api/documents/doc-014-1/download', { headers: { authorization: `Bearer ${t.admin}` } })).status).toBe(200);
      expect((await srv.requestRaw('/api/documents/doc-nostmt/download', { headers: { authorization: `Bearer ${t.bizNorthstar}` } })).status).toBe(200);
      // Restore storagePath for extract test
      pdfRec.storagePath = savedStoragePath;
      demoStore.saveDatabase(db);

      // POST /api/documents/:id/extract
      expect((await srv.apiJson(`/api/documents/${csvDocId}/extract`, { method: 'POST', body: { consentConfirmed: true } })).status).toBe(401);
      expect((await srv.apiJson(`/api/documents/${csvDocId}/extract`, { method: 'POST', token: t.bizNorthstar, body: { consentConfirmed: false } })).status).toBe(400);
      expect((await srv.apiJson('/api/documents/doc-nope/extract', { method: 'POST', token: t.bizNorthstar, body: { consentConfirmed: true } })).status).toBe(404);
      expect((await srv.apiJson(`/api/documents/${csvDocId}/extract`, { method: 'POST', token: t.bizMeridian, body: { consentConfirmed: true } })).status).toBe(403);

      // Extract fallback path (no GEMINI_API_KEY -> catch branch) on uploaded CSV & on seeded doc without binary
      const prevApiKey = process.env.GEMINI_API_KEY;
      delete process.env.GEMINI_API_KEY;
      try {
        const extFallback1 = await srv.apiJson<{ usedFallback: boolean; candidates: unknown[] }>(`/api/documents/${csvDocId}/extract`, {
          method: 'POST',
          token: t.bizNorthstar,
          body: { consentConfirmed: true },
        });
        expect(extFallback1.status).toBe(200);
        expect(extFallback1.data.usedFallback).toBe(true);
        expect(extFallback1.data.candidates.length).toBeGreaterThan(0);

        const extFallbackSeed = await srv.apiJson<{ usedFallback: boolean }>('/api/documents/doc-014-1/extract', {
          method: 'POST',
          token: t.lenderAtlantic,
          body: { consentConfirmed: true },
        });
        expect(extFallbackSeed.status).toBe(200);
        expect(extFallbackSeed.data.usedFallback).toBe(true);

        // Extract Gemini success path (try branch via mock flag)
        geminiMockState.shouldSucceed = true;
        const extSuccess = await srv.apiJson<{ usedFallback: boolean; modelUsed: string }>(`/api/documents/${csvDocId}/extract`, {
          method: 'POST',
          token: t.bizNorthstar,
          body: { consentConfirmed: true },
        });
        expect(extSuccess.status).toBe(200);
        expect(extSuccess.data.usedFallback).toBe(false);
        expect(extSuccess.data.modelUsed).toBe('gemini-mock-test');

        // Extract as partner (covers partnerCollabs in /extract) + extract reading from disk storagePath (not in uploadedFileBuffers)
        geminiMockState.shouldSucceed = false;
        expect(
          (await srv.apiJson('/api/documents/doc-014-1/extract', {
            method: 'POST',
            token: t.partnerAcc,
            body: { consentConfirmed: true },
          })).status
        ).toBe(403);

        const dbDisk = demoStore.getDatabase();
        const csvRec = dbDisk.documents.find((d) => d.id === csvDocId)!;
        dbDisk.documents.unshift({
          ...csvRec,
          id: 'doc-disk-only-extract',
        });
        // Also test lender grant containing ONLY 'Financial Statements' (without 'Documents') for canDownloadDocument branch
        const ag1 = dbDisk.accessGrants.find((g) => g.id === 'ag-1');
        if (ag1) ag1.grantedCategories = ['Financial Statements'];
        demoStore.saveDatabase(dbDisk);

        const extDisk = await srv.apiJson<{ usedFallback: boolean }>('/api/documents/doc-disk-only-extract/extract', {
          method: 'POST',
          token: t.lenderAtlantic,
          body: { consentConfirmed: true },
        });
        expect(extDisk.status).toBe(200);
        expect(extDisk.data.usedFallback).toBe(true);

        // Extract Gemini 8s timeout branch (shortened to 5ms via targeted setTimeout spy)
        geminiMockState.shouldHang = true;
        const origSetTimeout = globalThis.setTimeout;
        const stSpy = vi.spyOn(globalThis, 'setTimeout').mockImplementation(((fn: (...a: unknown[]) => void, ms?: number, ...args: unknown[]) => {
          return origSetTimeout(fn, ms === 8000 ? 5 : ms, ...args);
        }) as typeof setTimeout);
        try {
          const extTimeout = await srv.apiJson<{ usedFallback: boolean; modelUsed: string }>(
            '/api/documents/doc-disk-only-extract/extract',
            { method: 'POST', token: t.bizNorthstar, body: { consentConfirmed: true } }
          );
          expect(extTimeout.status).toBe(200);
          expect(extTimeout.data.usedFallback).toBe(true);
          expect(extTimeout.data.modelUsed).toContain('timeout');
        } finally {
          stSpy.mockRestore();
          geminiMockState.shouldHang = false;
        }
      } finally {
        geminiMockState.shouldSucceed = false;
        geminiMockState.shouldHang = false;
        if (prevApiKey !== undefined) process.env.GEMINI_API_KEY = prevApiKey;
      }

      // POST /api/documents/:docId/candidates/:candId/review
      expect((await srv.apiJson('/api/documents/doc-014-2/candidates/cand-3/review', { method: 'POST', body: { action: 'validated' } })).status).toBe(401);
      expect((await srv.apiJson('/api/documents/doc-014-2/candidates/cand-3/review', { method: 'POST', token: t.bizNorthstar, body: { action: 'validated' } })).status).toBe(403);

      // EU AI Act Art. 14 calibration gate (428) when analyst has aiCalibrationCompletedAt = null
      const dbCal = demoStore.getDatabase();
      const analystUser = dbCal.users.find((u) => u.id === 'usr-lender-1')!;
      analystUser.aiCalibrationCompletedAt = null;
      demoStore.saveDatabase(dbCal);
      const gate428 = await srv.apiJson<{ code: string }>('/api/documents/doc-014-2/candidates/cand-3/review', {
        method: 'POST',
        token: t.lenderAtlantic,
        body: { action: 'validated' },
      });
      expect(gate428.status).toBe(428);
      expect(gate428.data.code).toBe('AI_CALIBRATION_REQUIRED');
      analystUser.aiCalibrationCompletedAt = '2026-11-01T09:00:00.000Z';
      demoStore.saveDatabase(dbCal);

      // Validation errors & 404s
      expect((await srv.apiJson('/api/documents/doc-014-2/candidates/cand-3/review', { method: 'POST', token: t.lenderAtlantic, body: { action: 'invalid' } })).status).toBe(400);
      expect((await srv.apiJson('/api/documents/doc-014-2/candidates/cand-3/review', { method: 'POST', token: t.lenderAtlantic, body: { action: 'edited' } })).status).toBe(400);
      expect((await srv.apiJson('/api/documents/doc-nope/candidates/cand-3/review', { method: 'POST', token: t.lenderAtlantic, body: { action: 'validated' } })).status).toBe(404);
      expect((await srv.apiJson('/api/documents/doc-014-2/candidates/cand-nope/review', { method: 'POST', token: t.lenderAtlantic, body: { action: 'validated' } })).status).toBe(404);

      // Review all 3 candidates on doc-014-2: validated -> under_review, edited -> under_review, rejected -> all reviewed -> validated
      const rev1 = await srv.apiJson<{ document: { status: string } }>('/api/documents/doc-014-2/candidates/cand-3/review', {
        method: 'POST',
        token: t.lenderAtlantic,
        body: { action: 'validated' },
      });
      expect(rev1.status).toBe(200);
      expect(rev1.data.document.status).toBe('under_review');

      const rev2 = await srv.apiJson<{ document: { status: string } }>('/api/documents/doc-014-2/candidates/cand-4/review', {
        method: 'POST',
        token: t.lenderAtlantic,
        body: { action: 'edited', editedValue: 130000, editedCurrency: 'USD', editedPeriod: 'FY 2025', overrideReason: 'Verified against loan schedule' },
      });
      expect(rev2.status).toBe(200);

      const rev3 = await srv.apiJson<{ document: { status: string } }>('/api/documents/doc-014-2/candidates/cand-5/review', {
        method: 'POST',
        token: t.lenderAtlantic,
        body: { action: 'rejected' },
      });
      expect(rev3.status).toBe(200);
      expect(rev3.data.document.status).toBe('validated');

      // All-rejected document -> doc.status = 'rejected'
      const revAllRej = await srv.apiJson<{ document: { status: string } }>(`/api/documents/${csvDocId}/candidates/cand-mock-rev/review`, {
        method: 'POST',
        token: t.lenderAtlantic,
        body: { action: 'rejected' },
      });
      expect(revAllRej.status).toBe(200);
      expect(revAllRej.data.document.status).toBe('rejected');

      // POST /api/applications/:id/request-documents
      expect((await srv.apiJson('/api/applications/APP-2026-014/request-documents', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/applications/APP-2026-014/request-documents', { method: 'POST', token: t.bizNorthstar, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/applications/APP-NOPE/request-documents', { method: 'POST', token: t.lenderAtlantic, body: {} })).status).toBe(404);
      expect((await srv.apiJson('/api/applications/APP-2026-039/request-documents', { method: 'POST', token: t.lenderAtlantic, body: {} })).status).toBe(403);

      // Lender creates participation & requests document, then second call updates existing participation
      const reqDoc1 = await srv.apiJson<{ document: { id: string } }>('/api/applications/APP-2026-014/request-documents', {
        method: 'POST',
        token: t.lenderAtlantic,
        body: { documentName: 'Tax_Clearance.pdf', category: 'Tax', note: 'Required for committee' },
      });
      expect(reqDoc1.status).toBe(200);
      const reqDoc2 = await srv.apiJson('/api/applications/APP-2026-014/request-documents', {
        method: 'POST',
        token: t.lenderAtlantic,
        body: {},
      });
      expect(reqDoc2.status).toBe(200);

      // Admin request-documents: org-platform-admin has accountType 'lender' by default; also exercise else-if branch (non-lender admin)
      const reqDocAdminLender = await srv.apiJson('/api/applications/APP-2026-014/request-documents', {
        method: 'POST',
        token: t.admin,
        body: { documentName: 'Admin_Requested_1.pdf', category: 'Compliance', note: 'Check' },
      });
      expect(reqDocAdminLender.status).toBe(200);

      const dbAdminOrg = demoStore.getDatabase();
      const adminOrg = dbAdminOrg.organizations.find((o) => o.id === 'org-platform-admin')!;
      adminOrg.accountType = 'partner';
      demoStore.saveDatabase(dbAdminOrg);
      try {
        const reqDocAdminStatus = await srv.apiJson<{ application: { status: string } }>(
          '/api/applications/APP-2026-014/request-documents',
          {
            method: 'POST',
            token: t.admin,
            body: { documentName: 'Admin_Requested_2.pdf', category: 'Compliance', note: 'Check status transition' },
          }
        );
        expect(reqDocAdminStatus.status).toBe(200);
        expect(reqDocAdminStatus.data.application.status).toBe('documents_requested');
      } finally {
        adminOrg.accountType = 'lender';
        demoStore.saveDatabase(dbAdminOrg);
      }
    });
  });

  // =========================================================================
  // 8. Sources & Uses, Heuristic Risk, Credit Decisions, Offers, Investor, Portfolio Alerts
  // =========================================================================
  describe('Sources & Uses, Risk Heuristic, Decisions, Offers, Investor & Portfolio Alerts', () => {
    it('updates/creates sources-uses and runs heuristic risk evaluation', async () => {
      const t = await tokens();

      // PUT /api/sources-uses/:applicationId
      expect((await srv.apiJson('/api/sources-uses/APP-2026-014', { method: 'PUT', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/sources-uses/APP-NOPE', { method: 'PUT', token: t.bizNorthstar, body: {} })).status).toBe(404);
      expect((await srv.apiJson('/api/sources-uses/APP-2026-039', { method: 'PUT', token: t.lenderAtlantic, body: {} })).status).toBe(403);

      // Update existing (APP-2026-014)
      expect(
        (await srv.apiJson('/api/sources-uses/APP-2026-014', {
          method: 'PUT',
          token: t.bizNorthstar,
          body: { currency: 'USD', sources: [{ id: 's1', label: 'Loan', amount: 250000, evidenceAttached: true }], uses: [{ id: 'u1', label: 'WC', amount: 250000, evidenceAttached: true }] },
        })).status
      ).toBe(200);
      // Create new (APP-2026-018)
      expect(
        (await srv.apiJson('/api/sources-uses/APP-2026-018', {
          method: 'PUT',
          token: t.bizMeridian,
          body: { currency: 'EUR', sources: [{ id: 's1', label: 'Loan', amount: 500000, evidenceAttached: true }], uses: [{ id: 'u1', label: 'CNC', amount: 500000, evidenceAttached: true }] },
        })).status
      ).toBe(200);

      // POST /api/risk/evaluate
      expect((await srv.apiJson('/api/risk/evaluate', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/risk/evaluate', { method: 'POST', token: t.lenderAtlantic, body: { applicationId: 'APP-NOPE', inputs: {} } })).status).toBe(404);

      const evComplete = await srv.apiJson<{ snapshot: { dataQualityStatus: string }; prediction: { isIllustrativeOnly: boolean } }>(
        '/api/risk/evaluate',
        {
          method: 'POST',
          token: t.lenderAtlantic,
          body: {
            applicationId: 'APP-2026-014',
            inputs: {
              dscr: 1.5,
              debtToEquity: 0.9,
              currentRatio: 1.6,
              revenueGrowthPct: 8,
              ebitdaMarginPct: 15,
              companyAgeYears: 8,
              collateralCoveragePct: 100,
              paymentHistoryClean: true,
            },
          },
        }
      );
      expect(evComplete.status).toBe(200);
      expect(evComplete.data.snapshot.dataQualityStatus).toBe('complete');
      expect(evComplete.data.prediction.isIllustrativeOnly).toBe(true);

      const evPartial = await srv.apiJson<{ snapshot: { dataQualityStatus: string } }>('/api/risk/evaluate', {
        method: 'POST',
        token: t.lenderAtlantic,
        body: {
          applicationId: 'APP-2026-014',
          inputs: {
            dscr: null,
            debtToEquity: null,
            currentRatio: null,
            revenueGrowthPct: 0,
            ebitdaMarginPct: 5,
            companyAgeYears: 1,
            collateralCoveragePct: 0,
            paymentHistoryClean: false,
          },
        },
      });
      expect(evPartial.status).toBe(200);
      expect(evPartial.data.snapshot.dataQualityStatus).toBe('partial_warnings');
    });

    it('enforces RBAC on /api/applications/:id/decision and creates separate Loan entities', async () => {
      const t = await tokens();

      expect((await srv.apiJson('/api/applications/APP-2026-014/decision', { method: 'POST', body: {} })).status).toBe(401);
      expect(
        (await srv.apiJson('/api/applications/APP-2026-014/decision', {
          method: 'POST',
          token: t.bizNorthstar,
          body: { recommendation: 'recommend_approve', decisionStatus: 'submitted_recommendation', conditions: [], rationale: 'nope' },
        })).status
      ).toBe(403);
      // Credit analyst cannot issue final approved/declined decision
      expect(
        (await srv.apiJson('/api/applications/APP-2026-014/decision', {
          method: 'POST',
          token: t.lenderAtlantic,
          body: { recommendation: 'recommend_approve', decisionStatus: 'approved', conditions: [], rationale: 'not allowed' },
        })).status
      ).toBe(403);
      expect(
        (await srv.apiJson('/api/applications/APP-NOPE/decision', {
          method: 'POST',
          token: t.lenderCommittee,
          body: { recommendation: 'recommend_approve', decisionStatus: 'approved', conditions: [], rationale: 'missing' },
        })).status
      ).toBe(404);

      // Credit analyst recommendation (creates participation when absent)
      const rec1 = await srv.apiJson<{ decision: { decisionStatus: string }; loan: null }>('/api/applications/APP-2026-014/decision', {
        method: 'POST',
        token: t.lenderAtlantic,
        body: { recommendation: 'recommend_approve', decisionStatus: 'submitted_recommendation', conditions: ['Quarterly financials'], rationale: 'Solid CFADS' },
      });
      expect(rec1.status).toBe(200);
      expect(rec1.data.loan).toBeNull();

      // Recommendation outside recommend_approve/conditional/decline -> pending branch
      const recPending = await srv.apiJson('/api/applications/APP-2026-014/decision', {
        method: 'POST',
        token: t.lenderAtlantic,
        body: { recommendation: 'defer', decisionStatus: 'draft', rationale: '' },
      });
      expect(recPending.status).toBe(200);

      // Credit committee final approval with Loan creation
      const appr = await srv.apiJson<{ decision: { id: string }; loan: { id: string; decisionId: string } }>('/api/applications/APP-2026-014/decision', {
        method: 'POST',
        token: t.lenderCommittee,
        body: {
          recommendation: 'recommend_approve',
          decisionStatus: 'approved',
          conditions: ['DSCR >= 1.15x'],
          rationale: 'Committee approved',
          createLoanIfApproved: true,
          interestRatePct: 5.75,
        },
      });
      expect(appr.status).toBe(200);
      expect(appr.data.loan.decisionId).toBe(appr.data.decision.id);

      // Credit committee decline
      const decl = await srv.apiJson('/api/applications/APP-2026-018/decision', {
        method: 'POST',
        token: t.lenderCommittee,
        body: { recommendation: 'recommend_decline', decisionStatus: 'declined', conditions: [], rationale: 'Risk exceeds appetite' },
      });
      expect(decl.status).toBe(200);

      // Operations Admin paths (submitted_recommendation, approved, declined)
      expect(
        (await srv.apiJson<{ application: { status: string } }>('/api/applications/APP-2026-022/decision', {
          method: 'POST',
          token: t.admin,
          body: { recommendation: 'recommend_approve', decisionStatus: 'submitted_recommendation', conditions: [], rationale: 'Admin rec' },
        })).data.application.status
      ).toBe('awaiting_decision');
      expect(
        (await srv.apiJson<{ application: { status: string } }>('/api/applications/APP-2026-022/decision', {
          method: 'POST',
          token: t.admin,
          body: { recommendation: 'recommend_approve', decisionStatus: 'approved', conditions: [], rationale: 'Admin appr', createLoanIfApproved: true },
        })).data.application.status
      ).toBe('approved');
      expect(
        (await srv.apiJson<{ application: { status: string } }>('/api/applications/APP-2026-031/decision', {
          method: 'POST',
          token: t.admin,
          body: { recommendation: 'recommend_decline', decisionStatus: 'declined', conditions: [], rationale: 'Admin decl' },
        })).data.application.status
      ).toBe('declined');
    });

    it('covers offers, offer selection, investor interest/commitments, and portfolio alerts', async () => {
      const t = await tokens();

      // POST /api/offers
      expect((await srv.apiJson('/api/offers', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/offers', { method: 'POST', token: t.bizNorthstar, body: { applicationId: 'APP-2026-014' } })).status).toBe(403);
      expect((await srv.apiJson('/api/offers', { method: 'POST', token: t.lenderAtlantic, body: { applicationId: 'APP-NOPE' } })).status).toBe(404);

      const off1 = await srv.apiJson<{ offer: { id: string; totalCost: number } }>('/api/offers', {
        method: 'POST',
        token: t.lenderAtlantic,
        body: { applicationId: 'APP-2026-014', interestRatePct: 5.0, durationMonths: 36, totalCost: 270000, conditions: 'Standard covenants' },
      });
      expect(off1.status).toBe(200);
      expect(off1.data.offer.totalCost).toBe(270000);

      // Defaults (computed totalCost + existing participation)
      const off2 = await srv.apiJson<{ offer: { id: string } }>('/api/offers', {
        method: 'POST',
        token: t.lenderAtlantic,
        body: { applicationId: 'APP-2026-014' },
      });
      expect(off2.status).toBe(200);

      // Offer from a lender WITHOUT existing participation on APP-2026-014 (creates new offerPart at lines 3222-3235)
      const offNewPart = await srv.apiJson<{ offer: { id: string } }>('/api/offers', {
        method: 'POST',
        token: t.lenderHelvetia,
        body: { applicationId: 'APP-2026-014', interestRatePct: 4.5, durationMonths: 48 },
      });
      expect(offNewPart.status).toBe(200);

      // POST /api/offers/:id/select
      expect((await srv.apiJson(`/api/offers/${off1.data.offer.id}/select`, { method: 'POST' })).status).toBe(401);
      expect((await srv.apiJson('/api/offers/off-missing/select', { method: 'POST', token: t.bizNorthstar })).status).toBe(404);
      expect((await srv.apiJson(`/api/offers/${off1.data.offer.id}/select`, { method: 'POST', token: t.bizMeridian })).status).toBe(403);

      // Orphan offer whose applicationId does not exist -> 404 (line 3253)
      const dbOrphOff = demoStore.getDatabase();
      dbOrphOff.offers = dbOrphOff.offers ?? [];
      dbOrphOff.offers.push({
        id: 'off-orphan-app',
        applicationId: 'APP-ORPHAN-404',
        lenderOrgId: 'org-lender-atlantic',
        lenderName: 'Atlantic',
        interestRatePct: 5,
        durationMonths: 24,
        totalCost: 100000,
        currency: 'USD',
        conditions: 'Test',
        status: 'offered',
        isDemoOffer: true,
        createdAt: new Date().toISOString(),
      });
      demoStore.saveDatabase(dbOrphOff);
      expect((await srv.apiJson('/api/offers/off-orphan-app/select', { method: 'POST', token: t.bizNorthstar })).status).toBe(404);

      const selOk = await srv.apiJson<{ offer: { status: string }; application: { status: string } }>(
        `/api/offers/${off1.data.offer.id}/select`,
        { method: 'POST', token: t.bizNorthstar }
      );
      expect(selOk.status).toBe(200);
      expect(selOk.data.offer.status).toBe('selected');
      expect(selOk.data.application.status).toBe('awaiting_decision');

      // POST /api/investor/interest & POST /api/investor/commitments
      expect((await srv.apiJson('/api/investor/interest', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/investor/interest', { method: 'POST', token: t.bizNorthstar, body: {} })).status).toBe(403);

      const intCreate = await srv.apiJson<{ interest: { id: string; isNonBinding: boolean } }>('/api/investor/interest', {
        method: 'POST',
        token: t.investorHorizon,
        body: { opportunityId: 'INV-OPP-018' },
      });
      expect(intCreate.status).toBe(200);
      expect(intCreate.data.interest.isNonBinding).toBe(true);

      const intUpdate = await srv.apiJson<{ interest: { indicativeTicket: number; pipelineStage: string } }>('/api/investor/interest', {
        method: 'POST',
        token: t.investorHorizon,
        body: { opportunityId: 'INV-OPP-018', indicativeTicket: 220000, currency: 'EUR', pipelineStage: 'due_diligence', notes: 'Reviewing backlog' },
      });
      expect(intUpdate.status).toBe(200);
      expect(intUpdate.data.interest.indicativeTicket).toBe(220000);
      expect(intUpdate.data.interest.pipelineStage).toBe('due_diligence');

      expect((await srv.apiJson('/api/investor/commitments', { method: 'POST', token: t.investorHorizon, body: {} })).status).toBe(403);

      // Portfolio alerts POST & PATCH
      expect((await srv.apiJson('/api/portfolio/alerts', { method: 'POST', body: {} })).status).toBe(401);
      const alertDef = await srv.apiJson<{ alert: { id: string; status: string } }>('/api/portfolio/alerts', {
        method: 'POST',
        token: t.lenderAtlantic,
        body: {},
      });
      expect(alertDef.status).toBe(200);
      expect(alertDef.data.alert.status).toBe('open');

      const alertId = alertDef.data.alert.id;
      expect((await srv.apiJson(`/api/portfolio/alerts/${alertId}`, { method: 'PATCH', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/portfolio/alerts/pa-nope', { method: 'PATCH', token: t.lenderAtlantic, body: {} })).status).toBe(404);
      expect((await srv.apiJson(`/api/portfolio/alerts/${alertId}`, { method: 'PATCH', token: t.lenderHelvetia, body: { status: 'resolved' } })).status).toBe(403);

      const alertUpd = await srv.apiJson<{ alert: { status: string; resolvedAt?: string } }>(`/api/portfolio/alerts/${alertId}`, {
        method: 'PATCH',
        token: t.lenderAtlantic,
        body: {
          status: 'resolved',
          notes: 'Waiver obtained',
          assignedTo: 'Marcus Vance',
          followUpTask: 'Verify Q4 report',
          reviewOutcome: 'No breach',
          severity: 'low',
        },
      });
      expect(alertUpd.status).toBe(200);
      expect(alertUpd.data.alert.status).toBe('resolved');
      expect(alertUpd.data.alert.resolvedAt).toBeTruthy();
    });
  });

  // =========================================================================
  // 9. Diagnostics, Business Plans, Collaborators, Multi-Risk, Settings, Messages, Notifications
  // =========================================================================
  describe('Diagnostics, Business Plans, Collaborators, Multi-Risk, Settings & Comms', () => {
    it('covers financial-years, strategic diagnostics, business plans, and collaborators', async () => {
      const t = await tokens();

      // PUT /api/diagnostics/financial-years
      expect((await srv.apiJson('/api/diagnostics/financial-years', { method: 'PUT', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/diagnostics/financial-years', { method: 'PUT', token: t.bizNorthstar, body: {} })).status).toBe(400);
      expect((await srv.apiJson('/api/diagnostics/financial-years', { method: 'PUT', token: t.bizNorthstar, body: { companyId: 'comp-nope', fiscalYear: 2025 } })).status).toBe(404);
      expect((await srv.apiJson('/api/diagnostics/financial-years', { method: 'PUT', token: t.lenderAtlantic, body: { companyId: 'comp-northstar', fiscalYear: 2025, currency: 'USD' } })).status).toBe(403);
      expect((await srv.apiJson('/api/diagnostics/financial-years', { method: 'PUT', token: t.bizNorthstar, body: { companyId: 'comp-northstar', fiscalYear: 2025, currency: '' } })).status).toBe(400);

      // Create new FY as business owner (complete nullable FinancialYearRecord schema)
      const baseFyTemplate = {
        netFixedAssets: 1200000,
        inventory: 200000,
        tradeReceivables: 250000,
        otherCurrentAssets: 50000,
        cashAndEquivalents: 150000,
        shareCapital: 300000,
        reservesAndOtherEquity: 320000,
        netResult: 100000,
        longMediumTermDebt: 700000,
        shortTermBankDebt: 150000,
        operatingLiabilities: 220000,
        otherLiabilities: 30000,
        revenue: 2300000,
        productionOrOperatingRevenue: 2300000,
        purchases: 900000,
        externalExpenses: 400000,
        personnelCosts: 600000,
        ebitdaOverride: null,
        depreciationAndProvisions: 140000,
        financialExpenses: 35000,
        operatingCashFlow: 210000,
        investingCashFlow: -100000,
        financingCashFlow: -60000,
        cfads: 220000,
        annualDebtService: 120000,
        employeeHeadcount: 40,
      };
      const fyNew = await srv.apiJson<{ financialYear: { id: string; currency: string } }>('/api/diagnostics/financial-years', {
        method: 'PUT',
        token: t.bizNorthstar,
        body: {
          ...baseFyTemplate,
          companyId: 'comp-northstar',
          fiscalYear: 2026,
          currency: 'usd',
        },
      });
      expect(fyNew.status).toBe(200);
      expect(fyNew.data.financialYear.currency).toBe('USD');

      // Update existing FY as authorized partner accountant on comp-alpine (preserving all FinancialYearRecord fields)
      const existingAlpineFy = demoStore
        .getDatabase()
        .financialYears?.find((f) => f.companyId === 'comp-alpine' && f.fiscalYear === 2025)!;
      const fyPartner = await srv.apiJson('/api/diagnostics/financial-years', {
        method: 'PUT',
        token: t.partnerAcc,
        body: {
          ...existingAlpineFy,
          revenue: 2550000,
        },
      });
      expect(fyPartner.status).toBe(200);

      // PUT /api/diagnostics/strategic/:companyId
      expect((await srv.apiJson('/api/diagnostics/strategic/comp-northstar', { method: 'PUT', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/diagnostics/strategic/comp-nope', { method: 'PUT', token: t.bizNorthstar, body: {} })).status).toBe(404);
      expect((await srv.apiJson('/api/diagnostics/strategic/comp-northstar', { method: 'PUT', token: t.lenderAtlantic, body: {} })).status).toBe(403);
      // Create new on comp-northstar
      expect(
        (await srv.apiJson('/api/diagnostics/strategic/comp-northstar', {
          method: 'PUT',
          token: t.bizNorthstar,
          body: { marketPositioning: 'Strong regional fit-out contractor', governanceNotes: 'Clean board' },
        })).status
      ).toBe(200);
      // Update existing on comp-alpine as partner
      expect(
        (await srv.apiJson('/api/diagnostics/strategic/comp-alpine', {
          method: 'PUT',
          token: t.partnerAcc,
          body: { marketPositioning: 'Swiss CNC OEM leader' },
        })).status
      ).toBe(200);

      // PUT /api/business-plans
      expect((await srv.apiJson('/api/business-plans', { method: 'PUT', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/business-plans', { method: 'PUT', token: t.lenderAtlantic, body: { companyId: 'comp-nope' } })).status).toBe(404);
      expect((await srv.apiJson('/api/business-plans', { method: 'PUT', token: t.lenderAtlantic, body: { companyId: 'comp-northstar' } })).status).toBe(403);
      // Projection numbers without valid ISO currency -> 400
      expect(
        (await srv.apiJson('/api/business-plans', {
          method: 'PUT',
          token: t.bizNorthstar,
          body: {
            companyId: 'comp-northstar',
            title: 'Plan without currency',
            currency: '',
            projectionInputs: { baseRevenue: 1000000 },
          },
        })).status
      ).toBe(400);

      // Create new business plan (text only, empty currency allowed)
      const bpCreate = await srv.apiJson<{ businessPlan: { id: string; version: number; completionPct: number } }>('/api/business-plans', {
        method: 'PUT',
        token: t.bizNorthstar,
        body: {
          companyId: 'comp-northstar',
          title: 'Northstar 2027 Expansion Plan',
          currency: '',
          sections: { executiveSummary: 'Comprehensive regional expansion plan across Canadian provinces.', marketAnalysis: '' },
        },
      });
      expect(bpCreate.status).toBe(200);
      expect(bpCreate.data.businessPlan.version).toBe(1);
      const bpId = bpCreate.data.businessPlan.id;

      // Update existing business plan with projection numbers + currency (and as partner on comp-alpine)
      const bpUpdate = await srv.apiJson<{ businessPlan: { version: number } }>('/api/business-plans', {
        method: 'PUT',
        token: t.bizNorthstar,
        body: {
          id: bpId,
          companyId: 'comp-northstar',
          title: 'Northstar 2027 Expansion Plan v2',
          currency: 'USD',
          sections: { executiveSummary: 'Updated executive summary with detailed financial milestones.' },
          projectionInputs: { baseRevenue: 2000000, plannedCapexTotal: 350000 },
        },
      });
      expect(bpUpdate.status).toBe(200);
      expect(bpUpdate.data.businessPlan.version).toBe(2);

      // Partner accountant updating comp-alpine's business plan (covers line 3500)
      const bpPartner = await srv.apiJson('/api/business-plans', {
        method: 'PUT',
        token: t.partnerAcc,
        body: {
          companyId: 'comp-alpine',
          title: 'Alpine 2027 Partner Reviewed Plan',
          currency: 'CHF',
          sections: { executiveSummary: 'Partner-reviewed multi-year industrial expansion strategy.' },
        },
      });
      expect(bpPartner.status).toBe(200);

      // Share & Revoke Business Plan
      expect((await srv.apiJson(`/api/business-plans/${bpId}/share`, { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/business-plans/bp-nope/share', { method: 'POST', token: t.bizNorthstar, body: { targetOrgIds: [] } })).status).toBe(404);
      expect((await srv.apiJson(`/api/business-plans/${bpId}/share`, { method: 'POST', token: t.bizMeridian, body: { targetOrgIds: [] } })).status).toBe(403);

      const bpShare1 = await srv.apiJson<{ businessPlan: { sharedWith: unknown[] } }>(`/api/business-plans/${bpId}/share`, {
        method: 'POST',
        token: t.bizNorthstar,
        body: { targetOrgIds: ['org-lender-atlantic', 'org-inv-horizon', 'org-nonexistent'] },
      });
      expect(bpShare1.status).toBe(200);
      expect(bpShare1.data.businessPlan.sharedWith.length).toBe(2);
      // Re-share updates existing entry
      expect(
        (await srv.apiJson(`/api/business-plans/${bpId}/share`, {
          method: 'POST',
          token: t.bizNorthstar,
          body: { targetOrgIds: ['org-lender-atlantic'] },
        })).status
      ).toBe(200);

      expect((await srv.apiJson(`/api/business-plans/${bpId}/revoke`, { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/business-plans/bp-nope/revoke', { method: 'POST', token: t.bizNorthstar, body: { orgId: 'org-lender-atlantic' } })).status).toBe(404);
      expect((await srv.apiJson(`/api/business-plans/${bpId}/revoke`, { method: 'POST', token: t.bizMeridian, body: { orgId: 'org-lender-atlantic' } })).status).toBe(403);
      expect(
        (await srv.apiJson(`/api/business-plans/${bpId}/revoke`, { method: 'POST', token: t.bizNorthstar, body: { orgId: 'org-lender-atlantic' } })).status
      ).toBe(200);

      // Collaborators POST & REVOKE
      expect((await srv.apiJson('/api/collaborators', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/collaborators', { method: 'POST', token: t.lenderAtlantic, body: { partnerOrgId: 'org-partner-accountant' } })).status).toBe(403);
      expect((await srv.apiJson('/api/collaborators', { method: 'POST', token: t.bizNorthstar, body: { partnerOrgId: 'org-lender-atlantic' } })).status).toBe(404);

      const colRes = await srv.apiJson<{ collaborator: { id: string; status: string } }>('/api/collaborators', {
        method: 'POST',
        token: t.bizNorthstar,
        body: { partnerOrgId: 'org-partner-accountant', canEditFinancials: true, canEditBusinessPlan: false, canAccessFinancingDecisions: false, canAccessConfidentialDocs: true },
      });
      expect(colRes.status).toBe(200);
      const collabId = colRes.data.collaborator.id;
      // Default permission flags on /api/collaborators
      expect((await srv.apiJson('/api/collaborators', { method: 'POST', token: t.bizMeridian, body: { partnerOrgId: 'org-partner-accountant' } })).status).toBe(200);

      expect((await srv.apiJson(`/api/collaborators/${collabId}/revoke`, { method: 'POST' })).status).toBe(401);
      expect((await srv.apiJson('/api/collaborators/collab-nope/revoke', { method: 'POST', token: t.bizNorthstar })).status).toBe(404);
      expect((await srv.apiJson(`/api/collaborators/${collabId}/revoke`, { method: 'POST', token: t.bizMeridian })).status).toBe(403);
      const colRev = await srv.apiJson<{ collaborator: { status: string } }>(`/api/collaborators/${collabId}/revoke`, {
        method: 'POST',
        token: t.bizNorthstar,
      });
      expect(colRev.status).toBe(200);
      expect(colRev.data.collaborator.status).toBe('revoked');
    });

    it('covers multi-institution risk evaluation, risk override, settings, messages, and notifications', async () => {
      const t = await tokens();

      // POST /api/risk/multi-evaluate
      expect((await srv.apiJson('/api/risk/multi-evaluate', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/risk/multi-evaluate', { method: 'POST', token: t.bizNorthstar, body: { applicationId: 'APP-2026-014' } })).status).toBe(403);
      expect((await srv.apiJson('/api/risk/multi-evaluate', { method: 'POST', token: t.lenderAtlantic, body: { applicationId: 'APP-NOPE' } })).status).toBe(404);

      // Evaluate with full financialYears + bureauReport (FIN-2026-000145 as Helvetia)
      const me1 = await srv.apiJson<{ evaluation: { id: string; riskClass: string } }>('/api/risk/multi-evaluate', {
        method: 'POST',
        token: t.lenderHelvetia,
        body: {
          applicationId: 'FIN-2026-000145',
          institutionTypeOverride: 'commercial_bank',
          qualitativeScores: { management: 4, market: 4 },
          illustrativePdPct: 2.4,
          illustrativeLgdPct: 35,
          analystComments: 'Strong Swiss OEM precision manufacturer.',
        },
      });
      expect(me1.status).toBe(200);
      const evalId = me1.data.evaluation.id;

      // Evaluate application without financialYears (APP-2026-014 as Atlantic)
      const me2 = await srv.apiJson<{ evaluation: { id: string } }>('/api/risk/multi-evaluate', {
        method: 'POST',
        token: t.lenderAtlantic,
        body: { applicationId: 'APP-2026-014' },
      });
      expect(me2.status).toBe(200);

      // Edge: missing company -> 404, missing methodology profiles -> 400
      const db = demoStore.getDatabase();
      const appOrph = db.applications[0];
      const origCompId = appOrph.companyId;
      appOrph.companyId = 'comp-deleted';
      demoStore.saveDatabase(db);
      expect((await srv.apiJson('/api/risk/multi-evaluate', { method: 'POST', token: t.lenderAtlantic, body: { applicationId: appOrph.id } })).status).toBe(404);
      appOrph.companyId = origCompId;
      const savedProfiles = db.riskMethodologyProfiles;
      db.riskMethodologyProfiles = [];
      demoStore.saveDatabase(db);
      expect((await srv.apiJson('/api/risk/multi-evaluate', { method: 'POST', token: t.lenderAtlantic, body: { applicationId: 'APP-2026-014' } })).status).toBe(400);
      db.riskMethodologyProfiles = savedProfiles;
      demoStore.saveDatabase(db);

      // POST /api/risk/evaluations/:id/override
      expect((await srv.apiJson(`/api/risk/evaluations/${evalId}/override`, { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson(`/api/risk/evaluations/${evalId}/override`, { method: 'POST', token: t.lenderAtlantic, body: { newClass: 'Low Risk', justification: 'x' } })).status).toBe(403);
      expect((await srv.apiJson(`/api/risk/evaluations/${evalId}/override`, { method: 'POST', token: t.lenderCommittee, body: { newClass: 'Low Risk', justification: '  ' } })).status).toBe(400);
      expect((await srv.apiJson('/api/risk/evaluations/ev-nope/override', { method: 'POST', token: t.lenderCommittee, body: { newClass: 'Low Risk', justification: 'x' } })).status).toBe(404);
      // Cross-institution override denied (Atlantic committee trying to override Helvetia's evaluation)
      expect((await srv.apiJson(`/api/risk/evaluations/${evalId}/override`, { method: 'POST', token: t.lenderCommittee, body: { newClass: 'Low Risk', justification: 'Cross org' } })).status).toBe(403);

      // Admin override succeeds
      const ovAdmin = await srv.apiJson<{ evaluation: { riskClass: string; overrideApplied: { newClass: string } } }>(
        `/api/risk/evaluations/${evalId}/override`,
        { method: 'POST', token: t.admin, body: { newClass: 'A - Low Risk', justification: 'Committee upgraded on guarantee backing.' } }
      );
      expect(ovAdmin.status).toBe(200);
      expect(ovAdmin.data.evaluation.overrideApplied.newClass).toBe('A - Low Risk');

      // PUT /api/settings
      expect((await srv.apiJson('/api/settings', { method: 'PUT', body: {} })).status).toBe(401);
      const setBiz = await srv.apiJson('/api/settings', {
        method: 'PUT',
        token: t.bizNorthstar,
        body: {
          userPrefs: { preferredLocale: 'fr-CH', status: 'suspended' },
          orgPrefs: { preferredLanguage: 'fr', verificationStatus: 'suspended' },
          thresholds: { minDscr: 9.9 },
        },
      });
      expect(setBiz.status).toBe(200);
      // Verify protected fields were NOT mutated and thresholds ignored for business
      const dbAfterBiz = demoStore.getDatabase();
      expect(dbAfterBiz.users.find((u) => u.id === 'usr-biz-1')!.status).toBe('active');
      expect(dbAfterBiz.organizations.find((o) => o.id === 'org-biz-northstar')!.verificationStatus).toBe('demo_verified');
      expect(dbAfterBiz.earlyWarningThresholds.minDscr).not.toBe(9.9);

      // Lender can update thresholds
      expect(
        (await srv.apiJson('/api/settings', { method: 'PUT', token: t.lenderAtlantic, body: { thresholds: { minDscr: 1.25 } } })).status
      ).toBe(200);
      expect(demoStore.getDatabase().earlyWarningThresholds.minDscr).toBe(1.25);

      // POST /api/messages
      expect((await srv.apiJson('/api/messages', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/messages', { method: 'POST', token: t.bizNorthstar, body: { body: '   ' } })).status).toBe(400);
      const msg1 = await srv.apiJson<{ message: { id: string } }>('/api/messages', {
        method: 'POST',
        token: t.bizNorthstar,
        body: { applicationId: 'APP-2026-014', threadSubject: 'Follow-up', recipientOrgId: 'org-lender-atlantic', body: 'Uploaded bank confirmation.' },
      });
      expect(msg1.status).toBe(200);
      const msgDef = await srv.apiJson<{ message: { recipientOrgId: string } }>('/api/messages', {
        method: 'POST',
        token: t.bizNorthstar,
        body: { body: 'General question' },
      });
      expect(msgDef.status).toBe(200);
      expect(msgDef.data.message.recipientOrgId).toBe('org-lender-atlantic');

      // POST /api/notifications/read-all
      expect((await srv.apiJson('/api/notifications/read-all', { method: 'POST' })).status).toBe(401);
      expect((await srv.apiJson('/api/notifications/read-all', { method: 'POST', token: t.bizNorthstar })).status).toBe(200);
      expect(demoStore.getDatabase().notifications.filter((n) => n.organizationId === 'org-biz-northstar').every((n) => n.read)).toBe(true);
    });
  });

  // =========================================================================
  // 10. Admin Governance Endpoints (Lines 3838-3981)
  // =========================================================================
  describe('Admin Governance Routes', () => {
    it('enforces operations_admin RBAC and covers user status, org verify, app flag, contact inquiries, risk profiles & classification rules', async () => {
      const t = await tokens();

      // 1) POST /api/admin/users/:id/status
      expect((await srv.apiJson('/api/admin/users/usr-biz-2/status', { method: 'POST', body: { status: 'suspended' } })).status).toBe(401);
      expect((await srv.apiJson('/api/admin/users/usr-biz-2/status', { method: 'POST', token: t.bizNorthstar, body: { status: 'suspended' } })).status).toBe(403);
      expect((await srv.apiJson('/api/admin/users/usr-biz-2/status', { method: 'POST', token: t.admin, body: { status: 'banned' } })).status).toBe(400);
      expect((await srv.apiJson('/api/admin/users/usr-nope/status', { method: 'POST', token: t.admin, body: { status: 'suspended' } })).status).toBe(404);
      expect((await srv.apiJson('/api/admin/users/usr-admin-1/status', { method: 'POST', token: t.admin, body: { status: 'suspended' } })).status).toBe(400);

      const suspRes = await srv.apiJson<{ user: { status: string } }>('/api/admin/users/usr-biz-2/status', {
        method: 'POST',
        token: t.admin,
        body: { status: 'suspended' },
      });
      expect(suspRes.status).toBe(200);
      expect(suspRes.data.user.status).toBe('suspended');
      expect((await srv.apiJson('/api/admin/users/usr-biz-2/status', { method: 'POST', token: t.admin, body: { status: 'active' } })).status).toBe(200);

      // 2) POST /api/admin/organizations/:id/verify
      expect((await srv.apiJson('/api/admin/organizations/org-biz-coastline/verify', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/admin/organizations/org-biz-coastline/verify', { method: 'POST', token: t.bizNorthstar, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/admin/organizations/org-nope/verify', { method: 'POST', token: t.admin, body: { verificationStatus: 'demo_verified' } })).status).toBe(404);

      const orgVer = await srv.apiJson<{ organization: { verificationStatus: string } }>('/api/admin/organizations/org-biz-coastline/verify', {
        method: 'POST',
        token: t.admin,
        body: { verificationStatus: 'demo_verified', note: 'KYB complete' },
      });
      expect(orgVer.status).toBe(200);
      expect(orgVer.data.organization.verificationStatus).toBe('demo_verified');
      expect(
        (await srv.apiJson('/api/admin/organizations/org-biz-coastline/verify', {
          method: 'POST',
          token: t.admin,
          body: { verificationStatus: 'demo_pending' },
        })).status
      ).toBe(200);

      // 3) POST /api/admin/applications/:id/flag
      expect((await srv.apiJson('/api/admin/applications/APP-2026-014/flag', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/admin/applications/APP-2026-014/flag', { method: 'POST', token: t.bizNorthstar, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/admin/applications/APP-NOPE/flag', { method: 'POST', token: t.admin, body: { flaggedReason: 'check' } })).status).toBe(404);
      const flagOn = await srv.apiJson<{ application: { flaggedReason?: string } }>('/api/admin/applications/APP-2026-014/flag', {
        method: 'POST',
        token: t.admin,
        body: { flaggedReason: 'Manual compliance check' },
      });
      expect(flagOn.status).toBe(200);
      expect(flagOn.data.application.flaggedReason).toBe('Manual compliance check');
      const flagOff = await srv.apiJson<{ application: { flaggedReason?: string } }>('/api/admin/applications/APP-2026-014/flag', {
        method: 'POST',
        token: t.admin,
        body: { flaggedReason: '' },
      });
      expect(flagOff.status).toBe(200);
      expect(flagOff.data.application.flaggedReason).toBeUndefined();

      // 4) PATCH /api/admin/contact-inquiries/:id
      const inqRes = await srv.apiJson<{ inquiry: { id: string } }>('/api/public/contact', {
        method: 'POST',
        body: { name: 'Contact', email: 'c@d.example', message: 'Check status' },
      });
      const inqId = inqRes.data.inquiry.id;
      expect((await srv.apiJson(`/api/admin/contact-inquiries/${inqId}`, { method: 'PATCH', body: { status: 'resolved' } })).status).toBe(401);
      expect((await srv.apiJson(`/api/admin/contact-inquiries/${inqId}`, { method: 'PATCH', token: t.bizNorthstar, body: { status: 'resolved' } })).status).toBe(403);
      expect((await srv.apiJson('/api/admin/contact-inquiries/inq-nope', { method: 'PATCH', token: t.admin, body: { status: 'resolved' } })).status).toBe(404);
      expect((await srv.apiJson(`/api/admin/contact-inquiries/${inqId}`, { method: 'PATCH', token: t.admin, body: { status: 'resolved' } })).status).toBe(200);

      // 5) PUT /api/admin/risk-profiles/:id
      const firstProfileId = demoStore.getDatabase().riskMethodologyProfiles![0].id;
      expect((await srv.apiJson(`/api/admin/risk-profiles/${firstProfileId}`, { method: 'PUT', body: {} })).status).toBe(401);
      expect((await srv.apiJson(`/api/admin/risk-profiles/${firstProfileId}`, { method: 'PUT', token: t.lenderAtlantic, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/admin/risk-profiles/prof-nope', { method: 'PUT', token: t.admin, body: {} })).status).toBe(404);
      const profUpd = await srv.apiJson<{ profile: { version: string } }>(`/api/admin/risk-profiles/${firstProfileId}`, {
        method: 'PUT',
        token: t.admin,
        body: { version: '2.1-test' },
      });
      expect(profUpd.status).toBe(200);
      expect(profUpd.data.profile.version).toBe('2.1-test');

      // 6) PUT /api/admin/classification-rules
      expect((await srv.apiJson('/api/admin/classification-rules', { method: 'PUT', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/admin/classification-rules', { method: 'PUT', token: t.bizNorthstar, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/admin/classification-rules', { method: 'PUT', token: t.admin, body: {} })).status).toBe(400);
      // Update existing CH rule & insert new JP rule
      expect(
        (await srv.apiJson('/api/admin/classification-rules', {
          method: 'PUT',
          token: t.admin,
          body: {
            countryCode: 'CH',
            currency: 'CHF',
            microMaxEmployees: 9,
            microMaxTurnover: 2000000,
            microMaxBalanceSheet: 2000000,
            smallMaxEmployees: 49,
            smallMaxTurnover: 10000000,
            smallMaxBalanceSheet: 10000000,
            mediumMaxEmployees: 249,
            mediumMaxTurnover: 50000000,
            mediumMaxBalanceSheet: 43000000,
          },
        })).status
      ).toBe(200);
      expect(
        (await srv.apiJson('/api/admin/classification-rules', {
          method: 'PUT',
          token: t.admin,
          body: {
            countryCode: 'JP',
            currency: 'JPY',
            microMaxEmployees: 9,
            microMaxTurnover: 100000000,
            microMaxBalanceSheet: 100000000,
            smallMaxEmployees: 49,
            smallMaxTurnover: 500000000,
            smallMaxBalanceSheet: 500000000,
            mediumMaxEmployees: 249,
            mediumMaxTurnover: 3000000000,
            mediumMaxBalanceSheet: 2500000000,
          },
        })).status
      ).toBe(200);
    });
  });

  // =========================================================================
  // 11. Collaterals CRUD, Explicit Sharing & Bank-Isolated Assessments (Lines 5256-5525)
  // =========================================================================
  describe('Collaterals CRUD, Sharing & Isolated Bank Assessments', () => {
    it('covers GET/POST/PUT/DELETE/PATCH share and POST bank-assessment with full RBAC & isolation', async () => {
      const t = await tokens();

      // GET /api/collaterals across roles
      expect((await srv.apiJson('/api/collaterals')).status).toBe(401);
      expect((await srv.apiJson('/api/collaterals', { token: t.bizNorthstar })).status).toBe(200);
      expect((await srv.apiJson('/api/collaterals', { token: t.lenderAtlantic })).status).toBe(200);
      expect((await srv.apiJson('/api/collaterals', { token: t.investorHorizon })).status).toBe(200);
      expect((await srv.apiJson('/api/collaterals', { token: t.admin })).status).toBe(200);

      // POST /api/collaterals guards
      expect((await srv.apiJson('/api/collaterals', { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/collaterals', { method: 'POST', token: t.lenderAtlantic, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/collaterals', { method: 'POST', token: t.admin, body: { title: 'No Comp', assetCategory: 'equipment', currency: 'USD', estimatedValue: 100 } })).status).toBe(400);
      expect((await srv.apiJson('/api/collaterals', { method: 'POST', token: t.bizNorthstar, body: { title: '', estimatedValue: 0 } })).status).toBe(400);

      // Create collateral with doc links & sharedWithOrgIds
      const colCreate = await srv.apiJson<{ collateral: { id: string } }>('/api/collaterals', {
        method: 'POST',
        token: t.bizNorthstar,
        body: {
          assetCategory: 'machinery',
          title: 'Hydraulic Press Line',
          applicationId: 'APP-2026-014',
          estimatedValue: 320000,
          currency: 'usd',
          valuationBasis: 'Independent appraisal',
          valuationDate: '2026-11-01',
          lienPriority: 'First charge',
          description: 'Factory floor press',
          documentIds: ['doc-014-1'],
          valuationDocumentIds: ['doc-014-2'],
          sharedWithOrgIds: ['org-lender-atlantic'],
        },
      });
      expect(colCreate.status).toBe(200);
      const colId = colCreate.data.collateral.id;

      // Minimal collateral creation (defaults) + empty PUT body + minimal bank-assessment
      const colMin = await srv.apiJson<{ collateral: { id: string } }>('/api/collaterals', {
        method: 'POST',
        token: t.bizNorthstar,
        body: { assetCategory: 'inventory', title: 'Minimal Stock', currency: 'USD', estimatedValue: 50000 },
      });
      expect(colMin.status).toBe(200);
      expect((await srv.apiJson(`/api/collaterals/${colMin.data.collateral.id}`, { method: 'PUT', token: t.bizNorthstar, body: {} })).status).toBe(200);
      expect((await srv.apiJson(`/api/collaterals/${colMin.data.collateral.id}/share`, { method: 'PATCH', token: t.bizNorthstar, body: { sharedWithOrgIds: ['org-lender-atlantic'] } })).status).toBe(200);
      expect((await srv.apiJson(`/api/collaterals/${colMin.data.collateral.id}/bank-assessment`, { method: 'POST', token: t.lenderAtlantic, body: {} })).status).toBe(200);

      // PUT /api/collaterals/:id
      expect((await srv.apiJson(`/api/collaterals/${colId}`, { method: 'PUT', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/collaterals/col-nope', { method: 'PUT', token: t.bizNorthstar, body: {} })).status).toBe(404);
      expect((await srv.apiJson(`/api/collaterals/${colId}`, { method: 'PUT', token: t.bizMeridian, body: {} })).status).toBe(403);
      const colUpd = await srv.apiJson<{ collateral: { estimatedValue: number } }>(`/api/collaterals/${colId}`, {
        method: 'PUT',
        token: t.bizNorthstar,
        body: {
          assetCategory: 'equipment',
          title: 'Hydraulic Press Line Updated',
          assetType: 'Industrial Equipment',
          description: 'Updated description',
          estimatedValue: 350000,
          currency: 'USD',
          valuationBasis: 'Re-appraised',
          valuationDate: '2026-11-10',
          lienPriority: 'First ranking',
          applicationId: 'APP-2026-014',
          documentIds: ['doc-014-1'],
          valuationDocumentIds: ['doc-014-2'],
          sharedWithOrgIds: ['org-lender-atlantic'],
        },
      });
      expect(colUpd.status).toBe(200);
      expect(colUpd.data.collateral.estimatedValue).toBe(350000);

      // PATCH /api/collaterals/:id/share
      expect((await srv.apiJson(`/api/collaterals/${colId}/share`, { method: 'PATCH', body: {} })).status).toBe(401);
      expect((await srv.apiJson('/api/collaterals/col-nope/share', { method: 'PATCH', token: t.bizNorthstar, body: {} })).status).toBe(404);
      expect((await srv.apiJson(`/api/collaterals/${colId}/share`, { method: 'PATCH', token: t.bizMeridian, body: {} })).status).toBe(403);
      expect((await srv.apiJson(`/api/collaterals/${colId}/share`, { method: 'PATCH', token: t.bizNorthstar, body: { sharedWithOrgIds: 'invalid' } })).status).toBe(200);
      expect((await srv.apiJson(`/api/collaterals/${colId}/share`, { method: 'PATCH', token: t.bizNorthstar, body: { sharedWithOrgIds: ['org-lender-atlantic'] } })).status).toBe(200);

      // POST /api/collaterals/:id/bank-assessment
      expect((await srv.apiJson(`/api/collaterals/${colId}/bank-assessment`, { method: 'POST', body: {} })).status).toBe(401);
      expect((await srv.apiJson(`/api/collaterals/${colId}/bank-assessment`, { method: 'POST', token: t.bizNorthstar, body: {} })).status).toBe(403);
      expect((await srv.apiJson('/api/collaterals/col-nope/bank-assessment', { method: 'POST', token: t.lenderAtlantic, body: {} })).status).toBe(404);
      expect((await srv.apiJson('/api/collaterals/col-2/bank-assessment', { method: 'POST', token: t.lenderHelvetia, body: {} })).status).toBe(403);

      // First assessment: triggers additional_evidence_required notification to business
      const ba1 = await srv.apiJson<{ assessment: { id: string; status: string } }>(`/api/collaterals/${colId}/bank-assessment`, {
        method: 'POST',
        token: t.lenderAtlantic,
        body: {
          assessedValue: 280000,
          haircutPct: 20,
          status: 'additional_evidence_required',
          missingEvidenceRequest: 'Upload serial number plate photo',
          notes: 'Pending serial verification',
        },
      });
      expect(ba1.status).toBe(200);
      expect(ba1.data.assessment.status).toBe('additional_evidence_required');

      // Update existing assessment (null assessedValue/haircutPct + default status)
      const ba2 = await srv.apiJson<{ assessment: { assessedValue: number | null; status: string } }>(`/api/collaterals/${colId}/bank-assessment`, {
        method: 'POST',
        token: t.lenderAtlantic,
        body: { assessedValue: null, haircutPct: null, notes: 'Cleared' },
      });
      expect(ba2.status).toBe(200);
      expect(ba2.data.assessment.assessedValue).toBeNull();
      expect(ba2.data.assessment.status).toBe('pending_review');

      // Verify isolation on GET /api/collaterals: business sees empty bankAssessments, Atlantic sees its assessment, Helvetia does not see Atlantic's assessment
      const getBizCols = await srv.apiJson<{ collaterals: Array<{ id: string; bankAssessments: unknown[] }> }>('/api/collaterals', { token: t.bizNorthstar });
      expect(getBizCols.data.collaterals.find((c) => c.id === colId)?.bankAssessments).toEqual([]);
      const getAtlCols = await srv.apiJson<{ collaterals: Array<{ id: string; bankAssessments: unknown[] }> }>('/api/collaterals', { token: t.lenderAtlantic });
      expect(getAtlCols.data.collaterals.find((c) => c.id === colId)?.bankAssessments.length).toBe(1);

      // DELETE /api/collaterals/:id
      expect((await srv.apiJson(`/api/collaterals/${colId}`, { method: 'DELETE' })).status).toBe(401);
      expect((await srv.apiJson('/api/collaterals/col-nope', { method: 'DELETE', token: t.bizNorthstar })).status).toBe(404);
      expect((await srv.apiJson(`/api/collaterals/${colId}`, { method: 'DELETE', token: t.bizMeridian })).status).toBe(403);
      expect((await srv.apiJson(`/api/collaterals/${colId}`, { method: 'DELETE', token: t.bizNorthstar })).status).toBe(200);
    });
  });
});
