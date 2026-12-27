import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { LanguageProvider } from '../../src/context/LanguageContext.tsx';
import {
  WorkspaceProvider,
  useWorkspace,
  type DemoSession,
  type ScopedApplication,
  type ScopedInvestment,
  type WorkspacePayload,
} from '../../src/context/WorkspaceContext.tsx';
import { WorkflowCurrencyProvider } from '../../src/context/WorkflowCurrencyContext.tsx';
import { GuideProvider } from '../../src/components/guide/GuideContext.tsx';
import { GuidedQuestionnaire } from '../../src/components/guide/GuidedQuestionnaire.tsx';
import { PRESET_SESSIONS, setTestSession } from './helpers/renderWithProviders.tsx';
import { createDefaultRiskProfiles } from '../../src/services/riskEngine.ts';
import {
  buildAdvisoryAssessment,
  buildDefaultAdvisoryNextSteps,
  createDefaultQuestionnaire,
} from '../../src/services/advisoryEngine.ts';
import type {
  AccountType,
  BusinessPlanRecord,
  Collateral,
  Company,
  CreditBureauReportRecord,
  CreditDecision,
  DocumentRecord,
  FinancingAdvisoryCase,
  FinancingProduct,
  FinancialMetric,
  FinancialStatement,
  FinancialYearRecord,
  InstitutionType,
  InvestmentInterest,
  Loan,
  Organization,
  PortfolioAlert,
  RiskEvaluationRecord,
  User,
  UserRole,
} from '../../src/types/domain.ts';
import type { BankGuaranteeReview, GuaranteeApplication } from '../../src/types/guarantees.ts';

// 7 Lender Portal pages
import { LenderDashboard } from '../../src/pages/lender/LenderDashboard.tsx';
import { LenderApplicationsInbox } from '../../src/pages/lender/LenderApplicationsInbox.tsx';
import { LenderOpportunities } from '../../src/pages/lender/LenderOpportunities.tsx';
import { LenderPortfolio } from '../../src/pages/lender/LenderPortfolio.tsx';
import { LenderFinancialAnalysis } from '../../src/pages/lender/LenderFinancialAnalysis.tsx';
import { LenderRisk } from '../../src/pages/lender/LenderRisk.tsx';
import { LenderCaseDetail } from '../../src/pages/lender/LenderCaseDetail.tsx';

// 4 Investor Portal pages
import { InvestorDashboard } from '../../src/pages/investor/InvestorDashboard.tsx';
import { InvestorOpportunities } from '../../src/pages/investor/InvestorOpportunities.tsx';
import { InvestorOpportunityDetail } from '../../src/pages/investor/InvestorOpportunityDetail.tsx';
import { InvestorPortfolio } from '../../src/pages/investor/InvestorPortfolio.tsx';

// 1 Partner Portal page
import { PartnerWorkspacePage } from '../../src/pages/partner/PartnerWorkspacePage.tsx';

// ---------------------------------------------------------------------------
// Shared Helpers & Strongly-Typed Workspace Factories
// ---------------------------------------------------------------------------

const LocationProbe: React.FC = () => {
  const loc = useLocation();
  return <div data-testid="location-probe">{`${loc.pathname}${loc.search}`}</div>;
};

const DestinationStub: React.FC = () => {
  const loc = useLocation();
  return <div data-testid="nav-destination">{`${loc.pathname}${loc.search}`}</div>;
};

function makeJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function makeCompany(overrides: Partial<Company> = {}): Company {
  return {
    id: 'comp-alpine',
    organizationId: 'org-biz-alpine',
    legalName: 'Alpine Manufacturing AG',
    legalForm: 'AG',
    registrationIdentifier: 'CHE-104.882.910',
    taxIdentifier: 'CHE-104.882.910 MWST',
    country: 'Switzerland',
    jurisdictionCode: 'CH',
    address: 'Industriestrasse 18, 8005 Zurich',
    sector: 'Manufacturing',
    incorporationYear: 2016,
    establishmentDate: '2016-04-12',
    employeeCount: 34,
    employeeRange: '10-49',
    annualTurnover: 2400000,
    balanceSheetTotal: 2000000,
    revenueRange: '1M-5M',
    companySize: 'small',
    sizeClassificationStatus: 'confirmed',
    sizeClassificationExplanation: 'Small enterprise based on 34 FTEs and CHF 2.4M turnover.',
    beneficialOwnersCount: 2,
    contactName: 'Claire Keller',
    representativePosition: 'Managing Director',
    contactEmail: 'claire@alpine-mfg.example',
    contactPhone: '+41 44 555 01 99',
    businessSummary: 'Precision CNC industrial components.',
    preferredCurrency: 'CHF',
    preferredLanguage: 'en',
    verificationStatus: 'demo_verified',
    registryOutcome: 'verified',
    registryVerified: true,
    emailVerified: true,
    verificationChecklist: [
      { id: 'chk-1', label: 'Commercial Registry Check', completed: true, demoNote: 'Simulated Zefix match' },
    ],
    isDemoFictional: true,
    ...overrides,
  };
}

function makeBalancedFY(overrides: Partial<FinancialYearRecord> = {}): FinancialYearRecord {
  return {
    id: 'fy-comp-alpine-2025',
    companyId: 'comp-alpine',
    fiscalYear: 2025,
    label: 'FY 2025',
    currency: 'CHF',
    accountingStandard: 'Swiss CO / IFRS (Demo)',
    validationStatus: 'validated',
    source: 'Direct manual entry',
    intangibleAssets: null,
    tangibleFixedAssets: null,
    financialFixedAssets: null,
    netFixedAssets: 1300000,
    inventory: 250000,
    tradeReceivables: 260000,
    otherCurrentReceivables: null,
    otherCurrentAssets: 40000,
    cashAndEquivalents: 150000,
    shareCapital: 300000,
    reserves: null,
    retainedEarnings: null,
    reservesAndOtherEquity: 380000,
    otherEquityItems: 0,
    netResult: 120000,
    longTermFinancialDebt: null,
    mediumTermFinancialDebt: null,
    longMediumTermDebt: 750000,
    otherLongTermLiabilities: 0,
    shortTermBankDebt: 150000,
    tradePayables: null,
    operatingLiabilities: 260000,
    otherCurrentLiabilities: 40000,
    otherLiabilities: 40000,
    revenue: 2400000,
    productionOrOperatingRevenue: 2400000,
    otherOperatingIncome: 0,
    purchases: 1000000,
    externalExpenses: 320000,
    personnelCosts: 720000,
    taxesAndDuties: 12000,
    otherOperatingExpenses: 0,
    depreciationAndProvisions: 170000,
    financialIncome: 2000,
    financialExpenses: 36000,
    incomeTax: 34000,
    cashGeneratedFromOperations: null,
    workingCapitalChanges: null,
    operatingCashFlow: 290000,
    equipmentAcquisitions: null,
    otherInvestments: null,
    investingCashFlow: -180000,
    newLoans: null,
    loanRepayments: null,
    capitalContributions: null,
    dividendsPaid: null,
    financingCashFlow: -90000,
    openingCashBalance: 130000,
    cfads: 270000,
    annualDebtService: 180000,
    employeeHeadcount: 34,
    ...overrides,
  };
}

function makeApplication(overrides: Partial<ScopedApplication> = {}): ScopedApplication {
  return {
    id: 'FIN-2026-000145',
    companyId: 'comp-alpine',
    organizationId: 'org-biz-alpine',
    financingType: 'equipment_finance',
    amount: 450000,
    currency: 'CHF',
    purpose: 'Automated CNC production cell',
    desiredTermMonths: 60,
    repaymentStructure: 'Monthly annuity',
    targetDate: '2026-12-31',
    operatingCountry: 'Switzerland',
    jurisdictionCode: 'CH',
    projectTotalCost: 550000,
    ownFunds: 100000,
    repaymentOrEquityPlan: 'Monthly installments from operating cash flow',
    collateralInfo: 'First charge on CNC cell',
    status: 'under_review',
    priority: 'standard',
    visibilityScope: 'selected_institutions',
    selectedTargetOrgIds: ['org-lender-helvetia'],
    accessGrantedForViewer: true,
    assignedOfficerName: 'Marcus Vance',
    publicTeaser: {
      anonymizedLabel: 'Swiss Precision SME',
      sector: 'Manufacturing',
      companySize: 'small',
      country: 'Switzerland',
      region: 'DACH',
      financingType: 'equipment_finance',
      amountRangeLabel: 'CHF 400k - 500k',
      currency: 'CHF',
      highLevelPurpose: 'Machinery acquisition',
      termLabel: '60 months',
    },
    createdAt: '2026-03-01T09:00:00.000Z',
    updatedAt: '2026-03-05T14:00:00.000Z',
    statusHistory: [
      { status: 'new', changedBy: 'Claire Keller', changedAt: '2026-03-01T09:00:00.000Z', note: 'Submitted request' },
      { status: 'under_review', changedBy: 'System', changedAt: '2026-03-05T14:00:00.000Z' },
    ],
    ...overrides,
  };
}

function makeProducts(): FinancingProduct[] {
  return [
    {
      id: 'prod-helvetia-eq',
      lenderOrgId: 'org-lender-helvetia',
      lenderName: 'Helvetia Commercial Bank',
      institutionType: 'commercial_bank',
      name: 'Industrial Machinery Loan',
      financingType: 'equipment_finance',
      eligibleTaxonomyIds: ['equipment-machinery-loan'],
      eligibleCountries: ['CH'],
      currencies: ['CHF'],
      minAmount: 100000,
      maxAmount: 2000000,
      indicativeTermRange: '36-84 months',
      summary: 'Medium-term asset acquisition facility.',
      isDemoProduct: true,
      active: true,
    },
    {
      id: 'prod-helvetia-open',
      lenderOrgId: 'org-lender-helvetia',
      lenderName: 'Helvetia Commercial Bank',
      institutionType: 'commercial_bank',
      name: 'Global Working Capital Line',
      financingType: 'credit_line',
      eligibleTaxonomyIds: ['revolving-credit-line'],
      eligibleCountries: [],
      currencies: ['CHF', 'EUR'],
      minAmount: 50000,
      maxAmount: 1000000,
      indicativeTermRange: '12-36 months',
      summary: 'Revolving line.',
      isDemoProduct: true,
      active: true,
    },
    {
      id: 'prod-inactive',
      lenderOrgId: 'org-lender-helvetia',
      lenderName: 'Helvetia Commercial Bank',
      name: 'Retired Loan',
      financingType: 'debt_loan',
      eligibleCountries: ['CH'],
      currencies: ['CHF'],
      minAmount: 10000,
      maxAmount: 50000,
      indicativeTermRange: '12 months',
      summary: 'Inactive',
      isDemoProduct: true,
      active: false,
    },
  ];
}

function makeOrganizations(overrides: Partial<Record<string, Partial<Organization>>> = {}): Organization[] {
  const base: Organization[] = [
    {
      id: 'org-biz-alpine',
      name: 'Alpine Manufacturing AG',
      accountType: 'business',
      country: 'Switzerland',
      jurisdictionCode: 'CH',
      primaryCurrency: 'CHF',
      preferredLanguage: 'en',
      verificationStatus: 'demo_verified',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'org-lender-helvetia',
      name: 'Helvetia Commercial Bank',
      accountType: 'lender',
      institutionType: 'commercial_bank',
      country: 'Switzerland',
      jurisdictionCode: 'CH',
      primaryCurrency: 'CHF',
      preferredLanguage: 'en',
      verificationStatus: 'demo_verified',
      savedOpportunityIds: ['FIN-2026-000145'],
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'org-lender-atlantic',
      name: 'Atlantic Commercial Credit',
      accountType: 'lender',
      institutionType: 'commercial_bank',
      country: 'United States',
      jurisdictionCode: 'US',
      primaryCurrency: 'USD',
      preferredLanguage: 'en',
      verificationStatus: 'demo_verified',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'org-inv-horizon',
      name: 'Horizon Growth Capital',
      accountType: 'investor',
      country: 'Luxembourg',
      jurisdictionCode: 'LU',
      primaryCurrency: 'EUR',
      preferredLanguage: 'en',
      verificationStatus: 'demo_verified',
      savedOpportunityIds: ['INV-001'],
      mandate: {
        operatingMarkets: ['DACH', 'Western Europe'],
        financingProducts: ['equity', 'revenue_based'],
        minTicket: 250000,
        maxTicket: 2500000,
        ticketCurrency: 'EUR',
        eligibleSectors: ['Manufacturing', 'Software'],
        acceptedCurrencies: ['EUR', 'CHF'],
        riskAppetite: 'growth',
        investorType: 'Growth Equity & Private Credit Fund',
        returnPreference: '15–22% target IRR',
        horizonYears: '4–7 years',
      },
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'org-partner-accountant',
      name: 'Fiduciaire Leman SA',
      accountType: 'partner',
      partnerSubcategory: 'chartered_accountant',
      country: 'Switzerland',
      jurisdictionCode: 'CH',
      primaryCurrency: 'CHF',
      preferredLanguage: 'fr',
      verificationStatus: 'demo_verified',
      certifiedReadinessPartner: false,
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  ];
  return base.map((o) => (overrides[o.id] ? { ...o, ...overrides[o.id] } : o));
}

function makeLoan(overrides: Partial<Loan> = {}): Loan {
  return {
    id: 'LN-2025-CH09',
    applicationId: 'FIN-2025-000088',
    decisionId: 'dec-2025-01',
    lenderOrgId: 'org-lender-helvetia',
    borrowerCompanyId: 'comp-alpine',
    borrowerName: 'Bern Precision Tools AG',
    country: 'Switzerland',
    principalAmount: 600000,
    outstandingPrincipal: 480000,
    currency: 'CHF',
    interestRatePct: 4.75,
    termMonths: 60,
    maturityDate: '2030-06-30',
    status: 'performing',
    covenantDscrMin: 1.2,
    latestDscr: 1.45,
    isDemoRecord: true,
    ...overrides,
  };
}

function makeAlert(overrides: Partial<PortfolioAlert> = {}): PortfolioAlert {
  return {
    id: 'al-1',
    organizationId: 'org-lender-helvetia',
    entityType: 'loan',
    entityId: 'LN-2025-CH09',
    entityName: 'Bern Precision Tools AG (LN-2025-CH09)',
    indicatorType: 'dscr_breach',
    severity: 'high_risk',
    currency: 'CHF',
    metricValueLabel: 'DSCR fell to 1.08x',
    thresholdLabel: 'Min DSCR 1.20x',
    triggerDataSummary: 'Q3 operating cash flow dipped due to delayed receivables.',
    assignedTo: 'Marc Zbinden',
    followUpTask: 'Request Q4 cash-flow bridge',
    reviewOutcome: 'Placed on watch',
    status: 'open',
    createdAt: '2026-03-04T11:30:00.000Z',
    notes: 'Follow up with CFO.',
    ...overrides,
  };
}

function makeInvestment(overrides: Partial<ScopedInvestment> = {}): ScopedInvestment {
  return {
    id: 'INV-001',
    applicationId: 'APP-INV-001',
    companyId: 'comp-alpine',
    organizationId: 'org-biz-alpine',
    instrumentType: 'equity',
    title: 'Alpine Robotics Series A Expansion',
    targetAmount: 2000000,
    minTicket: 250000,
    currency: 'EUR',
    sector: 'Manufacturing',
    country: 'Switzerland',
    jurisdictionCode: 'CH',
    horizonYears: 5,
    targetReturnRange: '18–24% illustrative IRR',
    stage: 'Growth',
    visibilityScope: 'selected_investors',
    accessGrantedForViewer: true,
    publicTeaser: {
      anonymizedLabel: 'DACH Industrial Robotics Leader',
      sector: 'Manufacturing',
      country: 'Switzerland',
      region: 'DACH',
      instrumentType: 'equity',
      ticketRangeLabel: 'EUR 250k – 2.0M',
      currency: 'EUR',
      summary: 'Automated manufacturing platform seeking expansion capital.',
    },
    diligenceChecklist: [
      { id: 'dd-1', label: 'Audited FY2025 Financial Statements', completed: true, notes: 'Verified by statutory auditor' },
      { id: 'dd-2', label: 'IP Ownership & Cap Table Review', completed: false, notes: 'Pending legal sign-off' },
    ],
    riskDisclosures: 'Illiquid private equity investment; capital at risk; no fixed repayment schedule.',
    isDemoRecord: true,
    ...overrides,
  };
}

function makeInterest(overrides: Partial<InvestmentInterest> = {}): InvestmentInterest {
  return {
    id: 'ii-1',
    opportunityId: 'INV-001',
    investorOrgId: 'org-inv-horizon',
    investorOrgName: 'Horizon Growth Capital',
    indicativeTicket: 500000,
    currency: 'EUR',
    pipelineStage: 'due_diligence',
    notes: 'Strong backlog and high gross margins.',
    isNonBinding: true,
    updatedAt: '2026-03-05T10:00:00.000Z',
    ...overrides,
  };
}

function makeRiskEval(overrides: Partial<RiskEvaluationRecord> = {}): RiskEvaluationRecord {
  return {
    id: 'reval-1',
    applicationId: 'FIN-2026-000145',
    companyId: 'comp-alpine',
    institutionOrgId: 'org-lender-helvetia',
    institutionOrgName: 'Helvetia Commercial Bank',
    institutionType: 'commercial_bank',
    companySize: 'small',
    methodologyProfileId: 'rmp-commercial-bank-v2',
    methodologyVersion: '2.0-demo-template',
    evaluatedBy: 'Marc Zbinden',
    evaluatedByRole: 'credit_analyst',
    evaluatedAt: '2026-03-05T12:00:00.000Z',
    overallScore: 76,
    riskClass: 'Moderate',
    recommendation: 'Approval subject to conditions',
    delegationLevel: 'regional_committee',
    manualReviewRequired: true,
    thresholdWarnings: ['Debt/EBITDA close to upper limit'],
    missingValues: ['Updated bank statements'],
    strengths: ['DSCR of 1.50x meets small threshold'],
    weaknesses: ['Customer concentration 35%'],
    breakdown: [
      {
        criterionKey: 'quantitative_ratios',
        label: 'Quantitative Financial Ratios Composite',
        category: 'quantitative',
        rawInputSummary: 'DSCR 1.50x · Eq/Assets 40.0%',
        criterionScore0to100: 78,
        weightPct: 40,
        weightedContribution: 31.2,
        impactDirection: 'positive',
        explanation: 'Size-based quantitative weighting',
      },
      {
        criterionKey: 'character',
        label: 'Character',
        category: 'qualitative',
        rawInputSummary: 'Analyst score 82/100',
        criterionScore0to100: 82,
        weightPct: 15,
        weightedContribution: 12.3,
        impactDirection: 'positive',
        explanation: '5C assessment',
      },
      {
        criterionKey: 'capacity',
        label: 'Capacity',
        category: 'qualitative',
        rawInputSummary: 'Not supplied',
        criterionScore0to100: null,
        weightPct: 12,
        weightedContribution: 0,
        impactDirection: 'missing',
        explanation: 'Pending input',
      },
    ],
    expectedLoss: {
      pdPct: 2.1,
      lgdPct: 35,
      eadAmount: 450000,
      currency: 'CHF',
      expectedLossAmount: 3308,
      isIllustrative: true,
    },
    analystComments: 'Solid Swiss precision SME with strong order book.',
    isIllustrativeDemo: true,
    ...overrides,
  };
}

function makeAdvisoryCase(overrides: Partial<FinancingAdvisoryCase> = {}): FinancingAdvisoryCase {
  const questionnaire = createDefaultQuestionnaire(makeCompany());
  const fy = makeBalancedFY();
  const assessment = buildAdvisoryAssessment(questionnaire, fy);
  return {
    id: 'ADV-2026-001',
    organizationId: 'org-biz-alpine',
    companyId: 'comp-alpine',
    status: 'advisor_requested',
    advisorStatus: 'pending_assignment',
    questionnaire,
    assessment,
    recommendations: [
      {
        id: 'rec-1',
        authorName: 'Luc Moreau',
        authorRole: 'accountant',
        title: 'Combine Equipment Finance & Cantonal Guarantee',
        body: 'Reduces required cash collateral while maintaining DSCR > 1.35x.',
        createdAt: '2026-03-04T09:00:00.000Z',
        status: 'reviewed',
      },
    ],
    nextSteps: buildDefaultAdvisoryNextSteps(true),
    documentRequests: [],
    communications: [
      {
        id: 'comm-1',
        senderName: 'Claire Keller',
        senderRole: 'business_owner',
        body: 'Please review our FY2025 spread before we approach lenders.',
        createdAt: '2026-03-04T10:00:00.000Z',
      },
    ],
    createdAt: '2026-03-03T10:00:00.000Z',
    updatedAt: '2026-03-04T10:00:00.000Z',
    ...overrides,
  };
}

function makeWorkspace(overrides: Partial<WorkspacePayload> = {}): WorkspacePayload {
  const actor = overrides.actor ?? {
    userId: 'usr-lender-helvetia',
    userName: 'Marc Zbinden',
    organizationId: 'org-lender-helvetia',
    accountType: 'lender' as AccountType,
    role: 'credit_analyst' as UserRole,
  };
  const defaultUser: User = {
    id: actor.userId,
    email: 'analyst@helvetia.example',
    fullName: actor.userName,
    accountType: actor.accountType,
    preferredLocale: 'en-CH',
    preferredTimeZone: 'Europe/Zurich',
    preferredDateFormat: 'YYYY-MM-DD',
    preferredCurrencyDisplay: 'CHF',
    emailVerified: true,
    status: 'active',
    aiCalibrationCompletedAt: '2026-02-01T10:00:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z',
  };
  return {
    actor,
    users: overrides.users ?? [defaultUser],
    organizations: overrides.organizations ?? makeOrganizations(),
    memberships: [
      {
        id: 'mem-1',
        userId: actor.userId,
        organizationId: actor.organizationId,
        role: actor.role,
        isPrimary: true,
      },
    ],
    collaboratorAuthorizations: [],
    companies: [makeCompany()],
    classificationRules: [],
    classificationHistory: [],
    financialYears: [makeBalancedFY()],
    strategicDiagnostics: [],
    businessPlans: [],
    applications: [makeApplication()],
    applicationParticipations: [
      {
        id: 'part-1',
        applicationId: 'FIN-2026-000145',
        bankOrgId: 'org-lender-helvetia',
        bankOrgName: 'Helvetia Commercial Bank',
        institutionType: 'commercial_bank',
        sharedAt: '2026-03-01T10:00:00.000Z',
        accessStatus: 'approved',
        reviewStatus: 'under_review',
        underwritingStatus: 'financial_analysis',
        assignedOfficerName: 'Marcus Vance',
        requestedDocumentIds: [],
        updatedAt: '2026-03-04T10:00:00.000Z',
      },
    ],
    products: makeProducts(),
    accessRequests: [],
    accessGrants: [],
    decisions: [],
    offers: [],
    loans: [makeLoan()],
    investments: [makeInvestment()],
    investmentInterests: [makeInterest()],
    investmentCommitments: [],
    financialStatements: [],
    financialMetrics: [
      {
        id: 'fm-alpine',
        companyId: 'comp-alpine',
        reportingPeriod: 'FY 2025',
        currency: 'CHF',
        revenue: 2400000,
        ebitda: 348000,
        ebitdaMarginPct: 14.5,
        currentRatio: 1.56,
        debtToEquity: 1.13,
        dscr: 1.5,
        operatingCashFlow: 290000,
        revenueGrowthPct: 9.2,
      },
    ],
    existingLoans: [],
    projections: [],
    sourcesUses: [
      {
        id: 'su-1',
        applicationId: 'FIN-2026-000145',
        currency: 'CHF',
        uses: [
          { id: 'u-1', label: 'CNC Cell', amount: 450000, evidenceAttached: true },
          { id: 'u-2', label: 'Installation', amount: 100000, evidenceAttached: false },
        ],
        sources: [
          { id: 's-1', label: 'Own Funds', amount: 100000, evidenceAttached: true },
          { id: 's-2', label: 'Equipment Loan', amount: 450000, evidenceAttached: true },
        ],
      },
    ],
    collaterals: [],
    documents: [
      {
        id: 'doc-fs-2025',
        applicationId: 'FIN-2026-000145',
        companyId: 'comp-alpine',
        organizationId: 'org-biz-alpine',
        filename: 'Alpine_FY2025_Statements.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 120400,
        category: 'Financial',
        reportingPeriod: 'FY 2025',
        currency: 'CHF',
        status: 'validated',
        version: 1,
        checksum: 'sha256-abc123',
        isDuplicate: false,
        uploadedAt: '2026-02-20T10:00:00.000Z',
        uploadedBy: 'Claire Keller',
        linkedRequestIds: ['FIN-2026-000145'],
        sharedWithOrgIds: ['org-lender-helvetia'],
        balanceSheetCheckNote: 'Assets = Equity + Liabilities balanced (0 CHF diff).',
        reviewNotes: 'Audited by external statutory auditor.',
        extractedCandidates: [
          {
            id: 'cand-rev',
            fieldKey: 'revenue',
            label: 'Annual Revenue',
            value: 2400000,
            currency: 'CHF',
            reportingPeriod: 'FY 2025',
            sourceFilename: 'Alpine_FY2025_Statements.pdf',
            sourceLocation: 'Page 2 · P&L',
            confidence: 0.96,
            reviewStatus: 'pending_review',
          },
          {
            id: 'cand-null',
            fieldKey: 'cfads',
            label: 'CFADS',
            value: null,
            currency: null,
            reportingPeriod: null,
            sourceFilename: 'Alpine_FY2025_Statements.pdf',
            sourceLocation: 'Page 4 · Cash Flow',
            confidence: 0.42,
            reviewStatus: 'edited',
            analystOverrideReason: 'Verified from cash flow footnote 3',
          },
          {
            id: 'cand-str',
            fieldKey: 'auditorName',
            label: 'Statutory Auditor',
            value: 'Helvetia Audit AG',
            currency: null,
            reportingPeriod: 'FY 2025',
            sourceFilename: 'Alpine_FY2025_Statements.pdf',
            sourceLocation: 'Page 1 · Cover',
            confidence: 0.91,
            reviewStatus: 'validated',
          },
          {
            id: 'cand-rej',
            fieldKey: 'ebitda_adj',
            label: 'Adjusted EBITDA Claim',
            value: 520000,
            currency: 'CHF',
            reportingPeriod: 'FY 2025',
            sourceFilename: 'Alpine_FY2025_Statements.pdf',
            sourceLocation: 'Page 8 · Management Note',
            confidence: 0.55,
            reviewStatus: 'rejected',
          },
        ],
      },
    ],
    documentRequirementRules: [],
    validationEvents: [],
    lenderInternalNotes: [],
    contactInquiries: [],
    auditLogs: [],
    featureSnapshots: [],
    modelVersions: [
      {
        id: 'mv-1',
        name: 'Demo Rules Heuristic',
        type: 'demo_rule_heuristic',
        version: 'demo-rules-1.2',
        status: 'not_trained_ml_placeholder',
        governanceNote: 'Not trained on historical defaults.',
      },
    ],
    predictions: [],
    riskMethodologyProfiles: createDefaultRiskProfiles(),
    riskEvaluations: [],
    creditBureauReports: [],
    portfolioAlerts: [makeAlert()],
    messages: [],
    notifications: [],
    currencies: [
      {
        code: 'CHF',
        name: 'Swiss Franc',
        symbol: 'CHF',
        decimals: 2,
        illustrativeUsdRate: 1.12,
        rateSourceLabel: 'Demo',
        rateTimestamp: '2026-11-16T08:00:00Z',
      },
      {
        code: 'EUR',
        name: 'Euro',
        symbol: '€',
        decimals: 2,
        illustrativeUsdRate: 1.08,
        rateSourceLabel: 'Demo',
        rateTimestamp: '2026-11-16T08:00:00Z',
      },
      {
        code: 'USD',
        name: 'US Dollar',
        symbol: '$',
        decimals: 2,
        illustrativeUsdRate: 1.0,
        rateSourceLabel: 'Demo',
        rateTimestamp: '2026-11-16T08:00:00Z',
      },
      {
        code: 'GBP',
        name: 'British Pound',
        symbol: '£',
        decimals: 2,
        illustrativeUsdRate: 1.28,
        rateSourceLabel: 'Demo',
        rateTimestamp: '2026-11-16T08:00:00Z',
      },
    ],
    jurisdictions: [
      {
        code: 'CH',
        countryName: 'Switzerland',
        region: 'DACH',
        defaultCurrency: 'CHF',
        registrationIdLabel: 'UID',
        registrationIdPatternHint: 'CHE-000.000.000',
        taxIdLabel: 'MWST',
        taxIdPatternHint: 'CHE-000.000.000 MWST',
        regulatoryContextSummary: 'Swiss FINMA / CO context.',
        consentNoticeTemplate: 'Consent required.',
        requiredBaselineDocuments: ['Balance Sheet'],
        dataResidencyNote: 'Switzerland',
      },
    ],
    earlyWarningThresholds: {
      minDscr: 1.2,
      minCurrentRatio: 1.1,
      maxDebtToEquity: 3.0,
      revenueDeclinePctTrigger: 15,
      overdueDaysTrigger: 30,
    },
    investmentProjects: [],
    expansionEnquiries: [],
    expansionOverrides: {},
    guaranteeApplications: [],
    guaranteeApplicationDocuments: [],
    guaranteeApplicationEvents: [],
    bankGuaranteeReviews: [],
    eligibilityAssessments: [],
    guaranteeConfig: {
      staleThresholdDays: 90,
      startupMaxAgeYears: 3,
      euSmeRules: {
        microMaxEmployees: 9,
        microMaxTurnoverEur: 2000000,
        microMaxBalanceEur: 2000000,
        smallMaxEmployees: 49,
        smallMaxTurnoverEur: 10000000,
        smallMaxBalanceEur: 10000000,
        mediumMaxEmployees: 249,
        mediumMaxTurnoverEur: 50000000,
        mediumMaxBalanceEur: 43000000,
      },
      swissCantonToInstitution: {},
    },
    advisoryCases: [],
    ...overrides,
  };
}

type FetchHandler = (url: string, init?: RequestInit) => Response | undefined | Promise<Response | undefined>;

function installMockFetch(workspaceRef: { current: WorkspacePayload }, customHandler?: FetchHandler) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const url = rawUrl.replace(/^https?:\/\/[^/]+/, '');

    if (customHandler) {
      const custom = await customHandler(url, init);
      if (custom) return custom;
    }

    if (url === '/api/public/meta') {
      return makeJsonResponse({
        currencies: workspaceRef.current.currencies,
        jurisdictions: workspaceRef.current.jurisdictions,
        products: workspaceRef.current.products,
      });
    }
    if (url === '/api/workspace') {
      return makeJsonResponse(workspaceRef.current);
    }
    if (url.endsWith('/download')) {
      return new Response(new Blob(['pdf-content'], { type: 'application/pdf' }), {
        status: 200,
        headers: { 'Content-Type': 'application/pdf' },
      });
    }
    if (url === '/api/documents/upload') {
      return makeJsonResponse({
        document: {
          id: 'doc-uploaded-1',
          filename: 'Uploaded_Statement.pdf',
          extractedCandidates: [],
        },
      });
    }
    return makeJsonResponse({ ok: true });
  });
}

