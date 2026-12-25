export type AccountType = 'business' | 'lender' | 'investor' | 'partner';

export type BusinessSubcategory = 'micro' | 'small' | 'medium' | 'large' | 'business_group';

export type InstitutionType =
  | 'commercial_bank'
  | 'development_bank'
  | 'investment_bank'
  | 'sicar_pe'
  | 'leasing'
  | 'factoring'
  | 'credit_insurance'
  | 'guarantee_fund'
  | 'credit_bureau'
  | 'other_fi';

export type PartnerSubcategory =
  | 'chartered_accountant'
  | 'financial_consultant'
  | 'business_consultant'
  | 'trainer_org';

export type CompanySizeCategory = 'micro' | 'small' | 'medium' | 'large';

export type UserRole =
  | 'business_owner'
  | 'company_admin'
  | 'ceo'
  | 'business_finance_manager'
  | 'accountant'
  | 'project_manager'
  | 'relationship_manager'
  | 'credit_analyst'
  | 'risk_officer'
  | 'credit_committee'
  | 'portfolio_manager'
  | 'institution_admin'
  | 'investor_analyst'
  | 'investor_admin'
  | 'consultant'
  | 'trainer'
  | 'operations_admin';

export type FinancingType =
  | 'debt_loan'
  | 'credit_line'
  | 'equipment_finance'
  | 'leasing'
  | 'factoring'
  | 'invoice_finance'
  | 'real_estate'
  | 'equity'
  | 'revenue_based'
  | 'guarantee_backed'
  | 'other';

export type ApplicationStatus =
  | 'draft'
  | 'new'
  | 'under_review'
  | 'financial_analysis'
  | 'documents_requested'
  | 'awaiting_decision'
  | 'offers_received'
  | 'approved'
  | 'declined'
  | 'withdrawn'
  | 'closed';

export type BankParticipationStatus =
  | 'new'
  | 'access_requested'
  | 'under_review'
  | 'documents_requested'
  | 'offer_submitted'
  | 'rejected'
  | 'withdrawn'
  | 'accepted';

export type DocumentStatus =
  | 'missing'
  | 'received'
  | 'uploaded'
  | 'processing'
  | 'under_review'
  | 'awaiting_review'
  | 'validated'
  | 'accepted'
  | 'rejected'
  | 'expired'
  | 'additional_info_required';

export type VisibilityScope =
  | 'one_bank'
  | 'selected_institutions'
  | 'selected_investors'
  | 'eligible_marketplace';

export type AccessStatus = 'pending' | 'approved' | 'rejected' | 'limited' | 'revoked';

export interface CurrencyMetadata {
  code: string;
  name: string;
  symbol: string;
  decimals: number;
  illustrativeUsdRate: number;
  rateSourceLabel: string;
  rateTimestamp: string;
}

export interface JurisdictionConfig {
  code: string;
  countryName: string;
  region: string;
  defaultCurrency: string;
  registrationIdLabel: string;
  registrationIdPatternHint: string;
  taxIdLabel: string;
  taxIdPatternHint: string;
  registrySystemHint?: string; // e.g., Zefix/UID (internal only) or RNE
  regulatoryContextSummary: string;
  consentNoticeTemplate: string;
  requiredBaselineDocuments: string[];
  dataResidencyNote: string;
}

export interface ClassificationThresholdRule {
  countryCode: string; // 'DEFAULT' or 'CH' | 'TN' etc.
  currency: string;
  microMaxEmployees: number;
  microMaxTurnover: number;
  microMaxBalanceSheet: number;
  smallMaxEmployees: number;
  smallMaxTurnover: number;
  smallMaxBalanceSheet: number;
  mediumMaxEmployees: number;
  mediumMaxTurnover: number;
  mediumMaxBalanceSheet: number;
  note: string;
}

export interface ClassificationHistoryEntry {
  id: string;
  companyId: string;
  previousSize: CompanySizeCategory | null;
  newSize: CompanySizeCategory;
  ambiguousFlag: boolean;
  explanation: string;
  overrideReason?: string;
  changedBy: string;
  changedAt: string;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  accountType: AccountType;
  preferredLocale: string;
  preferredTimeZone: string;
  preferredDateFormat: 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'MM/DD/YYYY';
  preferredCurrencyDisplay: string;
  emailVerified?: boolean;
  legalAuthorityDeclared?: boolean;
  status?: 'active' | 'suspended';
  canCurateGuarantees?: boolean;
  aiCalibrationCompletedAt?: string | null;
  demoPassword?: string;
  passwordHash?: string;
  createdAt: string;
}

export type SubscriptionPlanTier =
  | 'free_core'
  | 'sme_treasury_pro'
  | 'partner_starter_1_client'
  | 'partner_practice_10'
  | 'partner_firm_50'
  | 'institution_saas'
  | 'investor_discovery'
  | 'investor_diligence_pro'
  | 'flat_vdr_saas';

