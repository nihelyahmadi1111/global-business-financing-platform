export type VerificationStatus =
  | 'Verified'
  | 'Requires Review'
  | 'Outdated'
  | 'Information Unavailable'
  | 'Illustrative Demo';

export type DestinationCountryCode =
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

export type ExpansionIndustryId =
  | 'healthcare'
  | 'technology'
  | 'manufacturing'
  | 'renewable_energy'
  | 'agri_food'
  | 'logistics'
  | 'financial_services'
  | 'tourism'
  | 'construction'
  | 'automotive';

export type InvestmentObjectiveId =
  | 'new_company'
  | 'subsidiary'
  | 'branch'
  | 'manufacturing_facility'
  | 'acquire_business'
  | 'expand_operations'
  | 'enter_market'
  | 'distribution_centre'
  | 'joint_venture';

export type DocumentRequirementLevel = 'mandatory' | 'conditional' | 'optional';

export type BankDirectoryCategory =
  | 'Commercial Bank'
  | 'Corporate & Investment Bank'
  | 'SME Financing Institution'
  | 'Development Bank'
  | 'Public Financing Institution'
  | 'Leasing Provider'
  | 'Factoring Provider'
  | 'Export Credit Agency'
  | 'Regional Financing Institution';

export type ContactOrganizationType =
  | 'National Investment Promotion Agency'
  | 'Regional Investment Agency'
  | 'Chamber of Commerce'
  | 'Company Registration Authority'
  | 'Tax Authority'
  | 'Industry Association'
  | 'Business Development Organisation'
  | 'Industrial Zone Operator'
  | 'Legal Adviser'
  | 'Chartered Accountant'
  | 'Financial Consultant';

export type TaxCategory =
  | 'corporate_income_tax'
  | 'vat_sales_tax'
  | 'payroll_taxes'
  | 'employer_social_contributions'
  | 'employee_social_contributions'
  | 'withholding_taxes'
  | 'dividend_taxation'
  | 'capital_gains_taxation'
  | 'local_business_taxes'
  | 'property_taxes';

export type IncentiveCategory =
  | 'Tax incentives'
  | 'Investment grants'
  | 'R&D incentives'
  | 'Innovation subsidies'
  | 'Employment support'
  | 'Training subsidies'
  | 'Regional development programmes'
  | 'Export support'
  | 'Renewable energy incentives'
  | 'Industrial investment programmes'
  | 'Startup and SME support';

export interface SourcedMetric {
  label: string;
  value: string;
  sourceName: string;
  sourceUrl: string;
  referenceDate: string;
  verificationStatus: VerificationStatus;
}

export interface ExpansionCountry {
  code: DestinationCountryCode;
  name: string;
  regionGroup: 'Western Europe' | 'Northern Europe' | 'Central Europe' | 'Southern Europe' | 'North America';
  capital: string;
  localCurrencyCode: string;
  officialLanguages: string[];
  populationMetric: SourcedMetric;
  gdpMetric: SourcedMetric;
  gdpGrowthMetric: SourcedMetric;
  economicOverview: string;
  internationalTradeSummary: string;
  infrastructureSummary: string;
  marketAccessSummary: string;
  businessEnvironmentSummary: string;
  keyAdvantages: string[];
  regulatoryConsiderations: string[];
  legalStructures: {
    id: string;
    name: string;
    localLabel: string;
    minShareCapitalNote: string;
    typicalUseCase: string;
  }[];
  /** Transparent baseline dimension assessments (0-100 illustrative index or null if unavailable) with source rationale */
  dimensionProfiles: {
    marketPotential: { indexScore: number; rationale: string };
    taxAndIncentives: { indexScore: number; rationale: string };
    operatingCosts: { indexScore: number; costTier: 'Lower' | 'Moderate' | 'Higher'; rationale: string };
    regulatoryAccessibility: { indexScore: number; rationale: string };
    infrastructure: { indexScore: number; rationale: string };
    workforceSummary: string;
    formationCostSummary: string;
    corporateTaxSummary: string;
    vatSummary: string;
    payrollCostSummary: string;
  };
  officialInvestmentPortalName: string;
  officialInvestmentPortalUrl: string;
  registryAuthorityName: string;
  registryAuthorityUrl: string;
  taxAuthorityName: string;
  taxAuthorityUrl: string;
  lastVerificationDate: string;
  verificationStatus: VerificationStatus;
}

