import type {
  AccountType,
  ApplicationStatus,
  FinancialPassportSnapshot,
  PortfolioAlert,
  SubscriptionPlanTier,
} from '../types/domain.ts';
import { isValidCurrencyCode } from '../utils/currencies.ts';
import { computeDscr } from './financialMath.ts';

function sha256HexIsomorphic(ascii: string): string {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n));
  const bytes = Array.from(new TextEncoder().encode(ascii));
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  const hi = Math.floor(bitLen / 0x100000000);
  const lo = bitLen >>> 0;
  bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
  bytes.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const W = new Array<number>(64);

  for (let i = 0; i < bytes.length; i += 64) {
    for (let t = 0; t < 16; t++) {
      const j = i + t * 4;
      W[t] = ((bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3]) >>> 0;
    }
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(7, W[t - 15]) ^ rotr(18, W[t - 15]) ^ (W[t - 15] >>> 3);
      const s1 = rotr(17, W[t - 2]) ^ rotr(19, W[t - 2]) ^ (W[t - 2] >>> 10);
      W[t] = (W[t - 16] + s0 + W[t - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let t = 0; t < 64; t++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[t] + W[t]) >>> 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((v) => v.toString(16).padStart(8, '0')).join('');
}

const CONSUMER_WEBMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.fr',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'icloud.com',
  'aol.com',
  'proton.me',
  'protonmail.com',
  'mailinator.com',
  'tempmail.com',
  'yopmail.com',
]);

export function validateBankerMagicLinkDomain(email: string, allowedDomain?: string): boolean {
  if (!email || typeof email !== 'string' || !email.includes('@')) return false;
  const domain = email.trim().toLowerCase().split('@').pop() || '';
  if (!domain || !domain.includes('.')) return false;
  if (CONSUMER_WEBMAIL_DOMAINS.has(domain)) return false;
  if (allowedDomain && allowedDomain.trim()) {
    return domain === allowedDomain.trim().toLowerCase();
  }
  return true;
}

export function createFinancialPassportSnapshot(input: {
  companyId: string;
  organizationId: string;
  version?: number;
  currency: string;
  dscr: number | null;
  debtToEquity: number | null;
  ebitdaMarginPct: number | null;
  balancedFiscalYears: number[];
  documentChecksums: string[];
}): FinancialPassportSnapshot {
  const cur = input.currency.trim().toUpperCase();
  const version = input.version ?? 1;
  const canonical = JSON.stringify({
    companyId: input.companyId,
    version,
    currency: cur,
    dscr: input.dscr,
    debtToEquity: input.debtToEquity,
    ebitdaMarginPct: input.ebitdaMarginPct,
    years: [...input.balancedFiscalYears].sort(),
    checksums: [...input.documentChecksums].sort(),
  });
  const integrityHash = sha256HexIsomorphic(canonical);

  return {
    id: `fp-${input.companyId}-v${version}-${Date.now()}`,
    companyId: input.companyId,
    organizationId: input.organizationId,
    version,
    currency: cur,
    dscr: input.dscr,
    debtToEquity: input.debtToEquity,
    ebitdaMarginPct: input.ebitdaMarginPct,
    balancedFiscalYears: [...input.balancedFiscalYears],
    documentChecksums: [...input.documentChecksums],
    integrityHash,
    createdAt: new Date().toISOString(),
  };
}