export interface Organization {
  id: string;
  name: string;
  accountType: AccountType;
  institutionType?: InstitutionType;
  businessSubcategory?: BusinessSubcategory;
  partnerSubcategory?: PartnerSubcategory;
  country: string;
  jurisdictionCode: string;
  primaryCurrency: string;
  preferredLanguage: string;
  verificationStatus: 'unverified' | 'demo_pending' | 'demo_verified' | 'rejected' | 'suspended';
  verificationNote?: string;
  savedOpportunityIds?: string[];
  acquisitionSource?: string;
  activatedAt?: string;
  activationMilestone?: 'sme_activated' | 'partner_activated' | 'lender_activated' | 'investor_activated';
  planTier?: SubscriptionPlanTier;
  aiSpreadingCreditsRemaining?: number;
  certifiedReadinessPartner?: boolean;
  directoryOptIn?: boolean;
  isDemo?: boolean;
  mandate?: {
    operatingMarkets: string[];
    financingProducts: FinancingType[];
    minTicket: number;
    maxTicket: number;
    ticketCurrency: string;
    eligibleSectors: string[];
    acceptedCurrencies: string[];
    riskAppetite: 'conservative' | 'moderate' | 'growth';
    investorType?: string;
    returnPreference?: string;
    horizonYears?: string;
  };
  createdAt: string;
}

export interface OrganizationMembership {
  id: string;
  userId: string;
  organizationId: string;
  role: UserRole;
  isPrimary: boolean;
}

export interface CollaboratorAuthorization {
  id: string;
  companyId: string;
  partnerOrgId: string;
  partnerOrgName: string;
  partnerType: PartnerSubcategory;
  canEditFinancials: boolean;
  canEditBusinessPlan: boolean;
  canAccessFinancingDecisions: boolean;
  canAccessConfidentialDocs: boolean;
  status: 'active' | 'revoked';
  grantedAt: string;
}

export interface Company {
  id: string;
  organizationId: string;
  legalName: string;
  legalForm?: string;
  registrationIdentifier: string;
  taxIdentifier: string;
  country: string;
  jurisdictionCode: string;
  address?: string;
  sector: string;
  incorporationYear: number;
  establishmentDate?: string;
  employeeCount: number;
  employeeRange: string;
  annualTurnover?: number | null;
  balanceSheetTotal?: number | null;
  revenueRange: string;
  companySize: CompanySizeCategory;
  sizeClassificationStatus: 'confirmed' | 'ambiguous_review_required' | 'overridden';
  sizeClassificationExplanation: string;
  beneficialOwnersCount: number;
  contactName: string;
  representativePosition?: string;
  contactEmail: string;
  contactPhone: string;
  businessSummary: string;
  preferredCurrency: string;
  preferredLanguage: string;
  verificationStatus: 'unverified' | 'demo_pending' | 'demo_verified';
  registryOutcome?: 'verified' | 'mismatch' | 'pending_review' | 'unavailable';
  verificationChecklist: {
    id: string;
    label: string;
    completed: boolean;
    demoNote: string;
  }[];
  registryVerified?: boolean;
  emailVerified?: boolean;
  isDemoFictional: boolean;
}

// Multi-year rich Financial Diagnostic inputs (supports Bilan + Compte de Résultat + Tableau des Flux de Trésorerie)
export interface FinancialYearRecord {
  id: string;
  companyId: string;
  fiscalYear: number;
  label: string; // e.g., 'FY 2025'
  currency: string;
  accountingStandard: string;
  validationStatus: 'unverified' | 'borrower_attested' | 'validated' | 'analyst_edited';
  diagnosticDepth?: 'express_preliminary' | 'statutory_full';
  source: string;
  // A. ACTIF — Balance Sheet Assets (null = missing, 0 = explicitly zero)
  intangibleAssets?: number | null;
  tangibleFixedAssets?: number | null;
  financialFixedAssets?: number | null;
  netFixedAssets: number | null;
  inventory: number | null;
  tradeReceivables: number | null;
  otherCurrentReceivables?: number | null;
  otherCurrentAssets: number | null;
  cashAndEquivalents: number | null;
  reportedTotalAssets?: number | null;
  // B. PASSIF — Balance Sheet Equity & Liabilities
  shareCapital: number | null;
  reserves?: number | null;
  retainedEarnings?: number | null;
  reservesAndOtherEquity: number | null;
  otherEquityItems?: number | null;
  netResult: number | null;
  longTermFinancialDebt?: number | null;
  mediumTermFinancialDebt?: number | null;
  longMediumTermDebt: number | null;
  otherLongTermLiabilities?: number | null;
  shortTermBankDebt: number | null;
  tradePayables?: number | null;
  operatingLiabilities: number | null; // payables & operating current liabilities
  otherCurrentLiabilities?: number | null;
  otherLiabilities: number | null;
  reportedTotalEquityAndLiabilities?: number | null;
  // Compte de Résultat — Income Statement
  revenue: number | null;
  productionOrOperatingRevenue: number | null;
  otherOperatingIncome?: number | null;
  purchases: number | null;
  externalExpenses: number | null;
  personnelCosts: number | null;
  taxesAndDuties?: number | null;
  otherOperatingExpenses?: number | null;
  ebitdaOverride?: number | null;
  depreciationAndProvisions: number | null;
  financialIncome?: number | null;
  financialExpenses: number | null;
  incomeTax?: number | null;
  // Tableau des Flux de Trésorerie — Cash Flow Statement
  cashGeneratedFromOperations?: number | null;
  workingCapitalChanges?: number | null;
  operatingCashFlow: number | null;
  equipmentAcquisitions?: number | null;
  otherInvestments?: number | null;
  investingCashFlow: number | null;
  newLoans?: number | null;
  loanRepayments?: number | null;
  capitalContributions?: number | null;
  dividendsPaid?: number | null;
  financingCashFlow: number | null;
  openingCashBalance?: number | null;
  cfads: number | null;
  annualDebtService: number | null;
  // Operational metadata
  employeeHeadcount?: number | null;
  vatRateAssumedPct?: number;
}

