import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { demoStore } from './server/store.ts';
import {
  extractFinancialCandidatesWithGemini,
  extractStructuredFallbackFromSpreadsheet,
} from './server/gemini.ts';
import type {
  AccessGrant,
  AccessRequest,
  AccountType,
  ApplicationBankParticipation,
  ApplicationStatus,
  AuditLog,
  BusinessPlanRecord,
  ClassificationHistoryEntry,
  ClassificationThresholdRule,
  CollaboratorAuthorization,
  Collateral,
  CollateralAssetCategory,
  CollateralBankAssessment,
  Company,
  CompanySizeCategory,
  ContactInquiry,
  CreditDecision,
  DocumentRecord,
  DocumentRequirementRule,
  DocumentStatus,
  FinancialMetric,
  FinancialYearRecord,
  FinancingAdvisoryCase,
  FinancingAdvisoryQuestionnaire,
  FinancingApplication,
  FinancingProduct,
  FinancingType,
  InstitutionType,
  InvestmentInterest,
  LenderInternalNote,
  Loan,
  PortfolioAlert,
  RiskEvaluationRecord,
  RiskMethodologyProfile,
  StrategicDiagnosticRecord,
  SubscriptionPlanTier,
  SupportDiagnosticGrant,
  SupportTicketRecord,
  User,
  UserRole,
  ClosingConditionRecord,
  CovenantFilingRecord,
  FinancialPassportSnapshot,
  GuaranteeCertificateRecord,
  JurisdictionLicenseRecord,
  PartnerClientInvite,
  PassportMagicLink,
} from './src/types/domain.ts';
import { BASELINE_DOCUMENT_RULES, normalizeDocumentStatus } from './src/data/documentRequirementsConfig.ts';
import { getCorridorStatusForCountry } from './src/data/countryConfig.ts';
import { isValidCurrencyCode } from './src/utils/currencies.ts';
import {
  evaluateExpressDiagnostic,
  parseAccountingTrialBalance,
  promoteExpressToStatutoryRecord,
} from './src/services/accountingImportEngine.ts';
import {
  computeIndicativeBaselRwaRelief,
  evaluateMarketplaceLiquidityDensity,
  evaluateRegulatoryFeeGuardrail,
  evaluateSubscriptionEntitlement,
} from './src/services/commercialGovernanceEngine.ts';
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
  sanitizeAcquisitionAttribution,
  scanWorkspaceExpiries,
  validateBankerMagicLinkDomain,
  validatePlgHandoffPayload,
} from './src/services/passportAndLifecycleEngine.ts';
import { computeDemoRiskHeuristic } from './src/utils/financialCalculations.ts';
import { classifyCompanySize, simulateCompanyRegistryCheck } from './src/services/companyClassification.ts';
import { computeFinancialYearSummary } from './src/services/diagnosticEngine.ts';
import { buildAdvisoryAssessment, buildDefaultAdvisoryNextSteps } from './src/services/advisoryEngine.ts';
import { evaluateInstitutionSpecificRisk } from './src/services/riskEngine.ts';
import { findWorldCountry } from './src/data/worldCountries.ts';
import {
  EXPANSION_COUNTRIES,
  EXPANSION_INDUSTRIES,
  EXPANSION_REGIONS,
  INVESTMENT_OBJECTIVES,
  getCountryIndustryProfile,
} from './src/data/expansionCountriesAndIndustries.ts';
import {
  DIRECTORY_BANKS,
  INVESTMENT_CONTACTS,
  INVESTMENT_INCENTIVES,
  INVESTMENT_RULES,
  OFFICIAL_SOURCES_CATALOG,
  getFormationStepsForCountryAndStructure,
  getSectorRegulationsFor,
  getTaxRulesForCountry,
} from './src/data/expansionRulesTaxesAndDirectories.ts';
import {
  DEFAULT_SCORING_WEIGHTS,
  generateCountryDocumentChecklist,
  scoreCountriesForAssessment,
} from './src/services/expansionEngine.ts';
import type {
  DestinationCountryCode,
  ExpansionEnquiry,
  ExpansionIndustryId,
  ExpansionScoringWeights,
  ExpansionVerificationOverride,
  InvestmentAssessmentInput,
  InvestmentProject,
  VerificationStatus,
} from './src/types/expansion.ts';
import {
  BUSINESS_INSURANCE_CATEGORIES,
  GUARANTEE_COUNTRIES,
  GUARANTEE_REGIONS,
  OFFICIAL_EXPORT_RISK_REFERENCES,
  TRADE_INSTRUMENT_EXPLAINER,
} from './src/data/guaranteesCatalogueSeed.ts';
import {
  calculateGuaranteeExposure,
  isProgrammeStale,
  isProgrammeVerified,
  matchTradeProtectionProducts,
  parseProgrammeImportBatch,
  runGuidedEligibilityAssessment,
} from './src/services/guaranteeEngine.ts';
import type {
  BankGuaranteeReview,
  BankGuaranteeReviewStatus,
  CountryAvailabilityStatus,
  EligibilityAssessment,
  GuaranteeApplication,
  GuaranteeApplicationDocument,
  GuaranteeApplicationEvent,
  GuaranteeApplicationManualStatus,
  GuaranteeCalculatorInput,
  GuaranteeConfig,
  GuaranteeCountryCode,
  GuaranteeProgramme,
  GuidedCheckAnswers,
  ProgrammeDocument,
  ProgrammeRule,
  ProgrammeStatus,
} from './src/types/guarantees.ts';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'text/csv',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.csv', '.xls', '.xlsx', '.png', '.jpg', '.jpeg', '.webp']);

const PRIVATE_UPLOAD_DIR = path.resolve(process.cwd(), '.private-uploads');
export function ensurePrivateUploadDir(dirPath: string = PRIVATE_UPLOAD_DIR): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}
ensurePrivateUploadDir();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB limit
});