export function buildBilingualCreditMemorandum(
  passport: FinancialPassportSnapshot,
  lang: 'en' | 'fr' = 'en'
): {
  title: string;
  currency: string;
  integrityHash: string;
  summaryText: string;
  disclaimer: string;
} {
  const dscrLabel = passport.dscr !== null ? `${passport.dscr.toFixed(2)}x` : 'N/A (Missing CFADS)';
  const deLabel = passport.debtToEquity !== null ? `${passport.debtToEquity.toFixed(2)}x` : 'N/A';
  const marginLabel = passport.ebitdaMarginPct !== null ? `${passport.ebitdaMarginPct.toFixed(1)}%` : 'N/A';

  if (lang === 'fr') {
    return {
      title: `Mémorandum Exécutif de Crédit & Garantie (Passeport v${passport.version})`,
      currency: passport.currency,
      integrityHash: passport.integrityHash,
      summaryText: `Devise de référence : ${passport.currency} · DSCR (strict CFADS) : ${dscrLabel} · Dette financière / Fonds propres : ${deLabel} · Marge EBITDA : ${marginLabel} · Exercices équilibrés : ${passport.balancedFiscalYears.join(', ') || 'Aucun'}.`,
      disclaimer:
        'Document de synthèse indicatif soumis au consentement explicite de l’entreprise (AccessGrant) et à la validation indépendante du comité de crédit.',
    };
  }

  return {
    title: `Executive Credit & Guarantee Memorandum (Passport v${passport.version})`,
    currency: passport.currency,
    integrityHash: passport.integrityHash,
    summaryText: `Reference Currency: ${passport.currency} · CFADS DSCR: ${dscrLabel} · Financial Debt / Equity: ${deLabel} · EBITDA Margin: ${marginLabel} · Balanced Fiscal Years: ${passport.balancedFiscalYears.join(', ') || 'None'}.`,
    disclaimer:
      'Indicative executive summary subject to explicit borrower AccessGrant consent and independent credit committee verification.',
  };
}

export interface PlgHandoffPayload {
  sourceTool: string;
  currency: string;
  amount: number;
  guaranteePct?: number;
  durationMonths?: number;
  createdAtMs: number;
}

const PLG_HANDOFF_TTL_MS = 30 * 60 * 1000;

export function validatePlgHandoffPayload(raw: unknown, nowMs = Date.now()): PlgHandoffPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  const currency = typeof candidate.currency === 'string' ? candidate.currency.trim().toUpperCase() : '';
  if (!isValidCurrencyCode(currency)) return null;

  const amount = typeof candidate.amount === 'number' ? candidate.amount : Number(candidate.amount);
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const createdAtMs = typeof candidate.createdAtMs === 'number' ? candidate.createdAtMs : Number(candidate.createdAtMs);
  if (!Number.isFinite(createdAtMs) || nowMs - createdAtMs > PLG_HANDOFF_TTL_MS || createdAtMs > nowMs + 60_000) {
    return null;
  }

  const sourceTool = typeof candidate.sourceTool === 'string' ? candidate.sourceTool.replace(/[^a-z0-9_-]/gi, '').slice(0, 40) : 'calculator';
  const guaranteePct =
    candidate.guaranteePct !== undefined && Number.isFinite(Number(candidate.guaranteePct))
      ? Math.min(100, Math.max(0, Number(candidate.guaranteePct)))
      : undefined;

  return {
    sourceTool: sourceTool || 'calculator',
    currency,
    amount,
    guaranteePct,
    createdAtMs,
  };
}

const ALLOWED_ATTRIBUTION_KEYS = new Set(['utm_source', 'utm_medium', 'utm_campaign', 'tool']);

export function sanitizeAcquisitionAttribution(query: Record<string, unknown> | undefined | null): {
  channel: string;
  safeParams: Record<string, string>;
} {
  if (!query || typeof query !== 'object') {
    return { channel: 'direct', safeParams: {} };
  }
  const safeParams: Record<string, string> = {};
  for (const [key, val] of Object.entries(query)) {
    if (!ALLOWED_ATTRIBUTION_KEYS.has(key)) continue;
    if (typeof val !== 'string') continue;
    if (val.includes('@') || /<script|javascript:/i.test(val)) continue;
    const cleaned = val.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
    if (cleaned) safeParams[key] = cleaned;
  }
  return {
    channel: safeParams.utm_source || safeParams.tool || 'direct',
    safeParams,
  };
}