export interface StrategicDiagnosticRecord {
  companyId: string;
  updatedAt: string;
  strategicPositioning: {
    marketPosition: string;
    mainCompetitors: string;
    customerSegments: string;
    competitiveAdvantages: string;
    marketChallenges: string;
    growthOpportunities: string;
  };
  hrDiagnostic: {
    managementCount: number;
    technicalStaffCount: number;
    adminStaffCount: number;
    annualPersonnelCost: number;
    trainingNeeds: string;
    recruitmentPlans: string;
  };
  technicalDiagnostic: {
    installedCapacityLabel: string;
    actualProductionLabel: string;
    equipmentUtilizationPct: number;
    productionGaps: string;
    plannedEquipmentInvestments: string;
  };
  swot: {
    id: string;
    quadrant: 'strength' | 'weakness' | 'opportunity' | 'threat';
    text: string;
  }[];
  actionPlan: {
    id: string;
    objective: string;
    action: string;
    owner: string;
    deadline: string;
    expectedResult: string;
    status: 'planned' | 'in_progress' | 'completed';
  }[];
  profitabilityStudy: {
    projectName: string;
    investmentAmount: number;
    currency: string;
    expectedAnnualCashFlows: number[];
    discountRatePct: number;
    fixedCostsAnnual: number;
    variableCostRatioPct: number;
  };
  valuationIndicative: {
    methodology: string;
    ebitdaMultiple: number;
    goodwillEstimate: number;
    netDebtAdjustment: number;
    notes: string;
  };
  scenarios: {
    name: 'Optimistic' | 'Central' | 'Pessimistic';
    revenueVariationPct: number;
    expenseVariationPct: number;
    capexAdjustment: number;
    interestRatePct: number;
  }[];
}

export interface BusinessPlanRecord {
  id: string;
  companyId: string;
  organizationId: string;
  title: string;
  version: number;
  currency: string;
  completionPct: number;
  lastUpdated: string;
  venturePlanSourceUrl?: string;
  sections: {
    executiveSummary: string;
    companyOverview: string;
    productsAndServices: string;
    marketAnalysis: string;
    customerSegments: string;
    competitorAnalysis: string;
    commercialStrategy: string;
    operationalPlan: string;
    managementTeam: string;
    investmentRequirements: string;
    sourcesAndUsesNarrative: string;
    financialForecastsNarrative: string;
    cashFlowNarrative: string;
    profitabilityNarrative: string;
    financingRequirementsNarrative: string;
    riskAnalysis: string;
    implementationRoadmap: string;
  };
  projectionInputs: {
    baseRevenue: number;
    annualRevenueGrowthPct: number;
    operatingExpenseRatioPct: number;
    personnelCostRatioPct: number;
    plannedCapexTotal: number;
    requestedFinancingAmount: number;
    ownContributionAmount: number;
    financingDurationYears: number;
    assumedInterestRatePct: number;
    taxRatePct: number;
  };
  sharedWith: {
    orgId: string;
    orgName: string;
    audienceType: 'lender' | 'investor';
    sharedAt: string;
    expiresAt: string;
    status: 'active' | 'revoked';
  }[];
}

export interface StatusHistoryEntry {
  status: ApplicationStatus;
  changedBy: string;
  changedAt: string;
  note?: string;
}

export interface ApplicationBankParticipation {
  id: string;
  applicationId: string;
  bankOrgId: string;
  bankOrgName: string;
  institutionType: InstitutionType;
  sharedAt: string;
  accessStatus: AccessStatus;
  reviewStatus: BankParticipationStatus;
  underwritingStatus?: ApplicationStatus;
  assignedOfficerId?: string;
  assignedOfficerName?: string;
  decisionStatus?: 'pending' | 'recommend_approve' | 'recommend_conditional' | 'recommend_decline' | 'approved' | 'declined';
  requestedDocumentIds: string[];
  updatedAt: string;
}

export interface FinancingApplication {
  id: string;
  companyId: string;
  organizationId: string;
  financingType: FinancingType;
  amount: number;
  currency: string;
  purpose: string;
  desiredTermMonths: number;
  repaymentStructure: string;
  targetDate: string;
  operatingCountry: string;
  jurisdictionCode: string;
  projectTotalCost: number;
  ownFunds: number;
  expectedProjectRevenue?: number;
  repaymentOrEquityPlan: string;
  collateralInfo?: string;
  assetLeaseDetails?: {
    assetCategory: string;
    assetPrice: number;
    estimatedResidualValue: number;
    secondHandLiquidity: 'high' | 'medium' | 'low';
  };
  factoringDetails?: {
    totalReceivablesSubmitted: number;
    numberOfDebtors: number;
    topDebtorConcentrationPct: number;
    disputedInvoicesAmount: number;
    duplicateInvoiceAlert: boolean;
  };
  flaggedReason?: string;
  status: ApplicationStatus;
  priority: 'standard' | 'priority';
  assignedOfficerId?: string;
  assignedOfficerName?: string;
  visibilityScope: VisibilityScope;
  selectedTargetOrgIds: string[];
  disclosureConfirmedAt?: string;
  publicTeaser: {
    anonymizedLabel: string;
    sector: string;
    companySize: CompanySizeCategory;
    country: string;
    region: string;
    financingType: FinancingType;
    amountRangeLabel: string;
    currency: string;
    highLevelPurpose: string;
    termLabel: string;
  };
  createdAt: string;
  updatedAt: string;
  statusHistory: StatusHistoryEntry[];
}