const WorkspaceReadyGate: React.FC<{ waitForLoaded: boolean; children: React.ReactNode }> = ({
  waitForLoaded,
  children,
}) => {
  const { loading, workspace } = useWorkspace();
  if (waitForLoaded && (loading || !workspace)) {
    return <div data-testid="workspace-loading">loading</div>;
  }
  return <>{children}</>;
};

async function renderRoutedPage(
  element: React.ReactElement,
  options: {
    route: string;
    pathPattern: string;
    workspace: WorkspacePayload;
    session?: DemoSession | null;
    lang?: 'en' | 'fr';
    customHandler?: FetchHandler;
    extraRoutes?: { path: string; element: React.ReactElement }[];
  }
) {
  const workspaceRef = { current: options.workspace };
  const fetchSpy = installMockFetch(workspaceRef, options.customHandler);
  const effectiveSession = options.session === undefined ? PRESET_SESSIONS.lenderHelvetia : options.session;
  const effectiveLang = options.lang ?? 'en';
  setTestSession(effectiveSession, effectiveLang, true);
  window.localStorage.setItem('gbfp_module_lang_v1', effectiveLang);

  const utils = render(
    <LanguageProvider>
      <WorkspaceProvider>
        <WorkflowCurrencyProvider>
          <MemoryRouter initialEntries={[options.route]}>
            <GuideProvider>
              <GuidedQuestionnaire />
              <LocationProbe />
              <WorkspaceReadyGate waitForLoaded={Boolean(effectiveSession)}>
                <Routes>
                  <Route path={options.pathPattern} element={element} />
                  {(options.extraRoutes ?? []).map((r) => (
                    <Route key={r.path} path={r.path} element={r.element} />
                  ))}
                  <Route path="*" element={<DestinationStub />} />
                </Routes>
              </WorkspaceReadyGate>
            </GuideProvider>
          </MemoryRouter>
        </WorkflowCurrencyProvider>
      </WorkspaceProvider>
    </LanguageProvider>
  );

  await waitFor(() => {
    if (effectiveSession) {
      expect(fetchSpy).toHaveBeenCalledWith('/api/workspace', expect.anything());
    } else {
      expect(fetchSpy).toHaveBeenCalledWith('/api/public/meta');
    }
  });
  await waitFor(() => {
    expect(utils.queryByTestId('workspace-loading')).not.toBeInTheDocument();
    expect(utils.container.querySelector('main, h1')).toBeTruthy();
  });

  return { ...utils, workspaceRef, fetchSpy };
}

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
  window.sessionStorage.clear();
});

// ===========================================================================
// 1. LENDER DASHBOARD (src/pages/lender/LenderDashboard.tsx)
// ===========================================================================
describe('LenderDashboard', () => {
  it('renders KPIs, pipeline stages, work queue, risk scores, fallback labels, and alerts strip (EN)', async () => {
    const app1 = makeApplication({ id: 'FIN-1', status: 'new', assignedOfficerName: undefined });
    const app2 = makeApplication({
      id: 'FIN-2',
      companyId: 'comp-missing',
      status: 'offers_received',
      assignedOfficerName: 'Fallback Officer',
      publicTeaser: {
        ...makeApplication().publicTeaser,
        anonymizedLabel: 'Anonymous Industrial',
        companySize: 'unknown_sz' as Company['companySize'],
      },
    });
    const app3 = makeApplication({
      id: 'FIN-3',
      status: 'documents_requested',
      assignedOfficerName: undefined,
    });
    const appDenied = makeApplication({ id: 'FIN-DENIED', accessGrantedForViewer: false });

    const ws = makeWorkspace({
      actor: {
        userId: 'usr-risk',
        userName: 'Risk Officer',
        organizationId: 'org-lender-helvetia',
        accountType: 'lender',
        role: 'risk_officer',
      },
      applications: [app1, app2, app3, appDenied],
      applicationParticipations: [
        {
          id: 'p-1',
          applicationId: 'FIN-1',
          bankOrgId: 'org-lender-helvetia',
          bankOrgName: 'Helvetia Commercial Bank',
          institutionType: 'commercial_bank',
          sharedAt: '2026-03-01T00:00:00Z',
          accessStatus: 'approved',
          reviewStatus: 'under_review',
          underwritingStatus: 'financial_analysis',
          assignedOfficerName: 'Marc Zbinden',
          requestedDocumentIds: [],
          updatedAt: '2026-03-02T00:00:00Z',
        },
        {
          id: 'p-2',
          applicationId: 'FIN-2',
          bankOrgId: 'org-lender-helvetia',
          bankOrgName: 'Helvetia Commercial Bank',
          institutionType: 'commercial_bank',
          sharedAt: '2026-03-01T00:00:00Z',
          accessStatus: 'approved',
          reviewStatus: 'awaiting_decision' as unknown as 'under_review',
          requestedDocumentIds: [],
          updatedAt: '2026-03-02T00:00:00Z',
        },
      ],
      riskEvaluations: [
        makeRiskEval({ applicationId: 'FIN-1', overallScore: 81, riskClass: 'Low' }),
        makeRiskEval({ id: 'reval-null', applicationId: 'FIN-2', overallScore: null, riskClass: 'Informational Only' }),
      ],
      portfolioAlerts: [
        makeAlert({ id: 'al-open', status: 'open' }),
        makeAlert({ id: 'al-closed', status: 'resolved' }),
      ],
    });

    await renderRoutedPage(<LenderDashboard />, {
      route: '/lender',
      pathPattern: '/lender',
      workspace: ws,
      session: { userId: 'usr-risk', orgId: 'org-lender-helvetia', role: 'risk_officer' },
    });

    expect(screen.getByText('Institution Underwriting Workspace')).toBeInTheDocument();
    expect(screen.getByText('Methodology Config')).toBeInTheDocument();
    expect(screen.getByText('81/100')).toBeInTheDocument();
    expect(screen.getByText('Data Feed')).toBeInTheDocument();
    expect(screen.getByText('Not evaluated')).toBeInTheDocument();
    expect(screen.getByText('Anonymous Industrial')).toBeInTheDocument();
    expect(screen.getByText('Fallback Officer')).toBeInTheDocument();
    expect(screen.getByText('Unassigned')).toBeInTheDocument();
    expect(screen.getByText(/Early-Warning Portfolio Alert/i)).toBeInTheDocument();
    expect(screen.queryByText('FIN-DENIED')).not.toBeInTheDocument();
  });

  it('handles empty queue, FR translations, unknown institutionType/size fallbacks, and null workspace', async () => {
    const wsFr = makeWorkspace({
      actor: {
        userId: 'usr-inst-admin',
        userName: 'Claire Dubois',
        organizationId: 'org-lender-helvetia',
        accountType: 'lender',
        role: 'institution_admin',
      },
      organizations: makeOrganizations({
        'org-lender-helvetia': {
          institutionType: 'unknown_inst' as InstitutionType,
        },
      }),
      applications: [
        makeApplication({
          id: 'FIN-FR-1',
          companyId: 'comp-unknown-sz',
        }),
      ],
      companies: [
        makeCompany({
          id: 'comp-unknown-sz',
          companySize: 'mystery_tier' as Company['companySize'],
        }),
      ],
      portfolioAlerts: [],
    });

    await renderRoutedPage(<LenderDashboard />, {
      route: '/lender',
      pathPattern: '/lender',
      workspace: wsFr,
      session: { userId: 'usr-inst-admin', orgId: 'org-lender-helvetia', role: 'institution_admin' },
      lang: 'fr',
    });

    expect(screen.getByText(/Espace d’instruction & octroi/i)).toBeInTheDocument();
    expect(screen.getByText('Méthodologie')).toBeInTheDocument();
    expect(screen.queryByText(/Alerte précoce portefeuille/i)).not.toBeInTheDocument();

    // Also render with standard commercial_bank in FR + empty queue + credit_analyst (no methodology link)
    const wsEmpty = makeWorkspace({
      organizations: makeOrganizations({
        'org-lender-helvetia': { institutionType: 'commercial_bank' },
      }),
      applications: [],
      portfolioAlerts: [],
    });
    const { unmount } = await renderRoutedPage(<LenderDashboard />, {
      route: '/lender',
      pathPattern: '/lender',
      workspace: wsEmpty,
      session: PRESET_SESSIONS.lenderHelvetia,
      lang: 'fr',
    });
    expect(screen.getAllByText(/Aucune demande directe ou autorisée/i).length).toBeGreaterThan(0);
    unmount();

    // Null workspace (signed-out fallback branches)
    await renderRoutedPage(<LenderDashboard />, {
      route: '/lender',
      pathPattern: '/lender',
      workspace: makeWorkspace(),
      session: null,
      lang: 'en',
    });
    expect(screen.getAllByText('Financial Institution').length).toBeGreaterThan(0);
  });

  it('grants Methodology Config link to operations_admin and handles missing institutionType', async () => {
    const wsOps = makeWorkspace({
      actor: {
        userId: 'usr-ops',
        userName: 'Ops Admin',
        organizationId: 'org-lender-helvetia',
        accountType: 'lender',
        role: 'operations_admin',
      },
      organizations: makeOrganizations({
        'org-lender-helvetia': { institutionType: undefined, name: '' },
      }),
      applications: [],
      portfolioAlerts: [],
    });

    await renderRoutedPage(<LenderDashboard />, {
      route: '/lender',
      pathPattern: '/lender',
      workspace: wsOps,
      session: { userId: 'usr-ops', orgId: 'org-lender-helvetia', role: 'operations_admin' },
    });

    expect(screen.getByText('Methodology Config')).toBeInTheDocument();
    expect(screen.getAllByText(/your institution/i).length).toBeGreaterThan(0);
  });
});