export function buildPublicSitemapXml(baseUrl: string): string {
  const root = baseUrl.replace(/\/+$/, '');
  const publicPaths = [
    '/',
    '/financing-advisory',
    '/financing-solutions',
    '/find-solution',
    '/guarantees',
    '/guarantees/countries',
    '/guarantees/finder',
    '/guarantees/calculator',
    '/guarantees/compare',
    '/guarantees/trade-protection',
    '/growth',
    '/expansion/find-country',
    '/expansion/compare',
    '/expansion/guides',
    '/expansion/tax-incentives',
    '/resources',
    '/institutions',
    '/how-it-works',
    '/security',
    '/faq',
  ];
  const urls = publicPaths
    .map(
      (p) =>
        `  <url>\n    <loc>${root}${p}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${p === '/' ? '1.0' : '0.8'}</priority>\n  </url>`
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;
}

export function evaluatePersonaActivation(
  accountType: AccountType,
  ctx: {
    isDemoOrg?: boolean;
    alreadyActivatedAt?: string;
    hasBalancedOrExpressFy?: boolean;
    hasViewedMatchOrGuarantee?: boolean;
    hasActiveCollaboratorMandate?: boolean;
    hasSavedClientDiagnosticOrPlan?: boolean;
    hasUnlockedAccessGrant?: boolean;
    reviewedCandidatesCount?: number;
    hasComputedRiskEvaluation?: boolean;
    hasLoggedInvestmentInterest?: boolean;
    nowIso?: string;
  }
): {
  activated: boolean;
  milestone: 'sme_activated' | 'partner_activated' | 'lender_activated' | 'investor_activated';
  activatedAt?: string;
  excludedFromLiveFunnel: boolean;
} {
  const milestoneMap = {
    business: 'sme_activated',
    partner: 'partner_activated',
    lender: 'lender_activated',
    investor: 'investor_activated',
  } as const;
  const milestone = milestoneMap[accountType];

  if (ctx.alreadyActivatedAt) {
    return {
      activated: true,
      milestone,
      activatedAt: ctx.alreadyActivatedAt,
      excludedFromLiveFunnel: Boolean(ctx.isDemoOrg),
    };
  }

  let qualifies = false;
  if (accountType === 'business') {
    qualifies = Boolean(ctx.hasBalancedOrExpressFy && ctx.hasViewedMatchOrGuarantee);
  } else if (accountType === 'partner') {
    qualifies = Boolean(ctx.hasActiveCollaboratorMandate && ctx.hasSavedClientDiagnosticOrPlan);
  } else if (accountType === 'lender') {
    qualifies = Boolean(ctx.hasUnlockedAccessGrant && (ctx.reviewedCandidatesCount ?? 0) >= 5 && ctx.hasComputedRiskEvaluation);
  } else if (accountType === 'investor') {
    qualifies = Boolean(ctx.hasUnlockedAccessGrant && ctx.hasLoggedInvestmentInterest);
  }

  return {
    activated: qualifies,
    milestone,
    activatedAt: qualifies ? ctx.nowIso || new Date().toISOString() : undefined,
    excludedFromLiveFunnel: Boolean(ctx.isDemoOrg),
  };
}

export function computeAccessRequestUnblockerNudges(
  requests: {
    id: string;
    applicationId: string;
    status: string;
    requestedAt: string;
    nudgesSentCount?: number;
  }[],
  applicationStatuses: Map<string, ApplicationStatus>,
  nowMs = Date.now()
): { accessRequestId: string; applicationId: string; nudgeNumber: 1 | 2 }[] {
  const out: { accessRequestId: string; applicationId: string; nudgeNumber: 1 | 2 }[] = [];
  for (const ar of requests) {
    if (ar.status !== 'pending') continue;
    const appStatus = applicationStatuses.get(ar.applicationId);
    if (!appStatus || appStatus === 'withdrawn' || appStatus === 'closed') continue;
    const sent = ar.nudgesSentCount ?? 0;
    if (sent >= 2) continue;
    const elapsedHours = (nowMs - Date.parse(ar.requestedAt)) / (3600 * 1000);
    if (sent === 0 && elapsedHours >= 24) {
      out.push({ accessRequestId: ar.id, applicationId: ar.applicationId, nudgeNumber: 1 });
    } else if (sent === 1 && elapsedHours >= 72) {
      out.push({ accessRequestId: ar.id, applicationId: ar.applicationId, nudgeNumber: 2 });
    }
  }
  return out;
}

export function evaluateQuarterlyCovenantFiling(
  loan: {
    id: string;
    currency: string;
    covenantDscrMin: number;
    lenderOrgId: string;
    borrowerName: string;
  },
  filing: {
    quarterLabel: string;
    currency: string;
    cfads: number | null;
    scheduledDebtService: number | null;
  }
): {
  valid: boolean;
  errorCode?: 'CURRENCY_MISMATCH' | 'INVALID_CFADS';
  errorMessage?: string;
  dscr?: number;
  status?: 'compliant' | 'breach';
  generatedAlert?: PortfolioAlert;
} {
  const loanCur = (loan.currency || '').trim().toUpperCase();
  const filingCur = (filing.currency || '').trim().toUpperCase();
  if (!isValidCurrencyCode(filingCur) || filingCur !== loanCur) {
    return {
      valid: false,
      errorCode: 'CURRENCY_MISMATCH',
      errorMessage: `Quarterly covenant filing currency (${filingCur || 'missing'}) must match active loan currency (${loanCur}).`,
    };
  }

  const dscr = computeDscr(filing.cfads, filing.scheduledDebtService);
  if (dscr === null) {
    return {
      valid: false,
      errorCode: 'INVALID_CFADS',
      errorMessage: 'Valid CFADS and positive scheduled debt service are required for quarterly covenant compliance.',
    };
  }

  const isBreach = dscr < loan.covenantDscrMin;
  const generatedAlert: PortfolioAlert | undefined = isBreach
    ? {
        id: `pa-cov-${Date.now()}`,
        organizationId: loan.lenderOrgId,
        entityType: 'loan',
        entityId: loan.id,
        entityName: loan.borrowerName,
        indicatorType: 'dscr_breach',
        severity: 'high',
        currency: loanCur,
        metricValueLabel: `DSCR ${dscr.toFixed(2)}x (${filing.quarterLabel})`,
        thresholdLabel: `Min ${loan.covenantDscrMin.toFixed(2)}x`,
        triggerDataSummary: `Borrower quarterly covenant filing (${filing.quarterLabel}) reported CFADS DSCR below facility floor.`,
        status: 'open',
        createdAt: new Date().toISOString(),
      }
    : undefined;

  return {
    valid: true,
    dscr,
    status: isBreach ? 'breach' : 'compliant',
    generatedAlert,
  };
}

export function scanWorkspaceExpiries(
  items: {
    id: string;
    entityType: 'AccessGrant' | 'DocumentRecord' | 'GuaranteeCertificate';
    label: string;
    expiresAt?: string;
  }[],
  nowMs = Date.now()
): {
  id: string;
  entityType: string;
  label: string;
  daysRemaining: number;
  windowBucket: 'expired' | '7d' | '30d' | '60d';
  autoExtended: false;
}[] {
  const alerts: {
    id: string;
    entityType: string;
    label: string;
    daysRemaining: number;
    windowBucket: 'expired' | '7d' | '30d' | '60d';
    autoExtended: false;
  }[] = [];

  for (const item of items) {
    if (!item.expiresAt) continue;
    const expMs = Date.parse(item.expiresAt);
    if (Number.isNaN(expMs)) continue;
    const daysRemaining = Math.ceil((expMs - nowMs) / (86400 * 1000));
    if (daysRemaining > 60) continue;
    const windowBucket =
      daysRemaining < 0 ? 'expired' : daysRemaining <= 7 ? '7d' : daysRemaining <= 30 ? '30d' : '60d';
    alerts.push({
      id: item.id,
      entityType: item.entityType,
      label: item.label,
      daysRemaining,
      windowBucket,
      autoExtended: false,
    });
  }
  return alerts;
}

export function evaluateAiCalibrationSubmission(input: {
  exactMatchDecision: string;
  ocrShiftDecision: string;
  ocrShiftOverrideReason: string;
  hallucinatedRatioDecision: string;
}): { passed: boolean; feedback: string[] } {
  const feedback: string[] = [];
  if (input.exactMatchDecision !== 'validated') {
    feedback.push('Scenario 1 (verified page-cited match) must be marked validated.');
  }
  if (input.ocrShiftDecision !== 'edited' || !(input.ocrShiftOverrideReason || '').trim() || input.ocrShiftOverrideReason.trim().length < 10) {
    feedback.push('Scenario 2 (OCR separator shift) must be marked edited with an explicit audit-grade override reason (>= 10 chars).');
  }
  if (input.hallucinatedRatioDecision !== 'rejected') {
    feedback.push('Scenario 3 (uncited fabricated figure) must be marked rejected.');
  }
  return {
    passed: feedback.length === 0,
    feedback,
  };
}

export function getInlineMicroCoachingLesson(
  code: 'missing_cfads' | 'dscr_below_1' | 'unbalanced_bilan' | 'negative_equity',
  lang: 'en' | 'fr' = 'en'
): { title: string; body: string; formula: string } {
  const lessons = {
    missing_cfads: {
      en: {
        title: 'Why Credit Committees Require CFADS (Not Raw EBITDA)',
        body: 'EBITDA ignores corporate cash taxes, mandatory maintenance capex, and working-capital absorption. Under Basel III / EBA Loan Origination standards, debt service must be measured strictly against Cash Flow Available for Debt Service (CFADS).',
        formula: 'CFADS = EBITDA − Cash Taxes − Maintenance Capex ± Working Capital Cash Change',
      },
      fr: {
        title: 'Pourquoi les banques exigent le CFADS (flux de trésorerie disponible) et non l’EBITDA brut',
        body: 'L’EBITDA ne déduit ni l’impôt payé, ni les investissements de renouvellement, ni la variation du BFR. Selon les normes EBA / Bâle III, la couverture de la dette se mesure strictement sur le CFADS.',
        formula: 'CFADS = EBITDA − Impôts décaissés − Capex de maintien ± Variation de trésorerie du BFR',
      },
    },
    dscr_below_1: {
      en: {
        title: 'Strengthening a DSCR Below 1.00x',
        body: 'A DSCR below 1.00x indicates operating cash generation does not cover annual principal and interest. Consider extending loan tenor, increasing own equity contribution, or pairing with a public credit guarantee.',
        formula: 'DSCR = CFADS / Scheduled Annual Principal & Interest (Target >= 1.20x)',
      },
      fr: {
        title: 'Renforcer un DSCR inférieur à 1,00x',
        body: 'Un DSCR sous 1,00x signifie que la trésorerie disponible ne couvre pas l’annuité de dette. Envisagez un allongement de maturité, un apport en fonds propres ou l’adossement à une garantie publique.',
        formula: 'DSCR = CFADS / Service annuel de la dette capital + intérêts (Cible >= 1,20x)',
      },
    },
    unbalanced_bilan: {
      en: {
        title: 'Reconciling Total Assets = Total Equity & Liabilities',
        body: 'An unbalanced Balance Sheet usually stems from an omitted current-year Net Result, uncategorized shareholder current account, or missing accrued tax/social liabilities.',
        formula: 'Difference = Total Assets − (Total Equity + Non-Current Liabilities + Current Liabilities) = 0',
      },
      fr: {
        title: 'Équilibrer Total Actif = Total Capitaux Propres & Passif',
        body: 'Un écart de bilan provient généralement de l’oubli du résultat net de l’exercice, d’un compte courant d’associé ou de dettes fiscales et sociales.',
        formula: 'Écart = Total Actif − (Capitaux propres + Dettes long/moyen terme + Passif circulant) = 0',
      },
    },
    negative_equity: {
      en: {
        title: 'Addressing Zero or Negative Shareholder Equity',
        body: 'When accumulated losses exceed share capital, financial leverage ratios become non-meaningful. Lenders typically require subordinated shareholder loans or quasi-equity conversion before senior debt.',
        formula: 'Total Equity = Share Capital + Reserves + Retained Earnings + Net Result > 0',
      },
      fr: {
        title: 'Traiter des capitaux propres nuls ou négatifs',
        body: 'Lorsque les pertes reportées excèdent le capital social, le ratio d’endettement n’est plus interprétable. Les banques demandent généralement un apport en quasi-fonds propres ou prêt subordonné.',
        formula: 'Capitaux propres = Capital social + Réserves + Report à nouveau + Résultat net > 0',
      },
    },
  };
  return lessons[code][lang];
}

export function buildDeclineFallbackRecommendations(input: {
  financingType: string;
  currency: string;
  amount: number;
  countryCode: string;
  declineReasonCategory: 'collateral_shortfall' | 'tenor_mismatch' | 'working_capital_receivables' | 'concentration_cap';
  decliningBankPrivateName?: string;
  decliningBankPrivateNote?: string;
}): {
  reasonCategory: string;
  currency: string;
  amount: number;
  recommendedPaths: ('public_credit_guarantee' | 'equipment_leasing' | 'receivables_factoring' | 'co_lender_syndication')[];
  requiresExplicitBorrowerAccessGrant: true;
} {
  // Strictly discard decliningBankPrivateName and decliningBankPrivateNote (zero adverse-signaling leakage)
  const map: Record<
    typeof input.declineReasonCategory,
    ('public_credit_guarantee' | 'equipment_leasing' | 'receivables_factoring' | 'co_lender_syndication')[]
  > = {
    collateral_shortfall: ['public_credit_guarantee', 'equipment_leasing'],
    tenor_mismatch: ['equipment_leasing', 'public_credit_guarantee'],
    working_capital_receivables: ['receivables_factoring', 'public_credit_guarantee'],
    concentration_cap: ['co_lender_syndication', 'public_credit_guarantee'],
  };

  return {
    reasonCategory: input.declineReasonCategory,
    currency: input.currency,
    amount: input.amount,
    recommendedPaths: map[input.declineReasonCategory] ?? ['public_credit_guarantee'],
    requiresExplicitBorrowerAccessGrant: true,
  };
}

export function answerTier1ZeroPiiSupportQuery(question: string): {
  refusedConfidentialAccess: boolean;
  answer_en: string;
  answer_fr: string;
} {
  const q = (question || '').toLowerCase();
  if (
    /balance sheet|vault|uploaded|pdf|internal.*note|credit.*note|bank.*note|accessgrant|secret|password|revenue|ebitda.*my/i.test(
      q
    )
  ) {
    return {
      refusedConfidentialAccess: true,
      answer_en:
        'Tier-1 Assistant Privacy Boundary: Automated support has zero access to your Document Vault, financial statements, or private institutional notes. Open a Tier-2 Contextual Support Ticket if you choose to grant time-boxed diagnostic consent.',
      answer_fr:
        'Cloisonnement Tier-1 : l’assistant automatisé n’a aucun accès à votre coffre documentaire, vos états financiers ou les notes bancaires internes. Ouvrez un ticket contextuel Tier-2 si vous souhaitez accorder un accès diagnostic temporaire.',
    };
  }
  return {
    refusedConfidentialAccess: false,
    answer_en:
      'Use the Financial Diagnostic (Express 6-field or Statutory 47-field mode), Guarantee Exposure Calculator, or Settings > Security controls. All shares remain governed by your revocable AccessGrants.',
    answer_fr:
      'Utilisez le Diagnostic Financier (mode Express 6 chiffres ou Complet 47 lignes), le Calculateur de Garantie ou Paramètres > Sécurité. Tout partage reste contrôlé par vos AccessGrants révocables.',
  };
}

export function computeSupportTicketSla(
  severity: 'sev1' | 'sev2' | 'sev3',
  planTier: SubscriptionPlanTier = 'free_core',
  createdAtIso: string,
  nowIso = new Date().toISOString(),
  isAcknowledged = false
): {
  slaMinutes: number;
  slaAckDueAt: string;
  slaBreached: boolean;
} {
  const isInstitutional = planTier === 'institution_saas' || planTier === 'investor_diligence_pro';
  const slaMinutes =
    severity === 'sev1'
      ? 15
      : severity === 'sev2'
      ? isInstitutional
        ? 60
        : 120
      : isInstitutional
      ? 240
      : 1440;

  const createdMs = Date.parse(createdAtIso);
  const dueMs = createdMs + slaMinutes * 60 * 1000;
  const slaAckDueAt = new Date(dueMs).toISOString();
  const slaBreached = !isAcknowledged && Date.parse(nowIso) > dueMs;

  return {
    slaMinutes,
    slaAckDueAt,
    slaBreached,
  };
}