export interface LenderInternalNote {
  id: string;
  applicationId: string;
  lenderOrgId: string;
  authorUserId: string;
  authorName: string;
  authorRole: UserRole;
  note: string;
  strengths?: string;
  weaknesses?: string;
  recommendationSummary?: string;
  createdAt: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  organization?: string;
  subject?: string;
  message: string;
  status: 'open' | 'reviewed' | 'resolved';
  createdAt: string;
}

export interface FinancingProduct {
  id: string;
  lenderOrgId: string;
  lenderName: string;
  institutionType?: InstitutionType;
  name: string;
  financingType: FinancingType;
  eligibleTaxonomyIds?: string[];
  eligibleCountries: string[];
  currencies: string[];
  minAmount: number;
  maxAmount: number;
  indicativeTermRange: string;
  summary: string;
  isDemoProduct: boolean;
  active?: boolean;
  updatedAt?: string;
}

export interface AccessRequest {
  id: string;
  applicationId: string;
  requesterOrgId: string;
  requesterOrgName: string;
  requesterAccountType: AccountType;
  requestedCategories: string[];
  purpose: string;
  message: string;
  status: AccessStatus;
  requestedAt: string;
  reviewedAt?: string;
}

export interface AccessGrant {
  id: string;
  applicationId: string;
  granteeOrgId: string;
  granteeOrgName: string;
  grantedByOrgId: string;
  grantedCategories: string[];
  purpose: string;
  consentTimestamp: string;
  expiresAt: string;
  status: 'active' | 'limited' | 'revoked' | 'expired';
}

export interface CreditDecision {
  id: string;
  applicationId: string;
  lenderOrgId: string;
  recommendation: 'recommend_approve' | 'recommend_conditional' | 'recommend_decline' | 'pending';
  decisionStatus: 'draft' | 'submitted_recommendation' | 'approved' | 'declined';
  delegationLevel?: 'local_branch' | 'regional_committee' | 'central_committee' | 'board_committee';
  conditions: string[];
  rationale: string;
  overrideJustification?: string;
  approverName: string;
  approverRole: UserRole;
  featureSnapshotId?: string;
  decidedAt: string;
}

export interface FinancingOffer {
  id: string;
  applicationId: string;
  lenderOrgId: string;
  lenderName: string;
  interestRatePct: number;
  durationMonths: number;
  totalCost: number;
  currency: string;
  conditions?: string;
  status: 'offered' | 'selected' | 'declined';
  isDemoOffer: true;
  createdAt: string;
}

export interface Loan {
  id: string;
  applicationId: string;
  decisionId: string;
  lenderOrgId: string;
  borrowerCompanyId: string;
  borrowerName: string;
  country: string;
  principalAmount: number;
  outstandingPrincipal: number;
  currency: string;
  interestRatePct: number;
  termMonths: number;
  maturityDate: string;
  status: 'performing' | 'watchlist' | 'overdue' | 'repaid';
  covenantDscrMin: number;
  latestDscr: number;
  isDemoRecord: boolean;
}

export interface InvestmentOpportunity {
  id: string;
  applicationId?: string;
  companyId: string;
  organizationId: string;
  instrumentType: 'equity' | 'debt' | 'revenue_based' | 'convertible';
  title: string;
  targetAmount: number;
  minTicket: number;
  currency: string;
  sector: string;
  country: string;
  jurisdictionCode: string;
  horizonYears: number;
  targetReturnRange: string;
  stage: string;
  visibilityScope: VisibilityScope;
  publicTeaser: {
    anonymizedLabel: string;
    sector: string;
    country: string;
    region: string;
    instrumentType: 'equity' | 'debt' | 'revenue_based' | 'convertible';
    ticketRangeLabel: string;
    currency: string;
    summary: string;
  };
  diligenceChecklist: {
    id: string;
    label: string;
    completed: boolean;
    notes: string;
  }[];
  riskDisclosures: string;
  isDemoRecord: boolean;
}

export interface InvestmentInterest {
  id: string;
  opportunityId: string;
  investorOrgId: string;
  investorOrgName: string;
  indicativeTicket: number;
  currency: string;
  pipelineStage: 'screening' | 'access_requested' | 'due_diligence' | 'ic_review' | 'non_binding_interest' | 'passed';
  notes: string;
  isNonBinding: true;
  updatedAt: string;
}

export interface InvestmentCommitment {
  id: string;
  opportunityId: string;
  interestId?: string;
  investorOrgId: string;
  companyName: string;
  instrumentType: 'equity' | 'debt' | 'revenue_based' | 'convertible';
  committedAmount: number;
  fundedAmount: number;
  currency: string;
  commitmentDate: string;
  illustrativeValuationOrYield: string;
  status: 'committed_demo' | 'active_demo' | 'exited_demo';
  isDemoRecord: true;
}

export interface StatementItem {
  id: string;
  key: string;
  label: string;
  category: 'income_statement' | 'balance_sheet' | 'cash_flow' | 'obligations';
  value: number;
  currency: string;
  reportingPeriod: string;
  source: string;
  validationStatus: 'unverified' | 'validated' | 'analyst_edited';
  jurisdictionContext: string;
  version: number;
  sourceLineage?: string;
}

export interface FinancialStatement {
  id: string;
  companyId: string;
  applicationId: string;
  reportingPeriod: string;
  currency: string;
  accountingStandard: string;
  version: number;
  items: StatementItem[];
}

export interface CashFlowRecord {
  id: string;
  companyId: string;
  reportingPeriod: string;
  currency: string;
  operatingCashFlow: number;
  investingCashFlow: number;
  financingCashFlow: number;
  cashFlowAvailableForDebtService: number;
  scheduledDebtService: number;
}

