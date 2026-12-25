import type { CorridorStatus } from '../data/countryConfig.ts';
import type {
  AccountType,
  FinancingType,
  JurisdictionLicenseRecord,
  Organization,
  SubscriptionPlanTier,
} from '../types/domain.ts';
import type { GuaranteeCalculatorOutput, GuaranteeProgramme } from '../types/guarantees.ts';
import { isValidCurrencyCode } from '../utils/currencies.ts';
import { isProgrammeStale, isProgrammeVerified } from './guaranteeEngine.ts';

export type EntitlementAction = 'submit_application' | 'invite_client' | 'gemini_extract';

export interface SubscriptionEntitlementContext {
  accountType: AccountType;
  planTier: SubscriptionPlanTier;
  activeClientCount: number;
  aiSpreadingCreditsRemaining: number;
  isDuplicateChecksum?: boolean;
}

export interface SubscriptionEntitlementResult {
  allowed: boolean;
  httpStatus: number;
  feeAmount: number;
  zeroBorrowerPaywall: boolean;
  creditsToDebit: number;
  deterministicFallbackAllowed: boolean;
  existingClientsAccessible: boolean;
  suggestedUpgradeTier?: SubscriptionPlanTier;
  estimatedComputeCostEur?: number;
  grossMarginPct?: number;
  reason?: string;
}

const PARTNER_SEAT_LIMITS: Record<string, { limit: number; nextTier?: SubscriptionPlanTier }> = {
  partner_starter_1_client: { limit: 1, nextTier: 'partner_practice_10' },
  partner_practice_10: { limit: 10, nextTier: 'partner_firm_50' },
  partner_firm_50: { limit: 50 },
};

export function evaluateSubscriptionEntitlement(
  ctx: SubscriptionEntitlementContext,
  action: EntitlementAction
): SubscriptionEntitlementResult {
  // REQ-P02-01: Zero borrower upfront paywalls to prevent adverse selection
  if (ctx.accountType === 'business' || action === 'submit_application') {
    return {
      allowed: true,
      httpStatus: 200,
      feeAmount: 0,
      zeroBorrowerPaywall: true,
      creditsToDebit: 0,
      deterministicFallbackAllowed: true,
      existingClientsAccessible: true,
    };
  }

  if (action === 'invite_client' && ctx.accountType === 'partner') {
    const tierRule = PARTNER_SEAT_LIMITS[ctx.planTier] ?? { limit: 10, nextTier: 'partner_firm_50' };
    if (ctx.activeClientCount >= tierRule.limit) {
      return {
        allowed: false,
        httpStatus: 402,
        feeAmount: 0,
        zeroBorrowerPaywall: true,
        creditsToDebit: 0,
        deterministicFallbackAllowed: true,
        existingClientsAccessible: true,
        suggestedUpgradeTier: tierRule.nextTier,
        reason: `Active client workspace limit (${tierRule.limit}) reached for plan ${ctx.planTier}. Existing client dossiers remain fully accessible.`,
      };
    }
    return {
      allowed: true,
      httpStatus: 200,
      feeAmount: 0,
      zeroBorrowerPaywall: true,
      creditsToDebit: 0,
      deterministicFallbackAllowed: true,
      existingClientsAccessible: true,
    };
  }

  if (action === 'gemini_extract') {
    if (ctx.isDuplicateChecksum) {
      return {
        allowed: true,
        httpStatus: 200,
        feeAmount: 0,
        zeroBorrowerPaywall: true,
        creditsToDebit: 0,
        deterministicFallbackAllowed: true,
        existingClientsAccessible: true,
        estimatedComputeCostEur: 0,
        grossMarginPct: 100,
      };
    }
    if (ctx.aiSpreadingCreditsRemaining <= 0) {
      return {
        allowed: false,
        httpStatus: 402,
        feeAmount: 0,
        zeroBorrowerPaywall: true,
        creditsToDebit: 0,
        deterministicFallbackAllowed: true,
        existingClientsAccessible: true,
        suggestedUpgradeTier: 'institution_saas',
        reason: 'Metered Gemini AI spreading quota exhausted. Deterministic XLSX/CSV fallback remains available.',
      };
    }
    const packUnitRevenueEur = 20;
    const estimatedComputeCostEur = 0.35;
    const grossMarginPct = Number((((packUnitRevenueEur - estimatedComputeCostEur) / packUnitRevenueEur) * 100).toFixed(2));
    return {
      allowed: true,
      httpStatus: 200,
      feeAmount: 0,
      zeroBorrowerPaywall: true,
      creditsToDebit: 1,
      deterministicFallbackAllowed: true,
      existingClientsAccessible: true,
      estimatedComputeCostEur,
      grossMarginPct,
    };
  }

  return {
    allowed: true,
    httpStatus: 200,
    feeAmount: 0,
    zeroBorrowerPaywall: true,
    creditsToDebit: 0,
    deterministicFallbackAllowed: true,
    existingClientsAccessible: true,
  };
}