export interface ExpansionRegion {
  id: string;
  countryCode: DestinationCountryCode;
  name: string;
  regionType: 'Capital & Metro' | 'Industrial & Logistics Hub' | 'Innovation & R&D Cluster' | 'Financial Hub';
  keyFocusSectors: ExpansionIndustryId[];
  summary: string;
}

export interface ExpansionIndustry {
  id: ExpansionIndustryId;
  name: string;
  description: string;
  subSectors: string[];
  typicalCapitalIntensity: 'Low–Moderate' | 'Moderate–High' | 'High';
  commonlyRegulated: boolean;
}

export interface CountryIndustryProfile {
  id: string;
  countryCode: DestinationCountryCode;
  industryId: ExpansionIndustryId;
  industryOverview: string;
  activeSubSectors: string[];
  ecosystemStrengthScore: number;
  ecosystemRationale: string;
  marketSizeLabel: string;
  marketSizeSource?: string;
  marketSizeStatus: VerificationStatus;
  marketGrowthLabel: string;
  marketGrowthSource?: string;
  marketGrowthStatus: VerificationStatus;
  trends: string[];
  majorClusters: string[];
  relevantBusinessLocations: string[];
  workforceAvailability: string;
  majorOrganisations: { name: string; url: string }[];
  marketOpportunities: string[];
  industryChallenges: string[];
  officialSourceUrl: string;
  lastVerificationDate: string;
  verificationStatus: VerificationStatus;
}

export interface InvestmentRule {
  id: string;
  countryCode: DestinationCountryCode;
  category:
    | 'Foreign Ownership'
    | 'FDI Screening'
    | 'Minimum Capital'
    | 'Employment & Immigration'
    | 'Local Partner & Governance'
    | 'General Business Registration';
  regulationName: string;
  explanation: string;
  appliesTo: string;
  legalReference: string;
  responsibleAuthority: string;
  officialSourceUrl: string;
  publishedOrUpdatedDate?: string;
  lastVerificationDate: string;
  verificationStatus: VerificationStatus;
}

export interface SectorRegulation {
  id: string;
  countryCode: DestinationCountryCode;
  industryId: ExpansionIndustryId;
  regulationName: string;
  explanation: string;
  appliesTo: string;
  authorisationType: 'Operating Licence' | 'Environmental Authorisation' | 'Product / Clinical Approval' | 'Financial Prudential Licence' | 'Activity Permit';
  registrationDoesNotAuthoriseOperationNote: string;
  legalReference: string;
  responsibleAuthority: string;
  officialSourceUrl: string;
  publishedOrUpdatedDate?: string;
  lastVerificationDate: string;
  verificationStatus: VerificationStatus;
}

export interface CompanyFormationStep {
  id: string;
  countryCode: DestinationCountryCode;
  legalStructureId: string;
  stepOrder: number;
  title: string;
  whatToDo: string;
  requiredDocuments: string[];
  whereToSubmit: string;
  governmentAuthority: string;
  procedureMode: 'Online' | 'Notary / In-Person' | 'Hybrid (Online + Notary)';
  officialFeeLabel: string;
  estimatedFeeAmountLocal: number | null;
  feeCurrencyCode: string;
  feeIsOfficialStatutory: boolean;
  estimatedProcessingTime: string;
  officialWebsiteUrl: string;
  lastVerificationDate: string;
  verificationStatus: VerificationStatus;
}

export interface RequiredDocumentRule {
  id: string;
  countryCode: DestinationCountryCode;
  category: 'Company Documents' | 'Identity Documents' | 'Business Documents' | 'Foreign Company Documents';
  documentName: string;
  description: string;
  defaultRequirementLevel: DocumentRequirementLevel;
  appliesWhenForeignOwnedOnly?: boolean;
  appliesWhenRegulatedOnly?: boolean;
  appliesWhenCorporateStructures?: string[];
  conditionalExplanation: string;
  officialSourceUrl: string;
  lastVerificationDate: string;
  verificationStatus: VerificationStatus;
}