export interface ExistingLoan {
  id: string;
  companyId: string;
  lenderLabel: string;
  facilityType: string;
  outstandingAmount: number;
  currency: string;
  annualDebtService: number;
  interestRatePct: number;
  maturityYear: number;
}

export interface FinancialMetric {
  id: string;
  companyId: string;
  reportingPeriod: string;
  currency: string;
  revenue: number;
  ebitda: number;
  ebitdaMarginPct: number;
  currentRatio: number | null;
  debtToEquity: number | null;
  dscr: number | null;
  operatingCashFlow: number;
  revenueGrowthPct: number;
}

export interface Projection {
  id: string;
  applicationId: string;
  scenarioName: 'Base' | 'Downside' | 'Rate shock' | 'Custom';
  currency: string;
  revenueGrowthPct: number;
  interestRatePct: number;
  operatingMarginPct: number;
  minDscr: number | null;
  totalInterest: number;
}

export interface SourcesUses {
  id: string;
  applicationId: string;
  currency: string;
  uses: { id: string; label: string; amount: number; evidenceAttached: boolean }[];
  sources: { id: string; label: string; amount: number; evidenceAttached: boolean }[];
}

export type CollateralAssetCategory =
  | 'buildings'
  | 'land'
  | 'machinery'
  | 'vehicles'
  | 'equipment'
  | 'other';

export interface CollateralBankAssessment {
  id: string;
  collateralId: string;
  bankOrgId: string;
  bankOrgName: string;
  assessedValue: number | null;
  haircutPct: number | null;
  currency: string;
  status: 'pending_review' | 'accepted_for_lending' | 'additional_evidence_required' | 'declined';
  missingEvidenceRequest?: string;
  notes: string;
  updatedAt: string;
}