export interface FeeGuardrailProposal {
  accountType: AccountType;
  instrumentType: string;
  jurisdictionCode: string;
  feeModel: 'flat_saas' | 'flat_vdr_saas' | 'percentage_success_fee';
  bps: number;
  currency: string;
}

export interface FeeGuardrailDecision {
  allowed: boolean;
  httpStatus: number;
  code?: 'REGULATORY_FEE_BLOCKED' | 'INVALID_CURRENCY';
  enforcedFeeModel: 'flat_vdr_saas' | 'flat_institution_saas' | 'licensed_origination_bps' | 'flat_saas';
  disclosureRequired: boolean;
  matchedLicenseId?: string;
  reason: string;
}

const SECURITIES_INSTRUMENTS = new Set(['equity', 'convertible', 'revenue_based', 'private_debt_note']);

export function evaluateRegulatoryFeeGuardrail(
  proposal: FeeGuardrailProposal,
  licenses: JurisdictionLicenseRecord[],
  nowIso = new Date().toISOString()
): FeeGuardrailDecision {
  if (!isValidCurrencyCode(proposal.currency)) {
    return {
      allowed: false,
      httpStatus: 400,
      code: 'INVALID_CURRENCY',
      enforcedFeeModel: 'flat_saas',
      disclosureRequired: false,
      reason: 'Explicit ISO 4217 currency code is required on all fee schedules.',
    };
  }

  if (proposal.feeModel !== 'percentage_success_fee' || proposal.bps <= 0) {
    return {
      allowed: true,
      httpStatus: 200,
      enforcedFeeModel: proposal.feeModel === 'flat_vdr_saas' ? 'flat_vdr_saas' : 'flat_saas',
      disclosureRequired: false,
      reason: 'Unregulated flat B2B SaaS / Virtual Data Room technology subscription.',
    };
  }

  const nowMs = Date.parse(nowIso);
  const jur = (proposal.jurisdictionCode || '').trim().toUpperCase();

  const activeLicense = licenses.find(
    (lic) =>
      lic.jurisdictionCode.toUpperCase() === jur &&
      Date.parse(lic.validUntil) > nowMs &&
      lic.permittedInstruments.includes(proposal.instrumentType)
  );

  if (proposal.accountType === 'investor' || SECURITIES_INSTRUMENTS.has(proposal.instrumentType)) {
    if (!activeLicense) {
      return {
        allowed: false,
        httpStatus: 422,
        code: 'REGULATORY_FEE_BLOCKED',
        enforcedFeeModel: 'flat_vdr_saas',
        disclosureRequired: false,
        reason: `Percentage placement fees on ${proposal.instrumentType} in ${jur} require MiFID II / ECSPR / FINMA / SEC securities placement licensing. Enforcing flat monthly VDR technology SaaS.`,
      };
    }
  }

  if (!activeLicense) {
    return {
      allowed: false,
      httpStatus: 422,
      code: 'REGULATORY_FEE_BLOCKED',
      enforcedFeeModel: 'flat_institution_saas',
      disclosureRequired: false,
      reason: `No active credit-intermediation registration (e.g. ORIAS IOBSP) on file for ${jur} covering ${proposal.instrumentType}. Failing closed to pure B2B SaaS billing.`,
    };
  }

  return {
    allowed: true,
    httpStatus: 200,
    enforcedFeeModel: 'licensed_origination_bps',
    disclosureRequired: true,
    matchedLicenseId: activeLicense.id,
    reason: `Permitted under active license ${activeLicense.licenseNumber} (${activeLicense.authority}). Mandatory statutory intermediation disclosure required.`,
  };
}

