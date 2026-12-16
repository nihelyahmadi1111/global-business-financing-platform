export type GuaranteeCountryCode =
  | 'CH'
  | 'FR'
  | 'NL'
  | 'US'
  | 'BE'
  | 'LU'
  | 'MT'
  | 'CA'
  | 'PL'
  | 'CZ'
  | 'IE'
  | 'DK';

export type ProgrammeStatus =
  | 'active'
  | 'paused'
  | 'closed'
  | 'expired'
  | 'suspended'
  | 'requires_confirmation';

export type CoverageBasis = 'principal_based' | 'loss_percent' | 'requires_confirmation';

export type ProgrammeInstrumentType =
  | 'loan_guarantee'
  | 'counter_guarantee'
  | 'export_guarantee'
  | 'working_capital_guarantee'
  | 'equity_guarantee'
  | 'startup_guarantee'
  | 'trade_credit_insurance'
  | 'other';

export type InstitutionKind =
  | 'public_guarantee'
  | 'export_credit'
  | 'mutual_guarantee'
  | 'development_bank'
  | 'regional_fund'
  | 'demo_institution';

export interface GuaranteeCountry {
  code: GuaranteeCountryCode;
  name: string;
  regionCluster: 'DACH' | 'Western Europe' | 'Nordics' | 'Central Europe' | 'Southern Europe' | 'North America';
  defaultCurrency: string;
  isEuMember: boolean;
  hasRegionalRouting: boolean;
  regionalRoutingLabel?: string;
  notes: string;
}

export interface GuaranteeRegion {
  id: string;
  countryCode: GuaranteeCountryCode;
  code: string;
  name: string;
  regionType: 'canton' | 'region' | 'state_province';
  defaultRoutingInstitutionId?: string;
  routingNote?: string;
}

export interface GuaranteeInstitution {
  id: string;
  countryCode: GuaranteeCountryCode;
  name: string;
  shortName: string;
  officialDomain: string;
  officialUrl: string;
  institutionKind: InstitutionKind;
  verificationStatus: 'verified' | 'requires_confirmation' | 'stale';
  lastVerifiedAt: string | null;
  verifiedBy: string | null;
  notes: string;
  isDemo: boolean;
}

export interface GuaranteeProgramme {
  id: string;
  institutionId: string;
  countryCode: GuaranteeCountryCode;
  regionIds: string[]; // empty = nationwide or unconfirmed
  name: string;
  summary: string;
  instrumentType: ProgrammeInstrumentType;
  status: ProgrammeStatus;
  coveragePctMin: number | null;
  coveragePctMax: number | null;
  coverageBasis: CoverageBasis;
  capAmount: number | null;
  minLoanAmount: number | null;
  maxLoanAmount: number | null;
  currency: string | null;
  feeDescription: string | null;
  feeRatePct: number | null;
  maxTermMonths: number | null;
  deadlineDate: string | null;
  eligibleCompanySizes: ('micro' | 'small' | 'medium' | 'midcap' | 'large')[] | null;
  eligibleSectors: string[] | null;
  excludedSectors: string[];
  officialSourceUrl: string | null;
  lastVerifiedAt: string | null;
  verifiedBy: string | null;
  version: number;
  curatorNotes?: string;
  isDemo: boolean;
}

export interface ProgrammeVersion {
  id: string;
  programmeId: string;
  version: number;
  changedBy: string;
  changedAt: string;
  changeSummary: string;
  snapshot: Partial<GuaranteeProgramme>;
}

export type RuleFieldKey =
  | 'country'
  | 'region'
  | 'company_size'
  | 'company_age_years'
  | 'employees'
  | 'annual_turnover'
  | 'balance_sheet_total'
  | 'sector'
  | 'financing_purpose'
  | 'requested_amount'
  | 'term_months'
  | 'export_share_pct'
  | 'women_led'
  | 'profitable_or_viable'
  | 'startup_stage'
  | 'existing_guarantee';

export type RuleOperator = 'eq' | 'in' | 'not_in' | 'lte' | 'gte' | 'between' | 'bool_true';