export interface Collateral {
  id: string;
  applicationId: string;
  companyId?: string;
  organizationId?: string;
  assetCategory?: CollateralAssetCategory;
  title?: string;
  assetType: string;
  description: string;
  estimatedValue: number;
  currency: string;
  valuationBasis: string;
  valuationDate?: string;
  lienPriority: string;
  documentIds?: string[];
  valuationDocumentIds?: string[];
  sharedWithOrgIds?: string[];
  bankAssessments?: CollateralBankAssessment[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ExtractedCandidate {
  id: string;
  fieldKey: string;
  label: string;
  value: number | string | null;
  currency: string | null;
  reportingPeriod: string | null;
  sourceFilename: string;
  sourceLocation: string;
  confidence: number;
  reviewStatus: 'pending_review' | 'validated' | 'edited' | 'rejected' | 'needs_review';
  analystOverrideReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface DocumentRecord {
  id: string;
  applicationId: string;
  companyId: string;
  organizationId: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  category: string;
  reportingPeriod: string;
  currency: string;
  status: DocumentStatus;
  version?: number;
  checksum: string;
  isDuplicate: boolean;
  uploadedAt: string;
  uploadedBy: string;
  expiresAt?: string;
  sharedWithOrgIds?: string[];
  linkedRequestIds?: string[];
  linkedCollateralIds?: string[];
  linkedGuaranteeAppIds?: string[];
  extractedCandidates: ExtractedCandidate[];
  balanceSheetCheckNote?: string;
  reviewNotes?: string;
  storagePath?: string;
}

export interface ValidationEvent {
  id: string;
  documentId: string;
  candidateId?: string;
  action: 'validated' | 'edited' | 'rejected' | 'requested_info';
  actorName: string;
  actorRole: UserRole;
  reason?: string;
  timestamp: string;
}

export interface AuditLog {
  id: string;
  organizationId: string;
  actorUserId: string;
  actorName: string;
  actorRole: UserRole;
  actionType: string;
  entityType: string;
  entityId: string;
  summary: string;
  metadata?: Record<string, string | number | boolean>;
  timestamp: string;
}

export interface FeatureSnapshot {
  id: string;
  applicationId: string;
  companyId: string;
  capturedAt: string;
  currency: string;
  jurisdictionCode: string;
  features: {
    dscr: number | null;
    debtToEquity: number | null;
    currentRatio: number | null;
    revenueGrowthPct: number | null;
    ebitdaMarginPct: number | null;
    operatingCashFlow: number | null;
    existingDebt: number | null;
    paymentHistoryStatus: string;
    companyAgeYears: number;
    sector: string;
    country: string;
    amountToRevenueRatio: number | null;
    forecastMinDscr: number | null;
    collateralCoveragePct: number | null;
  };
  missingFeatures: string[];
  dataQualityStatus: 'complete' | 'partial_warnings' | 'insufficient';
}

export interface ModelVersion {
  id: string;
  name: string;
  type: 'demo_rule_heuristic';
  version: string;
  status: 'not_trained_ml_placeholder';
  governanceNote: string;
}

export interface Prediction {
  id: string;
  applicationId: string;
  featureSnapshotId: string;
  modelVersionId: string;
  heuristicScore: number;
  illustrativePdPct: number;
  riskBand: 'Low risk' | 'Medium risk' | 'Elevated risk';
  contributors: { factor: string; impactPoints: number; direction: 'positive' | 'negative' | 'neutral'; explanation: string }[];
  createdAt: string;
  isIllustrativeOnly: true;
}

// Configurable Multi-Institution Risk Methodology Profile (Method v2)
export interface RiskMethodologyProfile {
  id: string;
  institutionOrgId?: string; // null = global default template for institutionType
  institutionType: InstitutionType;
  name: string;
  version: string;
  effectiveDate: string;
  approvalStatus: 'demo_template' | 'institution_approved' | 'draft';
  description: string;
  // Commercial / Dev bank weights by company size (Quantitative vs Qualitative)
  quantQualWeightsBySize: Record<CompanySizeCategory, { quantitativePct: number; qualitativePct: number }>;
  // Dimension weights by company size (5C or institution-specific criteria)
  criteriaWeightsBySize: Record<CompanySizeCategory, { key: string; label: string; weightPct: number }[]>;
  // Development bank socio-economic overlay (10-15%)
  socioEconomicOverlayPct?: number;
  // Thresholds by company size
  thresholdsBySize: Record<
    CompanySizeCategory,
    {
      minEquityToAssetsPct: number;
      minDscr: number;
      maxDebtToEbitda: number;
      maxMajorIncidents12m: number;
    }
  >;
  // Guarantee fund caps
  guaranteeCoverageMaxBySize?: Record<CompanySizeCategory, number>;
  // Decision bands (80-100 Low, 65-79 Moderate, 50-64 Watchlist, <50 High)
  ratingBands: {
    minScore: number;
    maxScore: number;
    riskClass: 'Low' | 'Moderate' | 'Watchlist' | 'High';
    recommendation: string;
    defaultDelegation: 'local_branch' | 'regional_committee' | 'central_committee' | 'board_committee';
  }[];
  dataRetentionDays?: number;
}

export interface RiskEvaluationBreakdownItem {
  criterionKey: string;
  label: string;
  category: 'quantitative' | 'qualitative' | 'institution_specific' | 'socio_economic';
  rawInputSummary: string;
  criterionScore0to100: number | null;
  weightPct: number;
  weightedContribution: number;
  impactDirection: 'positive' | 'negative' | 'neutral' | 'missing';
  explanation: string;
}

export interface RiskEvaluationRecord {
  id: string;
  applicationId: string;
  companyId: string;
  institutionOrgId: string;
  institutionOrgName: string;
  institutionType: InstitutionType;
  companySize: CompanySizeCategory;
  methodologyProfileId: string;
  methodologyVersion: string;
  evaluatedBy: string;
  evaluatedByRole: UserRole;
  evaluatedAt: string;
  overallScore: number | null; // null for Credit Bureau or non-scoring data providers
  riskClass: 'Low' | 'Moderate' | 'Watchlist' | 'High' | 'Informational Only';
  recommendation: string;
  delegationLevel: 'local_branch' | 'regional_committee' | 'central_committee' | 'board_committee';
  manualReviewRequired: boolean;
  overrideApplied?: {
    previousClass: string;
    newClass: string;
    justification: string;
    overriddenBy: string;
  };
  thresholdWarnings: string[];
  missingValues: string[];
  strengths: string[];
  weaknesses: string[];
  breakdown: RiskEvaluationBreakdownItem[];
  expectedLoss?: {
    pdPct: number;
    lgdPct: number;
    eadAmount: number;
    currency: string;
    expectedLossAmount: number;
    isIllustrative: true;
  };
  guaranteeSummary?: {
    requestedAmount: number;
    eligibleAmount: number;
    coveragePct: number;
    coveredAmount: number;
    residualUncoveredAmount: number;
    currency: string;
    eligibilityNote: string;
  };
  analystComments: string;
  isIllustrativeDemo: true;
}

export interface CreditBureauReportRecord {
  id: string;
  companyId: string;
  providerName: string;
  reportingDate: string;
  currency: string;
  paymentIncidents12m: number;
  historicalDefaultsCount: number;
  outstandingReportedExposures: number;
  activeCreditCommitmentsCount: number;
  paymentHistorySummary: string;
  isDemoData: true;
}

export interface PortfolioAlert {
  id: string;
  organizationId: string;
  entityType: 'loan' | 'investment';
  entityId: string;
  entityName: string;
  indicatorType:
    | 'revenue_decline'
    | 'cash_deterioration'
    | 'dscr_breach'
    | 'debt_increase'
    | 'overdue_installment'
    | 'customer_loss'
    | 'collateral_deterioration'
    | 'expiring_guarantee'
    | 'sector_deterioration'
    | 'jurisdiction_event';
  severity: 'normal' | 'attention_required' | 'high_risk' | 'critical' | 'low' | 'medium' | 'high';
  currency: string;
  metricValueLabel: string;
  thresholdLabel: string;
  triggerDataSummary?: string;
  assignedTo?: string;
  followUpTask?: string;
  reviewOutcome?: string;
  status: 'open' | 'reviewed' | 'resolved';
  createdAt: string;
  resolvedAt?: string;
  notes?: string;
}

export interface SecureMessage {
  id: string;
  applicationId?: string;
  threadSubject: string;
  senderOrgId: string;
  senderName: string;
  senderRole: UserRole;
  recipientOrgId: string;
  recipientName: string;
  body: string;
  sentAt: string;
  read: boolean;
}

export interface NotificationItem {
  id: string;
  organizationId: string;
  title: string;
  description: string;
  linkTo: string;
  category: 'access' | 'document' | 'decision' | 'portfolio' | 'message';
  read: boolean;
  createdAt: string;
}

export interface EarlyWarningThresholds {
  minDscr: number;
  minCurrentRatio: number;
  maxDebtToEquity: number;
  revenueDeclinePctTrigger: number;
  overdueDaysTrigger: number;
}

export interface DemoDatabase {
  users: User[];
  organizations: Organization[];
  memberships: OrganizationMembership[];
  collaboratorAuthorizations: CollaboratorAuthorization[];
  companies: Company[];
  classificationRules: ClassificationThresholdRule[];
  classificationHistory: ClassificationHistoryEntry[];
  financialYears: FinancialYearRecord[];
  strategicDiagnostics: StrategicDiagnosticRecord[];
  businessPlans: BusinessPlanRecord[];
  applications: FinancingApplication[];
  applicationParticipations: ApplicationBankParticipation[];
  products: FinancingProduct[];
  accessRequests: AccessRequest[];
  accessGrants: AccessGrant[];
  decisions: CreditDecision[];
  offers: FinancingOffer[];
  loans: Loan[];
  investments: InvestmentOpportunity[];
  investmentInterests: InvestmentInterest[];
  investmentCommitments: InvestmentCommitment[];
  financialStatements: FinancialStatement[];
  cashFlows: CashFlowRecord[];
  existingLoans: ExistingLoan[];
  financialMetrics: FinancialMetric[];
  projections: Projection[];
  sourcesUses: SourcesUses[];
  collaterals: Collateral[];
  documents: DocumentRecord[];
  validationEvents: ValidationEvent[];
  auditLogs: AuditLog[];
  featureSnapshots: FeatureSnapshot[];
  modelVersions: ModelVersion[];
  predictions: Prediction[];
  riskMethodologyProfiles: RiskMethodologyProfile[];
  riskEvaluations: RiskEvaluationRecord[];
  creditBureauReports: CreditBureauReportRecord[];
  portfolioAlerts: PortfolioAlert[];
  messages: SecureMessage[];
  notifications: NotificationItem[];
  lenderInternalNotes: LenderInternalNote[];
  contactInquiries: ContactInquiry[];
  currencies: CurrencyMetadata[];
  jurisdictions: JurisdictionConfig[];
  earlyWarningThresholds: EarlyWarningThresholds;
  investmentProjects?: import('./expansion.ts').InvestmentProject[];
  expansionEnquiries?: import('./expansion.ts').ExpansionEnquiry[];
  expansionOverrides?: Record<string, import('./expansion.ts').ExpansionVerificationOverride>;
  expansionWeightsConfig?: import('./expansion.ts').ExpansionScoringWeights;
  guaranteeInstitutions?: import('./guarantees.ts').GuaranteeInstitution[];
  guaranteeProgrammes?: import('./guarantees.ts').GuaranteeProgramme[];
  guaranteeProgrammeVersions?: import('./guarantees.ts').ProgrammeVersion[];
  guaranteeProgrammeRules?: import('./guarantees.ts').ProgrammeRule[];
  guaranteeProgrammeDocuments?: import('./guarantees.ts').ProgrammeDocument[];
  guaranteeProgrammeBanks?: import('./guarantees.ts').ProgrammeBank[];
  guaranteeProgrammeStatusHistory?: import('./guarantees.ts').ProgrammeStatusHistory[];
  insuranceProviders?: import('./guarantees.ts').InsuranceProvider[];
  insuranceProducts?: import('./guarantees.ts').InsuranceProduct[];
  guaranteeConfig?: import('./guarantees.ts').GuaranteeConfig;
  eligibilityAssessments?: import('./guarantees.ts').EligibilityAssessment[];
  guaranteeApplications?: import('./guarantees.ts').GuaranteeApplication[];
  guaranteeApplicationDocuments?: import('./guarantees.ts').GuaranteeApplicationDocument[];
  guaranteeApplicationEvents?: import('./guarantees.ts').GuaranteeApplicationEvent[];
  bankGuaranteeReviews?: import('./guarantees.ts').BankGuaranteeReview[];
  collaborationOpportunities?: import('../data/solutionsSupportData.ts').Opportunity[];
  documentRequirementRules?: import('../data/documentRequirementsConfig.ts').DocumentRequirementRule[];
  advisoryCases?: FinancingAdvisoryCase[];
  guaranteeCertificates?: GuaranteeCertificateRecord[];
  closingConditions?: ClosingConditionRecord[];
  jurisdictionLicenses?: JurisdictionLicenseRecord[];
  financialPassports?: FinancialPassportSnapshot[];
  passportMagicLinks?: PassportMagicLink[];
  covenantFilings?: CovenantFilingRecord[];
  partnerClientInvites?: PartnerClientInvite[];
  supportTickets?: SupportTicketRecord[];
  supportDiagnosticGrants?: SupportDiagnosticGrant[];
}

export interface JurisdictionLicenseRecord {
  id: string;
  jurisdictionCode: string;
  licenseType: string;
  licenseNumber: string;
  authority: string;
  permittedInstruments: string[];
  validUntil: string;
}

export interface GuaranteeCertificateRecord {
  id: string;
  applicationId: string;
  programmeId: string;
  issuedByOrgId: string;
  approvedCoverPct: number;
  maxCoveredAmount: number;
  currency: string;
  mode: 'principal_based' | 'loss_based';
  validUntil: string;
  certificateHash: string;
  issuedAt: string;
}

export interface ClosingConditionRecord {
  id: string;
  applicationId: string;
  code: string;
  label: string;
  mandatory: boolean;
  status: 'pending' | 'satisfied' | 'waived';
  certificateId?: string;
  waiverRationale?: string;
  updatedBy?: string;
  updatedAt: string;
}

export interface FinancialPassportSnapshot {
  id: string;
  companyId: string;
  organizationId: string;
  version: number;
  currency: string;
  dscr: number | null;
  debtToEquity: number | null;
  ebitdaMarginPct: number | null;
  balancedFiscalYears: number[];
  documentChecksums: string[];
  integrityHash: string;
  createdAt: string;
}

export interface PassportMagicLink {
  id: string;
  passportId: string;
  companyId: string;
  organizationId: string;
  token: string;
  allowedDomain: string;
  expiresAt: string;
  status: 'active' | 'revoked';
  createdAt: string;
}

export interface CovenantFilingRecord {
  id: string;
  loanId: string;
  companyId: string;
  organizationId: string;
  quarterLabel: string;
  currency: string;
  cfads: number;
  scheduledDebtService: number;
  dscr: number;
  status: 'compliant' | 'breach';
  submittedAt: string;
}

export interface PartnerClientInvite {
  id: string;
  partnerOrgId: string;
  partnerOrgName: string;
  clientCompanyName: string;
  clientEmail: string;
  currency: string;
  token: string;
  status: 'pending' | 'claimed' | 'revoked' | 'expired';
  expiresAt: string;
  claimedCompanyId?: string;
  createdAt: string;
}

export interface SupportTicketRecord {
  id: string;
  organizationId: string;
  createdByUserId: string;
  severity: 'sev1' | 'sev2' | 'sev3';
  category: string;
  subject: string;
  description: string;
  entityType?: string;
  entityId?: string;
  status: 'open' | 'acknowledged' | 'resolved';
  slaAckDueAt: string;
  acknowledgedAt?: string;
  rootCauseCategory?: string;
  linkedBacklogCandidate?: string;
  createdAt: string;
}

export interface SupportDiagnosticGrant {
  id: string;
  ticketId: string;
  organizationId: string;
  grantedByUserId: string;
  expiresAt: string;
  status: 'active' | 'revoked';
  createdAt: string;
}

export type AdvisoryCaseStatus =
  | 'draft'
  | 'assessment_ready'
  | 'advisor_requested'
  | 'in_preparation'
  | 'submitted_to_marketplace'
  | 'closed';

export type AdvisorAssignmentStatus = 'not_requested' | 'pending_assignment' | 'assigned';

export type AdvisoryFinancingPurpose =
  | 'working_capital'
  | 'equipment'
  | 'expansion'
  | 'export_trade'
  | 'invoice_factoring'
  | 'real_estate'
  | 'investment'
  | 'guarantees_support';

export interface FinancingAdvisoryQuestionnaire {
  companyName: string;
  country: string;
  jurisdictionCode: string;
  industry: string;
  businessActivity: string;
  companySize: CompanySizeCategory;
  financingPurpose: AdvisoryFinancingPurpose;
  requiredAmount: number;
  currency: string;
  desiredDurationMonths: number;
  financialSituation:
    | 'profitable_growing'
    | 'profitable_stable'
    | 'tight_liquidity'
    | 'early_stage_investing';
  annualRevenueApprox: number | null;
  hasExistingCommitments: boolean;
  existingLoansSummary: string;
  existingAnnualDebtService: number | null;
  availableGuarantees: string;
  collateralTypes: string[];
  projectSummary: string;
}

export interface FinancingAdvisoryAssessment {
  generatedAt: string;
  usedDiagnosticFiscalYear?: number;
  diagnosticLabel?: string;
  diagnosticBalanced?: boolean | null;
  diagnosticRevenue?: number | null;
  diagnosticEbitda?: number | null;
  diagnosticCfads?: number | null;
  diagnosticDscr?: number | null;
  diagnosticEquityToAssetsPct?: number | null;
  estimatedAnnualPayment?: number | null;
  repaymentCapacitySummary_en: string;
  repaymentCapacitySummary_fr: string;
  suggestedTaxonomyIds: string[];
  requiredDocuments: {
    key: string;
    label_en: string;
    label_fr: string;
    category: string;
    required: boolean;
  }[];
  preliminaryNotice_en: string;
  preliminaryNotice_fr: string;
}

export interface FinancingAdvisoryRecommendation {
  id: string;
  authorName: string;
  authorRole: string;
  title: string;
  body: string;
  createdAt: string;
  status: 'pending' | 'reviewed';
}

export interface FinancingAdvisoryNextStep {
  id: string;
  label_en: string;
  label_fr: string;
  completed: boolean;
  linkTo?: string;
}

export interface FinancingAdvisoryDocumentRequest {
  id: string;
  title: string;
  category: string;
  requestedBy: string;
  status: 'requested' | 'uploaded' | 'verified';
  linkedDocumentId?: string;
  createdAt: string;
}

export interface FinancingAdvisoryCommunication {
  id: string;
  senderName: string;
  senderRole: string;
  body: string;
  createdAt: string;
}

export interface FinancingAdvisoryCase {
  id: string;
  organizationId: string;
  companyId: string;
  status: AdvisoryCaseStatus;
  advisorStatus: AdvisorAssignmentStatus;
  assignedAdvisorOrgId?: string;
  assignedAdvisorName?: string;
  consultationRequestedAt?: string;
  consultationNotes?: string;
  questionnaire: FinancingAdvisoryQuestionnaire;
  assessment: FinancingAdvisoryAssessment;
  recommendations: FinancingAdvisoryRecommendation[];
  nextSteps: FinancingAdvisoryNextStep[];
  documentRequests: FinancingAdvisoryDocumentRequest[];
  communications: FinancingAdvisoryCommunication[];
  linkedApplicationId?: string;
  createdAt: string;
  updatedAt: string;
}

export type {
  DocumentCentreCategory,
  CanonicalDocumentStatus,
  DocumentRequirementItem,
  DocumentRequirementRule,
} from '../data/documentRequirementsConfig.ts';