export function evaluateMarketplaceLiquidityDensity(
  query: {
    countryCode: string;
    currency: string;
    financingType: FinancingType;
    sector?: string;
    amount: number;
  },
  organizations: Organization[],
  corridorStatus: CorridorStatus
): {
  corridorStatus: CorridorStatus;
  matchedCount: number;
  densityStatus: 'high' | 'low' | 'export_credit_memo_recommended';
  openBroadcastRecommended: boolean;
} {
  if (corridorStatus === 'readiness_export_only') {
    return {
      corridorStatus,
      matchedCount: 0,
      densityStatus: 'export_credit_memo_recommended',
      openBroadcastRecommended: false,
    };
  }

  const cur = (query.currency || '').trim().toUpperCase();
  const matched = organizations.filter((org) => {
    if (org.accountType !== 'lender') return false;
    if (org.verificationStatus !== 'demo_verified') return false;
    const m = org.mandate;
    if (!m) return true;
    const currencyOk = !m.acceptedCurrencies?.length || m.acceptedCurrencies.includes(cur);
    const productOk = !m.financingProducts?.length || m.financingProducts.includes(query.financingType);
    const ticketOk =
      m.ticketCurrency !== cur || (query.amount >= (m.minTicket || 0) && query.amount <= (m.maxTicket || Number.MAX_SAFE_INTEGER));
    const sectorOk = !query.sector || !m.eligibleSectors?.length || m.eligibleSectors.includes(query.sector);
    return currencyOk && productOk && ticketOk && sectorOk;
  });

  const matchedCount = matched.length;
  const densityStatus =
    matchedCount >= 3 ? 'high' : matchedCount >= 1 ? 'low' : 'export_credit_memo_recommended';

  return {
    corridorStatus,
    matchedCount,
    densityStatus,
    openBroadcastRecommended: matchedCount >= 1,
  };
}

export function computeIndicativeBaselRwaRelief(
  exposure: GuaranteeCalculatorOutput,
  programme: GuaranteeProgramme | null,
  options: {
    corporateRiskWeightPct?: number;
    guarantorRiskWeightPct?: number;
    staleThresholdDays?: number;
    isVerifiedPublicGuarantorOverride?: boolean;
  } = {}
): {
  currency: string;
  guaranteedTranche: number | null;
  uncoveredCorporateTranche: number | null;
  indicativeRwaReductionPct: number | null;
  warning?: string;
  disclaimer: string;
} {
  const disclaimer =
    'Indicative Basel III / CRR III Standardized Approach regulatory capital illustration only — not binding regulatory capital advice and subject to institution internal model / supervisory validation.';

  if (!exposure.valid || exposure.currencyMismatchWarning) {
    return {
      currency: exposure.currency || '',
      guaranteedTranche: null,
      uncoveredCorporateTranche: null,
      indicativeRwaReductionPct: null,
      warning: exposure.currencyMismatchWarning || 'Invalid guarantee exposure calculation.',
      disclaimer,
    };
  }

  const verified =
    options.isVerifiedPublicGuarantorOverride === true ||
    (programme !== null &&
      isProgrammeVerified(programme) &&
      !isProgrammeStale(programme, options.staleThresholdDays ?? 180));

  if (!verified) {
    return {
      currency: exposure.currency,
      guaranteedTranche: exposure.effectiveCoveredAmount,
      uncoveredCorporateTranche: exposure.uncoveredExposure,
      indicativeRwaReductionPct: null,
      warning: 'Unverified or DEMO programme — excluded from indicative Basel III capital relief calculation.',
      disclaimer,
    };
  }

  const corpRw = options.corporateRiskWeightPct ?? 75;
  const guarRw = options.guarantorRiskWeightPct ?? 0;
  const baselineRwa = exposure.requestedLoanAmount * (corpRw / 100);
  const guaranteedRwa =
    exposure.effectiveCoveredAmount * (guarRw / 100) + exposure.uncoveredExposure * (corpRw / 100);
  const reductionPct =
    baselineRwa > 0 ? Number((((baselineRwa - guaranteedRwa) / baselineRwa) * 100).toFixed(2)) : 0;

  return {
    currency: exposure.currency,
    guaranteedTranche: exposure.effectiveCoveredAmount,
    uncoveredCorporateTranche: exposure.uncoveredExposure,
    indicativeRwaReductionPct: Math.max(0, reductionPct),
    disclaimer,
  };
}