export interface TaxRule {
  id: string;
  countryCode: DestinationCountryCode;
  taxCategory: TaxCategory;
  taxCategoryLabel: string;
  applicableRateLabel: string;
  /** Numeric statutory benchmark % used ONLY by the illustrative Tax Estimator when defined */
  illustrativeBenchmarkRatePct: number | null;
  taxableBase: string;
  eligibilityConditions: string;
  relevantThresholds: string;
  filingObligations: string;
  paymentFrequency: string;
  officialTaxAuthority: string;
  officialSourceUrl: string;
  publishedOrUpdatedDate?: string;
  lastVerificationDate: string;
  verificationStatus: VerificationStatus;
}

export interface InvestmentIncentive {
  id: string;
  countryCode: DestinationCountryCode;
  category: IncentiveCategory;
  programmeName: string;
  provider: string;
  eligibleCompanies: string;
  eligibleCompanySizes: ('micro' | 'small' | 'medium' | 'large')[];
  eligibleIndustries: ExpansionIndustryId[] | 'all';
  financialBenefits: string;
  eligibilityRequirements: string;
  minBudgetUsdEquivalent?: number;
  requiresRnd?: boolean;
  requiresHiring?: boolean;
  requiresGreenTransition?: boolean;
  applicationProcess: string;
  requiredDocuments: string[];
  applicationDeadlineLabel: string;
  officialApplicationUrl: string;
  lastVerificationDate: string;
  verificationStatus: VerificationStatus;
}

export interface DirectoryBank {
  id: string;
  countryCode: DestinationCountryCode;
  institutionName: string;
  officialWebsite: string;
  institutionType: BankDirectoryCategory;
  regulatorName: string;
  regulatorRegisterUrl: string;
  regulatoryStatusNote: string;
  /** Candidate records start as 'Requires Review' unless verified against live register */
  verificationStatus: VerificationStatus;
  lastVerificationDate: string;
  supportedCompanySizes: ('micro' | 'small' | 'medium' | 'large')[];
  financingTypesSupported: string[];
  /** Explicit verified vs unavailable flags per Section 5H */
  corporateBankingServices: string;
  smeBankingServices: string;
  corporateLending: string;
  investmentFinancing: string;
  internationalFinancing: string;
  relevantSectors: string;
  contactInfoNote: string;
  officialFinancingLink: string;
}

export interface BankServiceProfile {
  id: string;
  bankId: string;
  countryCode: DestinationCountryCode;
  serviceCategory: string;
  serviceSummary: string;
  officialSourceUrl: string;
  lastVerificationDate: string;
  verificationStatus: VerificationStatus;
}

export interface InvestmentContact {
  id: string;
  countryCode: DestinationCountryCode;
  region: string;
  name: string;
  organizationType: ContactOrganizationType;
  description: string;
  services: string[];
  industriesSupported: ExpansionIndustryId[] | 'all';
  websiteUrl: string;
  publicContactInfo: string;
  officialSourceName: string;
  officialSourceUrl: string;
  lastVerificationDate: string;
  verificationStatus: VerificationStatus;
}

export interface OfficialSourceRecord {
  id: string;
  countryCode: DestinationCountryCode | 'MULTI';
  industryId?: ExpansionIndustryId;
  informationCategory: string;
  description: string;
  officialSourceUrl: string;
  publishedOrUpdatedDate?: string;
  lastVerificationDate: string;
  verificationStatus: VerificationStatus;
}

export interface ExpansionScoringWeights {
  industryEcosystemPct: number;
  marketPotentialPct: number;
  taxationAndIncentivesPct: number;
  operatingCostsPct: number;
  regulatoryAccessibilityPct: number;
  infrastructurePct: number;
}