// ===========================================================================
// 2. LENDER APPLICATIONS INBOX (src/pages/lender/LenderApplicationsInbox.tsx)
// ===========================================================================
describe('LenderApplicationsInbox', () => {
  it('filters, sorts, assigns officers, updates statuses, requests documents, and handles API errors', async () => {
    const patchCalls: { url: string; body: Record<string, unknown> }[] = [];
    let failNext = false;

    const appA = makeApplication({
      id: 'FIN-A',
      companyId: 'comp-alpine',
      amount: 450000,
      currency: 'CHF',
      operatingCountry: 'Switzerland',
      financingType: 'equipment_finance',
      purpose: 'CNC Automation',
      priority: 'priority',
      status: 'new',
      assignedOfficerName: 'Marcus Vance',
      updatedAt: '2026-03-05T14:00:00.000Z',
    });
    const appB = makeApplication({
      id: 'FIN-B',
      companyId: 'comp-missing',
      amount: 120000,
      currency: 'EUR',
      operatingCountry: 'France',
      financingType: 'credit_line',
      purpose: 'Seasonal inventory bridge',
      priority: 'standard',
      status: 'documents_requested',
      assignedOfficerName: undefined,
      publicTeaser: {
        ...makeApplication().publicTeaser,
        sector: 'Retail',
        anonymizedLabel: 'French Retail SME',
      },
      updatedAt: '2026-03-06T14:00:00.000Z',
    });
    const appD = makeApplication({
      id: 'FIN-D',
      companyId: 'comp-missing-2',
      amount: 250000,
      currency: 'CHF',
      operatingCountry: 'CH',
      financingType: 'equipment_finance',
      purpose: 'Machine tool upgrade',
      priority: 'standard',
      status: 'new',
      assignedOfficerName: 'Marcus Vance',
      publicTeaser: {
        ...makeApplication().publicTeaser,
        sector: 'Manufacturing',
        anonymizedLabel: 'Swiss Equipment SME',
      },
      updatedAt: '2026-03-03T14:00:00.000Z',
    });
    const appC = makeApplication({
      id: 'FIN-C',
      companyId: 'comp-alpine',
      amount: 900000,
      currency: 'USD',
      operatingCountry: 'United States',
      financingType: 'debt_loan',
      purpose: 'Plant expansion',
      priority: 'priority',
      status: 'under_review',
      assignedOfficerName: 'Claire Dubois',
      publicTeaser: {
        ...makeApplication().publicTeaser,
        sector: 'Logistics',
      },
      updatedAt: '2026-03-04T14:00:00.000Z',
    });

    const ws = makeWorkspace({
      applications: [appA, appB, appC, appD],
      applicationParticipations: [
        {
          id: 'p-a',
          applicationId: 'FIN-A',
          bankOrgId: 'org-lender-helvetia',
          bankOrgName: 'Helvetia Commercial Bank',
          institutionType: 'commercial_bank',
          sharedAt: '2026-03-01T00:00:00Z',
          accessStatus: 'approved',
          reviewStatus: 'under_review',
          underwritingStatus: 'financial_analysis',
          assignedOfficerName: 'Marcus Vance',
          requestedDocumentIds: [],
          updatedAt: '2026-03-02T00:00:00Z',
        },
        {
          id: 'p-b',
          applicationId: 'FIN-B',
          bankOrgId: 'org-lender-helvetia',
          bankOrgName: 'Helvetia Commercial Bank',
          institutionType: 'commercial_bank',
          sharedAt: '2026-03-01T00:00:00Z',
          accessStatus: 'approved',
          reviewStatus: 'documents_requested',
          requestedDocumentIds: [],
          updatedAt: '2026-03-02T00:00:00Z',
        },
      ],
    });

    await renderRoutedPage(<LenderApplicationsInbox />, {
      route: '/lender/applications?filter=waiting-for-review',
      pathPattern: '/lender/applications',
      workspace: ws,
      customHandler: async (url, init) => {
        if (init?.method === 'PATCH' || init?.method === 'POST') {
          if (failNext) {
            failNext = false;
            return makeJsonResponse({ error: 'Simulated inbox failure' }, 500);
          }
          patchCalls.push({ url, body: JSON.parse(String(init.body || '{}')) });
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    // Waiting-for-review active filter banner shown; FIN-B (documents_requested) filtered out
    expect(screen.getByText(/Active filter: Applications waiting for bank review/i)).toBeInTheDocument();
    expect(screen.getByText('FIN-A')).toBeInTheDocument();
    expect(screen.queryByText('FIN-B')).not.toBeInTheDocument();

    // Clear queue filter
    fireEvent.click(screen.getByRole('button', { name: /Show all applications/i }));
    await waitFor(() => {
      expect(screen.getByText('FIN-B')).toBeInTheDocument();
    });
    expect(screen.getByText('French Retail SME')).toBeInTheDocument();
    expect(screen.getAllByText(/Matches product:/i).length).toBeGreaterThan(0);

    // Search filter (match by company, ID, purpose, and no-match)
    const searchInput = screen.getByPlaceholderText(/Search company, ID, or purpose/i);
    fireEvent.change(searchInput, { target: { value: 'Seasonal' } });
    expect(screen.getByText('FIN-B')).toBeInTheDocument();
    expect(screen.queryByText('FIN-A')).not.toBeInTheDocument();
    fireEvent.change(searchInput, { target: { value: 'NO_SUCH_CASE' } });
    expect(screen.queryByText('FIN-B')).not.toBeInTheDocument();
    fireEvent.change(searchInput, { target: { value: '' } });

    // Dropdown filters: status, currency, sort, country, sector, type, officer, min/max
    const selects = screen.getAllByRole('combobox');
    // Top row: status, currency, sort; second row: country, sector, type, officer
    fireEvent.change(selects[0], { target: { value: 'financial_analysis' } });
    expect(screen.getByText('FIN-A')).toBeInTheDocument();
    expect(screen.queryByText('FIN-B')).not.toBeInTheDocument();
    fireEvent.change(selects[0], { target: { value: 'All' } });

    fireEvent.change(selects[1], { target: { value: 'EUR' } });
    expect(screen.getByText('FIN-B')).toBeInTheDocument();
    expect(screen.queryByText('FIN-A')).not.toBeInTheDocument();
    fireEvent.change(selects[1], { target: { value: 'All' } });

    // Sort: priority (ties & priority vs standard) then amount_illustrative_usd
    fireEvent.change(selects[2], { target: { value: 'priority' } });
    fireEvent.change(selects[2], { target: { value: 'amount_illustrative_usd' } });
    expect(screen.getByText(/Cross-Currency Sort Active/i)).toBeInTheDocument();
    fireEvent.change(selects[2], { target: { value: 'newest' } });

    fireEvent.change(selects[3], { target: { value: 'France' } });
    expect(screen.getByText('FIN-B')).toBeInTheDocument();
    fireEvent.change(selects[3], { target: { value: 'All' } });

    fireEvent.change(selects[4], { target: { value: 'Retail' } });
    expect(screen.getByText('FIN-B')).toBeInTheDocument();
    fireEvent.change(selects[4], { target: { value: 'All' } });

    fireEvent.change(selects[5], { target: { value: 'credit_line' } });
    expect(screen.getByText('FIN-B')).toBeInTheDocument();
    fireEvent.change(selects[5], { target: { value: 'All' } });

    fireEvent.change(selects[6], { target: { value: 'Unassigned' } });
    expect(screen.getByText('FIN-B')).toBeInTheDocument();
    fireEvent.change(selects[6], { target: { value: 'All' } });

    const minInput = screen.getByPlaceholderText('Min amt');
    const maxInput = screen.getByPlaceholderText('Max amt');
    fireEvent.change(minInput, { target: { value: '200000' } });
    expect(screen.queryByText('FIN-B')).not.toBeInTheDocument();
    fireEvent.change(maxInput, { target: { value: '500000' } });
    expect(screen.getByText('FIN-A')).toBeInTheDocument();
    expect(screen.queryByText('FIN-C')).not.toBeInTheDocument();
    fireEvent.change(minInput, { target: { value: '' } });
    fireEvent.change(maxInput, { target: { value: '' } });

    // Status change (success & error)
    const statusSelectA = screen.getByLabelText('Change status for FIN-A');
    fireEvent.change(statusSelectA, { target: { value: 'under_review' } });
    await waitFor(() => expect(patchCalls.some((c) => c.url === '/api/applications/FIN-A')).toBe(true));

    failNext = true;
    fireEvent.change(statusSelectA, { target: { value: 'awaiting_decision' } });
    await waitFor(() => expect(screen.getByText('Simulated inbox failure')).toBeInTheDocument());

    // Officer assignment (named, Unassigned, and error)
    const officerSelectA = screen.getByLabelText('Assign officer for FIN-A');
    fireEvent.change(officerSelectA, { target: { value: 'Claire Dubois' } });
    await waitFor(() => expect(patchCalls.some((c) => c.body.assignedOfficerName === 'Claire Dubois')).toBe(true));

    fireEvent.change(officerSelectA, { target: { value: 'Unassigned' } });
    await waitFor(() => expect(patchCalls.some((c) => c.body.assignedOfficerName === '')).toBe(true));

    failNext = true;
    fireEvent.change(officerSelectA, { target: { value: 'Marcus Vance' } });
    await waitFor(() => expect(screen.getAllByText('Simulated inbox failure').length).toBeGreaterThan(0));

    // Request documents modal: open, edit fields, cancel, reopen, fail, then succeed
    const reqBtns = screen.getAllByRole('button', { name: 'Request docs' });
    fireEvent.click(reqBtns[0]);
    const dialog = screen.getByRole('dialog');
    const inputs = within(dialog).getAllByRole('textbox');
    fireEvent.change(inputs[0], { target: { value: 'Tax_Return_2025.pdf' } });
    fireEvent.change(inputs[1], { target: { value: 'Financial' } });
    fireEvent.change(inputs[2], { target: { value: 'Needed for IC pack.' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(reqBtns[0]);
    failNext = true;
    fireEvent.click(screen.getByRole('button', { name: 'Send document request' }));
    await waitFor(() => expect(screen.getAllByText('Simulated inbox failure').length).toBeGreaterThan(0));

    fireEvent.click(screen.getByRole('button', { name: 'Send document request' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('handles waiting-for-company filter, custom queue filter, FR mode, and null workspace', async () => {
    const ws = makeWorkspace({
      applications: [
        makeApplication({ id: 'FIN-WAIT', status: 'documents_requested' }),
        makeApplication({ id: 'FIN-NEW', status: 'new' }),
      ],
      applicationParticipations: [],
    });

    const { unmount } = await renderRoutedPage(<LenderApplicationsInbox />, {
      route: '/lender/applications?filter=waiting-for-company',
      pathPattern: '/lender/applications',
      workspace: ws,
      lang: 'fr',
    });
    expect(screen.getByText(/En attente de réponse ou pièces de l’entreprise/i)).toBeInTheDocument();
    expect(screen.getByText('FIN-WAIT')).toBeInTheDocument();
    expect(screen.queryByText('FIN-NEW')).not.toBeInTheDocument();

    // Assign Unassigned in FR to exercise French ternary
    fireEvent.change(screen.getByLabelText(/Assigner un analyste à FIN-WAIT/i), { target: { value: 'Unassigned' } });
    await waitFor(() => expect(screen.getByText(/assigné à Non assigné/i)).toBeInTheDocument());
    unmount();

    // Custom filter + null workspace
    const { unmount: unmount2 } = await renderRoutedPage(<LenderApplicationsInbox />, {
      route: '/lender/applications?filter=custom-queue',
      pathPattern: '/lender/applications',
      workspace: ws,
      session: null,
    });
    expect(screen.getByText(/Active filter: custom-queue/i)).toBeInTheDocument();
    unmount2();

    // Missing products array (workspace.products undefined)
    await renderRoutedPage(<LenderApplicationsInbox />, {
      route: '/lender/applications',
      pathPattern: '/lender/applications',
      workspace: makeWorkspace({ products: undefined as unknown as FinancingProduct[] }),
    });
    expect(screen.getByText('FIN-2026-000145')).toBeInTheDocument();
  });
});

// ===========================================================================
// 3. LENDER OPPORTUNITIES (src/pages/lender/LenderOpportunities.tsx)
// ===========================================================================
describe('LenderOpportunities', () => {
  it('filters marketplace listings, toggles saved shortlist, and submits/cancels access requests', async () => {
    let savedState = false;
    let failNext = false;

    const appGranted = makeApplication({
      id: 'APP-G',
      companyId: 'comp-alpine',
      accessGrantedForViewer: true,
      publicTeaser: {
        ...makeApplication().publicTeaser,
        country: 'Switzerland',
        sector: 'Manufacturing',
        currency: 'CHF',
        financingType: 'equipment_finance',
      },
    });
    const appGrantedNoComp = makeApplication({
      id: 'APP-G2',
      companyId: 'comp-unknown',
      accessGrantedForViewer: true,
      publicTeaser: {
        ...makeApplication().publicTeaser,
        anonymizedLabel: 'Anonymous Granted Co',
        country: 'Germany',
        sector: 'Energy',
        currency: 'EUR',
        financingType: 'debt_loan',
      },
    });
    const appPending = makeApplication({
      id: 'APP-PEND',
      accessGrantedForViewer: false,
      publicTeaser: {
        ...makeApplication().publicTeaser,
        anonymizedLabel: 'Pending Teaser Co',
        country: 'France',
        sector: 'Logistics',
        currency: 'EUR',
        financingType: 'credit_line',
      },
    });
    const appLocked = makeApplication({
      id: 'APP-LOCK',
      accessGrantedForViewer: false,
      publicTeaser: {
        ...makeApplication().publicTeaser,
        anonymizedLabel: 'Locked Teaser Co',
        country: 'United Kingdom',
        sector: 'Software',
        currency: 'GBP',
        financingType: 'factoring',
      },
    });

    const ws = makeWorkspace({
      organizations: makeOrganizations({
        'org-lender-helvetia': { savedOpportunityIds: ['APP-G'] },
      }),
      applications: [appGranted, appGrantedNoComp, appPending, appLocked],
      accessRequests: [
        {
          id: 'ar-1',
          applicationId: 'APP-PEND',
          requesterOrgId: 'org-lender-helvetia',
          requesterOrgName: 'Helvetia Commercial Bank',
          requesterAccountType: 'lender',
          requestedCategories: ['Financial Statements'],
          purpose: 'Review',
          message: 'Please grant',
          status: 'pending',
          requestedAt: '2026-03-01T10:00:00Z',
        },
      ],
    });

    await renderRoutedPage(<LenderOpportunities />, {
      route: '/lender/opportunities',
      pathPattern: '/lender/opportunities',
      workspace: ws,
      customHandler: async (url, init) => {
        if (url === '/api/opportunities/save') {
          if (failNext) {
            failNext = false;
            return makeJsonResponse({ error: 'Save failed' }, 500);
          }
          savedState = !savedState;
          return makeJsonResponse({ saved: savedState });
        }
        if (url === '/api/access-requests' && init?.method === 'POST') {
          if (failNext) {
            failNext = false;
            return makeJsonResponse({ error: 'Access request failed' }, 400);
          }
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    expect(screen.getByText('Alpine Manufacturing AG')).toBeInTheDocument();
    expect(screen.getByText('Anonymous Granted Co')).toBeInTheDocument();
    expect(screen.getByText('Pending Teaser Co')).toBeInTheDocument();
    expect(screen.getByText('Access request pending')).toBeInTheDocument();
    expect(screen.getByText('Locked Teaser Co')).toBeInTheDocument();

    // Filter controls + Saved only + Reset
    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: 'factoring' } });
    expect(screen.getByText('Locked Teaser Co')).toBeInTheDocument();
    expect(screen.queryByText('Alpine Manufacturing AG')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));

    fireEvent.change(selects[1], { target: { value: 'Energy' } });
    expect(screen.getByText('Anonymous Granted Co')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));

    fireEvent.change(selects[2], { target: { value: 'France' } });
    expect(screen.getByText('Pending Teaser Co')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));

    fireEvent.change(selects[3], { target: { value: 'GBP' } });
    expect(screen.getByText('Locked Teaser Co')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));

    fireEvent.click(screen.getByRole('button', { name: /Saved \(1\)/i }));
    expect(screen.getByText('Alpine Manufacturing AG')).toBeInTheDocument();
    expect(screen.queryByText('Locked Teaser Co')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Saved \(1\)/i }));

    // Toggle save: saved:true, saved:false, and error
    const unsaveBtn = screen.getByLabelText('Unsave opportunity');
    fireEvent.click(unsaveBtn);
    await waitFor(() => expect(screen.getByText(/Saved APP-G to your shortlist/i)).toBeInTheDocument());
    fireEvent.click(unsaveBtn);
    await waitFor(() => expect(screen.getByText(/Removed APP-G from saved opportunities/i)).toBeInTheDocument());
    failNext = true;
    fireEvent.click(screen.getAllByLabelText('Save opportunity')[0]);
    await waitFor(() => expect(screen.getByText('Save failed')).toBeInTheDocument());

    // Open access request modal, toggle category chips (remove active + add inactive), edit inputs, cancel, error, succeed
    fireEvent.click(screen.getByRole('button', { name: /Request access/i }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Company Profile' })); // remove
    fireEvent.click(within(dialog).getByRole('button', { name: 'Collateral' })); // add
    const inputs = within(dialog).getAllByRole('textbox');
    fireEvent.change(inputs[0], { target: { value: 'Credit review' } });
    fireEvent.change(inputs[1], { target: { value: 'Need financials.' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Request access/i }));
    failNext = true;
    fireEvent.click(screen.getByRole('button', { name: 'Send request' }));
    await waitFor(() => expect(screen.getByText('Access request failed')).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: 'Send request' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('handles FR mode and null workspace', async () => {
    await renderRoutedPage(<LenderOpportunities />, {
      route: '/lender/opportunities',
      pathPattern: '/lender/opportunities',
      workspace: makeWorkspace(),
      session: null,
      lang: 'fr',
    });
    expect(screen.getByText('Place de marché')).toBeInTheDocument();
  });
});

// ===========================================================================
// 4. LENDER PORTFOLIO (src/pages/lender/LenderPortfolio.tsx)
// ===========================================================================
describe('LenderPortfolio', () => {
  it('groups loans strictly by currency, manages alert triage modal, status buttons, and creates new alerts', async () => {
    let failNext = false;
    const apiCalls: { url: string; method?: string; body?: Record<string, unknown> }[] = [];

    const ws = makeWorkspace({
      loans: [
        makeLoan({ id: 'LN-1', currency: 'CHF', principalAmount: 600000, outstandingPrincipal: 480000, latestDscr: 1.45, covenantDscrMin: 1.2 }),
        makeLoan({ id: 'LN-2', borrowerName: 'Zurich MedTech AG', currency: 'CHF', principalAmount: 300000, outstandingPrincipal: 220000, latestDscr: 1.05, covenantDscrMin: 1.2 }),
        makeLoan({ id: 'LN-3', borrowerName: 'Lyon Logistics SAS', currency: 'EUR', principalAmount: 400000, outstandingPrincipal: 350000, latestDscr: 1.35, covenantDscrMin: 1.15 }),
      ],
      portfolioAlerts: [
        makeAlert({ id: 'al-open', status: 'open', severity: 'high_risk' }),
        makeAlert({
          id: 'al-rev',
          status: 'reviewed',
          severity: 'attention_required',
          indicatorType: 'revenue_decline',
          triggerDataSummary: undefined,
          assignedTo: undefined,
          followUpTask: undefined,
          reviewOutcome: undefined,
          notes: undefined,
        }),
        makeAlert({ id: 'al-res', status: 'resolved', severity: 'critical', indicatorType: 'overdue_installment' }),
        makeAlert({ id: 'al-high', status: 'open', severity: 'high', indicatorType: 'cash_deterioration' }),
      ],
    });

    await renderRoutedPage(<LenderPortfolio />, {
      route: '/lender/portfolio',
      pathPattern: '/lender/portfolio',
      workspace: ws,
      customHandler: async (url, init) => {
        if (url.startsWith('/api/portfolio/alerts')) {
          if (failNext) {
            failNext = false;
            return makeJsonResponse({ error: 'Portfolio API error' }, 500);
          }
          apiCalls.push({ url, method: init?.method, body: JSON.parse(String(init?.body || '{}')) });
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    expect(screen.getByText('Exposure (CHF)')).toBeInTheDocument();
    expect(screen.getByText('Exposure (EUR)')).toBeInTheDocument();
    expect(screen.getByText('2 loan(s)')).toBeInTheDocument();

    // Quick status actions: Mark reviewed & Resolve
    fireEvent.click(screen.getAllByRole('button', { name: 'Mark reviewed' })[0]);
    await waitFor(() => expect(apiCalls.some((c) => c.body?.status === 'reviewed')).toBe(true));
    fireEvent.click(screen.getAllByRole('button', { name: 'Resolve' })[0]);
    await waitFor(() => expect(apiCalls.some((c) => c.body?.status === 'resolved')).toBe(true));

    // Triage Edit modal: open on alert with missing fields -> Close, reopen -> edit all fields -> Cancel, reopen -> fail & succeed
    const triageBtns = screen.getAllByRole('button', { name: /Triage & Edit/i });
    fireEvent.click(triageBtns[1]); // al-rev with undefined optional fields
    let dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(triageBtns[0]);
    dialog = screen.getByRole('dialog');
    const selects = within(dialog).getAllByRole('combobox');
    const textboxes = within(dialog).getAllByRole('textbox');
    fireEvent.change(selects[0], { target: { value: 'reviewed' } });
    fireEvent.change(selects[1], { target: { value: 'critical' } });
    fireEvent.change(textboxes[0], { target: { value: 'Nadia Keller' } });
    fireEvent.change(textboxes[1], { target: { value: 'Site visit scheduled' } });
    fireEvent.change(textboxes[2], { target: { value: 'Waiver approved' } });
    fireEvent.change(textboxes[3], { target: { value: 'Updated notes' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    fireEvent.click(triageBtns[0]);
    failNext = true;
    fireEvent.click(screen.getByRole('button', { name: 'Save triage update' }));
    await waitFor(() => expect(screen.getByText('Portfolio API error')).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: 'Save triage update' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Create Alert modal (loans > 0): open, change all inputs, cancel, reopen & submit
    fireEvent.click(screen.getByRole('button', { name: /Create early-warning alert/i }));
    dialog = screen.getByRole('dialog');
    const createSelects = within(dialog).getAllByRole('combobox');
    const createInputs = within(dialog).getAllByRole('textbox');
    fireEvent.change(createSelects[0], { target: { value: 'LN-3' } });
    fireEvent.change(createSelects[1], { target: { value: 'debt_increase' } });
    fireEvent.change(createSelects[2], { target: { value: 'normal' } });
    fireEvent.change(createInputs[0], { target: { value: 'Leverage +1.5x' } });
    fireEvent.change(createInputs[1], { target: { value: 'Review debt schedule' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    fireEvent.click(screen.getByRole('button', { name: /Create early-warning alert/i }));
    dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getAllByRole('combobox')[0], { target: { value: 'LN-1' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Create alert' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('handles FR translations (including unmapped fallbacks), empty loans/alerts, missing thresholds, and create-alert validation', async () => {
    const wsFr = makeWorkspace({
      loans: [],
      earlyWarningThresholds: undefined as unknown as WorkspacePayload['earlyWarningThresholds'],
      portfolioAlerts: [
        makeAlert({
          id: 'al-fr-1',
          status: 'custom_status' as PortfolioAlert['status'],
          severity: 'custom_sev' as PortfolioAlert['severity'],
          indicatorType: 'sector_deterioration',
        }),
        makeAlert({
          id: 'al-fr-2',
          status: 'open',
          severity: 'attention_required',
          indicatorType: 'dscr_breach',
          assignedTo: undefined,
        }),
      ],
      users: [], // activeUser = null -> tests fallback '' in openTriageModal
    });

    const { unmount } = await renderRoutedPage(<LenderPortfolio />, {
      route: '/lender/portfolio',
      pathPattern: '/lender/portfolio',
      workspace: wsFr,
      lang: 'fr',
    });

    expect(screen.getByText(/Aucun prêt actif enregistré/i)).toBeInTheDocument();
    expect(screen.getByText(/custom status|custom_status/i)).toBeInTheDocument();

    // Triage modal with activeUser null & undefined assignedTo
    fireEvent.click(screen.getAllByRole('button', { name: /Traiter & Modifier/i })[1]);
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));

    // Create alert when loans is empty -> shows text input and triggers currency guard toast
    fireEvent.click(screen.getByRole('button', { name: /Créer une alerte précoce/i }));
    const dialog = screen.getByRole('dialog');
    const entityInput = within(dialog).getAllByRole('textbox')[0];
    fireEvent.change(entityInput, { target: { value: 'LN-MISSING' } });
    fireEvent.click(within(dialog).getByRole('button', { name: /Créer l’alerte/i }));
    await waitFor(() => expect(screen.getByText(/Sélectionnez un prêt actif avec devise/i)).toBeInTheDocument());
    unmount();

    // Empty alerts & null workspace
    const { unmount: uEmpty } = await renderRoutedPage(<LenderPortfolio />, {
      route: '/lender/portfolio',
      pathPattern: '/lender/portfolio',
      workspace: makeWorkspace({ loans: [], portfolioAlerts: [] }),
      session: null,
    });
    expect(screen.getByText(/No early-warning alerts logged/i)).toBeInTheDocument();
    uEmpty();

    // Active loan with undefined earlyWarningThresholds -> exercises thresholds?.minDscr ?? 1.15 on create alert
    await renderRoutedPage(<LenderPortfolio />, {
      route: '/lender/portfolio',
      pathPattern: '/lender/portfolio',
      workspace: makeWorkspace({
        earlyWarningThresholds: undefined as unknown as WorkspacePayload['earlyWarningThresholds'],
      }),
    });
    fireEvent.click(screen.getByRole('button', { name: /Create early-warning alert/i }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Create alert' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});

// ===========================================================================
// 5. LENDER FINANCIAL ANALYSIS (src/pages/lender/LenderFinancialAnalysis.tsx)
// ===========================================================================
describe('LenderFinancialAnalysis', () => {
  it('computes ratios from canonical FY, switches scenarios, edits statement/repayment/S&U inputs, and saves S&U', async () => {
    const putCalls: unknown[] = [];
    const fy2024 = makeBalancedFY({ id: 'fy-2024', fiscalYear: 2024, label: 'FY 2024', revenue: 2100000 });
    const fy2025 = makeBalancedFY({
      id: 'fy-2025',
      fiscalYear: 2025,
      label: 'FY 2025',
      revenue: null,
      productionOrOperatingRevenue: 2400000,
      operatingCashFlow: null,
      cfads: null,
      annualDebtService: null,
    });
    const app1 = makeApplication({ id: 'APP-2026-014', companyId: 'comp-alpine', amount: 450000, desiredTermMonths: 60 });
    const app2 = makeApplication({ id: 'APP-2026-015', companyId: 'comp-stmt', amount: 300000, desiredTermMonths: 36, currency: 'EUR' });

    const stmt: FinancialStatement = {
      id: 'stmt-1',
      companyId: 'comp-stmt',
      applicationId: 'APP-2026-015',
      reportingPeriod: 'FY 2024',
      currency: 'EUR',
      accountingStandard: 'IFRS',
      version: 1,
      items: [
        { id: 'i1', key: 'revenue', label: 'Rev', category: 'income_statement', value: 1200000, currency: 'EUR', reportingPeriod: 'FY 2024', source: 'Upload', validationStatus: 'validated', jurisdictionContext: 'FR', version: 1 },
        { id: 'i2', key: 'ebitda', label: 'EBITDA', category: 'income_statement', value: 180000, currency: 'EUR', reportingPeriod: 'FY 2024', source: 'Upload', validationStatus: 'validated', jurisdictionContext: 'FR', version: 1 },
        { id: 'i3', key: 'currentAssets', label: 'CA', category: 'balance_sheet', value: 300000, currency: 'EUR', reportingPeriod: 'FY 2024', source: 'Upload', validationStatus: 'validated', jurisdictionContext: 'FR', version: 1 },
        { id: 'i4', key: 'currentLiabilities', label: 'CL', category: 'balance_sheet', value: 200000, currency: 'EUR', reportingPeriod: 'FY 2024', source: 'Upload', validationStatus: 'validated', jurisdictionContext: 'FR', version: 1 },
        { id: 'i5', key: 'interestBearingDebt', label: 'Debt', category: 'balance_sheet', value: 400000, currency: 'EUR', reportingPeriod: 'FY 2024', source: 'Upload', validationStatus: 'validated', jurisdictionContext: 'FR', version: 1 },
        { id: 'i6', key: 'totalEquity', label: 'Eq', category: 'balance_sheet', value: 500000, currency: 'EUR', reportingPeriod: 'FY 2024', source: 'Upload', validationStatus: 'validated', jurisdictionContext: 'FR', version: 1 },
        { id: 'i7', key: 'operatingCashFlow', label: 'OCF', category: 'cash_flow', value: 150000, currency: 'EUR', reportingPeriod: 'FY 2024', source: 'Upload', validationStatus: 'validated', jurisdictionContext: 'FR', version: 1 },
        { id: 'i8', key: 'cfads', label: 'CFADS', category: 'cash_flow', value: 140000, currency: 'EUR', reportingPeriod: 'FY 2024', source: 'Upload', validationStatus: 'validated', jurisdictionContext: 'FR', version: 1 },
        { id: 'i9', key: 'scheduledDebtService', label: 'DS', category: 'obligations', value: 100000, currency: 'EUR', reportingPeriod: 'FY 2024', source: 'Upload', validationStatus: 'validated', jurisdictionContext: 'FR', version: 1 },
      ],
    };

    const ws = makeWorkspace({
      companies: [makeCompany(), makeCompany({ id: 'comp-stmt', legalName: 'Stmt Co', sector: 'Software' })],
      applications: [app1, app2],
      financialYears: [fy2024, fy2025],
      financialStatements: [stmt],
      sourcesUses: [
        {
          id: 'su-1',
          applicationId: 'APP-2026-014',
          currency: 'CHF',
          uses: [
            { id: 'u-1', label: 'Equipment', amount: 400000, evidenceAttached: true },
            { id: 'u-2', label: 'Contingency', amount: 50000, evidenceAttached: false },
          ],
          sources: [{ id: 's-1', label: 'Requested loan', amount: 450000, evidenceAttached: true }],
        },
      ],
    });

    await renderRoutedPage(<LenderFinancialAnalysis />, {
      route: '/lender/financial-analysis?appId=APP-2026-014',
      pathPattern: '/lender/financial-analysis',
      workspace: ws,
      customHandler: async (url, init) => {
        if (url.startsWith('/api/sources-uses/') && init?.method === 'PUT') {
          putCalls.push(JSON.parse(String(init.body || '{}')));
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    expect(screen.getByText(/Canonical Financial Diagnostic/i)).toBeInTheDocument();
    expect(screen.getByText(/Reconciled: Total Sources match Total Uses/i)).toBeInTheDocument();
    expect(screen.getByText(/Evidence missing for: Use: Contingency/i)).toBeInTheDocument();

    // Apply all 3 scenario presets (with rev > 0)
    fireEvent.click(screen.getByRole('button', { name: /Downside/i }));
    fireEvent.click(screen.getByRole('button', { name: /Rate shock/i }));
    fireEvent.click(screen.getByRole('button', { name: /Base/i }));

    // Edit all 9 structured statement inputs & trigger N/A / warning branches (rev=0, equity=0, ebitda=0, currLiab=0)
    const spinbuttons = screen.getAllByRole('spinbutton');
    // First 9 are statement inputs: rev, ebitda, currAssets, currLiab, debt, equity, ocf, cfads, debtService
    for (let i = 0; i < 9; i++) {
      fireEvent.change(spinbuttons[i], { target: { value: '0' } });
    }
    // Apply Base scenario again with rev === 0 to hit baselineMargin = 12.4 fallback
    fireEvent.click(screen.getByRole('button', { name: /Base/i }));
    expect(screen.getAllByText('N/A').length).toBeGreaterThan(0);

    // Edit repayment simulation inputs (spinbuttons 9..13: Principal, Term, Rate, Grace, Rev Growth)
    // First test low revenue / high debt -> minDscr < 1.0 (red class)
    fireEvent.change(spinbuttons[0], { target: { value: '10000' } }); // rev
    fireEvent.change(spinbuttons[1], { target: { value: '1000' } }); // ebitda
    fireEvent.change(spinbuttons[7], { target: { value: '500' } }); // cfads
    fireEvent.change(spinbuttons[9], { target: { value: '500000' } }); // principal
    fireEvent.change(spinbuttons[10], { target: { value: '24' } }); // termMonths
    fireEvent.change(spinbuttons[11], { target: { value: '0' } }); // interestRate 0%
    fireEvent.change(spinbuttons[12], { target: { value: '3' } }); // graceMonths -> projectedDscr = null on grace row!
    fireEvent.change(spinbuttons[13], { target: { value: '2' } }); // revGrowth

    // Amortization & Frequency selects
    const allSelects = screen.getAllByRole('combobox');
    // allSelects[0]=case selector, [1]=amort, [2]=freq, [3]=benchSector, [4]=benchGeo, [5]=benchPeriod
    fireEvent.change(allSelects[1], { target: { value: 'straight_line' } });
    fireEvent.change(allSelects[2], { target: { value: 'monthly' } });

    // Trigger principal = 0 -> minDscr === null, avgDscr === null, simResult.warnings shown!
    fireEvent.change(spinbuttons[9], { target: { value: '0' } });
    expect(screen.getByText(/Principal and term must be greater than zero/i)).toBeInTheDocument();

    // Edit Uses & Sources inputs (last spinbuttons) to make it unreconciled, then save
    fireEvent.change(spinbuttons[spinbuttons.length - 3], { target: { value: '420000' } });
    expect(screen.getByText(/Unreconciled difference/i)).toBeInTheDocument();
    fireEvent.change(spinbuttons[spinbuttons.length - 1], { target: { value: '470000' } });
    expect(screen.getByText(/Reconciled: Total Sources match Total Uses/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Save Sources & Uses' }));
    await waitFor(() => expect(putCalls.length).toBe(1));

    // Benchmark selects
    fireEvent.change(allSelects[3], { target: { value: 'software_saas' } });
    fireEvent.change(allSelects[4], { target: { value: 'North America / Configurable' } });
    fireEvent.change(allSelects[5], { target: { value: 'FY 2024' } });

    // Switch application to APP-2026-015 (statement source branch!)
    fireEvent.change(allSelects[0], { target: { value: 'APP-2026-015' } });
    await waitFor(() => expect(screen.getByText(/Application Financial Statement/i)).toBeInTheDocument());
  });

  it('handles statement with missing items, metric-only fallback, and empty workspace (manual modeling)', async () => {
    // 1. Statement with empty items falling back to metric + 0
    const appStmtEmpty = makeApplication({ id: 'APP-STMT-EMPTY', companyId: 'comp-alpine' });
    const wsStmtFallback = makeWorkspace({
      applications: [appStmtEmpty],
      financialYears: [],
      financialStatements: [
        {
          id: 'stmt-empty',
          companyId: 'comp-alpine',
          applicationId: 'APP-STMT-EMPTY',
          reportingPeriod: 'FY 2024',
          currency: 'CHF',
          accountingStandard: 'IFRS',
          version: 1,
          items: [],
        },
      ],
      sourcesUses: [],
    });
    const { unmount: u1 } = await renderRoutedPage(<LenderFinancialAnalysis />, {
      route: '/lender/financial-analysis',
      pathPattern: '/lender/financial-analysis',
      workspace: wsStmtFallback,
    });
    expect(screen.getByText(/Application Financial Statement/i)).toBeInTheDocument();
    expect(screen.getByText(/Illustrative extrapolated/i)).toBeInTheDocument();
    u1();

    // 1b. Statement with empty items AND no financialMetrics (hits ?? 0 fallbacks on rev/ebitda/ocf)
    const wsStmtZero = makeWorkspace({
      applications: [appStmtEmpty],
      companies: [], // also hits if (company?.sector) false branch!
      financialYears: [],
      financialMetrics: [],
      financialStatements: [
        {
          id: 'stmt-empty-2',
          companyId: 'comp-alpine',
          applicationId: 'APP-STMT-EMPTY',
          reportingPeriod: 'FY 2024',
          currency: 'CHF',
          accountingStandard: 'IFRS',
          version: 1,
          items: [],
        },
      ],
      sourcesUses: [],
    });
    const { unmount: u1b } = await renderRoutedPage(<LenderFinancialAnalysis />, {
      route: '/lender/financial-analysis',
      pathPattern: '/lender/financial-analysis',
      workspace: wsStmtZero,
    });
    expect(screen.getByText(/Application Financial Statement/i)).toBeInTheDocument();
    u1b();

    // 1c. Application present with NO FY, NO statement, NO metric (hits implicit else after else if (metric))
    const wsAppBare = makeWorkspace({
      applications: [makeApplication({ id: 'APP-BARE', companyId: 'comp-missing' })],
      companies: [],
      financialYears: [],
      financialStatements: [],
      financialMetrics: [],
      sourcesUses: [],
    });
    const { unmount: u1c } = await renderRoutedPage(<LenderFinancialAnalysis />, {
      route: '/lender/financial-analysis?appId=APP-BARE',
      pathPattern: '/lender/financial-analysis',
      workspace: wsAppBare,
    });
    expect(screen.getByText(/No filed financial statements/i)).toBeInTheDocument();
    u1c();

    // 2. Metric-only fallback (no FY, no statement)
    const wsMetricOnly = makeWorkspace({
      applications: [makeApplication({ id: 'APP-METRIC', companyId: 'comp-alpine' })],
      financialYears: [],
      financialStatements: [],
      sourcesUses: [],
    });
    const { unmount: u2 } = await renderRoutedPage(<LenderFinancialAnalysis />, {
      route: '/lender/financial-analysis',
      pathPattern: '/lender/financial-analysis',
      workspace: wsMetricOnly,
    });
    expect(screen.getByText(/No filed financial statements/i)).toBeInTheDocument();
    expect(screen.getByText(/Illustrative extrapolated/i)).toBeInTheDocument();
    u2();

    // 3. Empty workspace (no applications, no FY, no statement, no metric) -> Save Sources & Uses is no-op
    const wsEmpty = makeWorkspace({
      applications: [],
      financialYears: [],
      financialStatements: [],
      financialMetrics: [],
      sourcesUses: [],
    });
    const { unmount: u3 } = await renderRoutedPage(<LenderFinancialAnalysis />, {
      route: '/lender/financial-analysis',
      pathPattern: '/lender/financial-analysis',
      workspace: wsEmpty,
      session: null,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Sources & Uses' }));
    expect(screen.getAllByText(/No currency/i).length).toBeGreaterThan(0);
    u3();

    // 4. FY with all zero/null summary fields (nextRev = 0, null ebitda/ocf/cfads/assets/debt/equity)
    const fyEmpty: FinancialYearRecord = makeBalancedFY({
      id: 'fy-empty',
      companyId: 'comp-alpine',
      fiscalYear: 2025,
      label: 'FY 2025',
      currency: '',
      accountingStandard: 'IFRS',
      validationStatus: 'unverified',
      source: 'Manual',
      netFixedAssets: null,
      inventory: null,
      tradeReceivables: null,
      otherCurrentAssets: null,
      cashAndEquivalents: null,
      shareCapital: null,
      reservesAndOtherEquity: null,
      otherEquityItems: null,
      netResult: null,
      longMediumTermDebt: null,
      otherLongTermLiabilities: null,
      shortTermBankDebt: null,
      operatingLiabilities: null,
      otherCurrentLiabilities: null,
      otherLiabilities: null,
      revenue: null,
      productionOrOperatingRevenue: null,
      otherOperatingIncome: null,
      purchases: null,
      externalExpenses: null,
      personnelCosts: null,
      taxesAndDuties: null,
      otherOperatingExpenses: null,
      depreciationAndProvisions: null,
      financialIncome: null,
      financialExpenses: null,
      incomeTax: null,
      operatingCashFlow: null,
      investingCashFlow: null,
      financingCashFlow: null,
      openingCashBalance: null,
      cfads: null,
      annualDebtService: null,
    });
    const wsFyZero = makeWorkspace({
      applications: [makeApplication({ id: 'APP-FY-ZERO', companyId: 'comp-alpine', currency: '' })],
      financialYears: [fyEmpty],
      financialStatements: [],
      financialMetrics: [],
    });
    await renderRoutedPage(<LenderFinancialAnalysis />, {
      route: '/lender/financial-analysis?appId=APP-FY-ZERO',
      pathPattern: '/lender/financial-analysis',
      workspace: wsFyZero,
    });
    expect(screen.getByText(/Canonical Financial Diagnostic/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 6. LENDER RISK (src/pages/lender/LenderRisk.tsx)
// ===========================================================================
describe('LenderRisk', () => {
  it('runs multi-institution risk evaluation, qualitative sliders, EL & guarantee calculators, override, snapshot, and modals', async () => {
    const printSpy = vi.fn();
    Object.defineProperty(window, 'print', { configurable: true, writable: true, value: printSpy });
    let failNext = false;
    const postCalls: { url: string; body: Record<string, unknown> }[] = [];

    const bureau: CreditBureauReportRecord = {
      id: 'cb-1',
      companyId: 'comp-alpine',
      providerName: 'Swiss ZEK Bureau (Demo)',
      reportingDate: '2026-02-28',
      currency: 'CHF',
      paymentIncidents12m: 0,
      historicalDefaultsCount: 0,
      outstandingReportedExposures: 120000,
      activeCreditCommitmentsCount: 2,
      paymentHistorySummary: 'Clean payment history.',
      isDemoData: true,
    };

    const app1 = makeApplication({
      id: 'FIN-RISK-1',
      companyId: 'comp-alpine',
      assetLeaseDetails: {
        assetCategory: '5-Axis CNC Mill',
        assetPrice: 450000,
        estimatedResidualValue: 180000,
        secondHandLiquidity: 'high',
      },
    });
    const app2 = makeApplication({
      id: 'FIN-RISK-2',
      companyId: 'comp-large',
      factoringDetails: {
        totalReceivablesSubmitted: 500000,
        numberOfDebtors: 12,
        topDebtorConcentrationPct: 45,
        disputedInvoicesAmount: 10000,
        duplicateInvoiceAlert: true,
      },
    });

    const existingEval = makeRiskEval({
      id: 'reval-1',
      applicationId: 'FIN-RISK-1',
      riskClass: 'Low',
      overrideApplied: {
        previousClass: 'Moderate',
        newClass: 'Low',
        justification: 'Strong collateral coverage',
        overriddenBy: 'Committee Chair',
      },
    });

    const ws = makeWorkspace({
      companies: [
        makeCompany({ id: 'comp-alpine', companySize: 'small' }),
        makeCompany({ id: 'comp-large', legalName: 'MegaCorp AG', companySize: 'large', registryOutcome: undefined }),
      ],
      applications: [
        app1,
        app2,
        makeApplication({
          id: 'FIN-RISK-3',
          companyId: 'comp-orphan',
          publicTeaser: { ...makeApplication().publicTeaser, anonymizedLabel: 'Orphan Teaser Co' },
        }),
      ],
      financialYears: [
        makeBalancedFY({ id: 'fy-2024', companyId: 'comp-alpine', fiscalYear: 2024, label: 'FY 2024' }),
        makeBalancedFY({ id: 'fy-2025', companyId: 'comp-alpine', fiscalYear: 2025, label: 'FY 2025' }),
      ],
      creditBureauReports: [bureau],
      riskEvaluations: [existingEval],
      featureSnapshots: [
        {
          id: 'fs-1',
          applicationId: 'FIN-RISK-1',
          companyId: 'comp-alpine',
          capturedAt: '2026-03-04T10:00:00Z',
          currency: 'CHF',
          jurisdictionCode: 'CH',
          features: {
            dscr: 1.5,
            debtToEquity: 1.13,
            currentRatio: 1.5,
            revenueGrowthPct: 9.2,
            ebitdaMarginPct: 14.5,
            operatingCashFlow: 290000,
            existingDebt: 900000,
            paymentHistoryStatus: 'clean',
            companyAgeYears: 10,
            sector: 'Manufacturing',
            country: 'Switzerland',
            amountToRevenueRatio: 0.19,
            forecastMinDscr: 1.3,
            collateralCoveragePct: 85,
          },
          missingFeatures: [],
          dataQualityStatus: 'complete',
        },
      ],
      predictions: [
        {
          id: 'pred-1',
          applicationId: 'FIN-RISK-1',
          featureSnapshotId: 'fs-1',
          modelVersionId: 'mv-1',
          heuristicScore: 78,
          illustrativePdPct: 2.4,
          riskBand: 'Low risk',
          contributors: [],
          createdAt: '2026-03-04T10:05:00Z',
          isIllustrativeOnly: true,
        },
      ],
    });

    await renderRoutedPage(<LenderRisk />, {
      route: '/lender/risk',
      pathPattern: '/lender/risk',
      workspace: ws,
      customHandler: async (url, init) => {
        if (init?.method === 'POST') {
          if (failNext) {
            failNext = false;
            return makeJsonResponse({ error: 'Risk API error' }, 500);
          }
          postCalls.push({ url, body: JSON.parse(String(init.body || '{}')) });
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    expect(screen.getByText(/Multi-Institution Risk Assessment/i)).toBeInTheDocument();
    expect(screen.getByText(/Why One Universal Scoring Model Never Works/i)).toBeInTheDocument();

    // Adjust sliders (qualitative criterion + guarantee fund) & analyst comment
    const sliders = screen.getAllByRole('slider');
    fireEvent.change(sliders[0], { target: { value: '90' } });
    fireEvent.change(sliders[sliders.length - 1], { target: { value: '50' } });

    const textboxes = screen.getAllByRole('textbox');
    fireEvent.change(textboxes[0], { target: { value: 'Updated analyst diligence note.' } });

    // Save multi-institution evaluation (success + error)
    fireEvent.click(screen.getByRole('button', { name: /Run & Save Institution Evaluation/i }));
    await waitFor(() => expect(postCalls.some((c) => c.url === '/api/risk/multi-evaluate')).toBe(true));

    failNext = true;
    fireEvent.click(screen.getByRole('button', { name: /Run & Save Institution Evaluation/i }));
    await waitFor(() => expect(screen.getByText('Risk API error')).toBeInTheDocument());

    // Expected Loss inputs (numeric and invalid/0 fallback)
    const spinbuttons = screen.getAllByRole('spinbutton');
    fireEvent.change(spinbuttons[0], { target: { value: '2.5' } });
    fireEvent.change(spinbuttons[0], { target: { value: '' } });
    fireEvent.change(spinbuttons[1], { target: { value: '45' } });
    fireEvent.change(spinbuttons[1], { target: { value: '' } });

    // Legacy snapshot heuristic inputs (DSCR, Debt/Eq, Curr Ratio, EBITDA %) + Capture button (success + error)
    fireEvent.change(spinbuttons[2], { target: { value: '1.8' } });
    fireEvent.change(spinbuttons[3], { target: { value: '0.9' } });
    fireEvent.change(spinbuttons[4], { target: { value: '1.6' } });
    fireEvent.change(spinbuttons[5], { target: { value: '18' } });
    fireEvent.click(screen.getByRole('button', { name: /Capture point-in-time FeatureSnapshot/i }));
    await waitFor(() => expect(postCalls.some((c) => c.url === '/api/risk/evaluate')).toBe(true));

    failNext = true;
    fireEvent.click(screen.getByRole('button', { name: /Capture point-in-time FeatureSnapshot/i }));
    await waitFor(() => expect(screen.getAllByText('Risk API error').length).toBeGreaterThan(0));

    // Manual override: empty justification error, then valid submit, then API error
    fireEvent.click(screen.getByRole('button', { name: /Record Audited Risk Override/i }));
    await waitFor(() => expect(screen.getByText(/Mandatory justification is required/i)).toBeInTheDocument());

    const overrideSelect = screen.getAllByRole('combobox')[1];
    fireEvent.change(overrideSelect, { target: { value: 'High' } });
    fireEvent.change(textboxes[1], { target: { value: 'Sector headwind adjustment' } });
    fireEvent.click(screen.getByRole('button', { name: /Record Audited Risk Override/i }));
    await waitFor(() => expect(postCalls.some((c) => c.url === '/api/risk/evaluations/reval-1/override')).toBe(true));

    fireEvent.change(textboxes[1], { target: { value: 'Retry override' } });
    failNext = true;
    fireEvent.click(screen.getByRole('button', { name: /Record Audited Risk Override/i }));
    await waitFor(() => expect(screen.getAllByText('Risk API error').length).toBeGreaterThan(0));

    // Calculation Details modal
    fireEvent.click(screen.getByRole('button', { name: /Calculation Details/i }));
    let dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Calculation Audit Formula/i)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // 20-Section Report modal (with assetLeaseDetails, bureau, fySummary, overrideApplied)
    fireEvent.click(screen.getByRole('button', { name: /20-Section Report/i }));
    dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Leasing Residual:/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/OVERRIDE:/i)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: /Print \/ Save PDF/i }));
    expect(printSpy).toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));

    // Switch to FIN-RISK-2 (large company, factoringDetails, no existingEvaluation, no bureau, no fySummary)
    fireEvent.change(screen.getByLabelText('Select application for risk evaluation'), { target: { value: 'FIN-RISK-2' } });
    await waitFor(() => expect(screen.getByRole('heading', { name: /MegaCorp AG/i })).toBeInTheDocument());

    // Attempt override without existingEvaluation -> error toast
    fireEvent.click(screen.getByRole('button', { name: /Record Audited Risk Override/i }));
    await waitFor(() => expect(screen.getByText(/Save an institution evaluation first/i)).toBeInTheDocument());

    // Open 20-Section Report for FIN-RISK-2 (factoringDetails, no bureau, no fySummary, registryOutcome fallback)
    fireEvent.click(screen.getByRole('button', { name: /20-Section Report/i }));
    dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Factoring Conc:/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/Unverified \/ No feed connected/i)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
  });

  it('handles credit_bureau (null overallScore), leasing (LGD 25), High risk class, FR mode, and empty workspace', async () => {
    // 1. Credit bureau institution in FR (null overallScore -> Data Feed / Informational, no lease/factoring -> standard mandate)
    const wsBureau = makeWorkspace({
      organizations: makeOrganizations({
        'org-lender-helvetia': { institutionType: 'credit_bureau' },
      }),
      applications: [makeApplication({ id: 'FIN-CB', companyId: 'comp-alpine' })],
      riskEvaluations: [],
      financialYears: [],
      modelVersions: [],
      creditBureauReports: [],
    });
    const { unmount: u1 } = await renderRoutedPage(<LenderRisk />, {
      route: '/lender/risk?appId=FIN-NONEXISTENT',
      pathPattern: '/lender/risk',
      workspace: wsBureau,
      lang: 'fr',
    });
    expect(screen.getAllByText(/Flux données/i).length).toBeGreaterThan(0);

    // Open Calculation Details & 20-Section Report for null overallScore & empty strengths/warnings
    fireEvent.click(screen.getByRole('button', { name: /Détails du calcul/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Fermer' }));

    fireEvent.click(screen.getByRole('button', { name: /Rapport 20 sections/i }));
    expect(within(screen.getByRole('dialog')).getByText(/Mandat commercial standard/i)).toBeInTheDocument();
    expect(within(screen.getByRole('dialog')).getByText(/Aucun point fort saisi/i)).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Fermer' }));
    u1();

    // 2. Leasing institution with High risk existingEvaluation without expectedLoss (hits LGD=25 branch & High tone & urlAppId match)
    const wsLeasing = makeWorkspace({
      organizations: makeOrganizations({
        'org-lender-helvetia': { institutionType: 'leasing' },
      }),
      riskEvaluations: [
        makeRiskEval({
          id: 'reval-high',
          applicationId: 'FIN-2026-000145',
          institutionType: 'leasing',
          overallScore: 42,
          riskClass: 'High',
          expectedLoss: undefined,
          thresholdWarnings: [],
          missingValues: [],
          strengths: [],
        }),
      ],
    });
    const { unmount: u2 } = await renderRoutedPage(<LenderRisk />, {
      route: '/lender/risk?appId=FIN-2026-000145',
      pathPattern: '/lender/risk',
      workspace: wsLeasing,
      lang: 'fr',
    });
    expect(screen.getAllByText('Élevé').length).toBeGreaterThan(0);
    // Open report to hit 'Tous les seuils du segment respectés' & 'Aucune anomalie signalée'
    fireEvent.click(screen.getByRole('button', { name: /Rapport 20 sections/i }));
    expect(within(screen.getByRole('dialog')).getByText(/Tous les seuils du segment respectés/i)).toBeInTheDocument();
    expect(within(screen.getByRole('dialog')).getByText(/Aucune anomalie signalée/i)).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Fermer' }));
    u2();

    // 3. Unknown institution type & unknown company size in FR + partial profiles + missing org/user/role + null workspace
    const wsFallbackRisk = makeWorkspace({
      actor: {
        userId: 'usr-missing',
        userName: '',
        organizationId: 'org-missing',
        accountType: 'lender',
        role: '' as unknown as UserRole,
      },
      users: [],
      organizations: [],
      companies: [makeCompany({ id: 'comp-alpine', companySize: 'custom_sz' as unknown as Company['companySize'] })],
      riskMethodologyProfiles: [
        {
          ...createDefaultRiskProfiles()[0],
          criteriaWeightsBySize: {} as unknown as ReturnType<typeof createDefaultRiskProfiles>[0]['criteriaWeightsBySize'],
          quantQualWeightsBySize: {
            ...createDefaultRiskProfiles()[0].quantQualWeightsBySize,
            ['custom_sz' as Company['companySize']]: { quantitativePct: 50, qualitativePct: 50 },
          },
          thresholdsBySize: {
            ...createDefaultRiskProfiles()[0].thresholdsBySize,
            ['custom_sz' as Company['companySize']]: { minEquityToAssetsPct: 10, minDscr: 1.1, maxDebtToEbitda: 4, maxMajorIncidents12m: 0 },
          },
        },
      ],
      applications: [makeApplication({ id: 'FIN-FB', companyId: 'comp-alpine' })],
      riskEvaluations: [],
    });
    const { unmount: u3 } = await renderRoutedPage(<LenderRisk />, {
      route: '/lender/risk',
      pathPattern: '/lender/risk',
      workspace: wsFallbackRisk,
      lang: 'fr',
    });
    expect(screen.getByText(/Évaluation des risques multi-établissements/i)).toBeInTheDocument();
    u3();

    // 4. Null workspace + click Capture FeatureSnapshot when selectedApp is undefined (hits line 329 early return)
    const wsNull = makeWorkspace({ applications: [], riskMethodologyProfiles: [] });
    const { unmount: u4 } = await renderRoutedPage(<LenderRisk />, {
      route: '/lender/risk',
      pathPattern: '/lender/risk',
      workspace: wsNull,
      session: null,
    });
    expect(screen.getAllByText(/No trained model/i).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /Capture point-in-time FeatureSnapshot/i }));
    u4();

    // 5. Unknown institutionType in FR (hits INSTITUTION_TYPE_LABELS_FR fallback)
    const wsUnknownInst = makeWorkspace({
      organizations: makeOrganizations({
        'org-lender-helvetia': { institutionType: 'custom_inst' as unknown as InstitutionType },
      }),
      riskMethodologyProfiles: [createDefaultRiskProfiles()[0]],
    });
    await renderRoutedPage(<LenderRisk />, {
      route: '/lender/risk',
      pathPattern: '/lender/risk',
      workspace: wsUnknownInst,
      lang: 'fr',
    });
    expect(screen.getByText(/Évaluation des risques multi-établissements/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 7. LENDER CASE DETAIL (src/pages/lender/LenderCaseDetail.tsx)
// ===========================================================================
describe('LenderCaseDetail', () => {
  it('shows access-denied view when application is missing, not granted, or workspace is null', async () => {
    const ws = makeWorkspace({
      applications: [makeApplication({ id: 'FIN-LOCKED', accessGrantedForViewer: false })],
    });
    const { unmount } = await renderRoutedPage(<LenderCaseDetail />, {
      route: '/lender/applications/FIN-LOCKED',
      pathPattern: '/lender/applications/:id',
      workspace: ws,
    });
    expect(screen.getByText(/Case not accessible/i)).toBeInTheDocument();
    unmount();

    // Null workspace (hits all workspace?.xxx ?? [] fallback branches on lines 133-159 & 186)
    await renderRoutedPage(<LenderCaseDetail />, {
      route: '/lender/applications/FIN-NULL',
      pathPattern: '/lender/applications/:id',
      workspace: makeWorkspace(),
      session: null,
    });
    expect(screen.getByText(/Case not accessible/i)).toBeInTheDocument();
  });

  it('exercises Summary, Documents (checklist, upload, AI extract, calibration, candidate review), Financials, and Collateral tabs', async () => {
    let failNext = false;
    const calls: { url: string; method?: string; body?: unknown }[] = [];

    const docMissing: DocumentRecord = {
      id: 'doc-missing',
      applicationId: 'FIN-2026-000145',
      companyId: 'comp-alpine',
      organizationId: 'org-biz-alpine',
      filename: 'Requested_Bank_Statements.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 0,
      category: 'Financial',
      reportingPeriod: 'FY 2025',
      currency: 'CHF',
      status: 'missing',
      checksum: '',
      isDuplicate: false,
      uploadedAt: '2026-03-01T10:00:00Z',
      uploadedBy: 'System',
      extractedCandidates: [],
    };
    const docExpired: DocumentRecord = {
      id: 'doc-exp',
      applicationId: 'FIN-2026-000145',
      companyId: 'comp-alpine',
      organizationId: 'org-biz-alpine',
      filename: 'Old_Registry_Extract.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 25000,
      category: 'Company',
      reportingPeriod: 'FY 2023',
      currency: 'CHF',
      status: 'expired',
      expiresAt: '2025-01-01T00:00:00Z',
      checksum: 'sha-exp',
      isDuplicate: false,
      uploadedAt: '2024-01-01T10:00:00Z',
      uploadedBy: 'Claire Keller',
      extractedCandidates: [],
    };
    const docCol: DocumentRecord = {
      id: 'doc-col-1',
      applicationId: 'FIN-2026-000145',
      companyId: 'comp-alpine',
      organizationId: 'org-biz-alpine',
      filename: 'CNC_Valuation_Appraisal.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 85000,
      category: 'Valuation Reports',
      reportingPeriod: 'FY 2025',
      currency: 'CHF',
      status: 'awaiting_review',
      checksum: 'sha-col',
      isDuplicate: false,
      uploadedAt: '2026-03-02T10:00:00Z',
      uploadedBy: 'Claire Keller',
      extractedCandidates: [],
    };

    const col1: Collateral = {
      id: 'col-1',
      applicationId: 'FIN-2026-000145',
      companyId: 'comp-alpine',
      assetCategory: 'machinery',
      title: '5-Axis CNC Machining Cell',
      assetType: 'Machinery',
      description: 'Precision automated milling unit',
      estimatedValue: 500000,
      currency: 'CHF',
      valuationBasis: 'Independent Appraisal',
      lienPriority: 'First Lien',
      documentIds: ['doc-col-1'],
      sharedWithOrgIds: ['org-lender-helvetia'],
      bankAssessments: [
        {
          id: 'ba-1',
          collateralId: 'col-1',
          bankOrgId: 'org-lender-helvetia',
          bankOrgName: 'Helvetia Commercial Bank',
          assessedValue: 400000,
          haircutPct: 20,
          currency: 'CHF',
          status: 'additional_evidence_required',
          missingEvidenceRequest: 'Need serial number inspection',
          notes: 'Good resale liquidity',
          updatedAt: '2026-03-04T10:00:00Z',
        },
      ],
    };
    const col2: Collateral = {
      id: 'col-2',
      applicationId: 'OTHER-APP',
      assetType: 'Warehouse Plot',
      description: 'Shared land security',
      estimatedValue: 800000,
      currency: 'CHF',
      valuationBasis: 'Book Value',
      lienPriority: 'Second Lien',
      sharedWithOrgIds: ['org-lender-helvetia'],
      bankAssessments: [
        {
          id: 'ba-2',
          collateralId: 'col-2',
          bankOrgId: 'org-lender-helvetia',
          bankOrgName: 'Helvetia Commercial Bank',
          assessedValue: null,
          haircutPct: null,
          currency: 'CHF',
          status: 'pending_review',
          notes: '',
          updatedAt: '2026-03-04T10:00:00Z',
        },
      ],
    };

    const ws = makeWorkspace({
      users: [
        {
          id: 'usr-lender-helvetia',
          email: 'analyst@helvetia.example',
          fullName: 'Marc Zbinden',
          accountType: 'lender',
          preferredLocale: 'en-CH',
          preferredTimeZone: 'Europe/Zurich',
          preferredDateFormat: 'YYYY-MM-DD',
          preferredCurrencyDisplay: 'CHF',
          aiCalibrationCompletedAt: null, // Show calibration button!
          createdAt: '2026-01-01T00:00:00Z',
        },
      ],
      organizations: makeOrganizations({
        'org-lender-helvetia': { institutionType: 'development_bank' },
      }),
      companies: [
        makeCompany({
          sizeClassificationStatus: 'ambiguous_review_required',
          annualTurnover: null,
        }),
      ],
      applications: [
        makeApplication({
          flaggedReason: 'High debt service check required',
          expectedProjectRevenue: 1500000,
          assetLeaseDetails: {
            assetCategory: 'CNC Mill',
            assetPrice: 450000,
            estimatedResidualValue: 180000,
            secondHandLiquidity: 'high',
          },
          factoringDetails: {
            totalReceivablesSubmitted: 600000,
            numberOfDebtors: 8,
            topDebtorConcentrationPct: 45,
            disputedInvoicesAmount: 15000,
            duplicateInvoiceAlert: true,
          },
        }),
      ],
      financialYears: [
        makeBalancedFY({ id: 'fy-2025', fiscalYear: 2025, label: 'FY 2025' }),
        makeBalancedFY({ id: 'fy-2024', fiscalYear: 2024, label: 'FY 2024', revenue: 2000000 }),
      ],
      creditBureauReports: [
        {
          id: 'cb-1',
          companyId: 'comp-alpine',
          providerName: 'ZEK Demo',
          reportingDate: '2026-03-01',
          currency: 'CHF',
          paymentIncidents12m: 0,
          historicalDefaultsCount: 0,
          outstandingReportedExposures: 100000,
          activeCreditCommitmentsCount: 1,
          paymentHistorySummary: 'All obligations current.',
          isDemoData: true,
        },
      ],
      lenderInternalNotes: [
        {
          id: 'note-1',
          applicationId: 'FIN-2026-000145',
          lenderOrgId: 'org-lender-helvetia',
          authorUserId: 'usr-lender-helvetia',
          authorName: 'Marc Zbinden',
          authorRole: 'credit_analyst',
          note: 'Initial screening completed.',
          strengths: 'High margin',
          weaknesses: 'Capex heavy',
          recommendationSummary: 'Proceed to IC',
          createdAt: '2026-03-04T12:00:00Z',
        },
      ],
      documents: [...makeWorkspace().documents, docMissing, docExpired, docCol],
      collaterals: [col1, col2],
    });

    await renderRoutedPage(<LenderCaseDetail />, {
      route: '/lender/applications/FIN-2026-000145',
      pathPattern: '/lender/applications/:id',
      workspace: ws,
      customHandler: async (url, init) => {
        if (init?.method === 'POST' || init?.method === 'PATCH') {
          if (failNext) {
            failNext = false;
            return makeJsonResponse({ error: 'Case detail API error' }, 500);
          }
          calls.push({ url, method: init.method, body: init.body });
          if (url.endsWith('/extract')) {
            return makeJsonResponse({
              document: { extractedCandidates: makeWorkspace().documents[0].extractedCandidates },
              modelUsed: 'gemini-2.5-flash',
            });
          }
          if (url === '/api/documents/upload') {
            return makeJsonResponse({ document: { id: 'doc-new', filename: 'New_FS.pdf' } });
          }
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    // Header actions: Start review, Assign analyst, Request documents modal
    fireEvent.click(screen.getByRole('button', { name: 'Start review' }));
    await waitFor(() => expect(calls.some((c) => c.url === '/api/applications/FIN-2026-000145')).toBe(true));

    fireEvent.change(screen.getByLabelText('Assign analyst'), { target: { value: 'Nadia Keller' } });
    await waitFor(() => expect(calls.length).toBeGreaterThanOrEqual(2));

    // Summary tab: verify overlays, bureau feed, existing internal notes, and add internal note (empty error, success, API error)
    expect(screen.getByText(/Operations Admin Flag/i)).toBeInTheDocument();
    expect(screen.getByText(/Asset & Leasing Evaluation Parameters/i)).toBeInTheDocument();
    expect(screen.getByText(/Factoring & Receivables Assignment Parameters/i)).toBeInTheDocument();
    expect(screen.getByText(/Development Mandate & Socio-Economic Overlay/i)).toBeInTheDocument();
    expect(screen.getByText('ZEK Demo')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Save note' }));
    await waitFor(() => expect(screen.getByText(/Enter an internal note/i)).toBeInTheDocument());

    fireEvent.change(screen.getByLabelText('Private analyst observation'), { target: { value: 'Checked backlog.' } });
    fireEvent.change(screen.getByLabelText('Key strengths'), { target: { value: 'Strong recurring contracts' } });
    fireEvent.change(screen.getByLabelText('Key weaknesses or risks'), { target: { value: 'FX exposure' } });
    fireEvent.change(screen.getByLabelText('Underwriting recommendation summary'), { target: { value: 'Conditional approval' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/internal-notes'))).toBe(true));

    fireEvent.change(screen.getByLabelText('Private analyst observation'), { target: { value: 'Will fail' } });
    failNext = true;
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }));
    await waitFor(() => expect(screen.getByText('Case detail API error')).toBeInTheDocument());

    // Open & submit Request Documents modal from header button
    fireEvent.click(screen.getByRole('button', { name: 'Request documents' }));
    let dialog = screen.getByRole('dialog');
    const docReqInputs = within(dialog).getAllByRole('textbox');
    fireEvent.change(docReqInputs[0], { target: { value: 'Shareholder_Register.pdf' } });
    fireEvent.change(within(dialog).getByRole('combobox'), { target: { value: 'Company' } });
    fireEvent.change(docReqInputs[1], { target: { value: 'Updated UBO list.' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    // TAB 2: DOCUMENTS
    fireEvent.click(screen.getByRole('button', { name: /Documents \(/i }));
    expect(screen.getByText('Institution Document Checklist')).toBeInTheDocument();

    // Click "Request item" on a missing/expired checklist row, then submit the prefilled modal
    const reqItemBtns = screen.getAllByRole('button', { name: 'Request item' });
    fireEvent.click(reqItemBtns[0]);
    dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Send request' }));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/request-documents'))).toBe(true));

    // Also click "Request missing document" button
    fireEvent.click(screen.getByRole('button', { name: 'Request missing document' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));

    // Upload form: no file -> error toast, then select file -> upload success, then upload error
    fireEvent.click(screen.getByRole('button', { name: /Upload file to case/i }));
    await waitFor(() => expect(screen.getByText(/Choose a PDF, XLS\/XLSX/i)).toBeInTheDocument());

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    // Empty file selection hits e.target.files?.[0] ?? null
    fireEvent.change(fileInput, { target: { files: [] } });
    const mockFile = new File(['dummy'], 'New_FS.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInput, { target: { files: [mockFile] } });
    fireEvent.click(screen.getByRole('button', { name: /Upload file to case/i }));
    await waitFor(() => expect(calls.some((c) => c.url === '/api/documents/upload')).toBe(true));

    fireEvent.change(fileInput, { target: { files: [mockFile] } });
    failNext = true;
    fireEvent.click(screen.getByRole('button', { name: /Upload file to case/i }));
    await waitFor(() => expect(screen.getAllByText('Case detail API error').length).toBeGreaterThan(0));

    // Download button
    fireEvent.click(screen.getAllByRole('button', { name: /Download/i })[0]);

    // AI extraction consent checkbox + Run Gemini Extraction (success + error)
    const consentCheckboxes = screen.getAllByRole('checkbox');
    fireEvent.click(consentCheckboxes[0]);
    fireEvent.click(screen.getAllByRole('button', { name: /Run Gemini Extraction/i })[0]);
    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/extract'))).toBe(true));

    failNext = true;
    fireEvent.click(screen.getAllByRole('button', { name: /Run Gemini Extraction/i })[0]);
    await waitFor(() => expect(screen.getAllByText('Case detail API error').length).toBeGreaterThan(0));

    // EU AI Act Calibration button (error + success)
    failNext = true;
    fireEvent.click(screen.getByRole('button', { name: /Complete EU AI Act Calibration/i }));
    await waitFor(() => expect(screen.getAllByText('Case detail API error').length).toBeGreaterThan(0));

    fireEvent.click(screen.getByRole('button', { name: /Complete EU AI Act Calibration/i }));
    await waitFor(() => expect(calls.some((c) => c.url === '/api/training/ai-calibration')).toBe(true));

    // Candidate review: Validate, Reject, Edit (numeric, null->string, empty reason guard, Cancel)
    fireEvent.click(screen.getByLabelText('Validate Annual Revenue'));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/candidates/cand-rev/review'))).toBe(true));

    fireEvent.click(screen.getByLabelText('Reject Adjusted EBITDA Claim'));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/candidates/cand-rej/review'))).toBe(true));

    // Edit null candidate -> Cancel
    fireEvent.click(screen.getByLabelText('Edit CFADS'));
    dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    // Edit numeric candidate -> empty reason guard -> numeric override -> string override
    fireEvent.click(screen.getByLabelText('Edit Annual Revenue'));
    dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save analyst override' }));
    await waitFor(() => expect(screen.getByText(/Please enter an analyst override reason/i)).toBeInTheDocument());

    const editInputs = within(dialog).getAllByRole('textbox');
    fireEvent.change(editInputs[0], { target: { value: '2450000' } });
    fireEvent.change(editInputs[1], { target: { value: 'Adjusted per footnote 4' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save analyst override' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    fireEvent.click(screen.getByLabelText('Edit Statutory Auditor'));
    dialog = screen.getByRole('dialog');
    const strInputs = within(dialog).getAllByRole('textbox');
    fireEvent.change(strInputs[0], { target: { value: 'Verified Auditor SA' } });
    fireEvent.change(strInputs[1], { target: { value: 'Corrected entity suffix' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save analyst override' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // TAB 3: FINANCIALS (balanced multi-year FY table)
    fireEvent.click(screen.getByRole('button', { name: 'Financials' }));
    expect(screen.getByText(/Multi-Year Verified Financial Diagnostic/i)).toBeInTheDocument();
    expect(screen.getByText(/Assets = Equity \+ Liabilities balanced/i)).toBeInTheDocument();
    expect(screen.getByText('FY 2024')).toBeInTheDocument();

    // TAB 4: COLLATERAL
    fireEvent.click(screen.getByRole('button', { name: /Collateral \(2\)/i }));
    expect(screen.getByText('5-Axis CNC Machining Cell')).toBeInTheDocument();
    expect(screen.getByText('Missing ownership / valuation docs')).toBeInTheDocument();

    // Download attached collateral document
    fireEvent.click(screen.getByRole('button', { name: /CNC_Valuation_Appraisal\.pdf/i }));

    // Click Assess asset on col-1 (with existing assessment) and col-2 (null assessedValue/haircutPct)
    const assessBtns = screen.getAllByRole('button', { name: 'Assess asset' });
    fireEvent.click(assessBtns[0]);
    expect(screen.getByPlaceholderText(/Upload independent surveyor valuation/i)).toBeInTheDocument();
    fireEvent.click(assessBtns[1]);

    // Fill collateral bank assessment form: empty numbers -> null, then valid numbers, fail & succeed
    const colSelects = screen.getAllByRole('combobox');
    // colSelects[0] = header analyst assign, [1] = selected asset, [2] = bank collateral decision
    fireEvent.change(colSelects[1], { target: { value: 'col-1' } });
    fireEvent.change(colSelects[2], { target: { value: 'additional_evidence_required' } });
    const colSpins = screen.getAllByRole('spinbutton');
    fireEvent.change(colSpins[0], { target: { value: '' } });
    fireEvent.change(colSpins[1], { target: { value: '' } });
    fireEvent.change(screen.getByPlaceholderText(/Upload independent surveyor valuation/i), { target: { value: 'Fresh valuation' } });
    fireEvent.change(screen.getByPlaceholderText(/Private collateral valuation notes/i), { target: { value: 'Internal bank view' } });

    failNext = true;
    fireEvent.click(screen.getByRole('button', { name: 'Save Bank Collateral Assessment' }));
    await waitFor(() => expect(screen.getAllByText('Case detail API error').length).toBeGreaterThan(0));

    fireEvent.change(colSpins[0], { target: { value: '410000' } });
    fireEvent.change(colSpins[1], { target: { value: '18' } });
    fireEvent.change(screen.getByPlaceholderText(/Upload independent surveyor valuation/i), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Bank Collateral Assessment' }));
    await waitFor(() => expect(calls.some((c) => c.url === '/api/collaterals/col-1/bank-assessment')).toBe(true));

    // Header "Open financial analysis" navigate button
    fireEvent.click(screen.getByRole('button', { name: 'Open financial analysis' }));
    await waitFor(() => expect(screen.getByTestId('location-probe').textContent).toBe('/lender/financial-analysis?appId=FIN-2026-000145'));
  });

  it('exercises Risk, Guarantees, Interactions, and Decision tabs plus unbalanced/no-FY financials and empty collateral/guarantees', async () => {
    let failNext = false;
    const calls: { url: string; body?: unknown }[] = [];

    const ga1: GuaranteeApplication = {
      id: 'ga-1',
      companyId: 'comp-alpine',
      organizationId: 'org-biz-alpine',
      programmeId: 'prog-1',
      programmeName: 'Swiss SME Guarantee',
      institutionName: 'BG Mitte',
      countryCode: 'CH',
      linkedFinancingApplicationId: 'FIN-2026-000145',
      linkedLenderOrgIds: ['org-lender-helvetia'],
      financingCurrency: 'CHF',
      requestedFinancingAmount: 450000,
      estimatedCoveredAmount: 292500,
      estimatedUncoveredAmount: 157500,
      manualStatus: 'submitted_to_bank_partner',
      statusReportingLabel: 'Self-Reported',
      consentSharedWithBanks: true,
      isDemo: true,
      createdAt: '2026-03-01T00:00:00Z',
      updatedAt: '2026-03-02T00:00:00Z',
    };
    const ga2: GuaranteeApplication = {
      ...ga1,
      id: 'ga-2',
      programmeName: 'Cantonal Export Cover',
      estimatedUncoveredAmount: null,
      isDemo: false,
    };

    const bgr1: BankGuaranteeReview = {
      id: 'bgr-1',
      financingApplicationId: 'FIN-2026-000145',
      guaranteeApplicationId: 'ga-1',
      lenderOrgId: 'org-lender-helvetia',
      lenderOrgName: 'Helvetia Commercial Bank',
      reviewStatus: 'verified_by_bank',
      confirmedCoveragePct: 65,
      confirmedCapAmount: 300000,
      currency: 'CHF',
      internalNotes: 'Confirmed with BG Mitte desk.',
      reviewedBy: 'Marc Zbinden',
      reviewedAt: '2026-03-05T09:00:00Z',
      isDemo: true,
    };
    const bgr2: BankGuaranteeReview = {
      ...bgr1,
      id: 'bgr-2',
      reviewStatus: 'conditional',
      confirmedCoveragePct: null,
      confirmedCapAmount: null,
      currency: null,
      internalNotes: '',
    };

    const dec1: CreditDecision = {
      id: 'dec-1',
      applicationId: 'FIN-2026-000145',
      lenderOrgId: 'org-lender-helvetia',
      recommendation: 'recommend_conditional',
      decisionStatus: 'submitted_recommendation',
      conditions: ['DSCR >= 1.15x'],
      rationale: 'Solid cash flow.',
      approverName: 'Marc Zbinden',
      approverRole: 'credit_analyst',
      decidedAt: '2026-03-05T11:00:00Z',
    };

    const ws = makeWorkspace({
      riskEvaluations: [makeRiskEval()],
      predictions: [
        {
          id: 'pred-1',
          applicationId: 'FIN-2026-000145',
          featureSnapshotId: 'fs-missing',
          modelVersionId: 'mv-1',
          heuristicScore: 72,
          illustrativePdPct: 3.1,
          riskBand: 'Medium risk',
          contributors: [],
          createdAt: '2026-03-04T10:00:00Z',
          isIllustrativeOnly: true,
        },
      ],
      guaranteeApplications: [ga1, ga2],
      bankGuaranteeReviews: [bgr1, bgr2],
      decisions: [dec1],
      messages: [
        {
          id: 'msg-1',
          applicationId: 'FIN-2026-000145',
          threadSubject: 'Underwriting Inquiry',
          senderOrgId: 'org-biz-alpine',
          senderName: 'Claire Keller',
          senderRole: 'business_owner',
          recipientOrgId: 'org-lender-helvetia',
          recipientName: 'Helvetia Commercial Bank',
          body: 'Uploaded updated financials.',
          sentAt: '2026-03-04T15:00:00Z',
          read: true,
        },
      ],
      financialYears: [], // triggers computedRatios + metricSeries fallback in Financials tab!
      financialStatements: [],
    });

    await renderRoutedPage(<LenderCaseDetail />, {
      route: '/lender/applications/FIN-2026-000145?tab=risk',
      pathPattern: '/lender/applications/:id',
      workspace: ws,
      customHandler: async (url, init) => {
        if (init?.method === 'POST') {
          if (failNext) {
            failNext = false;
            return makeJsonResponse({ error: 'Committee role required' }, 403);
          }
          const body = JSON.parse(String(init.body || '{}'));
          calls.push({ url, body });
          if (url.endsWith('/decision') && body.decisionStatus === 'approved') {
            return makeJsonResponse({ decision: dec1, loan: { id: 'LN-NEW-99' } });
          }
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    // TAB: RISK (pre-selected via ?tab=risk)
    expect(screen.getByText(/76\/100 · Moderate Risk/i)).toBeInTheDocument();
    expect(screen.getByText(/Threshold & Policy Alerts/i)).toBeInTheDocument();
    expect(screen.getByText(/Illustrative Expected Loss/i)).toBeInTheDocument();
    expect(screen.getByText(/FeatureSnapshot Heuristic Reference/i)).toBeInTheDocument();
    expect(screen.getByText('N/A')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Run \/ Refresh Institution Score/i }));
    await waitFor(() => expect(calls.some((c) => c.url === '/api/risk/multi-evaluate')).toBe(true));

    failNext = true;
    fireEvent.click(screen.getByRole('button', { name: /Run \/ Refresh Institution Score/i }));
    await waitFor(() => expect(screen.getByText('Committee role required')).toBeInTheDocument());

    // TAB: FINANCIALS (no FY -> computedRatios & metricSeries)
    fireEvent.click(screen.getByRole('button', { name: 'Financials' }));
    expect(screen.getByText(/Illustrative Operating Trend/i)).toBeInTheDocument();

    // TAB: GUARANTEES
    fireEvent.click(screen.getByRole('button', { name: /Guarantees \(2\)/i }));
    expect(screen.getByText('Swiss SME Guarantee')).toBeInTheDocument();
    expect(screen.getByText('Cantonal Export Cover')).toBeInTheDocument();
    expect(screen.getAllByText('Confirmed with BG Mitte desk.').length).toBeGreaterThan(0);

    const gSelects = screen.getAllByRole('combobox');
    fireEvent.change(gSelects[1], { target: { value: 'conditional' } });
    const gSpins = screen.getAllByRole('spinbutton');
    fireEvent.change(gSpins[0], { target: { value: '' } });
    fireEvent.change(gSpins[1], { target: { value: '' } });
    fireEvent.change(screen.getByPlaceholderText(/Private underwriter notes/i), { target: { value: 'Need signed guarantee letter' } });

    failNext = true;
    fireEvent.click(screen.getByRole('button', { name: 'Save Bank Guarantee Review' }));
    await waitFor(() => expect(screen.getAllByText('Committee role required').length).toBeGreaterThan(0));

    fireEvent.change(gSpins[0], { target: { value: '70' } });
    fireEvent.change(gSpins[1], { target: { value: '315000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Bank Guarantee Review' }));
    await waitFor(() => expect(calls.some((c) => c.url === '/api/guarantees/bank/reviews')).toBe(true));

    // TAB: INTERACTIONS
    fireEvent.click(screen.getByRole('button', { name: 'Interactions' }));
    expect(screen.getByText('Uploaded updated financials.')).toBeInTheDocument();
    // Submit empty message (early return)
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(calls.some((c) => c.url === '/api/messages')).toBe(false);
    // Send valid message
    fireEvent.change(screen.getByPlaceholderText(/Send message to borrower/i), { target: { value: 'Received, thank you.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(calls.some((c) => c.url === '/api/messages')).toBe(true));

    // TAB: DECISION & OFFER
    fireEvent.click(screen.getByRole('button', { name: /Decision & Offer/i }));
    expect(screen.getByText('Recorded Institution Decision History')).toBeInTheDocument();

    const decSelects = screen.getAllByRole('combobox');
    fireEvent.change(decSelects[1], { target: { value: 'recommend_approve' } });
    fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '5.1' } });
    const decTextareas = screen.getAllByRole('textbox');
    fireEvent.change(decTextareas[0], { target: { value: 'DSCR >= 1.20x' } });
    fireEvent.change(decTextareas[1], { target: { value: 'Approved with strong coverage.' } });
    const createLoanCheckbox = screen.getByRole('checkbox');
    fireEvent.click(createLoanCheckbox); // toggle off
    fireEvent.click(createLoanCheckbox); // toggle back on

    // Send indicative offer
    fireEvent.click(screen.getByRole('button', { name: /Send indicative offer/i }));
    await waitFor(() => expect(calls.some((c) => c.url === '/api/offers')).toBe(true));

    // Submit recommendation
    fireEvent.click(screen.getByRole('button', { name: 'Submit recommendation' }));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith('/decision'))).toBe(true));

    // Record approval (creates loan toast)
    fireEvent.click(screen.getByRole('button', { name: /Record approval/i }));
    await waitFor(() => expect(screen.getByText(/LN-NEW-99/i)).toBeInTheDocument());

    // Record decline -> 403 role-gate error
    failNext = true;
    fireEvent.click(screen.getByRole('button', { name: /Record decline/i }));
    await waitFor(() => expect(screen.getAllByText('Committee role required').length).toBeGreaterThan(0));
  });

  it('handles FR translations, action=request-evidence, leasing/factoring empty blocks, unbalanced/incomplete FY, empty states, and null-score risk', async () => {
    // 1. Leasing institution without assetLeaseDetails, unbalanced FY, ?action=request-evidence, FR mode
    const fyUnbalanced = makeBalancedFY({ netFixedAssets: 1500000 }); // off by 200k
    const ws1 = makeWorkspace({
      organizations: makeOrganizations({
        'org-lender-helvetia': { institutionType: 'leasing' },
      }),
      applications: [
        makeApplication({
          collateralInfo: undefined,
          expectedProjectRevenue: undefined,
          assignedOfficerName: undefined,
        }),
      ],
      applicationParticipations: [],
      companies: [], // triggers company?.legalName ?? 'Emprunteur' and company missing branches!
      financialYears: [fyUnbalanced],
      riskEvaluations: [
        makeRiskEval({ overallScore: null, riskClass: 'Informational Only', thresholdWarnings: [], expectedLoss: undefined }),
      ],
      collaterals: [],
      guaranteeApplications: [],
      bankGuaranteeReviews: [],
      messages: [],
      decisions: [],
      sourcesUses: [],
    });

    const { unmount: u1 } = await renderRoutedPage(<LenderCaseDetail />, {
      route: '/lender/applications/FIN-2026-000145?action=request-evidence',
      pathPattern: '/lender/applications/:id',
      workspace: ws1,
      lang: 'fr',
    });

    // Modal auto-opened from ?action=request-evidence on documents tab
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Annuler' }));

    // Check Summary tab (leasing empty block, no bureau)
    fireEvent.click(screen.getByRole('button', { name: 'Synthèse' }));
    expect(screen.getByText(/Aucun état des équipements joint/i)).toBeInTheDocument();
    expect(screen.getByText(/Aucun flux externe connecté/i)).toBeInTheDocument();

    // Check Financials tab (unbalanced FY difference)
    fireEvent.click(screen.getByRole('button', { name: 'États financiers' }));
    expect(screen.getByText(/Écart/i)).toBeInTheDocument();

    // Check Collateral empty state + submit form via Enter/submit event (hits !targetId guard)
    fireEvent.click(screen.getByRole('button', { name: /Sûretés \(0\)/i }));
    expect(screen.getByText(/Aucun actif ou sûreté/i)).toBeInTheDocument();
    const emptyColForm = screen.getByRole('button', { name: /Enregistrer l’évaluation de sûreté/i }).closest('form')!;
    fireEvent.submit(emptyColForm);
    await waitFor(() => expect(screen.getByText(/Sélectionnez d’abord une sûreté partagée/i)).toBeInTheDocument());

    // Check Risk tab (null overallScore) + click Run Score with missing company (hits company?.legalName ?? application.id)
    fireEvent.click(screen.getByRole('button', { name: /Risque \(Éval\.\)/i }));
    expect(screen.getByText('Informational Only')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Calculer \/ actualiser le score/i }));
    await waitFor(() => expect(screen.getByText(/finalisée pour FIN-2026-000145/i)).toBeInTheDocument());

    // Check Guarantees empty state
    fireEvent.click(screen.getByRole('button', { name: /Garanties \(0\)/i }));
    expect(screen.getByText(/Aucun dossier de garantie partagé/i)).toBeInTheDocument();

    // Check Interactions empty messages
    fireEvent.click(screen.getByRole('button', { name: 'Échanges' }));
    expect(screen.getByText(/Aucun message échangé/i)).toBeInTheDocument();

    // Check Decision empty history + offer with missing company
    fireEvent.click(screen.getByRole('button', { name: /Décision & Offre/i }));
    expect(screen.getByText(/Aucune décision enregistrée/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Envoyer offre indicative/i }));
    await waitFor(() => expect(screen.getByText(/l’entreprise/i)).toBeInTheDocument());
    u1();

    // 2. Factoring institution without factoringDetails + incomplete balance sheet FY + FR candidate/collateral/guarantee/decision status maps (including unmapped fallbacks)
    const fyIncomplete: FinancialYearRecord = makeBalancedFY({
      id: 'fy-inc',
      companyId: 'comp-alpine',
      fiscalYear: 2025,
      label: 'FY 2025',
      currency: 'CHF',
      accountingStandard: 'IFRS',
      validationStatus: 'unverified',
      source: 'Manual',
      netFixedAssets: null,
      inventory: null,
      tradeReceivables: null,
      otherCurrentAssets: null,
      cashAndEquivalents: null,
      shareCapital: null,
      reservesAndOtherEquity: null,
      otherEquityItems: null,
      netResult: null,
      longMediumTermDebt: null,
      otherLongTermLiabilities: null,
      shortTermBankDebt: null,
      operatingLiabilities: null,
      otherCurrentLiabilities: null,
      otherLiabilities: null,
      revenue: 500000,
      operatingCashFlow: null,
      investingCashFlow: null,
      financingCashFlow: null,
      cfads: null,
      annualDebtService: null,
    });
    const ws2 = makeWorkspace({
      organizations: makeOrganizations({
        'org-lender-helvetia': { institutionType: 'factoring' },
      }),
      financialYears: [fyIncomplete],
      documents: [
        {
          ...makeWorkspace().documents[0],
          extractedCandidates: [
            {
              ...makeWorkspace().documents[0].extractedCandidates[0],
              reviewStatus: 'needs_review', // unmapped in FR map -> fallback
            },
          ],
        },
      ],
      collaterals: [
        {
          id: 'col-fr',
          applicationId: 'FIN-2026-000145',
          assetType: 'Equipment',
          description: 'Desc',
          estimatedValue: 100000,
          currency: 'CHF',
          valuationBasis: 'Book',
          lienPriority: 'First',
          bankAssessments: [
            {
              id: 'ba-fr',
              collateralId: 'col-fr',
              bankOrgId: 'org-lender-helvetia',
              bankOrgName: 'Helvetia',
              assessedValue: 80000,
              haircutPct: 20,
              currency: 'CHF',
              status: 'custom_col' as unknown as 'declined',
              notes: 'Note',
              updatedAt: '2026-03-04T00:00:00Z',
            },
          ],
        },
      ],
      bankGuaranteeReviews: [
        {
          id: 'bgr-fr',
          financingApplicationId: 'FIN-2026-000145',
          lenderOrgId: 'org-lender-helvetia',
          lenderOrgName: 'Helvetia',
          reviewStatus: 'custom_bgr' as unknown as BankGuaranteeReview['reviewStatus'],
          confirmedCoveragePct: 50,
          confirmedCapAmount: 100000,
          currency: 'CHF',
          internalNotes: 'Note',
          reviewedBy: 'Marc',
          reviewedAt: '2026-03-04T00:00:00Z',
          isDemo: true,
        },
      ],
      decisions: [
        {
          id: 'dec-fr',
          applicationId: 'FIN-2026-000145',
          lenderOrgId: 'org-lender-helvetia',
          recommendation: 'recommend_approve',
          decisionStatus: 'draft', // unmapped in FR map -> fallback
          conditions: [],
          rationale: 'Draft rationale',
          approverName: 'Marc',
          approverRole: 'credit_analyst',
          decidedAt: '2026-03-04T00:00:00Z',
        },
      ],
    });

    await renderRoutedPage(<LenderCaseDetail />, {
      route: '/lender/applications/FIN-2026-000145',
      pathPattern: '/lender/applications/:id',
      workspace: ws2,
      lang: 'fr',
    });

    expect(screen.getByText(/Aucune balance âgée clients déposée/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'États financiers' }));
    expect(screen.getByText(/Totaux du bilan incomplets/i)).toBeInTheDocument();
    // Check Documents tab in FR: click Request item button on missing checklist row (hits FR setDocReqNote)
    fireEvent.click(screen.getByRole('button', { name: /Documents \(/i }));
    const frReqItems = screen.getAllByRole('button', { name: 'Demander' });
    fireEvent.click(frReqItems[0]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Annuler' }));

    expect(screen.getByText('needs review')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Sûretés \(/i }));
    expect(screen.getByText(/custom col/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Garanties \(/i }));
    expect(screen.getByText('custom bgr')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Décision & Offre/i }));
    expect(screen.getByText('draft')).toBeInTheDocument();
  });

  it('covers statement valOf, featureSnapshot match, null activeOrg, low factoring conc, missing dev revenue, no riskEval, and null bgr currency', async () => {
    // 1. activeOrg missing (organizations: []), FinancialStatement with items, FeatureSnapshot match, low factoring conc, no instRiskEval, no validated docs (only FY), undefined documentRequirementRules, collateral without bankAssessments, null bgr currency with cap
    const wsEdge = makeWorkspace({
      organizations: [],
      companies: [],
      applications: [
        makeApplication({
          id: 'FIN-EDGE',
          companyId: 'comp-missing',
          operatingCountry: '',
          factoringDetails: {
            totalReceivablesSubmitted: 200000,
            numberOfDebtors: 10,
            topDebtorConcentrationPct: 25,
            disputedInvoicesAmount: 0,
            duplicateInvoiceAlert: false,
          },
        }),
      ],
      financialYears: [],
      financialMetrics: [],
      financialStatements: [
        {
          id: 'stmt-edge',
          companyId: 'comp-missing',
          applicationId: 'FIN-EDGE',
          reportingPeriod: 'FY 2025',
          currency: 'CHF',
          accountingStandard: 'IFRS',
          version: 1,
          items: [
            { id: 'si-1', key: 'revenue', label: 'Rev', category: 'income_statement', value: 1000000, currency: 'CHF', reportingPeriod: 'FY 2025', source: 'Upload', validationStatus: 'validated', jurisdictionContext: 'CH', version: 1 },
          ],
        },
      ],
      featureSnapshots: [
        {
          id: 'fs-edge',
          applicationId: 'FIN-EDGE',
          companyId: 'comp-missing',
          capturedAt: '2026-03-01T00:00:00Z',
          currency: 'CHF',
          jurisdictionCode: 'CH',
          features: {
            dscr: 1.4,
            debtToEquity: 1.0,
            currentRatio: 1.5,
            revenueGrowthPct: 5,
            ebitdaMarginPct: 12,
            operatingCashFlow: 120000,
            existingDebt: 300000,
            paymentHistoryStatus: 'clean',
            companyAgeYears: 8,
            sector: 'Manufacturing',
            country: 'CH',
            amountToRevenueRatio: 0.4,
            forecastMinDscr: 1.2,
            collateralCoveragePct: 80,
          },
          missingFeatures: [],
          dataQualityStatus: 'complete',
        },
      ],
      predictions: [
        {
          id: 'pred-edge',
          applicationId: 'FIN-EDGE',
          featureSnapshotId: 'fs-edge',
          modelVersionId: 'mv-1',
          heuristicScore: 70,
          illustrativePdPct: 2.0,
          riskBand: 'Low risk',
          contributors: [],
          createdAt: '2026-03-01T00:00:00Z',
          isIllustrativeOnly: true,
        },
      ],
      riskEvaluations: [],
      documentRequirementRules: undefined,
      documents: [
        {
          ...makeWorkspace().documents[0],
          id: 'doc-edge',
          applicationId: 'FIN-EDGE',
          status: 'received',
          extractedCandidates: [
            {
              id: 'c-nocur',
              fieldKey: 'ebitda',
              label: 'EBITDA Numeric No Currency',
              value: 150000,
              currency: null,
              reportingPeriod: 'FY 2025',
              sourceFilename: 'doc.pdf',
              sourceLocation: 'p1',
              confidence: 0.9,
              reviewStatus: 'pending_review',
            },
          ],
        },
      ],
      collaterals: [
        {
          id: 'col-other',
          applicationId: 'OTHER-APP-ID',
          assetType: 'Unshared Asset',
          description: 'Not shared when activeOrg null',
          estimatedValue: 100000,
          currency: 'CHF',
          valuationBasis: 'Book',
          lienPriority: 'First',
          sharedWithOrgIds: ['org-lender-helvetia'],
        },
        {
          id: 'col-noassess',
          applicationId: 'FIN-EDGE',
          assetType: 'Equipment No Assess',
          description: 'No bankAssessments yet',
          estimatedValue: 200000,
          currency: 'CHF',
          valuationBasis: 'Book',
          lienPriority: 'First',
          bankAssessments: undefined,
        },
      ],
      bankGuaranteeReviews: [
        {
          id: 'bgr-nocur',
          financingApplicationId: 'FIN-EDGE',
          lenderOrgId: 'org-lender-helvetia',
          lenderOrgName: 'Bank',
          reviewStatus: 'verified_by_bank',
          confirmedCoveragePct: 60,
          confirmedCapAmount: 250000,
          currency: null,
          internalNotes: 'Cap without explicit currency',
          reviewedBy: 'Analyst',
          reviewedAt: '2026-03-05T00:00:00Z',
          isDemo: true,
        },
      ],
    });

    const { unmount: uEdge } = await renderRoutedPage(<LenderCaseDetail />, {
      route: '/lender/applications/FIN-EDGE',
      pathPattern: '/lender/applications/:id',
      workspace: wsEdge,
    });

    // Summary: factoring conc <= 40%
    expect(screen.getByText('25%')).toBeInTheDocument();

    // Documents: candidate with numeric value & null currency + undefined rules + empty countryCode -> 'ALL'
    fireEvent.click(screen.getByRole('button', { name: /Documents \(/i }));
    expect(screen.getByText('EBITDA Numeric No Currency')).toBeInTheDocument();

    // Collateral: Assess asset when bankAssessments is undefined -> defaults to accepted_for_lending
    fireEvent.click(screen.getByRole('button', { name: /Collateral \(1\)/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Assess asset' }));

    // Risk: no instRiskEval -> 'No institution-specific evaluation recorded yet' + Run Score with missing company
    fireEvent.click(screen.getByRole('button', { name: /Risk \(Eval\)/i }));
    expect(screen.getByText(/No institution-specific evaluation recorded yet/i)).toBeInTheDocument();
    expect(screen.getByText(/fs-edge/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Run \/ Refresh Institution Score/i }));
    await waitFor(() => expect(screen.getByText(/Completed Commercial Bank risk assessment for FIN-EDGE/i)).toBeInTheDocument());

    // Guarantees: null currency on review & cap -> falls back to application.currency
    fireEvent.click(screen.getByRole('button', { name: /Guarantees \(0\)/i }));
    expect(screen.getAllByText(/Cap without explicit currency/i).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Save Bank Guarantee Review' }));
    await waitFor(() => expect(screen.getByText(/Saved bank guarantee review/i)).toBeInTheDocument());
    uEdge();

    // 2. FR mode with missing activeOrg, development_bank without expectedProjectRevenue, custom institutionType & companySize, non-validated doc + financialYears > 0
    const wsFrEdge = makeWorkspace({
      organizations: makeOrganizations({
        'org-lender-helvetia': { institutionType: 'development_bank', name: '' },
      }),
      companies: [makeCompany({ companySize: 'custom_sz' as unknown as Company['companySize'] })],
      applications: [makeApplication({ expectedProjectRevenue: undefined })],
      documents: [{ ...makeWorkspace().documents[0], status: 'received' }],
      financialYears: [makeBalancedFY()],
    });
    const { unmount: uFr1 } = await renderRoutedPage(<LenderCaseDetail />, {
      route: '/lender/applications/FIN-2026-000145',
      pathPattern: '/lender/applications/:id',
      workspace: wsFrEdge,
      lang: 'fr',
    });
    expect(screen.getByText(/Non précisé/i)).toBeInTheDocument();
    uFr1();

    // 3. Unknown institutionType in FR + empty statements/metrics + token session without role + dynamic collateral/currency hydration
    const wsFrInst = makeWorkspace({
      organizations: makeOrganizations({
        'org-lender-helvetia': { institutionType: 'custom_inst' as unknown as InstitutionType },
      }),
      applications: [makeApplication({ currency: '' })],
      financialYears: [],
      financialStatements: [],
      financialMetrics: [],
      documents: undefined as unknown as DocumentRecord[],
      collaterals: [],
      bankGuaranteeReviews: [],
    });
    const { workspaceRef: edgeRef } = await renderRoutedPage(<LenderCaseDetail />, {
      route: '/lender/applications/FIN-2026-000145',
      pathPattern: '/lender/applications/:id',
      workspace: wsFrInst,
      session: {
        userId: 'usr-lender-helvetia',
        orgId: 'org-lender-helvetia',
        role: undefined as unknown as UserRole,
        token: 'demo-bearer-token',
      },
      lang: 'fr',
      customHandler: async (url, init) => {
        if (init?.method === 'PATCH' && url === '/api/applications/FIN-2026-000145') {
          // Hydrate collateral and currency after mount so selectedCollateralId === '' and bgrCurrency === ''
          edgeRef.current = {
            ...edgeRef.current,
            applications: [makeApplication({ currency: 'CHF' })],
            collaterals: [
              {
                id: 'col-hydrated',
                applicationId: 'FIN-2026-000145',
                assetType: 'Equipment',
                description: 'Hydrated asset',
                estimatedValue: 300000,
                currency: 'CHF',
                valuationBasis: 'Book',
                lienPriority: 'First',
              },
            ],
          };
          return makeJsonResponse({ ok: true });
        }
        if (init?.method === 'POST') {
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });
    expect(screen.getByText(/Espace établissement cloisonné/i)).toBeInTheDocument();
    // Trigger workspace refresh that hydrates collateral & currency
    fireEvent.click(screen.getByRole('button', { name: /Démarrer l’instruction/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Sûretés \(1\)/i })).toBeInTheDocument());

    // Collateral tab: documents is undefined (hits workspace?.documents ?? []) AND selectedCollateralId is '' (hits || caseCollaterals[0]?.id)
    fireEvent.click(screen.getByRole('button', { name: /Sûretés \(1\)/i }));
    expect(screen.getByText('Hydrated asset')).toBeInTheDocument();

    // Guarantees tab: bgrCurrency is '' while application.currency is 'CHF' (hits L2052 & L2100 fallback!)
    fireEvent.click(screen.getByRole('button', { name: /Garanties \(0\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /Enregistrer la revue de garantie/i }));
    await waitFor(() => expect(screen.getByText(/Revue de garantie enregistrée/i)).toBeInTheDocument());

    // Decision tab: session.role is undefined -> hits session?.role ?? 'guest' (L2145)
    fireEvent.click(screen.getByRole('button', { name: /Décision & Offre/i }));
    expect(screen.getByText(/Rôle actif :/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 8. INVESTOR DASHBOARD (src/pages/investor/InvestorDashboard.tsx)
// ===========================================================================
describe('InvestorDashboard', () => {
  it('renders KPIs, mandate snapshot, and non-binding diligence pipeline (EN & FR)', async () => {
    const ws = makeWorkspace({
      actor: {
        userId: 'usr-inv-1',
        userName: 'Elena Rossi',
        organizationId: 'org-inv-horizon',
        accountType: 'investor',
        role: 'investor_analyst',
      },
      investments: [
        makeInvestment({ id: 'INV-001', accessGrantedForViewer: true }),
        makeInvestment({ id: 'INV-002', accessGrantedForViewer: false }),
      ],
      investmentInterests: [
        makeInterest({ id: 'ii-1', opportunityId: 'INV-001', pipelineStage: 'due_diligence' }),
        makeInterest({ id: 'ii-2', opportunityId: 'INV-ORPHAN', pipelineStage: 'access_requested' }),
      ],
      accessRequests: [
        {
          id: 'ar-inv',
          applicationId: 'APP-INV-002',
          requesterOrgId: 'org-inv-horizon',
          requesterOrgName: 'Horizon Growth Capital',
          requesterAccountType: 'investor',
          requestedCategories: ['Financial Statements'],
          purpose: 'Screening',
          message: 'Requesting room',
          status: 'pending',
          requestedAt: '2026-03-01T10:00:00Z',
        },
      ],
    });

    const { unmount } = await renderRoutedPage(<InvestorDashboard />, {
      route: '/investor',
      pathPattern: '/investor',
      workspace: ws,
      session: PRESET_SESSIONS.investorHorizon,
      lang: 'en',
    });

    expect(screen.getAllByText(/Horizon Growth Capital/i).length).toBeGreaterThan(0);
    expect(screen.getByText('Alpine Robotics Series A Expansion')).toBeInTheDocument();
    expect(screen.getByText('INV-ORPHAN')).toBeInTheDocument();
    expect(screen.getByText('due diligence')).toBeInTheDocument();
    unmount();

    // FR mode + mapped & unmapped stage
    const { unmount: u2 } = await renderRoutedPage(<InvestorDashboard />, {
      route: '/investor',
      pathPattern: '/investor',
      workspace: ws,
      session: PRESET_SESSIONS.investorHorizon,
      lang: 'fr',
    });
    expect(screen.getByText('Due diligence')).toBeInTheDocument();
    expect(screen.getByText('access requested')).toBeInTheDocument();
    u2();

    // Empty interests + null workspace (exercises all mandate fallback defaults)
    await renderRoutedPage(<InvestorDashboard />, {
      route: '/investor',
      pathPattern: '/investor',
      workspace: makeWorkspace({ investments: [], investmentInterests: [] }),
      session: null,
      lang: 'en',
    });
    expect(screen.getByText('No active diligence items yet.')).toBeInTheDocument();
    expect(screen.getByText('Configurable')).toBeInTheDocument();
  });
});

// ===========================================================================
// 9. INVESTOR OPPORTUNITIES (src/pages/investor/InvestorOpportunities.tsx)
// ===========================================================================
describe('InvestorOpportunities', () => {
  it('filters opportunities, toggles shortlist save, and submits/cancels diligence access requests', async () => {
    let saved = false;
    let failNext = false;
    const postCalls: { url: string; body: Record<string, unknown> }[] = [];

    const ws = makeWorkspace({
      actor: {
        userId: 'usr-inv-1',
        userName: 'Elena Rossi',
        organizationId: 'org-inv-horizon',
        accountType: 'investor',
        role: 'investor_analyst',
      },
      investments: [
        makeInvestment({ id: 'INV-1', instrumentType: 'equity', currency: 'EUR', title: 'Robotics Equity', sector: 'Manufacturing', country: 'Switzerland', accessGrantedForViewer: true }),
        makeInvestment({
          id: 'INV-2',
          applicationId: undefined, // tests opp.applicationId || opp.id fallback
          instrumentType: 'revenue_based',
          currency: 'USD',
          title: 'SaaS RBF Note',
          sector: 'Software',
          country: 'United States',
          accessGrantedForViewer: false,
          publicTeaser: {
            ...makeInvestment().publicTeaser,
            anonymizedLabel: 'US Cloud SaaS Growth',
            instrumentType: 'revenue_based',
            currency: 'USD',
          },
        }),
        makeInvestment({
          id: 'INV-3',
          applicationId: 'APP-INV-3',
          instrumentType: 'custom_inst' as unknown as 'debt',
          currency: 'CHF',
          title: 'Private Credit Facility',
          sector: 'Healthcare',
          country: 'Germany',
          accessGrantedForViewer: false,
          publicTeaser: {
            ...makeInvestment().publicTeaser,
            anonymizedLabel: 'German MedTech Note',
          },
        }),
      ],
      organizations: makeOrganizations({
        'org-inv-horizon': { savedOpportunityIds: ['INV-1'] },
      }),
    });

    await renderRoutedPage(<InvestorOpportunities />, {
      route: '/investor/opportunities',
      pathPattern: '/investor/opportunities',
      workspace: ws,
      session: PRESET_SESSIONS.investorHorizon,
      customHandler: async (url, init) => {
        if (url === '/api/opportunities/save') {
          if (failNext) {
            failNext = false;
            return makeJsonResponse({ error: 'Save error' }, 500);
          }
          saved = !saved;
          return makeJsonResponse({ saved });
        }
        if (url === '/api/access-requests' && init?.method === 'POST') {
          postCalls.push({ url, body: JSON.parse(String(init.body || '{}')) });
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    expect(screen.getByText('Robotics Equity')).toBeInTheDocument();
    expect(screen.getByText('US Cloud SaaS Growth')).toBeInTheDocument();
    expect(screen.getByText('custom_inst')).toBeInTheDocument();

    // Filters: search, instrument, currency, savedOnly
    const search = screen.getByLabelText('Search investment opportunities');
    fireEvent.change(search, { target: { value: 'Germany' } });
    expect(screen.getByText('German MedTech Note')).toBeInTheDocument();
    expect(screen.queryByText('Robotics Equity')).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: 'NOMATCH' } });
    expect(screen.queryByText('German MedTech Note')).not.toBeInTheDocument();
    fireEvent.change(search, { target: { value: '' } });

    fireEvent.change(screen.getByLabelText('Filter by instrument type'), { target: { value: 'revenue_based' } });
    expect(screen.getByText('US Cloud SaaS Growth')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Filter by instrument type'), { target: { value: 'All' } });

    fireEvent.change(screen.getByLabelText('Filter by currency'), { target: { value: 'CHF' } });
    expect(screen.getByText('German MedTech Note')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Filter by currency'), { target: { value: 'All' } });

    fireEvent.click(screen.getByRole('button', { name: /Saved only/i }));
    expect(screen.getByText('Robotics Equity')).toBeInTheDocument();
    expect(screen.queryByText('US Cloud SaaS Growth')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Saved only/i }));

    // Save / unsave (true, false, error)
    fireEvent.click(screen.getByLabelText('Unsave opportunity'));
    await waitFor(() => expect(screen.getByText('Opportunity saved to shortlist.')).toBeInTheDocument());
    fireEvent.click(screen.getByLabelText('Unsave opportunity'));
    await waitFor(() => expect(screen.getByText('Opportunity removed from shortlist.')).toBeInTheDocument());
    failNext = true;
    fireEvent.click(screen.getAllByLabelText('Save opportunity')[0]);
    await waitFor(() => expect(screen.getByText('Save error')).toBeInTheDocument());

    // Request access modal: open on INV-2 (uses opp.id), edit fields, cancel, reopen on INV-3 (uses applicationId) & submit
    const reqBtns = screen.getAllByRole('button', { name: 'Request diligence access' });
    fireEvent.click(reqBtns[0]);
    let dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Evaluation Purpose'), { target: { value: 'Diligence pass' } });
    fireEvent.change(within(dialog).getByLabelText('Message to Company'), { target: { value: 'Please share VDR.' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(reqBtns[1]);
    fireEvent.click(screen.getByRole('button', { name: 'Submit request' }));
    await waitFor(() => expect(postCalls.some((c) => c.body.applicationId === 'APP-INV-3')).toBe(true));
  });

  it('supports FR mode, ?q= query param, and null workspace', async () => {
    await renderRoutedPage(<InvestorOpportunities />, {
      route: '/investor/opportunities?q=Alpine',
      pathPattern: '/investor/opportunities',
      workspace: makeWorkspace(),
      session: null,
      lang: 'fr',
    });
    expect(screen.getByText('Opportunités d’investissement')).toBeInTheDocument();
  });
});

// ===========================================================================
// 10. INVESTOR OPPORTUNITY DETAIL (src/pages/investor/InvestorOpportunityDetail.tsx)
// ===========================================================================
describe('InvestorOpportunityDetail', () => {
  it('handles not-found opportunity state', async () => {
    await renderRoutedPage(<InvestorOpportunityDetail />, {
      route: '/investor/opportunities/INV-MISSING',
      pathPattern: '/investor/opportunities/:id',
      workspace: makeWorkspace(),
      session: PRESET_SESSIONS.investorHorizon,
    });
    expect(screen.getByText('Opportunity not found.')).toBeInTheDocument();
  });

  it('toggles shortlist save, due diligence checklist items, and submits non-binding interest (EN)', async () => {
    let saved = false;
    let failNext = false;
    const interestCalls: Record<string, unknown>[] = [];

    const ws = makeWorkspace({
      actor: {
        userId: 'usr-inv-1',
        userName: 'Elena Rossi',
        organizationId: 'org-inv-horizon',
        accountType: 'investor',
        role: 'investor_analyst',
      },
      investments: [makeInvestment({ id: 'INV-001', accessGrantedForViewer: true })],
      investmentInterests: [makeInterest({ opportunityId: 'INV-001' })],
    });

    await renderRoutedPage(<InvestorOpportunityDetail />, {
      route: '/investor/opportunities/INV-001',
      pathPattern: '/investor/opportunities/:id',
      workspace: ws,
      session: PRESET_SESSIONS.investorHorizon,
      customHandler: async (url, init) => {
        if (url === '/api/opportunities/save') {
          if (failNext) {
            failNext = false;
            return makeJsonResponse({ error: 'Toggle failed' }, 500);
          }
          saved = !saved;
          return makeJsonResponse({ saved });
        }
        if (url === '/api/investor/interest' && init?.method === 'POST') {
          interestCalls.push(JSON.parse(String(init.body || '{}')));
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    expect(screen.getByText('Alpine Robotics Series A Expansion')).toBeInTheDocument();
    expect(screen.getByText('Saved in shortlist')).toBeInTheDocument();

    // Toggle save: true, false, error
    const saveBtn = screen.getByRole('button', { name: /Saved in shortlist/i });
    fireEvent.click(saveBtn);
    await waitFor(() => expect(screen.getByText('Saved to your investor shortlist.')).toBeInTheDocument());
    fireEvent.click(saveBtn);
    await waitFor(() => expect(screen.getByText('Removed from saved shortlist.')).toBeInTheDocument());
    failNext = true;
    fireEvent.click(saveBtn);
    await waitFor(() => expect(screen.getByText('Toggle failed')).toBeInTheDocument());

    // Toggle diligence checklist item
    fireEvent.click(screen.getByRole('button', { name: /IP Ownership & Cap Table Review/i }));

    // Edit & submit non-binding interest form
    fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '750000' } });
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'ic_review' } });
    fireEvent.change(screen.getByPlaceholderText(/Record diligence thesis/i), { target: { value: 'Ready for IC.' } });
    fireEvent.click(screen.getByRole('button', { name: /Save non-binding interest/i }));
    await waitFor(() => expect(interestCalls.length).toBe(1));
    expect(interestCalls[0].indicativeTicket).toBe(750000);
    expect(interestCalls[0].pipelineStage).toBe('ic_review');
  });

  it('handles locked teaser, missing metrics, empty checklist, unsaved state, and FR instrument fallbacks', async () => {
    // Locked teaser + empty checklist + no existingInterest + FR mapped instrument
    const wsLocked = makeWorkspace({
      actor: {
        userId: 'usr-inv-1',
        userName: 'Elena Rossi',
        organizationId: 'org-inv-horizon',
        accountType: 'investor',
        role: 'investor_analyst',
      },
      organizations: makeOrganizations({ 'org-inv-horizon': { savedOpportunityIds: undefined } }),
      investments: [
        makeInvestment({
          id: 'INV-LOCK',
          accessGrantedForViewer: false,
          instrumentType: 'revenue_based',
          diligenceChecklist: [],
        }),
      ],
      investmentInterests: [],
    });

    const { unmount } = await renderRoutedPage(<InvestorOpportunityDetail />, {
      route: '/investor/opportunities/INV-LOCK',
      pathPattern: '/investor/opportunities/:id',
      workspace: wsLocked,
      session: PRESET_SESSIONS.investorHorizon,
      lang: 'fr',
    });
    expect(screen.getByText(/Les états financiers confidentiels restent masqués/i)).toBeInTheDocument();
    expect(screen.getByText(/La liste est accessible une fois/i)).toBeInTheDocument();
    expect(screen.getByText('Enregistrer l’opportunité')).toBeInTheDocument();
    unmount();

    // Granted but missing financialMetrics + unmapped FR instrument fallback
    const wsNoMetric = makeWorkspace({
      actor: {
        userId: 'usr-inv-1',
        userName: 'Elena Rossi',
        organizationId: 'org-inv-horizon',
        accountType: 'investor',
        role: 'investor_analyst',
      },
      investments: [
        makeInvestment({
          id: 'INV-NOMETRIC',
          accessGrantedForViewer: true,
          instrumentType: 'custom_note' as unknown as 'debt',
        }),
      ],
      financialMetrics: [],
      investmentInterests: [],
    });
    await renderRoutedPage(<InvestorOpportunityDetail />, {
      route: '/investor/opportunities/INV-NOMETRIC',
      pathPattern: '/investor/opportunities/:id',
      workspace: wsNoMetric,
      session: PRESET_SESSIONS.investorHorizon,
      lang: 'fr',
    });
    expect(screen.getByText('custom note')).toBeInTheDocument();
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(3);
  });
});

// ===========================================================================
// 11. INVESTOR PORTFOLIO (src/pages/investor/InvestorPortfolio.tsx)
// ===========================================================================
describe('InvestorPortfolio', () => {
  it('groups indicative interest by currency, displays saved deals & pipeline table, and handles unsave (EN & FR)', async () => {
    let failNext = false;
    const unsaveCalls: string[] = [];

    const ws = makeWorkspace({
      actor: {
        userId: 'usr-inv-1',
        userName: 'Elena Rossi',
        organizationId: 'org-inv-horizon',
        accountType: 'investor',
        role: 'investor_analyst',
      },
      organizations: makeOrganizations({
        'org-inv-horizon': { savedOpportunityIds: ['INV-1', 'INV-2'] },
      }),
      investments: [
        makeInvestment({ id: 'INV-1', accessGrantedForViewer: true, title: 'Unlocked Deal', instrumentType: 'equity' }),
        makeInvestment({
          id: 'INV-2',
          accessGrantedForViewer: false,
          instrumentType: 'custom_inst' as unknown as 'debt',
          publicTeaser: { ...makeInvestment().publicTeaser, anonymizedLabel: 'Locked Teaser Deal' },
        }),
      ],
      investmentInterests: [
        makeInterest({ id: 'ii-1', opportunityId: 'INV-1', currency: 'EUR', indicativeTicket: 500000, pipelineStage: 'due_diligence', notes: 'Thesis confirmed' }),
        makeInterest({ id: 'ii-2', opportunityId: 'INV-2', currency: 'EUR', indicativeTicket: 300000, pipelineStage: 'ic_review', notes: '' }),
        makeInterest({ id: 'ii-3', opportunityId: 'INV-MISSING', currency: 'CHF', indicativeTicket: 250000, pipelineStage: 'access_requested', notes: 'Pending' }),
      ],
    });

    const { unmount } = await renderRoutedPage(<InvestorPortfolio />, {
      route: '/investor/portfolio',
      pathPattern: '/investor/portfolio',
      workspace: ws,
      session: PRESET_SESSIONS.investorHorizon,
      customHandler: async (url, init) => {
        if (url === '/api/opportunities/save') {
          if (failNext) {
            failNext = false;
            return makeJsonResponse({ error: 'Unsave failed' }, 500);
          }
          const body = JSON.parse(String(init?.body || '{}'));
          unsaveCalls.push(body.itemId);
          return makeJsonResponse({ saved: false });
        }
        return undefined;
      },
    });

    expect(screen.getByText(/EUR\) · 2 deals/i)).toBeInTheDocument();
    expect(screen.getByText(/CHF\) · 1 deal/i)).toBeInTheDocument();
    expect(screen.getAllByText('Unlocked Deal').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Locked Teaser Deal').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('INV-MISSING').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Open room')).toBeInTheDocument();

    // Remove saved opportunity (success + error)
    const removeBtns = screen.getAllByRole('button', { name: 'Remove' });
    fireEvent.click(removeBtns[0]);
    await waitFor(() => expect(unsaveCalls).toContain('INV-1'));

    failNext = true;
    fireEvent.click(removeBtns[1]);
    await waitFor(() => expect(screen.getByText('Unsave failed')).toBeInTheDocument());
    unmount();

    // FR mode (exercises FR stage/instrument maps & unmapped fallbacks)
    const { unmount: u2 } = await renderRoutedPage(<InvestorPortfolio />, {
      route: '/investor/portfolio',
      pathPattern: '/investor/portfolio',
      workspace: ws,
      session: PRESET_SESSIONS.investorHorizon,
      lang: 'fr',
    });
    expect(screen.getByText(/Fonds propres/i)).toBeInTheDocument();
    expect(screen.getByText(/custom inst/i)).toBeInTheDocument();
    expect(screen.getByText('Revue comité')).toBeInTheDocument();
    expect(screen.getByText('access requested')).toBeInTheDocument();
    u2();

    // Empty state & null workspace
    await renderRoutedPage(<InvestorPortfolio />, {
      route: '/investor/portfolio',
      pathPattern: '/investor/portfolio',
      workspace: makeWorkspace({ investments: [], investmentInterests: [] }),
      session: null,
    });
    expect(screen.getByText(/No saved opportunities yet/i)).toBeInTheDocument();
    expect(screen.getByText(/No non-binding expressions of interest recorded yet/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 12. PARTNER WORKSPACE PAGE (src/pages/partner/PartnerWorkspacePage.tsx)
// ===========================================================================
describe('PartnerWorkspacePage', () => {
  it('manages client invites, CPA certification, multi-client mandates, advisory dossiers, recommendations, consultation log, and services tab', async () => {
    let failNext = false;
    const calls: { url: string; method?: string; body?: Record<string, unknown> }[] = [];

    const comp1 = makeCompany({ id: 'comp-1', organizationId: 'org-biz-1', legalName: 'Alpine Precision AG' });
    const comp2 = makeCompany({ id: 'comp-2', organizationId: 'org-biz-2', legalName: 'Leman Logistics SA' });

    const bp1: BusinessPlanRecord = {
      id: 'bp-1',
      companyId: 'comp-1',
      organizationId: 'org-biz-1',
      title: 'Expansion Plan',
      version: 3,
      currency: 'CHF',
      completionPct: 80,
      lastUpdated: '2026-03-01T00:00:00Z',
      sections: {
        executiveSummary: 'Summary',
        companyOverview: '',
        productsAndServices: '',
        marketAnalysis: '',
        customerSegments: '',
        competitorAnalysis: '',
        commercialStrategy: '',
        operationalPlan: '',
        managementTeam: '',
        investmentRequirements: '',
        sourcesAndUsesNarrative: '',
        financialForecastsNarrative: '',
        cashFlowNarrative: '',
        profitabilityNarrative: '',
        financingRequirementsNarrative: '',
        riskAnalysis: '',
        implementationRoadmap: '',
      },
      projectionInputs: {
        baseRevenue: 2400000,
        annualRevenueGrowthPct: 10,
        operatingExpenseRatioPct: 70,
        personnelCostRatioPct: 20,
        plannedCapexTotal: 400000,
        requestedFinancingAmount: 300000,
        ownContributionAmount: 100000,
        financingDurationYears: 5,
        assumedInterestRatePct: 4.5,
        taxRatePct: 18,
      },
      sharedWith: [],
    };

    const adv1 = makeAdvisoryCase({ id: 'ADV-1', companyId: 'comp-1' });
    const adv2 = makeAdvisoryCase({
      id: 'ADV-2',
      companyId: 'comp-2',
      status: 'in_preparation',
      advisorStatus: 'assigned',
      questionnaire: {
        ...makeAdvisoryCase().questionnaire,
        companyName: 'Leman Logistics SA',
        financingPurpose: 'unknown_purpose' as unknown as 'equipment',
      },
      assessment: {
        ...makeAdvisoryCase().assessment,
        diagnosticRevenue: null,
        diagnosticEbitda: null,
        diagnosticDscr: null,
        diagnosticEquityToAssetsPct: null,
      },
      recommendations: [],
      communications: [],
    });

    const ws = makeWorkspace({
      actor: {
        userId: 'usr-partner-accountant',
        userName: 'Luc Moreau',
        organizationId: 'org-partner-accountant',
        accountType: 'partner',
        role: 'accountant',
      },
      companies: [comp1, comp2],
      collaboratorAuthorizations: [
        {
          id: 'auth-1',
          companyId: 'comp-1',
          partnerOrgId: 'org-partner-accountant',
          partnerOrgName: 'Fiduciaire Leman SA',
          partnerType: 'chartered_accountant',
          canEditFinancials: true,
          canEditBusinessPlan: true,
          canAccessFinancingDecisions: true,
          canAccessConfidentialDocs: true,
          status: 'active',
          grantedAt: '2026-01-10T00:00:00Z',
        },
        {
          id: 'auth-revoked-other',
          companyId: 'comp-2',
          partnerOrgId: 'org-other-partner',
          partnerOrgName: 'Other Advisory',
          partnerType: 'financial_consultant',
          canEditFinancials: false,
          canEditBusinessPlan: false,
          canAccessFinancingDecisions: false,
          canAccessConfidentialDocs: false,
          status: 'revoked',
          grantedAt: '2026-01-05T00:00:00Z',
        },
      ],
      financialYears: [
        makeBalancedFY({ id: 'fy-c1-2024', companyId: 'comp-1', fiscalYear: 2024, label: 'FY 2024' }),
        makeBalancedFY({ id: 'fy-c1-2025', companyId: 'comp-1', fiscalYear: 2025, label: 'FY 2025' }),
      ],
      businessPlans: [bp1],
      advisoryCases: [adv1, adv2],
      documents: [
        { ...makeWorkspace().documents[0], id: 'doc-c1', organizationId: 'org-biz-1' },
      ],
    });

    await renderRoutedPage(<PartnerWorkspacePage />, {
      route: '/partner?tab=clients',
      pathPattern: '/partner',
      workspace: ws,
      session: PRESET_SESSIONS.partnerAccountant,
      customHandler: async (url, init) => {
        if (init?.method === 'POST' || init?.method === 'PATCH') {
          if (failNext) {
            failNext = false;
            return makeJsonResponse({ error: 'Partner API error' }, 500);
          }
          const body = JSON.parse(String(init.body || '{}'));
          calls.push({ url, method: init.method, body });
          if (url === '/api/partner/client-invites') {
            return makeJsonResponse({
              invite: { token: 'INVITE-TOKEN-72H', clientCompanyName: body.clientCompanyName },
            });
          }
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    // Tab 1: Clients — verify both authorized client (with FY, BP, permissions) and minimal client (without auth/FY/BP)
    expect(screen.getByText('Alpine Precision AG')).toBeInTheDocument();
    expect(screen.getByText('Active Mandate')).toBeInTheDocument();
    expect(screen.getByText('Bank decisions consented')).toBeInTheDocument();
    expect(screen.getByText('Balance sheet balanced')).toBeInTheDocument();
    expect(screen.getByText('80%')).toBeInTheDocument();

    expect(screen.getByText('Leman Logistics SA')).toBeInTheDocument();
    expect(screen.getByText('Scoped Access')).toBeInTheDocument();
    expect(screen.getByText('Bank decisions restricted')).toBeInTheDocument();
    expect(screen.getByText('Not filed')).toBeInTheDocument();
    expect(screen.getByText('Not started')).toBeInTheDocument();

    // CPA Certification button: error then success
    failNext = true;
    fireEvent.click(screen.getByRole('button', { name: /Earn Certified Partner Badge/i }));
    await waitFor(() => expect(screen.getByText('Partner API error')).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: /Earn Certified Partner Badge/i }));
    await waitFor(() => expect(calls.some((c) => c.url === '/api/training/cpa-certification')).toBe(true));

    // Client Invite panel: open, fill, fail, succeed (shows token), close
    fireEvent.click(screen.getByRole('button', { name: /Invite Client Company/i }));
    fireEvent.change(screen.getByLabelText('Client Legal Name'), { target: { value: 'Horlogerie Jura SA' } });
    fireEvent.change(screen.getByLabelText('Owner / CFO Email'), { target: { value: 'cfo@jura.example' } });
    fireEvent.change(screen.getByLabelText(/Reporting Currency/i), { target: { value: 'EUR' } });

    failNext = true;
    fireEvent.click(screen.getByRole('button', { name: 'Generate Invite Link' }));
    await waitFor(() => expect(screen.getAllByText('Partner API error').length).toBeGreaterThan(0));

    fireEvent.click(screen.getByRole('button', { name: 'Generate Invite Link' }));
    await waitFor(() => expect(screen.getByText(/INVITE-TOKEN-72H/i)).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    // TAB 2: ADVISORY DOSSIERS
    fireEvent.click(screen.getByRole('button', { name: /Financing Advisory Dossiers/i }));
    expect(screen.getByText('Combine Equipment Finance & Cantonal Guarantee')).toBeInTheDocument();
    expect(screen.getByText(/Please review our FY2025 spread/i)).toBeInTheDocument();

    // Add recommendation: submit empty via form Enter first (hits early return line 159), then with rationale, default rationale, and API error
    const recInput = screen.getByPlaceholderText(/Pair 5-year equipment leasing/i);
    const recRationale = screen.getByPlaceholderText(/Rationale & supporting diagnostic/i);
    fireEvent.submit(recInput.closest('form')!);
    fireEvent.change(recInput, { target: { value: 'Split into term loan + leasing' } });
    fireEvent.change(recRationale, { target: { value: 'Optimizes collateral headroom' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Advisor Recommendation' }));
    await waitFor(() => expect(calls.some((c) => c.url === '/api/advisory/ADV-1/advisor-review')).toBe(true));

    fireEvent.change(recInput, { target: { value: 'Second recommendation without rationale' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Advisor Recommendation' }));
    await waitFor(() => expect(calls.filter((c) => c.url === '/api/advisory/ADV-1/advisor-review').length).toBe(2));

    fireEvent.change(recInput, { target: { value: 'Failing recommendation' } });
    failNext = true;
    fireEvent.click(screen.getByRole('button', { name: 'Save Advisor Recommendation' }));
    await waitFor(() => expect(screen.getAllByText('Partner API error').length).toBeGreaterThan(0));

    // Send consultation note: submit empty via form Enter first (hits early return line 138), then success + error
    const noteInput = screen.getByPlaceholderText(/Write consultation note/i);
    fireEvent.submit(noteInput.closest('form')!);
    fireEvent.change(noteInput, { target: { value: 'Prepared updated cash-flow bridge.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(calls.some((c) => c.url === '/api/advisory/ADV-1/communications')).toBe(true));

    fireEvent.change(noteInput, { target: { value: 'Will fail note' } });
    failNext = true;
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(screen.getAllByText('Partner API error').length).toBeGreaterThan(0));

    // Switch to ADV-2 (null diagnostic metrics, empty recommendations & communications, unknown purpose fallback)
    fireEvent.click(screen.getByRole('button', { name: /Leman Logistics SA/i }));
    expect(screen.getByText('No consultation messages yet.')).toBeInTheDocument();
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(4);

    // TAB 3: PRACTICE PROFILE & ADVISORY TOOLS
    fireEvent.click(screen.getByRole('button', { name: /Practice Profile & Advisory Tools/i }));
    expect(screen.getByText('Practice Organization')).toBeInTheDocument();
    expect(screen.getByText('26 Financing Mechanisms')).toBeInTheDocument();
  });

  it('handles certified badge, empty states, FR mode, invalid tab param, and null workspace', async () => {
    // 1. Certified partner + FR mode + ?tab=advisory with 1 case (to hit FR repaymentCapacitySummary) + ?tab=services with missing subcategory/status
    const wsCert = makeWorkspace({
      actor: {
        userId: 'usr-partner-accountant',
        userName: 'Luc Moreau',
        organizationId: 'org-partner-accountant',
        accountType: 'partner',
        role: 'accountant',
      },
      organizations: makeOrganizations({
        'org-partner-accountant': {
          certifiedReadinessPartner: true,
          partnerSubcategory: undefined,
          verificationStatus: undefined as unknown as Organization['verificationStatus'],
        },
      }),
      companies: [],
      advisoryCases: [makeAdvisoryCase()],
    });

    const { unmount } = await renderRoutedPage(<PartnerWorkspacePage />, {
      route: '/partner?tab=advisory',
      pathPattern: '/partner',
      workspace: wsCert,
      session: PRESET_SESSIONS.partnerAccountant,
      lang: 'fr',
    });
    expect(screen.getByText('Partenaire Certifié')).toBeInTheDocument();
    expect(screen.getByText(/Évaluation préliminaire de capacité de remboursement/i)).toBeInTheDocument();

    // Switch to Clients (empty state) and Services (fallback subcategory & verificationStatus)
    fireEvent.click(screen.getByRole('button', { name: /Clients autorisés & Mandats/i }));
    expect(screen.getByText(/Aucun mandat client actif attribué/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Profil cabinet & Outils/i }));
    expect(screen.getByText(/Conseil & Expertise comptable/i)).toBeInTheDocument();
    expect(screen.getByText(/verified/i)).toBeInTheDocument();
    unmount();

    // 2. Empty advisory cases & invalid ?tab=unknown & null workspace
    await renderRoutedPage(<PartnerWorkspacePage />, {
      route: '/partner?tab=invalid_tab',
      pathPattern: '/partner',
      workspace: makeWorkspace({ companies: [], advisoryCases: [] }),
      session: null,
    });
    expect(screen.getByText('Advisory Practice Hub')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Financing Advisory Dossiers/i }));
    expect(screen.getByText(/No advisory dossiers available/i)).toBeInTheDocument();
    expect(screen.getByText(/Select an advisory dossier to review/i)).toBeInTheDocument();
  });
});
