import type {
  ClassificationThresholdRule,
  CompanySizeCategory,
  JurisdictionConfig,
} from '../types/domain.ts';

export const DEFAULT_CLASSIFICATION_RULE: ClassificationThresholdRule = {
  countryCode: 'DEFAULT',
  currency: 'EUR',
  microMaxEmployees: 9,
  microMaxTurnover: 2_000_000,
  microMaxBalanceSheet: 2_000_000,
  smallMaxEmployees: 49,
  smallMaxTurnover: 10_000_000,
  smallMaxBalanceSheet: 10_000_000,
  mediumMaxEmployees: 249,
  mediumMaxTurnover: 50_000_000,
  mediumMaxBalanceSheet: 43_000_000,
  note: 'Configurable reference thresholds aligned with EU SME recommendation guidelines (employees + turnover / balance-sheet total).',
};

export const COMPANY_SIZE_LABELS: Record<CompanySizeCategory, string> = {
  micro: 'Micro Enterprise',
  small: 'Small Enterprise',
  medium: 'Medium Enterprise',
  large: 'Large / Key Account',
};

export interface ClassificationEvaluationResult {
  size: CompanySizeCategory;
  label: string;
  ambiguousFlag: boolean;
  status: 'confirmed' | 'ambiguous_review_required';
  employeeBand: CompanySizeCategory;
  financialBand: CompanySizeCategory | null;
  explanation: string;
  ruleUsed: ClassificationThresholdRule;
}

function classifyEmployees(employees: number, rule: ClassificationThresholdRule): CompanySizeCategory {
  if (employees <= rule.microMaxEmployees) return 'micro';
  if (employees <= rule.smallMaxEmployees) return 'small';
  if (employees <= rule.mediumMaxEmployees) return 'medium';
  return 'large';
}

function classifySingleMetric(val: number, microMax: number, smallMax: number, mediumMax: number): CompanySizeCategory {
  if (val <= microMax) return 'micro';
  if (val <= smallMax) return 'small';
  if (val <= mediumMax) return 'medium';
  return 'large';
}

const SIZE_ORDER: Record<CompanySizeCategory, number> = {
  micro: 0,
  small: 1,
  medium: 2,
  large: 3,
};

const ORDER_TO_SIZE: CompanySizeCategory[] = ['micro', 'small', 'medium', 'large'];

export function classifyCompanySize(params: {
  employeeCount: number;
  annualTurnover?: number | null;
  balanceSheetTotal?: number | null;
  countryCode?: string;
  rules?: ClassificationThresholdRule[];
}): ClassificationEvaluationResult {
  const { employeeCount, annualTurnover, balanceSheetTotal, countryCode, rules } = params;
  const rule =
    rules?.find((r) => countryCode && r.countryCode === countryCode) ||
    rules?.find((r) => r.countryCode === 'DEFAULT') ||
    DEFAULT_CLASSIFICATION_RULE;

  const safeEmployees = Math.max(0, Number(employeeCount) || 0);
  const employeeBand = classifyEmployees(safeEmployees, rule);

  const turnoverBand =
    annualTurnover !== null && annualTurnover !== undefined && Number.isFinite(annualTurnover)
      ? classifySingleMetric(annualTurnover, rule.microMaxTurnover, rule.smallMaxTurnover, rule.mediumMaxTurnover)
      : null;

  const bsBand =
    balanceSheetTotal !== null && balanceSheetTotal !== undefined && Number.isFinite(balanceSheetTotal)
      ? classifySingleMetric(balanceSheetTotal, rule.microMaxBalanceSheet, rule.smallMaxBalanceSheet, rule.mediumMaxBalanceSheet)
      : null;

  // Under EU recommendation, financial ceiling can be met by either turnover OR balance sheet total (whichever is more favorable before exceeding),
  // while headcount must also stay within threshold. When headcount and financial bands diverge by >= 1 tier or turnover vs balance sheet disagree cleanly, flag ambiguity.
  let financialBand: CompanySizeCategory | null = null;
  if (turnoverBand && bsBand) {
    const minOrder = Math.min(SIZE_ORDER[turnoverBand], SIZE_ORDER[bsBand]);
    financialBand = ORDER_TO_SIZE[minOrder];
  } else {
    financialBand = turnoverBand || bsBand;
  }

  let resolvedSize: CompanySizeCategory = employeeBand;
  let ambiguousFlag = false;
  let explanation = '';

  if (!financialBand) {
    ambiguousFlag = true;
    explanation = `Headcount (${safeEmployees} employees) maps to ${COMPANY_SIZE_LABELS[employeeBand]}. Balance sheet total or annual turnover is missing, so classification is flagged for completeness review.`;
  } else if (employeeBand === financialBand) {
    resolvedSize = employeeBand;
    ambiguousFlag = false;
    explanation = `Determined from ${safeEmployees} employees, annual turnover (${annualTurnover?.toLocaleString() ?? 'N/A'}), and balance-sheet total (${balanceSheetTotal?.toLocaleString() ?? 'N/A'}) using configured ${rule.countryCode} thresholds.`;
  } else {
    // Disagreement between employee criterion and financial criterion -> flag for review
    const maxOrder = Math.max(SIZE_ORDER[employeeBand], SIZE_ORDER[financialBand]);
    resolvedSize = ORDER_TO_SIZE[maxOrder];
    ambiguousFlag = true;
    explanation = `Ambiguous criteria: employee headcount (${safeEmployees}) indicates ${COMPANY_SIZE_LABELS[employeeBand]}, while financial metrics indicate ${COMPANY_SIZE_LABELS[financialBand]}. Provisionally placed in ${COMPANY_SIZE_LABELS[resolvedSize]} and flagged for administrator review.`;
  }

  return {
    size: resolvedSize,
    label: COMPANY_SIZE_LABELS[resolvedSize],
    ambiguousFlag,
    status: ambiguousFlag ? 'ambiguous_review_required' : 'confirmed',
    employeeBand,
    financialBand,
    explanation,
    ruleUsed: rule,
  };
}