export interface ProgrammeRule {
  id: string;
  programmeId: string;
  fieldKey: RuleFieldKey;
  operator: RuleOperator;
  value: string | number | boolean | string[] | [number, number];
  currency?: string; // for monetary thresholds
  label: string;
  isRequired: boolean;
}

export interface ProgrammeDocument {
  id: string;
  programmeId: string;
  documentName: string;
  category: string;
  isMandatory: boolean;
  notes?: string;
}

export interface ProgrammeBank {
  id: string;
  programmeId: string;
  lenderOrgId?: string;
  bankName: string;
  participationStatus: 'verified' | 'requires_confirmation' | 'demo';
  notes?: string;
  isDemo: boolean;
}

export interface ProgrammeStatusHistory {
  id: string;
  programmeId: string;
  previousStatus: ProgrammeStatus | null;
  newStatus: ProgrammeStatus;
  changedBy: string;
  changedAt: string;
  reason: string;
}

export type CountryAvailabilityStatus = 'verified' | 'requires_confirmation' | 'unavailable';

export interface InsuranceProvider {
  id: string;
  name: string;
  providerKind: 'trade_credit_insurer' | 'business_insurer' | 'demo_insurer';
  officialDomain: string;
  officialUrl: string;
  countryAvailability: Record<string, CountryAvailabilityStatus>;
  verificationStatus: 'verified' | 'requires_confirmation' | 'stale';
  lastVerifiedAt: string | null;
  notes: string;
  isDemo: boolean;
}

export interface InsuranceProduct {
  id: string;
  providerId: string;
  name: string;
  productType:
    | 'whole_turnover_tci'
    | 'single_buyer_tci'
    | 'export_credit_insurance'
    | 'political_risk_cover'
    | 'general_liability'
    | 'professional_indemnity'
    | 'cyber'
    | 'property_machinery'
    | 'directors_officers'
    | 'cargo_transit'
    | 'business_interruption';
  categoryGroup: 'trade_credit' | 'business_insurance';
  supportedCountries: GuaranteeCountryCode[];
  coversDomestic: boolean;
  coversExport: boolean;
  minTurnoverCurrency: string | null;
  minAnnualTurnover: number | null;
  summary: string;
  officialSourceUrl: string | null;
  lastVerifiedAt: string | null;
  status: 'active' | 'requires_confirmation' | 'closed';
  isDemo: boolean;
}

export interface BusinessInsuranceCategory {
  id: string;
  name: string;
  summary: string;
  typicalUseCase: string;
  distinctFromGuaranteesNote: string;
}

export interface GuaranteeConfig {
  staleThresholdDays: number;
  startupMaxAgeYears: number;
  euSmeRules: {
    microMaxEmployees: number;
    microMaxTurnoverEur: number;
    microMaxBalanceEur: number;
    smallMaxEmployees: number;
    smallMaxTurnoverEur: number;
    smallMaxBalanceEur: number;
    mediumMaxEmployees: number;
    mediumMaxTurnoverEur: number;
    mediumMaxBalanceEur: number;
  };
  swissCantonToInstitution: Record<string, string>;
}

export interface GuidedCheckAnswers {
  countryCode: string;
  regionCode: string;
  companyAgeYears: number | null;
  employees: number | null;
  annualTurnover: number | null;
  balanceSheetTotal: number | null;
  turnoverCurrency: string;
  sector: string;
  financingPurpose: string;
  requestedAmount: number | null;
  requestedCurrency: string;
  termMonths: number | null;
  exportSharePct: number | null;
  isWomanLed: boolean | null;
  isViableOrPositiveCashflow: boolean | null;
  hasCollateralAvailable: boolean | null;
  hasExistingPublicGuarantee: boolean | null;
  linkedFinancingApplicationId?: string;
}

export type RuleEvaluationStatus = 'PASS' | 'FAIL' | 'UNKNOWN';

export type EligibilityOutcome =
  | 'Potential Match'
  | 'Further Information Required'
  | 'Not Matching Current Criteria'
  | 'Not Currently Available';