export interface InvestmentAssessmentInput {
  companyName: string;
  currentCountry: string;
  companySize: string;
  mainActivity: string;
  employeeCount: number;
  annualRevenue: number | null;
  existingInternationalPresence: string;
  industryId: ExpansionIndustryId;
  subSector: string;
  objectiveId: InvestmentObjectiveId;
  estimatedBudget: number | null;
  preferredCurrency: string;
  expectedEmployees: number;
  targetMarket: 'Domestic destination market' | 'Regional bloc (EU / North America)' | 'Global export hub';
  requiredInfrastructure: 'Standard office & digital' | 'Industrial / manufacturing site' | 'R&D / laboratory facility' | 'Port & logistics hub';
  timeline: 'Immediate (0–6 months)' | 'Medium-term (6–18 months)' | 'Long-term (18+ months)';
  preferredRegion: 'Any' | 'Western Europe' | 'Northern Europe' | 'Central Europe' | 'Southern Europe' | 'North America';
  operatingCostImportance: 'Low' | 'Medium' | 'High';
  taxIncentiveImportance: 'Low' | 'Medium' | 'High';
  workforceImportance: 'Low' | 'Medium' | 'High';
}

export interface ScoredCountryResult {
  countryCode: DestinationCountryCode;
  countryName: string;
  suitabilityScore: number;
  rank: number;
  explanationSummary: string;
  dataAvailabilityNote: string;
  criteriaBreakdown: {
    key: keyof ExpansionScoringWeights;
    label: string;
    weightPct: number;
    score0to100: number | null;
    weightedContribution: number;
    rationale: string;
    status: VerificationStatus;
  }[];
  matchedIncentiveCount: number;
  keyAdvantages: string[];
  regulatoryConsiderations: string[];
}

export interface CostEstimatorSnapshot {
  countryCode: DestinationCountryCode;
  regionName: string;
  industryId: ExpansionIndustryId;
  legalStructureId: string;
  currency: string;
  budgetAmount: number;
  employeeCount: number;
  premisesType: 'Virtual / Serviced Office' | 'Commercial Office' | 'Industrial / Warehouse';
  premisesSqm: number;
  equipmentBudget: number;
  monthlyOperatingExpense: number;
  officialRegistryFeesTotal: number;
  estimatedAdvisoryAndLegalFees: number;
  estimatedAccountingAnnual: number;
  estimatedPremisesAnnual: number;
  estimatedEmployeeCostAnnual: number;
  estimatedInitialOpex6m: number;
  estimatedTaxesAndContributions: number;
  estimatedWorkingCapitalBuffer: number;
  estimatedTotalEstablishmentNeed: number;
  assumptions: string[];
  updatedAt: string;
}

export interface InvestmentProject {
  id: string;
  companyId: string;
  organizationId: string;
  title: string;
  destinationCountryCode: DestinationCountryCode;
  destinationRegion?: string;
  industryId: ExpansionIndustryId;
  subSector?: string;
  objectiveId: InvestmentObjectiveId;
  legalStructureId?: string;
  currency: string;
  budgetAmount: number | null;
  status:
    | 'Researching destinations'
    | 'Comparing countries'
    | 'Reviewing regulations & formation'
    | 'Preparing company formation'
    | 'Preparing business plan & financing'
    | 'Ready for financing request';
  notes: string;
  comparedCountries: DestinationCountryCode[];
  savedComparisonNote?: string;
  completedFormationStepIds: string[];
  checkedDocumentIds: string[];
  savedIncentiveIds: string[];
  savedBankIds: string[];
  savedContactIds: string[];
  assessmentSnapshot?: InvestmentAssessmentInput;
  costEstimateSnapshot?: CostEstimatorSnapshot;
  linkedBusinessPlanId?: string;
  linkedApplicationId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExpansionEnquiry {
  id: string;
  organizationId?: string;
  userId?: string;
  contactId: string;
  contactName: string;
  countryCode: DestinationCountryCode;
  senderName: string;
  senderEmail: string;
  companyName: string;
  projectSummary: string;
  status: 'recorded_demo' | 'reviewed';
  createdAt: string;
}

export interface ExpansionVerificationOverride {
  key: string; // `${entityType}:${entityId}`
  entityType: 'country' | 'country_industry' | 'rule' | 'sector_regulation' | 'tax' | 'incentive' | 'bank' | 'contact' | 'source';
  entityId: string;
  verificationStatus: VerificationStatus;
  officialSourceUrl?: string;
  lastVerificationDate: string;
  reviewerNote?: string;
  updatedBy: string;
}