export interface DemoRegistryVerificationOutcome {
  outcome: 'verified' | 'mismatch' | 'pending_review' | 'unavailable';
  statusLabel: string;
  badgeTone: 'success' | 'warning' | 'danger' | 'neutral';
  userMessage: string;
  isDemoSimulated: true;
  checkedAt: string;
  countryName: string;
  // Architectural adapter metadata (kept internal / never exposed as live connection)
  adapterArchitectureTarget: string;
}

export function simulateCompanyRegistryCheck(params: {
  companyName: string;
  registrationIdentifier: string;
  jurisdictionCode: string;
  jurisdiction?: JurisdictionConfig;
  simulatedScenario?: 'verified' | 'mismatch' | 'pending_review' | 'unavailable';
}): DemoRegistryVerificationOutcome {
  const { companyName, registrationIdentifier, jurisdictionCode, jurisdiction, simulatedScenario } = params;
  const regUpper = registrationIdentifier.trim().toUpperCase();

  let outcome: DemoRegistryVerificationOutcome['outcome'] = simulatedScenario || 'verified';
  if (!simulatedScenario) {
    if (regUpper.includes('MISMATCH')) outcome = 'mismatch';
    else if (regUpper.includes('PENDING') || regUpper.includes('REVIEW')) outcome = 'pending_review';
    else if (regUpper.includes('DOWN') || regUpper.includes('ERR')) outcome = 'unavailable';
    else outcome = 'verified';
  }

  const adapterArchitectureTarget =
    jurisdictionCode === 'CH'
      ? 'Configured adapter blueprint: Zefix / UID commercial register (credentials not connected in MVP)'
      : jurisdictionCode === 'TN'
      ? 'Configured adapter blueprint: RNE National Business Register (credentials not connected in MVP)'
      : `Configured adapter blueprint: ${jurisdiction?.countryName || jurisdictionCode} national business registry`;

  const messages: Record<DemoRegistryVerificationOutcome['outcome'], { statusLabel: string; badgeTone: 'success' | 'warning' | 'danger' | 'neutral'; userMessage: string }> = {
    verified: {
      statusLabel: 'Verification successful (DEMO)',
      badgeTone: 'success',
      userMessage: `DEMO verification passed for "${companyName.trim()}" (${regUpper}). Official commercial register API is simulated in this MVP.`,
    },
    mismatch: {
      statusLabel: 'Information mismatch (DEMO)',
      badgeTone: 'danger',
      userMessage: `DEMO check flagged a discrepancy between legal name "${companyName.trim()}" and identifier ${regUpper}. Please verify registration details.`,
    },
    pending_review: {
      statusLabel: 'Pending manual review (DEMO)',
      badgeTone: 'warning',
      userMessage: `DEMO verification queued for manual compliance confirmation of representative authority.`,
    },
    unavailable: {
      statusLabel: 'Registry temporarily unavailable (DEMO)',
      badgeTone: 'neutral',
      userMessage: `Simulated registry timeout scenario. Onboarding may continue in provisional status pending check retry.`,
    },
  };

  return {
    outcome,
    ...messages[outcome],
    isDemoSimulated: true,
    checkedAt: new Date().toISOString(),
    countryName: jurisdiction?.countryName || jurisdictionCode,
    adapterArchitectureTarget,
  };
}