export interface RuleCheckDetail {
  ruleId: string;
  label: string;
  status: RuleEvaluationStatus;
  detail: string;
}

export interface ProgrammeEligibilityResult {
  programmeId: string;
  programmeName: string;
  institutionId: string;
  institutionName: string;
  countryCode: GuaranteeCountryCode;
  status: ProgrammeStatus;
  isDemo: boolean;
  outcome: EligibilityOutcome;
  ruleBreakdown: RuleCheckDetail[];
  routingNote?: string;
  lastVerifiedAt: string | null;
  officialSourceUrl: string | null;
}

export interface EligibilityAssessment {
  id: string;
  companyId: string;
  organizationId: string;
  createdBy: string;
  createdAt: string;
  answers: GuidedCheckAnswers;
  derivedCompanySize?: 'micro' | 'small' | 'medium' | 'large' | 'unknown';
  results: ProgrammeEligibilityResult[];
}

export type GuaranteeApplicationManualStatus =
  | 'draft_checklist'
  | 'prepared'
  | 'submitted_to_bank_partner'
  | 'submitted_to_institution'
  | 'under_partner_review'
  | 'self_reported_approved'
  | 'self_reported_declined'
  | 'withdrawn';

export interface GuaranteeApplication {
  id: string;
  companyId: string;
  organizationId: string;
  programmeId: string;
  programmeName: string;
  institutionName: string;
  countryCode: GuaranteeCountryCode;
  linkedFinancingApplicationId?: string;
  linkedLenderOrgIds: string[];
  financingCurrency: string | null;
  requestedFinancingAmount: number | null;
  estimatedCoveredAmount: number | null;
  estimatedUncoveredAmount: number | null;
  manualStatus: GuaranteeApplicationManualStatus;
  statusReportingLabel: 'Self-Reported';
  consentSharedWithBanks: boolean;
  consentTimestamp?: string;
  notes?: string;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GuaranteeApplicationDocument {
  id: string;
  guaranteeApplicationId: string;
  programmeDocumentId?: string;
  documentName: string;
  category: string;
  isMandatory: boolean;
  status: 'missing' | 'linked_from_vault' | 'uploaded';
  vaultDocumentId?: string;
  vaultFilename?: string;
  updatedAt: string;
}

export interface GuaranteeApplicationEvent {
  id: string;
  guaranteeApplicationId: string;
  eventType: string;
  summary: string;
  actorName: string;
  actorRole: string;
  createdAt: string;
}

export type BankGuaranteeReviewStatus =
  | 'pending_review'
  | 'verified_by_bank'
  | 'conditional'
  | 'insufficient_coverage'
  | 'not_applicable';

export interface BankGuaranteeReview {
  id: string;
  financingApplicationId: string;
  guaranteeApplicationId?: string;
  lenderOrgId: string;
  lenderOrgName: string;
  reviewStatus: BankGuaranteeReviewStatus;
  confirmedCoveragePct: number | null;
  confirmedCapAmount: number | null;
  currency: string | null;
  internalNotes: string;
  reviewedBy: string;
  reviewedAt: string;
  isDemo: boolean;
}

export interface GuaranteeCalculatorInput {
  currency: string;
  mode: 'principal_based' | 'loss_based';
  requestedLoanAmount: number;
  guaranteePct: number;
  capAmount: number | null;
  capCurrency?: string | null;
  explicitFxRate?: number | null; // 1 capCurrency = explicitFxRate * currency
  recoveryAmount?: number; // Mode B only: collateral / asset recovery amount
}

export interface GuaranteeCalculatorOutput {
  valid: boolean;
  errors: string[];
  currencyMismatchWarning?: string;
  currency: string;
  mode: 'principal_based' | 'loss_based';
  requestedLoanAmount: number;
  effectiveCapInLoanCurrency: number | null;
  rawGuaranteeAmount: number;
  effectiveCoveredAmount: number;
  uncoveredExposure: number;
  effectiveCoveragePct: number;
  capApplied: boolean;
  // Mode B diagnostics
  recoveryAmount: number;
  netLossBeforeGuarantee: number;
  lenderResidualLoss: number;
}