// Ephemeral/persisted HMAC signing secret for session tokens
export function loadOrCreateSessionSecret(
  secretPath: string = path.resolve(process.cwd(), '.session-secret')
): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  try {
    if (fs.existsSync(secretPath)) {
      const existing = fs.readFileSync(secretPath, 'utf-8').trim();
      if (existing.length >= 32) return existing;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretPath, generated, 'utf-8');
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const SESSION_SECRET = loadOrCreateSessionSecret();

// Salted scrypt password hashing & constant-time verification
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyUserPassword(password: string, user: User): boolean {
  if (user.passwordHash && user.passwordHash.includes(':')) {
    const [salt, storedHex] = user.passwordHash.split(':');
    const derived = crypto.scryptSync(password, salt, 64);
    const storedBuf = Buffer.from(storedHex, 'hex');
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  }
  if (user.demoPassword) {
    return user.demoPassword === password;
  }
  return false;
}

interface SessionTokenPayload {
  userId: string;
  organizationId: string;
  role: UserRole;
  exp: number;
}

const revokedTokens = new Set<string>();

function signSessionToken(payload: Omit<SessionTokenPayload, 'exp'>): string {
  const fullPayload: SessionTokenPayload = {
    ...payload,
    exp: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string, secret: string = SESSION_SECRET): SessionTokenPayload | null {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as SessionTokenPayload;
    if (!decoded.userId || !decoded.organizationId || !decoded.role || decoded.exp < Date.now()) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function sanitizeUser(user: User): Omit<User, 'demoPassword' | 'passwordHash'> {
  const { demoPassword: _dp, passwordHash: _ph, ...safe } = user;
  return safe;
}

// In-memory store for uploaded buffers, email OTPs, and password reset codes
const uploadedFileBuffers = new Map<string, { buffer: Buffer; mimeType: string; filename: string }>();
const pendingEmailCodes = new Map<string, { code: string; verified: boolean; expiresAt: number }>();
const pendingResetCodes = new Map<string, { code: string; userId: string; expiresAt: number }>();

const PRESET_ALLOWED_ROLES: Record<string, { orgId: string; roles: UserRole[] }> = {
  'usr-biz-1': { orgId: 'org-biz-northstar', roles: ['business_owner', 'business_finance_manager', 'company_admin'] },
  'usr-biz-2': { orgId: 'org-biz-meridian', roles: ['business_owner', 'business_finance_manager'] },
  'usr-biz-alpine': { orgId: 'org-biz-alpine', roles: ['business_owner', 'company_admin', 'ceo', 'business_finance_manager'] },
  'usr-biz-geneva': { orgId: 'org-biz-geneva', roles: ['business_owner', 'company_admin'] },
  'usr-biz-tunis': { orgId: 'org-biz-tunis', roles: ['business_owner', 'company_admin'] },
  'usr-lender-1': { orgId: 'org-lender-atlantic', roles: ['credit_analyst', 'portfolio_manager', 'relationship_manager', 'institution_admin'] },
  'usr-lender-2': { orgId: 'org-lender-atlantic', roles: ['credit_committee', 'risk_officer'] },
  'usr-lender-helvetia': { orgId: 'org-lender-helvetia', roles: ['credit_analyst', 'credit_committee', 'risk_officer', 'institution_admin', 'portfolio_manager'] },
  'usr-lender-swissdev': { orgId: 'org-lender-swissdev', roles: ['credit_analyst', 'credit_committee', 'institution_admin'] },
  'usr-lender-leasing': { orgId: 'org-lender-leasing', roles: ['credit_analyst', 'risk_officer', 'institution_admin'] },
  'usr-lender-factoring': { orgId: 'org-lender-factoring', roles: ['credit_analyst', 'risk_officer', 'institution_admin'] },
  'usr-lender-sicar': { orgId: 'org-lender-sicar', roles: ['investor_analyst', 'credit_analyst', 'institution_admin'] },
  'usr-partner-accountant': { orgId: 'org-partner-accountant', roles: ['accountant', 'consultant'] },
  'usr-inv-1': { orgId: 'org-inv-horizon', roles: ['investor_analyst', 'investor_admin'] },
  'usr-admin-1': { orgId: 'org-platform-admin', roles: ['operations_admin'] },
};

const VALID_ROLES: UserRole[] = [
  'business_owner',
  'company_admin',
  'ceo',
  'business_finance_manager',
  'accountant',
  'project_manager',
  'relationship_manager',
  'credit_analyst',
  'risk_officer',
  'credit_committee',
  'portfolio_manager',
  'institution_admin',
  'investor_analyst',
  'investor_admin',
  'consultant',
  'trainer',
  'operations_admin',
];

interface RequestActor {
  userId: string;
  userName: string;
  organizationId: string;
  accountType: AccountType;
  role: UserRole;
}

type AuthResult =
  | { actor: RequestActor }
  | { actor: null; errorStatus: number; errorMessage: string };

function isRoleAllowedForUserOrg(userId: string, orgId: string, role: UserRole): boolean {
  const db = demoStore.getDatabase();
  const membershipMatch = db.memberships.some(
    (m) => m.userId === userId && m.organizationId === orgId && m.role === role
  );
  if (membershipMatch) return true;
  const preset = PRESET_ALLOWED_ROLES[userId];
  if (preset && preset.orgId === orgId && preset.roles.includes(role)) {
    return true;
  }
  return false;
}

function resolveActorFromRequest(req: express.Request): AuthResult {
  const db = demoStore.getDatabase();
  const authHeader = req.header('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  let targetUserId = '';
  let targetOrgId = '';
  let targetRole: UserRole | '' = '';

  if (token) {
    const verified = verifySessionToken(token);
    if (!verified) {
      return { actor: null, errorStatus: 401, errorMessage: 'Session token is invalid, expired, or signed out.' };
    }
    targetUserId = verified.userId;
    targetOrgId = verified.organizationId;
    targetRole = verified.role;
  } else {
    const hdrUser = (req.header('x-demo-user-id') || '').trim();
    const hdrOrg = (req.header('x-demo-org-id') || '').trim();
    const hdrRole = (req.header('x-demo-role') || '').trim() as UserRole;
    if (!hdrUser) {
      return { actor: null, errorStatus: 401, errorMessage: 'Authentication required. Please sign in.' };
    }
    targetUserId = hdrUser;
    targetOrgId = hdrOrg;
    targetRole = hdrRole;
  }

  const user = db.users.find((u) => u.id === targetUserId);
  if (!user) {
    return { actor: null, errorStatus: 401, errorMessage: 'User account not found.' };
  }
  if (user.status === 'suspended') {
    return { actor: null, errorStatus: 403, errorMessage: 'Your user account has been suspended by an administrator.' };
  }

  const org = db.organizations.find((o) => o.id === targetOrgId);
  if (!org) {
    return { actor: null, errorStatus: 403, errorMessage: 'Organization membership not found.' };
  }
  if (org.verificationStatus === 'suspended') {
    return { actor: null, errorStatus: 403, errorMessage: 'This organization workspace is currently suspended.' };
  }

  if (!VALID_ROLES.includes(targetRole as UserRole) || !isRoleAllowedForUserOrg(user.id, org.id, targetRole as UserRole)) {
    return {
      actor: null,
      errorStatus: 403,
      errorMessage: 'Forbidden: requested role or organization is not authorized for this account.',
    };
  }

  return {
    actor: {
      userId: user.id,
      userName: user.fullName,
      organizationId: org.id,
      accountType: org.accountType,
      role: targetRole as UserRole,
    },
  };
}

function requireActor(req: express.Request, res: express.Response): RequestActor | null {
  const result = resolveActorFromRequest(req);
  if (!result.actor) {
    res.status(result.errorStatus).json({ error: result.errorMessage });
    return null;
  }
  return result.actor;
}

function hasActiveAccessToApplication(
  orgId: string,
  app: FinancingApplication,
  grants: AccessGrant[]
): boolean {
  if (app.organizationId === orgId) return true;
  const nowMs = Date.now();
  return grants.some(
    (g) =>
      g.applicationId === app.id &&
      g.granteeOrgId === orgId &&
      (g.status === 'active' || g.status === 'limited') &&
      new Date(g.expiresAt).getTime() > nowMs
  );
}

function getActiveGrantForApplication(
  orgId: string,
  applicationId: string,
  grants: AccessGrant[]
): AccessGrant | undefined {
  const nowMs = Date.now();
  return grants.find(
    (g) =>
      g.applicationId === applicationId &&
      g.granteeOrgId === orgId &&
      (g.status === 'active' || g.status === 'limited') &&
      new Date(g.expiresAt).getTime() > nowMs
  );
}

function canDownloadDocument(
  actor: RequestActor,
  doc: DocumentRecord,
  appRecord: FinancingApplication | undefined,
  grants: AccessGrant[],
  partnerCollabs: CollaboratorAuthorization[] = []
): boolean {
  if (actor.role === 'operations_admin') return true;
  if (actor.accountType === 'business') {
    return doc.organizationId === actor.organizationId;
  }
  if (actor.accountType === 'partner') {
    return partnerCollabs.some(
      (c) =>
        c.partnerOrgId === actor.organizationId &&
        c.status === 'active' &&
        c.companyId === doc.companyId &&
        c.canAccessConfidentialDocs
    );
  }
  if (doc.sharedWithOrgIds?.includes(actor.organizationId)) {
    return true;
  }
  if (!appRecord) return false;
  const grant = getActiveGrantForApplication(actor.organizationId, appRecord.id, grants);
  if (!grant) return false;
  if (actor.accountType === 'lender') {
    return (
      grant.grantedCategories.includes('Documents') ||
      grant.grantedCategories.includes('Financial Statements')
    );
  }
  return (
    grant.grantedCategories.includes('Documents') ||
    grant.grantedCategories.includes('Due Diligence Pack')
  );
}

function isGuaranteeCurator(actor: RequestActor, db: ReturnType<typeof demoStore.getDatabase>): boolean {
  if (actor.role === 'operations_admin') return true;
  const u = db.users.find((item) => item.id === actor.userId);
  return Boolean(u?.canCurateGuarantees);
}

function appendAudit(
  organizationId: string,
  actor: RequestActor,
  actionType: string,
  entityType: string,
  entityId: string,
  summary: string
) {
  const db = demoStore.getDatabase();
  const entry: AuditLog = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    organizationId,
    actorUserId: actor.userId,
    actorName: actor.userName,
    actorRole: actor.role,
    actionType,
    entityType,
    entityId,
    summary,
    timestamp: new Date().toISOString(),
  };
  db.auditLogs.unshift(entry);
  demoStore.saveDatabase(db);
}

export async function createApp(options: { attachFrontend?: boolean } = {}): Promise<express.Express> {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, mode: 'demo_local_persistence' });
  });

  // Technical SEO: dynamic sitemap.xml & robots.txt (US-43 / TC-54)
  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.send(buildPublicSitemapXml(baseUrl));
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl = `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.send(`User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  // Public metadata endpoint (for unauthenticated visitors on homepage / onboarding)
  app.get('/api/public/meta', (_req, res) => {
    const db = demoStore.getDatabase();
    res.json({
      currencies: db.currencies,
      jurisdictions: db.jurisdictions,
      products: (db.products ?? []).filter((p) => p.active !== false),
    });
  });

  // Persistent Public Contact Form Inquiry
  app.post('/api/public/contact', (req, res) => {
    const { name, email, organization, subject, message } = req.body as {
      name?: string;
      email?: string;
      organization?: string;
      subject?: string;
      message?: string;
    };
    if (!name?.trim() || !email?.trim() || !email.includes('@') || !message?.trim()) {
      return res.status(400).json({ error: 'Name, valid email address, and message are required.' });
    }
    const db = demoStore.getDatabase();
    db.contactInquiries = db.contactInquiries ?? [];
    const inquiry: ContactInquiry = {
      id: `inq-${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      organization: organization?.trim() || undefined,
      subject: subject?.trim() || 'Platform Inquiry',
      message: message.trim(),
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    db.contactInquiries.unshift(inquiry);
    demoStore.saveDatabase(db);
    res.json({ inquiry });
  });

  // Scoped workspace snapshot: strictly enforces authentication, organization isolation & consent-based redaction
  app.get('/api/workspace', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;

    const db = demoStore.getDatabase();
    const isAdmin = actor.role === 'operations_admin';
    const isPartner = actor.accountType === 'partner';

    const partnerCollabs = isPartner
      ? (db.collaboratorAuthorizations ?? []).filter(
          (ca) => ca.partnerOrgId === actor.organizationId && ca.status === 'active'
        )
      : [];
    const partnerCompanyIds = new Set(partnerCollabs.map((c) => c.companyId));
    const partnerFinancialCompanyIds = new Set(
      partnerCollabs.filter((c) => c.canEditFinancials).map((c) => c.companyId)
    );
    const partnerPlanCompanyIds = new Set(
      partnerCollabs.filter((c) => c.canEditBusinessPlan).map((c) => c.companyId)
    );
    const partnerDecisionCompanyIds = new Set(
      partnerCollabs.filter((c) => c.canAccessFinancingDecisions).map((c) => c.companyId)
    );

    const ownedAppIds = new Set(
      db.applications.filter((a) => a.organizationId === actor.organizationId).map((a) => a.id)
    );

    const accessibleAppIds = new Set(
      db.applications
        .filter((a) => {
          if (isAdmin) return true;
          if (actor.accountType === 'business') return a.organizationId === actor.organizationId;
          if (isPartner) return partnerDecisionCompanyIds.has(a.companyId);
          return hasActiveAccessToApplication(actor.organizationId, a, db.accessGrants);
        })
        .map((a) => a.id)
    );

    const scopedApplications = db.applications
      .filter((a) => {
        if (isAdmin) return true;
        if (actor.accountType === 'business') return a.organizationId === actor.organizationId;
        if (isPartner) return partnerCompanyIds.has(a.companyId);
        if (a.status === 'draft') return false;
        return (
          accessibleAppIds.has(a.id) ||
          a.visibilityScope === 'eligible_marketplace' ||
          a.selectedTargetOrgIds.includes(actor.organizationId)
        );
      })
      .map((a) => {
        const isGranted = accessibleAppIds.has(a.id) || (isPartner && partnerCompanyIds.has(a.companyId));
        if (isGranted) {
          return { ...a, accessGrantedForViewer: true };
        }
        return {
          ...a,
          companyId: 'REDACTED',
          purpose: a.publicTeaser.highLevelPurpose,
          repaymentOrEquityPlan: 'Access required to view detailed repayment or use-of-funds plan.',
          collateralInfo: undefined,
          assignedOfficerId: undefined,
          assignedOfficerName: undefined,
          accessGrantedForViewer: false,
        };
      });

    const accessibleCompanyIds = new Set(
      scopedApplications.filter((a) => a.accessGrantedForViewer).map((a) => a.companyId)
    );
    if (isPartner) {
      partnerCompanyIds.forEach((cid) => accessibleCompanyIds.add(cid));
    }

    const scopedCompanies = db.companies.filter((c) => {
      if (isAdmin) return true;
      if (actor.accountType === 'business') return c.organizationId === actor.organizationId;
      if (isPartner) return partnerCompanyIds.has(c.id);
      return accessibleCompanyIds.has(c.id);
    });

    const ownedCompanyIds = new Set(scopedCompanies.map((c) => c.id));

    const scopedDocuments = db.documents
      .filter((d) => {
        if (isAdmin) return true;
        if (actor.accountType === 'business') return d.organizationId === actor.organizationId;
        if (isPartner) {
          return partnerCollabs.some((c) => c.companyId === d.companyId && c.canAccessConfidentialDocs);
        }
        return accessibleAppIds.has(d.applicationId) || Boolean(d.sharedWithOrgIds?.includes(actor.organizationId));
      })
      .map(({ storagePath: _sp, ...docPublic }) => docPublic);

    const scopedStatements = db.financialStatements.filter(
      (s) =>
        isAdmin ||
        (isPartner && partnerFinancialCompanyIds.has(s.companyId)) ||
        (!isPartner && accessibleCompanyIds.has(s.companyId)) ||
        (actor.accountType === 'business' && db.companies.some((c) => c.id === s.companyId && c.organizationId === actor.organizationId))
    );

    const scopedMetrics = db.financialMetrics.filter(
      (m) =>
        isAdmin ||
        (isPartner && partnerFinancialCompanyIds.has(m.companyId)) ||
        (!isPartner && accessibleCompanyIds.has(m.companyId)) ||
        (actor.accountType === 'business' && db.companies.some((c) => c.id === m.companyId && c.organizationId === actor.organizationId))
    );

    const scopedFinancialYears = (db.financialYears ?? []).filter(
      (fy) =>
        isAdmin ||
        (isPartner && partnerFinancialCompanyIds.has(fy.companyId)) ||
        (!isPartner && accessibleCompanyIds.has(fy.companyId)) ||
        (actor.accountType === 'business' && ownedCompanyIds.has(fy.companyId))
    );

    const scopedStrategicDiagnostics = (db.strategicDiagnostics ?? []).filter(
      (sd) =>
        isAdmin ||
        (isPartner && (partnerFinancialCompanyIds.has(sd.companyId) || partnerPlanCompanyIds.has(sd.companyId))) ||
        (!isPartner && accessibleCompanyIds.has(sd.companyId)) ||
        (actor.accountType === 'business' && ownedCompanyIds.has(sd.companyId))
    );

    const scopedBusinessPlans = (db.businessPlans ?? []).filter((bp) => {
      if (isAdmin) return true;
      if (actor.accountType === 'business') return bp.organizationId === actor.organizationId;
      if (isPartner) return partnerPlanCompanyIds.has(bp.companyId);
      return bp.sharedWith.some((s) => s.orgId === actor.organizationId && s.status === 'active');
    });

    // Strict per-bank isolation for participations, internal notes, decisions, and institution-specific risk evaluations!
    const scopedParticipations = (db.applicationParticipations ?? []).filter((p) => {
      if (isAdmin) return true;
      if (actor.accountType === 'business') return ownedAppIds.has(p.applicationId);
      if (isPartner) return false;
      return p.bankOrgId === actor.organizationId;
    });

    const scopedRiskEvaluations = (db.riskEvaluations ?? []).filter((ev) => {
      if (isAdmin) return true;
      if (actor.accountType === 'business' || isPartner) return false; // Private institutional risk evaluations are never exposed to companies or accountants
      return ev.institutionOrgId === actor.organizationId;
    });

    const scopedBureauReports = (db.creditBureauReports ?? []).filter(
      (br) => isAdmin || (!isPartner && actor.accountType !== 'business' && accessibleCompanyIds.has(br.companyId))
    );

    const scopedSourcesUses = db.sourcesUses.filter((su) => isAdmin || accessibleAppIds.has(su.applicationId));
    const scopedCollaterals = db.collaterals
      .filter((col) => {
        if (isAdmin) return true;
        if (actor.accountType === 'business') {
          return (
            col.organizationId === actor.organizationId ||
            ownedCompanyIds.has(col.companyId || '') ||
            ownedAppIds.has(col.applicationId)
          );
        }
        if (isPartner) return partnerCompanyIds.has(col.companyId || '');
        return (
          accessibleAppIds.has(col.applicationId) ||
          Boolean(col.sharedWithOrgIds?.includes(actor.organizationId))
        );
      })
      .map((col) => {
        if (isAdmin) return col;
        if (actor.accountType === 'lender') {
          return {
            ...col,
            bankAssessments: (col.bankAssessments ?? []).filter((a) => a.bankOrgId === actor.organizationId),
          };
        }
        return {
          ...col,
          bankAssessments: [],
        };
      });
    const scopedExistingLoans = db.existingLoans.filter((el) => isAdmin || accessibleCompanyIds.has(el.companyId));

    const scopedLoans =
      actor.accountType === 'lender' || isAdmin
        ? db.loans.filter((l) => isAdmin || l.lenderOrgId === actor.organizationId)
        : actor.accountType === 'business'
        ? db.loans.filter((l) => db.companies.some((c) => c.id === l.borrowerCompanyId && c.organizationId === actor.organizationId))
        : [];

    const scopedInvestments = db.investments.map((inv) => {
      const granted =
        isAdmin ||
        inv.organizationId === actor.organizationId ||
        (inv.applicationId ? accessibleAppIds.has(inv.applicationId) : false);
      if (granted) return { ...inv, accessGrantedForViewer: true };
      return {
        ...inv,
        title: inv.publicTeaser.anonymizedLabel,
        diligenceChecklist: [],
        accessGrantedForViewer: false,
      };
    });

    const scopedAccessRequests = db.accessRequests.filter(
      (ar) => isAdmin || ar.requesterOrgId === actor.organizationId || ownedAppIds.has(ar.applicationId)
    );

    const scopedAccessGrants = db.accessGrants.filter(
      (ag) => isAdmin || ag.granteeOrgId === actor.organizationId || ag.grantedByOrgId === actor.organizationId
    );

    const scopedInternalNotes = (db.lenderInternalNotes ?? []).filter((note) =>
      actor.accountType === 'lender' ? note.lenderOrgId === actor.organizationId : false
    );

    const scopedDecisions = db.decisions.filter((d) => {
      if (isAdmin) return true;
      if (isPartner) return false; // Strictly block accountants from confidential bank decisions
      if (actor.accountType === 'business') {
        return ownedAppIds.has(d.applicationId) && (d.decisionStatus === 'approved' || d.decisionStatus === 'declined');
      }
      return d.lenderOrgId === actor.organizationId;
    });

    const scopedOffers = (db.offers ?? []).filter((o) => {
      if (isAdmin) return true;
      if (isPartner) return false; // Block accountants from private bank offers
      return o.lenderOrgId === actor.organizationId || ownedAppIds.has(o.applicationId);
    });

    const scopedUsers = db.users
      .filter((u) => {
        if (isAdmin) return true;
        if (u.id === actor.userId) return true;
        return db.memberships.some((m) => m.userId === u.id && m.organizationId === actor.organizationId);
      })
      .map(sanitizeUser);

    const scopedOrganizations = db.organizations.map((org) => {
      if (isAdmin || org.id === actor.organizationId) return org;
      const { savedOpportunityIds: _saved, verificationNote: _vn, ...directorySafe } = org;
      return directorySafe;
    });

    const scopedAuditLogs = db.auditLogs.filter((log) => isAdmin || log.organizationId === actor.organizationId);
    const scopedMessages = db.messages.filter(
      (m) => isAdmin || m.senderOrgId === actor.organizationId || m.recipientOrgId === actor.organizationId
    );
    const scopedNotifications = db.notifications.filter((n) => isAdmin || n.organizationId === actor.organizationId);

    res.json({
      actor,
      users: scopedUsers,
      organizations: scopedOrganizations,
      memberships: isAdmin
        ? db.memberships
        : db.memberships.filter((m) => m.organizationId === actor.organizationId || m.userId === actor.userId),
      collaboratorAuthorizations: (db.collaboratorAuthorizations ?? []).filter(
        (ca) => isAdmin || ownedCompanyIds.has(ca.companyId) || ca.partnerOrgId === actor.organizationId
      ),
      companies: scopedCompanies,
      classificationRules: db.classificationRules ?? [],
      classificationHistory: (db.classificationHistory ?? []).filter(
        (ch) => isAdmin || ownedCompanyIds.has(ch.companyId)
      ),
      financialYears: scopedFinancialYears,
      strategicDiagnostics: scopedStrategicDiagnostics,
      businessPlans: scopedBusinessPlans,
      applications: scopedApplications,
      applicationParticipations: scopedParticipations,
      products: db.products,
      accessRequests: scopedAccessRequests,
      accessGrants: scopedAccessGrants,
      decisions: scopedDecisions,
      offers: scopedOffers,
      loans: scopedLoans,
      investments: scopedInvestments,
      investmentInterests: db.investmentInterests.filter(
        (ii) => isAdmin || ii.investorOrgId === actor.organizationId
      ),
      investmentCommitments: db.investmentCommitments.filter(
        (ic) => isAdmin || ic.investorOrgId === actor.organizationId
      ),
      financialStatements: scopedStatements,
      financialMetrics: scopedMetrics,
      existingLoans: scopedExistingLoans,
      projections: db.projections.filter((p) => isAdmin || accessibleAppIds.has(p.applicationId)),
      sourcesUses: scopedSourcesUses,
      collaterals: scopedCollaterals,
      documents: scopedDocuments,
      documentRequirementRules: db.documentRequirementRules ?? BASELINE_DOCUMENT_RULES,
      validationEvents: db.validationEvents,
      lenderInternalNotes: scopedInternalNotes,
      contactInquiries: isAdmin ? db.contactInquiries ?? [] : [],
      auditLogs: scopedAuditLogs,
      featureSnapshots: db.featureSnapshots.filter((fs) => isAdmin || (!isPartner && accessibleAppIds.has(fs.applicationId))),
      modelVersions: db.modelVersions,
      predictions: db.predictions.filter((p) => isAdmin || (!isPartner && accessibleAppIds.has(p.applicationId))),
      riskMethodologyProfiles: db.riskMethodologyProfiles ?? [],
      riskEvaluations: scopedRiskEvaluations,
      creditBureauReports: scopedBureauReports,
      portfolioAlerts: db.portfolioAlerts.filter((pa) => isAdmin || pa.organizationId === actor.organizationId),
      messages: scopedMessages,
      notifications: scopedNotifications,
      currencies: db.currencies,
      jurisdictions: db.jurisdictions,
      earlyWarningThresholds: db.earlyWarningThresholds,
      investmentProjects: (db.investmentProjects ?? []).filter(
        (p) => isAdmin || p.organizationId === actor.organizationId || ownedCompanyIds.has(p.companyId)
      ),
      expansionEnquiries: (db.expansionEnquiries ?? []).filter(
        (e) => isAdmin || e.organizationId === actor.organizationId
      ),
      expansionOverrides: db.expansionOverrides ?? {},
      guaranteeApplications: (db.guaranteeApplications ?? []).filter((ga) => {
        if (isAdmin) return true;
        if (actor.accountType === 'business') return ga.organizationId === actor.organizationId;
        if (actor.accountType === 'lender') {
          if (!ga.consentSharedWithBanks) return false;
          return (
            ga.linkedLenderOrgIds.includes(actor.organizationId) ||
            (ga.linkedFinancingApplicationId ? accessibleAppIds.has(ga.linkedFinancingApplicationId) : false)
          );
        }
        return false;
      }),
      guaranteeApplicationDocuments: (db.guaranteeApplicationDocuments ?? []).filter((gd) => {
        const visibleIds = new Set(
          (db.guaranteeApplications ?? [])
            .filter((ga) => {
              if (isAdmin) return true;
              if (actor.accountType === 'business') return ga.organizationId === actor.organizationId;
              if (actor.accountType === 'lender') {
                return (
                  ga.consentSharedWithBanks &&
                  (ga.linkedLenderOrgIds.includes(actor.organizationId) ||
                    (ga.linkedFinancingApplicationId ? accessibleAppIds.has(ga.linkedFinancingApplicationId) : false))
                );
              }
              return false;
            })
            .map((ga) => ga.id)
        );
        return visibleIds.has(gd.guaranteeApplicationId);
      }),
      guaranteeApplicationEvents: (db.guaranteeApplicationEvents ?? []).filter((ge) => {
        const visibleIds = new Set(
          (db.guaranteeApplications ?? [])
            .filter((ga) => {
              if (isAdmin) return true;
              if (actor.accountType === 'business') return ga.organizationId === actor.organizationId;
              if (actor.accountType === 'lender') {
                return (
                  ga.consentSharedWithBanks &&
                  (ga.linkedLenderOrgIds.includes(actor.organizationId) ||
                    (ga.linkedFinancingApplicationId ? accessibleAppIds.has(ga.linkedFinancingApplicationId) : false))
                );
              }
              return false;
            })
            .map((ga) => ga.id)
        );
        return visibleIds.has(ge.guaranteeApplicationId);
      }),
      bankGuaranteeReviews: (db.bankGuaranteeReviews ?? [])
        .filter((bgr) => {
          if (isAdmin) return true;
          if (actor.accountType === 'lender') return bgr.lenderOrgId === actor.organizationId;
          if (actor.accountType === 'business') return ownedAppIds.has(bgr.financingApplicationId);
          return false;
        })
        .map((bgr) =>
          actor.accountType === 'business'
            ? { ...bgr, internalNotes: 'Internal lender review notes remain confidential to the bank.' }
            : bgr
        ),
      eligibilityAssessments: (db.eligibilityAssessments ?? []).filter(
        (ea) => isAdmin || ea.organizationId === actor.organizationId
      ),
      guaranteeConfig: db.guaranteeConfig,
      advisoryCases: (db.advisoryCases ?? []).filter((ac) => {
        if (isAdmin) return true;
        if (ac.organizationId === actor.organizationId) return true;
        if (ac.assignedAdvisorOrgId === actor.organizationId) return true;
        if (isPartner && accessibleCompanyIds.has(ac.companyId)) return true;
        return false;
      }),
      guaranteeCertificates: (db.guaranteeCertificates ?? []).filter(
        (gc) => isAdmin || ownedAppIds.has(gc.applicationId) || accessibleAppIds.has(gc.applicationId) || gc.issuedByOrgId === actor.organizationId
      ),
      closingConditions: (db.closingConditions ?? []).filter(
        (cc) => isAdmin || ownedAppIds.has(cc.applicationId) || accessibleAppIds.has(cc.applicationId)
      ),
      financialPassports: (db.financialPassports ?? []).filter(
        (fp) => isAdmin || fp.organizationId === actor.organizationId || accessibleCompanyIds.has(fp.companyId)
      ),
      covenantFilings: (db.covenantFilings ?? []).filter(
        (cf) =>
          isAdmin ||
          cf.organizationId === actor.organizationId ||
          db.loans.some((l) => l.id === cf.loanId && l.lenderOrgId === actor.organizationId)
      ),
      partnerClientInvites: (db.partnerClientInvites ?? []).filter(
        (pi) => isAdmin || pi.partnerOrgId === actor.organizationId
      ),
      supportTickets: (db.supportTickets ?? []).filter(
        (st) => isAdmin || st.organizationId === actor.organizationId
      ),
    });
  });

  // Simulated Registry Lookup & Verification (Step 1 of Business Onboarding + Profile Re-verify)
  app.post('/api/company/verify-registry', (req, res) => {
    const { companyName, jurisdictionCode, country, registrationIdentifier, simulatedScenario } = req.body as {
      companyName?: string;
      jurisdictionCode?: string;
      country?: string;
      registrationIdentifier?: string;
      simulatedScenario?: 'verified' | 'mismatch' | 'pending_review' | 'unavailable';
    };

    if (!companyName?.trim() || !registrationIdentifier?.trim()) {
      return res.status(400).json({ error: 'Company name, country, and registration number are required.' });
    }

    const cleanReg = registrationIdentifier.trim();
    if (cleanReg.length < 4) {
      return res.status(400).json({ error: 'Registration number looks too short (minimum 4 characters).' });
    }

    const db = demoStore.getDatabase();
    const jur = db.jurisdictions.find((j) => j.code === jurisdictionCode || j.countryName === country);
    const worldMatch = findWorldCountry(jurisdictionCode || country);
    const resolvedCountry = jur?.countryName || worldMatch?.name || country || 'International';
    const resolvedCode = jur?.code || worldMatch?.code || jurisdictionCode || 'CH';

    const simResult = simulateCompanyRegistryCheck({
      companyName: companyName.trim(),
      registrationIdentifier: cleanReg,
      jurisdictionCode: resolvedCode,
      jurisdiction: jur,
      simulatedScenario,
    });

    res.json({
      verified: simResult.outcome === 'verified',
      outcome: simResult.outcome,
      status: simResult.outcome === 'verified' ? 'demo_verified' : 'demo_pending',
      companyName: companyName.trim(),
      country: resolvedCountry,
      jurisdictionCode: resolvedCode,
      registrationIdentifier: cleanReg.toUpperCase(),
      registrySource: simResult.adapterArchitectureTarget,
      message: simResult.userMessage,
      checkedAt: simResult.checkedAt,
    });
  });

  // Email OTP Verification (Demo Workflow)
  app.post('/api/auth/send-email-code', (req, res) => {
    const { email } = req.body as { email?: string };
    if (!email?.trim() || !email.includes('@')) {
      return res.status(400).json({ error: 'Please enter a valid work email address.' });
    }
    const cleanEmail = email.trim().toLowerCase();
    const code = String(Math.floor(100000 + Math.random() * 900000));
    pendingEmailCodes.set(cleanEmail, {
      code,
      verified: false,
      expiresAt: Date.now() + 15 * 60 * 1000,
    });
    res.json({
      ok: true,
      email: cleanEmail,
      demoCodePreview: code,
      message: `Verification code generated for ${cleanEmail}.`,
    });
  });

  app.post('/api/auth/verify-email-code', (req, res) => {
    const { email, code } = req.body as { email?: string; code?: string };
    const cleanEmail = (email || '').trim().toLowerCase();
    const record = pendingEmailCodes.get(cleanEmail);
    if (!cleanEmail || !code?.trim()) {
      return res.status(400).json({ error: 'Email and 6-digit code are required.' });
    }
    if (!record || record.expiresAt < Date.now()) {
      return res.status(400).json({ error: 'Please request a fresh verification code first.' });
    }
    if (record.code !== code.trim()) {
      return res.status(400).json({ error: 'Code does not match. Check the demo verification code.' });
    }
    record.verified = true;
    res.json({ verified: true, email: cleanEmail });
  });

  // Password Reset Request & Confirm
  app.post('/api/auth/password-reset/request', (req, res) => {
    const { email } = req.body as { email?: string };
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    const db = demoStore.getDatabase();
    const user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user) {
      // Return consistent success response to avoid account enumeration while exposing reset note cleanly in demo
      return res.json({ ok: true, message: 'If an account matches that email, a reset code has been generated.' });
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    pendingResetCodes.set(cleanEmail, {
      code,
      userId: user.id,
      expiresAt: Date.now() + 15 * 60 * 1000,
    });
    res.json({
      ok: true,
      demoResetCodePreview: code,
      message: `Reset code generated for ${cleanEmail}. Enter the code and your new password to complete reset.`,
    });
  });

  app.post('/api/auth/password-reset/confirm', (req, res) => {
    const { email, code, newPassword } = req.body as { email?: string; code?: string; newPassword?: string };
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !code?.trim() || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'Email, valid reset code, and a new password (min 6 chars) are required.' });
    }
    const record = pendingResetCodes.get(cleanEmail);
    if (!record || record.expiresAt < Date.now() || record.code !== code.trim()) {
      return res.status(400).json({ error: 'Invalid or expired reset code.' });
    }
    const db = demoStore.getDatabase();
    const user = db.users.find((u) => u.id === record.userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    user.passwordHash = hashPassword(newPassword);
    user.demoPassword = undefined;
    pendingResetCodes.delete(cleanEmail);
    demoStore.saveDatabase(db);
    res.json({ ok: true, message: 'Password updated cleanly. You can now sign in.' });
  });

  // Credentials Login
  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    if (!email?.trim() || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const db = demoStore.getDatabase();
    const user = db.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) {
      return res.status(401).json({ error: 'No account found with that email.' });
    }
    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'This account has been suspended by an administrator.' });
    }
    if ((user.passwordHash || user.demoPassword) && !verifyUserPassword(password, user)) {
      return res.status(401).json({ error: 'Incorrect password.' });
    }
    const membership = db.memberships.find((m) => m.userId === user.id);
    const org =
      db.organizations.find((o) => o.id === membership?.organizationId) ||
      db.organizations.find((o) => o.accountType === user.accountType) ||
      db.organizations[0];

    if (org.verificationStatus === 'suspended') {
      return res.status(403).json({ error: 'Organization workspace is currently suspended.' });
    }

    const role: UserRole =
      membership?.role ||
      (org.accountType === 'business'
        ? 'business_owner'
        : org.accountType === 'investor'
        ? 'investor_analyst'
        : 'credit_analyst');

    const token = signSessionToken({ userId: user.id, organizationId: org.id, role });
    res.json({
      token,
      user: sanitizeUser(user),
      organization: org,
      role,
    });
  });

  // Development Demo Session Token Issuer (Blocked when DISABLE_DEMO_SWITCHER=true / VITE_ENABLE_DEMO_SWITCHER=false — US-50 / TC-61)
  app.post('/api/auth/demo-session', (req, res) => {
    if (process.env.DISABLE_DEMO_SWITCHER === 'true' || process.env.VITE_ENABLE_DEMO_SWITCHER === 'false') {
      return res.status(403).json({
        error: 'Instant Demo Switcher is disabled in live production mode.',
      });
    }
    const { userId, orgId, role } = req.body as { userId?: string; orgId?: string; role?: UserRole };
    if (!userId || !orgId || !role || !VALID_ROLES.includes(role)) {
      return res.status(400).json({ error: 'Valid demo userId, orgId, and role are required.' });
    }
    const db = demoStore.getDatabase();
    const user = db.users.find((u) => u.id === userId);
    const org = db.organizations.find((o) => o.id === orgId);
    if (!user || !org) {
      return res.status(404).json({ error: 'Demo user or organization not found.' });
    }
    if (user.status === 'suspended' || org.verificationStatus === 'suspended') {
      return res.status(403).json({ error: 'Demo user or organization is currently suspended.' });
    }
    if (!isRoleAllowedForUserOrg(user.id, org.id, role)) {
      return res.status(403).json({ error: 'Requested role is not valid for this demo user.' });
    }
    const token = signSessionToken({ userId: user.id, organizationId: org.id, role });
    res.json({ token, user: sanitizeUser(user), organization: org, role });
  });

  // Logout (revokes current Bearer token)
  app.post('/api/auth/logout', (req, res) => {
    const authHeader = req.header('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) {
      revokedTokens.add(token);
    }
    res.json({ ok: true });
  });

  // Sign-Up (creates User with salted scrypt passwordHash, Organization, Membership, and Company)
  app.post('/api/auth/register', (req, res) => {
    const {
      fullName,
      email,
      password,
      accountType,
      institutionType,
      organizationName,
      country,
      jurisdictionCode,
      primaryCurrency,
      sector,
      legalForm,
      address,
      establishmentDate,
      employeeCount,
      annualTurnover,
      balanceSheetTotal,
      representativePosition,
      registrationIdentifier,
      employeeRange,
      businessSummary,
      contactPhone,
      registryVerified,
      emailVerified,
      legalAuthorityDeclared,
      mandate,
    } = req.body as {
      fullName: string;
      email: string;
      password?: string;
      accountType: AccountType;
      institutionType?: InstitutionType;
      organizationName: string;
      country: string;
      jurisdictionCode: string;
      primaryCurrency: string;
      sector?: string;
      legalForm?: string;
      address?: string;
      establishmentDate?: string;
      employeeCount?: number;
      annualTurnover?: number;
      balanceSheetTotal?: number;
      representativePosition?: string;
      registrationIdentifier?: string;
      employeeRange?: string;
      businessSummary?: string;
      contactPhone?: string;
      registryVerified?: boolean;
      emailVerified?: boolean;
      legalAuthorityDeclared?: boolean;
      mandate?: Record<string, unknown>;
    };

    if (!email?.trim() || !organizationName?.trim()) {
      return res.status(400).json({ error: 'Company/organization name and email address are required.' });
    }
    if (accountType !== 'business' && !fullName?.trim()) {
      return res.status(400).json({ error: 'Contact full name is required.' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    if ((accountType === 'lender' || accountType === 'investor') && mandate && typeof mandate === 'object') {
      const m = mandate as { minTicket?: number; maxTicket?: number };
      if (
        m.minTicket !== undefined &&
        m.maxTicket !== undefined &&
        Number(m.minTicket) > Number(m.maxTicket)
      ) {
        return res.status(400).json({ error: 'Invalid mandate configuration: minTicket cannot exceed maxTicket.' });
      }
    }

    const db = demoStore.getDatabase();
    if (db.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const resolvedFullName = fullName?.trim() || email.trim().split('@')[0] || 'Authorized Representative';
    const userId = `usr-${Date.now()}`;
    const orgId = `org-${Date.now()}`;
    const defaultRole: UserRole =
      accountType === 'business'
        ? 'business_owner'
        : accountType === 'partner'
        ? 'accountant'
        : accountType === 'lender'
        ? 'credit_analyst'
        : 'investor_analyst';

    const emailRecord = pendingEmailCodes.get(email.trim().toLowerCase());
    const isEmailVerified = Boolean(emailVerified || emailRecord?.verified);
    if (accountType === 'business' && !isEmailVerified) {
      return res.status(400).json({ error: 'Please verify your email address with the 6-digit verification code first.' });
    }
    // Business registration explicitly defers commercial registry verification until initiating a financing request
    const isRegistryVerified = accountType === 'business' ? false : Boolean(registryVerified);

    const sanitizedAttribution = sanitizeAcquisitionAttribution(
      (req.body as { acquisitionQuery?: Record<string, unknown> }).acquisitionQuery
    );
    const validatedHandoff = validatePlgHandoffPayload(
      (req.body as { plgHandoff?: unknown }).plgHandoff
    );
    const effectivePrimaryCurrency = primaryCurrency || validatedHandoff?.currency || '';

    const newUser: User = {
      id: userId,
      email: email.trim(),
      fullName: resolvedFullName,
      accountType,
      preferredLocale: 'en-US',
      preferredTimeZone: 'UTC',
      preferredDateFormat: 'YYYY-MM-DD',
      preferredCurrencyDisplay: effectivePrimaryCurrency,
      emailVerified: isEmailVerified,
      legalAuthorityDeclared: Boolean(legalAuthorityDeclared ?? true),
      status: 'active',
      aiCalibrationCompletedAt: null,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    const empNum = Number(employeeCount || 15);
    const classResult = classifyCompanySize({
      employeeCount: empNum,
      annualTurnover: annualTurnover !== undefined ? Number(annualTurnover) : null,
      balanceSheetTotal: balanceSheetTotal !== undefined ? Number(balanceSheetTotal) : null,
      countryCode: jurisdictionCode || 'CH',
      rules: db.classificationRules,
    });

    const newOrg = {
      id: orgId,
      name: organizationName.trim(),
      accountType,
      institutionType: accountType === 'lender' ? institutionType || 'commercial_bank' : undefined,
      businessSubcategory: accountType === 'business' ? classResult.size : undefined,
      country: country || 'Global / Configurable',
      jurisdictionCode: jurisdictionCode || 'CH',
      primaryCurrency: effectivePrimaryCurrency,
      preferredLanguage: 'en',
      verificationStatus: (accountType === 'business'
        ? 'demo_pending'
        : isRegistryVerified && isEmailVerified
        ? 'demo_verified'
        : 'demo_pending') as 'unverified' | 'demo_verified' | 'demo_pending',
      savedOpportunityIds: [],
      acquisitionSource: sanitizedAttribution.channel,
      isDemo: false,
      planTier: (accountType === 'business'
        ? 'free_core'
        : accountType === 'partner'
        ? 'partner_starter_1_client'
        : accountType === 'lender'
        ? 'institution_saas'
        : 'investor_discovery') as SubscriptionPlanTier,
      aiSpreadingCreditsRemaining: accountType === 'lender' ? 10 : 0,
      mandate: accountType !== 'business' ? (mandate as never) : undefined,
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    db.organizations.push(newOrg);
    db.memberships.push({
      id: `mem-${Date.now()}`,
      userId,
      organizationId: orgId,
      role: defaultRole,
      isPrimary: true,
    });

    if (accountType === 'business') {
      const newCompanyId = `comp-${Date.now()}`;
      db.companies.push({
        id: newCompanyId,
        organizationId: orgId,
        legalName: organizationName.trim(),
        legalForm: legalForm || '',
        registrationIdentifier: registrationIdentifier?.trim() || '',
        taxIdentifier: 'Pending',
        country: country || 'Switzerland',
        jurisdictionCode: jurisdictionCode || 'CH',
        address: address || '',
        sector: sector || 'General Commercial',
        incorporationYear: establishmentDate ? Number(establishmentDate.slice(0, 4)) || 2022 : 2022,
        establishmentDate: establishmentDate || '',
        employeeCount: empNum,
        employeeRange: employeeRange || (empNum < 10 ? '1–9' : empNum < 50 ? '10–49' : '50–249'),
        annualTurnover: annualTurnover !== undefined ? Number(annualTurnover) : undefined,
        balanceSheetTotal: balanceSheetTotal !== undefined ? Number(balanceSheetTotal) : undefined,
        revenueRange: 'Pending Financial Diagnostic',
        companySize: classResult.size,
        sizeClassificationStatus: classResult.status,
        sizeClassificationExplanation: classResult.explanation,
        beneficialOwnersCount: 1,
        contactName: resolvedFullName,
        representativePosition: representativePosition || 'Managing Director',
        contactEmail: email.trim(),
        contactPhone: contactPhone || '',
        businessSummary: businessSummary || 'Company workspace activated via email verification. Official registration check occurs upon financing request.',
        preferredCurrency: primaryCurrency || '',
        preferredLanguage: 'en',
        verificationStatus: 'demo_pending',
        registryOutcome: 'pending_review',
        registryVerified: false,
        emailVerified: isEmailVerified,
        verificationChecklist: [
          { id: `vc-${Date.now()}-1`, label: 'Account email verified', completed: isEmailVerified, demoNote: 'Email verification complete' },
          { id: `vc-${Date.now()}-2`, label: 'Official company identity verification (Verified on financing request)', completed: false, demoNote: 'Triggered when initiating a financing request' },
        ],
        isDemoFictional: true,
      });
      db.classificationHistory = db.classificationHistory ?? [];
      db.classificationHistory.unshift({
        id: `chist-${Date.now()}`,
        companyId: newCompanyId,
        previousSize: null,
        newSize: classResult.size,
        ambiguousFlag: classResult.ambiguousFlag,
        explanation: classResult.explanation,
        changedBy: 'Automated Classification Engine',
        changedAt: new Date().toISOString(),
      });
    }

    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      organizationId: orgId,
      actorUserId: userId,
      actorName: resolvedFullName,
      actorRole: defaultRole,
      actionType: 'organization.registered',
      entityType: 'Organization',
      entityId: orgId,
      summary: `Registered ${accountType} workspace "${organizationName.trim()}" (${country || 'Configurable'}).`,
      timestamp: new Date().toISOString(),
    });

    demoStore.saveDatabase(db);
    const token = signSessionToken({ userId, organizationId: orgId, role: defaultRole });
    res.json({ token, user: sanitizeUser(newUser), organization: newOrg, role: defaultRole });
  });

  // Update Organization Profile / Mandate (Lender or Investor)
  app.put('/api/organizations/profile', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const org = db.organizations.find((o) => o.id === actor.organizationId)!;

    const { name, country, jurisdictionCode, primaryCurrency, mandate } = req.body as {
      name?: string;
      country?: string;
      jurisdictionCode?: string;
      primaryCurrency?: string;
      mandate?: typeof org.mandate;
    };
    if (name?.trim()) org.name = name.trim();
    if (country) org.country = country;
    if (jurisdictionCode) org.jurisdictionCode = jurisdictionCode;
    if (primaryCurrency) org.primaryCurrency = primaryCurrency;
    if (mandate) org.mandate = { ...(org.mandate || {}), ...mandate };

    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'organization.profile_updated', 'Organization', org.id, `Updated organization profile & mandate for ${org.name}.`);
    res.json({ organization: org });
  });

  // Save / Unsave Opportunity Bookmark (Lenders & Investors)
  app.post('/api/opportunities/save', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const { itemId } = req.body as { itemId?: string };
    if (!itemId) return res.status(400).json({ error: 'itemId is required.' });
    const db = demoStore.getDatabase();
    const org = db.organizations.find((o) => o.id === actor.organizationId)!;

    const current = new Set(org.savedOpportunityIds ?? []);
    let saved = false;
    if (current.has(itemId)) {
      current.delete(itemId);
    } else {
      current.add(itemId);
      saved = true;
    }
    org.savedOpportunityIds = Array.from(current);
    demoStore.saveDatabase(db);
    res.json({ saved, savedOpportunityIds: org.savedOpportunityIds });
  });

  // Company Verification inside Workspace
  app.post('/api/company/:id/verify', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const company = db.companies.find((c) => c.id === req.params.id);
    if (!company) return res.status(404).json({ error: 'Company not found.' });
    if (company.organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Unauthorized: organization isolation enforced.' });
    }
    const { registryVerified, emailVerified, registryOutcome } = req.body as {
      registryVerified?: boolean;
      emailVerified?: boolean;
      registryOutcome?: 'verified' | 'mismatch' | 'pending_review' | 'unavailable';
    };
    if (registryVerified !== undefined) company.registryVerified = registryVerified;
    if (emailVerified !== undefined) company.emailVerified = emailVerified;
    if (registryOutcome !== undefined) company.registryOutcome = registryOutcome;
    company.verificationChecklist = company.verificationChecklist.map((item) => {
      if (item.label.toLowerCase().includes('registry') || item.label.toLowerCase().includes('registration') || item.label.toLowerCase().includes('identity')) {
        return { ...item, completed: Boolean(company.registryVerified) };
      }
      if (item.label.toLowerCase().includes('email')) {
        return { ...item, completed: Boolean(company.emailVerified ?? true) };
      }
      return { ...item, completed: true };
    });
    company.verificationStatus = company.registryVerified ? 'demo_verified' : 'demo_pending';
    const org = db.organizations.find((o) => o.id === company.organizationId);
    if (org) org.verificationStatus = company.registryVerified ? 'demo_verified' : 'demo_pending';
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'company.verified', 'Company', company.id, `Updated identity verification status for ${company.legalName} (${company.verificationStatus}).`);
    res.json({ company });
  });

  // Update company profile (organization-scoped)
  app.put('/api/company/:id', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const company = db.companies.find((c) => c.id === req.params.id);
    if (!company) return res.status(404).json({ error: 'Company not found.' });
    if (company.organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Unauthorized: organization isolation enforced.' });
    }

    const updates = req.body as Partial<Company>;
    Object.assign(company, {
      legalName: updates.legalName ?? company.legalName,
      legalForm: updates.legalForm ?? company.legalForm,
      registrationIdentifier: updates.registrationIdentifier ?? company.registrationIdentifier,
      taxIdentifier: updates.taxIdentifier ?? company.taxIdentifier,
      country: updates.country ?? company.country,
      jurisdictionCode: updates.jurisdictionCode ?? company.jurisdictionCode,
      address: updates.address ?? company.address,
      sector: updates.sector ?? company.sector,
      incorporationYear: updates.incorporationYear ?? company.incorporationYear,
      establishmentDate: updates.establishmentDate ?? company.establishmentDate,
      employeeCount: updates.employeeCount ?? company.employeeCount,
      employeeRange: updates.employeeRange ?? company.employeeRange,
      annualTurnover:
        updates.annualTurnover === null
          ? undefined
          : (updates.annualTurnover ?? company.annualTurnover),
      balanceSheetTotal:
        updates.balanceSheetTotal === null
          ? undefined
          : (updates.balanceSheetTotal ?? company.balanceSheetTotal),
      revenueRange: updates.revenueRange ?? company.revenueRange,
      beneficialOwnersCount: updates.beneficialOwnersCount ?? company.beneficialOwnersCount,
      contactName: updates.contactName ?? company.contactName,
      representativePosition: updates.representativePosition ?? company.representativePosition,
      contactEmail: updates.contactEmail ?? company.contactEmail,
      contactPhone: updates.contactPhone ?? company.contactPhone,
      businessSummary: updates.businessSummary ?? company.businessSummary,
      preferredCurrency: updates.preferredCurrency ?? company.preferredCurrency,
      preferredLanguage: updates.preferredLanguage ?? company.preferredLanguage,
      verificationChecklist: updates.verificationChecklist ?? company.verificationChecklist,
      verificationStatus: updates.verificationStatus ?? company.verificationStatus,
    });

    if (
      updates.employeeCount !== undefined ||
      updates.annualTurnover !== undefined ||
      updates.balanceSheetTotal !== undefined ||
      updates.jurisdictionCode !== undefined
    ) {
      if (company.sizeClassificationStatus !== 'overridden') {
        const resClass = classifyCompanySize({
          employeeCount: company.employeeCount,
          annualTurnover: company.annualTurnover,
          balanceSheetTotal: company.balanceSheetTotal,
          countryCode: company.jurisdictionCode,
          rules: db.classificationRules,
        });
        company.companySize = resClass.size;
        company.sizeClassificationStatus = resClass.status;
        company.sizeClassificationExplanation = resClass.explanation;
      }
    }

    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'company.updated', 'Company', company.id, `Updated company profile for ${company.legalName}.`);
    res.json({ company });
  });

  // Manual Company Size Classification Override (Operations Admin / Institution Admin)
  app.post('/api/company/:id/classify-override', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (!['operations_admin', 'institution_admin', 'credit_committee', 'risk_officer'].includes(actor.role)) {
      return res.status(403).json({ error: 'Authorized administrator or risk role required to override company size classification.' });
    }
    const { newSize, overrideReason } = req.body as {
      newSize: CompanySizeCategory;
      overrideReason: string;
    };
    if (!overrideReason?.trim()) {
      return res.status(400).json({ error: 'Justification is required when manually overriding company size classification.' });
    }
    const db = demoStore.getDatabase();
    const company = db.companies.find((c) => c.id === req.params.id);
    if (!company) return res.status(404).json({ error: 'Company not found.' });

    const prevSize = company.companySize;
    company.companySize = newSize;
    company.sizeClassificationStatus = 'overridden';
    company.sizeClassificationExplanation = `Manually classified as ${newSize} by ${actor.userName}: ${overrideReason.trim()}`;

    db.classificationHistory = db.classificationHistory ?? [];
    const entry: ClassificationHistoryEntry = {
      id: `chist-${Date.now()}`,
      companyId: company.id,
      previousSize: prevSize,
      newSize,
      ambiguousFlag: false,
      explanation: company.sizeClassificationExplanation,
      overrideReason: overrideReason.trim(),
      changedBy: actor.userName,
      changedAt: new Date().toISOString(),
    };
    db.classificationHistory.unshift(entry);
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'company.classification_overridden', 'Company', company.id, `Overrode ${company.legalName} size from ${prevSize} to ${newSize}: ${overrideReason.trim()}`);
    res.json({ company, historyEntry: entry });
  });

  // Create or update FinancingApplication (Business Wizard + 3-Channel Marketplace + Per-Bank Participations)
  app.post('/api/applications', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.accountType !== 'business' && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only Business accounts can create or edit financing requests.' });
    }

    const db = demoStore.getDatabase();
    const company = db.companies.find((c) => c.organizationId === actor.organizationId);
    if (!company) return res.status(400).json({ error: 'No company profile found for this organization.' });

    const payload = req.body as Partial<FinancingApplication> & {
      sources?: { label: string; amount: number; evidenceAttached: boolean }[];
      uses?: { label: string; amount: number; evidenceAttached: boolean }[];
      advisoryId?: string;
    };

    const id = payload.id || `FIN-2026-${Math.floor(100000 + Math.random() * 899999)}`;
    const existingIdx = db.applications.findIndex((a) => a.id === id);
    if (existingIdx >= 0 && db.applications[existingIdx].organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Forbidden: cannot modify another organization application.' });
    }

    const now = new Date().toISOString();
    const rawCurrency = typeof payload.currency === 'string' ? payload.currency.trim().toUpperCase() : '';
    if (!/^[A-Z]{3}$/.test(rawCurrency)) {
      return res.status(400).json({ error: 'A valid ISO 4217 currency code must be selected for this financing request.' });
    }
    const currency = rawCurrency;
    const amount = Number(payload.amount || 0);
    if (amount <= 0) {
      return res.status(400).json({ error: 'Financing amount must be greater than zero.' });
    }
    const status: ApplicationStatus = payload.status === 'draft' ? 'draft' : 'new';

    const newApp: FinancingApplication = {
      id,
      companyId: company.id,
      organizationId: actor.organizationId,
      financingType: payload.financingType || 'debt_loan',
      amount,
      currency,
      purpose: payload.purpose || 'General corporate financing',
      desiredTermMonths: Number(payload.desiredTermMonths || 36),
      repaymentStructure: payload.repaymentStructure || 'Monthly annuity (illustrative)',
      targetDate: payload.targetDate || '2027-02-28',
      operatingCountry: payload.operatingCountry || company.country,
      jurisdictionCode: payload.jurisdictionCode || company.jurisdictionCode,
      projectTotalCost: Number(payload.projectTotalCost || amount),
      ownFunds: Number(payload.ownFunds || 0),
      expectedProjectRevenue: payload.expectedProjectRevenue ? Number(payload.expectedProjectRevenue) : undefined,
      repaymentOrEquityPlan: payload.repaymentOrEquityPlan || 'Operating cash flow',
      collateralInfo: payload.collateralInfo ?? (existingIdx >= 0 ? db.applications[existingIdx].collateralInfo : undefined),
      assetLeaseDetails: payload.assetLeaseDetails ?? (existingIdx >= 0 ? db.applications[existingIdx].assetLeaseDetails : undefined),
      factoringDetails: payload.factoringDetails ?? (existingIdx >= 0 ? db.applications[existingIdx].factoringDetails : undefined),
      status,
      priority: payload.priority || 'standard',
      visibilityScope: payload.visibilityScope || 'selected_institutions',
      selectedTargetOrgIds: payload.selectedTargetOrgIds || [],
      disclosureConfirmedAt: status !== 'draft' ? now : undefined,
      publicTeaser: {
        anonymizedLabel: `${company.sector} Enterprise (${company.jurisdictionCode}-${id.slice(-3)})`,
        sector: company.sector,
        companySize: company.companySize || 'small',
        country: payload.operatingCountry || company.country,
        region: db.jurisdictions.find((j) => j.code === (payload.jurisdictionCode || company.jurisdictionCode))?.region || 'Europe',
        financingType: payload.financingType || 'debt_loan',
        amountRangeLabel: `${currency} ${Math.round(amount * 0.85).toLocaleString()} – ${Math.round(amount * 1.15).toLocaleString()}`,
        currency,
        highLevelPurpose: (() => {
          let safePurpose = (payload.purpose || 'Business financing').slice(0, 90);
          for (const secret of [
            company.legalName,
            company.registrationIdentifier,
            company.taxIdentifier,
            company.contactEmail,
            company.contactPhone,
          ]) {
            if (secret && secret.trim().length >= 3) {
              safePurpose = safePurpose.replaceAll(secret.trim(), '[Redacted]');
            }
          }
          return safePurpose;
        })(),
        termLabel: `${Number(payload.desiredTermMonths || 36)} months (illustrative)`,
      },
      createdAt: existingIdx >= 0 ? db.applications[existingIdx].createdAt : now,
      updatedAt: now,
      statusHistory:
        existingIdx >= 0
          ? [...db.applications[existingIdx].statusHistory, { status, changedBy: actor.userName, changedAt: now, note: status === 'draft' ? 'Updated draft.' : 'Submitted financing request.' }]
          : [{ status, changedBy: actor.userName, changedAt: now, note: status === 'draft' ? 'Saved as draft.' : 'Submitted financing request.' }],
    };

    if (existingIdx >= 0) {
      db.applications[existingIdx] = newApp;
    } else {
      db.applications.unshift(newApp);
    }

    if (payload.sources && payload.uses) {
      const suIdx = db.sourcesUses.findIndex((s) => s.applicationId === id);
      const suRecord = {
        id: `su-${id}`,
        applicationId: id,
        currency,
        sources: payload.sources.map((s, i) => ({ id: `s-${i}`, ...s })),
        uses: payload.uses.map((u, i) => ({ id: `u-${i}`, ...u })),
      };
      if (suIdx >= 0) db.sourcesUses[suIdx] = suRecord;
      else db.sourcesUses.push(suRecord);
    }

    // Create isolated per-bank participation records and explicit consent grants
    db.applicationParticipations = db.applicationParticipations ?? [];
    if (status !== 'draft' && newApp.selectedTargetOrgIds.length > 0) {
      for (const targetOrgId of newApp.selectedTargetOrgIds) {
        const targetOrg = db.organizations.find((o) => o.id === targetOrgId);
        if (!targetOrg) continue;
        const alreadyGranted = db.accessGrants.some(
          (g) => g.applicationId === id && g.granteeOrgId === targetOrgId && g.status === 'active'
        );
        if (!alreadyGranted) {
          db.accessGrants.push({
            id: `ag-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            applicationId: id,
            granteeOrgId: targetOrgId,
            granteeOrgName: targetOrg.name,
            grantedByOrgId: actor.organizationId,
            grantedCategories: ['Company Profile', 'Financial Statements', 'Business Plan', 'Documents', 'Sources & Uses'],
            purpose: `Direct submission evaluation for ${id}`,
            consentTimestamp: now,
            expiresAt: new Date(Date.now() + 90 * 86400000).toISOString(),
            status: 'active',
          });
        }
        const partExists = db.applicationParticipations.some(
          (p) => p.applicationId === id && p.bankOrgId === targetOrgId
        );
        if (!partExists && targetOrg.accountType === 'lender') {
          const part: ApplicationBankParticipation = {
            id: `part-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            applicationId: id,
            bankOrgId: targetOrgId,
            bankOrgName: targetOrg.name,
            institutionType: targetOrg.institutionType || 'commercial_bank',
            sharedAt: now,
            accessStatus: 'approved',
            reviewStatus: 'new',
            decisionStatus: 'pending',
            requestedDocumentIds: [],
            updatedAt: now,
          };
          db.applicationParticipations.unshift(part);
        }
      }
    }

    // Optional guarantee interest attachment from Financing Request Wizard (without altering financing amount or ML risk scores)
    const guaranteeInterest = (req.body as {
      guaranteeInterest?: {
        enabled?: boolean;
        candidateProgrammeIds?: string[];
        consentSharedWithBanks?: boolean;
      };
    }).guaranteeInterest;

    if (status !== 'draft' && guaranteeInterest?.enabled && Array.isArray(guaranteeInterest.candidateProgrammeIds)) {
      db.guaranteeApplications = db.guaranteeApplications ?? [];
      db.guaranteeApplicationDocuments = db.guaranteeApplicationDocuments ?? [];
      db.guaranteeApplicationEvents = db.guaranteeApplicationEvents ?? [];
      for (const progId of guaranteeInterest.candidateProgrammeIds.slice(0, 6)) {
        const prog = (db.guaranteeProgrammes ?? []).find((p) => p.id === progId);
        if (!prog) continue;
        const alreadyLinked = db.guaranteeApplications.some(
          (ga) => ga.linkedFinancingApplicationId === id && ga.programmeId === progId && ga.organizationId === actor.organizationId
        );
        if (alreadyLinked) continue;
        const inst = (db.guaranteeInstitutions ?? []).find((i) => i.id === prog.institutionId);
        const gaId = `gapp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
        let estCovered: number | null = null;
        let estUncovered: number | null = null;
        if (
          prog.coveragePctMax !== null &&
          prog.coverageBasis === 'principal_based' &&
          (!prog.currency || prog.currency === currency)
        ) {
          const calc = calculateGuaranteeExposure({
            currency,
            mode: 'principal_based',
            requestedLoanAmount: amount,
            guaranteePct: prog.coveragePctMax,
            capAmount: prog.capAmount,
            capCurrency: prog.currency,
          });
          if (calc.valid) {
            estCovered = calc.effectiveCoveredAmount;
            estUncovered = calc.uncoveredExposure;
          }
        }
        const gApp: GuaranteeApplication = {
          id: gaId,
          companyId: company.id,
          organizationId: actor.organizationId,
          programmeId: prog.id,
          programmeName: prog.name,
          institutionName: inst?.name || prog.institutionId,
          countryCode: prog.countryCode,
          linkedFinancingApplicationId: id,
          linkedLenderOrgIds: newApp.selectedTargetOrgIds,
          financingCurrency: currency,
          requestedFinancingAmount: amount,
          estimatedCoveredAmount: estCovered,
          estimatedUncoveredAmount: estUncovered,
          manualStatus: guaranteeInterest.consentSharedWithBanks ? 'submitted_to_bank_partner' : 'draft_checklist',
          statusReportingLabel: 'Self-Reported',
          consentSharedWithBanks: Boolean(guaranteeInterest.consentSharedWithBanks),
          consentTimestamp: guaranteeInterest.consentSharedWithBanks ? now : undefined,
          notes: `Attached during financing request ${id} submission.`,
          isDemo: prog.isDemo,
          createdAt: now,
          updatedAt: now,
        };
        db.guaranteeApplications.unshift(gApp);
        const progDocs = (db.guaranteeProgrammeDocuments ?? []).filter((pd) => pd.programmeId === prog.id);
        for (const pd of progDocs) {
          db.guaranteeApplicationDocuments.push({
            id: `gdoc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            guaranteeApplicationId: gaId,
            programmeDocumentId: pd.id,
            documentName: pd.documentName,
            category: pd.category,
            isMandatory: pd.isMandatory,
            status: 'missing',
            updatedAt: now,
          });
        }
        db.guaranteeApplicationEvents.unshift({
          id: `gevt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          guaranteeApplicationId: gaId,
          eventType: 'created_with_financing_request',
          summary: `Created candidate guarantee application alongside financing request ${id}${guaranteeInterest.consentSharedWithBanks ? ' (consent granted to share with selected banks)' : ''}.`,
          actorName: actor.userName,
          actorRole: actor.role,
          createdAt: now,
        });
      }
    }

    if (payload.advisoryId) {
      const advCase = (db.advisoryCases ?? []).find(
        (ac) => ac.id === payload.advisoryId && (actor.role === 'operations_admin' || ac.organizationId === actor.organizationId)
      );
      if (advCase) {
        advCase.linkedApplicationId = id;
        advCase.status = status === 'draft' ? 'in_preparation' : 'submitted_to_marketplace';
        advCase.updatedAt = now;
        advCase.nextSteps = advCase.nextSteps.map((step) =>
          step.id === 'step-submit'
            ? { ...step, completed: status !== 'draft', linkTo: `/business/financing-requests/${id}` }
            : step
        );
      }
    }

    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      status === 'draft' ? 'application.draft_saved' : 'application.submitted',
      'FinancingApplication',
      id,
      `${status === 'draft' ? 'Saved draft' : 'Submitted'} financing request ${id} (${currency} ${amount.toLocaleString()}) via ${newApp.visibilityScope}.`
    );

    res.json({ application: newApp });
  });

  // Withdraw Financing Application (Owning Business only)
  app.post('/api/applications/:id/withdraw', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const appRecord = db.applications.find((a) => a.id === req.params.id);
    if (!appRecord) return res.status(404).json({ error: 'Application not found.' });
    if (appRecord.organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only the owning business organization can withdraw this application.' });
    }
    if (['approved', 'declined', 'withdrawn'].includes(appRecord.status)) {
      return res.status(400).json({ error: `Cannot withdraw application from status "${appRecord.status}".` });
    }

    const { reason } = req.body as { reason?: string };
    const now = new Date().toISOString();
    appRecord.status = 'withdrawn';
    appRecord.updatedAt = now;
    appRecord.statusHistory.push({
      status: 'withdrawn',
      changedBy: actor.userName,
      changedAt: now,
      note: reason?.trim() || 'Withdrawn by business applicant.',
    });

    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'application.withdrawn',
      'FinancingApplication',
      appRecord.id,
      `Withdrew financing request ${appRecord.id}${reason ? `: ${reason}` : ''}.`
    );
    res.json({ application: appRecord });
  });

  // Update Application Status or Assignment (Per-Bank Isolated Participation for Lenders)
  app.patch('/api/applications/:id', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const appRecord = db.applications.find((a) => a.id === req.params.id);
    if (!appRecord) return res.status(404).json({ error: 'Application not found.' });

    const isOwner = appRecord.organizationId === actor.organizationId;
    const isAuthorizedLender =
      (actor.accountType === 'lender' && hasActiveAccessToApplication(actor.organizationId, appRecord, db.accessGrants)) ||
      actor.role === 'operations_admin';

    if (!isOwner && !isAuthorizedLender) {
      return res.status(403).json({ error: 'Forbidden: access grant required.' });
    }

    const { status, assignedOfficerId, assignedOfficerName, priority, note, visibilityScope, selectedTargetOrgIds } =
      req.body as {
        status?: ApplicationStatus;
        assignedOfficerId?: string;
        assignedOfficerName?: string;
        priority?: 'standard' | 'priority';
        note?: string;
        visibilityScope?: FinancingApplication['visibilityScope'];
        selectedTargetOrgIds?: string[];
      };

    const now = new Date().toISOString();

    if (actor.accountType === 'lender') {
      db.applicationParticipations = db.applicationParticipations ?? [];
      let part = db.applicationParticipations.find(
        (p) => p.applicationId === appRecord.id && p.bankOrgId === actor.organizationId
      );
      if (!part) {
        const bankOrg = db.organizations.find((o) => o.id === actor.organizationId);
        part = {
          id: `part-${Date.now()}`,
          applicationId: appRecord.id,
          bankOrgId: actor.organizationId,
          bankOrgName: bankOrg?.name || 'Financial Institution',
          institutionType: bankOrg?.institutionType || 'commercial_bank',
          sharedAt: now,
          accessStatus: 'approved',
          reviewStatus: 'under_review',
          underwritingStatus: 'under_review',
          decisionStatus: 'pending',
          requestedDocumentIds: [],
          updatedAt: now,
        };
        db.applicationParticipations.push(part);
      }

      if (status) {
        part.underwritingStatus = status;
        if (status === 'documents_requested') part.reviewStatus = 'documents_requested';
        else if (status === 'approved') part.reviewStatus = 'accepted';
        else if (status === 'declined') part.reviewStatus = 'rejected';
        else if (status === 'new' || status === 'under_review' || status === 'financial_analysis' || status === 'awaiting_decision') {
          part.reviewStatus = 'under_review';
        }
        appendAudit(
          actor.organizationId,
          actor,
          'participation.status_changed',
          'ApplicationBankParticipation',
          part.id,
          `Updated ${part.bankOrgName} review status for ${appRecord.id} to ${status}${note ? `: ${note}` : ''}.`
        );
      }

      if (assignedOfficerName !== undefined) {
        part.assignedOfficerId = assignedOfficerId;
        part.assignedOfficerName = assignedOfficerName;
        appendAudit(
          actor.organizationId,
          actor,
          'participation.assigned',
          'ApplicationBankParticipation',
          part.id,
          `Assigned ${part.bankOrgName} reviewer on ${appRecord.id} to ${assignedOfficerName || 'Unassigned'}.`
        );
      }

      part.updatedAt = now;
      demoStore.saveDatabase(db);
      return res.json({ application: appRecord, participation: part });
    }

    if (status && status !== appRecord.status) {
      if (['withdrawn', 'approved', 'declined'].includes(appRecord.status) && actor.role !== 'operations_admin') {
        return res.status(400).json({ error: `Application is in terminal status "${appRecord.status}".` });
      }
      appRecord.status = status;
      appRecord.statusHistory.push({
        status,
        changedBy: actor.userName,
        changedAt: now,
        note,
      });
      appendAudit(
        actor.organizationId,
        actor,
        'application.status_changed',
        'FinancingApplication',
        appRecord.id,
        `Changed status of ${appRecord.id} to ${status}${note ? `: ${note}` : ''}.`
      );
    }

    if (assignedOfficerName !== undefined) {
      appRecord.assignedOfficerId = assignedOfficerId;
      appRecord.assignedOfficerName = assignedOfficerName;
    }

    if (priority) appRecord.priority = priority;
    if (visibilityScope && isOwner) appRecord.visibilityScope = visibilityScope;
    if (selectedTargetOrgIds && isOwner) appRecord.selectedTargetOrgIds = selectedTargetOrgIds;

    appRecord.updatedAt = now;
    demoStore.saveDatabase(db);
    res.json({ application: appRecord });
  });

  // Strictly Private Lender Internal Notes (isolated per lender organization; NEVER visible to Businesses, Investors, or other Lenders)
  app.post('/api/applications/:id/internal-notes', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.accountType !== 'lender') {
      return res.status(403).json({ error: 'Only Lender personnel can author private underwriting notes.' });
    }
    const db = demoStore.getDatabase();
    const appRecord = db.applications.find((a) => a.id === req.params.id);
    if (!appRecord) return res.status(404).json({ error: 'Application not found.' });
    if (!hasActiveAccessToApplication(actor.organizationId, appRecord, db.accessGrants) && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Access grant required to record private underwriting notes on this case.' });
    }

    const { note, strengths, weaknesses, recommendationSummary } = req.body as {
      note?: string;
      strengths?: string;
      weaknesses?: string;
      recommendationSummary?: string;
    };
    if (!note?.trim() && !strengths?.trim() && !weaknesses?.trim() && !recommendationSummary?.trim()) {
      return res.status(400).json({ error: 'Enter at least one internal note, strength, weakness, or recommendation.' });
    }

    db.lenderInternalNotes = db.lenderInternalNotes ?? [];
    const entry: LenderInternalNote = {
      id: `lin-${Date.now()}`,
      applicationId: appRecord.id,
      lenderOrgId: actor.organizationId,
      authorUserId: actor.userId,
      authorName: actor.userName,
      authorRole: actor.role,
      note: note?.trim() || '',
      strengths: strengths?.trim() || undefined,
      weaknesses: weaknesses?.trim() || undefined,
      recommendationSummary: recommendationSummary?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    db.lenderInternalNotes.unshift(entry);
    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'lender.internal_note_added',
      'FinancingApplication',
      appRecord.id,
      `Recorded private internal underwriting note on ${appRecord.id} (isolated to ${actor.organizationId}).`
    );
    res.json({ internalNote: entry });
  });

  // Access Requests (Lender/Investor requests access -> Business approves/limits/rejects/revokes)
  app.post('/api/access-requests', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.accountType === 'business') {
      return res.status(403).json({ error: 'Only Lenders or Investors request access to opportunities.' });
    }
    const { applicationId, requestedCategories, purpose, message } = req.body as {
      applicationId: string;
      requestedCategories: string[];
      purpose: string;
      message: string;
    };
    const db = demoStore.getDatabase();
    const appRecord = db.applications.find((a) => a.id === applicationId);
    if (!appRecord) return res.status(404).json({ error: 'Opportunity not found.' });

    const requesterOrg = db.organizations.find((o) => o.id === actor.organizationId)!;
    const ar: AccessRequest = {
      id: `ar-${Date.now()}`,
      applicationId,
      requesterOrgId: actor.organizationId,
      requesterOrgName: requesterOrg.name,
      requesterAccountType: actor.accountType,
      requestedCategories: requestedCategories?.length ? requestedCategories : ['Company Profile', 'Financial Statements'],
      purpose: purpose || 'Underwriting / Due Diligence Evaluation',
      message: message || 'Requesting consent to review confidential opportunity details.',
      status: 'pending',
      requestedAt: new Date().toISOString(),
    };

    db.accessRequests.unshift(ar);
    db.notifications.unshift({
      id: `notif-${Date.now()}`,
      organizationId: appRecord.organizationId,
      title: `New access request from ${requesterOrg.name}`,
      description: `Requested access for ${applicationId} (${ar.requestedCategories.join(', ')}).`,
      linkTo: `/business/financing-requests/${applicationId}`,
      category: 'access',
      read: false,
      createdAt: new Date().toISOString(),
    });

    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'access.requested',
      'AccessRequest',
      ar.id,
      `Requested access to ${applicationId} (${ar.requestedCategories.join(', ')}).`
    );
    res.json({ accessRequest: ar });
  });

  app.post('/api/access-requests/:id/respond', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const { decision, grantedCategories, expiresDays } = req.body as {
      decision: 'approved' | 'limited' | 'rejected';
      grantedCategories?: string[];
      expiresDays?: number;
    };
    const db = demoStore.getDatabase();
    const ar = db.accessRequests.find((r) => r.id === req.params.id);
    if (!ar) return res.status(404).json({ error: 'Access request not found.' });

    const appRecord = db.applications.find((a) => a.id === ar.applicationId);
    if (!appRecord) return res.status(404).json({ error: 'Application not found.' });

    if (appRecord.organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only the owning business organization can approve or reject access.' });
    }

    const now = new Date().toISOString();
    ar.status = decision;
    ar.reviewedAt = now;

    let grant: AccessGrant | null = null;
    if (decision === 'approved' || decision === 'limited') {
      grant = {
        id: `ag-${Date.now()}`,
        applicationId: ar.applicationId,
        granteeOrgId: ar.requesterOrgId,
        granteeOrgName: ar.requesterOrgName,
        grantedByOrgId: actor.organizationId,
        grantedCategories: grantedCategories?.length ? grantedCategories : ar.requestedCategories,
        purpose: ar.purpose,
        consentTimestamp: now,
        expiresAt: new Date(Date.now() + (expiresDays || 90) * 86400000).toISOString(),
        status: decision === 'limited' ? 'limited' : 'active',
      };
      db.accessGrants.unshift(grant);
    }

    db.notifications.unshift({
      id: `notif-${Date.now()}`,
      organizationId: ar.requesterOrgId,
      title: `Access request ${decision} for ${ar.applicationId}`,
      description:
        decision === 'rejected'
          ? 'The business declined access to confidential records.'
          : `Access granted (${(grant?.grantedCategories ?? []).join(', ')}).`,
      linkTo: ar.requesterAccountType === 'investor' ? '/investor/opportunities' : `/lender/applications/${ar.applicationId}`,
      category: 'access',
      read: false,
      createdAt: now,
    });

    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      `access.${decision}`,
      'AccessRequest',
      ar.id,
      `Access request by ${ar.requesterOrgName} for ${ar.applicationId} marked ${decision}.`
    );

    res.json({ accessRequest: ar, accessGrant: grant });
  });

  app.post('/api/access-grants/:id/revoke', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const grant = db.accessGrants.find((g) => g.id === req.params.id);
    if (!grant) return res.status(404).json({ error: 'Access grant not found.' });
    if (grant.grantedByOrgId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only the granting business organization can revoke access.' });
    }
    grant.status = 'revoked';
    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'access.revoked',
      'AccessGrant',
      grant.id,
      `Revoked ${grant.granteeOrgName} access to ${grant.applicationId}.`
    );
    res.json({ accessGrant: grant });
  });

  // Document Upload (Shared Document Centre + versioning, expiry, linking, consent sharing)
  app.post(
    '/api/documents/upload',
    (req, res, next) => {
      upload.single('file')(req, res, (err: unknown) => {
        if (err) {
          const code = (err as { code?: string })?.code;
          const message = (err as Error).message;
          return res.status(code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ error: message });
        }
        next();
      });
    },
    (req, res) => {
      const actor = requireActor(req, res);
      if (!actor) return;

      if (!req.file) {
        return res.status(400).json({ error: 'No file attached.' });
      }
      const mime = req.file.mimetype;
      const ext = path.extname(req.file.originalname).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext)) {
        return res.status(400).json({ error: `File extension "${ext}" is not permitted.` });
      }
      if (!ALLOWED_MIME_TYPES.has(mime)) {
        return res.status(400).json({ error: 'Unsupported MIME type. Allowed: PDF, XLS, XLSX, CSV, PNG, JPG, WEBP.' });
      }

    const {
      applicationId,
      category,
      reportingPeriod,
      currency,
      fulfillsDocId,
      replacesDocId,
      expiresAt,
      sharedWithOrgIds,
      linkedCollateralId,
    } = req.body as {
      applicationId?: string;
      category?: string;
      reportingPeriod?: string;
      currency?: string;
      fulfillsDocId?: string;
      replacesDocId?: string;
      expiresAt?: string;
      sharedWithOrgIds?: string;
      linkedCollateralId?: string;
    };

    const db = demoStore.getDatabase();
    const isGeneralVault = !applicationId || applicationId === 'GENERAL-VAULT';
    const appRecord = isGeneralVault ? undefined : db.applications.find((a) => a.id === applicationId);
    if (!isGeneralVault && !appRecord) return res.status(404).json({ error: 'Application not found.' });

    const companyForOrg = db.companies.find((c) => c.organizationId === actor.organizationId);
    const partnerCollab =
      actor.accountType === 'partner'
        ? (db.collaboratorAuthorizations ?? []).find(
            (ca) => ca.partnerOrgId === actor.organizationId && ca.status === 'active' && ca.canAccessConfidentialDocs
          )
        : undefined;
    const partnerCompany = partnerCollab ? db.companies.find((c) => c.id === partnerCollab.companyId) : undefined;

    const isOwner = isGeneralVault
      ? (actor.accountType === 'business' && Boolean(companyForOrg)) || Boolean(partnerCompany)
      : appRecord!.organizationId === actor.organizationId;
    const isAuthorizedLender =
      !isGeneralVault &&
      actor.accountType === 'lender' &&
      hasActiveAccessToApplication(actor.organizationId, appRecord!, db.accessGrants);
    if (!isOwner && !isAuthorizedLender && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Forbidden: you do not have permission to upload documents here.' });
    }

    const effectiveAppId = isGeneralVault ? 'GENERAL-VAULT' : appRecord!.id;
    const effectiveCompanyId = isGeneralVault
      ? (companyForOrg?.id || partnerCompany?.id || 'comp-general')
      : appRecord!.companyId;
    const effectiveOrgId = isGeneralVault
      ? (partnerCompany?.organizationId || actor.organizationId)
      : appRecord!.organizationId;

    const checksum = crypto.createHash('sha256').update(req.file.buffer).digest('hex').slice(0, 16);
    const isDuplicate = db.documents.some(
      (d) => d.organizationId === effectiveOrgId && d.checksum === `sha256-${checksum}`
    );

    const prevDoc = replacesDocId ? db.documents.find((d) => d.id === replacesDocId && d.organizationId === effectiveOrgId) : undefined;
    const nextVersion = prevDoc ? (prevDoc.version || 1) + 1 : 1;

    let parsedSharedWith: string[] = [];
    if (sharedWithOrgIds) {
      try {
        const arr = JSON.parse(sharedWithOrgIds);
        if (Array.isArray(arr)) parsedSharedWith = arr.filter((x) => typeof x === 'string');
      } catch {
        parsedSharedWith = sharedWithOrgIds.split(',').map((s) => s.trim()).filter(Boolean);
      }
    } else if (prevDoc?.sharedWithOrgIds) {
      parsedSharedWith = [...prevDoc.sharedWithOrgIds];
    }

    const docId = `doc-${Date.now()}`;
    const safeFilename = path.basename(req.file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageFilename = `${docId}_${safeFilename}`;
    const storagePath = path.join(PRIVATE_UPLOAD_DIR, storageFilename);

    fs.writeFileSync(storagePath, req.file.buffer);
    uploadedFileBuffers.set(docId, {
      buffer: req.file.buffer,
      mimeType: mime,
      filename: req.file.originalname,
    });

    const newDoc: DocumentRecord = {
      id: docId,
      applicationId: effectiveAppId,
      companyId: effectiveCompanyId,
      organizationId: effectiveOrgId,
      filename: req.file.originalname,
      mimeType: mime,
      sizeBytes: req.file.size,
      category: category || prevDoc?.category || 'Financial',
      reportingPeriod: reportingPeriod || prevDoc?.reportingPeriod || 'Current',
      currency: currency || appRecord?.currency || prevDoc?.currency || companyForOrg?.preferredCurrency || '',
      status: 'uploaded',
      version: nextVersion,
      checksum: `sha256-${checksum}`,
      isDuplicate,
      uploadedAt: new Date().toISOString(),
      uploadedBy: actor.userName,
      expiresAt: expiresAt || prevDoc?.expiresAt || undefined,
      sharedWithOrgIds: parsedSharedWith,
      linkedRequestIds: isGeneralVault ? [] : [effectiveAppId],
      linkedCollateralIds: linkedCollateralId ? [linkedCollateralId] : [],
      extractedCandidates: [],
      reviewNotes: isDuplicate ? 'Duplicate file checksum detected against an existing document.' : undefined,
      storagePath,
    };

    if (fulfillsDocId) {
      const reqSlot = db.documents.find((d) => d.id === fulfillsDocId && d.applicationId === applicationId);
      if (reqSlot) {
        reqSlot.status = 'awaiting_review';
        reqSlot.reviewNotes = `Fulfilled by ${newDoc.filename}`;
        reqSlot.uploadedAt = newDoc.uploadedAt;
        reqSlot.uploadedBy = actor.userName;
      }
    }

    if (linkedCollateralId) {
      const col = db.collaterals.find((c) => c.id === linkedCollateralId);
      if (col) {
        col.documentIds = Array.from(new Set([...(col.documentIds ?? []), docId]));
      }
    }

    db.documents.unshift(newDoc);
    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'document.uploaded',
      'DocumentRecord',
      docId,
      `Uploaded ${req.file.originalname} v${nextVersion} (${newDoc.category}) for ${effectiveAppId}.`
    );

    const { storagePath: _sp, ...safeDoc } = newDoc;
    res.json({ document: safeDoc });
  });

  // Update Document Explicit Sharing Consent, Links, Expiry, or Status
  app.patch('/api/documents/:id/sharing', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const doc = db.documents.find((d) => d.id === req.params.id);
    if (!doc) return res.status(404).json({ error: 'Document not found.' });
    if (doc.organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only the owning organization can modify document sharing consent.' });
    }

    const { sharedWithOrgIds, linkedRequestIds, linkedCollateralIds, expiresAt, category, reportingPeriod } = req.body as {
      sharedWithOrgIds?: string[];
      linkedRequestIds?: string[];
      linkedCollateralIds?: string[];
      expiresAt?: string | null;
      category?: string;
      reportingPeriod?: string;
    };

    if (Array.isArray(sharedWithOrgIds)) doc.sharedWithOrgIds = sharedWithOrgIds;
    if (Array.isArray(linkedRequestIds)) doc.linkedRequestIds = linkedRequestIds;
    if (Array.isArray(linkedCollateralIds)) doc.linkedCollateralIds = linkedCollateralIds;
    if (expiresAt !== undefined) doc.expiresAt = expiresAt || undefined;
    if (category) doc.category = category;
    if (reportingPeriod) doc.reportingPeriod = reportingPeriod;

    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'document.sharing_updated',
      'DocumentRecord',
      doc.id,
      `Updated sharing/links for ${doc.filename} (${(doc.sharedWithOrgIds ?? []).length} recipient orgs).`
    );
    const { storagePath: _sp, ...safeDoc } = doc;
    res.json({ document: safeDoc });
  });

  app.patch('/api/documents/:id/status', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const doc = db.documents.find((d) => d.id === req.params.id);
    if (!doc) return res.status(404).json({ error: 'Document not found.' });
    const appRecord = db.applications.find((a) => a.id === doc.applicationId);
    const partnerCollabs =
      actor.accountType === 'partner'
        ? (db.collaboratorAuthorizations ?? []).filter((c) => c.partnerOrgId === actor.organizationId && c.status === 'active')
        : [];
    if (!canDownloadDocument(actor, doc, appRecord, db.accessGrants, partnerCollabs)) {
      return res.status(403).json({ error: 'Forbidden: access required to update document review status.' });
    }
    const { status, reviewNotes } = req.body as { status?: DocumentStatus; reviewNotes?: string };
    if (!status) return res.status(400).json({ error: 'status is required.' });
    doc.status = status;
    if (reviewNotes !== undefined) doc.reviewNotes = reviewNotes;
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'document.status_changed', 'DocumentRecord', doc.id, `Marked ${doc.filename} as ${normalizeDocumentStatus(doc)}.`);
    const { storagePath: _sp, ...safeDoc } = doc;
    res.json({ document: safeDoc });
  });

  // Safe Preview Metadata / Inline Text Snippet for Document Centre
  app.get('/api/documents/:id/preview', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const doc = db.documents.find((d) => d.id === req.params.id);
    if (!doc) return res.status(404).json({ error: 'Document not found.' });
    const appRecord = db.applications.find((a) => a.id === doc.applicationId);
    const partnerCollabs =
      actor.accountType === 'partner'
        ? (db.collaboratorAuthorizations ?? []).filter((c) => c.partnerOrgId === actor.organizationId && c.status === 'active')
        : [];
    if (!canDownloadDocument(actor, doc, appRecord, db.accessGrants, partnerCollabs)) {
      return res.status(403).json({ error: 'Forbidden: access grant required to preview document.' });
    }

    let previewText = '';
    let hasBinaryFile = false;
    let fileBuffer: Buffer | null = null;
    if (doc.storagePath && fs.existsSync(doc.storagePath)) {
      fileBuffer = fs.readFileSync(doc.storagePath);
      hasBinaryFile = true;
    } else if (uploadedFileBuffers.has(doc.id)) {
      fileBuffer = uploadedFileBuffers.get(doc.id)!.buffer;
      hasBinaryFile = true;
    }

    if (fileBuffer && (doc.mimeType === 'text/csv' || doc.filename.toLowerCase().endsWith('.csv'))) {
      previewText = fileBuffer.toString('utf-8').split('\n').slice(0, 35).join('\n');
    } else if (!fileBuffer) {
      const stmt = db.financialStatements.find((s) => s.applicationId === doc.applicationId);
      previewText = [
        `Document: ${doc.filename}`,
        `Category: ${doc.category} · Period: ${doc.reportingPeriod} · Version: v${doc.version || 1}`,
        `Status: ${normalizeDocumentStatus(doc)}`,
        doc.reviewNotes ? `Notes: ${doc.reviewNotes}` : '',
        '',
        ...(stmt?.items.slice(0, 12).map((it) => `• ${it.label}: ${it.currency} ${it.value.toLocaleString()}`) ?? [
          'Preview generated from structured document metadata.',
        ]),
      ]
        .filter(Boolean)
        .join('\n');
    } else {
      previewText = `Binary document stored (${doc.mimeType}, ${(doc.sizeBytes / 1024).toFixed(1)} KB). Use Download to inspect full file.`;
    }

    const { storagePath: _sp, ...safeDoc } = doc;
    res.json({ document: safeDoc, previewText, hasBinaryFile });
  });

  // Authorized Private Document Download (Enforces ownership / active AccessGrant + audit log)
  app.get('/api/documents/:id/download', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;

    const db = demoStore.getDatabase();
    const doc = db.documents.find((d) => d.id === req.params.id);
    if (!doc) return res.status(404).json({ error: 'Document not found.' });

    const appRecord = db.applications.find((a) => a.id === doc.applicationId);
    const partnerCollabs =
      actor.accountType === 'partner'
        ? (db.collaboratorAuthorizations ?? []).filter((c) => c.partnerOrgId === actor.organizationId && c.status === 'active')
        : [];
    if (!canDownloadDocument(actor, doc, appRecord, db.accessGrants, partnerCollabs)) {
      return res.status(403).json({
        error: 'Forbidden: downloading this confidential document requires ownership or explicit sharing consent.',
      });
    }

    let fileBuffer: Buffer | null = null;
    if (doc.storagePath && fs.existsSync(doc.storagePath)) {
      fileBuffer = fs.readFileSync(doc.storagePath);
    } else if (uploadedFileBuffers.has(doc.id)) {
      fileBuffer = uploadedFileBuffers.get(doc.id)!.buffer;
    } else {
      const stmt = db.financialStatements.find((s) => s.applicationId === doc.applicationId);
      const lines = [
        `Document ID: ${doc.id}`,
        `Filename: ${doc.filename}`,
        `Application: ${doc.applicationId}`,
        `Category: ${doc.category} (${doc.reportingPeriod})`,
        `Currency: ${doc.currency}`,
        `Notice: Fictional demo record generated for prototype verification.`,
        '',
        ...(stmt?.items.map((it) => `${it.label}: ${it.currency} ${it.value.toLocaleString()} (${it.reportingPeriod})`) ?? [
          `Demo Financial Summary: Refer to workspace statement records.`,
        ]),
      ];
      fileBuffer = Buffer.from(lines.join('\n'), 'utf-8');
    }

    appendAudit(
      actor.organizationId,
      actor,
      'document.downloaded',
      'DocumentRecord',
      doc.id,
      `Downloaded ${doc.filename} for ${doc.applicationId}.`
    );

    const cleanName = path.basename(doc.filename).replace(/["\r\n]/g, '_');
    res.setHeader('Content-Type', doc.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${cleanName}"`);
    res.send(fileBuffer);
  });

  // Server-side Gemini Document Intelligence Extraction (Consent-gated + deterministic spreadsheet fallback)
  app.post('/api/documents/:id/extract', async (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;

    const { consentConfirmed } = req.body as { consentConfirmed?: boolean };
    if (consentConfirmed !== true) {
      return res.status(400).json({
        error: 'Explicit user consent is required before sending this document for AI-assisted extraction.',
      });
    }

    const db = demoStore.getDatabase();
    const doc = db.documents.find((d) => d.id === req.params.id);
    if (!doc) return res.status(404).json({ error: 'Document not found.' });

    const appRecord = db.applications.find((a) => a.id === doc.applicationId);
    const partnerCollabs =
      actor.accountType === 'partner'
        ? (db.collaboratorAuthorizations ?? []).filter((c) => c.partnerOrgId === actor.organizationId && c.status === 'active')
        : [];
    if (!canDownloadDocument(actor, doc, appRecord, db.accessGrants, partnerCollabs)) {
      return res.status(403).json({ error: 'Forbidden: active document access required for AI extraction.' });
    }

    let fileEntry = uploadedFileBuffers.get(doc.id);
    if (!fileEntry && doc.storagePath && fs.existsSync(doc.storagePath)) {
      fileEntry = {
        buffer: fs.readFileSync(doc.storagePath),
        mimeType: doc.mimeType,
        filename: doc.filename,
      };
    }

    if (!fileEntry) {
      const stmt = db.financialStatements.find((s) => s.applicationId === doc.applicationId);
      const csvLines = ['LineItem,Value,Currency,Period'];
      if (stmt && stmt.items.length > 0) {
        stmt.items.forEach((it) => {
          csvLines.push(`"${it.label}",${it.value},${it.currency},"${it.reportingPeriod}"`);
        });
      }
      fileEntry = {
        buffer: Buffer.from(csvLines.join('\n'), 'utf-8'),
        mimeType: 'text/csv',
        filename: doc.filename || 'statement.csv',
      };
    }

    try {
      doc.status = 'processing';
      demoStore.saveDatabase(db);

      const extraction = await Promise.race([
        extractFinancialCandidatesWithGemini({
          filename: fileEntry.filename,
          mimeType: fileEntry.mimeType,
          buffer: fileEntry.buffer,
          defaultCurrency: doc.currency,
          defaultPeriod: doc.reportingPeriod,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Gemini extraction timeout — deterministic fallback applied')), 8000)
        ),
      ]);

      doc.extractedCandidates = extraction.candidates;
      doc.balanceSheetCheckNote = extraction.balanceSheetCheckNote;
      doc.status = 'awaiting_review';
      demoStore.saveDatabase(db);

      appendAudit(
        actor.organizationId,
        actor,
        'document.gemini_extracted',
        'DocumentRecord',
        doc.id,
        `Extracted ${extraction.candidates.length} candidate fields from ${doc.filename} using ${extraction.modelUsed} (pending review).`
      );

      const { storagePath: _sp, ...safeDoc } = doc;
      res.json({
        document: safeDoc,
        candidates: safeDoc.extractedCandidates,
        balanceSheetCheckNote: safeDoc.balanceSheetCheckNote,
        modelUsed: extraction.modelUsed,
        usedFallback: false,
      });
    } catch (err) {
      const parsed = extractStructuredFallbackFromSpreadsheet({
        filename: fileEntry.filename,
        mimeType: fileEntry.mimeType,
        buffer: fileEntry.buffer,
        defaultCurrency: doc.currency,
        defaultPeriod: doc.reportingPeriod,
      });
      doc.extractedCandidates = parsed.candidates;
      doc.balanceSheetCheckNote = parsed.balanceSheetCheckNote;
      doc.status = 'awaiting_review';
      demoStore.saveDatabase(db);
      const message = err instanceof Error ? err.message : 'Structured fallback applied';
      const { storagePath: _sp, ...safeDoc } = doc;
      res.json({
        document: safeDoc,
        candidates: safeDoc.extractedCandidates,
        balanceSheetCheckNote: safeDoc.balanceSheetCheckNote,
        modelUsed: `${parsed.modelUsed} (${message})`,
        usedFallback: true,
      });
    }
  });

  // Analyst validation / edit / reject of extracted candidate (EU AI Act Art. 14 Calibration Gate — US-51 / TC-61)
  app.post('/api/documents/:docId/candidates/:candId/review', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const allowedReviewerRoles: UserRole[] = ['credit_analyst', 'risk_officer', 'credit_committee', 'operations_admin', 'investor_analyst'];
    if (!allowedReviewerRoles.includes(actor.role)) {
      return res.status(403).json({ error: 'Only authorized analysts or reviewers can validate extracted candidates.' });
    }

    const dbCheck = demoStore.getDatabase();
    const actorUser = dbCheck.users.find((u) => u.id === actor.userId);
    if ((actor.role === 'credit_analyst' || actor.role === 'risk_officer') && !actorUser?.aiCalibrationCompletedAt) {
      return res.status(428).json({
        code: 'AI_CALIBRATION_REQUIRED',
        error: 'EU AI Act Art. 14 competence gate: complete the 3-candidate AI calibration drill before reviewing live extracted candidates.',
      });
    }

    const { action, editedValue, editedCurrency, editedPeriod, overrideReason } = req.body as {
      action: 'validated' | 'edited' | 'rejected';
      editedValue?: number | string | null;
      editedCurrency?: string;
      editedPeriod?: string;
      overrideReason?: string;
    };

    if (!['validated', 'edited', 'rejected'].includes(action)) {
      return res.status(400).json({ error: 'Invalid review action. Expected validated, edited, or rejected.' });
    }
    if (action === 'edited' && (!overrideReason || !overrideReason.trim())) {
      return res.status(400).json({
        error: 'An explicit analyst override reason is required when editing an AI-extracted candidate.',
      });
    }

    const db = demoStore.getDatabase();
    const doc = db.documents.find((d) => d.id === req.params.docId);
    if (!doc) return res.status(404).json({ error: 'Document not found.' });
    const cand = doc.extractedCandidates.find((c) => c.id === req.params.candId);
    if (!cand) return res.status(404).json({ error: 'Candidate field not found.' });

    const now = new Date().toISOString();
    if (action === 'edited') {
      cand.value = editedValue ?? cand.value;
      cand.currency = editedCurrency ?? cand.currency;
      cand.reportingPeriod = editedPeriod ?? cand.reportingPeriod;
      cand.analystOverrideReason = overrideReason!.trim();
    }
    cand.reviewStatus = action;
    cand.reviewedBy = actor.userName;
    cand.reviewedAt = now;

    const allReviewed = doc.extractedCandidates.every(
      (c) => c.reviewStatus === 'validated' || c.reviewStatus === 'edited' || c.reviewStatus === 'rejected'
    );
    if (allReviewed) {
      doc.status = doc.extractedCandidates.some((c) => c.reviewStatus === 'validated' || c.reviewStatus === 'edited')
        ? 'validated'
        : 'rejected';
    } else {
      doc.status = 'under_review';
    }

    db.validationEvents.unshift({
      id: `ve-${Date.now()}`,
      documentId: doc.id,
      candidateId: cand.id,
      action,
      actorName: actor.userName,
      actorRole: actor.role,
      reason: overrideReason,
      timestamp: now,
    });

    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      `document.candidate_${action}`,
      'DocumentRecord',
      doc.id,
      `${action} candidate "${cand.label}" in ${doc.filename}${overrideReason ? ` (${overrideReason})` : ''}.`
    );
    const { storagePath: _sp, ...safeDoc } = doc;
    res.json({ document: safeDoc });
  });

  // Request Missing Document (Lender -> Business)
  app.post('/api/applications/:id/request-documents', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.accountType !== 'lender' && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only Lenders can request missing documents.' });
    }
    const { documentName, category, note } = req.body as {
      documentName: string;
      category: string;
      note: string;
    };
    const db = demoStore.getDatabase();
    const appRecord = db.applications.find((a) => a.id === req.params.id);
    if (!appRecord) return res.status(404).json({ error: 'Application not found.' });
    if (!hasActiveAccessToApplication(actor.organizationId, appRecord, db.accessGrants) && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Active access grant required to request documents.' });
    }

    const now = new Date().toISOString();
    const newDoc: DocumentRecord = {
      id: `doc-req-${Date.now()}`,
      applicationId: appRecord.id,
      companyId: appRecord.companyId,
      organizationId: appRecord.organizationId,
      filename: documentName || 'Requested_Supporting_Document.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 0,
      category: category || 'Supporting Evidence',
      reportingPeriod: 'Current',
      currency: appRecord.currency,
      status: 'additional_info_required',
      checksum: '',
      isDuplicate: false,
      uploadedAt: '',
      uploadedBy: '',
      extractedCandidates: [],
      reviewNotes: note || 'Requested by credit analyst.',
    };
    db.documents.unshift(newDoc);

    if (actor.accountType === 'lender') {
      db.applicationParticipations = db.applicationParticipations ?? [];
      let part = db.applicationParticipations.find(
        (p) => p.applicationId === appRecord.id && p.bankOrgId === actor.organizationId
      );
      if (!part) {
        const bankOrg = db.organizations.find((o) => o.id === actor.organizationId);
        part = {
          id: `part-${Date.now()}`,
          applicationId: appRecord.id,
          bankOrgId: actor.organizationId,
          bankOrgName: bankOrg?.name || 'Financial Institution',
          institutionType: bankOrg?.institutionType || 'commercial_bank',
          sharedAt: now,
          accessStatus: 'approved',
          reviewStatus: 'documents_requested',
          underwritingStatus: 'documents_requested',
          decisionStatus: 'pending',
          requestedDocumentIds: [],
          updatedAt: now,
        };
        db.applicationParticipations.push(part);
      }
      part.reviewStatus = 'documents_requested';
      part.underwritingStatus = 'documents_requested';
      part.requestedDocumentIds = Array.from(new Set([...(part.requestedDocumentIds ?? []), newDoc.id]));
      part.updatedAt = now;
    } else if (appRecord.status !== 'documents_requested') {
      appRecord.status = 'documents_requested';
      appRecord.updatedAt = now;
      appRecord.statusHistory.push({
        status: 'documents_requested',
        changedBy: actor.userName,
        changedAt: now,
        note: `Requested document: ${newDoc.filename}`,
      });
    }

    db.notifications.unshift({
      id: `notif-${Date.now()}`,
      organizationId: appRecord.organizationId,
      title: `Document requested for ${appRecord.id}`,
      description: `${newDoc.filename}: ${newDoc.reviewNotes}`,
      linkTo: `/business/financing-requests/${appRecord.id}`,
      category: 'document',
      read: false,
      createdAt: now,
    });

    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'document.requested',
      'FinancingApplication',
      appRecord.id,
      `Requested "${newDoc.filename}" for ${appRecord.id}.`
    );

    res.json({ document: newDoc, application: appRecord });
  });

  // Update Sources & Uses (with live reconciliation)
  app.put('/api/sources-uses/:applicationId', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const appRecord = db.applications.find((a) => a.id === req.params.applicationId);
    if (!appRecord) return res.status(404).json({ error: 'Application not found.' });
    if (!hasActiveAccessToApplication(actor.organizationId, appRecord, db.accessGrants) && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Forbidden: access required.' });
    }
    const { currency, sources, uses } = req.body;
    const idx = db.sourcesUses.findIndex((s) => s.applicationId === req.params.applicationId);
    const record = {
      id: idx >= 0 ? db.sourcesUses[idx].id : `su-${Date.now()}`,
      applicationId: req.params.applicationId,
      currency,
      sources,
      uses,
    };
    if (idx >= 0) db.sourcesUses[idx] = record;
    else db.sourcesUses.push(record);
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'financials.sources_uses_updated', 'SourcesUses', record.id, `Updated Sources & Uses for ${req.params.applicationId}.`);
    res.json({ sourcesUses: record });
  });

  // Compute & snapshot demo heuristic risk assessment
  app.post('/api/risk/evaluate', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const { applicationId, inputs } = req.body;
    const db = demoStore.getDatabase();
    const appRecord = db.applications.find((a) => a.id === applicationId);
    if (!appRecord) return res.status(404).json({ error: 'Application not found.' });

    const output = computeDemoRiskHeuristic(inputs);
    const snapshotId = `fs-${Date.now()}`;
    const now = new Date().toISOString();

    const snapshot = {
      id: snapshotId,
      applicationId,
      companyId: appRecord.companyId,
      capturedAt: now,
      currency: appRecord.currency,
      jurisdictionCode: appRecord.jurisdictionCode,
      features: {
        dscr: inputs.dscr,
        debtToEquity: inputs.debtToEquity,
        currentRatio: inputs.currentRatio,
        revenueGrowthPct: inputs.revenueGrowthPct,
        ebitdaMarginPct: inputs.ebitdaMarginPct,
        operatingCashFlow: null,
        existingDebt: null,
        paymentHistoryStatus: inputs.paymentHistoryClean ? 'Clean (demo)' : 'Arrears flagged (demo)',
        companyAgeYears: inputs.companyAgeYears,
        sector: appRecord.publicTeaser.sector,
        country: appRecord.operatingCountry,
        amountToRevenueRatio: null,
        forecastMinDscr: null,
        collateralCoveragePct: inputs.collateralCoveragePct,
      },
      missingFeatures: output.missingInputs,
      dataQualityStatus: output.missingInputs.length > 0 ? ('partial_warnings' as const) : ('complete' as const),
    };

    const prediction = {
      id: `pred-${Date.now()}`,
      applicationId,
      featureSnapshotId: snapshotId,
      modelVersionId: 'mv-heuristic-1',
      heuristicScore: output.heuristicScore,
      illustrativePdPct: output.illustrativePdPct,
      riskBand: output.riskBand,
      contributors: output.rules.map((r) => ({
        factor: r.factor,
        impactPoints: r.impactPoints,
        direction: r.direction,
        explanation: r.explanation,
      })),
      createdAt: now,
      isIllustrativeOnly: true as const,
    };

    db.featureSnapshots.unshift(snapshot);
    db.predictions.unshift(prediction);
    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'risk.heuristic_evaluated',
      'Prediction',
      prediction.id,
      `Evaluated demo heuristic score (${output.heuristicScore}/100, ${output.riskBand}) bound to snapshot ${snapshotId}.`
    );

    res.json({ snapshot, prediction, rules: output.rules });
  });

  // Record Recommendation or Credit Decision (Role-gated server-side!)
  app.post('/api/applications/:id/decision', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const { recommendation, decisionStatus, conditions, rationale, createLoanIfApproved, interestRatePct } = req.body as {
      recommendation: CreditDecision['recommendation'];
      decisionStatus: CreditDecision['decisionStatus'];
      conditions: string[];
      rationale: string;
      createLoanIfApproved?: boolean;
      interestRatePct?: number;
    };

    const recommendRoles: UserRole[] = ['credit_analyst', 'risk_officer', 'credit_committee', 'operations_admin'];
    const finalDecisionRoles: UserRole[] = ['credit_committee', 'risk_officer', 'operations_admin'];

    if (!recommendRoles.includes(actor.role)) {
      return res.status(403).json({ error: 'Your active role is not authorized to submit credit recommendations.' });
    }
    if ((decisionStatus === 'approved' || decisionStatus === 'declined') && !finalDecisionRoles.includes(actor.role)) {
      return res.status(403).json({
        error: `Final credit decision requires Credit Committee, Risk Officer, or Operations Admin role (current role: ${actor.role}).`,
      });
    }

    const db = demoStore.getDatabase();
    const appRecord = db.applications.find((a) => a.id === req.params.id);
    if (!appRecord) return res.status(404).json({ error: 'Application not found.' });
    const company = db.companies.find((c) => c.id === appRecord.companyId);

    const now = new Date().toISOString();
    const latestSnapshot = db.featureSnapshots.find((fs) => fs.applicationId === appRecord.id);

    const decision: CreditDecision = {
      id: `dec-${Date.now()}`,
      applicationId: appRecord.id,
      lenderOrgId: actor.organizationId,
      recommendation,
      decisionStatus,
      conditions: conditions ?? [],
      rationale: rationale || 'Underwriting rationale recorded.',
      approverName: actor.userName,
      approverRole: actor.role,
      featureSnapshotId: latestSnapshot?.id,
      decidedAt: now,
    };

    db.decisions.unshift(decision);

    db.applicationParticipations = db.applicationParticipations ?? [];
    let part = db.applicationParticipations.find(
      (p) => p.applicationId === appRecord.id && p.bankOrgId === actor.organizationId
    );
    if (!part) {
      const bankOrg = db.organizations.find((o) => o.id === actor.organizationId);
      part = {
        id: `part-${Date.now()}`,
        applicationId: appRecord.id,
        bankOrgId: actor.organizationId,
        bankOrgName: bankOrg?.name || 'Financial Institution',
        institutionType: bankOrg?.institutionType || 'commercial_bank',
        sharedAt: now,
        accessStatus: 'approved',
        reviewStatus: 'under_review',
        decisionStatus: 'pending',
        requestedDocumentIds: [],
        updatedAt: now,
      };
      db.applicationParticipations.push(part);
    }
    part.updatedAt = now;
    if (decisionStatus === 'approved') {
      part.reviewStatus = 'accepted';
      part.underwritingStatus = 'approved';
      part.decisionStatus = 'approved';
    } else if (decisionStatus === 'declined') {
      part.reviewStatus = 'rejected';
      part.underwritingStatus = 'declined';
      part.decisionStatus = 'declined';
    } else {
      part.reviewStatus = 'under_review';
      part.underwritingStatus = 'awaiting_decision';
      part.decisionStatus =
        recommendation === 'recommend_approve' ||
        recommendation === 'recommend_conditional' ||
        recommendation === 'recommend_decline'
          ? recommendation
          : 'pending';
    }

    if (actor.role === 'operations_admin') {
      if (decisionStatus === 'submitted_recommendation') appRecord.status = 'awaiting_decision';
      else if (decisionStatus === 'approved') appRecord.status = 'approved';
      else if (decisionStatus === 'declined') appRecord.status = 'declined';
    } else if (decisionStatus === 'approved') {
      appRecord.status = 'approved';
    }
    appRecord.updatedAt = now;
    appRecord.statusHistory.push({
      status: part.underwritingStatus!,
      changedBy: `${actor.userName} (${part.bankOrgName})`,
      changedAt: now,
      note: `Bank decision (${decisionStatus}): ${rationale}`,
    });

    let createdLoan: Loan | null = null;
    if (decisionStatus === 'approved' && createLoanIfApproved) {
      createdLoan = {
        id: `LN-2026-${Math.floor(100 + Math.random() * 899)}`,
        applicationId: appRecord.id,
        decisionId: decision.id,
        lenderOrgId: actor.organizationId,
        borrowerCompanyId: appRecord.companyId,
        borrowerName: company?.legalName ?? 'Borrower (Demo)',
        country: appRecord.operatingCountry,
        principalAmount: appRecord.amount,
        outstandingPrincipal: appRecord.amount,
        currency: appRecord.currency,
        interestRatePct: interestRatePct ?? 6.0,
        termMonths: appRecord.desiredTermMonths,
        maturityDate: new Date(Date.now() + appRecord.desiredTermMonths * 30 * 86400000).toISOString().slice(0, 10),
        status: 'performing',
        covenantDscrMin: 1.15,
        latestDscr: 1.2,
        isDemoRecord: true,
      };
      db.loans.unshift(createdLoan);
    }

    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      `decision.${decisionStatus}`,
      'CreditDecision',
      decision.id,
      `Recorded ${decisionStatus} on ${appRecord.id} as ${actor.role}${createdLoan ? ` and created separate Loan entity ${createdLoan.id}` : ''}.`
    );

    res.json({ decision, application: appRecord, loan: createdLoan });
  });

  // Financing Offers (Lender submits non-binding indicative offer -> Business compares & expresses preference)
  app.post('/api/offers', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.accountType !== 'lender' && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only Lender accounts can issue indicative financing offers.' });
    }
    const { applicationId, interestRatePct, durationMonths, totalCost, conditions } = req.body as {
      applicationId: string;
      interestRatePct: number;
      durationMonths: number;
      totalCost?: number;
      conditions?: string;
    };
    const db = demoStore.getDatabase();
    const appRecord = db.applications.find((a) => a.id === applicationId);
    if (!appRecord) return res.status(404).json({ error: 'Application not found.' });
    const lenderOrg = db.organizations.find((o) => o.id === actor.organizationId);
    const rate = Number(interestRatePct || 5.2);
    const months = Number(durationMonths || appRecord.desiredTermMonths || 36);
    const computedTotal = totalCost ? Number(totalCost) : Math.round(appRecord.amount * (1 + (rate / 100) * (months / 12) * 0.55));

    db.offers = db.offers ?? [];
    const offer = {
      id: `off-${Date.now()}`,
      applicationId,
      lenderOrgId: actor.organizationId,
      lenderName: lenderOrg?.name || 'Commercial Lender (Demo)',
      interestRatePct: rate,
      durationMonths: months,
      totalCost: computedTotal,
      currency: appRecord.currency,
      conditions: conditions || 'Non-binding indicative terms subject to credit committee sign-off',
      status: 'offered' as const,
      isDemoOffer: true as const,
      createdAt: new Date().toISOString(),
    };
    db.offers.unshift(offer);

    db.applicationParticipations = db.applicationParticipations ?? [];
    const nowOffer = new Date().toISOString();
    let offerPart = db.applicationParticipations.find(
      (p) => p.applicationId === applicationId && p.bankOrgId === actor.organizationId
    );
    if (!offerPart) {
      offerPart = {
        id: `part-${Date.now()}-off`,
        applicationId,
        bankOrgId: actor.organizationId,
        bankOrgName: lenderOrg?.name || 'Commercial Lender (Demo)',
        institutionType: lenderOrg?.institutionType || 'commercial_bank',
        sharedAt: nowOffer,
        accessStatus: 'approved',
        reviewStatus: 'offer_submitted',
        decisionStatus: 'pending',
        requestedDocumentIds: [],
        updatedAt: nowOffer,
      };
      db.applicationParticipations.push(offerPart);
    }
    offerPart.reviewStatus = 'offer_submitted';
    offerPart.updatedAt = nowOffer;

    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'offer.created', 'FinancingOffer', offer.id, `Issued non-binding indicative offer (${rate}%, ${months} mo) on ${applicationId}.`);
    res.json({ offer });
  });

  app.post('/api/offers/:id/select', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    db.offers = db.offers ?? [];
    const offer = db.offers.find((o) => o.id === req.params.id);
    if (!offer) return res.status(404).json({ error: 'Offer not found.' });
    const appRecord = db.applications.find((a) => a.id === offer.applicationId);
    if (!appRecord) return res.status(404).json({ error: 'Application not found.' });
    if (appRecord.organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only the requesting business can select an indicative offer.' });
    }
    db.offers.forEach((o) => {
      if (o.applicationId === offer.applicationId) {
        o.status = o.id === offer.id ? 'selected' : 'declined';
      }
    });
    appRecord.status = 'awaiting_decision';
    appRecord.updatedAt = new Date().toISOString();
    appRecord.statusHistory.push({
      status: 'awaiting_decision',
      changedBy: actor.userName,
      changedAt: appRecord.updatedAt,
      note: `Selected preferred non-binding indicative offer from ${offer.lenderName} (${offer.interestRatePct}%).`,
    });
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'offer.selected', 'FinancingOffer', offer.id, `Selected offer from ${offer.lenderName} for ${offer.applicationId}.`);
    res.json({ offer, application: appRecord });
  });

  // Investor pipeline: non-binding expression of interest ONLY
  app.post('/api/investor/interest', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.accountType !== 'investor' && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only Investor accounts can express non-binding investment interest.' });
    }
    const { opportunityId, indicativeTicket, currency, pipelineStage, notes } = req.body;
    const db = demoStore.getDatabase();
    const investorOrg = db.organizations.find((o) => o.id === actor.organizationId);
    const existing = db.investmentInterests.find(
      (i) => i.opportunityId === opportunityId && i.investorOrgId === actor.organizationId
    );
    const now = new Date().toISOString();

    if (existing) {
      existing.indicativeTicket = Number(indicativeTicket ?? existing.indicativeTicket);
      existing.currency = currency ?? existing.currency;
      existing.pipelineStage = pipelineStage ?? existing.pipelineStage;
      existing.notes = notes ?? existing.notes;
      existing.updatedAt = now;
      demoStore.saveDatabase(db);
      appendAudit(actor.organizationId, actor, 'investor.interest_updated', 'InvestmentInterest', existing.id, `Updated non-binding interest on ${opportunityId} (${existing.pipelineStage}).`);
      return res.json({ interest: existing });
    }

    const interest: InvestmentInterest = {
      id: `ii-${Date.now()}`,
      opportunityId,
      investorOrgId: actor.organizationId,
      investorOrgName: investorOrg?.name ?? 'Investor (Demo)',
      indicativeTicket: Number(indicativeTicket || 100000),
      currency: currency || 'USD',
      pipelineStage: pipelineStage || 'non_binding_interest',
      notes: notes || '',
      isNonBinding: true,
      updatedAt: now,
    };
    db.investmentInterests.unshift(interest);
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'investor.interest_created', 'InvestmentInterest', interest.id, `Recorded non-binding interest on ${opportunityId}.`);
    res.json({ interest });
  });

  app.post('/api/investor/commitments', (_req, res) => {
    return res.status(403).json({
      error: 'Binding investment execution, fund custody, and securities settlement are outside MVP scope. Use non-binding Expression of Interest.',
    });
  });

  // Portfolio Alerts & Early-Warning Thresholds
  app.post('/api/portfolio/alerts', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const { entityType, entityId, entityName, indicatorType, severity, currency, metricValueLabel, thresholdLabel, notes } = req.body;
    const db = demoStore.getDatabase();
    const alert: PortfolioAlert = {
      id: `pa-${Date.now()}`,
      organizationId: actor.organizationId,
      entityType: entityType || 'loan',
      entityId: entityId || 'LN-CUSTOM',
      entityName: entityName || 'Monitored Facility',
      indicatorType: indicatorType || 'dscr_breach',
      severity: severity || 'medium',
      currency: currency || 'USD',
      metricValueLabel: metricValueLabel || 'Manual alert trigger',
      thresholdLabel: thresholdLabel || 'Configured policy rule',
      status: 'open',
      createdAt: new Date().toISOString(),
      notes,
    };
    db.portfolioAlerts.unshift(alert);
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'portfolio.alert_created', 'PortfolioAlert', alert.id, `Created early-warning alert for ${alert.entityName}.`);
    res.json({ alert });
  });

  app.patch('/api/portfolio/alerts/:id', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const { status, notes, assignedTo, followUpTask, reviewOutcome, severity } = req.body as {
      status?: 'open' | 'reviewed' | 'resolved';
      notes?: string;
      assignedTo?: string;
      followUpTask?: string;
      reviewOutcome?: string;
      severity?: PortfolioAlert['severity'];
    };
    const db = demoStore.getDatabase();
    const alert = db.portfolioAlerts.find((a) => a.id === req.params.id);
    if (!alert) return res.status(404).json({ error: 'Alert not found.' });
    if (alert.organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Forbidden.' });
    }
    if (status) alert.status = status;
    if (notes !== undefined) alert.notes = notes;
    if (assignedTo !== undefined) alert.assignedTo = assignedTo;
    if (followUpTask !== undefined) alert.followUpTask = followUpTask;
    if (reviewOutcome !== undefined) alert.reviewOutcome = reviewOutcome;
    if (severity !== undefined) alert.severity = severity;
    if (status === 'resolved') alert.resolvedAt = new Date().toISOString();
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, `portfolio.alert_${alert.status}`, 'PortfolioAlert', alert.id, `Updated alert ${alert.id} (${alert.status}).`);
    res.json({ alert });
  });

  // Multi-Year Financial Diagnostic CRUD (Company owner or authorized Chartered Accountant only)
  app.put('/api/diagnostics/financial-years', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const record = req.body as FinancialYearRecord;
    if (!record || !record.companyId || !record.fiscalYear) {
      return res.status(400).json({ error: 'companyId and fiscalYear are required.' });
    }
    const company = db.companies.find((c) => c.id === record.companyId);
    if (!company) return res.status(404).json({ error: 'Company not found.' });

    const isOwner = company.organizationId === actor.organizationId;
    const isAuthorizedAccountant =
      actor.accountType === 'partner' &&
      (db.collaboratorAuthorizations ?? []).some(
        (c) => c.companyId === company.id && c.partnerOrgId === actor.organizationId && c.status === 'active' && c.canEditFinancials
      );
    const isAdmin = actor.role === 'operations_admin';
    if (!isOwner && !isAuthorizedAccountant && !isAdmin) {
      return res.status(403).json({ error: 'Only the company owner, authorized accountant, or admin can update financial diagnostics.' });
    }

    const rawCurrency = typeof record.currency === 'string' ? record.currency.trim().toUpperCase() : '';
    if (!/^[A-Z]{3}$/.test(rawCurrency)) {
      return res.status(400).json({ error: 'Please select a valid ISO 4217 currency before saving financial year statements.' });
    }

    db.financialYears = db.financialYears ?? [];
    const fyId = record.id || `fy-${company.id}-${record.fiscalYear}`;
    const saved: FinancialYearRecord = {
      ...record,
      id: fyId,
      label: record.label || `FY ${record.fiscalYear}`,
      currency: rawCurrency,
      accountingStandard: record.accountingStandard || 'National GAAP / IFRS (Demo)',
      validationStatus: record.validationStatus || 'unverified',
      source: record.source || `Entered by ${actor.userName}`,
    };
    const idx = db.financialYears.findIndex((f) => f.id === fyId || (f.companyId === company.id && f.fiscalYear === record.fiscalYear));
    if (idx >= 0) db.financialYears[idx] = saved;
    else db.financialYears.push(saved);

    // Sync summary FinancialMetric for latest year
    const summary = computeFinancialYearSummary(saved);
    const cr = summary.indicators.find((i) => i.key === 'currentRatio')?.value ?? null;
    const de = summary.indicators.find((i) => i.key === 'debtToEquity')?.value ?? null;
    const dscrVal = summary.indicators.find((i) => i.key === 'dscr')?.value ?? null;
    const ebitdaMargin = summary.indicators.find((i) => i.key === 'ebitdaMarginPct')?.value ?? 0;
    const metric: FinancialMetric = {
      id: `fm-${company.id}-${saved.fiscalYear}`,
      companyId: company.id,
      reportingPeriod: saved.label,
      currency: saved.currency,
      revenue: saved.revenue ?? 0,
      ebitda: summary.ebitda ?? 0,
      ebitdaMarginPct: ebitdaMargin,
      currentRatio: cr,
      debtToEquity: de,
      dscr: dscrVal,
      operatingCashFlow: saved.operatingCashFlow ?? 0,
      revenueGrowthPct: 0,
    };
    const mIdx = db.financialMetrics.findIndex((m) => m.companyId === company.id && m.reportingPeriod === saved.label);
    if (mIdx >= 0) db.financialMetrics[mIdx] = metric;
    else db.financialMetrics.push(metric);

    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'diagnostic.financial_year_saved', 'FinancialYearRecord', saved.id, `Saved ${saved.label} statements for ${company.legalName}.`);
    res.json({ financialYear: saved, summary });
  });

  // Strategic & Operational Diagnostic Workbook Save
  app.put('/api/diagnostics/strategic/:companyId', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const company = db.companies.find((c) => c.id === req.params.companyId);
    if (!company) return res.status(404).json({ error: 'Company not found.' });

    const isOwner = company.organizationId === actor.organizationId;
    const isAuthorizedPartner =
      actor.accountType === 'partner' &&
      (db.collaboratorAuthorizations ?? []).some(
        (c) => c.companyId === company.id && c.partnerOrgId === actor.organizationId && c.status === 'active'
      );
    if (!isOwner && !isAuthorizedPartner && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Unauthorized to update strategic diagnostic.' });
    }

    const payload = req.body as Omit<StrategicDiagnosticRecord, 'companyId' | 'updatedAt'>;
    db.strategicDiagnostics = db.strategicDiagnostics ?? [];
    const updated: StrategicDiagnosticRecord = {
      ...payload,
      companyId: company.id,
      updatedAt: new Date().toISOString(),
    };
    const idx = db.strategicDiagnostics.findIndex((s) => s.companyId === company.id);
    if (idx >= 0) db.strategicDiagnostics[idx] = updated;
    else db.strategicDiagnostics.push(updated);

    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'diagnostic.strategic_updated', 'StrategicDiagnostic', company.id, `Updated strategic diagnostic & scenario workbook for ${company.legalName}.`);
    res.json({ strategicDiagnostic: updated });
  });

  // Business Plan Builder Save + Permissioned Sharing
  app.put('/api/business-plans', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const payload = req.body as BusinessPlanRecord;
    const company = db.companies.find((c) => c.id === payload.companyId || c.organizationId === actor.organizationId);
    if (!company) return res.status(404).json({ error: 'Company profile required.' });

    const isOwner = company.organizationId === actor.organizationId;
    const isAuthorizedPartner =
      actor.accountType === 'partner' &&
      (db.collaboratorAuthorizations ?? []).some(
        (c) => c.companyId === company.id && c.partnerOrgId === actor.organizationId && c.status === 'active' && c.canEditBusinessPlan
      );
    if (!isOwner && !isAuthorizedPartner && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Unauthorized to edit business plan.' });
    }

    const rawBpCurrency = typeof payload.currency === 'string' ? payload.currency.trim().toUpperCase() : '';
    const pi = payload.projectionInputs;
    const hasProjectionNumbers = Boolean(
      pi &&
        ((Number(pi.baseRevenue) || 0) !== 0 ||
          (Number(pi.plannedCapexTotal) || 0) !== 0 ||
          (Number(pi.requestedFinancingAmount) || 0) !== 0 ||
          (Number(pi.ownContributionAmount) || 0) !== 0)
    );
    if (hasProjectionNumbers && !/^[A-Z]{3}$/.test(rawBpCurrency)) {
      return res.status(400).json({ error: 'Please select a valid ISO 4217 currency before saving business plan financial projections.' });
    }

    const sectionValues = Object.values(payload.sections || {});
    const filledCount = sectionValues.filter((v) => typeof v === 'string' && v.trim().length > 15).length;
    const completionPct = Math.round((filledCount / Math.max(1, sectionValues.length)) * 100);

    db.businessPlans = db.businessPlans ?? [];
    const bpId = payload.id || `bp-${company.id}`;
    const existingIdx = db.businessPlans.findIndex((b) => b.id === bpId);
    const saved: BusinessPlanRecord = {
      ...payload,
      id: bpId,
      companyId: company.id,
      organizationId: company.organizationId,
      currency: /^[A-Z]{3}$/.test(rawBpCurrency) ? rawBpCurrency : '',
      version: existingIdx >= 0 ? db.businessPlans[existingIdx].version + 1 : 1,
      completionPct,
      lastUpdated: new Date().toISOString(),
      sharedWith: payload.sharedWith ?? (existingIdx >= 0 ? db.businessPlans[existingIdx].sharedWith : []),
    };
    if (existingIdx >= 0) db.businessPlans[existingIdx] = saved;
    else db.businessPlans.unshift(saved);

    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'business_plan.saved', 'BusinessPlan', saved.id, `Saved business plan "${saved.title}" (${completionPct}% complete).`);
    res.json({ businessPlan: saved });
  });

  app.post('/api/business-plans/:id/share', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const { targetOrgIds } = req.body as { targetOrgIds: string[] };
    const db = demoStore.getDatabase();
    const bp = (db.businessPlans ?? []).find((b) => b.id === req.params.id);
    if (!bp) return res.status(404).json({ error: 'Business plan not found.' });
    if (bp.organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only the owning business can manage business plan sharing.' });
    }
    const now = new Date().toISOString();
    const expires = new Date(Date.now() + 90 * 86400000).toISOString();
    for (const orgId of targetOrgIds || []) {
      const targetOrg = db.organizations.find((o) => o.id === orgId);
      if (!targetOrg) continue;
      const existing = bp.sharedWith.find((s) => s.orgId === orgId);
      if (existing) {
        existing.status = 'active';
        existing.sharedAt = now;
        existing.expiresAt = expires;
      } else {
        bp.sharedWith.push({
          orgId,
          orgName: targetOrg.name,
          audienceType: targetOrg.accountType === 'investor' ? 'investor' : 'lender',
          sharedAt: now,
          expiresAt: expires,
          status: 'active',
        });
      }
    }
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'business_plan.shared', 'BusinessPlan', bp.id, `Shared business plan with ${(targetOrgIds || []).length} selected recipient(s).`);
    res.json({ businessPlan: bp });
  });

  app.post('/api/business-plans/:id/revoke', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const { orgId } = req.body as { orgId: string };
    const db = demoStore.getDatabase();
    const bp = (db.businessPlans ?? []).find((b) => b.id === req.params.id);
    if (!bp) return res.status(404).json({ error: 'Business plan not found.' });
    if (bp.organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Forbidden.' });
    }
    const item = bp.sharedWith.find((s) => s.orgId === orgId);
    if (item) item.status = 'revoked';
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'business_plan.revoked', 'BusinessPlan', bp.id, `Revoked business plan access for org ${orgId}.`);
    res.json({ businessPlan: bp });
  });

  // Collaborator (Chartered Accountant / Consultant) Authorization Management
  app.post('/api/collaborators', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.accountType !== 'business' && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only Business administrators can authorize external partners.' });
    }
    const { partnerOrgId, canEditFinancials, canEditBusinessPlan, canAccessFinancingDecisions, canAccessConfidentialDocs } = req.body as {
      partnerOrgId: string;
      canEditFinancials?: boolean;
      canEditBusinessPlan?: boolean;
      canAccessFinancingDecisions?: boolean;
      canAccessConfidentialDocs?: boolean;
    };
    const db = demoStore.getDatabase();
    const company = db.companies.find((c) => c.organizationId === actor.organizationId);
    const partnerOrg = db.organizations.find((o) => o.id === partnerOrgId && o.accountType === 'partner');
    if (!company || !partnerOrg) return res.status(404).json({ error: 'Company or Partner organization not found.' });

    db.collaboratorAuthorizations = db.collaboratorAuthorizations ?? [];
    const collab: CollaboratorAuthorization = {
      id: `collab-${Date.now()}`,
      companyId: company.id,
      partnerOrgId,
      partnerOrgName: partnerOrg.name,
      partnerType: partnerOrg.partnerSubcategory || 'chartered_accountant',
      canEditFinancials: canEditFinancials ?? true,
      canEditBusinessPlan: canEditBusinessPlan ?? true,
      canAccessFinancingDecisions: canAccessFinancingDecisions ?? false,
      canAccessConfidentialDocs: canAccessConfidentialDocs ?? true,
      status: 'active',
      grantedAt: new Date().toISOString(),
    };
    db.collaboratorAuthorizations.unshift(collab);
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'collaborator.authorized', 'CollaboratorAuthorization', collab.id, `Authorized ${partnerOrg.name} on ${company.legalName} (decisions hidden: ${!collab.canAccessFinancingDecisions}).`);
    res.json({ collaborator: collab });
  });

  app.post('/api/collaborators/:id/revoke', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const collab = (db.collaboratorAuthorizations ?? []).find((c) => c.id === req.params.id);
    if (!collab) return res.status(404).json({ error: 'Collaborator authorization not found.' });
    const company = db.companies.find((c) => c.id === collab.companyId);
    if (company?.organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only the owning business organization or Operations Admin can revoke collaborators.' });
    }
    collab.status = 'revoked';
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'collaborator.revoked', 'CollaboratorAuthorization', collab.id, `Revoked partner collaboration for ${collab.partnerOrgName}.`);
    res.json({ collaborator: collab });
  });

  // Multi-Institution Risk Assessment Engine Evaluation
  app.post('/api/risk/multi-evaluate', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.accountType !== 'lender' && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only Financial Institutions or Operations Admin can run institutional risk assessments.' });
    }
    const {
      applicationId,
      institutionTypeOverride,
      profileId,
      qualitativeScores,
      illustrativePdPct,
      illustrativeLgdPct,
      analystComments,
    } = req.body as {
      applicationId: string;
      institutionTypeOverride?: InstitutionType;
      profileId?: string;
      qualitativeScores?: Record<string, number>;
      illustrativePdPct?: number;
      illustrativeLgdPct?: number;
      analystComments?: string;
    };

    const db = demoStore.getDatabase();
    const appRecord = db.applications.find((a) => a.id === applicationId);
    if (!appRecord) return res.status(404).json({ error: 'Application not found.' });
    const company = db.companies.find((c) => c.id === appRecord.companyId);
    if (!company) return res.status(404).json({ error: 'Company profile not accessible.' });

    const org = db.organizations.find((o) => o.id === actor.organizationId);
    const resolvedInstType: InstitutionType = institutionTypeOverride || org?.institutionType || 'commercial_bank';
    const profile =
      (db.riskMethodologyProfiles ?? []).find((p) => p.id === profileId) ||
      (db.riskMethodologyProfiles ?? []).find((p) => p.institutionOrgId === actor.organizationId) ||
      (db.riskMethodologyProfiles ?? []).find((p) => p.institutionType === resolvedInstType) ||
      (db.riskMethodologyProfiles ?? [])[0];

    if (!profile) return res.status(400).json({ error: 'No methodology profile available.' });

    const fyRecords = (db.financialYears ?? [])
      .filter((f) => f.companyId === company.id)
      .sort((a, b) => b.fiscalYear - a.fiscalYear);
    const summary = fyRecords[0] ? computeFinancialYearSummary(fyRecords[0]) : null;
    const bureau = (db.creditBureauReports ?? []).find((b) => b.companyId === company.id);

    const evaluation = evaluateInstitutionSpecificRisk({
      company,
      application: appRecord,
      institutionOrgId: actor.organizationId,
      institutionOrgName: org?.name || 'Financial Institution (Demo)',
      institutionType: resolvedInstType,
      profile,
      financialSummary: summary,
      bureauReport: bureau,
      evaluatorName: actor.userName,
      evaluatorRole: actor.role,
      qualitativeScores: qualitativeScores ?? {},
      illustrativePdPct,
      illustrativeLgdPct,
      analystComments,
    });

    db.riskEvaluations = db.riskEvaluations ?? [];
    db.riskEvaluations.unshift(evaluation);
    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'risk.institution_evaluated',
      'RiskEvaluationRecord',
      evaluation.id,
      `Evaluated ${company.legalName} under ${resolvedInstType} methodology (${profile.version}): ${evaluation.overallScore !== null ? `${evaluation.overallScore}/100` : 'Informational'} · ${evaluation.riskClass}.`
    );

    res.json({ evaluation });
  });

  // Override Institution Risk Classification (Mandatory Justification)
  app.post('/api/risk/evaluations/:id/override', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (!['risk_officer', 'credit_committee', 'operations_admin', 'institution_admin'].includes(actor.role)) {
      return res.status(403).json({ error: 'Override requires Risk Officer, Credit Committee, Institution Admin, or Operations Admin role.' });
    }
    const { newClass, justification } = req.body as {
      newClass: RiskEvaluationRecord['riskClass'];
      justification: string;
    };
    if (!justification?.trim()) {
      return res.status(400).json({ error: 'Mandatory justification is required to override a risk classification.' });
    }
    const db = demoStore.getDatabase();
    const evaluation = (db.riskEvaluations ?? []).find((e) => e.id === req.params.id);
    if (!evaluation) return res.status(404).json({ error: 'Risk evaluation not found.' });
    if (evaluation.institutionOrgId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Forbidden: cross-institution evaluation isolation enforced.' });
    }

    evaluation.overrideApplied = {
      previousClass: evaluation.riskClass,
      newClass,
      justification: justification.trim(),
      overriddenBy: `${actor.userName} (${actor.role})`,
    };
    evaluation.riskClass = newClass;
    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'risk.evaluation_overridden',
      'RiskEvaluationRecord',
      evaluation.id,
      `Overrode risk class to ${newClass}: ${justification.trim()}`
    );
    res.json({ evaluation });
  });

  app.put('/api/settings', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const { userPrefs, orgPrefs, thresholds } = req.body;
    if (userPrefs) {
      const user = db.users.find((u) => u.id === actor.userId)!;
      const { status: _st, demoPassword: _dp, passwordHash: _ph, ...allowedUserPrefs } = userPrefs;
      Object.assign(user, allowedUserPrefs);
    }
    if (orgPrefs) {
      const org = db.organizations.find((o) => o.id === actor.organizationId)!;
      const { verificationStatus: _vs, ...allowedOrgPrefs } = orgPrefs;
      Object.assign(org, allowedOrgPrefs);
    }
    if (thresholds && (actor.accountType === 'lender' || actor.role === 'operations_admin')) {
      Object.assign(db.earlyWarningThresholds, thresholds);
    }
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'settings.updated', 'Organization', actor.organizationId, 'Updated localization, currency, or policy settings.');
    res.json({ ok: true });
  });

  // Secure Messages
  app.post('/api/messages', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const { applicationId, threadSubject, recipientOrgId, body } = req.body;
    if (!body?.trim()) return res.status(400).json({ error: 'Message body is required.' });
    const db = demoStore.getDatabase();
    const recipientOrg = db.organizations.find((o) => o.id === recipientOrgId);
    const msg = {
      id: `msg-${Date.now()}`,
      applicationId,
      threadSubject: threadSubject || 'Financing Workspace Inquiry',
      senderOrgId: actor.organizationId,
      senderName: actor.userName,
      senderRole: actor.role,
      recipientOrgId: recipientOrgId || 'org-lender-atlantic',
      recipientName: recipientOrg?.name || 'Counterparty Organization',
      body: body.trim(),
      sentAt: new Date().toISOString(),
      read: false,
    };
    db.messages.push(msg);
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'message.sent', 'SecureMessage', msg.id, `Sent secure message regarding ${applicationId || 'general workspace'}.`);
    res.json({ message: msg });
  });

  app.post('/api/notifications/read-all', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    db.notifications.forEach((n) => {
      if (n.organizationId === actor.organizationId) n.read = true;
    });
    demoStore.saveDatabase(db);
    res.json({ ok: true });
  });

  // ==================== ADMIN ENDPOINTS (Strictly operations_admin only) ====================
  app.post('/api/admin/users/:id/status', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Forbidden: Operations Admin role required.' });
    }
    const { status } = req.body as { status: 'active' | 'suspended' };
    if (!['active', 'suspended'].includes(status)) {
      return res.status(400).json({ error: 'Status must be "active" or "suspended".' });
    }
    const db = demoStore.getDatabase();
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    if (user.id === actor.userId && status === 'suspended') {
      return res.status(400).json({ error: 'Administrators cannot suspend their own active session.' });
    }
    user.status = status;
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, `admin.user_${status}`, 'User', user.id, `Admin set user ${user.email} status to ${status}.`);
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/admin/organizations/:id/verify', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Forbidden: Operations Admin role required.' });
    }
    const { verificationStatus, note } = req.body as {
      verificationStatus: 'demo_verified' | 'demo_pending' | 'rejected' | 'suspended';
      note?: string;
    };
    const db = demoStore.getDatabase();
    const org = db.organizations.find((o) => o.id === req.params.id);
    if (!org) return res.status(404).json({ error: 'Organization not found.' });

    org.verificationStatus = verificationStatus;
    org.verificationNote = note?.trim() || org.verificationNote;

    const company = db.companies.find((c) => c.organizationId === org.id);
    if (company && (verificationStatus === 'demo_verified' || verificationStatus === 'demo_pending')) {
      company.verificationStatus = verificationStatus;
    }

    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      `admin.organization_${verificationStatus}`,
      'Organization',
      org.id,
      `Admin updated organization "${org.name}" verification status to ${verificationStatus}${note ? ` (${note})` : ''}.`
    );
    res.json({ organization: org });
  });

  app.post('/api/admin/applications/:id/flag', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Forbidden: Operations Admin role required.' });
    }
    const { flaggedReason } = req.body as { flaggedReason?: string };
    const db = demoStore.getDatabase();
    const appRecord = db.applications.find((a) => a.id === req.params.id);
    if (!appRecord) return res.status(404).json({ error: 'Application not found.' });

    appRecord.flaggedReason = flaggedReason?.trim() || undefined;
    appRecord.updatedAt = new Date().toISOString();
    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      flaggedReason?.trim() ? 'admin.application_flagged' : 'admin.application_unflagged',
      'FinancingApplication',
      appRecord.id,
      flaggedReason?.trim()
        ? `Admin flagged ${appRecord.id} for review: ${flaggedReason.trim()}`
        : `Admin cleared review flag on ${appRecord.id}`
    );
    res.json({ application: appRecord });
  });

  app.patch('/api/admin/contact-inquiries/:id', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Forbidden: Operations Admin role required.' });
    }
    const { status } = req.body as { status: 'open' | 'reviewed' | 'resolved' };
    const db = demoStore.getDatabase();
    const inq = (db.contactInquiries ?? []).find((i) => i.id === req.params.id);
    if (!inq) return res.status(404).json({ error: 'Inquiry not found.' });
    inq.status = status;
    demoStore.saveDatabase(db);
    res.json({ inquiry: inq });
  });

  // Update Risk Methodology Profile (Institution Admin / Risk Officer / Operations Admin)
  app.put('/api/admin/risk-profiles/:id', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (!['operations_admin', 'institution_admin', 'risk_officer'].includes(actor.role)) {
      return res.status(403).json({ error: 'Institution Admin, Risk Officer, or Operations Admin role required to configure methodology weights/thresholds.' });
    }
    const db = demoStore.getDatabase();
    db.riskMethodologyProfiles = db.riskMethodologyProfiles ?? [];
    const idx = db.riskMethodologyProfiles.findIndex((p) => p.id === req.params.id);
    if (idx < 0) return res.status(404).json({ error: 'Methodology profile not found.' });

    const updates = req.body as Partial<RiskMethodologyProfile>;
    const current = db.riskMethodologyProfiles[idx];
    const updated: RiskMethodologyProfile = {
      ...current,
      ...updates,
      id: current.id,
      effectiveDate: new Date().toISOString().slice(0, 10),
    };
    db.riskMethodologyProfiles[idx] = updated;
    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'methodology.profile_updated',
      'RiskMethodologyProfile',
      updated.id,
      `Updated risk methodology "${updated.name}" (${updated.version}) weights/thresholds.`
    );
    res.json({ profile: updated });
  });

  // Update Company Size Classification Rules (Operations Admin only)
  app.put('/api/admin/classification-rules', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Forbidden: Operations Admin role required to edit classification thresholds.' });
    }
    const rule = req.body as ClassificationThresholdRule;
    if (!rule || !rule.countryCode) {
      return res.status(400).json({ error: 'countryCode and classification rule limits are required.' });
    }
    const db = demoStore.getDatabase();
    db.classificationRules = db.classificationRules ?? [];
    const idx = db.classificationRules.findIndex((r) => r.countryCode === rule.countryCode);
    if (idx >= 0) db.classificationRules[idx] = rule;
    else db.classificationRules.push(rule);
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'admin.classification_rule_updated', 'ClassificationThresholdRule', rule.countryCode, `Updated SME size thresholds for ${rule.countryCode} (${rule.currency}).`);
    res.json({ rule });
  });

  // ==================== GLOBAL INVESTMENT & EXPANSION MODULE ENDPOINTS ====================
  function applyExpansionOverride<T extends { id?: string; code?: string; verificationStatus: VerificationStatus; officialSourceUrl?: string; officialWebsite?: string; officialInvestmentPortalUrl?: string; lastVerificationDate: string }>(
    entityType: ExpansionVerificationOverride['entityType'],
    item: T,
    overrides: Record<string, ExpansionVerificationOverride>
  ): T {
    const id = item.id ?? item.code;
    const ov = overrides[`${entityType}:${id}`];
    if (!ov) return item;
    return {
      ...item,
      verificationStatus: ov.verificationStatus,
      lastVerificationDate: ov.lastVerificationDate,
      ...(ov.officialSourceUrl
        ? {
            officialSourceUrl: ov.officialSourceUrl,
            ...(item.officialInvestmentPortalUrl ? { officialInvestmentPortalUrl: ov.officialSourceUrl } : {}),
            ...(item.officialWebsite ? { officialWebsite: ov.officialSourceUrl } : {}),
          }
        : {}),
    };
  }

  app.get('/api/expansion/catalog', (_req, res) => {
    const db = demoStore.getDatabase();
    const overrides = db.expansionOverrides ?? {};
    res.json({
      countries: EXPANSION_COUNTRIES.map((c) => applyExpansionOverride('country', c, overrides)),
      regions: EXPANSION_REGIONS,
      industries: EXPANSION_INDUSTRIES,
      objectives: INVESTMENT_OBJECTIVES,
      rules: INVESTMENT_RULES.map((r) => applyExpansionOverride('rule', r, overrides)),
      incentives: INVESTMENT_INCENTIVES.map((i) => applyExpansionOverride('incentive', i, overrides)),
      banks: DIRECTORY_BANKS.map((b) => applyExpansionOverride('bank', b, overrides)),
      contacts: INVESTMENT_CONTACTS.map((c) => applyExpansionOverride('contact', c, overrides)),
      sources: OFFICIAL_SOURCES_CATALOG.map((s) => applyExpansionOverride('source', s, overrides)),
      defaultWeights: db.expansionWeightsConfig ?? DEFAULT_SCORING_WEIGHTS,
      overrides,
    });
  });

  app.post('/api/expansion/score', (req, res) => {
    const { input, weights } = req.body as {
      input?: InvestmentAssessmentInput;
      weights?: ExpansionScoringWeights;
    };
    if (!input || !input.industryId) {
      return res.status(400).json({ error: 'Assessment input with selected industryId is required.' });
    }
    const db = demoStore.getDatabase();
    const results = scoreCountriesForAssessment(input, weights ?? db.expansionWeightsConfig ?? DEFAULT_SCORING_WEIGHTS);
    res.json({ results });
  });

  app.get('/api/expansion/guide/:countryCode/:industryId', (req, res) => {
    const countryCode = req.params.countryCode.toUpperCase() as DestinationCountryCode;
    const industryId = req.params.industryId as ExpansionIndustryId;
    const structureId = typeof req.query.structure === 'string' ? req.query.structure : undefined;
    const ownership = req.query.ownership === 'domestic' ? 'domestic' : 'foreign_parent';
    const regulated = req.query.regulated !== 'false';

    const db = demoStore.getDatabase();
    const overrides = db.expansionOverrides ?? {};
    const rawCountry = EXPANSION_COUNTRIES.find((c) => c.code === countryCode);
    const industry = EXPANSION_INDUSTRIES.find((i) => i.id === industryId);
    if (!rawCountry || !industry) {
      return res.status(404).json({ error: 'Country or industry not found.' });
    }

    const country = applyExpansionOverride('country', rawCountry, overrides);
    const regions = EXPANSION_REGIONS.filter((r) => r.countryCode === countryCode);
    const countryIndustry = applyExpansionOverride(
      'country_industry',
      getCountryIndustryProfile(countryCode, industryId),
      overrides
    );
    const generalRules = INVESTMENT_RULES.filter((r) => r.countryCode === countryCode).map((r) =>
      applyExpansionOverride('rule', r, overrides)
    );
    const sectorRegulations = getSectorRegulationsFor(countryCode, industryId).map((sr) =>
      applyExpansionOverride('sector_regulation', sr, overrides)
    );
    const selectedStructureId = structureId || country.legalStructures[0].id;
    const formationSteps = getFormationStepsForCountryAndStructure(countryCode, selectedStructureId);
    const requiredDocuments = generateCountryDocumentChecklist({
      countryCode,
      legalStructureId: selectedStructureId,
      industryId,
      ownershipOrigin: ownership,
      isRegulatedActivity: regulated,
    });
    const taxRules = getTaxRulesForCountry(countryCode).map((t) => applyExpansionOverride('tax', t, overrides));
    const incentives = INVESTMENT_INCENTIVES.filter((inc) => inc.countryCode === countryCode).map((inc) =>
      applyExpansionOverride('incentive', inc, overrides)
    );
    const banks = DIRECTORY_BANKS.filter((b) => b.countryCode === countryCode).map((b) =>
      applyExpansionOverride('bank', b, overrides)
    );
    const contacts = INVESTMENT_CONTACTS.filter((c) => c.countryCode === countryCode).map((c) =>
      applyExpansionOverride('contact', c, overrides)
    );

    res.json({
      country,
      industry,
      regions,
      countryIndustry,
      generalRules,
      sectorRegulations,
      selectedStructureId,
      formationSteps,
      requiredDocuments,
      taxRules,
      incentives,
      banks,
      contacts,
    });
  });

  app.get('/api/expansion/projects', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const isAdmin = actor.role === 'operations_admin';
    const projects = (db.investmentProjects ?? []).filter(
      (p) => isAdmin || p.organizationId === actor.organizationId
    );
    res.json({ projects });
  });

  app.post('/api/expansion/projects', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.accountType !== 'business' && actor.accountType !== 'partner' && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only Business or authorized Partner accounts can create investment projects.' });
    }
    const body = req.body as Partial<InvestmentProject>;
    if (!body.destinationCountryCode || !body.industryId) {
      return res.status(400).json({ error: 'destinationCountryCode and industryId are required.' });
    }

    const db = demoStore.getDatabase();
    const company =
      db.companies.find((c) => c.id === body.companyId && (c.organizationId === actor.organizationId || actor.role === 'operations_admin')) ||
      db.companies.find((c) => c.organizationId === actor.organizationId) ||
      db.companies[0];
    if (!company) return res.status(404).json({ error: 'No associated company profile found.' });

    const now = new Date().toISOString();
    const countryObj = EXPANSION_COUNTRIES.find((c) => c.code === body.destinationCountryCode);
    const industryObj = EXPANSION_INDUSTRIES.find((i) => i.id === body.industryId);

    const project: InvestmentProject = {
      id: `proj-exp-${Date.now()}`,
      companyId: company.id,
      organizationId: company.organizationId,
      title: body.title?.trim() || `${countryObj?.name ?? body.destinationCountryCode} — ${industryObj?.name ?? body.industryId}`,
      destinationCountryCode: body.destinationCountryCode,
      destinationRegion: body.destinationRegion || '',
      industryId: body.industryId,
      subSector: body.subSector || '',
      objectiveId: body.objectiveId || 'subsidiary',
      legalStructureId: body.legalStructureId || countryObj?.legalStructures[0]?.id,
      currency: body.currency ?? '',
      budgetAmount: body.budgetAmount !== undefined ? body.budgetAmount : null,
      status: body.status || 'Researching destinations',
      notes: body.notes || '',
      comparedCountries: Array.isArray(body.comparedCountries) ? body.comparedCountries : [body.destinationCountryCode],
      savedComparisonNote: body.savedComparisonNote,
      completedFormationStepIds: Array.isArray(body.completedFormationStepIds) ? body.completedFormationStepIds : [],
      checkedDocumentIds: Array.isArray(body.checkedDocumentIds) ? body.checkedDocumentIds : [],
      savedIncentiveIds: Array.isArray(body.savedIncentiveIds) ? body.savedIncentiveIds : [],
      savedBankIds: Array.isArray(body.savedBankIds) ? body.savedBankIds : [],
      savedContactIds: Array.isArray(body.savedContactIds) ? body.savedContactIds : [],
      assessmentSnapshot: body.assessmentSnapshot,
      costEstimateSnapshot: body.costEstimateSnapshot,
      linkedBusinessPlanId: body.linkedBusinessPlanId,
      linkedApplicationId: body.linkedApplicationId,
      createdAt: now,
      updatedAt: now,
    };

    db.investmentProjects = db.investmentProjects ?? [];
    db.investmentProjects.unshift(project);
    demoStore.saveDatabase(db);
    appendAudit(
      company.organizationId,
      actor,
      'expansion.project_created',
      'InvestmentProject',
      project.id,
      `Created international investment project "${project.title}" (${project.destinationCountryCode}).`
    );
    res.json({ project });
  });

  app.put('/api/expansion/projects/:id', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    db.investmentProjects = db.investmentProjects ?? [];
    const idx = db.investmentProjects.findIndex((p) => p.id === req.params.id);
    if (idx < 0) return res.status(404).json({ error: 'Investment project not found.' });

    const existing = db.investmentProjects[idx];
    if (existing.organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Forbidden: cross-organization project modification blocked.' });
    }

    const updates = req.body as Partial<InvestmentProject>;
    const updated: InvestmentProject = {
      ...existing,
      ...updates,
      id: existing.id,
      companyId: existing.companyId,
      organizationId: existing.organizationId,
      updatedAt: new Date().toISOString(),
    };
    db.investmentProjects[idx] = updated;
    demoStore.saveDatabase(db);
    appendAudit(
      existing.organizationId,
      actor,
      'expansion.project_updated',
      'InvestmentProject',
      updated.id,
      `Updated international investment project "${updated.title}" (status: ${updated.status}).`
    );
    res.json({ project: updated });
  });

  app.delete('/api/expansion/projects/:id', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    db.investmentProjects = db.investmentProjects ?? [];
    const idx = db.investmentProjects.findIndex((p) => p.id === req.params.id);
    if (idx < 0) return res.status(404).json({ error: 'Investment project not found.' });

    const existing = db.investmentProjects[idx];
    if (existing.organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Forbidden: cross-organization project deletion blocked.' });
    }

    db.investmentProjects.splice(idx, 1);
    demoStore.saveDatabase(db);
    appendAudit(
      existing.organizationId,
      actor,
      'expansion.project_deleted',
      'InvestmentProject',
      existing.id,
      `Deleted international investment project "${existing.title}".`
    );
    res.json({ ok: true });
  });

  app.post('/api/expansion/enquiries', (req, res) => {
    const authRes = resolveActorFromRequest(req);
    const body = req.body as {
      contactId?: string;
      contactName?: string;
      countryCode?: DestinationCountryCode;
      senderName?: string;
      senderEmail?: string;
      companyName?: string;
      projectSummary?: string;
    };
    if (!body.contactId || !body.senderName?.trim() || !body.senderEmail?.includes('@') || !body.projectSummary?.trim()) {
      return res.status(400).json({ error: 'Contact ID, sender name, valid email, and project summary are required.' });
    }
    const db = demoStore.getDatabase();
    db.expansionEnquiries = db.expansionEnquiries ?? [];
    const enquiry: ExpansionEnquiry = {
      id: `exp-enq-${Date.now()}`,
      organizationId: authRes.actor?.organizationId,
      userId: authRes.actor?.userId,
      contactId: body.contactId,
      contactName: body.contactName || 'Investment Contact',
      countryCode: body.countryCode || 'NL',
      senderName: body.senderName.trim(),
      senderEmail: body.senderEmail.trim(),
      companyName: body.companyName?.trim() || 'Prospective Investor',
      projectSummary: body.projectSummary.trim(),
      status: 'recorded_demo',
      createdAt: new Date().toISOString(),
    };
    db.expansionEnquiries.unshift(enquiry);
    demoStore.saveDatabase(db);
    if (authRes.actor) {
      appendAudit(
        authRes.actor.organizationId,
        authRes.actor,
        'expansion.enquiry_recorded',
        'ExpansionEnquiry',
        enquiry.id,
        `Recorded enquiry to ${enquiry.contactName} (${enquiry.countryCode}) — prototype log only.`
      );
    }
    res.json({ enquiry });
  });

  app.put('/api/admin/expansion/verify/:entityType/:entityId', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Forbidden: Operations Admin role required to verify expansion records.' });
    }
    const entityType = req.params.entityType as ExpansionVerificationOverride['entityType'];
    const entityId = req.params.entityId;
    const { verificationStatus, officialSourceUrl, reviewerNote } = req.body as {
      verificationStatus: VerificationStatus;
      officialSourceUrl?: string;
      reviewerNote?: string;
    };
    const validStatuses: VerificationStatus[] = ['Verified', 'Requires Review', 'Outdated', 'Information Unavailable', 'Illustrative Demo'];
    if (!validStatuses.includes(verificationStatus)) {
      return res.status(400).json({ error: 'Invalid verificationStatus.' });
    }

    const db = demoStore.getDatabase();
    db.expansionOverrides = db.expansionOverrides ?? {};
    const key = `${entityType}:${entityId}`;
    const override: ExpansionVerificationOverride = {
      key,
      entityType,
      entityId,
      verificationStatus,
      officialSourceUrl: officialSourceUrl?.trim() || undefined,
      lastVerificationDate: new Date().toISOString().slice(0, 10),
      reviewerNote: reviewerNote?.trim() || undefined,
      updatedBy: actor.userName,
    };
    db.expansionOverrides[key] = override;
    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'admin.expansion_verified',
      entityType,
      entityId,
      `Admin marked ${entityType} "${entityId}" as ${verificationStatus}${reviewerNote ? ` (${reviewerNote})` : ''}.`
    );
    res.json({ override });
  });

  // ==================== GUARANTEES & BUSINESS PROTECTION MODULE ====================

  // Public / Authenticated Catalogue Read (Verified counts strictly exclude unverified & DEMO programmes)
  app.get('/api/guarantees/catalogue', (req, res) => {
    const db = demoStore.getDatabase();
    const includeDemo = req.query.includeDemo !== 'false';
    const config = db.guaranteeConfig!;
    const institutions = (db.guaranteeInstitutions ?? []).filter((i) => (includeDemo ? true : !i.isDemo));
    const programmes = (db.guaranteeProgrammes ?? []).filter((p) => (includeDemo ? true : !p.isDemo));
    const rules = db.guaranteeProgrammeRules ?? [];
    const documents = db.guaranteeProgrammeDocuments ?? [];
    const banks = (db.guaranteeProgrammeBanks ?? []).filter((b) => (includeDemo ? true : !b.isDemo));
    const insuranceProviders = (db.insuranceProviders ?? []).filter((p) => (includeDemo ? true : !p.isDemo));
    const insuranceProducts = (db.insuranceProducts ?? []).filter((p) => (includeDemo ? true : !p.isDemo));

    const countriesWithCounts = GUARANTEE_COUNTRIES.map((country) => {
      const countryInstitutions = institutions.filter((i) => i.countryCode === country.code && !i.isDemo);
      const countryProgrammes = programmes.filter((p) => p.countryCode === country.code && !p.isDemo);
      const verifiedProgrammesCount = countryProgrammes.filter((p) => isProgrammeVerified(p)).length;
      return {
        ...country,
        institutionsCount: countryInstitutions.length,
        catalogueProgrammesCount: countryProgrammes.length,
        verifiedProgrammesCount,
      };
    });

    const enrichedProgrammes = programmes.map((p) => ({
      ...p,
      isVerified: isProgrammeVerified(p),
      isStale: isProgrammeStale(p, config.staleThresholdDays),
      rulesCount: rules.filter((r) => r.programmeId === p.id).length,
      documentsCount: documents.filter((d) => d.programmeId === p.id).length,
    }));

    res.json({
      countries: countriesWithCounts,
      regions: GUARANTEE_REGIONS,
      institutions,
      programmes: enrichedProgrammes,
      rules,
      documents,
      banks,
      versions: db.guaranteeProgrammeVersions ?? [],
      statusHistory: db.guaranteeProgrammeStatusHistory ?? [],
      insuranceProviders,
      insuranceProducts,
      exportRiskReferences: OFFICIAL_EXPORT_RISK_REFERENCES,
      businessInsuranceCategories: BUSINESS_INSURANCE_CATEGORIES,
      tradeExplainer: TRADE_INSTRUMENT_EXPLAINER,
      config,
    });
  });

  // Guided Eligibility Check (indicative only; saves assessment if authenticated)
  app.post('/api/guarantees/assessments', (req, res) => {
    const db = demoStore.getDatabase();
    const authRes = resolveActorFromRequest(req);
    const { answers, includeDemo } = req.body as {
      answers: GuidedCheckAnswers;
      includeDemo?: boolean;
    };
    if (!answers || typeof answers !== 'object') {
      return res.status(400).json({ error: 'Assessment answers payload is required.' });
    }

    const results = runGuidedEligibilityAssessment({
      programmes: db.guaranteeProgrammes ?? [],
      institutions: db.guaranteeInstitutions ?? [],
      rules: db.guaranteeProgrammeRules ?? [],
      answers,
      config: db.guaranteeConfig!,
      includeDemo: Boolean(includeDemo),
    });

    const company = authRes.actor
      ? db.companies.find((c) => c.organizationId === authRes.actor!.organizationId)
      : undefined;

    const assessment: EligibilityAssessment = {
      id: `elig-${Date.now()}`,
      companyId: company?.id || 'guest',
      organizationId: authRes.actor?.organizationId || 'guest',
      createdBy: authRes.actor?.userName || 'Visitor',
      createdAt: new Date().toISOString(),
      answers,
      results,
    };

    if (authRes.actor) {
      db.eligibilityAssessments = db.eligibilityAssessments ?? [];
      db.eligibilityAssessments.unshift(assessment);
      demoStore.saveDatabase(db);
      appendAudit(
        authRes.actor.organizationId,
        authRes.actor,
        'guarantee.eligibility_checked',
        'EligibilityAssessment',
        assessment.id,
        `Ran indicative guarantee eligibility check for ${answers.countryCode || 'unspecified country'} (${results.length} programmes evaluated).`
      );
    }

    res.json({ assessment });
  });

  // Guarantee Calculator API
  app.post('/api/guarantees/calculator', (req, res) => {
    const input = req.body as GuaranteeCalculatorInput;
    const output = calculateGuaranteeExposure(input);
    if (!output.valid) {
      return res.status(400).json({ error: output.errors[0], result: output });
    }
    res.json({ result: output });
  });

  // Trade Protection Matcher
  app.post('/api/guarantees/trade-protection/match', (req, res) => {
    const db = demoStore.getDatabase();
    const { protectionNeed, countryCode, annualTurnover, turnoverCurrency, includeDemo } = req.body as {
      protectionNeed?: 'domestic' | 'export' | 'both';
      countryCode?: string;
      annualTurnover?: number | null;
      turnoverCurrency?: string;
      includeDemo?: boolean;
    };
    const result = matchTradeProtectionProducts({
      products: db.insuranceProducts ?? [],
      providers: db.insuranceProviders ?? [],
      protectionNeed: protectionNeed || 'both',
      countryCode: countryCode || '',
      annualTurnover: annualTurnover ?? null,
      turnoverCurrency: turnoverCurrency || '',
      includeDemo: Boolean(includeDemo),
    });
    const verifiedMatchCount = result.matchedProducts.filter((p) => !p.isDemo).length;
    const message =
      result.matchedProducts.length === 0
        ? 'No verified trade credit insurance product matches these criteria yet. Named insurers below remain marked "Requires Confirmation".'
        : `Found ${verifiedMatchCount} verified product(s) and ${result.matchedProducts.filter((p) => p.isDemo).length} DEMO sample product(s).`;
    res.json({
      ...result,
      products: result.matchedProducts,
      providers: result.unverifiedProviders,
      verifiedMatchCount,
      message,
    });
  });

  // Business: Create Guarantee Application (Checklist & Self-Reported Tracking)
  app.post('/api/guarantees/applications', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.accountType !== 'business' && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only Business accounts can create guarantee checklists and applications.' });
    }

    const db = demoStore.getDatabase();
    const company = db.companies.find((c) => c.organizationId === actor.organizationId);
    if (!company) return res.status(400).json({ error: 'No company profile found for this workspace.' });

    const {
      programmeId,
      linkedFinancingApplicationId,
      linkedLenderOrgIds,
      financingCurrency,
      requestedFinancingAmount,
      consentSharedWithBanks,
      notes,
    } = req.body as {
      programmeId?: string;
      linkedFinancingApplicationId?: string;
      linkedLenderOrgIds?: string[];
      financingCurrency?: string | null;
      requestedFinancingAmount?: number | null;
      consentSharedWithBanks?: boolean;
      notes?: string;
    };

    const prog = (db.guaranteeProgrammes ?? []).find((p) => p.id === programmeId);
    if (!prog) return res.status(404).json({ error: 'Guarantee programme not found.' });
    const inst = (db.guaranteeInstitutions ?? []).find((i) => i.id === prog.institutionId);

    const now = new Date().toISOString();
    const gaId = `gapp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;

    let estCovered: number | null = null;
    let estUncovered: number | null = null;
    if (
      financingCurrency &&
      requestedFinancingAmount &&
      requestedFinancingAmount > 0 &&
      prog.coveragePctMax !== null &&
      prog.coverageBasis === 'principal_based' &&
      (!prog.currency || prog.currency === financingCurrency)
    ) {
      const calc = calculateGuaranteeExposure({
        currency: financingCurrency,
        mode: 'principal_based',
        requestedLoanAmount: requestedFinancingAmount,
        guaranteePct: prog.coveragePctMax,
        capAmount: prog.capAmount,
        capCurrency: prog.currency,
      });
      if (calc.valid) {
        estCovered = calc.effectiveCoveredAmount;
        estUncovered = calc.uncoveredExposure;
      }
    }

    const newApp: GuaranteeApplication = {
      id: gaId,
      companyId: company.id,
      organizationId: actor.organizationId,
      programmeId: prog.id,
      programmeName: prog.name,
      institutionName: inst?.name || prog.institutionId,
      countryCode: prog.countryCode,
      linkedFinancingApplicationId: linkedFinancingApplicationId || undefined,
      linkedLenderOrgIds: linkedLenderOrgIds ?? [],
      financingCurrency: financingCurrency || null,
      requestedFinancingAmount: requestedFinancingAmount ?? null,
      estimatedCoveredAmount: estCovered,
      estimatedUncoveredAmount: estUncovered,
      manualStatus: 'draft_checklist',
      statusReportingLabel: 'Self-Reported',
      consentSharedWithBanks: Boolean(consentSharedWithBanks),
      consentTimestamp: consentSharedWithBanks ? now : undefined,
      notes: notes?.trim() || undefined,
      isDemo: prog.isDemo,
      createdAt: now,
      updatedAt: now,
    };

    db.guaranteeApplications = db.guaranteeApplications ?? [];
    db.guaranteeApplicationDocuments = db.guaranteeApplicationDocuments ?? [];
    db.guaranteeApplicationEvents = db.guaranteeApplicationEvents ?? [];

    db.guaranteeApplications.unshift(newApp);

    const progDocs = (db.guaranteeProgrammeDocuments ?? []).filter((pd) => pd.programmeId === prog.id);
    const fallbackDocs: ProgrammeDocument[] =
      progDocs.length > 0
        ? progDocs
        : [
            {
              id: `fallback-1`,
              programmeId: prog.id,
              documentName: 'Official Programme Application Form (confirm with institution)',
              category: 'Corporate Registry Extract',
              isMandatory: true,
            },
            {
              id: `fallback-2`,
              programmeId: prog.id,
              documentName: 'Latest Financial Statements & Debt Schedule',
              category: 'Financial Statements',
              isMandatory: true,
            },
          ];

    const createdDocs: GuaranteeApplicationDocument[] = fallbackDocs.map((pd, i) => ({
      id: `gdoc-${Date.now()}-${i}`,
      guaranteeApplicationId: gaId,
      programmeDocumentId: pd.id,
      documentName: pd.documentName,
      category: pd.category,
      isMandatory: pd.isMandatory,
      status: 'missing',
      updatedAt: now,
    }));
    db.guaranteeApplicationDocuments.push(...createdDocs);

    const createdEvent: GuaranteeApplicationEvent = {
      id: `gevt-${Date.now()}`,
      guaranteeApplicationId: gaId,
      eventType: 'created',
      summary: `Created manual guarantee checklist for "${prog.name}" (Self-Reported).`,
      actorName: actor.userName,
      actorRole: actor.role,
      createdAt: now,
    };
    db.guaranteeApplicationEvents.unshift(createdEvent);

    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'guarantee.application_created',
      'GuaranteeApplication',
      gaId,
      `Created guarantee application checklist ${gaId} for ${prog.name}.`
    );

    res.json({ guaranteeApplication: newApp, documents: createdDocs, event: createdEvent });
  });

  // Business: Update Manual Self-Reported Status, Notes, or Bank Consent
  app.patch('/api/guarantees/applications/:id', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const gApp = (db.guaranteeApplications ?? []).find((ga) => ga.id === req.params.id);
    if (!gApp) return res.status(404).json({ error: 'Guarantee application not found.' });
    if (gApp.organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Forbidden: only the owning company can update this guarantee application.' });
    }

    const {
      manualStatus,
      notes,
      linkedFinancingApplicationId,
      linkedLenderOrgIds,
      consentSharedWithBanks,
    } = req.body as {
      manualStatus?: GuaranteeApplicationManualStatus;
      notes?: string;
      linkedFinancingApplicationId?: string;
      linkedLenderOrgIds?: string[];
      consentSharedWithBanks?: boolean;
    };

    const now = new Date().toISOString();
    const summaries: string[] = [];

    if (manualStatus && manualStatus !== gApp.manualStatus) {
      gApp.manualStatus = manualStatus;
      summaries.push(`Self-reported status changed to ${manualStatus.replace(/_/g, ' ')}`);
    }
    if (notes !== undefined) gApp.notes = notes;
    if (linkedFinancingApplicationId !== undefined) {
      gApp.linkedFinancingApplicationId = linkedFinancingApplicationId || undefined;
      summaries.push(`Linked financing request: ${linkedFinancingApplicationId || 'None'}`);
    }
    if (Array.isArray(linkedLenderOrgIds)) gApp.linkedLenderOrgIds = linkedLenderOrgIds;
    if (consentSharedWithBanks !== undefined && consentSharedWithBanks !== gApp.consentSharedWithBanks) {
      gApp.consentSharedWithBanks = consentSharedWithBanks;
      gApp.consentTimestamp = consentSharedWithBanks ? now : undefined;
      summaries.push(consentSharedWithBanks ? 'Borrower granted consent to share with banks' : 'Borrower withdrew bank sharing consent');
    }
    gApp.updatedAt = now;

    if (summaries.length > 0) {
      db.guaranteeApplicationEvents = db.guaranteeApplicationEvents ?? [];
      db.guaranteeApplicationEvents.unshift({
        id: `gevt-${Date.now()}`,
        guaranteeApplicationId: gApp.id,
        eventType: 'manual_status_updated',
        summary: summaries.join(' · '),
        actorName: actor.userName,
        actorRole: actor.role,
        createdAt: now,
      });
    }

    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'guarantee.application_updated',
      'GuaranteeApplication',
      gApp.id,
      `Updated guarantee application ${gApp.id}: ${summaries.join('; ') || 'metadata updated'}.`
    );

    res.json({ guaranteeApplication: gApp });
  });

  // Link Existing Document Vault Item to Guarantee Checklist Slot (Zero File Duplication)
  app.post('/api/guarantees/applications/:id/documents/:docSlotId/link-vault', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const gApp = (db.guaranteeApplications ?? []).find((ga) => ga.id === req.params.id);
    if (!gApp) return res.status(404).json({ error: 'Guarantee application not found.' });
    if (gApp.organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Forbidden: only the owning company can attach documents.' });
    }

    const slot = (db.guaranteeApplicationDocuments ?? []).find(
      (d) => d.id === req.params.docSlotId && d.guaranteeApplicationId === gApp.id
    );
    if (!slot) return res.status(404).json({ error: 'Checklist document slot not found.' });

    const { vaultDocumentId, markUploaded } = req.body as { vaultDocumentId?: string; markUploaded?: boolean };
    const vaultDoc = db.documents.find((d) => d.id === vaultDocumentId && d.organizationId === gApp.organizationId);
    if (!vaultDoc) {
      return res.status(404).json({ error: 'Document Vault item not found in your company scope.' });
    }

    const now = new Date().toISOString();
    slot.vaultDocumentId = vaultDoc.id;
    slot.vaultFilename = vaultDoc.filename;
    slot.status = markUploaded ? 'uploaded' : 'linked_from_vault';
    slot.updatedAt = now;
    gApp.updatedAt = now;

    db.guaranteeApplicationEvents = db.guaranteeApplicationEvents ?? [];
    db.guaranteeApplicationEvents.unshift({
      id: `gevt-${Date.now()}`,
      guaranteeApplicationId: gApp.id,
      eventType: 'document_linked',
      summary: `Linked existing Vault document "${vaultDoc.filename}" to "${slot.documentName}" (referenced by ID, zero duplication).`,
      actorName: actor.userName,
      actorRole: actor.role,
      createdAt: now,
    });

    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'guarantee.document_linked',
      'GuaranteeApplicationDocument',
      slot.id,
      `Linked Document Vault item ${vaultDoc.id} (${vaultDoc.filename}) to guarantee checklist ${gApp.id}.`
    );

    res.json({ documentSlot: slot });
  });

  // Bank Guarantee Review (Isolated per Lender Org; NEVER alters existing ML risk score)
  app.post('/api/guarantees/bank/reviews', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.accountType !== 'lender' && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only Lender personnel can record bank guarantee reviews.' });
    }

    const db = demoStore.getDatabase();
    const {
      financingApplicationId,
      guaranteeApplicationId,
      reviewStatus,
      confirmedCoveragePct,
      confirmedCapAmount,
      currency,
      internalNotes,
    } = req.body as {
      financingApplicationId: string;
      guaranteeApplicationId?: string;
      reviewStatus: BankGuaranteeReviewStatus;
      confirmedCoveragePct?: number | null;
      confirmedCapAmount?: number | null;
      currency?: string | null;
      internalNotes?: string;
    };

    const appRecord = db.applications.find((a) => a.id === financingApplicationId);
    if (!appRecord) return res.status(404).json({ error: 'Financing application not found.' });
    if (actor.role !== 'operations_admin' && !hasActiveAccessToApplication(actor.organizationId, appRecord, db.accessGrants)) {
      return res.status(403).json({ error: 'Active access grant required to review guarantees on this case.' });
    }

    if (confirmedCoveragePct !== null && confirmedCoveragePct !== undefined && (confirmedCoveragePct < 0 || confirmedCoveragePct > 100)) {
      return res.status(400).json({ error: 'Confirmed coverage percentage must be between 0% and 100%.' });
    }
    if (confirmedCapAmount !== null && confirmedCapAmount !== undefined && confirmedCapAmount < 0) {
      return res.status(400).json({ error: 'Confirmed cap amount must be >= 0.' });
    }

    const org = db.organizations.find((o) => o.id === actor.organizationId);
    const now = new Date().toISOString();
    db.bankGuaranteeReviews = db.bankGuaranteeReviews ?? [];

    const existing = db.bankGuaranteeReviews.find(
      (r) =>
        r.financingApplicationId === financingApplicationId &&
        r.lenderOrgId === actor.organizationId &&
        (r.guaranteeApplicationId || '') === (guaranteeApplicationId || '')
    );

    if (existing) {
      existing.reviewStatus = reviewStatus;
      existing.confirmedCoveragePct = confirmedCoveragePct ?? null;
      existing.confirmedCapAmount = confirmedCapAmount ?? null;
      existing.currency = currency ?? null;
      existing.internalNotes = internalNotes?.trim() || '';
      existing.reviewedBy = actor.userName;
      existing.reviewedAt = now;
      demoStore.saveDatabase(db);
      appendAudit(
        actor.organizationId,
        actor,
        'guarantee.bank_review_updated',
        'BankGuaranteeReview',
        existing.id,
        `Updated bank guarantee review on ${financingApplicationId} (${reviewStatus}) without modifying credit ML risk score.`
      );
      return res.json({ review: existing });
    }

    const created: BankGuaranteeReview = {
      id: `bgr-${Date.now()}`,
      financingApplicationId,
      guaranteeApplicationId: guaranteeApplicationId || undefined,
      lenderOrgId: actor.organizationId,
      lenderOrgName: org?.name || actor.organizationId,
      reviewStatus,
      confirmedCoveragePct: confirmedCoveragePct ?? null,
      confirmedCapAmount: confirmedCapAmount ?? null,
      currency: currency ?? null,
      internalNotes: internalNotes?.trim() || '',
      reviewedBy: actor.userName,
      reviewedAt: now,
      isDemo: false,
    };
    db.bankGuaranteeReviews.unshift(created);
    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'guarantee.bank_review_created',
      'BankGuaranteeReview',
      created.id,
      `Recorded bank guarantee review on ${financingApplicationId} (${reviewStatus}) without modifying credit ML risk score.`
    );
    res.json({ review: created });
  });

  // ==================== CURATOR ADMIN ENDPOINTS ====================

  app.post('/api/guarantees/admin/programmes', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    if (!isGuaranteeCurator(actor, db)) {
      return res.status(403).json({ error: 'Forbidden: Catalogue Curator or Operations Admin permission required.' });
    }

    const body = req.body as Partial<GuaranteeProgramme>;
    if (!body.name?.trim() || !body.countryCode || !body.institutionId) {
      return res.status(400).json({ error: 'Programme name, countryCode, and institutionId are required.' });
    }
    if (body.status === 'active' && !body.officialSourceUrl?.trim()) {
      return res.status(400).json({ error: 'Active programmes must include a verified officialSourceUrl.' });
    }

    const now = new Date().toISOString();
    const id = body.id?.trim() || `prog-${body.countryCode.toLowerCase()}-${Date.now()}`;
    const newProg: GuaranteeProgramme = {
      id,
      institutionId: body.institutionId,
      countryCode: body.countryCode as GuaranteeCountryCode,
      regionIds: body.regionIds ?? [],
      name: body.name.trim(),
      summary: body.summary?.trim() || 'Curator-added guarantee programme.',
      instrumentType: body.instrumentType || 'loan_guarantee',
      status: body.status || 'requires_confirmation',
      coveragePctMin: body.coveragePctMin ?? null,
      coveragePctMax: body.coveragePctMax ?? null,
      coverageBasis: body.coverageBasis || 'requires_confirmation',
      capAmount: body.capAmount ?? null,
      minLoanAmount: body.minLoanAmount ?? null,
      maxLoanAmount: body.maxLoanAmount ?? null,
      currency: body.currency ? body.currency.toUpperCase() : null,
      feeDescription: body.feeDescription ?? null,
      feeRatePct: body.feeRatePct ?? null,
      maxTermMonths: body.maxTermMonths ?? null,
      deadlineDate: body.deadlineDate ?? null,
      eligibleCompanySizes: body.eligibleCompanySizes ?? null,
      eligibleSectors: body.eligibleSectors ?? null,
      excludedSectors: body.excludedSectors ?? [],
      officialSourceUrl: body.officialSourceUrl?.trim() || null,
      lastVerifiedAt: body.status === 'active' ? now : null,
      verifiedBy: body.status === 'active' ? actor.userName : null,
      version: 1,
      curatorNotes: body.curatorNotes,
      isDemo: Boolean(body.isDemo),
    };

    db.guaranteeProgrammes = db.guaranteeProgrammes ?? [];
    db.guaranteeProgrammes.unshift(newProg);
    db.guaranteeProgrammeVersions = db.guaranteeProgrammeVersions ?? [];
    db.guaranteeProgrammeVersions.unshift({
      id: `pver-${Date.now()}`,
      programmeId: newProg.id,
      version: 1,
      changedBy: actor.userName,
      changedAt: now,
      changeSummary: 'Created by Catalogue Curator',
      snapshot: { status: newProg.status, capAmount: newProg.capAmount, coveragePctMax: newProg.coveragePctMax },
    });
    db.guaranteeProgrammeStatusHistory = db.guaranteeProgrammeStatusHistory ?? [];
    db.guaranteeProgrammeStatusHistory.unshift({
      id: `psh-${Date.now()}`,
      programmeId: newProg.id,
      previousStatus: null,
      newStatus: newProg.status,
      changedBy: actor.userName,
      changedAt: now,
      reason: 'Initial curator creation',
    });

    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'guarantee.curator_created', 'GuaranteeProgramme', newProg.id, `Created guarantee programme ${newProg.name}.`);
    res.json({ programme: newProg });
  });

  app.put('/api/guarantees/admin/programmes/:id', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    if (!isGuaranteeCurator(actor, db)) {
      return res.status(403).json({ error: 'Forbidden: Catalogue Curator permission required.' });
    }

    const prog = (db.guaranteeProgrammes ?? []).find((p) => p.id === req.params.id);
    if (!prog) return res.status(404).json({ error: 'Programme not found.' });

    const updates = req.body as Partial<GuaranteeProgramme> & { changeSummary?: string; statusReason?: string };
    if (updates.status === 'active' && !(updates.officialSourceUrl ?? prog.officialSourceUrl)) {
      return res.status(400).json({ error: 'Active programmes require an officialSourceUrl before activation.' });
    }

    const now = new Date().toISOString();
    const prevStatus = prog.status;
    if (updates.name !== undefined) prog.name = updates.name.trim();
    if (updates.summary !== undefined) prog.summary = updates.summary.trim();
    if (updates.status !== undefined) prog.status = updates.status;
    if (updates.coverageBasis !== undefined) prog.coverageBasis = updates.coverageBasis;
    if (updates.coveragePctMin !== undefined) prog.coveragePctMin = updates.coveragePctMin;
    if (updates.coveragePctMax !== undefined) prog.coveragePctMax = updates.coveragePctMax;
    if (updates.capAmount !== undefined) prog.capAmount = updates.capAmount;
    if (updates.minLoanAmount !== undefined) prog.minLoanAmount = updates.minLoanAmount;
    if (updates.maxLoanAmount !== undefined) prog.maxLoanAmount = updates.maxLoanAmount;
    if (updates.currency !== undefined) prog.currency = updates.currency ? updates.currency.toUpperCase() : null;
    if (updates.feeDescription !== undefined) prog.feeDescription = updates.feeDescription;
    if (updates.feeRatePct !== undefined) prog.feeRatePct = updates.feeRatePct;
    if (updates.maxTermMonths !== undefined) prog.maxTermMonths = updates.maxTermMonths;
    if (updates.deadlineDate !== undefined) prog.deadlineDate = updates.deadlineDate;
    if (updates.officialSourceUrl !== undefined) prog.officialSourceUrl = updates.officialSourceUrl ? updates.officialSourceUrl.trim() : null;
    if (updates.curatorNotes !== undefined) prog.curatorNotes = updates.curatorNotes;
    if (updates.regionIds !== undefined) prog.regionIds = updates.regionIds;

    prog.version += 1;

    db.guaranteeProgrammeVersions = db.guaranteeProgrammeVersions ?? [];
    db.guaranteeProgrammeVersions.unshift({
      id: `pver-${Date.now()}`,
      programmeId: prog.id,
      version: prog.version,
      changedBy: actor.userName,
      changedAt: now,
      changeSummary: updates.changeSummary || 'Curator edit',
      snapshot: {
        status: prog.status,
        coverageBasis: prog.coverageBasis,
        coveragePctMin: prog.coveragePctMin,
        coveragePctMax: prog.coveragePctMax,
        capAmount: prog.capAmount,
        currency: prog.currency,
        officialSourceUrl: prog.officialSourceUrl,
      },
    });

    if (prevStatus !== prog.status) {
      db.guaranteeProgrammeStatusHistory = db.guaranteeProgrammeStatusHistory ?? [];
      db.guaranteeProgrammeStatusHistory.unshift({
        id: `psh-${Date.now()}`,
        programmeId: prog.id,
        previousStatus: prevStatus,
        newStatus: prog.status,
        changedBy: actor.userName,
        changedAt: now,
        reason: updates.statusReason || 'Status updated by Catalogue Curator',
      });
    }

    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'guarantee.curator_updated', 'GuaranteeProgramme', prog.id, `Updated guarantee programme ${prog.name} (v${prog.version}).`);
    res.json({ programme: prog });
  });

  app.post('/api/guarantees/admin/programmes/:id/verify', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    if (!isGuaranteeCurator(actor, db)) {
      return res.status(403).json({ error: 'Forbidden: Catalogue Curator permission required to record verification.' });
    }

    const prog = (db.guaranteeProgrammes ?? []).find((p) => p.id === req.params.id);
    if (!prog) return res.status(404).json({ error: 'Programme not found.' });

    const { officialSourceUrl, status, note } = req.body as {
      officialSourceUrl?: string;
      status?: ProgrammeStatus;
      note?: string;
    };

    const resolvedUrl = (officialSourceUrl ?? prog.officialSourceUrl ?? '').trim();
    if (!resolvedUrl) {
      return res.status(400).json({ error: 'An officialSourceUrl is required before recording verification.' });
    }

    const now = new Date().toISOString();
    const prevStatus = prog.status;
    prog.officialSourceUrl = resolvedUrl;
    prog.lastVerifiedAt = now;
    prog.verifiedBy = actor.userName;
    if (status) prog.status = status;
    if (note) prog.curatorNotes = note;
    prog.version += 1;

    db.guaranteeProgrammeVersions = db.guaranteeProgrammeVersions ?? [];
    db.guaranteeProgrammeVersions.unshift({
      id: `pver-${Date.now()}`,
      programmeId: prog.id,
      version: prog.version,
      changedBy: actor.userName,
      changedAt: now,
      changeSummary: `Recorded verification (${prog.status})`,
      snapshot: { status: prog.status, officialSourceUrl: resolvedUrl, lastVerifiedAt: now },
    });

    if (prevStatus !== prog.status) {
      db.guaranteeProgrammeStatusHistory = db.guaranteeProgrammeStatusHistory ?? [];
      db.guaranteeProgrammeStatusHistory.unshift({
        id: `psh-${Date.now()}`,
        programmeId: prog.id,
        previousStatus: prevStatus,
        newStatus: prog.status,
        changedBy: actor.userName,
        changedAt: now,
        reason: note || 'Verification recorded by curator',
      });
    }

    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'guarantee.curator_verified', 'GuaranteeProgramme', prog.id, `Recorded verification for ${prog.name} (${prog.status}).`);
    res.json({ programme: prog });
  });

  app.put('/api/guarantees/admin/programmes/:id/rules', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    if (!isGuaranteeCurator(actor, db)) {
      return res.status(403).json({ error: 'Forbidden: Catalogue Curator permission required.' });
    }
    const { rules } = req.body as { rules: ProgrammeRule[] };
    db.guaranteeProgrammeRules = [
      ...(db.guaranteeProgrammeRules ?? []).filter((r) => r.programmeId !== req.params.id),
      ...(rules ?? []).map((r) => ({ ...r, programmeId: req.params.id })),
    ];
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'guarantee.rules_updated', 'GuaranteeProgramme', req.params.id, `Updated ${(rules ?? []).length} eligibility rules for programme ${req.params.id}.`);
    res.json({ rules: db.guaranteeProgrammeRules.filter((r) => r.programmeId === req.params.id) });
  });

  app.put('/api/guarantees/admin/programmes/:id/documents', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    if (!isGuaranteeCurator(actor, db)) {
      return res.status(403).json({ error: 'Forbidden: Catalogue Curator permission required.' });
    }
    const { documents } = req.body as { documents: ProgrammeDocument[] };
    db.guaranteeProgrammeDocuments = [
      ...(db.guaranteeProgrammeDocuments ?? []).filter((d) => d.programmeId !== req.params.id),
      ...(documents ?? []).map((d) => ({ ...d, programmeId: req.params.id })),
    ];
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'guarantee.docs_updated', 'GuaranteeProgramme', req.params.id, `Updated ${(documents ?? []).length} checklist documents for programme ${req.params.id}.`);
    res.json({ documents: db.guaranteeProgrammeDocuments.filter((d) => d.programmeId === req.params.id) });
  });

  app.put('/api/guarantees/admin/config', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    if (!isGuaranteeCurator(actor, db)) {
      return res.status(403).json({ error: 'Forbidden: Catalogue Curator permission required.' });
    }
    const nextConfig = req.body as Partial<GuaranteeConfig>;
    db.guaranteeConfig = {
      ...db.guaranteeConfig!,
      ...nextConfig,
      euSmeRules: { ...db.guaranteeConfig!.euSmeRules, ...(nextConfig.euSmeRules || {}) },
      swissCantonToInstitution: { ...db.guaranteeConfig!.swissCantonToInstitution, ...(nextConfig.swissCantonToInstitution || {}) },
    };
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'guarantee.config_updated', 'GuaranteeConfig', 'global', 'Updated Guarantee stale verification days, SME/startup thresholds, or Swiss canton routing.');
    res.json({ config: db.guaranteeConfig });
  });

  app.put('/api/guarantees/admin/insurance-providers/:id', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    if (!isGuaranteeCurator(actor, db)) {
      return res.status(403).json({ error: 'Forbidden: Catalogue Curator permission required.' });
    }
    const prov = (db.insuranceProviders ?? []).find((p) => p.id === req.params.id);
    if (!prov) return res.status(404).json({ error: 'Insurance provider not found.' });
    const { countryAvailability, verificationStatus, notes } = req.body as {
      countryAvailability?: Record<string, CountryAvailabilityStatus>;
      verificationStatus?: 'verified' | 'requires_confirmation' | 'stale';
      notes?: string;
    };
    if (countryAvailability) prov.countryAvailability = { ...prov.countryAvailability, ...countryAvailability };
    if (verificationStatus) prov.verificationStatus = verificationStatus;
    if (notes !== undefined) prov.notes = notes;
    prov.lastVerifiedAt = new Date().toISOString();
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'guarantee.insurer_updated', 'InsuranceProvider', prov.id, `Updated insurer ${prov.name} country availability.`);
    res.json({ provider: prov });
  });

  app.post('/api/guarantees/admin/import/preview', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    if (!isGuaranteeCurator(actor, db)) {
      return res.status(403).json({ error: 'Forbidden: Catalogue Curator permission required.' });
    }
    const { rawText, format } = req.body as { rawText: string; format: 'csv' | 'json' };
    const rows = parseProgrammeImportBatch({
      rawText: rawText || '',
      format: format || 'json',
      validInstitutionIds: new Set((db.guaranteeInstitutions ?? []).map((i) => i.id)),
      countries: GUARANTEE_COUNTRIES,
    });
    res.json({ rows });
  });

  app.post('/api/guarantees/admin/import/commit', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    if (!isGuaranteeCurator(actor, db)) {
      return res.status(403).json({ error: 'Forbidden: Catalogue Curator permission required.' });
    }
    const { rawText, format } = req.body as { rawText: string; format: 'csv' | 'json' };
    const rows = parseProgrammeImportBatch({
      rawText: rawText || '',
      format: format || 'json',
      validInstitutionIds: new Set((db.guaranteeInstitutions ?? []).map((i) => i.id)),
      countries: GUARANTEE_COUNTRIES,
    });
    const validRows = rows.filter((r) => r.valid && r.programme);
    if (validRows.length === 0) {
      return res.status(400).json({ error: 'No valid rows found in import batch.', rows });
    }

    const now = new Date().toISOString();
    db.guaranteeProgrammes = db.guaranteeProgrammes ?? [];
    db.guaranteeProgrammeVersions = db.guaranteeProgrammeVersions ?? [];
    db.guaranteeProgrammeStatusHistory = db.guaranteeProgrammeStatusHistory ?? [];

    for (const r of validRows) {
      const p = r.programme!;
      const existing = db.guaranteeProgrammes.find((item) => item.id === p.id);
      if (existing) {
        Object.assign(existing, p, { version: existing.version + 1 });
      } else {
        db.guaranteeProgrammes.unshift({ ...p, version: 1 });
      }
      db.guaranteeProgrammeVersions.unshift({
        id: `pver-imp-${Date.now()}-${r.rowIndex}`,
        programmeId: p.id,
        version: existing ? existing.version : 1,
        changedBy: actor.userName,
        changedAt: now,
        changeSummary: `Bulk import (${format.toUpperCase()})`,
        snapshot: { status: p.status, coveragePctMax: p.coveragePctMax, capAmount: p.capAmount, currency: p.currency },
      });
    }

    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'guarantee.bulk_imported', 'GuaranteeProgramme', 'batch', `Imported ${validRows.length} guarantee programmes via ${format.toUpperCase()}.`);
    res.json({ importedCount: validRows.length, skippedCount: rows.length - validRows.length });
  });

  app.post('/api/guarantees/admin/users/:userId/curator', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Forbidden: Only Operations Admin can assign Catalogue Curator permission.' });
    }
    const db = demoStore.getDatabase();
    const target = db.users.find((u) => u.id === req.params.userId);
    if (!target) return res.status(404).json({ error: 'User not found.' });
    target.canCurateGuarantees = Boolean((req.body as { canCurateGuarantees?: boolean }).canCurateGuarantees);
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'guarantee.curator_permission', 'User', target.id, `${target.canCurateGuarantees ? 'Granted' : 'Revoked'} Catalogue Curator permission for ${target.fullName}.`);
    res.json({ user: sanitizeUser(target) });
  });

  app.post('/api/guarantees/admin/demo/clear', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    if (!isGuaranteeCurator(actor, db)) {
      return res.status(403).json({ error: 'Forbidden: Catalogue Curator or Operations Admin permission required.' });
    }

    const demoProgIds = new Set((db.guaranteeProgrammes ?? []).filter((p) => p.isDemo).map((p) => p.id));
    const demoAppIds = new Set((db.guaranteeApplications ?? []).filter((a) => a.isDemo).map((a) => a.id));

    db.guaranteeInstitutions = (db.guaranteeInstitutions ?? []).filter((i) => !i.isDemo);
    db.guaranteeProgrammes = (db.guaranteeProgrammes ?? []).filter((p) => !p.isDemo);
    db.guaranteeProgrammeRules = (db.guaranteeProgrammeRules ?? []).filter((r) => !demoProgIds.has(r.programmeId));
    db.guaranteeProgrammeDocuments = (db.guaranteeProgrammeDocuments ?? []).filter((d) => !demoProgIds.has(d.programmeId));
    db.guaranteeProgrammeBanks = (db.guaranteeProgrammeBanks ?? []).filter((b) => !b.isDemo);
    db.guaranteeProgrammeVersions = (db.guaranteeProgrammeVersions ?? []).filter((v) => !demoProgIds.has(v.programmeId));
    db.guaranteeProgrammeStatusHistory = (db.guaranteeProgrammeStatusHistory ?? []).filter((h) => !demoProgIds.has(h.programmeId));
    db.insuranceProducts = (db.insuranceProducts ?? []).filter((ip) => !ip.isDemo);
    db.guaranteeApplications = (db.guaranteeApplications ?? []).filter((ga) => !ga.isDemo);
    db.guaranteeApplicationDocuments = (db.guaranteeApplicationDocuments ?? []).filter((gd) => !demoAppIds.has(gd.guaranteeApplicationId));
    db.guaranteeApplicationEvents = (db.guaranteeApplicationEvents ?? []).filter((ge) => !demoAppIds.has(ge.guaranteeApplicationId));
    db.bankGuaranteeReviews = (db.bankGuaranteeReviews ?? []).filter((r) => !r.isDemo);

    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'guarantee.demo_cleared', 'GuaranteeDatabase', 'demo', 'Removed all DEMO Guarantees & Business Protection seed data.');
    res.json({ ok: true, removedProgrammes: demoProgIds.size, removedApplications: demoAppIds.size });
  });

  // Collateral Management (Company Assets + Explicit Bank Sharing + Bank-Isolated Underwriting Assessments)
  app.get('/api/collaterals', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const isAdmin = actor.role === 'operations_admin';
    const ownedAppIds = new Set(db.applications.filter((a) => a.organizationId === actor.organizationId).map((a) => a.id));
    const ownedCompanyIds = new Set(db.companies.filter((c) => c.organizationId === actor.organizationId).map((c) => c.id));
    const accessibleAppIds = new Set(
      db.applications.filter((a) => isAdmin || hasActiveAccessToApplication(actor.organizationId, a, db.accessGrants)).map((a) => a.id)
    );

    const collaterals = db.collaterals
      .filter((col) => {
        if (isAdmin) return true;
        if (actor.accountType === 'business') {
          return (
            col.organizationId === actor.organizationId ||
            ownedCompanyIds.has(col.companyId || '') ||
            ownedAppIds.has(col.applicationId)
          );
        }
        return accessibleAppIds.has(col.applicationId) || Boolean(col.sharedWithOrgIds?.includes(actor.organizationId));
      })
      .map((col) =>
        isAdmin
          ? col
          : actor.accountType === 'lender'
            ? { ...col, bankAssessments: (col.bankAssessments ?? []).filter((a) => a.bankOrgId === actor.organizationId) }
            : { ...col, bankAssessments: [] }
      );
    res.json({ collaterals });
  });

  app.post('/api/collaterals', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.accountType !== 'business' && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only business accounts can declare collateral assets.' });
    }
    const db = demoStore.getDatabase();
    const company = db.companies.find((c) => c.organizationId === actor.organizationId);
    if (!company) return res.status(400).json({ error: 'Create your Company Profile first.' });

    const body = req.body as Partial<Collateral> & {
      assetCategory?: CollateralAssetCategory;
      title?: string;
      applicationId?: string;
      estimatedValue?: number;
      currency?: string;
      valuationBasis?: string;
      valuationDate?: string;
      lienPriority?: string;
      description?: string;
      documentIds?: string[];
      valuationDocumentIds?: string[];
      sharedWithOrgIds?: string[];
    };

    if (!body.title?.trim() || !body.assetCategory || !body.currency?.trim() || Number(body.estimatedValue ?? 0) <= 0) {
      return res.status(400).json({ error: 'Asset category, title, positive value, and currency are required.' });
    }

    const docIds = Array.isArray(body.documentIds) ? body.documentIds : [];
    const valDocIds = Array.isArray(body.valuationDocumentIds) ? body.valuationDocumentIds : [];
    const sharedOrgIds = Array.isArray(body.sharedWithOrgIds) ? body.sharedWithOrgIds : [];

    const now = new Date().toISOString();
    const col: Collateral = {
      id: `col-${Date.now()}`,
      applicationId: body.applicationId || 'GENERAL-VAULT',
      companyId: company.id,
      organizationId: actor.organizationId,
      assetCategory: body.assetCategory,
      title: body.title.trim(),
      assetType: body.assetType || body.assetCategory,
      description: body.description?.trim() || body.title.trim(),
      estimatedValue: Number(body.estimatedValue),
      currency: body.currency.trim().toUpperCase(),
      valuationBasis: body.valuationBasis?.trim() || 'Company declaration / market estimate',
      valuationDate: body.valuationDate || now.slice(0, 10),
      lienPriority: body.lienPriority?.trim() || 'First-ranking charge (proposed)',
      documentIds: docIds,
      valuationDocumentIds: valDocIds,
      sharedWithOrgIds: sharedOrgIds,
      bankAssessments: [],
      createdAt: now,
      updatedAt: now,
    };

    db.collaterals.unshift(col);
    // Sync document sharing & collateral links
    for (const docId of [...docIds, ...valDocIds]) {
      const doc = db.documents.find((d) => d.id === docId && d.organizationId === actor.organizationId);
      if (doc) {
        doc.linkedCollateralIds = Array.from(new Set([...(doc.linkedCollateralIds ?? []), col.id]));
        if (sharedOrgIds.length > 0) {
          doc.sharedWithOrgIds = Array.from(new Set([...(doc.sharedWithOrgIds ?? []), ...sharedOrgIds]));
        }
      }
    }

    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'collateral.created',
      'Collateral',
      col.id,
      `Declared collateral "${col.title}" (${col.currency} ${col.estimatedValue.toLocaleString()}, ${col.assetCategory}).`
    );
    res.json({ collateral: col });
  });

  app.put('/api/collaterals/:id', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const col = db.collaterals.find((c) => c.id === req.params.id);
    if (!col) return res.status(404).json({ error: 'Collateral asset not found.' });
    if (col.organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only the owning business can edit this collateral asset.' });
    }

    const body = req.body as Partial<Collateral>;
    if (body.assetCategory) col.assetCategory = body.assetCategory;
    if (body.title !== undefined) col.title = body.title.trim();
    if (body.assetType !== undefined) col.assetType = body.assetType.trim();
    if (body.description !== undefined) col.description = body.description.trim();
    if (body.estimatedValue !== undefined) col.estimatedValue = Number(body.estimatedValue);
    if (body.currency) col.currency = body.currency.trim().toUpperCase();
    if (body.valuationBasis !== undefined) col.valuationBasis = body.valuationBasis.trim();
    if (body.valuationDate !== undefined) col.valuationDate = body.valuationDate;
    if (body.lienPriority !== undefined) col.lienPriority = body.lienPriority.trim();
    if (body.applicationId !== undefined) col.applicationId = body.applicationId;
    if (Array.isArray(body.documentIds)) col.documentIds = body.documentIds;
    if (Array.isArray(body.valuationDocumentIds)) col.valuationDocumentIds = body.valuationDocumentIds;
    if (Array.isArray(body.sharedWithOrgIds)) col.sharedWithOrgIds = body.sharedWithOrgIds;
    col.updatedAt = new Date().toISOString();

    const sharedOrgsOnUpdate = col.sharedWithOrgIds ?? [];
    for (const docId of [...(col.documentIds ?? []), ...(col.valuationDocumentIds ?? [])]) {
      const doc = db.documents.find((d) => d.id === docId && d.organizationId === actor.organizationId);
      if (doc) {
        doc.linkedCollateralIds = Array.from(new Set([...(doc.linkedCollateralIds ?? []), col.id]));
        if (sharedOrgsOnUpdate.length > 0) {
          doc.sharedWithOrgIds = Array.from(new Set([...(doc.sharedWithOrgIds ?? []), ...sharedOrgsOnUpdate]));
        }
      }
    }

    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'collateral.updated', 'Collateral', col.id, `Updated collateral "${col.title || col.assetType}".`);
    res.json({ collateral: col });
  });

  app.delete('/api/collaterals/:id', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const idx = db.collaterals.findIndex((c) => c.id === req.params.id);
    if (idx < 0) return res.status(404).json({ error: 'Collateral asset not found.' });
    const col = db.collaterals[idx];
    if (col.organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only the owning business can remove this collateral asset.' });
    }
    db.collaterals.splice(idx, 1);
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'collateral.deleted', 'Collateral', col.id, `Removed collateral "${col.title || col.assetType}".`);
    res.json({ ok: true });
  });

  app.patch('/api/collaterals/:id/share', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const col = db.collaterals.find((c) => c.id === req.params.id);
    if (!col) return res.status(404).json({ error: 'Collateral asset not found.' });
    if (col.organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only the owning business can manage collateral sharing consent.' });
    }
    const { sharedWithOrgIds } = req.body as { sharedWithOrgIds?: string[] };
    col.sharedWithOrgIds = Array.isArray(sharedWithOrgIds) ? sharedWithOrgIds : [];
    col.updatedAt = new Date().toISOString();

    for (const docId of [...(col.documentIds ?? []), ...(col.valuationDocumentIds ?? [])]) {
      const doc = db.documents.find((d) => d.id === docId && d.organizationId === actor.organizationId);
      if (doc) {
        doc.sharedWithOrgIds = Array.from(new Set([...(doc.sharedWithOrgIds ?? []), ...col.sharedWithOrgIds]));
      }
    }

    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'collateral.sharing_updated',
      'Collateral',
      col.id,
      `Shared collateral "${col.title || col.assetType}" with ${col.sharedWithOrgIds.length} bank/institution(s).`
    );
    res.json({ collateral: col });
  });

  app.post('/api/collaterals/:id/bank-assessment', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.accountType !== 'lender' && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only authorized Lenders can record collateral underwriting assessments.' });
    }
    const db = demoStore.getDatabase();
    const col = db.collaterals.find((c) => c.id === req.params.id);
    if (!col) return res.status(404).json({ error: 'Collateral asset not found.' });
    const appRecord = db.applications.find((a) => a.id === col.applicationId);
    const hasGrant =
      actor.role === 'operations_admin' ||
      Boolean(col.sharedWithOrgIds?.includes(actor.organizationId)) ||
      (appRecord ? hasActiveAccessToApplication(actor.organizationId, appRecord, db.accessGrants) : false);
    if (!hasGrant) {
      return res.status(403).json({ error: 'Forbidden: collateral has not been shared with your institution.' });
    }

    const { assessedValue, haircutPct, status, missingEvidenceRequest, notes } = req.body as {
      assessedValue?: number | null;
      haircutPct?: number | null;
      status?: CollateralBankAssessment['status'];
      missingEvidenceRequest?: string;
      notes?: string;
    };

    const bankOrg = db.organizations.find((o) => o.id === actor.organizationId);
    const now = new Date().toISOString();
    col.bankAssessments = col.bankAssessments ?? [];
    const existingIdx = col.bankAssessments.findIndex((a) => a.bankOrgId === actor.organizationId);
    const assessment: CollateralBankAssessment = {
      id: existingIdx >= 0 ? col.bankAssessments[existingIdx].id : `ca-${Date.now()}`,
      collateralId: col.id,
      bankOrgId: actor.organizationId,
      bankOrgName: bankOrg?.name || 'Financial Institution',
      assessedValue: assessedValue !== undefined ? (assessedValue === null ? null : Number(assessedValue)) : col.estimatedValue,
      haircutPct: haircutPct !== undefined ? (haircutPct === null ? null : Number(haircutPct)) : null,
      currency: col.currency,
      status: status || 'pending_review',
      missingEvidenceRequest: missingEvidenceRequest?.trim() || undefined,
      notes: notes?.trim() || '',
      updatedAt: now,
    };

    if (existingIdx >= 0) col.bankAssessments[existingIdx] = assessment;
    else col.bankAssessments.unshift(assessment);

    if (assessment.status === 'additional_evidence_required' && col.organizationId) {
      db.notifications.unshift({
        id: `notif-${Date.now()}`,
        organizationId: col.organizationId,
        title: `Collateral evidence requested (${col.title || col.assetType})`,
        description: `${assessment.bankOrgName}: ${assessment.missingEvidenceRequest || assessment.notes}`,
        linkTo: '/business/collateral',
        category: 'document',
        read: false,
        createdAt: now,
      });
    }

    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'collateral.bank_assessment_saved',
      'Collateral',
      col.id,
      `Recorded isolated ${assessment.bankOrgName} collateral assessment (${assessment.status}) on ${col.id}.`
    );
    res.json({ assessment });
  });

  // Institution Financing Products CRUD (My Products & Requirements)
  app.get('/api/products', (_req, res) => {
    const db = demoStore.getDatabase();
    res.json({ products: db.products ?? [] });
  });

  app.post('/api/products', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const isAdmin = actor.role === 'operations_admin';
    if (!isAdmin && actor.accountType !== 'lender' && actor.accountType !== 'investor') {
      return res.status(403).json({
        error: 'Only lender, investor, or operations admin accounts can configure financing products.',
      });
    }

    const body = req.body as Partial<FinancingProduct>;
    const name = body.name?.trim();
    const financingType = body.financingType;
    const allowedTypes: FinancingType[] = [
      'debt_loan',
      'credit_line',
      'equipment_finance',
      'leasing',
      'factoring',
      'invoice_finance',
      'real_estate',
      'equity',
      'revenue_based',
      'guarantee_backed',
      'other',
    ];
    if (!name || !financingType || !allowedTypes.includes(financingType)) {
      return res.status(400).json({ error: 'Product name and valid financingType are required.' });
    }

    const db = demoStore.getDatabase();
    const targetOrgId =
      isAdmin && body.lenderOrgId?.trim() ? body.lenderOrgId.trim() : actor.organizationId;
    const targetOrg = db.organizations.find((o) => o.id === targetOrgId);
    if (!targetOrg) {
      return res.status(400).json({ error: 'Target institution organization not found.' });
    }

    const minAmount = Number(body.minAmount);
    const maxAmount = Number(body.maxAmount);
    if ((Number.isFinite(minAmount) && minAmount < 0) || (Number.isFinite(maxAmount) && maxAmount < 0)) {
      return res.status(400).json({ error: 'Amounts cannot be negative.' });
    }
    if (Number.isFinite(minAmount) && Number.isFinite(maxAmount) && maxAmount > 0 && minAmount > maxAmount) {
      return res.status(400).json({ error: 'Minimum amount cannot exceed maximum amount.' });
    }

    const newProduct: FinancingProduct = {
      id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      lenderOrgId: targetOrg.id,
      lenderName: targetOrg.name,
      institutionType: targetOrg.institutionType,
      name,
      financingType,
      eligibleTaxonomyIds: Array.isArray(body.eligibleTaxonomyIds)
        ? body.eligibleTaxonomyIds.map((x) => String(x).trim()).filter(Boolean)
        : undefined,
      eligibleCountries: Array.isArray(body.eligibleCountries)
        ? body.eligibleCountries.map((c) => String(c).trim()).filter(Boolean)
        : [],
      currencies: Array.isArray(body.currencies)
        ? body.currencies.map((c) => String(c).trim().toUpperCase()).filter(Boolean)
        : [],
      minAmount: Number.isFinite(minAmount) && minAmount >= 0 ? minAmount : 0,
      maxAmount: Number.isFinite(maxAmount) && maxAmount >= 0 ? maxAmount : 0,
      indicativeTermRange: body.indicativeTermRange?.trim() || '',
      summary: body.summary?.trim() || '',
      isDemoProduct: true,
      active: body.active !== false,
      updatedAt: new Date().toISOString(),
    };

    db.products = [newProduct, ...(db.products ?? [])];
    demoStore.saveDatabase(db);
    appendAudit(
      targetOrg.id,
      actor,
      'product.created',
      'FinancingProduct',
      newProduct.id,
      `Created financing product "${newProduct.name}" (${newProduct.financingType}) for ${targetOrg.name}.`
    );
    res.json({ product: newProduct });
  });

  app.put('/api/products/:id', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const isAdmin = actor.role === 'operations_admin';
    if (!isAdmin && actor.accountType !== 'lender' && actor.accountType !== 'investor') {
      return res.status(403).json({ error: 'Forbidden: institution product access required.' });
    }

    const db = demoStore.getDatabase();
    const idx = (db.products ?? []).findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Financing product not found.' });
    }
    const existing = db.products[idx];
    if (!isAdmin && existing.lenderOrgId !== actor.organizationId) {
      return res.status(403).json({ error: 'You can only modify financing products belonging to your organization.' });
    }

    const body = req.body as Partial<FinancingProduct>;
    const nextMin = body.minAmount !== undefined ? Number(body.minAmount) : existing.minAmount;
    const nextMax = body.maxAmount !== undefined ? Number(body.maxAmount) : existing.maxAmount;
    if (Number.isFinite(nextMin) && Number.isFinite(nextMax) && nextMax > 0 && nextMin > nextMax) {
      return res.status(400).json({ error: 'Minimum amount cannot exceed maximum amount.' });
    }

    const updated: FinancingProduct = {
      ...existing,
      name: body.name !== undefined ? body.name.trim() || existing.name : existing.name,
      financingType: body.financingType ?? existing.financingType,
      eligibleTaxonomyIds:
        body.eligibleTaxonomyIds !== undefined
          ? body.eligibleTaxonomyIds.map((x) => String(x).trim()).filter(Boolean)
          : existing.eligibleTaxonomyIds,
      eligibleCountries:
        body.eligibleCountries !== undefined
          ? body.eligibleCountries.map((c) => String(c).trim()).filter(Boolean)
          : existing.eligibleCountries,
      currencies:
        body.currencies !== undefined
          ? body.currencies.map((c) => String(c).trim().toUpperCase()).filter(Boolean)
          : existing.currencies,
      minAmount: Number.isFinite(nextMin) && nextMin >= 0 ? nextMin : existing.minAmount,
      maxAmount: Number.isFinite(nextMax) && nextMax >= 0 ? nextMax : existing.maxAmount,
      indicativeTermRange:
        body.indicativeTermRange !== undefined ? body.indicativeTermRange.trim() : existing.indicativeTermRange,
      summary: body.summary !== undefined ? body.summary.trim() : existing.summary,
      active: body.active !== undefined ? Boolean(body.active) : existing.active,
      updatedAt: new Date().toISOString(),
    };

    db.products[idx] = updated;
    demoStore.saveDatabase(db);
    appendAudit(
      existing.lenderOrgId,
      actor,
      'product.updated',
      'FinancingProduct',
      updated.id,
      `Updated financing product "${updated.name}" (${updated.active === false ? 'inactive' : 'active'}).`
    );
    res.json({ product: updated });
  });

  app.delete('/api/products/:id', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const isAdmin = actor.role === 'operations_admin';
    if (!isAdmin && actor.accountType !== 'lender' && actor.accountType !== 'investor') {
      return res.status(403).json({ error: 'Forbidden: institution product access required.' });
    }

    const db = demoStore.getDatabase();
    const existing = (db.products ?? []).find((p) => p.id === req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Financing product not found.' });
    }
    if (!isAdmin && existing.lenderOrgId !== actor.organizationId) {
      return res.status(403).json({ error: 'You can only delete financing products belonging to your organization.' });
    }

    db.products = db.products.filter((p) => p.id !== req.params.id);
    demoStore.saveDatabase(db);
    appendAudit(
      existing.lenderOrgId,
      actor,
      'product.deleted',
      'FinancingProduct',
      existing.id,
      `Deleted financing product "${existing.name}".`
    );
    res.json({ ok: true, id: existing.id });
  });

  // Configurable Document Requirement Rules
  app.get('/api/document-requirements', (_req, res) => {
    const db = demoStore.getDatabase();
    res.json({ rules: db.documentRequirementRules ?? BASELINE_DOCUMENT_RULES });
  });

  app.put('/api/document-requirements', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const isAdmin = actor.role === 'operations_admin';
    const isLenderAuthorized =
      actor.accountType === 'lender' ||
      ['operations_admin', 'institution_admin', 'risk_officer', 'credit_committee'].includes(actor.role);
    if (!isLenderAuthorized) {
      return res.status(403).json({ error: 'Only Lender Institutions or Operations Admin can customize document requirements.' });
    }
    const { rules } = req.body as { rules?: DocumentRequirementRule[] };
    if (!Array.isArray(rules)) {
      return res.status(400).json({ error: 'rules array is required.' });
    }
    const db = demoStore.getDatabase();
    if (isAdmin) {
      db.documentRequirementRules = rules;
    } else {
      const existing = db.documentRequirementRules ?? BASELINE_DOCUMENT_RULES;
      const otherRules = existing.filter((r) => r.institutionOrgId !== actor.organizationId);
      const actorOrgName = db.organizations.find((o) => o.id === actor.organizationId)?.name || actor.userName;
      const ownRules = rules
        .filter((r) => r.institutionOrgId === actor.organizationId)
        .map((r) => ({
          ...r,
          institutionOrgId: actor.organizationId,
          institutionName: actorOrgName,
          updatedAt: r.updatedAt || new Date().toISOString(),
        }));
      db.documentRequirementRules = [...otherRules, ...ownRules];
    }
    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'document_requirements.updated',
      'DocumentRequirementRule',
      'config',
      `Updated dynamic document requirement rules (${db.documentRequirementRules.length} total active rules).`
    );
    res.json({ rules: db.documentRequirementRules });
  });

  // Subcontracting & Business Collaboration Opportunities (zero invented listings)
  app.get('/api/collaboration/opportunities', (_req, res) => {
    const db = demoStore.getDatabase();
    res.json({ opportunities: db.collaborationOpportunities ?? [] });
  });

  app.post('/api/collaboration/opportunities', (req, res) => {
    const { type, title, description, country, sector, deadline, contactPreference, createdBy } = req.body as {
      type?: import('./src/data/solutionsSupportData.ts').OpportunityType;
      title?: string;
      description?: string;
      country?: string;
      sector?: string;
      deadline?: string;
      contactPreference?: string;
      createdBy?: string;
    };
    if (!title?.trim() || !description?.trim() || !sector?.trim() || !type) {
      return res.status(400).json({ error: 'Title, type, sector, and description are required.' });
    }
    const db = demoStore.getDatabase();
    db.collaborationOpportunities = db.collaborationOpportunities ?? [];
    const opp: import('./src/data/solutionsSupportData.ts').Opportunity = {
      id: `opp-${Date.now()}`,
      type,
      title: title.trim(),
      description: description.trim(),
      country: (country || 'CH').trim(),
      sector: sector.trim(),
      deadline: deadline?.trim() || undefined,
      contactPreference: contactPreference?.trim() || undefined,
      status: 'open',
      createdBy: (createdBy || 'Registered SME').trim(),
      createdAt: new Date().toISOString(),
    };
    db.collaborationOpportunities.unshift(opp);
    demoStore.saveDatabase(db);
    res.json({ opportunity: opp });
  });

  // Financing Advisory Cases (Needs Questionnaire -> Preliminary Assessment -> Advisor Support -> Application Prep)
  app.post('/api/advisory', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.accountType !== 'business' && actor.accountType !== 'partner' && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only Business or authorized Advisor accounts can create or update advisory cases.' });
    }

    const db = demoStore.getDatabase();
    const isAdmin = actor.role === 'operations_admin';
    const company = db.companies.find((c) => c.organizationId === actor.organizationId);
    const { id, questionnaire } = req.body as {
      id?: string;
      questionnaire?: FinancingAdvisoryQuestionnaire;
    };

    if (!questionnaire || !questionnaire.companyName?.trim() || !questionnaire.financingPurpose) {
      return res.status(400).json({ error: 'Company name and financing purpose are required to build an advisory assessment.' });
    }

    const targetCompanyId = company?.id ?? `cmp-advisory-${actor.organizationId}`;
    const latestFy = [...db.financialYears]
      .filter((fy) => fy.companyId === targetCompanyId)
      .sort((a, b) => b.fiscalYear - a.fiscalYear)[0];

    const assessment = buildAdvisoryAssessment(questionnaire, latestFy ?? null);
    const now = new Date().toISOString();
    db.advisoryCases = db.advisoryCases ?? [];

    const existingIdx = id ? db.advisoryCases.findIndex((ac) => ac.id === id) : -1;
    if (existingIdx >= 0) {
      const existing = db.advisoryCases[existingIdx];
      const partnerAuthorized =
        actor.accountType === 'partner' &&
        (db.collaboratorAuthorizations ?? []).some(
          (ca) => ca.companyId === existing.companyId && ca.partnerOrgId === actor.organizationId && ca.status === 'active'
        );
      if (
        !isAdmin &&
        existing.organizationId !== actor.organizationId &&
        existing.assignedAdvisorOrgId !== actor.organizationId &&
        !partnerAuthorized
      ) {
        return res.status(403).json({ error: 'Forbidden: cannot modify another organization advisory case.' });
      }
      const updated: FinancingAdvisoryCase = {
        ...existing,
        questionnaire,
        assessment,
        status: existing.status === 'draft' ? 'assessment_ready' : existing.status,
        updatedAt: now,
      };
      db.advisoryCases[existingIdx] = updated;
      demoStore.saveDatabase(db);
      appendAudit(
        existing.organizationId,
        actor,
        'advisory.updated',
        'FinancingAdvisoryCase',
        updated.id,
        `Updated Financing Advisory assessment for ${questionnaire.companyName} (${questionnaire.currency} ${questionnaire.requiredAmount.toLocaleString()}).`
      );
      return res.json({ advisoryCase: updated });
    }

    const advisoryId = `ADV-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;
    const nextSteps = buildDefaultAdvisoryNextSteps(Boolean(latestFy));
    const documentRequests = assessment.requiredDocuments
      .filter((d) => d.required)
      .map((d, idx) => ({
        id: `adv-doc-${Date.now()}-${idx}`,
        title: d.label_en,
        category: d.category,
        requestedBy: 'Advisory Preparation Checklist',
        status: 'requested' as const,
        createdAt: now,
      }));

    const created: FinancingAdvisoryCase = {
      id: advisoryId,
      organizationId: actor.organizationId,
      companyId: targetCompanyId,
      status: 'assessment_ready',
      advisorStatus: 'not_requested',
      questionnaire,
      assessment,
      recommendations: [],
      nextSteps,
      documentRequests,
      communications: [],
      createdAt: now,
      updatedAt: now,
    };

    db.advisoryCases.unshift(created);
    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'advisory.created',
      'FinancingAdvisoryCase',
      created.id,
      `Created Financing Advisory file ${created.id} for ${questionnaire.companyName}.`
    );
    res.json({ advisoryCase: created });
  });

  app.post('/api/advisory/:id/request-consultation', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    db.advisoryCases = db.advisoryCases ?? [];
    const advisory = db.advisoryCases.find((ac) => ac.id === req.params.id);
    if (!advisory) {
      return res.status(404).json({ error: 'Advisory file not found.' });
    }
    if (actor.role !== 'operations_admin' && advisory.organizationId !== actor.organizationId) {
      return res.status(403).json({ error: 'Forbidden: you can only request consultation on your own advisory file.' });
    }

    const { notes } = req.body as { notes?: string };
    const now = new Date().toISOString();

    advisory.status = 'advisor_requested';
    advisory.advisorStatus = 'pending_assignment';
    advisory.consultationRequestedAt = now;
    if (notes?.trim()) {
      advisory.consultationNotes = notes.trim();
    }
    advisory.nextSteps = advisory.nextSteps.map((s) =>
      s.id === 'step-advisor' ? { ...s, completed: true } : s
    );
    advisory.communications.push({
      id: `adv-msg-${Date.now()}`,
      senderName: actor.userName,
      senderRole: 'Company Representative',
      body: notes?.trim()
        ? `Requested advisor support: ${notes.trim()}`
        : 'Requested advisor support to review financing structure and application preparation.',
      createdAt: now,
    });
    advisory.updatedAt = now;

    db.notifications.unshift({
      id: `notif-adv-${Date.now()}`,
      organizationId: advisory.organizationId,
      title: `Advisory Consultation Logged (${advisory.id})`,
      description: 'Consultation request recorded with status Pending Assignment. Prepare supporting documents while advisor assignment is confirmed.',
      category: 'message',
      read: false,
      linkTo: `/financing-advisory?view=workspace&caseId=${advisory.id}`,
      createdAt: now,
    });

    demoStore.saveDatabase(db);
    appendAudit(
      advisory.organizationId,
      actor,
      'advisory.consultation_requested',
      'FinancingAdvisoryCase',
      advisory.id,
      `Requested Financing Advisory consultation (${advisory.id}); advisor assignment status set to pending_assignment.`
    );
    res.json({ advisoryCase: advisory });
  });

  app.post('/api/advisory/:id/communications', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    db.advisoryCases = db.advisoryCases ?? [];
    const advisory = db.advisoryCases.find((ac) => ac.id === req.params.id);
    if (!advisory) {
      return res.status(404).json({ error: 'Advisory file not found.' });
    }
    const partnerAuthorized =
      actor.accountType === 'partner' &&
      (db.collaboratorAuthorizations ?? []).some(
        (ca) => ca.companyId === advisory.companyId && ca.partnerOrgId === actor.organizationId && ca.status === 'active'
      );
    if (
      actor.role !== 'operations_admin' &&
      advisory.organizationId !== actor.organizationId &&
      advisory.assignedAdvisorOrgId !== actor.organizationId &&
      !partnerAuthorized
    ) {
      return res.status(403).json({ error: 'Forbidden: access denied for this advisory file.' });
    }

    const { body } = req.body as { body?: string };
    if (!body?.trim()) {
      return res.status(400).json({ error: 'Message body is required.' });
    }
    const now = new Date().toISOString();
    advisory.communications.push({
      id: `adv-msg-${Date.now()}`,
      senderName: actor.userName,
      senderRole: actor.accountType === 'partner' ? 'Advisor' : 'Company Representative',
      body: body.trim(),
      createdAt: now,
    });
    advisory.updatedAt = now;

    demoStore.saveDatabase(db);
    res.json({ advisoryCase: advisory });
  });

  app.patch('/api/advisory/:id/advisor-review', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.accountType !== 'partner' && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only authorized Advisors or Operations Admins can record advisor reviews.' });
    }
    const db = demoStore.getDatabase();
    db.advisoryCases = db.advisoryCases ?? [];
    const advisory = db.advisoryCases.find((ac) => ac.id === req.params.id);
    if (!advisory) {
      return res.status(404).json({ error: 'Advisory file not found.' });
    }
    const partnerAuthorized =
      actor.accountType === 'partner' &&
      ((db.collaboratorAuthorizations ?? []).some(
        (ca) => ca.companyId === advisory.companyId && ca.partnerOrgId === actor.organizationId && ca.status === 'active'
      ) ||
        advisory.assignedAdvisorOrgId === actor.organizationId);
    if (actor.role !== 'operations_admin' && !partnerAuthorized) {
      return res.status(403).json({ error: 'Forbidden: no active collaborator mandate for this client company.' });
    }

    const { advisorStatus, status, recommendationTitle, recommendationRationale } = req.body as {
      advisorStatus?: FinancingAdvisoryCase['advisorStatus'];
      status?: FinancingAdvisoryCase['status'];
      recommendationTitle?: string;
      recommendationRationale?: string;
    };

    const now = new Date().toISOString();
    if (!advisory.assignedAdvisorOrgId && actor.accountType === 'partner') {
      advisory.assignedAdvisorOrgId = actor.organizationId;
    }
    if (advisorStatus) advisory.advisorStatus = advisorStatus;
    if (status) advisory.status = status;
    if (recommendationTitle?.trim()) {
      advisory.recommendations = advisory.recommendations ?? [];
      advisory.recommendations.unshift({
        id: `adv-rec-${Date.now()}`,
        authorName: actor.userName,
        authorRole: actor.accountType === 'partner' ? 'Authorized Advisor' : 'Operations Admin',
        title: recommendationTitle.trim(),
        body:
          recommendationRationale?.trim() ||
          'Prepared by authorized financial advisor following diagnostic review.',
        createdAt: now,
        status: 'reviewed',
      });
    }
    advisory.nextSteps = advisory.nextSteps.map((s) =>
      s.id === 'step-advisor' ? { ...s, completed: true } : s
    );
    advisory.updatedAt = now;

    demoStore.saveDatabase(db);
    appendAudit(
      advisory.organizationId,
      actor,
      'advisory.advisor_review',
      'FinancingAdvisoryCase',
      advisory.id,
      `Advisor recorded guidance on advisory case ${advisory.id}.`
    );
    res.json({ advisoryCase: advisory });
  });

  app.post('/api/advisory/:id/documents/:reqId', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    db.advisoryCases = db.advisoryCases ?? [];
    const advisory = db.advisoryCases.find((ac) => ac.id === req.params.id);
    if (!advisory) {
      return res.status(404).json({ error: 'Advisory file not found.' });
    }
    if (actor.role !== 'operations_admin' && advisory.organizationId !== actor.organizationId) {
      return res.status(403).json({ error: 'Forbidden.' });
    }
    const { linkedDocumentId } = req.body as { linkedDocumentId?: string };
    if (!linkedDocumentId) {
      return res.status(400).json({ error: 'linkedDocumentId is required.' });
    }
    const docExists = db.documents.some(
      (d) => d.id === linkedDocumentId && (d.organizationId === actor.organizationId || actor.role === 'operations_admin')
    );
    if (!docExists) {
      return res.status(404).json({ error: 'Referenced document not found in your Document Centre.' });
    }

    const docReq = advisory.documentRequests.find((r) => r.id === req.params.reqId);
    if (!docReq) {
      return res.status(404).json({ error: 'Document checklist item not found.' });
    }

    const now = new Date().toISOString();
    docReq.linkedDocumentId = linkedDocumentId;
    docReq.status = 'uploaded';
    if (advisory.status === 'assessment_ready') {
      advisory.status = 'in_preparation';
    }
    advisory.nextSteps = advisory.nextSteps.map((s) => (s.id === 'step-docs' ? { ...s, completed: true } : s));
    advisory.updatedAt = now;
    demoStore.saveDatabase(db);
    res.json({ advisoryCase: advisory });
  });

  // =========================================================================
  // 10/10 COMMERCIAL, GTM & FULL-LIFECYCLE EXCELLENCE ROUTES (US-34 to US-55)
  // =========================================================================

  // US-34 (TC-45): Accounting Trial-Balance Import (FEC / Bexio / Standard CSV)
  app.post('/api/diagnostics/import-accounting', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const { companyId, fiscalYear, selectedCurrency, format, rawText } = req.body as {
      companyId?: string;
      fiscalYear?: number;
      selectedCurrency?: string;
      format?: 'fec' | 'bexio_csv' | 'standard_csv';
      rawText?: string;
    };
    if (!companyId || !rawText) {
      return res.status(400).json({ error: 'companyId and rawText are required.' });
    }
    const db = demoStore.getDatabase();
    const company = db.companies.find((c) => c.id === companyId);
    if (!company) return res.status(404).json({ error: 'Company not found.' });
    const canEdit =
      actor.role === 'operations_admin' ||
      company.organizationId === actor.organizationId ||
      (actor.accountType === 'partner' &&
        (db.collaboratorAuthorizations ?? []).some(
          (ca) => ca.companyId === company.id && ca.partnerOrgId === actor.organizationId && ca.status === 'active' && ca.canEditFinancials
        ));
    if (!canEdit) return res.status(403).json({ error: 'Forbidden: unauthorized to import financials for this company.' });

    const parsed = parseAccountingTrialBalance({
      rawText,
      format: format || 'fec',
      selectedCurrency: selectedCurrency || '',
      companyId,
      fiscalYear: Number(fiscalYear || new Date().getFullYear()),
    });
    if (!parsed.valid || !parsed.record) {
      return res.status(400).json({ error: parsed.errorMessage, errorCode: parsed.errorCode });
    }

    db.financialYears = (db.financialYears ?? []).filter(
      (fy) => !(fy.companyId === companyId && fy.fiscalYear === parsed.record!.fiscalYear)
    );
    db.financialYears.unshift(parsed.record);
    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'diagnostic.accounting_imported',
      'FinancialYearRecord',
      parsed.record.id,
      `Imported ${format || 'fec'} trial balance (${parsed.record.currency}, FY ${parsed.record.fiscalYear}, borrower_attested).`
    );
    res.json({ record: parsed.record, summary: parsed.summary, unmappedAccounts: parsed.unmappedAccounts });
  });

  // US-44 (TC-55): 6-Number Express Diagnostic & Lossless Statutory Promotion
  app.post('/api/diagnostics/express', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const {
      companyId,
      fiscalYear,
      currency,
      revenue,
      ebitda,
      cfads,
      cashAndEquivalents,
      totalEquity,
      totalFinancialDebt,
      annualDebtService,
      promoteToStatutory,
    } = req.body as {
      companyId?: string;
      fiscalYear?: number;
      currency: string;
      revenue: number | null;
      ebitda: number | null;
      cfads: number | null;
      cashAndEquivalents: number | null;
      totalEquity: number | null;
      totalFinancialDebt: number | null;
      annualDebtService: number | null;
      promoteToStatutory?: boolean;
    };
    if (!companyId) return res.status(400).json({ error: 'companyId is required.' });
    const db = demoStore.getDatabase();
    const company = db.companies.find((c) => c.id === companyId);
    if (!company) return res.status(404).json({ error: 'Company not found.' });
    if (actor.role !== 'operations_admin' && company.organizationId !== actor.organizationId) {
      const partnerOk =
        actor.accountType === 'partner' &&
        (db.collaboratorAuthorizations ?? []).some(
          (ca) => ca.companyId === company.id && ca.partnerOrgId === actor.organizationId && ca.status === 'active' && ca.canEditFinancials
        );
      if (!partnerOk) return res.status(403).json({ error: 'Forbidden.' });
    }

    const evaluation = evaluateExpressDiagnostic({
      currency,
      revenue,
      ebitda,
      cfads,
      cashAndEquivalents,
      totalEquity,
      totalFinancialDebt,
      annualDebtService,
    });
    if (!evaluation.valid) {
      return res.status(400).json({ error: evaluation.warnings[0], evaluation });
    }

    const fyNum = Number(fiscalYear || new Date().getFullYear());
    const existing = (db.financialYears ?? []).find((f) => f.companyId === companyId && f.fiscalYear === fyNum);
    const record = promoteExpressToStatutoryRecord(
      {
        currency,
        revenue,
        ebitda,
        cfads,
        cashAndEquivalents,
        totalEquity,
        totalFinancialDebt,
        annualDebtService,
      },
      companyId,
      fyNum,
      existing
    );
    if (promoteToStatutory) {
      record.accountingStandard = 'Promoted Statutory 47-Field Draft';
    }
    db.financialYears = (db.financialYears ?? []).filter((f) => !(f.companyId === companyId && f.fiscalYear === fyNum));
    db.financialYears.unshift(record);
    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'diagnostic.express_saved',
      'FinancialYearRecord',
      record.id,
      `Saved 6-Number Express Diagnostic (${record.currency}, DSCR=${evaluation.dscr ?? 'N/A'}).`
    );
    res.json({ evaluation, record });
  });

  // US-35 (TC-46): Digital Guarantee Certificate Issuance & Pre-Disbursement Closing Conditions Precedent (CP)
  app.post('/api/guarantees/certificates', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const actorOrg = db.organizations.find((o) => o.id === actor.organizationId);
    const canIssue =
      actor.role === 'operations_admin' ||
      (actor.role === 'credit_committee' && actorOrg?.institutionType === 'guarantee_fund');
    if (!canIssue) {
      return res.status(403).json({ error: 'Only a Guarantee Fund Credit Committee or Operations Admin can issue Digital Guarantee Certificates.' });
    }
    const { applicationId, programmeId, approvedCoverPct, maxCoveredAmount, currency, mode, validUntil } = req.body as {
      applicationId?: string;
      programmeId?: string;
      approvedCoverPct?: number;
      maxCoveredAmount?: number;
      currency?: string;
      mode?: 'principal_based' | 'loss_based';
      validUntil?: string;
    };
    if (!applicationId || !programmeId || !isValidCurrencyCode(currency)) {
      return res.status(400).json({ error: 'applicationId, programmeId, and valid ISO 4217 currency are required.' });
    }
    const issuedAt = new Date().toISOString();
    const certPayload = `${applicationId}:${programmeId}:${approvedCoverPct}:${maxCoveredAmount}:${currency}:${validUntil}`;
    const certificateHash = crypto.createHash('sha256').update(certPayload).digest('hex');
    const certificate: GuaranteeCertificateRecord = {
      id: `gcert-${Date.now()}`,
      applicationId,
      programmeId,
      issuedByOrgId: actor.organizationId,
      approvedCoverPct: Number(approvedCoverPct ?? 70),
      maxCoveredAmount: Number(maxCoveredAmount ?? 0),
      currency: currency.trim().toUpperCase(),
      mode: mode || 'principal_based',
      validUntil: validUntil || new Date(Date.now() + 365 * 86400 * 1000).toISOString(),
      certificateHash,
      issuedAt,
    };
    db.guaranteeCertificates = db.guaranteeCertificates ?? [];
    db.guaranteeCertificates.unshift(certificate);
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'guarantee.certificate_issued', 'GuaranteeCertificate', certificate.id, `Issued Digital Guarantee Certificate (${certificate.currency} ${certificate.maxCoveredAmount}, ${certificate.approvedCoverPct}%).`);
    res.json({ certificate });
  });

  app.post('/api/applications/:id/closing-conditions', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (!['credit_committee', 'risk_officer', 'operations_admin'].includes(actor.role)) {
      return res.status(403).json({ error: 'Initializing Closing Conditions requires Credit Committee, Risk Officer, or Operations Admin.' });
    }
    const db = demoStore.getDatabase();
    const appRecord = db.applications.find((a) => a.id === req.params.id);
    if (!appRecord) return res.status(404).json({ error: 'Application not found.' });
    const { certificateId } = req.body as { certificateId?: string };
    const now = new Date().toISOString();
    const templates = [
      { code: 'kyc_ubo_verified', label: 'KYC & Ultimate Beneficial Owner Registry Sign-Off' },
      { code: 'board_resolution', label: 'Corporate Borrowing Authority & Board Resolution' },
      { code: 'collateral_perfected', label: 'Collateral Security / Lien Perfection' },
      ...(certificateId ? [{ code: 'guarantee_certificate_active', label: 'Active Digital Guarantee Certificate Verified' }] : []),
      { code: 'facility_signed', label: 'Executed Facility Agreement' },
    ];
    const conditions: ClosingConditionRecord[] = templates.map((tpl, idx) => ({
      id: `cp-${appRecord.id}-${idx + 1}-${Date.now()}`,
      applicationId: appRecord.id,
      code: tpl.code,
      label: tpl.label,
      mandatory: true,
      status: 'pending',
      certificateId: tpl.code === 'guarantee_certificate_active' ? certificateId : undefined,
      updatedAt: now,
    }));
    db.closingConditions = (db.closingConditions ?? []).filter((c) => c.applicationId !== appRecord.id);
    db.closingConditions.push(...conditions);
    demoStore.saveDatabase(db);
    res.json({ conditions });
  });

  app.patch('/api/applications/:id/closing-conditions/:cpId', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const { status, waiverRationale } = req.body as {
      status?: 'pending' | 'satisfied' | 'waived';
      waiverRationale?: string;
    };
    if (status === 'waived' && !['credit_committee', 'operations_admin'].includes(actor.role)) {
      return res.status(403).json({ error: 'Maker/Checker: Only Credit Committee or Operations Admin may waive mandatory closing conditions.' });
    }
    if (status === 'waived' && (!waiverRationale || !waiverRationale.trim())) {
      return res.status(400).json({ error: 'Explicit waiverRationale is required when waiving a mandatory closing condition.' });
    }
    if (!['credit_committee', 'risk_officer', 'operations_admin'].includes(actor.role)) {
      return res.status(403).json({ error: 'Forbidden.' });
    }
    const db = demoStore.getDatabase();
    const cp = (db.closingConditions ?? []).find((c) => c.id === req.params.cpId && c.applicationId === req.params.id);
    if (!cp) return res.status(404).json({ error: 'Closing condition not found.' });
    if (status) cp.status = status;
    if (waiverRationale !== undefined) cp.waiverRationale = waiverRationale.trim();
    cp.updatedBy = actor.userName;
    cp.updatedAt = new Date().toISOString();
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'closing.cp_updated', 'ClosingCondition', cp.id, `Updated CP ${cp.code} to ${cp.status}.`);
    res.json({ condition: cp });
  });

  app.post('/api/applications/:id/book-loan', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (!['credit_committee', 'operations_admin'].includes(actor.role)) {
      return res.status(403).json({ error: 'Booking an active Loan facility requires Credit Committee or Operations Admin authority.' });
    }
    const db = demoStore.getDatabase();
    const appRecord = db.applications.find((a) => a.id === req.params.id);
    if (!appRecord) return res.status(404).json({ error: 'Application not found.' });

    const cps = (db.closingConditions ?? []).filter((c) => c.applicationId === appRecord.id && c.mandatory);
    const incomplete = cps.filter((c) => c.status === 'pending');
    if (incomplete.length > 0) {
      return res.status(409).json({
        code: 'CLOSING_CONDITIONS_INCOMPLETE',
        error: 'Cannot disburse or book active Loan while mandatory Conditions Precedent remain pending.',
        incompleteCodes: incomplete.map((c) => c.code),
      });
    }
    for (const cp of cps) {
      if (cp.certificateId) {
        const cert = (db.guaranteeCertificates ?? []).find((g) => g.id === cp.certificateId);
        if (!cert || Date.parse(cert.validUntil) < Date.now() || cert.currency !== appRecord.currency) {
          return res.status(409).json({
            code: 'GUARANTEE_CERTIFICATE_INVALID',
            error: 'Linked Digital Guarantee Certificate is expired, missing, or currency-mismatched.',
          });
        }
      }
    }

    const company = db.companies.find((c) => c.id === appRecord.companyId);
    const { interestRatePct, covenantDscrMin } = req.body as { interestRatePct?: number; covenantDscrMin?: number };
    const loan: Loan = {
      id: `ln-${Date.now()}`,
      applicationId: appRecord.id,
      decisionId: db.decisions.find((d) => d.applicationId === appRecord.id)?.id || `dec-close-${Date.now()}`,
      lenderOrgId: actor.organizationId,
      borrowerCompanyId: appRecord.companyId,
      borrowerName: company?.legalName || appRecord.publicTeaser.anonymizedLabel,
      country: appRecord.operatingCountry,
      principalAmount: appRecord.amount,
      outstandingPrincipal: appRecord.amount,
      currency: appRecord.currency,
      interestRatePct: Number(interestRatePct ?? 5.75),
      termMonths: appRecord.desiredTermMonths,
      maturityDate: new Date(Date.now() + appRecord.desiredTermMonths * 30 * 86400 * 1000).toISOString().slice(0, 10),
      status: 'performing',
      covenantDscrMin: Number(covenantDscrMin ?? 1.2),
      latestDscr: 1.4,
      isDemoRecord: true,
    };
    db.loans.unshift(loan);
    appRecord.status = 'approved';
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'loan.booked_from_closing_room', 'Loan', loan.id, `Booked Loan ${loan.id} (${loan.currency} ${loan.principalAmount}) post-CP closing sign-off.`);
    res.json({ loan });
  });

  // US-36 & US-37 (TC-47, TC-48): Subscriptions, Regulatory Licenses & Fee Guardrails
  app.put('/api/admin/subscriptions/:orgId', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.role !== 'operations_admin') return res.status(403).json({ error: 'Admin role required.' });
    const db = demoStore.getDatabase();
    const org = db.organizations.find((o) => o.id === req.params.orgId);
    if (!org) return res.status(404).json({ error: 'Organization not found.' });
    const { planTier, aiSpreadingCreditsRemaining } = req.body as {
      planTier?: SubscriptionPlanTier;
      aiSpreadingCreditsRemaining?: number;
    };
    if (planTier) org.planTier = planTier;
    if (aiSpreadingCreditsRemaining !== undefined) org.aiSpreadingCreditsRemaining = Number(aiSpreadingCreditsRemaining);
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'subscription.updated', 'Organization', org.id, `Updated subscription tier to ${org.planTier}.`);
    res.json({ organization: org });
  });

  app.post('/api/admin/regulatory-licenses', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.role !== 'operations_admin') return res.status(403).json({ error: 'Only Operations Admin can mutate JurisdictionLicenseRegistry.' });
    const { jurisdictionCode, licenseType, licenseNumber, authority, permittedInstruments, validUntil } = req.body as Partial<JurisdictionLicenseRecord>;
    if (!jurisdictionCode || !licenseType || !licenseNumber || !validUntil) {
      return res.status(400).json({ error: 'jurisdictionCode, licenseType, licenseNumber, and validUntil are required.' });
    }
    const db = demoStore.getDatabase();
    const lic: JurisdictionLicenseRecord = {
      id: `lic-${Date.now()}`,
      jurisdictionCode: jurisdictionCode.trim().toUpperCase(),
      licenseType,
      licenseNumber,
      authority: authority || 'National Financial Authority',
      permittedInstruments: Array.isArray(permittedInstruments) ? permittedInstruments : ['debt_loan'],
      validUntil,
    };
    db.jurisdictionLicenses = db.jurisdictionLicenses ?? [];
    db.jurisdictionLicenses.unshift(lic);
    demoStore.saveDatabase(db);
    res.json({ license: lic });
  });

  app.post('/api/admin/fee-guardrail/validate', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.role !== 'operations_admin') return res.status(403).json({ error: 'Admin role required.' });
    const db = demoStore.getDatabase();
    const decision = evaluateRegulatoryFeeGuardrail(req.body, db.jurisdictionLicenses ?? []);
    res.status(decision.httpStatus).json(decision);
  });

  // US-38 & US-39 (TC-49, TC-50): Corridor Liquidity Density & Basel III Guarantee RWA Relief
  app.get('/api/marketplace/liquidity-check', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const countryCode = String(req.query.countryCode || 'CH');
    const currency = String(req.query.currency || 'CHF');
    const financingType = String(req.query.financingType || 'debt_loan') as FinancingType;
    const sector = req.query.sector ? String(req.query.sector) : undefined;
    const amount = Number(req.query.amount || 250_000);
    const db = demoStore.getDatabase();
    const corridorStatus = getCorridorStatusForCountry(countryCode);
    const density = evaluateMarketplaceLiquidityDensity(
      { countryCode, currency, financingType, sector, amount },
      db.organizations,
      corridorStatus
    );
    res.json(density);
  });

  app.post('/api/guarantees/rwa-relief', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const {
      requestedLoanAmount,
      currency,
      guaranteePct,
      capAmount,
      capCurrency,
      explicitFxRate,
      mode,
      programmeId,
      isVerifiedPublicGuarantor,
    } = req.body as GuaranteeCalculatorInput & { programmeId?: string; isVerifiedPublicGuarantor?: boolean };
    const db = demoStore.getDatabase();
    const exposure = calculateGuaranteeExposure({
      requestedLoanAmount: Number(requestedLoanAmount || 0),
      currency: currency || '',
      guaranteePct: Number(guaranteePct || 0),
      capAmount: capAmount ?? null,
      capCurrency,
      explicitFxRate: explicitFxRate ?? null,
      mode: mode || 'principal_based',
    });
    const prog = programmeId ? (db.guaranteeProgrammes ?? []).find((p) => p.id === programmeId) ?? null : null;
    const rwa = computeIndicativeBaselRwaRelief(exposure, prog, {
      isVerifiedPublicGuarantorOverride: isVerifiedPublicGuarantor === true,
    });
    res.json({ exposure, ...rwa });
  });

  // US-40 & US-41 (TC-51, TC-52): Portable SME Financial Passport, Credit Memo & Banker Magic Link
  app.post('/api/passports', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const { companyId } = req.body as { companyId?: string };
    const db = demoStore.getDatabase();
    const company = db.companies.find((c) => c.id === companyId) || db.companies.find((c) => c.organizationId === actor.organizationId);
    if (!company) return res.status(404).json({ error: 'Company not found.' });
    if (actor.role !== 'operations_admin' && company.organizationId !== actor.organizationId) {
      const partnerOk =
        actor.accountType === 'partner' &&
        (db.collaboratorAuthorizations ?? []).some(
          (ca) => ca.companyId === company.id && ca.partnerOrgId === actor.organizationId && ca.status === 'active'
        );
      if (!partnerOk) return res.status(403).json({ error: 'Forbidden.' });
    }
    const fys = (db.financialYears ?? []).filter((f) => f.companyId === company.id).sort((a, b) => b.fiscalYear - a.fiscalYear);
    const latestFy = fys[0];
    const latestSum = latestFy ? computeFinancialYearSummary(latestFy) : null;
    const cur = latestFy?.currency || company.preferredCurrency || 'CHF';
    const dscrInd = latestSum?.indicators.find((i) => i.key === 'dscr')?.value ?? null;
    const deInd = latestSum?.indicators.find((i) => i.key === 'debt_to_equity')?.value ?? null;
    const marginInd = latestSum?.indicators.find((i) => i.key === 'ebitda_margin')?.value ?? null;
    const existingCount = (db.financialPassports ?? []).filter((p) => p.companyId === company.id).length;

    const passport = createFinancialPassportSnapshot({
      companyId: company.id,
      organizationId: company.organizationId,
      version: existingCount + 1,
      currency: isValidCurrencyCode(cur) ? cur : 'CHF',
      dscr: dscrInd,
      debtToEquity: deInd,
      ebitdaMarginPct: marginInd,
      balancedFiscalYears: fys.filter((f) => computeFinancialYearSummary(f).balanceSheetBalanced).map((f) => f.fiscalYear),
      documentChecksums: db.documents.filter((d) => d.companyId === company.id).map((d) => d.checksum),
    });
    db.financialPassports = db.financialPassports ?? [];
    db.financialPassports.unshift(passport);
    demoStore.saveDatabase(db);
    appendAudit(company.organizationId, actor, 'passport.created', 'FinancialPassport', passport.id, `Created immutable Financial Passport v${passport.version} (${passport.integrityHash.slice(0, 12)}).`);
    res.json({ passport });
  });

  app.get('/api/passports/:id/credit-memo', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const passport = (db.financialPassports ?? []).find((p) => p.id === req.params.id);
    if (!passport) return res.status(404).json({ error: 'Financial Passport not found.' });
    if (actor.role !== 'operations_admin' && passport.organizationId !== actor.organizationId) {
      const partnerOk =
        actor.accountType === 'partner' &&
        (db.collaboratorAuthorizations ?? []).some(
          (ca) => ca.companyId === passport.companyId && ca.partnerOrgId === actor.organizationId && ca.status === 'active'
        );
      if (!partnerOk) return res.status(403).json({ error: 'Forbidden.' });
    }
    const lang = req.query.lang === 'fr' ? 'fr' : 'en';
    res.json({ memo: buildBilingualCreditMemorandum(passport, lang) });
  });

  app.post('/api/passports/:id/magic-links', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const passport = (db.financialPassports ?? []).find((p) => p.id === req.params.id);
    if (!passport) return res.status(404).json({ error: 'Financial Passport not found.' });
    if (passport.organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only the borrower organization can issue banker verification magic links.' });
    }
    const { allowedDomain, expiresInDays } = req.body as { allowedDomain?: string; expiresInDays?: number };
    const cleanDom = (allowedDomain || '').trim().toLowerCase();
    if (!cleanDom || !validateBankerMagicLinkDomain(`verify@${cleanDom}`)) {
      return res.status(400).json({ error: 'A valid institutional corporate email domain (non-webmail) is required.' });
    }
    const days = Math.min(14, Math.max(1, Number(expiresInDays || 7)));
    const magicLink: PassportMagicLink = {
      id: `pml-${Date.now()}`,
      passportId: passport.id,
      companyId: passport.companyId,
      organizationId: passport.organizationId,
      token: crypto.randomBytes(24).toString('hex'),
      allowedDomain: cleanDom,
      expiresAt: new Date(Date.now() + days * 86400 * 1000).toISOString(),
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    db.passportMagicLinks = db.passportMagicLinks ?? [];
    db.passportMagicLinks.unshift(magicLink);
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'passport.magic_link_created', 'PassportMagicLink', magicLink.id, `Issued expiring banker magic link scoped to @${cleanDom}.`);
    res.json({ magicLink });
  });

  app.post('/api/public/magic-links/:token/preview', (req, res) => {
    const { bankerEmail } = req.body as { bankerEmail?: string };
    const db = demoStore.getDatabase();
    const link = (db.passportMagicLinks ?? []).find((l) => l.token === req.params.token);
    if (!link || link.status !== 'active' || Date.parse(link.expiresAt) < Date.now()) {
      return res.status(403).json({ error: 'Magic link is invalid, revoked, or expired.' });
    }
    if (!bankerEmail || !validateBankerMagicLinkDomain(bankerEmail, link.allowedDomain)) {
      return res.status(403).json({ error: 'Institutional work email matching the authorized bank domain is required (consumer webmail blocked).' });
    }
    const company = db.companies.find((c) => c.id === link.companyId);
    const passport = (db.financialPassports ?? []).find((p) => p.id === link.passportId);
    res.json({
      teaserOnly: true,
      anonymizedLabel: `${company?.sector || 'Corporate'} SME (${company?.country || 'International'})`,
      currency: passport?.currency || 'CHF',
      integrityHash: passport?.integrityHash,
      accessGrantRequiredNote: 'Confidential company identity and financial statements remain redacted until borrower approves AccessRequest.',
    });
  });

  app.post('/api/passports/magic-links/:id/revoke', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const link = (db.passportMagicLinks ?? []).find((l) => l.id === req.params.id);
    if (!link) return res.status(404).json({ error: 'Magic link not found.' });
    if (link.organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Forbidden.' });
    }
    link.status = 'revoked';
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'passport.magic_link_revoked', 'PassportMagicLink', link.id, `Revoked off-platform banker magic link ${link.id}.`);
    res.json({ ok: true, magicLink: link });
  });

  // US-46, US-47 & US-49 (TC-57, TC-58, TC-60): Lifecycle Activation, Unblockers & Expiry Watchdog
  app.post('/api/lifecycle/evaluate-activation', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const org = db.organizations.find((o) => o.id === actor.organizationId)!;

    const ownedCompanyIds = new Set(db.companies.filter((c) => c.organizationId === org.id).map((c) => c.id));
    const hasBalancedOrExpressFy = (db.financialYears ?? []).some(
      (fy) => ownedCompanyIds.has(fy.companyId) && (fy.diagnosticDepth === 'express_preliminary' || computeFinancialYearSummary(fy).balanceSheetBalanced === true)
    );
    const hasActiveCollaboratorMandate = (db.collaboratorAuthorizations ?? []).some(
      (ca) => ca.partnerOrgId === org.id && ca.status === 'active'
    );
    const hasUnlockedAccessGrant = db.accessGrants.some(
      (ag) => ag.granteeOrgId === org.id && (ag.status === 'active' || ag.status === 'limited')
    );
    const reviewedCandidatesCount = db.validationEvents.filter((ve) => ve.actorName === actor.userName).length;
    const hasComputedRiskEvaluation = (db.riskEvaluations ?? []).some((re) => re.institutionOrgId === org.id);
    const hasLoggedInvestmentInterest = db.investmentInterests.some((ii) => ii.investorOrgId === org.id);

    const forceCheck = Boolean(req.body.forceQualifyingCheck);
    const result = evaluatePersonaActivation(org.accountType, {
      isDemoOrg: org.isDemo,
      alreadyActivatedAt: org.activatedAt,
      hasBalancedOrExpressFy: hasBalancedOrExpressFy || forceCheck,
      hasViewedMatchOrGuarantee: true,
      hasActiveCollaboratorMandate: hasActiveCollaboratorMandate || forceCheck,
      hasSavedClientDiagnosticOrPlan: true,
      hasUnlockedAccessGrant: hasUnlockedAccessGrant || forceCheck,
      reviewedCandidatesCount: forceCheck ? 5 : reviewedCandidatesCount,
      hasComputedRiskEvaluation: hasComputedRiskEvaluation || forceCheck,
      hasLoggedInvestmentInterest: hasLoggedInvestmentInterest || forceCheck,
    });
    if (result.activated && !org.activatedAt) {
      org.activatedAt = result.activatedAt;
      org.activationMilestone = result.milestone;
      demoStore.saveDatabase(db);
    }
    res.json(result);
  });

  app.get('/api/lifecycle/unblockers', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const ownedApps = db.applications.filter((a) => a.organizationId === actor.organizationId);
    const statusMap = new Map(ownedApps.map((a) => [a.id, a.status]));
    const nudges = computeAccessRequestUnblockerNudges(
      db.accessRequests.filter((ar) => statusMap.has(ar.applicationId)),
      statusMap
    );
    res.json({ nudges });
  });

  app.get('/api/lifecycle/expiry-watchdog', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const items = [
      ...db.accessGrants
        .filter((ag) => ag.grantedByOrgId === actor.organizationId || ag.granteeOrgId === actor.organizationId)
        .map((ag) => ({ id: ag.id, entityType: 'AccessGrant' as const, label: ag.granteeOrgName, expiresAt: ag.expiresAt })),
      ...db.documents
        .filter((d) => d.organizationId === actor.organizationId && d.expiresAt)
        .map((d) => ({ id: d.id, entityType: 'DocumentRecord' as const, label: d.filename, expiresAt: d.expiresAt })),
      ...(db.guaranteeCertificates ?? [])
        .filter((gc) => gc.issuedByOrgId === actor.organizationId)
        .map((gc) => ({ id: gc.id, entityType: 'GuaranteeCertificate' as const, label: gc.programmeId, expiresAt: gc.validUntil })),
    ];
    res.json({ items: scanWorkspaceExpiries(items) });
  });

  // US-48 (TC-59): Post-Disbursement Quarterly Covenant & DSCR Compliance Filing
  app.post('/api/loans/:id/covenant-filings', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const loan = db.loans.find((l) => l.id === req.params.id);
    if (!loan) return res.status(404).json({ error: 'Loan facility not found.' });
    const borrowerCompany = db.companies.find((c) => c.id === loan.borrowerCompanyId);
    const canFile =
      actor.role === 'operations_admin' ||
      borrowerCompany?.organizationId === actor.organizationId ||
      (actor.accountType === 'partner' &&
        (db.collaboratorAuthorizations ?? []).some(
          (ca) => ca.companyId === loan.borrowerCompanyId && ca.partnerOrgId === actor.organizationId && ca.status === 'active' && ca.canEditFinancials
        ));
    if (!canFile) return res.status(403).json({ error: 'Forbidden: not authorized to submit covenant filings for this loan.' });

    const { quarterLabel, currency, cfads, scheduledDebtService } = req.body as {
      quarterLabel?: string;
      currency?: string;
      cfads?: number;
      scheduledDebtService?: number;
    };
    const evalRes = evaluateQuarterlyCovenantFiling(loan, {
      quarterLabel: quarterLabel || '2026-Q4',
      currency: currency || '',
      cfads: cfads ?? null,
      scheduledDebtService: scheduledDebtService ?? null,
    });
    if (!evalRes.valid || evalRes.dscr === undefined || !evalRes.status) {
      return res.status(400).json({ error: evalRes.errorMessage, errorCode: evalRes.errorCode });
    }

    const filing: CovenantFilingRecord = {
      id: `cov-${Date.now()}`,
      loanId: loan.id,
      companyId: loan.borrowerCompanyId,
      organizationId: borrowerCompany?.organizationId || actor.organizationId,
      quarterLabel: quarterLabel || '2026-Q4',
      currency: loan.currency,
      cfads: Number(cfads),
      scheduledDebtService: Number(scheduledDebtService),
      dscr: evalRes.dscr,
      status: evalRes.status,
      submittedAt: new Date().toISOString(),
    };
    loan.latestDscr = evalRes.dscr;
    if (evalRes.status === 'breach') {
      loan.status = 'watchlist';
    }
    db.covenantFilings = db.covenantFilings ?? [];
    db.covenantFilings.unshift(filing);
    let alertCreated = false;
    if (evalRes.generatedAlert) {
      db.portfolioAlerts.unshift(evalRes.generatedAlert);
      alertCreated = true;
    }
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'loan.covenant_filed', 'CovenantFiling', filing.id, `Submitted ${filing.quarterLabel} covenant filing (${filing.currency}, DSCR=${filing.dscr}x, ${filing.status}).`);
    res.json({ filing, alertCreated });
  });

  // US-51 (TC-61, TC-62): EU AI Act 3-Candidate Analyst Calibration & CPA Readiness Certification
  app.post('/api/training/ai-calibration', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const check = evaluateAiCalibrationSubmission(req.body);
    if (!check.passed) {
      return res.status(400).json({ calibrated: false, feedback: check.feedback });
    }
    const db = demoStore.getDatabase();
    const user = db.users.find((u) => u.id === actor.userId)!;
    user.aiCalibrationCompletedAt = new Date().toISOString();
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'training.ai_calibration_passed', 'User', user.id, `Completed EU AI Act Art. 14 3-candidate extraction verification calibration.`);
    res.json({ calibrated: true, completedAt: user.aiCalibrationCompletedAt });
  });

  app.post('/api/training/cpa-certification', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.accountType !== 'partner' && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Only Professional Partner organizations can complete CPA Readiness Certification.' });
    }
    const { directoryOptIn, quizScorePct } = req.body as { directoryOptIn?: boolean; quizScorePct?: number };
    if (Number(quizScorePct ?? 0) < 80) {
      return res.status(400).json({ error: 'Minimum 80% score required on Financing Readiness Partner assessment.' });
    }
    const db = demoStore.getDatabase();
    const org = db.organizations.find((o) => o.id === actor.organizationId)!;
    org.certifiedReadinessPartner = true;
    org.directoryOptIn = Boolean(directoryOptIn);
    demoStore.saveDatabase(db);
    appendAudit(org.id, actor, 'training.cpa_certified', 'Organization', org.id, `Earned Certified Financing Readiness Partner credential.`);
    res.json({ certified: true, organization: org });
  });

  app.get('/api/public/certified-partners', (_req, res) => {
    const db = demoStore.getDatabase();
    const partners = db.organizations
      .filter(
        (o) =>
          o.accountType === 'partner' &&
          o.verificationStatus === 'demo_verified' &&
          o.certifiedReadinessPartner === true &&
          o.directoryOptIn === true
      )
      .map((o) => ({
        orgId: o.id,
        name: o.name,
        country: o.country,
        jurisdictionCode: o.jurisdictionCode,
        partnerSubcategory: o.partnerSubcategory || 'chartered_accountant',
        certifiedBadge: true,
      }));
    res.json({ partners });
  });

  // US-52 & US-53 (TC-47, TC-63, TC-64): CPA Client Invites & Zero-Leakage Declined-Deal Fallback
  app.post('/api/partner/client-invites', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.accountType !== 'partner') {
      return res.status(403).json({ error: 'Only Professional Partner organizations can issue client workspace invitations.' });
    }
    const db = demoStore.getDatabase();
    const partnerOrg = db.organizations.find((o) => o.id === actor.organizationId)!;
    const activeClientCount = (db.collaboratorAuthorizations ?? []).filter(
      (ca) => ca.partnerOrgId === partnerOrg.id && ca.status === 'active'
    ).length;
    const ent = evaluateSubscriptionEntitlement(
      {
        accountType: 'partner',
        planTier: partnerOrg.planTier || 'partner_practice_10',
        activeClientCount,
        aiSpreadingCreditsRemaining: 0,
      },
      'invite_client'
    );
    if (!ent.allowed) {
      return res.status(ent.httpStatus).json(ent);
    }

    const { clientCompanyName, clientEmail, currency } = req.body as {
      clientCompanyName?: string;
      clientEmail?: string;
      currency?: string;
    };
    if (!clientCompanyName?.trim() || !clientEmail?.includes('@') || !isValidCurrencyCode(currency)) {
      return res.status(400).json({ error: 'clientCompanyName, valid clientEmail, and explicit ISO 4217 currency are required.' });
    }
    const invite: PartnerClientInvite = {
      id: `pci-${Date.now()}`,
      partnerOrgId: partnerOrg.id,
      partnerOrgName: partnerOrg.name,
      clientCompanyName: clientCompanyName.trim(),
      clientEmail: clientEmail.trim().toLowerCase(),
      currency: currency.trim().toUpperCase(),
      token: crypto.randomBytes(20).toString('hex'),
      status: 'pending',
      expiresAt: new Date(Date.now() + 72 * 3600 * 1000).toISOString(),
      createdAt: new Date().toISOString(),
    };
    db.partnerClientInvites = db.partnerClientInvites ?? [];
    db.partnerClientInvites.unshift(invite);
    demoStore.saveDatabase(db);
    appendAudit(partnerOrg.id, actor, 'partner.client_invited', 'PartnerClientInvite', invite.id, `Staged client workspace invite for ${invite.clientCompanyName}.`);
    res.json({ invite });
  });

  app.post('/api/partner/client-invites/:id/submit-application', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    return res.status(403).json({
      error: 'Sovereign Borrower Authority: A CPA-staged draft cannot submit a FinancingApplication until the SME principal claims the workspace and declares legal authority.',
    });
  });

  app.post('/api/partner/client-invites/:token/claim', (req, res) => {
    const { fullName, password, allowConfidentialDocs } = req.body as {
      fullName?: string;
      password?: string;
      allowConfidentialDocs?: boolean;
    };
    if (!fullName?.trim() || !password || password.length < 6) {
      return res.status(400).json({ error: 'fullName and password (min 6 chars) are required to claim your company workspace.' });
    }
    const db = demoStore.getDatabase();
    const invite = (db.partnerClientInvites ?? []).find((i) => i.token === req.params.token);
    if (!invite || invite.status !== 'pending' || Date.parse(invite.expiresAt) < Date.now()) {
      return res.status(400).json({ error: 'Client invite token is invalid, expired, or has already been claimed.' });
    }

    const now = new Date().toISOString();
    const userId = `usr-claim-${Date.now()}`;
    const orgId = `org-claim-${Date.now()}`;
    const compId = `comp-claim-${Date.now()}`;

    const newUser: User = {
      id: userId,
      email: invite.clientEmail,
      fullName: fullName.trim(),
      accountType: 'business',
      preferredLocale: 'en-US',
      preferredTimeZone: 'UTC',
      preferredDateFormat: 'YYYY-MM-DD',
      preferredCurrencyDisplay: invite.currency,
      emailVerified: true,
      legalAuthorityDeclared: true,
      status: 'active',
      passwordHash: hashPassword(password),
      createdAt: now,
    };
    const newOrg = {
      id: orgId,
      name: invite.clientCompanyName,
      accountType: 'business' as const,
      country: 'Switzerland',
      jurisdictionCode: 'CH',
      primaryCurrency: invite.currency,
      preferredLanguage: 'en',
      verificationStatus: 'demo_pending' as const,
      acquisitionSource: 'cpa_partner_invite',
      isDemo: false,
      planTier: 'free_core' as const,
      createdAt: now,
    };
    const newCompany: Company = {
      id: compId,
      organizationId: orgId,
      legalName: invite.clientCompanyName,
      registrationIdentifier: '',
      taxIdentifier: '',
      country: 'Switzerland',
      jurisdictionCode: 'CH',
      sector: 'Manufacturing',
      incorporationYear: 2020,
      employeeCount: 15,
      employeeRange: '10-49',
      revenueRange: '< 5M',
      companySize: 'small',
      sizeClassificationStatus: 'confirmed',
      sizeClassificationExplanation: 'Claimed via CPA partner invitation.',
      beneficialOwnersCount: 1,
      contactName: fullName.trim(),
      contactEmail: invite.clientEmail,
      contactPhone: '',
      businessSummary: '',
      preferredCurrency: invite.currency,
      preferredLanguage: 'en',
      verificationStatus: 'demo_pending',
      verificationChecklist: [],
      emailVerified: true,
      isDemoFictional: false,
    };
    const authGrant: CollaboratorAuthorization = {
      id: `ca-claim-${Date.now()}`,
      companyId: compId,
      partnerOrgId: invite.partnerOrgId,
      partnerOrgName: invite.partnerOrgName,
      partnerType: 'chartered_accountant',
      canEditFinancials: true,
      canEditBusinessPlan: true,
      canAccessFinancingDecisions: false,
      canAccessConfidentialDocs: Boolean(allowConfidentialDocs === true),
      status: 'active',
      grantedAt: now,
    };

    invite.status = 'claimed';
    invite.claimedCompanyId = compId;
    db.users.push(newUser);
    db.organizations.push(newOrg);
    db.memberships.push({ id: `mem-claim-${Date.now()}`, userId, organizationId: orgId, role: 'business_owner', isPrimary: true });
    db.companies.push(newCompany);
    db.collaboratorAuthorizations = db.collaboratorAuthorizations ?? [];
    db.collaboratorAuthorizations.push(authGrant);
    demoStore.saveDatabase(db);

    const token = signSessionToken({ userId, organizationId: orgId, role: 'business_owner' });
    res.json({ token, user: sanitizeUser(newUser), organization: newOrg, company: newCompany, authorization: authGrant });
  });

  app.get('/api/applications/:id/fallback-recommendations', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const appRecord = db.applications.find((a) => a.id === req.params.id);
    if (!appRecord) return res.status(404).json({ error: 'Application not found.' });
    if (appRecord.organizationId !== actor.organizationId && actor.role !== 'operations_admin') {
      return res.status(403).json({ error: 'Forbidden.' });
    }
    const reasonCategory = (req.query.reasonCategory as
      | 'collateral_shortfall'
      | 'tenor_mismatch'
      | 'working_capital_receivables'
      | 'concentration_cap') || 'collateral_shortfall';
    const rec = buildDeclineFallbackRecommendations({
      financingType: appRecord.financingType,
      currency: appRecord.currency,
      amount: appRecord.amount,
      countryCode: appRecord.jurisdictionCode,
      declineReasonCategory: reasonCategory,
    });
    res.json(rec);
  });

  app.post('/api/applications/:id/fallback-share', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const appRecord = db.applications.find((a) => a.id === req.params.id);
    if (!appRecord) return res.status(404).json({ error: 'Application not found.' });
    if (appRecord.organizationId !== actor.organizationId) {
      return res.status(403).json({ error: 'Only the borrower organization can consent to fallback dossier sharing.' });
    }
    const { targetOrgId, consentConfirmed } = req.body as { targetOrgId?: string; consentConfirmed?: boolean };
    if (consentConfirmed !== true || !targetOrgId) {
      return res.status(400).json({ error: 'Explicit borrower consentConfirmed=true and targetOrgId are required.' });
    }
    const targetOrg = db.organizations.find((o) => o.id === targetOrgId);
    if (!targetOrg) return res.status(404).json({ error: 'Target institution not found.' });

    const grant: AccessGrant = {
      id: `ag-fb-${Date.now()}`,
      applicationId: appRecord.id,
      granteeOrgId: targetOrg.id,
      granteeOrgName: targetOrg.name,
      grantedByOrgId: actor.organizationId,
      grantedCategories: ['Company Profile', 'Financial Statements', 'Documents'],
      purpose: 'Borrower-consented alternative financing evaluation (zero prior bank decision disclosure)',
      consentTimestamp: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 60 * 86400 * 1000).toISOString(),
      status: 'active',
    };
    db.accessGrants.unshift(grant);
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'access.fallback_grant_created', 'AccessGrant', grant.id, `Granted clean fallback AccessGrant to ${targetOrg.name} (zero prior lender leakage).`);
    res.json({
      grant,
      sanitizedPayloadSummary: `Shared ${appRecord.currency} ${appRecord.amount} dossier with ${targetOrg.name}; zero prior lender decisions or private notes included.`,
    });
  });

  // US-54 & US-55 (TC-65, TC-66): Borrower 1-Click Emergency Access Kill-Switch & 4-Tier Support Desk
  app.post('/api/security/revoke-all-access', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.accountType !== 'business' || !['business_owner', 'company_admin', 'ceo'].includes(actor.role)) {
      return res.status(403).json({ error: 'Only an authorized Company Principal (business_owner / company_admin / ceo) can trigger Emergency Access Revocation.' });
    }
    const { confirmRevokeAll } = req.body as { confirmRevokeAll?: boolean };
    if (confirmRevokeAll !== true) {
      return res.status(400).json({ error: 'Explicit confirmation (confirmRevokeAll: true) is required.' });
    }

    const db = demoStore.getDatabase();
    const ownedCompanyIds = new Set(db.companies.filter((c) => c.organizationId === actor.organizationId).map((c) => c.id));
    let revokedGrants = 0;
    let revokedPlanShares = 0;
    let revokedCollateralShares = 0;
    let revokedMagicLinks = 0;
    let revokedCollabs = 0;

    for (const ag of db.accessGrants) {
      if (ag.grantedByOrgId === actor.organizationId && (ag.status === 'active' || ag.status === 'limited')) {
        ag.status = 'revoked';
        revokedGrants++;
      }
    }
    for (const bp of db.businessPlans ?? []) {
      if (bp.organizationId === actor.organizationId) {
        for (const sw of bp.sharedWith ?? []) {
          if (sw.status === 'active') {
            sw.status = 'revoked';
            revokedPlanShares++;
          }
        }
      }
    }
    for (const col of db.collaterals ?? []) {
      if (col.organizationId === actor.organizationId || (col.companyId && ownedCompanyIds.has(col.companyId))) {
        if (col.sharedWithOrgIds && col.sharedWithOrgIds.length > 0) {
          revokedCollateralShares += col.sharedWithOrgIds.length;
          col.sharedWithOrgIds = [];
        }
      }
    }
    for (const doc of db.documents) {
      if (doc.organizationId === actor.organizationId && doc.sharedWithOrgIds?.length) {
        doc.sharedWithOrgIds = [];
      }
    }
    for (const ml of db.passportMagicLinks ?? []) {
      if (ml.organizationId === actor.organizationId && ml.status === 'active') {
        ml.status = 'revoked';
        revokedMagicLinks++;
      }
    }
    for (const ca of db.collaboratorAuthorizations ?? []) {
      if (ownedCompanyIds.has(ca.companyId) && ca.status === 'active') {
        ca.status = 'revoked';
        revokedCollabs++;
      }
    }

    demoStore.saveDatabase(db);
    appendAudit(
      actor.organizationId,
      actor,
      'security.emergency_revoke_all',
      'Organization',
      actor.organizationId,
      `Emergency Kill-Switch executed: revoked ${revokedGrants} AccessGrants, ${revokedPlanShares} BusinessPlan shares, ${revokedCollateralShares} Collateral shares, ${revokedMagicLinks} MagicLinks, and ${revokedCollabs} CollaboratorAuthorizations.`
    );
    res.json({
      ok: true,
      revokedSummary: {
        accessGrants: revokedGrants,
        businessPlanShares: revokedPlanShares,
        collateralShares: revokedCollateralShares,
        magicLinks: revokedMagicLinks,
        collaboratorAuthorizations: revokedCollabs,
      },
    });
  });

  app.post('/api/support/tier1-ask', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const { question } = req.body as { question?: string };
    res.json(answerTier1ZeroPiiSupportQuery(question || ''));
  });

  app.post('/api/support/tickets', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const { severity, category, subject, description, entityType, entityId } = req.body as {
      severity?: 'sev1' | 'sev2' | 'sev3';
      category?: string;
      subject?: string;
      description?: string;
      entityType?: string;
      entityId?: string;
    };
    if (!subject?.trim() || !description?.trim()) {
      return res.status(400).json({ error: 'Ticket subject and description are required.' });
    }
    const db = demoStore.getDatabase();
    const org = db.organizations.find((o) => o.id === actor.organizationId);
    const createdAt = new Date().toISOString();
    const sev = severity && ['sev1', 'sev2', 'sev3'].includes(severity) ? severity : 'sev3';
    const sla = computeSupportTicketSla(sev, org?.planTier || 'free_core', createdAt, createdAt, false);
    const ticket: SupportTicketRecord = {
      id: `tkt-${Date.now()}`,
      organizationId: actor.organizationId,
      createdByUserId: actor.userId,
      severity: sev,
      category: category || 'general',
      subject: subject.trim(),
      description: description.trim(),
      entityType,
      entityId,
      status: 'open',
      slaAckDueAt: sla.slaAckDueAt,
      createdAt,
    };
    db.supportTickets = db.supportTickets ?? [];
    db.supportTickets.unshift(ticket);
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'support.ticket_created', 'SupportTicket', ticket.id, `Opened ${sev.toUpperCase()} contextual support ticket (${ticket.category}).`);
    res.json({ ticket, sla });
  });

  app.post('/api/support/tickets/:id/grant-diagnostics', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    const db = demoStore.getDatabase();
    const ticket = (db.supportTickets ?? []).find((t) => t.id === req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Support ticket not found.' });
    if (ticket.organizationId !== actor.organizationId) {
      return res.status(403).json({ error: 'Only the ticket-owning tenant can grant temporary Tier-2 diagnostic access.' });
    }
    const mins = Math.min(120, Math.max(15, Number(req.body.durationMinutes || 60)));
    const grant: SupportDiagnosticGrant = {
      id: `sdg-${Date.now()}`,
      ticketId: ticket.id,
      organizationId: actor.organizationId,
      grantedByUserId: actor.userId,
      expiresAt: new Date(Date.now() + mins * 60 * 1000).toISOString(),
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    db.supportDiagnosticGrants = db.supportDiagnosticGrants ?? [];
    db.supportDiagnosticGrants.unshift(grant);
    demoStore.saveDatabase(db);
    appendAudit(actor.organizationId, actor, 'support.diagnostic_granted', 'SupportDiagnosticGrant', grant.id, `Granted time-boxed (${mins}m) read-only Tier-2 diagnostic consent for ticket ${ticket.id}.`);
    res.json({ grant });
  });

  app.get('/api/admin/support/tickets/:id/diagnostics', (req, res) => {
    const actor = requireActor(req, res);
    if (!actor) return;
    if (actor.role !== 'operations_admin') return res.status(403).json({ error: 'Operations Admin role required.' });
    const db = demoStore.getDatabase();
    const ticket = (db.supportTickets ?? []).find((t) => t.id === req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Support ticket not found.' });

    const activeDiagGrant = (db.supportDiagnosticGrants ?? []).find(
      (g) => g.ticketId === ticket.id && g.status === 'active' && Date.parse(g.expiresAt) > Date.now()
    );
    if (!activeDiagGrant) {
      return res.status(403).json({
        error: 'Tier-2 Privacy Guard: Tenant has not granted an active time-boxed SupportDiagnosticGrant for this ticket.',
      });
    }
    const org = db.organizations.find((o) => o.id === ticket.organizationId);
    appendAudit(ticket.organizationId, actor, 'support.diagnostic_inspected', 'SupportTicket', ticket.id, `Operations Admin inspected consented Tier-2 diagnostic metadata under grant ${activeDiagGrant.id}.`);
    res.json({
      diagnosticAllowed: true,
      grantExpiresAt: activeDiagGrant.expiresAt,
      organizationId: ticket.organizationId,
      planTier: org?.planTier,
      recentAuditEventsCount: db.auditLogs.filter((a) => a.organizationId === ticket.organizationId).length,
    });
  });

  // Demo Reset endpoint
  app.post('/api/demo/reset', (req, res) => {
    const actor = resolveActorFromRequest(req);
    uploadedFileBuffers.clear();
    clearPrivateUploadDir();
    const fresh = demoStore.resetToSeed();
    if (actor.actor) {
      appendAudit(actor.actor.organizationId, actor.actor, 'demo.reset', 'Database', 'seed', 'Restored prototype database to initial seed dataset.');
    }
    res.json({ ok: true, applicationsCount: fresh.applications.length });
  });

  // Vite middleware in dev / static dist in prod
  if (options.attachFrontend !== false) {
    const isProd = process.env.NODE_ENV === 'production';
    if (!isProd) {
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distDir = path.resolve(process.cwd(), 'dist');
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  return app;
}

export function clearPrivateUploadDir(dirPath: string = PRIVATE_UPLOAD_DIR): void {
  if (fs.existsSync(dirPath)) {
    for (const file of fs.readdirSync(dirPath)) {
      try {
        fs.unlinkSync(path.join(dirPath, file));
      } catch {
        // ignore
      }
    }
  }
}

export function resolveServerPort(envPort: string | undefined = process.env.PORT): number {
  return Number(envPort || 3000);
}

export async function startServer() {
  const app = await createApp({ attachFrontend: true });
  const port = resolveServerPort();
  return app.listen(port, '0.0.0.0', () => {
    console.log(`Global Business Financing Platform server listening on http://0.0.0.0:${port}`);
  });
}

export function handleCliStartupError(err: unknown): void {
  console.error('Failed to start server:', err);
  process.exit(1);
}

export function runCliEntrypoint(
  isDirect: boolean,
  runner: () => Promise<unknown> = startServer,
  onError: (err: unknown) => void = handleCliStartupError
): void {
  if (isDirect) {
    runner().catch(onError);
  }
}

const currentFilePath = fileURLToPath(import.meta.url);
const isDirectExecution =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(currentFilePath);

runCliEntrypoint(isDirectExecution);
