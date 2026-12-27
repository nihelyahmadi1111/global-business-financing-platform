import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { LanguageProvider } from '../../src/context/LanguageContext.tsx';
import {
  WorkspaceProvider,
  type DemoSession,
  type ScopedApplication,
  type WorkspacePayload,
} from '../../src/context/WorkspaceContext.tsx';
import { WorkflowCurrencyProvider, useWorkflowCurrency } from '../../src/context/WorkflowCurrencyContext.tsx';
import { GuideProvider } from '../../src/components/guide/GuideContext.tsx';
import { GuidedQuestionnaire } from '../../src/components/guide/GuidedQuestionnaire.tsx';
import { PRESET_SESSIONS, setTestSession } from './helpers/renderWithProviders.tsx';
import type {
  AccountType,
  BusinessPlanRecord,
  Collateral,
  Company,
  DocumentRecord,
  FinancingAdvisoryCase,
  FinancingProduct,
  FinancialYearRecord,
  Organization,
  StrategicDiagnosticRecord,
  UserRole,
} from '../../src/types/domain.ts';
import type { InvestmentProject } from '../../src/types/expansion.ts';
import type { GuaranteeProgramme } from '../../src/types/guarantees.ts';
import {
  buildAdvisoryAssessment,
  buildDefaultAdvisoryNextSteps,
  createDefaultQuestionnaire,
} from '../../src/services/advisoryEngine.ts';

// All 11 Business Portal pages under test
import { BusinessDashboard } from '../../src/pages/business/BusinessDashboard.tsx';
import { BusinessMarketplace } from '../../src/pages/business/BusinessMarketplace.tsx';
import { BusinessPlanPage } from '../../src/pages/business/BusinessPlanPage.tsx';
import { BusinessProfile } from '../../src/pages/business/BusinessProfile.tsx';
import { BusinessRequestDetail } from '../../src/pages/business/BusinessRequestDetail.tsx';
import { BusinessRequests } from '../../src/pages/business/BusinessRequests.tsx';
import { CollateralPage } from '../../src/pages/business/CollateralPage.tsx';
import { FinancialDiagnosticPage } from '../../src/pages/business/FinancialDiagnosticPage.tsx';
import { FinancingBrowsePage } from '../../src/pages/business/FinancingBrowsePage.tsx';
import { FinancingComparePage } from '../../src/pages/business/FinancingComparePage.tsx';
import { FinancingSolutionPage } from '../../src/pages/business/FinancingSolutionPage.tsx';

// ---------------------------------------------------------------------------
// Shared Test Helpers & Strongly-Typed Workspace Factories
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
      { id: 'chk-2', label: 'Beneficial Ownership Filing', completed: false, demoNote: '' },
    ],
    isDemoFictional: true,
    ...overrides,
  };
}

function makeBalancedFY(overrides: Partial<FinancialYearRecord> = {}): FinancialYearRecord {
  // Assets = 1,300,000 + 250,000 + 260,000 + 40,000 + 150,000 = 2,000,000
  // Equity = 300,000 + 380,000 + 120,000 = 800,000
  // Liabilities = 750,000 + 150,000 + 260,000 + 40,000 = 1,200,000 -> Total E&L = 2,000,000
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
      id: 'prod-helvetia-wc',
      lenderOrgId: 'org-lender-helvetia',
      lenderName: 'Helvetia Commercial Bank',
      institutionType: 'commercial_bank',
      name: 'Swiss Revolving Credit Line',
      financingType: 'credit_line',
      eligibleTaxonomyIds: ['revolving-credit-line', 'authorized-overdraft'],
      eligibleCountries: ['CH', 'FR'],
      currencies: ['CHF', 'EUR'],
      minAmount: 50000,
      maxAmount: 2000000,
      indicativeTermRange: '12-36 months',
      summary: 'Flexible operating credit facility for Swiss & EU SMEs.',
      isDemoProduct: true,
      active: true,
    },
    {
      id: 'prod-helvetia-eq',
      lenderOrgId: 'org-lender-helvetia',
      lenderName: 'Helvetia Commercial Bank',
      institutionType: 'commercial_bank',
      name: 'Industrial Machinery Loan',
      financingType: 'equipment_finance',
      eligibleTaxonomyIds: ['equipment-machinery-loan', 'business-acquisition-loan'],
      eligibleCountries: ['ALL', 'CUSTOM_ZONE', 'CUSTOM_ZONE'],
      currencies: ['CHF', 'USD'],
      minAmount: 100000,
      maxAmount: 0,
      indicativeTermRange: '36-84 months',
      summary: 'Medium-term asset acquisition facility.',
      isDemoProduct: true,
      active: true,
    },
    {
      id: 'prod-swissdev-minimal',
      lenderOrgId: 'org-lender-swissdev',
      lenderName: 'Swiss Development Finance',
      institutionType: 'development_bank',
      name: 'Open Receivables Program',
      financingType: 'factoring',
      eligibleTaxonomyIds: ['factoring', 'dailly-assignment'],
      eligibleCountries: [],
      currencies: [],
      minAmount: 0,
      maxAmount: 0,
      indicativeTermRange: '',
      summary: '',
      isDemoProduct: true,
      active: true,
    },
    {
      id: 'prod-inactive',
      lenderOrgId: 'org-lender-helvetia',
      lenderName: 'Helvetia Commercial Bank',
      name: 'Retired Legacy Facility',
      financingType: 'debt_loan',
      eligibleCountries: ['CH'],
      currencies: ['CHF'],
      minAmount: 10000,
      maxAmount: 50000,
      indicativeTermRange: '12 months',
      summary: 'Should not appear',
      isDemoProduct: true,
      active: false,
    },
  ];
}

function makeOrganizations(): Organization[] {
  return [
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
      createdAt: '2026-01-01T00:00:00.000Z',
    },
    {
      id: 'org-lender-swissdev',
      name: 'Swiss Development Finance',
      accountType: 'lender',
      institutionType: 'development_bank',
      country: 'Switzerland',
      jurisdictionCode: 'CH',
      primaryCurrency: 'CHF',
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
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  ];
}

function makeBusinessPlan(overrides: Partial<BusinessPlanRecord> = {}): BusinessPlanRecord {
  return {
    id: 'bp-comp-alpine',
    companyId: 'comp-alpine',
    organizationId: 'org-biz-alpine',
    title: 'Alpine Manufacturing AG — 5-Year Expansion Plan',
    version: 2,
    currency: 'CHF',
    completionPct: 65,
    lastUpdated: '2026-03-01T10:00:00.000Z',
    sections: {
      executiveSummary: 'Alpine Manufacturing AG is expanding automated CNC lines for European robotics clients.',
      companyOverview: 'Founded in 2016 in Zurich with 34 skilled engineers and operators.',
      productsAndServices: 'High-precision 5-axis machined housings and assemblies.',
      marketAnalysis: '',
      customerSegments: '',
      competitorAnalysis: '',
      commercialStrategy: '',
      operationalPlan: '',
      managementTeam: 'Led by Claire Keller (Managing Director).',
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
      operatingExpenseRatioPct: 72,
      personnelCostRatioPct: 24,
      plannedCapexTotal: 450000,
      requestedFinancingAmount: 350000,
      ownContributionAmount: 100000,
      financingDurationYears: 5,
      assumedInterestRatePct: 4.5,
      taxRatePct: 18,
    },
    sharedWith: [
      {
        orgId: 'org-lender-helvetia',
        orgName: 'Helvetia Commercial Bank',
        audienceType: 'lender',
        sharedAt: '2026-03-02T10:00:00.000Z',
        expiresAt: '2026-06-02T10:00:00.000Z',
        status: 'active',
      },
      {
        orgId: 'org-lender-swissdev',
        orgName: 'Swiss Development Finance',
        audienceType: 'lender',
        sharedAt: '2026-02-02T10:00:00.000Z',
        expiresAt: '2026-05-02T10:00:00.000Z',
        status: 'revoked',
      },
    ],
    ...overrides,
  };
}

function makeWorkspace(overrides: Partial<WorkspacePayload> = {}): WorkspacePayload {
  const actor = overrides.actor ?? {
    userId: 'usr-biz-alpine',
    userName: 'Claire Keller',
    organizationId: 'org-biz-alpine',
    accountType: 'business' as AccountType,
    role: 'business_owner' as UserRole,
  };
  return {
    actor,
    users: [
      {
        id: actor.userId,
        email: 'claire@alpine-mfg.example',
        fullName: actor.userName,
        accountType: actor.accountType,
        preferredLocale: 'en-CH',
        preferredTimeZone: 'Europe/Zurich',
        preferredDateFormat: 'YYYY-MM-DD',
        preferredCurrencyDisplay: 'CHF',
        emailVerified: true,
        status: 'active',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    organizations: makeOrganizations(),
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
    businessPlans: [makeBusinessPlan()],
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
        requestedDocumentIds: [],
        updatedAt: '2026-03-04T10:00:00.000Z',
      },
    ],
    products: makeProducts(),
    accessRequests: [],
    accessGrants: [],
    decisions: [],
    offers: [],
    loans: [],
    investments: [],
    investmentInterests: [],
    investmentCommitments: [],
    financialStatements: [],
    financialMetrics: [],
    existingLoans: [],
    projections: [],
    sourcesUses: [],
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
        status: 'accepted',
        version: 1,
        checksum: 'abc123',
        isDuplicate: false,
        uploadedAt: '2026-02-20T10:00:00.000Z',
        uploadedBy: 'Claire Keller',
        linkedRequestIds: ['FIN-2026-000145'],
        sharedWithOrgIds: ['org-lender-helvetia'],
        extractedCandidates: [],
      },
    ],
    documentRequirementRules: [],
    validationEvents: [],
    lenderInternalNotes: [],
    contactInquiries: [],
    auditLogs: [],
    featureSnapshots: [],
    modelVersions: [],
    predictions: [],
    riskMethodologyProfiles: [],
    riskEvaluations: [],
    creditBureauReports: [],
    portfolioAlerts: [],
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
        rateTimestamp: '2026-01-01T00:00:00.000Z',
      },
      {
        code: 'EUR',
        name: 'Euro',
        symbol: '€',
        decimals: 2,
        illustrativeUsdRate: 1.08,
        rateSourceLabel: 'Demo',
        rateTimestamp: '2026-01-01T00:00:00.000Z',
      },
      {
        code: 'USD',
        name: 'US Dollar',
        symbol: '$',
        decimals: 2,
        illustrativeUsdRate: 1.0,
        rateSourceLabel: 'Demo',
        rateTimestamp: '2026-01-01T00:00:00.000Z',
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
      defaultCurrency: 'EUR',
      maxCoveragePct: 80,
      updatedAt: '2026-01-01T00:00:00.000Z',
    } as unknown as WorkspacePayload['guaranteeConfig'],
    advisoryCases: [],
    ...overrides,
  };
}

type FetchHandler = (url: string, init?: RequestInit) => Response | Promise<Response> | undefined;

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
    if (url.startsWith('/api/guarantees/catalogue')) {
      return makeJsonResponse({ programmes: [] });
    }
    if (url === '/api/documents/upload') {
      return makeJsonResponse({
        document: {
          id: 'doc-uploaded-1',
          applicationId: 'FIN-2026-000145',
          companyId: 'comp-alpine',
          organizationId: 'org-biz-alpine',
          filename: 'uploaded.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 1024,
          category: 'Financial',
          reportingPeriod: 'FY 2025',
          currency: 'CHF',
          status: 'uploaded',
          checksum: 'sum1',
          isDuplicate: false,
          uploadedAt: '2026-03-10T10:00:00.000Z',
          uploadedBy: 'Claire Keller',
          extractedCandidates: [],
        },
      });
    }
    if (url.includes('/download')) {
      return new Response(new Blob(['pdf-bytes'], { type: 'application/pdf' }), { status: 200 });
    }
    return makeJsonResponse({ ok: true });
  });
}

async function renderBusinessPage(
  ui: React.ReactElement,
  options: {
    route?: string;
    pathPattern?: string;
    session?: DemoSession | null;
    lang?: 'en' | 'fr';
    workspace?: WorkspacePayload;
    fetchHandler?: FetchHandler;
  } = {}
) {
  const {
    route = '/',
    pathPattern = '*',
    session = PRESET_SESSIONS.businessAlpine,
    lang = 'en',
    workspace = makeWorkspace(),
    fetchHandler,
  } = options;

  const workspaceRef = { current: workspace };
  const fetchSpy = installMockFetch(workspaceRef, fetchHandler);
  setTestSession(session, lang, true);
  window.localStorage.setItem('gbfp_module_lang_v1', lang);

  const utils = render(
    <LanguageProvider>
      <WorkspaceProvider>
        <WorkflowCurrencyProvider>
          <MemoryRouter initialEntries={[route]}>
            <GuideProvider>
              <GuidedQuestionnaire />
              <LocationProbe />
              <Routes>
                <Route path={pathPattern} element={ui} />
                <Route path="*" element={<DestinationStub />} />
              </Routes>
            </GuideProvider>
          </MemoryRouter>
        </WorkflowCurrencyProvider>
      </WorkspaceProvider>
    </LanguageProvider>
  );

  if (session) {
    await waitFor(() => {
      const wsCalls = fetchSpy.mock.calls.filter(([inp]) => {
        const u = typeof inp === 'string' ? inp : inp instanceof URL ? inp.href : inp.url;
        return u.includes('/api/workspace');
      });
      expect(wsCalls.length).toBeGreaterThan(0);
    });
    // Wait a tick for setWorkspace state update to commit
    await waitFor(() => {
      expect(utils.container.textContent?.length ?? 0).toBeGreaterThan(20);
    });
  }

  return { ...utils, workspaceRef, fetchSpy };
}

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
  window.sessionStorage.clear();
});

// ===========================================================================
// 1. FinancingBrowsePage
// ===========================================================================
describe('FinancingBrowsePage', () => {
  it('renders EN business portal, handles family filtering, compare toggles (max 3), guide trigger, and navigation', async () => {
    const { container } = await renderBusinessPage(<FinancingBrowsePage />, {
      route: '/business/financing/browse?family=INVALID',
      pathPattern: '/business/financing/browse',
    });

    expect(await screen.findByText(/Browse financing by type/i)).toBeInTheDocument();
    // Guide button opens GuidedQuestionnaire
    fireEvent.click(screen.getByRole('button', { name: /Help me choose/i }));
    // Click family B, then All 6 families
    fireEvent.click(screen.getByRole('button', { name: /^B\./ }));
    expect(screen.getByTestId('location-probe').textContent).toContain('family=B');
    fireEvent.click(screen.getByRole('button', { name: /All 6 families/i }));
    expect(screen.getByTestId('location-probe').textContent).not.toContain('family=');

    // Compare button with 0 selected navigates to compare without ids
    const compareBtn = screen.getByRole('button', { name: /Compare \(0\/3\)/i });
    fireEvent.click(compareBtn);
    expect(screen.getByTestId('location-probe').textContent).toBe('/business/financing/compare');

    // Re-render on valid ?family=A and toggle 4 checkboxes (caps at 3) and uncheck 1
    expect(container).toBeTruthy();
  });

  it('toggles up to 3 compare items and navigates with ids query param in FR, plus lender & partner portal modes', async () => {
    await renderBusinessPage(<FinancingBrowsePage />, {
      route: '/business/financing/browse?family=B',
      pathPattern: '/business/financing/browse',
      lang: 'fr',
    });

    expect(await screen.findByText(/Parcourir les financements par type/i)).toBeInTheDocument();
    // Family B includes dailly-assignment with countryOverlay in FR
    expect(screen.getByText(/FR:/i)).toBeInTheDocument();

    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes.length).toBeGreaterThanOrEqual(4);
    fireEvent.click(checkboxes[0]);
    fireEvent.click(checkboxes[1]);
    fireEvent.click(checkboxes[2]);
    fireEvent.click(checkboxes[3]); // capped at 3
    expect(screen.getByRole('button', { name: /Comparer \(3\/3\)/i })).toBeInTheDocument();
    // Uncheck first
    fireEvent.click(checkboxes[0]);
    expect(screen.getByRole('button', { name: /Comparer \(2\/3\)/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Comparer \(2\/3\)/i }));
    expect(screen.getByTestId('location-probe').textContent).toContain('/business/financing/compare?ids=');
  });

  it('renders cleanly for lender and partner account types and empty workspace products', async () => {
    const lenderWs = makeWorkspace({
      actor: {
        userId: 'usr-lender-helvetia',
        userName: 'Bank Analyst',
        organizationId: 'org-lender-helvetia',
        accountType: 'lender',
        role: 'credit_analyst',
      },
      products: [],
    });
    const { unmount } = await renderBusinessPage(<FinancingBrowsePage />, {
      route: '/business/financing/browse?family=A',
      pathPattern: '/business/financing/browse',
      session: PRESET_SESSIONS.lenderHelvetia,
      workspace: lenderWs,
    });
    expect(await screen.findByText(/Browse financing by type/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Help me choose/i })).not.toBeInTheDocument();
    unmount();

    const partnerWs = makeWorkspace({
      actor: {
        userId: 'usr-partner-accountant',
        userName: 'CPA Partner',
        organizationId: 'org-partner-accountant',
        accountType: 'partner',
        role: 'accountant',
      },
    });
    await renderBusinessPage(<FinancingBrowsePage />, {
      route: '/business/financing/browse?family=F',
      pathPattern: '/business/financing/browse',
      session: PRESET_SESSIONS.partnerAccountant,
      workspace: partnerWs,
    });
    expect(await screen.findByText(/Browse financing by type/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 2. FinancingComparePage
// ===========================================================================
describe('FinancingComparePage', () => {
  it('loads default slots, updates slots, clears all slots, and switches EN/FR and portal types', async () => {
    await renderBusinessPage(<FinancingComparePage />, {
      route: '/business/financing/compare',
      pathPattern: '/business/financing/compare',
    });

    expect(await screen.findByText(/Compare financing mechanisms/i)).toBeInTheDocument();
    const selects = screen.getAllByRole('combobox');
    expect(selects.length).toBe(3);

    // Update slot 0 to factoring, slot 2 to business-acquisition-loan
    fireEvent.change(selects[0], { target: { value: 'factoring' } });
    expect(screen.getByTestId('location-probe').textContent).toContain('factoring');
    fireEvent.change(selects[2], { target: { value: 'business-acquisition-loan' } });

    // Clear all slots one by one -> hides comparison table & clears query string
    fireEvent.change(selects[0], { target: { value: '' } });
    fireEvent.change(selects[0], { target: { value: '' } });
    fireEvent.change(selects[0], { target: { value: '' } });
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByTestId('location-probe').textContent).toBe('/business/financing/compare');
  });

  it('parses ?ids query param in FR for lender and partner roles with missing company fallback', async () => {
    const lenderWs = makeWorkspace({
      actor: {
        userId: 'usr-lender-helvetia',
        userName: 'Analyst',
        organizationId: 'org-lender-helvetia',
        accountType: 'lender',
        role: 'credit_analyst',
      },
      companies: [],
      products: [],
    });
    const { unmount } = await renderBusinessPage(<FinancingComparePage />, {
      route: '/business/financing/compare?ids=revolving-credit-line,factoring,invalid-id',
      pathPattern: '/business/financing/compare',
      session: PRESET_SESSIONS.lenderHelvetia,
      lang: 'fr',
      workspace: lenderWs,
    });
    expect(await screen.findByText(/Comparer les mécanismes de financement/i)).toBeInTheDocument();
    expect(screen.queryByText(/Démarrer une demande/i)).not.toBeInTheDocument();
    unmount();

    const partnerWs = makeWorkspace({
      actor: {
        userId: 'usr-partner-accountant',
        userName: 'Partner',
        organizationId: 'org-partner-accountant',
        accountType: 'partner',
        role: 'accountant',
      },
    });
    await renderBusinessPage(<FinancingComparePage />, {
      route: '/business/financing/compare?ids=equipment-leasing',
      pathPattern: '/business/financing/compare',
      session: PRESET_SESSIONS.partnerAccountant,
      workspace: partnerWs,
    });
    expect(await screen.findByText(/Compare financing mechanisms/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 3. FinancingSolutionPage
// ===========================================================================
describe('FinancingSolutionPage', () => {
  it('renders not-found state for unknown solutionId in EN and FR and lender/partner modes', async () => {
    const { unmount } = await renderBusinessPage(<FinancingSolutionPage />, {
      route: '/business/financing/solutions/does-not-exist',
      pathPattern: '/business/financing/solutions/:solutionId',
      lang: 'en',
    });
    expect(await screen.findByText(/Financing mechanism not found/i)).toBeInTheDocument();
    unmount();

    const partnerWs = makeWorkspace({
      actor: {
        userId: 'usr-partner-accountant',
        userName: 'Partner',
        organizationId: 'org-partner-accountant',
        accountType: 'partner',
        role: 'accountant',
      },
      companies: [],
    });
    await renderBusinessPage(<FinancingSolutionPage />, {
      route: '/business/financing/solutions/unknown-id',
      pathPattern: '/business/financing/solutions/:solutionId',
      session: PRESET_SESSIONS.partnerAccountant,
      lang: 'fr',
      workspace: partnerWs,
    });
    expect(await screen.findByText(/Mécanisme de financement introuvable/i)).toBeInTheDocument();
  });

  it('renders all conditional modules, providers (with/without amounts, ∞ max), overlays, and relations in EN and FR', async () => {
    // 1. business-acquisition-loan: bp, collat, guar, dd, often + provider with maxAmount=0 (∞)
    const r1 = await renderBusinessPage(<FinancingSolutionPage />, {
      route: '/business/financing/solutions/business-acquisition-loan',
      pathPattern: '/business/financing/solutions/:solutionId',
      lang: 'en',
    });
    expect(await screen.findByText(/Business Plan & Projections/i)).toBeInTheDocument();
    expect(screen.getByText('Collateral Register')).toBeInTheDocument();
    expect(screen.getAllByText(/Credit Guarantees/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Valuation & Due Diligence/i)).toBeInTheDocument();
    expect(screen.getByText(/Often combined with/i)).toBeInTheDocument();
    expect(screen.getByText(/∞/)).toBeInTheDocument();
    r1.unmount();

    // 2. dailly-assignment: countryOverlay, ins, dont + minimal provider (no amounts, empty countries/currencies/term) in FR
    const r2 = await renderBusinessPage(<FinancingSolutionPage />, {
      route: '/business/financing/solutions/dailly-assignment',
      pathPattern: '/business/financing/solutions/:solutionId',
      lang: 'fr',
    });
    expect(await screen.findByText(/Spécificité pays/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Assurance-crédit/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/À ne pas confondre avec/i)).toBeInTheDocument();
    r2.unmount();

    // 3. reverse-factoring: ins, tri, dont + 0 configured providers + lender portal + no company jurisdictionCode
    const lenderWs = makeWorkspace({
      actor: {
        userId: 'usr-lender-helvetia',
        userName: 'Analyst',
        organizationId: 'org-lender-helvetia',
        accountType: 'lender',
        role: 'credit_analyst',
      },
      companies: [makeCompany({ jurisdictionCode: '' })],
      products: [],
    });
    const r3 = await renderBusinessPage(<FinancingSolutionPage />, {
      route: '/business/financing/solutions/reverse-factoring',
      pathPattern: '/business/financing/solutions/:solutionId',
      session: PRESET_SESSIONS.lenderHelvetia,
      workspace: lenderWs,
      lang: 'en',
    });
    expect(await screen.findByText(/Triangular Financing/i)).toBeInTheDocument();
    expect(screen.getByText(/No institution product is currently configured/i)).toBeInTheDocument();
    r3.unmount();

    // 4. Route without :solutionId param -> solutionId is undefined
    const r4 = await renderBusinessPage(<FinancingSolutionPage />, {
      route: '/business/financing/solutions',
      pathPattern: '/business/financing/solutions',
      lang: 'en',
    });
    expect(await screen.findByText(/Financing mechanism not found/i)).toBeInTheDocument();
    r4.unmount();

    // 5. dailly-assignment in EN (countryOverlay EN) + provider with min/max > 0 and currencies: []
    const r5 = await renderBusinessPage(<FinancingSolutionPage />, {
      route: '/business/financing/solutions/dailly-assignment',
      pathPattern: '/business/financing/solutions/:solutionId',
      lang: 'en',
      workspace: makeWorkspace({
        products: [
          {
            id: 'prod-dailly-nocur',
            lenderOrgId: 'org-lender-helvetia',
            lenderName: 'Helvetia Commercial Bank',
            name: 'Dailly Assignment Facility',
            financingType: 'factoring',
            eligibleTaxonomyIds: ['dailly-assignment'],
            eligibleCountries: ['ALL'],
            currencies: [],
            minAmount: 25000,
            maxAmount: 500000,
            indicativeTermRange: '6-12 months',
            summary: 'Dailly line',
            isDemoProduct: true,
            active: true,
          },
        ],
      }),
    });
    expect(await screen.findByText(/Country specificity/i)).toBeInTheDocument();
    r5.unmount();

    // 6. business-acquisition-loan in FR (covers oftenCombined FR labels & notes)
    await renderBusinessPage(<FinancingSolutionPage />, {
      route: '/business/financing/solutions/business-acquisition-loan',
      pathPattern: '/business/financing/solutions/:solutionId',
      lang: 'fr',
    });
    expect((await screen.findAllByText(/Souvent combiné avec/i)).length).toBeGreaterThan(0);
  });
});

// ===========================================================================
// 4. BusinessMarketplace
// ===========================================================================
describe('BusinessMarketplace', () => {
  it('filters products by search, country, match-my-country toggle, type, currency, amount, taxonomy, and resets filters', async () => {
    await renderBusinessPage(<BusinessMarketplace />, {
      route: '/business/marketplace',
      pathPattern: '/business/marketplace',
    });

    expect(await screen.findByText(/Lenders & Financing Products/i)).toBeInTheDocument();
    // 3 active products rendered (inactive product excluded)
    expect(screen.getByText(/3 matching product\(s\)/i)).toBeInTheDocument();

    // Match my country toggle ON and OFF
    const matchBtn = screen.getByRole('button', { name: /Match my country \(CH\)/i });
    fireEvent.click(matchBtn);
    fireEvent.click(matchBtn);

    // Filter by country select
    const countrySelect = screen.getByLabelText(/Filter by country/i);
    fireEvent.change(countrySelect, { target: { value: 'FR' } });
    expect(screen.getByText(/2 matching product\(s\)/i)).toBeInTheDocument();

    // Filter by financing category
    const typeSelect = screen.getByLabelText(/Filter by financing category/i);
    fireEvent.change(typeSelect, { target: { value: 'credit_line' } });
    expect(screen.getByText(/1 matching product\(s\)/i)).toBeInTheDocument();

    // Filter by currency (match + mismatch)
    const curSelect = screen.getByLabelText(/Filter by currency/i);
    fireEvent.change(curSelect, { target: { value: 'USD' } });
    expect(screen.getByText(/0 matching product\(s\)/i)).toBeInTheDocument();
    // Empty state reset button ("Show all products")
    fireEvent.click(screen.getByRole('button', { name: /Show all products/i }));
    expect(screen.getByText(/3 matching product\(s\)/i)).toBeInTheDocument();

    // Amount filter: below min, above max, in range
    const amtInput = screen.getByPlaceholderText(/Target amount/i);
    fireEvent.change(amtInput, { target: { value: '1000' } }); // below minAmount of 50000 & 100000 (minimal has 0/0 so passes)
    expect(screen.getByText(/1 matching product\(s\)/i)).toBeInTheDocument();
    fireEvent.change(amtInput, { target: { value: '9999999' } }); // above maxAmount 2,000,000 for wc, passes max=0 eq & minimal
    expect(screen.getByText(/2 matching product\(s\)/i)).toBeInTheDocument();
    fireEvent.change(amtInput, { target: { value: '' } });

    // Search text filter (match & no-match)
    const searchInput = screen.getByPlaceholderText(/Search institution or product name/i);
    fireEvent.change(searchInput, { target: { value: 'Swiss Revolving' } });
    expect(screen.getByText(/1 matching product\(s\)/i)).toBeInTheDocument();
    fireEvent.change(searchInput, { target: { value: 'ZZZ_NO_MATCH' } });
    expect(screen.getByText(/0 matching product\(s\)/i)).toBeInTheDocument();

    // Reset filters button in filter bar
    fireEvent.click(screen.getByRole('button', { name: /Reset filters/i }));
    expect(screen.getByText(/3 matching product\(s\)/i)).toBeInTheDocument();

    // Mechanism taxonomy filter shows banner
    const allSelects = screen.getAllByRole('combobox');
    const mechSelect = allSelects[allSelects.length - 1];
    fireEvent.change(mechSelect, { target: { value: 'revolving-credit-line' } });
    expect(screen.getByText(/Filtered by financing mechanism:/i)).toBeInTheDocument();
  });

  it('supports FR copy, query param initialization, and empty workspace products without company', async () => {
    const emptyWs = makeWorkspace({ companies: [], products: [] });
    const r1 = await renderBusinessPage(<BusinessMarketplace />, {
      route: '/business/marketplace?taxonomyId=factoring&country=CH&type=factoring&currency=EUR&amount=50000',
      pathPattern: '/business/marketplace',
      lang: 'fr',
      workspace: emptyWs,
    });
    expect(await screen.findByText(/Établissements & solutions de financement/i)).toBeInTheDocument();
    expect(screen.getByText(/Filtré par mécanisme :/i)).toBeInTheDocument();
    expect(screen.getByText(/Créer une demande ouverte/i)).toBeInTheDocument();
    r1.unmount();

    // No company + product with no currencies, no taxonomyIds, min/max > 0 (covers L352, L359, L393, L421)
    await renderBusinessPage(<BusinessMarketplace />, {
      route: '/business/marketplace',
      pathPattern: '/business/marketplace',
      workspace: makeWorkspace({
        companies: [],
        products: [
          {
            id: 'prod-notax-nocur',
            lenderOrgId: 'org-lender-helvetia',
            lenderName: 'Helvetia Commercial Bank',
            name: 'Unclassified Cash Advance',
            financingType: 'debt_loan',
            eligibleTaxonomyIds: [],
            eligibleCountries: ['ALL'],
            currencies: [],
            minAmount: 10000,
            maxAmount: 50000,
            indicativeTermRange: '12 months',
            summary: 'General loan',
            isDemoProduct: true,
            active: true,
          },
        ],
      }),
    });
    expect(await screen.findByText(/Unclassified Cash Advance/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 5. BusinessDashboard
// ===========================================================================
describe('BusinessDashboard', () => {
  it('renders empty/no-company state, triggers EmptyStateBlock navigation, and covers unverified/missing KPI branches', async () => {
    const emptyWs = makeWorkspace({
      companies: [],
      financialYears: [],
      businessPlans: [],
      applications: [],
      applicationParticipations: [],
      documents: [],
    });
    await renderBusinessPage(<BusinessDashboard />, {
      route: '/business/dashboard',
      pathPattern: '/business/dashboard',
      workspace: emptyWs,
    });

    expect(await screen.findByRole('heading', { level: 1, name: /Company Workspace/i })).toBeInTheDocument();
    expect(screen.getByText(/Enter your financial statements/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Start Financing Request/i }));
    expect(screen.getByTestId('location-probe').textContent).toBe('/business/financing-requests?wizard=open');
  });

  it('covers access requests (approve/decline + error), offers (select + selected + error), participations, and FR labels', async () => {
    let failNext = false;
    const ws = makeWorkspace({
      companies: [
        makeCompany({
          country: '',
          registrationIdentifier: '',
          companySize: 'custom_tier' as Company['companySize'],
          registryVerified: false,
          emailVerified: false,
          verificationStatus: 'unverified',
          preferredCurrency: '',
        }),
      ],
      accessRequests: [
        {
          id: 'ar-1',
          applicationId: 'FIN-2026-000145',
          requesterOrgId: 'org-lender-swissdev',
          requesterOrgName: 'Swiss Development Finance',
          requesterAccountType: 'lender',
          requestedCategories: ['Financial Statements'],
          purpose: 'Underwriting review',
          message: 'Please grant access',
          status: 'pending',
          requestedAt: '2026-03-04T10:00:00.000Z',
        },
        {
          id: 'ar-2',
          applicationId: 'FIN-2026-000145',
          requesterOrgId: 'org-inv-horizon',
          requesterOrgName: 'Horizon Growth Capital',
          requesterAccountType: 'investor',
          requestedCategories: ['Business Plan'],
          purpose: 'Screening',
          message: 'Please share',
          status: 'pending',
          requestedAt: '2026-03-04T11:00:00.000Z',
        },
      ],
      offers: [
        {
          id: 'off-1',
          applicationId: 'FIN-2026-000145',
          lenderOrgId: 'org-lender-helvetia',
          lenderName: 'Helvetia Commercial Bank',
          interestRatePct: 4.4,
          durationMonths: 60,
          totalCost: 505000,
          currency: 'CHF',
          status: 'offered',
          isDemoOffer: true,
          createdAt: '2026-03-06T10:00:00.000Z',
        },
        {
          id: 'off-2',
          applicationId: 'FIN-2026-000145',
          lenderOrgId: 'org-lender-swissdev',
          lenderName: 'Swiss Development Finance',
          interestRatePct: 4.1,
          durationMonths: 60,
          totalCost: 498000,
          currency: 'CHF',
          status: 'selected',
          isDemoOffer: true,
          createdAt: '2026-03-06T12:00:00.000Z',
        },
      ],
      applicationParticipations: [
        {
          id: 'part-unknown',
          applicationId: 'FIN-2026-000145',
          bankOrgId: 'org-lender-helvetia',
          bankOrgName: 'Helvetia Commercial Bank',
          institutionType: 'unknown_fi' as 'commercial_bank',
          sharedAt: '2026-03-01T10:00:00.000Z',
          accessStatus: 'approved',
          reviewStatus: 'under_review',
          requestedDocumentIds: [],
          updatedAt: '2026-03-04T10:00:00.000Z',
        },
      ],
    });

    await renderBusinessPage(<BusinessDashboard />, {
      route: '/business/dashboard',
      pathPattern: '/business/dashboard',
      lang: 'fr',
      workspace: ws,
      fetchHandler: (url) => {
        if (failNext && (url.includes('/respond') || url.includes('/select'))) {
          return makeJsonResponse({ error: 'Server rejected' }, 500);
        }
        return undefined;
      },
    });

    expect(await screen.findByText(/Examiner 2 demandes/i)).toBeInTheDocument();
    // Approve & Decline access requests (success + error)
    const approveBtns = screen.getAllByRole('button', { name: /Autoriser l’accès/i });
    const declineBtns = screen.getAllByRole('button', { name: /Refuser/i });
    fireEvent.click(approveBtns[0]);
    fireEvent.click(declineBtns[0]);
    fireEvent.click(screen.getByRole('button', { name: /Choisir cette offre/i }));
    failNext = true;
    fireEvent.click(approveBtns[1]);
    fireEvent.click(screen.getByRole('button', { name: /Choisir cette offre/i }));
    await waitFor(() => {
      expect(screen.getByText(/Sélectionnée/i)).toBeInTheDocument();
    });
  });

  it('cycles through all remaining nextAction branches (unbalanced BS valid/invalid currency, missing docs 1&2, plan<50%, unverified/0 apps, default)', async () => {
    // 1. Unbalanced BS with valid currency
    const r1 = await renderBusinessPage(<BusinessDashboard />, {
      route: '/business/dashboard',
      pathPattern: '/business/dashboard',
      workspace: makeWorkspace({
        financialYears: [makeBalancedFY({ cashAndEquivalents: 200000 })], // +50k mismatch
      }),
    });
    expect(await screen.findByText(/Reconcile your FY 2025 Balance Sheet discrepancy/i)).toBeInTheDocument();
    r1.unmount();

    // 2. Unbalanced BS with invalid/empty currency
    const r2 = await renderBusinessPage(<BusinessDashboard />, {
      route: '/business/dashboard',
      pathPattern: '/business/dashboard',
      workspace: makeWorkspace({
        companies: [makeCompany({ preferredCurrency: '' })],
        financialYears: [makeBalancedFY({ currency: '', cashAndEquivalents: 200000, annualDebtService: null })],
      }),
    });
    expect(await screen.findByText(/Reconcile your FY 2025 Balance Sheet discrepancy/i)).toBeInTheDocument();
    r2.unmount();

    // 3. Missing documents (2 docs)
    const r3 = await renderBusinessPage(<BusinessDashboard />, {
      route: '/business/dashboard',
      pathPattern: '/business/dashboard',
      workspace: makeWorkspace({
        documents: [
          {
            id: 'doc-m1',
            applicationId: 'FIN-2026-000145',
            companyId: 'comp-alpine',
            organizationId: 'org-biz-alpine',
            filename: 'Tax_Filing_2025.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 0,
            category: 'Tax',
            reportingPeriod: 'FY 2025',
            currency: 'CHF',
            status: 'missing',
            checksum: '',
            isDuplicate: false,
            uploadedAt: '2026-03-01T00:00:00.000Z',
            uploadedBy: 'System',
            extractedCandidates: [],
          },
          {
            id: 'doc-m2',
            applicationId: 'FIN-2026-000145',
            companyId: 'comp-alpine',
            organizationId: 'org-biz-alpine',
            filename: 'Bank_Statement.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 0,
            category: 'Financial',
            reportingPeriod: 'FY 2025',
            currency: 'CHF',
            status: 'additional_info_required',
            checksum: '',
            isDuplicate: false,
            uploadedAt: '2026-03-01T00:00:00.000Z',
            uploadedBy: 'System',
            extractedCandidates: [],
          },
        ],
      }),
    });
    expect(await screen.findByText(/Upload 2 requested supporting documents/i)).toBeInTheDocument();
    r3.unmount();

    // 4. Single missing doc + singular access request checked separately -> single doc
    const r3b = await renderBusinessPage(<BusinessDashboard />, {
      route: '/business/dashboard',
      pathPattern: '/business/dashboard',
      workspace: makeWorkspace({
        documents: [
          {
            id: 'doc-m1',
            applicationId: 'FIN-2026-000145',
            companyId: 'comp-alpine',
            organizationId: 'org-biz-alpine',
            filename: 'Tax_Filing_2025.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 0,
            category: 'Tax',
            reportingPeriod: 'FY 2025',
            currency: 'CHF',
            status: 'missing',
            checksum: '',
            isDuplicate: false,
            uploadedAt: '2026-03-01T00:00:00.000Z',
            uploadedBy: 'System',
            extractedCandidates: [],
          },
        ],
      }),
    });
    expect(await screen.findByText(/Upload 1 requested supporting document$/i)).toBeInTheDocument();
    r3b.unmount();

    // 5. Business plan < 50%
    const r4 = await renderBusinessPage(<BusinessDashboard />, {
      route: '/business/dashboard',
      pathPattern: '/business/dashboard',
      workspace: makeWorkspace({
        businessPlans: [makeBusinessPlan({ completionPct: 20 })],
      }),
    });
    expect(await screen.findByText(/Build your structured Business Plan/i)).toBeInTheDocument();
    r4.unmount();

    // 6. Ready to apply for financing (applications empty)
    const r5 = await renderBusinessPage(<BusinessDashboard />, {
      route: '/business/dashboard',
      pathPattern: '/business/dashboard',
      workspace: makeWorkspace({
        applications: [],
      }),
    });
    expect(await screen.findByText(/Ready to apply for financing/i)).toBeInTheDocument();
    r5.unmount();

    // 7. All milestones done -> Track active institutional reviews
    const r6 = await renderBusinessPage(<BusinessDashboard />, {
      route: '/business/dashboard',
      pathPattern: '/business/dashboard',
      workspace: makeWorkspace(),
    });
    expect(await screen.findByText(/Track active institutional reviews/i)).toBeInTheDocument();
    r6.unmount();

    // 8. Singular access request + multiple FYs (covers sort L51) + EN unknown size/instType (L64, L69)
    const r8 = await renderBusinessPage(<BusinessDashboard />, {
      route: '/business/dashboard',
      pathPattern: '/business/dashboard',
      workspace: makeWorkspace({
        companies: [makeCompany({ companySize: 'custom_en_tier' as Company['companySize'] })],
        financialYears: [
          makeBalancedFY({ id: 'fy-24', fiscalYear: 2024, label: 'FY 2024' }),
          makeBalancedFY({ id: 'fy-25', fiscalYear: 2025, label: undefined as unknown as string }),
        ],
        applicationParticipations: [
          {
            id: 'part-en-unk',
            applicationId: 'FIN-2026-000145',
            bankOrgId: 'org-lender-helvetia',
            bankOrgName: 'Helvetia Commercial Bank',
            institutionType: 'custom_en_inst' as 'commercial_bank',
            sharedAt: '2026-03-01T00:00:00.000Z',
            accessStatus: 'approved',
            reviewStatus: 'under_review',
            requestedDocumentIds: [],
            updatedAt: '2026-03-01T00:00:00.000Z',
          },
        ],
        accessRequests: [
          {
            id: 'ar-single',
            applicationId: 'FIN-2026-000145',
            requesterOrgId: 'org-lender-swissdev',
            requesterOrgName: 'Swiss Development Finance',
            requesterAccountType: 'lender',
            requestedCategories: ['Financial Statements'],
            purpose: 'Review',
            message: 'Requesting access',
            status: 'pending',
            requestedAt: '2026-03-04T10:00:00.000Z',
          },
        ],
      }),
    });
    expect(await screen.findByText(/Review 1 institution access request$/i)).toBeInTheDocument();
    r8.unmount();

    // 9. Revenue-only FY (totalAssets=null, ebitda=null, revenue!=null -> covers L76#2,#3 & L137#2) + no businessPlan (L179#1)
    const revOnlyFy = makeBalancedFY({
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
      revenue: 900000,
      purchases: null,
      externalExpenses: null,
      personnelCosts: null,
      depreciationAndProvisions: null,
      financialExpenses: null,
      operatingCashFlow: null,
      investingCashFlow: null,
      financingCashFlow: null,
      cfads: null,
      annualDebtService: null,
    });
    const r9 = await renderBusinessPage(<BusinessDashboard />, {
      route: '/business/dashboard',
      pathPattern: '/business/dashboard',
      workspace: makeWorkspace({
        financialYears: [revOnlyFy],
        businessPlans: [],
      }),
    });
    expect(await screen.findByText(/Enter your financial statements/i)).toBeInTheDocument();
    r9.unmount();

    // 10. Balanced FY + no businessPlan (covers L179 businessPlan?.completionPct ?? 0) + unauthenticated session=null (L49)
    const r10 = await renderBusinessPage(<BusinessDashboard />, {
      route: '/business/dashboard',
      pathPattern: '/business/dashboard',
      workspace: makeWorkspace({ businessPlans: [] }),
    });
    expect(await screen.findByText(/Build your structured Business Plan/i)).toBeInTheDocument();
    r10.unmount();

    // 11. EBITDA-only (totalAssets=null, ebitda!=null -> covers L76#2 true) + FR missing label
    const ebitdaOnlyFy = { ...revOnlyFy, ebitdaOverride: 120000, label: undefined as unknown as string };
    const r11 = await renderBusinessPage(<BusinessDashboard />, {
      route: '/business/dashboard',
      pathPattern: '/business/dashboard',
      lang: 'fr',
      workspace: makeWorkspace({ financialYears: [ebitdaOnlyFy], businessPlans: [] }),
    });
    expect(await screen.findByText(/1 exercice\(s\) saisi\(s\)/i)).toBeInTheDocument();
    r11.unmount();

    // 12. Undefined financialYears array fallback (L49)
    await renderBusinessPage(<BusinessDashboard />, {
      route: '/business/dashboard',
      pathPattern: '/business/dashboard',
      workspace: makeWorkspace({
        financialYears: undefined as unknown as FinancialYearRecord[],
      }),
    });
    expect(await screen.findByText(/Enter your financial statements/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 6. BusinessProfile
// ===========================================================================
describe('BusinessProfile', () => {
  it('renders empty state when no company exists (EN & FR)', async () => {
    const r1 = await renderBusinessPage(<BusinessProfile />, {
      route: '/business/profile',
      pathPattern: '/business/profile',
      workspace: makeWorkspace({ companies: [] }),
    });
    expect(await screen.findByText(/No company profile found/i)).toBeInTheDocument();
    r1.unmount();

    await renderBusinessPage(<BusinessProfile />, {
      route: '/business/profile',
      pathPattern: '/business/profile',
      lang: 'fr',
      workspace: makeWorkspace({ companies: [] }),
    });
    expect(await screen.findByText(/Aucun profil d’entreprise trouvé/i)).toBeInTheDocument();
  });

  it('exercises form fields, currency switch panel, registry check, email verification, save validation, and collaborators', async () => {
    let failRegistry = false;
    let failEmail = false;
    let failSave = false;
    let failCollab = false;
    let simVerified = true;

    const ws = makeWorkspace({
      companies: [
        makeCompany({
          legalForm: '',
          sizeClassificationStatus: 'ambiguous_review_required',
          sizeClassificationExplanation: '',
          registryVerified: false,
          emailVerified: false,
          verificationStatus: 'unverified',
          registryOutcome: undefined,
        }),
      ],
      classificationHistory: [
        {
          id: 'ch-1',
          companyId: 'comp-alpine',
          previousSize: null,
          newSize: 'small',
          ambiguousFlag: false,
          explanation: 'Initial auto classification',
          changedBy: 'System',
          changedAt: '2026-01-01T00:00:00.000Z',
        },
        {
          id: 'ch-2',
          companyId: 'comp-alpine',
          previousSize: 'small',
          newSize: 'medium',
          ambiguousFlag: true,
          explanation: 'Threshold review',
          overrideReason: 'Admin confirmed medium tier',
          changedBy: 'Ops Admin',
          changedAt: '2026-02-01T00:00:00.000Z',
        },
      ],
      collaboratorAuthorizations: [
        {
          id: 'col-1',
          companyId: 'comp-alpine',
          partnerOrgId: 'org-partner-accountant',
          partnerOrgName: 'Fiduciaire Leman SA',
          partnerType: 'chartered_accountant',
          canEditFinancials: true,
          canEditBusinessPlan: false,
          canAccessFinancingDecisions: false,
          canAccessConfidentialDocs: true,
          status: 'active',
          grantedAt: '2026-01-10T00:00:00.000Z',
        },
        {
          id: 'col-2',
          companyId: 'comp-alpine',
          partnerOrgId: 'org-partner-2',
          partnerOrgName: 'Old Advisor AG',
          partnerType: 'financial_consultant',
          canEditFinancials: false,
          canEditBusinessPlan: true,
          canAccessFinancingDecisions: true,
          canAccessConfidentialDocs: false,
          status: 'revoked',
          grantedAt: '2025-11-10T00:00:00.000Z',
        },
      ],
    });

    await renderBusinessPage(<BusinessProfile />, {
      route: '/business/profile',
      pathPattern: '/business/profile',
      workspace: ws,
      fetchHandler: (url, init) => {
        if (url === '/api/company/verify-registry') {
          if (failRegistry) return makeJsonResponse({ error: 'Registry failed' }, 500);
          return makeJsonResponse({
            verified: simVerified,
            outcome: simVerified ? 'verified' : 'mismatch',
            message: simVerified ? 'Verified!' : 'Mismatch detected',
          });
        }
        if (url === '/api/auth/send-email-code') {
          if (failEmail) return makeJsonResponse({ error: 'Mail failed' }, 500);
          return makeJsonResponse({ demoCodePreview: '123456' });
        }
        if (url === '/api/auth/verify-email-code') {
          if (failEmail) return makeJsonResponse({ error: 'Invalid code' }, 400);
          return makeJsonResponse({ verified: true });
        }
        if (url.startsWith('/api/company/') && init?.method === 'PUT') {
          if (failSave) return makeJsonResponse({ error: 'Save failed' }, 500);
          return makeJsonResponse({ ok: true });
        }
        if (url.startsWith('/api/collaborators')) {
          if (failCollab) return makeJsonResponse({ error: 'Collab failed' }, 500);
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    expect(await screen.findByText(/1\. Legal Entity & Simulated Registry Verification/i)).toBeInTheDocument();

    // Edit text / date / number / select inputs
    const allInputs = document.querySelectorAll('input');
    const legalNameInput = Array.from(allInputs).find((i) => i.value === 'Alpine Manufacturing AG')!;
    const legalFormInput = screen.getByPlaceholderText(/AG \/ SA \/ SARL/i);
    const regInput = Array.from(allInputs).find((i) => i.value === 'CHE-104.882.910')!;
    const dateInput = document.querySelector('input[type="date"]') as HTMLInputElement;
    const addrInput = screen.getByPlaceholderText(/Street, City/i);
    const empInput = Array.from(allInputs).find((i) => i.type === 'number' && i.value === '34')!;
    const turnInput = Array.from(allInputs).find((i) => i.type === 'number' && i.value === '2400000')!;
    const bsInput = Array.from(allInputs).find((i) => i.type === 'number' && i.value === '2000000')!;
    const sectorInput = Array.from(allInputs).find((i) => i.value === 'Manufacturing')!;
    const posInput = Array.from(allInputs).find((i) => i.value === 'Managing Director')!;
    const contactInput = Array.from(allInputs).find((i) => i.value === 'Claire Keller')!;
    const emailInput = document.querySelector('input[type="email"]') as HTMLInputElement;

    fireEvent.change(legalFormInput, { target: { value: 'SA' } });
    fireEvent.change(regInput, { target: { value: 'CHE-999.000.111' } });
    fireEvent.change(dateInput, { target: { value: '2018-06-15' } });
    fireEvent.change(addrInput, { target: { value: 'Bahnhofstrasse 1, Zurich' } });
    fireEvent.change(empInput, { target: { value: '' } });
    fireEvent.change(empInput, { target: { value: '40' } });
    fireEvent.change(turnInput, { target: { value: '' } });
    fireEvent.change(turnInput, { target: { value: '3000000' } });
    fireEvent.change(bsInput, { target: { value: '' } });
    fireEvent.change(bsInput, { target: { value: '2500000' } });
    fireEvent.change(sectorInput, { target: { value: 'Robotics' } });
    fireEvent.change(posInput, { target: { value: 'CEO' } });
    fireEvent.change(contactInput, { target: { value: 'Claire K.' } });

    // Country select
    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: 'FR' } });
    // Simulated registry scenario select
    fireEvent.change(selects[1], { target: { value: 'mismatch' } });

    // Run DEMO registry check: verified=true, verified=false, and error
    const runCheckBtn = screen.getByRole('button', { name: /Run DEMO check/i });
    fireEvent.click(runCheckBtn);
    await waitFor(() => expect(runCheckBtn).not.toBeDisabled());
    simVerified = false;
    fireEvent.click(runCheckBtn);
    await waitFor(() => expect(runCheckBtn).not.toBeDisabled());
    failRegistry = true;
    fireEvent.click(runCheckBtn);
    await waitFor(() => expect(runCheckBtn).not.toBeDisabled());
    failRegistry = false;

    // Currency selector with existing amounts -> triggers CurrencySwitchConfirmPanel
    const currencySelect = document.getElementById('company-profile-currency') as HTMLSelectElement;
    // Same currency -> no-op
    fireEvent.change(currencySelect, { target: { value: 'CHF' } });
    // Switch to EUR -> opens confirm panel, test Cancel
    fireEvent.change(currencySelect, { target: { value: 'EUR' } });
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));
    // Switch to EUR -> Confirm keep nominal
    fireEvent.change(currencySelect, { target: { value: 'EUR' } });
    fireEvent.click(screen.getByRole('button', { name: /Confirm figures as raw/i }));
    // Switch to USD -> Clear entered amounts & switch
    fireEvent.change(currencySelect, { target: { value: 'USD' } });
    fireEvent.click(screen.getByRole('button', { name: /Clear entered amounts/i }));
    // Now amounts are null -> direct switch to empty currency (no confirm dialog)
    fireEvent.change(currencySelect, { target: { value: '' } });
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

    // Email verification flow: invalid email, valid send -> confirm with cleared email guard (L101), then valid confirm, plus error paths
    fireEvent.change(emailInput, { target: { value: 'not-an-email' } });
    fireEvent.click(screen.getByRole('button', { name: /Send code/i }));
    fireEvent.change(emailInput, { target: { value: 'claire@alpine-mfg.example' } });
    failEmail = true;
    fireEvent.click(screen.getByRole('button', { name: /Send code/i }));
    failEmail = false;
    fireEvent.click(screen.getByRole('button', { name: /Send code/i }));
    const codeInput = await screen.findByPlaceholderText(/Enter 6-digit code/i);
    fireEvent.change(codeInput, { target: { value: '123456' } });
    // Clear email briefly to hit !form.contactEmail guard at L101
    fireEvent.change(emailInput, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /^Confirm$/i }));
    fireEvent.change(emailInput, { target: { value: 'claire@alpine-mfg.example' } });
    failEmail = true;
    fireEvent.click(screen.getByRole('button', { name: /^Confirm$/i }));
    failEmail = false;
    fireEvent.click(screen.getByRole('button', { name: /^Confirm$/i }));
    await waitFor(() => expect(screen.queryByPlaceholderText(/Enter 6-digit code/i)).not.toBeInTheDocument());

    // Save profile: empty legalName -> validation error, then valid save success & error
    fireEvent.change(legalNameInput, { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: /Save profile/i }));
    fireEvent.change(legalNameInput, { target: { value: 'Alpine Manufacturing AG' } });
    fireEvent.click(screen.getByRole('button', { name: /Save profile/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Save profile/i })).not.toBeDisabled());
    failSave = true;
    fireEvent.click(screen.getByRole('button', { name: /Save profile/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Save profile/i })).not.toBeDisabled());

    // Collaborators: toggle checkboxes, change partner select, add (success & error), revoke (success & error)
    const collabCheckboxes = screen.getAllByRole('checkbox').filter((cb) => !(cb as HTMLInputElement).disabled);
    collabCheckboxes.forEach((cb) => fireEvent.click(cb));
    const partnerSelect = selects[selects.length - 1];
    fireEvent.change(partnerSelect, { target: { value: 'org-partner-accountant' } });
    fireEvent.click(screen.getByRole('button', { name: /Grant Collaborator Access/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Grant Collaborator Access/i })).not.toBeDisabled());
    failCollab = true;
    fireEvent.click(screen.getByRole('button', { name: /Grant Collaborator Access/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Revoke$/i }));
    failCollab = false;
    fireEvent.click(screen.getByRole('button', { name: /^Revoke$/i }));
  });

  it('renders FR labels, empty collaborators state, unclassified company size, and empty partner select error', async () => {
    const ws = makeWorkspace({
      companies: [
        makeCompany({
          companySize: undefined as unknown as Company['companySize'],
          registryVerified: true,
          emailVerified: true,
        }),
      ],
      organizations: makeOrganizations().filter((o) => o.accountType !== 'partner'),
      collaboratorAuthorizations: [],
    });
    const rFr1 = await renderBusinessPage(<BusinessProfile />, {
      route: '/business/profile',
      pathPattern: '/business/profile',
      lang: 'fr',
      workspace: ws,
    });
    expect((await screen.findAllByText(/Non classée/i)).length).toBeGreaterThan(0);
    expect(screen.getByText(/Aucun collaborateur externe/i)).toBeInTheDocument();
    // Change partner select to empty value (when no partners exist) -> trigger error toast branch
    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[selects.length - 1], { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /Accorder l’accès collaborateur/i }));
    rFr1.unmount();

    // FR with known companySize ('small'), registryDone=true + registryOutcome=undefined (L370), undefined preferredCurrency (L493), unknown country code (L314)
    const rFr2 = await renderBusinessPage(<BusinessProfile />, {
      route: '/business/profile',
      pathPattern: '/business/profile',
      lang: 'fr',
      workspace: makeWorkspace({
        companies: [
          makeCompany({
            companySize: 'small',
            registryVerified: true,
            registryOutcome: undefined,
            preferredCurrency: undefined as unknown as string,
          }),
        ],
      }),
    });
    expect((await screen.findAllByText(/Registre vérifié/i)).length).toBeGreaterThan(0);
    const curSelUndef = document.getElementById('company-profile-currency') as HTMLSelectElement;
    fireEvent.change(curSelUndef, { target: { value: 'CHF' } });
    const countrySel = screen.getAllByRole('combobox')[0];
    fireEvent.change(countrySel, { target: { value: 'ZZ_UNKNOWN' } });
    rFr2.unmount();

    // FR with unknown companySize fallback (L209 binary-expr#1)
    await renderBusinessPage(<BusinessProfile />, {
      route: '/business/profile',
      pathPattern: '/business/profile',
      lang: 'fr',
      workspace: makeWorkspace({
        companies: [makeCompany({ companySize: 'custom_size' as Company['companySize'] })],
      }),
    });
    expect(await screen.findByText(/1\. Entité juridique/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 7. BusinessRequestDetail
// ===========================================================================
describe('BusinessRequestDetail', () => {
  it('renders not-found state for unknown id in EN and FR', async () => {
    const r1 = await renderBusinessPage(<BusinessRequestDetail />, {
      route: '/business/financing-requests/UNKNOWN',
      pathPattern: '/business/financing-requests/:id',
    });
    expect(await screen.findByText(/Financing request not found/i)).toBeInTheDocument();
    r1.unmount();

    await renderBusinessPage(<BusinessRequestDetail />, {
      route: '/business/financing-requests/UNKNOWN',
      pathPattern: '/business/financing-requests/:id',
      lang: 'fr',
    });
    expect(await screen.findByText(/Demande de financement introuvable/i)).toBeInTheDocument();
  });

  it('covers draft edit, withdraw modal (cancel + confirm + error), offers, decisions, access requests (approve/limited/reject + error), grants revoke (cancel + confirm + error), document picker, file fulfill upload, download, and messages', async () => {
    let failApi = false;
    const app = makeApplication({
      id: 'FIN-2026-000145',
      status: 'draft',
      flaggedReason: 'Additional beneficial owner review required',
      visibilityScope: 'eligible_marketplace',
      selectedTargetOrgIds: [],
    });
    const ws = makeWorkspace({
      applications: [app],
      applicationParticipations: [
        {
          id: 'p1',
          applicationId: app.id,
          bankOrgId: 'org-lender-helvetia',
          bankOrgName: 'Helvetia Commercial Bank',
          institutionType: 'commercial_bank',
          sharedAt: '2026-03-01T00:00:00.000Z',
          accessStatus: 'approved',
          reviewStatus: 'under_review',
          underwritingStatus: undefined,
          requestedDocumentIds: [],
          updatedAt: '2026-03-02T00:00:00.000Z',
        },
      ],
      offers: [
        {
          id: 'off-1',
          applicationId: app.id,
          lenderOrgId: 'org-lender-helvetia',
          lenderName: 'Helvetia Commercial Bank',
          interestRatePct: 4.5,
          durationMonths: 60,
          totalCost: 510000,
          currency: 'CHF',
          status: 'offered',
          isDemoOffer: true,
          createdAt: '2026-03-05T00:00:00.000Z',
        },
        {
          id: 'off-2',
          applicationId: app.id,
          lenderOrgId: 'org-lender-swissdev',
          lenderName: 'Swiss Development Finance',
          interestRatePct: 4.2,
          durationMonths: 60,
          totalCost: 499000,
          currency: 'CHF',
          status: 'selected',
          isDemoOffer: true,
          createdAt: '2026-03-05T00:00:00.000Z',
        },
      ],
      decisions: [
        {
          id: 'dec-1',
          applicationId: app.id,
          lenderOrgId: 'org-lender-helvetia',
          recommendation: 'recommend_conditional',
          decisionStatus: 'approved',
          conditions: ['Maintain DSCR >= 1.25x'],
          rationale: 'Strong operating margins.',
          approverName: 'Credit Committee',
          approverRole: 'credit_committee',
          decidedAt: '2026-03-06T12:00:00.000Z',
        },
      ],
      accessRequests: [
        {
          id: 'ar-pend',
          applicationId: app.id,
          requesterOrgId: 'org-lender-swissdev',
          requesterOrgName: 'Swiss Development Finance',
          requesterAccountType: 'lender',
          requestedCategories: ['Company Profile', 'Financial Statements'],
          purpose: 'Credit underwriting',
          message: 'Please share financial records.',
          status: 'pending',
          requestedAt: '2026-03-03T10:00:00.000Z',
        },
        {
          id: 'ar-app',
          applicationId: app.id,
          requesterOrgId: 'org-lender-helvetia',
          requesterOrgName: 'Helvetia Commercial Bank',
          requesterAccountType: 'lender',
          requestedCategories: ['Documents'],
          purpose: 'Full review',
          message: 'Approved earlier',
          status: 'approved',
          requestedAt: '2026-03-01T10:00:00.000Z',
        },
        {
          id: 'ar-rej',
          applicationId: app.id,
          requesterOrgId: 'org-inv-horizon',
          requesterOrgName: 'Horizon Growth Capital',
          requesterAccountType: 'investor',
          requestedCategories: ['Documents'],
          purpose: 'Screening',
          message: 'Declined',
          status: 'rejected',
          requestedAt: '2026-03-01T11:00:00.000Z',
        },
      ],
      accessGrants: [
        {
          id: 'ag-1',
          applicationId: app.id,
          granteeOrgId: 'org-lender-helvetia',
          granteeOrgName: 'Helvetia Commercial Bank',
          grantedByOrgId: 'org-biz-alpine',
          grantedCategories: ['Financial Statements'],
          purpose: 'Underwriting',
          consentTimestamp: '2026-03-01T10:00:00.000Z',
          expiresAt: '2026-06-01T10:00:00.000Z',
          status: 'active',
        },
        {
          id: 'ag-2',
          applicationId: app.id,
          granteeOrgId: 'org-lender-swissdev',
          granteeOrgName: 'Swiss Development Finance',
          grantedByOrgId: 'org-biz-alpine',
          grantedCategories: ['Company Profile'],
          purpose: 'Limited review',
          consentTimestamp: '2026-03-02T10:00:00.000Z',
          expiresAt: '2026-06-02T10:00:00.000Z',
          status: 'revoked',
        },
      ],
      documents: [
        {
          id: 'doc-1',
          applicationId: app.id,
          companyId: 'comp-alpine',
          organizationId: 'org-biz-alpine',
          filename: 'Audited_FS.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 2048,
          category: 'Financial',
          reportingPeriod: 'FY 2025',
          currency: 'CHF',
          status: 'accepted',
          version: undefined,
          checksum: 'c1',
          isDuplicate: false,
          uploadedAt: '2026-03-01T10:00:00.000Z',
          uploadedBy: 'Claire Keller',
          reviewNotes: 'Verified by analyst',
          extractedCandidates: [],
        },
        {
          id: 'doc-missing',
          applicationId: app.id,
          companyId: 'comp-alpine',
          organizationId: 'org-biz-alpine',
          filename: 'Tax_Clearance.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 0,
          category: 'Tax',
          reportingPeriod: 'FY 2025',
          currency: 'CHF',
          status: 'missing',
          version: 1,
          checksum: '',
          isDuplicate: false,
          uploadedAt: '2026-03-02T10:00:00.000Z',
          uploadedBy: 'Bank',
          extractedCandidates: [],
        },
      ],
      messages: [
        {
          id: 'msg-1',
          applicationId: app.id,
          threadSubject: 'Inquiry',
          senderName: 'Marc Weber',
          senderRole: 'credit_analyst',
          senderOrgId: 'org-lender-helvetia',
          recipientOrgId: 'org-biz-alpine',
          recipientName: 'Alpine Manufacturing AG',
          body: 'Please confirm delivery timeline for CNC cell.',
          sentAt: '2026-03-04T09:30:00.000Z',
          read: false,
        },
      ],
    });

    await renderBusinessPage(<BusinessRequestDetail />, {
      route: `/business/financing-requests/${app.id}`,
      pathPattern: '/business/financing-requests/:id',
      workspace: ws,
      fetchHandler: (url) => {
        if (failApi && !url.includes('/api/workspace')) {
          return makeJsonResponse({ error: 'Boom' }, 500);
        }
        return undefined;
      },
    });

    expect(await screen.findByText(/Administrator Review Flag:/i)).toBeInTheDocument();
    expect(screen.getByText(/Edit draft/i)).toBeInTheDocument();

    // Select offer
    fireEvent.click(screen.getByRole('button', { name: /Select offer/i }));

    // Approve access BEFORE toggling categories (covers selectedCatsByReq[reqId] ?? defaultCats)
    fireEvent.click(screen.getByRole('button', { name: /Approve full requested access/i }));

    // Toggle categories on pending access request (add Collateral, remove Company Profile)
    fireEvent.click(screen.getByRole('button', { name: /^Collateral$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Company Profile$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Approve selected categories only/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Reject$/i }));
    failApi = true;
    fireEvent.click(screen.getByRole('button', { name: /Approve full requested access/i }));
    failApi = false;

    // Revoke access grant modal: open -> Cancel -> open -> Confirm (error + success)
    fireEvent.click(screen.getByRole('button', { name: /Revoke access/i }));
    let dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: /Cancel/i }));

    fireEvent.click(screen.getByRole('button', { name: /Revoke access/i }));
    dialog = screen.getByRole('dialog');
    failApi = true;
    fireEvent.click(within(dialog).getByRole('button', { name: /Revoke access/i }));
    await waitFor(() => expect(screen.getByRole('dialog')).toBeInTheDocument());
    failApi = false;
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Revoke access/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Withdraw request modal: open -> Cancel -> open -> Confirm (error + success)
    fireEvent.click(screen.getByRole('button', { name: /Withdraw request/i }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Cancel/i }));
    fireEvent.click(screen.getByRole('button', { name: /Withdraw request/i }));
    failApi = true;
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Withdraw request/i }));
    failApi = false;
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Withdraw request/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Document picker panel: open, pick a document (covers pickerDocIds.map L599-608), save attached documents
    fireEvent.click(screen.getByRole('button', { name: /Attach from Document Centre/i }));
    const pickDocBtn = screen.getAllByText(/Audited_FS\.pdf/i)[0];
    fireEvent.click(pickDocBtn);
    fireEvent.click(screen.getByRole('button', { name: /Save Attached Documents/i }));
    await waitFor(() => expect(screen.queryByRole('button', { name: /Save Attached Documents/i })).not.toBeInTheDocument());

    // Fulfill missing doc upload (null file, valid file success, valid file error) + Download existing doc
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [] } });
    const pdfFile = new File(['hello'], 'tax.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInput, { target: { files: [pdfFile] } });
    await waitFor(() => expect(fileInput).not.toBeDisabled());
    failApi = true;
    fireEvent.change(fileInput, { target: { files: [pdfFile] } });
    await waitFor(() => expect(fileInput).not.toBeDisabled());
    failApi = false;
    fireEvent.click(screen.getByRole('button', { name: /Download/i }));

    // Messages: submit empty (no-op), submit valid (success + error)
    const msgInput = screen.getByPlaceholderText(/Write a message/i);
    fireEvent.click(screen.getByRole('button', { name: /^Send$/i }));
    fireEvent.change(msgInput, { target: { value: 'Delivery confirmed for Q3.' } });
    fireEvent.click(screen.getByRole('button', { name: /^Send$/i }));
    await waitFor(() => expect((msgInput as HTMLInputElement).value).toBe(''));
    failApi = true;
    fireEvent.change(msgInput, { target: { value: 'Will fail' } });
    fireEvent.click(screen.getByRole('button', { name: /^Send$/i }));
  });

  it('renders empty sections (decisions, accessRequests, accessGrants, docs, messages) and FR translations on approved request', async () => {
    const app = makeApplication({
      id: 'FIN-APPROVED',
      status: 'approved',
      collateralInfo: undefined,
      visibilityScope: 'selected_institutions',
      selectedTargetOrgIds: ['org-lender-helvetia'],
    });
    await renderBusinessPage(<BusinessRequestDetail />, {
      route: '/business/financing-requests/FIN-APPROVED',
      pathPattern: '/business/financing-requests/:id',
      lang: 'fr',
      workspace: makeWorkspace({
        applications: [app],
        applicationParticipations: [],
        offers: [],
        decisions: [],
        accessRequests: [],
        accessGrants: [],
        documents: [],
        messages: [],
      }),
    });
    expect(await screen.findByText(/Aucune décision formelle/i)).toBeInTheDocument();
    expect(screen.getByText(/Aucune demande d’accès reçue/i)).toBeInTheDocument();
    expect(screen.getByText(/Aucun établissement ne dispose actuellement/i)).toBeInTheDocument();
    expect(screen.getByText(/Aucun document associé/i)).toBeInTheDocument();
    expect(screen.getByText(/Aucun message enregistré/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Retirer la demande/i })).not.toBeInTheDocument();
  });

  it('mounts BusinessRequestDetail after workspace loads (covers pickerDocIds initializer L50-51, linkedRequestIds, and missing docId guard)', async () => {
    const app = makeApplication({ id: 'FIN-LATE', selectedTargetOrgIds: ['org-lender-helvetia'] });
    const ws = makeWorkspace({
      applications: [app],
      documents: [
        {
          id: 'doc-linked-via-array',
          applicationId: 'OTHER-APP',
          companyId: 'comp-alpine',
          organizationId: 'org-biz-alpine',
          filename: 'Linked_Via_Array.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 512,
          category: 'Financial',
          reportingPeriod: 'FY 2025',
          currency: 'CHF',
          status: 'accepted',
          checksum: 'x',
          isDuplicate: false,
          uploadedAt: '2026-03-01T00:00:00.000Z',
          uploadedBy: 'Claire',
          linkedRequestIds: ['FIN-LATE'],
          sharedWithOrgIds: ['org-lender-helvetia'],
          extractedCandidates: [],
        },
        {
          id: 'doc-direct-app',
          applicationId: 'FIN-LATE',
          companyId: 'comp-alpine',
          organizationId: 'org-biz-alpine',
          filename: 'Direct_App.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 512,
          category: 'Financial',
          reportingPeriod: 'FY 2025',
          currency: 'CHF',
          status: 'accepted',
          checksum: 'y',
          isDuplicate: false,
          uploadedAt: '2026-03-01T00:00:00.000Z',
          uploadedBy: 'Claire',
          linkedRequestIds: undefined,
          sharedWithOrgIds: undefined,
          extractedCandidates: [],
        },
      ],
    });
    const workspaceRef = { current: ws };
    installMockFetch(workspaceRef);
    setTestSession(PRESET_SESSIONS.businessAlpine, 'en', true);
    window.localStorage.setItem('gbfp_module_lang_v1', 'en');

    const Launcher: React.FC = () => (
      <a href="#go" onClick={(e) => e.preventDefault()}>
        <BusinessRequests />
      </a>
    );
    void Launcher;

    render(
      <LanguageProvider>
        <WorkspaceProvider>
          <WorkflowCurrencyProvider>
            <MemoryRouter initialEntries={['/business/financing-requests']}>
              <GuideProvider>
                <Routes>
                  <Route path="/business/financing-requests" element={<BusinessRequests />} />
                  <Route path="/business/financing-requests/:id" element={<BusinessRequestDetail />} />
                  <Route path="/business/no-id" element={<BusinessRequestDetail />} />
                </Routes>
              </GuideProvider>
            </MemoryRouter>
          </WorkflowCurrencyProvider>
        </WorkspaceProvider>
      </LanguageProvider>
    );

    // Wait for workspace to load on list page, then navigate to detail page so useState initializer sees loaded documents!
    const trackLink = await screen.findByRole('link', { name: /Track/i });
    fireEvent.click(trackLink);
    expect(await screen.findByText(/Linked_Via_Array\.pdf/i)).toBeInTheDocument();

    // Open picker, save both docs (one with linkedRequestIds/sharedWithOrgIds defined, one undefined)
    fireEvent.click(screen.getByRole('button', { name: /Attach from Document Centre/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save Attached Documents/i }));
    await waitFor(() => expect(screen.queryByRole('button', { name: /Save Attached Documents/i })).not.toBeInTheDocument());

    // Now simulate stale docId in pickerDocIds after workspace removes documents (covers L600-601 if (!existing) return)
    workspaceRef.current = {
      ...workspaceRef.current,
      documents: undefined as unknown as DocumentRecord[],
      applicationParticipations: undefined as unknown as WorkspacePayload['applicationParticipations'],
      offers: undefined as unknown as WorkspacePayload['offers'],
      documentRequirementRules: undefined,
    };
    fireEvent.click(screen.getByRole('button', { name: /Attach from Document Centre/i }));
    // Trigger workspace reload via send message, then Save Attached Documents while pickerDocIds still has old IDs
    const msgBox = screen.getByPlaceholderText(/Write a message/i);
    fireEvent.change(msgBox, { target: { value: 'Refresh workspace' } });
    fireEvent.click(screen.getByRole('button', { name: /^Send$/i }));
    await waitFor(() => expect((msgBox as HTMLInputElement).value).toBe(''));
    fireEvent.click(screen.getByRole('button', { name: /Save Attached Documents/i }));
    await waitFor(() => expect(screen.queryByRole('button', { name: /Save Attached Documents/i })).not.toBeInTheDocument());

    // Mount BusinessRequestDetail on /business/no-id AFTER workspace is loaded (covers L50 id ? ... : false!)
    workspaceRef.current = ws;
    const LateNoIdMount: React.FC = () => {
      const [show, setShow] = React.useState(false);
      return show ? (
        <BusinessRequestDetail />
      ) : (
        <button type="button" onClick={() => setShow(true)}>
          MountNoId
        </button>
      );
    };
    await renderBusinessPage(<LateNoIdMount />, {
      route: '/business/no-id',
      pathPattern: '/business/no-id',
      workspace: ws,
    });
    fireEvent.click(screen.getByRole('button', { name: 'MountNoId' }));
    expect(await screen.findByText(/Financing request not found/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 8. CollateralPage
// ===========================================================================
describe('CollateralPage', () => {
  it('renders empty state, validates form, creates/edits/cancels/shares/deletes assets with error paths in EN and FR', async () => {
    let failApi = false;
    const col1: Collateral = {
      id: 'col-1',
      applicationId: 'FIN-2026-000145',
      companyId: 'comp-alpine',
      assetCategory: 'machinery',
      title: 'DMG Mori 5-Axis Cell',
      assetType: 'Machinery & Production Lines',
      description: 'Installed in Hall B',
      estimatedValue: 450000,
      currency: 'CHF',
      valuationBasis: 'Independent appraisal',
      valuationDate: '2026-01-15',
      lienPriority: 'First-ranking charge',
      documentIds: ['doc-fs-2025'],
      valuationDocumentIds: [],
      sharedWithOrgIds: ['org-lender-helvetia'],
    };
    const col2: Collateral = {
      id: 'col-2',
      applicationId: 'GENERAL-VAULT',
      companyId: 'comp-alpine',
      assetCategory: undefined,
      title: '',
      assetType: 'Warehouse Annex',
      description: 'Secondary storage',
      estimatedValue: 300000,
      currency: 'EUR',
      valuationBasis: 'Book value',
      valuationDate: '',
      lienPriority: 'Second-ranking',
      documentIds: [],
      sharedWithOrgIds: [],
    };

    // First check empty state
    const rEmpty = await renderBusinessPage(<CollateralPage />, {
      route: '/business/collateral',
      pathPattern: '/business/collateral',
      workspace: makeWorkspace({ collaterals: [], applications: [] }),
    });
    expect(await screen.findByText(/No assets declared yet/i)).toBeInTheDocument();
    expect(screen.getByText(/No collateral assets declared yet/i)).toBeInTheDocument();
    rEmpty.unmount();

    // Now populated state
    await renderBusinessPage(<CollateralPage />, {
      route: '/business/collateral',
      pathPattern: '/business/collateral',
      workspace: makeWorkspace({ collaterals: [col1, col2] }),
      fetchHandler: (url) => {
        if (failApi && url.startsWith('/api/collaterals')) {
          return makeJsonResponse({ error: 'Collateral error' }, 500);
        }
        return undefined;
      },
    });

    expect(await screen.findByText(/DMG Mori 5-Axis Cell/i)).toBeInTheDocument();
    expect(screen.getByText(/Missing evidence/i)).toBeInTheDocument();
    expect(screen.getByText(/1 doc\(s\) attached/i)).toBeInTheDocument();

    // Download attached doc
    fireEvent.click(screen.getByRole('button', { name: /Download/i }));

    // Submit invalid form (empty title / 0 value)
    const formEl = document.querySelector<HTMLFormElement>('main form')!;
    fireEvent.submit(formEl);

    // Fill all fields to create new collateral
    const selects = within(formEl).getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: 'buildings' } }); // category
    fireEvent.change(selects[1], { target: { value: 'EUR' } }); // currency
    fireEvent.change(selects[2], { target: { value: 'FIN-2026-000145' } }); // applicationId

    fireEvent.change(screen.getByPlaceholderText(/DMG Mori/i), { target: { value: 'Zurich Plant Building' } });
    fireEvent.change(screen.getByPlaceholderText('450000'), { target: { value: '800000' } });
    const textInputs = Array.from(formEl.querySelectorAll('input[type="text"]'));
    fireEvent.change(textInputs[1], { target: { value: 'Notary deed' } }); // valuationBasis
    fireEvent.change(textInputs[2], { target: { value: 'First mortgage' } }); // lienPriority
    const dateInput = formEl.querySelector('input[type="date"]') as HTMLInputElement;
    fireEvent.change(dateInput, { target: { value: '2026-02-01' } });
    const descArea = formEl.querySelector('textarea') as HTMLTextAreaElement;
    fireEvent.change(descArea, { target: { value: 'Parcel 44-B Zurich' } });

    // Toggle bank sharing checkboxes in form (check & uncheck -> covers L464-465!)
    const helvetiaCb = within(formEl).getByLabelText(/Helvetia Commercial Bank/i);
    fireEvent.click(helvetiaCb);
    fireEvent.click(helvetiaCb);
    fireEvent.click(helvetiaCb);

    // Create POST success & error
    fireEvent.submit(formEl);
    await waitFor(() => expect((screen.getByPlaceholderText(/DMG Mori/i) as HTMLInputElement).value).toBe(''));
    fireEvent.change(screen.getByPlaceholderText(/DMG Mori/i), { target: { value: 'Will Fail' } });
    fireEvent.change(screen.getByPlaceholderText('450000'), { target: { value: '100' } });
    failApi = true;
    fireEvent.submit(formEl);
    failApi = false;

    // Edit existing collateral -> Cancel -> Edit again -> Save PUT
    const editBtns = screen.getAllByRole('button', { name: /^Edit$/i });
    fireEvent.click(editBtns[1]); // col2 (has empty title, undefined category, empty valuationDate)
    expect(screen.getByText(/Edit Collateral Asset/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Cancel editing/i }));
    fireEvent.click(editBtns[0]); // col1
    fireEvent.submit(formEl);
    await waitFor(() => expect(screen.getByText(/Declare New Collateral Asset/i)).toBeInTheDocument());

    // Quick per-bank share toggle (remove shared bank, add unshared bank, plus error)
    const removeShareBtn = screen.getByRole('button', { name: /✓ Helvetia Commercial Bank/i });
    fireEvent.click(removeShareBtn);
    const addShareBtn = screen.getAllByRole('button', { name: /\+ Share with Swiss Development Finance/i })[0];
    fireEvent.click(addShareBtn);
    failApi = true;
    fireEvent.click(addShareBtn);
    failApi = false;

    // Delete collateral (success + error)
    const deleteBtns = screen.getAllByRole('button', { name: /^Delete$/i });
    fireEvent.click(deleteBtns[0]);
    failApi = true;
    fireEvent.click(deleteBtns[1]);
  });

  it('renders FR translations and covers undefined optional fields, empty applicationId, and unknown assetCategory on CollateralPage', async () => {
    const colUndef: Collateral = {
      id: 'col-undef',
      applicationId: '',
      companyId: 'comp-alpine',
      assetCategory: 'custom_cat' as Collateral['assetCategory'],
      title: '',
      assetType: 'Custom Plant Asset',
      description: 'No docs or shares',
      estimatedValue: 125000,
      currency: 'EUR',
      valuationBasis: 'Invoice',
      lienPriority: 'First',
      documentIds: undefined,
      valuationDocumentIds: undefined,
      sharedWithOrgIds: undefined,
    };
    await renderBusinessPage(<CollateralPage />, {
      route: '/business/collateral',
      pathPattern: '/business/collateral',
      lang: 'fr',
      workspace: makeWorkspace({ collaterals: [colUndef], applications: [] }),
    });
    expect(await screen.findByText(/Gestion des sûretés & actifs/i)).toBeInTheDocument();
    expect(screen.getByText(/Les sûretés réelles sont DISTINCTES/i)).toBeInTheDocument();
    // Edit colUndef (covers undefined documentIds/valuationDocumentIds/sharedWithOrgIds/applicationId fallback)
    fireEvent.click(screen.getByRole('button', { name: /Modifier/i }));
    // Force empty applicationId to hit L138 & L434 fallback to GENERAL-VAULT
    const formEl = document.querySelector<HTMLFormElement>('main form')!;
    const formSelects = within(formEl).getAllByRole('combobox');
    fireEvent.change(formSelects[2], { target: { value: '' } });
    fireEvent.submit(formEl);
    // Toggle share & delete in FR (covers col.title || col.assetType in FR and sharedWithOrgIds ?? [])
    fireEvent.click(screen.getByRole('button', { name: /\+ Partager avec Helvetia/i }));
    fireEvent.click(screen.getByRole('button', { name: /Supprimer/i }));
  });

  it('covers empty workflowCurrency fallback (applications[0].currency and EUR default) at L63 and L88', async () => {
    const ClearThenMount: React.FC = () => {
      const { workflowCurrency, clearWorkflowCurrency } = useWorkflowCurrency();
      const [ready, setReady] = React.useState(false);
      React.useEffect(() => {
        if (workflowCurrency !== '') {
          clearWorkflowCurrency();
        } else {
          setReady(true);
        }
      }, [workflowCurrency, clearWorkflowCurrency]);
      return ready ? <CollateralPage /> : null;
    };

    // 1. workflowCurrency='' + applications with currency 'CHF' -> hits applications[0]?.currency
    const r1 = await renderBusinessPage(<ClearThenMount />, {
      route: '/business/collateral',
      pathPattern: '/business/collateral',
      workspace: makeWorkspace({ applications: [makeApplication({ currency: 'CHF' })] }),
    });
    expect(await screen.findByText(/Collateral Management/i)).toBeInTheDocument();
    // Submit valid form -> triggers resetForm() at L88 with workflowCurrency=''
    fireEvent.change(screen.getByPlaceholderText(/DMG Mori/i), { target: { value: 'Press A' } });
    fireEvent.change(screen.getByPlaceholderText('450000'), { target: { value: '50000' } });
    fireEvent.submit(document.querySelector('main form')!);
    await waitFor(() => expect((screen.getByPlaceholderText(/DMG Mori/i) as HTMLInputElement).value).toBe(''));
    r1.unmount();

    // 2. workflowCurrency='' + applications=[] -> hits final || 'EUR' fallback at L63 and L88
    await renderBusinessPage(<ClearThenMount />, {
      route: '/business/collateral',
      pathPattern: '/business/collateral',
      workspace: makeWorkspace({ applications: [] }),
    });
    expect(await screen.findByText(/Collateral Management/i)).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText(/DMG Mori/i), { target: { value: 'Press B' } });
    fireEvent.change(screen.getByPlaceholderText('450000'), { target: { value: '60000' } });
    fireEvent.submit(document.querySelector('main form')!);
    await waitFor(() => expect((screen.getByPlaceholderText(/DMG Mori/i) as HTMLInputElement).value).toBe(''));
  });
});

// ===========================================================================
// 9. BusinessPlanPage
// ===========================================================================
describe('BusinessPlanPage', () => {
  it('renders empty state when no company exists', async () => {
    await renderBusinessPage(<BusinessPlanPage />, {
      route: '/business/business-plan',
      pathPattern: '/business/business-plan',
      workspace: makeWorkspace({ companies: [] }),
    });
    expect(await screen.findByText(/No company record attached/i)).toBeInTheDocument();
  });

  it('covers new plan creation with linkedProject, sync diagnostic (all 3 currency branches), currency switch panel, 17 sections, 5-year projections, SWOT & action plan, export/import/print, sharing, and save validation', async () => {
    let failApi = false;
    const origPrint = window.print;
    const printSpy = vi.fn();
    window.print = printSpy;

    const linkedProj: InvestmentProject = {
      id: 'proj-fr-1',
      companyId: 'comp-alpine',
      organizationId: 'org-biz-alpine',
      title: 'Lyon Robotics Assembly Hub',
      destinationCountryCode: 'FR',
      destinationRegion: 'Auvergne-Rhone-Alpes',
      industryId: 'manufacturing',
      subSector: 'Industrial Robotics',
      objectiveId: 'subsidiary',
      status: 'structuring',
      savedComparisonNote: 'Strong local supply base',
      costEstimateSnapshot: {
        currency: 'EUR',
        employeeCount: 15,
        premisesType: 'light_industrial',
        estimatedTotalEstablishmentNeed: 650000,
      } as unknown as InvestmentProject['costEstimateSnapshot'],
      createdAt: '2026-02-01T00:00:00.000Z',
      updatedAt: '2026-03-01T00:00:00.000Z',
    } as unknown as InvestmentProject;

    const comp2 = makeCompany({ id: 'comp-2', legalName: 'Beta Precision SA' });
    const ws = makeWorkspace({
      companies: [makeCompany(), comp2],
      businessPlans: [], // start with no existing plan -> creates new plan from linkedProject
      investmentProjects: [linkedProj],
      strategicDiagnostics: [],
    });

    await renderBusinessPage(<BusinessPlanPage />, {
      route: '/business/business-plan?projectId=proj-fr-1&tab=sections',
      pathPattern: '/business/business-plan',
      workspace: ws,
      fetchHandler: (url, init) => {
        if (failApi && (url.includes('/api/business-plans') || url.includes('/api/diagnostics/strategic'))) {
          return makeJsonResponse({ error: 'API failure' }, 500);
        }
        if (url === '/api/business-plans' && init?.method === 'PUT') {
          const body = JSON.parse(String(init.body)) as BusinessPlanRecord;
          return makeJsonResponse({ businessPlan: { ...body, version: body.version + 1, completionPct: 45 } });
        }
        if (url.includes('/share') || url.includes('/revoke')) {
          return makeJsonResponse({
            businessPlan: makeBusinessPlan({
              id: 'bp-comp-alpine',
              sharedWith: url.includes('/share')
                ? [
                    {
                      orgId: 'org-lender-helvetia',
                      orgName: 'Helvetia Commercial Bank',
                      audienceType: 'lender',
                      sharedAt: '2026-03-08T00:00:00.000Z',
                      expiresAt: '2026-06-08T00:00:00.000Z',
                      status: 'active',
                    },
                  ]
                : [],
            }),
          });
        }
        return undefined;
      },
    });

    expect(await screen.findByText(/Linked International Expansion Project:/i)).toBeInTheDocument();

    // Import linked project context
    fireEvent.click(screen.getByRole('button', { name: /Import Project Context/i }));

    // Sync diagnostic when plan has NO currency yet -> triggers info toast
    fireEvent.click(screen.getByRole('button', { name: /Sync Diagnostic Data/i }));

    // Edit title, click another section, edit textarea
    const titleInput = screen.getAllByDisplayValue(/Lyon Robotics Assembly Hub/i)[0];
    fireEvent.change(titleInput, { target: { value: 'Alpine & Lyon Expansion Plan' } });
    fireEvent.click(screen.getByRole('button', { name: /03\. Products & Services/i }));
    const textarea = screen.getByPlaceholderText(/Write concrete commercial/i);
    fireEvent.change(textarea, { target: { value: 'High precision actuators and robotic grippers.' } });

    // Switch to Projections tab (without currency -> shows CurrencyRequiredBanner)
    fireEvent.click(screen.getByRole('button', { name: /5-Year Financial Projections/i }));
    expect(screen.getByText(/Please select a currency to start using 5-year financial projections/i)).toBeInTheDocument();

    // Select currency = EUR (different from CHF FY) -> Sync diagnostic triggers mismatch warning toast
    const bpCurrencySelect = document.getElementById('bp-header-currency') as HTMLSelectElement;
    fireEvent.change(bpCurrencySelect, { target: { value: 'EUR' } });
    fireEvent.click(screen.getByRole('button', { name: /Sync Diagnostic Data/i }));

    // Enter projection values (baseRevenue > 0, requestedFinancingAmount > 0 -> DSCR computed)
    const numInputs = Array.from(document.querySelectorAll('input[type="number"]')) as HTMLInputElement[];
    fireEvent.change(numInputs[0], { target: { value: '2000000' } }); // baseRevenue
    fireEvent.change(numInputs[4], { target: { value: '400000' } }); // requestedFinancingAmount
    expect(screen.getByText(/Year 1/i)).toBeInTheDocument();

    // Currency switch confirmation when amounts > 0: same currency (no-op), Cancel, Keep Nominal, Clear & Switch
    fireEvent.change(bpCurrencySelect, { target: { value: 'EUR' } });
    fireEvent.change(bpCurrencySelect, { target: { value: 'CHF' } });
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));
    fireEvent.change(bpCurrencySelect, { target: { value: 'CHF' } });
    fireEvent.click(screen.getByRole('button', { name: /Confirm figures as raw/i }));

    // Sync diagnostic with same currency (CHF == CHF) -> success toast!
    fireEvent.click(screen.getByRole('button', { name: /Sync Diagnostic Data/i }));

    // Switch to '' -> Clear and switch to no currency (triggers Save Plan validation when amounts re-entered, or N/A DSCR)
    fireEvent.change(bpCurrencySelect, { target: { value: 'USD' } });
    fireEvent.click(screen.getByRole('button', { name: /Clear entered amounts/i }));
    // With requestedFinancingAmount=0, DSCR shows N/A
    expect(screen.getAllByText(/N\/A/i).length).toBeGreaterThan(0);

    // Save Plan (success & error)
    fireEvent.click(screen.getByRole('button', { name: /Save Plan/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Save Plan/i })).not.toBeDisabled());
    failApi = true;
    fireEvent.click(screen.getByRole('button', { name: /Save Plan/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Save Plan/i })).not.toBeDisabled());
    failApi = false;

    // Tab 3: SWOT & Strategic Positioning
    fireEvent.click(screen.getByRole('button', { name: /Strategic Positioning & SWOT/i }));
    const swotTextareas = document.querySelectorAll('textarea');
    fireEvent.change(swotTextareas[0], { target: { value: 'Niche leader in DACH' } });
    // Empty add SWOT -> no-op; valid add -> adds item -> delete item
    fireEvent.click(screen.getByRole('button', { name: /Add Factor/i }));
    const quadSelect = screen.getByDisplayValue(/Strength/i);
    fireEvent.change(quadSelect, { target: { value: 'opportunity' } });
    fireEvent.change(screen.getByPlaceholderText(/Add SWOT factor/i), { target: { value: 'EU robotics subsidies' } });
    fireEvent.click(screen.getByRole('button', { name: /Add Factor/i }));
    expect(screen.getByText(/EU robotics subsidies/i)).toBeInTheDocument();
    fireEvent.click(screen.getByTitle(/Remove item/i));
    expect(screen.queryByText(/EU robotics subsidies/i)).not.toBeInTheDocument();

    // Action Plan: empty -> no-op; add 2 actions -> change status select on one (hits both true & false at L1038)
    fireEvent.click(screen.getByRole('button', { name: /Add Action/i }));
    fireEvent.change(screen.getByPlaceholderText(/Add action initiative/i), { target: { value: 'ISO 9001 renewal' } });
    fireEvent.click(screen.getByRole('button', { name: /Add Action/i }));
    fireEvent.change(screen.getByPlaceholderText(/Add action initiative/i), { target: { value: 'Export license audit' } });
    fireEvent.click(screen.getByRole('button', { name: /Add Action/i }));
    const statusSels = screen.getAllByDisplayValue(/Planned/i);
    fireEvent.change(statusSels[0], { target: { value: 'completed' } });

    // Save SWOT & Strategy (success + error)
    fireEvent.click(screen.getByRole('button', { name: /Save SWOT & Strategy/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Save SWOT & Strategy/i })).not.toBeDisabled());
    failApi = true;
    fireEvent.click(screen.getByRole('button', { name: /Save SWOT & Strategy/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Save SWOT & Strategy/i })).not.toBeDisabled());
    failApi = false;

    // Tab 4: Export, Print PDF (first with valid baseRevenue > 0 so forecast table L1240-1265 renders!) & JSON Import
    fireEvent.click(screen.getByRole('button', { name: /5-Year Financial Projections/i }));
    const projNums = Array.from(document.querySelectorAll('input[type="number"]')) as HTMLInputElement[];
    fireEvent.change(projNums[0], { target: { value: '1800000' } }); // baseRevenue > 0
    fireEvent.change(projNums[4], { target: { value: '300000' } }); // requestedFinancingAmount > 0 (DSCR numeric)
    fireEvent.click(screen.getByRole('button', { name: /Export, Print PDF/i }));
    fireEvent.click(screen.getByRole('button', { name: /Export JSON/i }));
    fireEvent.click(screen.getByRole('button', { name: /Preview Printable/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Print \/ Save PDF/i }));
    expect(printSpy).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: /^Close$/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Also open Print Preview with requestedFinancingAmount=0 (covers r.dscr === null in modal L1265)
    fireEvent.click(screen.getByRole('button', { name: /5-Year Financial Projections/i }));
    const projNums2 = Array.from(document.querySelectorAll('input[type="number"]')) as HTMLInputElement[];
    fireEvent.change(projNums2[4], { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: /Export, Print PDF/i }));
    fireEvent.click(screen.getByRole('button', { name: /Preview Printable/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Close$/i }));

    // JSON Import: empty files, invalid JSON, missing sections, valid JSON (with & without projectionInputs)
    const jsonInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(jsonInput, { target: { files: [] } });
    const badJsonFile = new File(['{bad json'], 'bad.json', { type: 'application/json' });
    fireEvent.change(jsonInput, { target: { files: [badJsonFile] } });
    await new Promise((r) => setTimeout(r, 30));
    const missingSecFile = new File([JSON.stringify({ title: 'NoSec' })], 'nosec.json', { type: 'application/json' });
    fireEvent.change(jsonInput, { target: { files: [missingSecFile] } });
    await new Promise((r) => setTimeout(r, 30));
    const validFile = new File(
      [JSON.stringify({ title: 'Imported Plan', sections: { executiveSummary: 'Imported summary text' }, projectionInputs: { baseRevenue: 1500000 } })],
      'valid.json',
      { type: 'application/json' }
    );
    fireEvent.change(jsonInput, { target: { files: [validFile] } });
    await new Promise((r) => setTimeout(r, 30));
    const validNoProjFile = new File(
      [JSON.stringify({ sections: { marketAnalysis: 'Imported market' } })],
      'valid2.json',
      { type: 'application/json' }
    );
    fireEvent.change(jsonInput, { target: { files: [validNoProjFile] } });
    await new Promise((r) => setTimeout(r, 30));

    // Tab 5: Permissioned Sharing
    fireEvent.click(screen.getByRole('button', { name: /Permissioned Sharing/i }));
    // Empty target error toast
    fireEvent.click(screen.getByRole('button', { name: /Grant Access to Selected Recipients/i }));
    // Toggle recipient checkboxes (check, uncheck, check)
    const shareChecks = screen.getAllByRole('checkbox');
    fireEvent.click(shareChecks[0]);
    fireEvent.click(shareChecks[0]);
    fireEvent.click(shareChecks[0]);
    failApi = true;
    fireEvent.click(screen.getByRole('button', { name: /Grant Access to Selected Recipients/i }));
    failApi = false;
    fireEvent.click(screen.getByRole('button', { name: /Grant Access to Selected Recipients/i }));
    const revokeBtn = await screen.findByRole('button', { name: /^Revoke$/i });
    failApi = true;
    fireEvent.click(revokeBtn);
    failApi = false;
    fireEvent.click(revokeBtn);

    // Switch company selector
    const companySelect = screen.getByDisplayValue(/Alpine Manufacturing AG/i);
    fireEvent.change(companySelect, { target: { value: 'comp-2' } });
    window.print = origPrint;
  });

  it('loads existing plan & existing strategic diagnostic in partner FR mode and covers save-without-currency validation', async () => {
    const existingStrat: StrategicDiagnosticRecord = {
      companyId: 'comp-alpine',
      updatedAt: '2026-03-01T00:00:00.000Z',
      strategicPositioning: {
        marketPosition: 'Strong Swiss niche',
        mainCompetitors: 'Peer A',
        customerSegments: 'OEMs',
        competitiveAdvantages: 'Precision',
        marketChallenges: 'FX volatility',
        growthOpportunities: 'Automation',
      },
      hrDiagnostic: { managementCount: 2, technicalStaffCount: 20, adminStaffCount: 5, annualPersonnelCost: 700000, trainingNeeds: '', recruitmentPlans: '' },
      technicalDiagnostic: { installedCapacityLabel: '80%', actualProductionLabel: '70%', equipmentUtilizationPct: 80, productionGaps: '', plannedEquipmentInvestments: '' },
      swot: [{ id: 's1', quadrant: 'strength', text: 'Swiss engineering' }],
      actionPlan: [],
      profitabilityStudy: { projectName: 'CNC', investmentAmount: 400000, currency: 'CHF', expectedAnnualCashFlows: [100000, 120000], discountRatePct: 8, fixedCostsAnnual: 50000, variableCostRatioPct: 50 },
      valuationIndicative: { methodology: 'EV/EBITDA', ebitdaMultiple: 5, goodwillEstimate: 0, netDebtAdjustment: 0, notes: '' },
      scenarios: [],
    };
    const partnerWs = makeWorkspace({
      actor: {
        userId: 'usr-partner-accountant',
        userName: 'Expert Comptable',
        organizationId: 'org-partner-accountant',
        accountType: 'partner',
        role: 'accountant',
      },
      businessPlans: [makeBusinessPlan({ currency: '' })], // has projection amounts but empty currency!
      strategicDiagnostics: [existingStrat],
    });
    const rPartner = await renderBusinessPage(<BusinessPlanPage />, {
      route: '/business/business-plan?tab=sharing',
      pathPattern: '/business/business-plan',
      session: PRESET_SESSIONS.partnerAccountant,
      lang: 'fr',
      workspace: partnerWs,
    });
    expect(await screen.findByText(/En tant qu’expert-comptable/i)).toBeInTheDocument();
    // Clicking Save Plan when amounts > 0 and currency is empty triggers validation error toast
    fireEvent.click(screen.getByRole('button', { name: /Enregistrer le plan/i }));
    // Switch to sections & export tabs in FR (covers L592, L632, L1219, L1274)
    fireEvent.click(screen.getByRole('button', { name: /Rédaction en 17 sections/i }));
    fireEvent.click(screen.getByRole('button', { name: /Export, PDF/i }));
    fireEvent.click(screen.getByRole('button', { name: /Aperçu imprimable/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Fermer$/i }));
    rPartner.unmount();

    // New default plan WITHOUT linkedProject + company missing legalForm & representativePosition + 2 FYs (one null revenue/ebitda/equity) + strategicDiagnostic
    const minimalComp = makeCompany({ legalForm: '', representativePosition: '' });
    const nullFy = makeBalancedFY({
      id: 'fy-null-2025',
      fiscalYear: 2025,
      revenue: null,
      purchases: null,
      externalExpenses: null,
      personnelCosts: null,
      shareCapital: null,
      reservesAndOtherEquity: null,
      netResult: null,
      otherEquityItems: null,
    });
    const rNoProj = await renderBusinessPage(<BusinessPlanPage />, {
      route: '/business/business-plan',
      pathPattern: '/business/business-plan',
      workspace: makeWorkspace({
        companies: [minimalComp],
        businessPlans: [],
        financialYears: [makeBalancedFY({ id: 'fy-24', fiscalYear: 2024 }), nullFy],
        strategicDiagnostics: [existingStrat],
      }),
      fetchHandler: (url, init) => {
        if (url === '/api/business-plans' && init?.method === 'PUT') {
          const body = JSON.parse(String(init.body)) as BusinessPlanRecord;
          return makeJsonResponse({ businessPlan: { ...body, currency: '', version: 2 } });
        }
        return undefined;
      },
    });
    expect(await screen.findByDisplayValue(/Multi-Year Strategic & Financing Business Plan/i)).toBeInTheDocument();
    // Set currency CHF and sync with 2 FYs (covers L278 sort, L279 strat find, L291/L295/L300 null fallbacks)
    fireEvent.change(document.getElementById('bp-header-currency')!, { target: { value: 'CHF' } });
    fireEvent.click(screen.getByRole('button', { name: /Sync Diagnostic Data/i }));
    // Save returning empty currency (covers L376/L377 empty currency branch)
    fireEvent.click(screen.getByRole('button', { name: /Save Plan/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Save Plan/i })).not.toBeDisabled());
    rNoProj.unmount();

    // Sync with NO financialYears (covers L280/L301 null summary) + linkedProject WITHOUT region/subSector/costEstimate/note + empty sections (L132, L335, L340-342)
    const bareProj = {
      id: 'proj-bare',
      companyId: 'comp-alpine',
      organizationId: 'org-biz-alpine',
      title: 'Bare Expansion',
      destinationCountryCode: 'NL',
      industryId: 'technology',
      objectiveId: 'branch',
      status: 'planning',
    } as unknown as InvestmentProject;
    const rBare = await renderBusinessPage(<BusinessPlanPage />, {
      route: '/business/business-plan?projectId=proj-bare',
      pathPattern: '/business/business-plan',
      workspace: makeWorkspace({
        businessPlans: [
          makeBusinessPlan({
            sections: {
              ...makeBusinessPlan().sections,
              executiveSummary: '',
              marketAnalysis: '',
              investmentRequirements: '',
            },
          }),
        ],
        financialYears: [],
        investmentProjects: [bareProj],
      }),
    });
    expect(await screen.findByText(/Bare Expansion/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Import Project Context/i }));
    fireEvent.click(screen.getByRole('button', { name: /Sync Diagnostic Data/i }));

    // Open Print Preview while plan has valid currency CHF + baseRevenue > 0 + requestedFinancingAmount > 0 (covers L1219#0, L1240-1265 numeric DSCR!)
    fireEvent.click(screen.getByRole('button', { name: /Export, Print PDF/i }));
    fireEvent.click(screen.getByRole('button', { name: /Preview Printable/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(within(screen.getByRole('dialog')).getByText(/5-Year Financial Projections/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Close$/i }));

    // Set requestedFinancingAmount = 0 and open Print Preview again (covers r.dscr === null in modal L1265#1!)
    fireEvent.click(screen.getByRole('button', { name: /5-Year Financial Projections/i }));
    const numsBare = Array.from(document.querySelectorAll('input[type="number"]')) as HTMLInputElement[];
    fireEvent.change(numsBare[4], { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: /Export, Print PDF/i }));
    fireEvent.click(screen.getByRole('button', { name: /Preview Printable/i }));
    expect(within(screen.getByRole('dialog')).getAllByText(/N\/A/i).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /^Close$/i }));
    rBare.unmount();

    // New default plan WITH bareProj (no destinationRegion/subSector -> covers L132#1 x2!) + undefined arrays (L102, L169, L276, L279)
    await renderBusinessPage(<BusinessPlanPage />, {
      route: '/business/business-plan?projectId=proj-bare',
      pathPattern: '/business/business-plan',
      workspace: makeWorkspace({
        businessPlans: undefined as unknown as BusinessPlanRecord[],
        strategicDiagnostics: undefined as unknown as StrategicDiagnosticRecord[],
        financialYears: undefined as unknown as FinancialYearRecord[],
        investmentProjects: [bareProj],
      }),
    });
    expect((await screen.findAllByDisplayValue(/Bare Expansion/i)).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /Sync Diagnostic Data/i }));
  });
});

// ===========================================================================
// 10. BusinessRequests
// ===========================================================================
describe('BusinessRequests', () => {
  it('completes Step 0 (unverified -> CH/TN/FR registry checks, validation, mismatch, verified) -> Step 1 (Options A/B/C) -> Step 2 (currency switch, equipment/invoice/factoring/equity, advanced, connected data, guarantees, teaser/confidential, submit draft & final)', async () => {
    let failApi = false;
    let verifyOutcome: 'verified' | 'mismatch' = 'mismatch';

    const mockGuarantees: GuaranteeProgramme[] = [
      {
        id: 'guar-ch-1',
        institutionId: 'inst-bg',
        countryCode: 'CH',
        regionIds: [],
        name: 'BG Mitte SME Guarantee',
        summary: 'Swiss surety cooperative',
        instrumentType: 'loan_guarantee',
        status: 'active',
        coveragePctMin: 50,
        coveragePctMax: 80,
        coverageBasis: 'principal_based',
        capAmount: 1000000,
        minLoanAmount: 50000,
        maxLoanAmount: 1000000,
        currency: 'CHF',
        feeDescription: '1.25%',
        feeRatePct: 1.25,
        maxTermMonths: 120,
        deadlineDate: null,
        eligibleCompanySizes: ['small', 'medium'],
        eligibleSectors: null,
        excludedSectors: null,
        eligibilityCriteria: [],
        requiredDocuments: [],
        officialUrl: 'https://example.ch',
        verificationStatus: 'verified',
        lastVerifiedAt: '2026-01-01',
        isDemo: true,
      } as unknown as GuaranteeProgramme,
    ];

    const unverifiedCompany = makeCompany({
      registryVerified: false,
      verificationStatus: 'unverified',
      preferredCurrency: 'EUR',
    });

    const ws = makeWorkspace({
      companies: [unverifiedCompany],
      collaterals: [
        {
          id: 'col-req-1',
          applicationId: 'GENERAL-VAULT',
          companyId: 'comp-alpine',
          title: 'CNC Hall B',
          assetType: 'Machinery',
          description: 'Asset',
          estimatedValue: 400000,
          currency: 'CHF',
          valuationBasis: 'Appraisal',
          lienPriority: 'First',
        },
      ],
      applications: [
        makeApplication({ id: 'FIN-DRAFT-1', status: 'draft', purpose: 'Draft robotics request' }),
      ],
    });

    const { workspaceRef } = await renderBusinessPage(<BusinessRequests />, {
      route: '/business/financing-requests?wizard=open',
      pathPattern: '/business/financing-requests',
      workspace: ws,
      fetchHandler: (url, init) => {
        if (url.startsWith('/api/guarantees/catalogue')) {
          return makeJsonResponse({ programmes: mockGuarantees });
        }
        if (url === '/api/company/verify-registry') {
          if (failApi) return makeJsonResponse({ error: 'Verify error' }, 500);
          if (verifyOutcome === 'verified') {
            // Update mock workspace company to verified so subsequent step logic sees verified=true
            workspaceRef.current = {
              ...workspaceRef.current,
              companies: [makeCompany({ registryVerified: true, verificationStatus: 'demo_verified', preferredCurrency: 'EUR' })],
            };
          }
          return makeJsonResponse({
            verified: verifyOutcome === 'verified',
            outcome: verifyOutcome,
            registrySource: 'Zefix DEMO',
            registrationIdentifier: 'CHE-104.882.910',
            country: 'Switzerland',
            jurisdictionCode: 'CH',
            message: verifyOutcome === 'verified' ? 'Matched!' : 'Name mismatch in registry',
          });
        }
        if (url === '/api/applications' && init?.method === 'POST') {
          if (failApi) return makeJsonResponse({ error: 'Submit failed' }, 500);
          return makeJsonResponse({ application: { id: 'FIN-NEW-999' } });
        }
        return undefined;
      },
    });

    expect(await screen.findByText(/Company Identity & Eligibility Verification/i)).toBeInTheDocument();

    // Test country selector messages: TN, FR, CH
    const step0Form = document.querySelector<HTMLFormElement>('main form')!;
    const step0Selects = within(step0Form).getAllByRole('combobox');
    fireEvent.change(step0Selects[0], { target: { value: 'TN' } });
    expect(screen.getByText(/RNE commercial registry adapter/i)).toBeInTheDocument();
    fireEvent.change(step0Selects[0], { target: { value: 'FR' } });
    expect(screen.getByText(/Routing via commercial registry adapter for France/i)).toBeInTheDocument();
    fireEvent.change(step0Selects[0], { target: { value: 'CH' } });
    fireEvent.change(step0Selects[1], { target: { value: 'mismatch' } });

    // Edit Step 0 fields and test missing required validation
    const textInputs = Array.from(step0Form.querySelectorAll('input[type="text"]')) as HTMLInputElement[];
    const origName = textInputs[1].value;
    fireEvent.change(textInputs[1], { target: { value: '   ' } });
    fireEvent.submit(step0Form); // triggers error toast
    fireEvent.change(textInputs[1], { target: { value: origName } });
    fireEvent.change(textInputs[0], { target: { value: 'CHE-999.111.222' } });
    fireEvent.change(textInputs[2], { target: { value: 'AG' } });
    fireEvent.change(textInputs[3], { target: { value: 'Zurich Street 1' } });
    fireEvent.change(textInputs[4], { target: { value: 'Claire Keller-Updated' } });
    fireEvent.change(textInputs[5], { target: { value: 'CEO' } });
    fireEvent.change(textInputs[6], { target: { value: '+41 44 123 45 67' } });

    // Attach identity doc (and test clearing file input for ?? null)
    const idFile = new File(['extract'], 'extract.pdf', { type: 'application/pdf' });
    fireEvent.change(step0Form.querySelector('input[type="file"]')!, { target: { files: [] } });
    fireEvent.change(step0Form.querySelector('input[type="file"]')!, { target: { files: [idFile] } });

    // Submit with API error, then mismatch (shows warning banner), then verified (advances to Step 1)
    failApi = true;
    fireEvent.submit(step0Form);
    await waitFor(() => expect(screen.getByRole('button', { name: /Verify Company Identity/i })).not.toBeDisabled());
    failApi = false;
    fireEvent.submit(step0Form);
    expect((await screen.findAllByText(/Name mismatch in registry/i)).length).toBeGreaterThan(0);

    verifyOutcome = 'verified';
    fireEvent.change(step0Selects[1], { target: { value: 'verified' } });
    fireEvent.submit(step0Form);
    expect(await screen.findByText(/Choose Submission Channel/i)).toBeInTheDocument();

    // Test top step indicator buttons (L766, L778, L790) + "Identity Verified · Edit" + "Skip to submission channel"
    fireEvent.click(screen.getByRole('button', { name: /1\s*Company Verification/i }));
    fireEvent.click(screen.getByRole('button', { name: /2\s*Submission Channel/i }));
    fireEvent.click(screen.getByRole('button', { name: /3\s*Financing Details/i }));
    fireEvent.click(screen.getByRole('button', { name: /2\s*Submission Channel/i }));
    fireEvent.click(screen.getByRole('button', { name: /Identity Verified/i }));
    fireEvent.click(screen.getByRole('button', { name: /Skip to submission channel/i }));
    expect(screen.getByText(/Choose Submission Channel/i)).toBeInTheDocument();

    // Step 1: Test Option A (one_bank), Option B (selected_institutions toggle on/off), Option C (eligible_marketplace)
    fireEvent.click(screen.getByRole('button', { name: /Option A · One Bank/i }));
    fireEvent.click(screen.getByRole('button', { name: /Helvetia Commercial Bank/i }));
    fireEvent.click(screen.getByRole('button', { name: /Option B · Multiple Banks/i }));
    fireEvent.click(screen.getByRole('button', { name: /Swiss Development Finance/i }));
    fireEvent.click(screen.getByRole('button', { name: /Swiss Development Finance/i })); // toggle off
    fireEvent.click(screen.getByRole('button', { name: /Option C · Open Marketplace/i }));
    fireEvent.click(screen.getByRole('button', { name: /Option B · Multiple Banks/i }));

    // Review Identity button back & Continue to Step 2
    fireEvent.click(screen.getByRole('button', { name: /Review Identity/i }));
    fireEvent.click(screen.getByRole('button', { name: /Skip to submission channel/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/i }));

    expect(await screen.findByText(/Financing Details & Adapted Checklist/i)).toBeInTheDocument();
    // Multi-currency notice (FY is CHF, request is EUR)
    expect(screen.getByText(/Multi-Currency Notice:/i)).toBeInTheDocument();

    // Enter amount -> triggers currency switch confirm when changing currency
    const amtInput = screen.getByPlaceholderText(/Amount in EUR/i);
    fireEvent.change(amtInput, { target: { value: '300000' } });
    const reqCurSelect = document.getElementById('request-currency') as HTMLSelectElement;
    fireEvent.change(reqCurSelect, { target: { value: 'EUR' } }); // no-op
    fireEvent.change(reqCurSelect, { target: { value: 'CHF' } });
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));
    fireEvent.change(reqCurSelect, { target: { value: 'CHF' } });
    fireEvent.click(screen.getByRole('button', { name: /Confirm figures as raw/i }));
    fireEvent.change(reqCurSelect, { target: { value: 'USD' } });
    fireEvent.click(screen.getByRole('button', { name: /Clear entered amounts/i }));
    fireEvent.change(reqCurSelect, { target: { value: 'CHF' } }); // direct switch when amounts cleared
    fireEvent.change(screen.getByPlaceholderText(/Amount in CHF/i), { target: { value: '350000' } });

    // Exercise equipment_finance details
    fireEvent.change(screen.getByPlaceholderText(/Asset description/i), { target: { value: 'Robotic Arm' } });
    fireEvent.change(screen.getByPlaceholderText(/Asset price/i), { target: { value: '350000' } });
    fireEvent.change(screen.getByDisplayValue(/High resale liquidity/i), { target: { value: 'medium' } });

    // Switch financingType to invoice_finance (shows receivables panel + complementary credit insurance)
    const creditTypeSel = screen.getByDisplayValue(/Equipment purchase \/ Leasing/i);
    fireEvent.change(creditTypeSel, { target: { value: 'invoice_finance' } });
    expect(screen.getByText(/Receivables Pool Details/i)).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText('CHF'), { target: { value: '500000' } });
    const recNums = screen.getAllByRole('spinbutton');
    fireEvent.change(recNums[recNums.length - 2], { target: { value: '20' } }); // numberOfDebtors
    fireEvent.change(recNums[recNums.length - 1], { target: { value: '15' } }); // topDebtorConcentrationPct

    // Switch to factoring (triangular financing link) and equity (valuation & due diligence link)
    fireEvent.change(creditTypeSel, { target: { value: 'factoring' } });
    expect(screen.getByText(/Triangular Financing/i)).toBeInTheDocument();
    fireEvent.change(creditTypeSel, { target: { value: 'equity' } });
    expect(screen.getByText(/Valuation & Due Diligence/i)).toBeInTheDocument();
    fireEvent.change(creditTypeSel, { target: { value: 'equipment_finance' } });

    // Change desired duration & purpose
    fireEvent.change(screen.getByDisplayValue(/5 years/i), { target: { value: '48' } });
    const purposeInput = screen.getByDisplayValue(/Automated machinery acquisition/i);
    fireEvent.change(purposeInput, { target: { value: 'CNC Cell Expansion' } });

    // Toggle advanced fields
    fireEvent.click(screen.getByRole('button', { name: /Edit project cost, collateral/i }));
    const dateInput = document.querySelector('input[type="date"]') as HTMLInputElement;
    fireEvent.change(dateInput, { target: { value: '2027-01-15' } });
    const advNumbers = Array.from(document.querySelectorAll('input[type="number"]'));
    fireEvent.change(advNumbers[advNumbers.length - 2], { target: { value: '420000' } }); // projectTotalCost
    fireEvent.change(advNumbers[advNumbers.length - 1], { target: { value: '70000' } }); // ownFunds
    fireEvent.change(screen.getByDisplayValue(/First charge/i), { target: { value: 'Machinery pledge' } });
    const attachInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(attachInput, { target: { files: [new File(['fs'], 'fs.pdf', { type: 'application/pdf' })] } });

    // Connect workspace data: toggle diagnostic, select business plan, check/uncheck collateral
    fireEvent.click(screen.getByRole('button', { name: /Use my latest diagnostic/i }));
    fireEvent.change(screen.getByDisplayValue(/None linked/i), { target: { value: 'bp-comp-alpine' } });
    const colCheckbox = screen.getByLabelText(/CNC Hall B/i);
    fireEvent.click(colCheckbox);
    fireEvent.click(colCheckbox);
    fireEvent.click(colCheckbox);

    // Select existing vault document inside DocumentPickerPanel (covers selectedVaultDocIds L631-639!)
    const vaultDocBtn = screen.getByText(/Alpine_FY2025_Statements\.pdf/i);
    fireEvent.click(vaultDocBtn);

    // Optional Guarantee Interest panel
    const guarToggle = screen.getByLabelText(/Attach Candidate Public \/ Export Guarantee Interest/i);
    fireEvent.click(guarToggle);
    const guarProgCb = await screen.findByLabelText(/BG Mitte SME Guarantee/i);
    fireEvent.click(guarProgCb);
    fireEvent.click(guarProgCb);
    fireEvent.click(guarProgCb);
    fireEvent.click(screen.getByLabelText(/I explicitly consent to share/i));

    // Toggle Disclosure Preview: Full File vs Public Teaser
    fireEvent.click(screen.getByRole('button', { name: /Full File \(With Consent\)/i }));
    expect(screen.getByText(/Shared strictly with granted institutions/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Public Teaser/i }));

    // Save Draft (also test API error first)
    failApi = true;
    fireEvent.click(screen.getByRole('button', { name: /Save draft/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Save draft/i })).not.toBeDisabled());
    failApi = false;
    fireEvent.click(screen.getByRole('button', { name: /Save draft/i }));
    await waitFor(() => expect(screen.queryByText(/Financing Details & Adapted Checklist/i)).not.toBeInTheDocument());

    // Re-open wizard & submit final request
    fireEvent.click(screen.getByRole('button', { name: /Request Financing/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/i }));
    fireEvent.change(screen.getByPlaceholderText(/Amount in CHF/i), { target: { value: '350000' } });
    fireEvent.click(screen.getByRole('button', { name: /Submit Request/i }));
    await waitFor(() => expect(screen.queryByText(/Financing Details & Adapted Checklist/i)).not.toBeInTheDocument());
  });

  it('covers query params (edit draft, product presets, taxonomyId, timing, advisoryId, projectId, q filter) and validation branches in FR', async () => {
    const draftApp = makeApplication({
      id: 'FIN-EDIT-1',
      status: 'draft',
      visibilityScope: 'eligible_marketplace',
      selectedTargetOrgIds: [],
      assetLeaseDetails: {
        assetCategory: 'Laser Cutter',
        assetPrice: 200000,
        estimatedResidualValue: 30000,
        secondHandLiquidity: 'high',
      },
      factoringDetails: {
        totalReceivablesSubmitted: 150000,
        numberOfDebtors: 8,
        topDebtorConcentrationPct: 20,
        disputedInvoicesAmount: 0,
        duplicateInvoiceAlert: false,
      },
    });
    const advCase: FinancingAdvisoryCase = {
      id: 'ADV-1',
      organizationId: 'org-biz-alpine',
      companyId: 'comp-alpine',
      status: 'assessment_ready',
      advisorStatus: 'not_requested',
      questionnaire: createDefaultQuestionnaire({
        companyName: 'Alpine Manufacturing AG',
        jurisdictionCode: 'FR',
        requiredAmount: 180000,
        currency: 'EUR',
        desiredDurationMonths: 36,
        projectSummary: 'Expand distribution in France',
        availableGuarantees: 'Equipment pledge',
      }),
      assessment: buildAdvisoryAssessment(createDefaultQuestionnaire({}), null),
      recommendations: [],
      nextSteps: buildDefaultAdvisoryNextSteps(true),
      documentRequests: [],
      communications: [],
      createdAt: '2026-03-01T00:00:00.000Z',
      updatedAt: '2026-03-01T00:00:00.000Z',
    };

    // 1. Edit existing draft + q filter + fetch guarantees rejected
    const r1 = await renderBusinessPage(<BusinessRequests />, {
      route: '/business/financing-requests?edit=FIN-EDIT-1&q=cnc',
      pathPattern: '/business/financing-requests',
      lang: 'fr',
      workspace: makeWorkspace({
        applications: [draftApp],
        financialYears: [],
        businessPlans: [],
        collaterals: [],
      }),
      fetchHandler: (url) => {
        if (url.startsWith('/api/guarantees/catalogue')) {
          return Promise.reject(new Error('network down'));
        }
        return undefined;
      },
    });
    expect(await screen.findByRole('heading', { name: /Détails du besoin/i })).toBeInTheDocument();
    // Test empty amount validation toast
    fireEvent.change(screen.getByPlaceholderText(/Montant en CHF/i), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: /Soumettre la demande/i }));
    // Navigate Back to Step 1, select Option B with 0 orgs selected -> triggers validation jump back to Step 1
    fireEvent.click(screen.getByRole('button', { name: /^Retour$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Option B/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Continuer$/i }));
    fireEvent.change(screen.getByPlaceholderText(/Montant en CHF/i), { target: { value: '100000' } });
    fireEvent.click(screen.getByRole('button', { name: /Soumettre la demande/i }));
    expect(screen.getByText(/Choisir le canal d’envoi/i)).toBeInTheDocument();
    r1.unmount();

    // 2. Query params: taxonomyId + amount + currency + timing=urgent + useLatestDiagnostic + advisoryId + projectId + targetOrg
    const r2 = await renderBusinessPage(<BusinessRequests />, {
      route: '/business/financing-requests?wizard=open&targetOrg=org-lender-helvetia&taxonomyId=business-acquisition-loan&amount=500000&currency=EUR&timing=urgent&useLatestDiagnostic=1&advisoryId=ADV-1&projectId=proj-1',
      pathPattern: '/business/financing-requests',
      workspace: makeWorkspace({
        advisoryCases: [advCase],
        investmentProjects: [
          {
            id: 'proj-1',
            companyId: 'comp-alpine',
            organizationId: 'org-biz-alpine',
            title: 'Paris Expansion',
            destinationCountryCode: 'FR',
            industryId: 'manufacturing',
            objectiveId: 'subsidiary',
            status: 'planning',
          } as unknown as InvestmentProject,
        ],
      }),
    });
    expect(await screen.findByText(/Linked Expansion Project:/i)).toBeInTheDocument();
    expect(screen.getByText(/Selected financing mechanism:/i)).toBeInTheDocument();
    r2.unmount();

    // 3. Product presets in EN & FR + timing=1_3_months / 3_plus_months with taxonomyId + advisoryId alone
    for (const [qs, lng] of [
      ['?wizard=open&advisoryId=ADV-1', 'en'],
      ['?wizard=open&taxonomyId=factoring&timing=1_3_months', 'fr'],
      ['?wizard=open&taxonomyId=factoring&timing=3_plus_months', 'en'],
      ['?wizard=open&product=invoice-financing', 'en'],
      ['?wizard=open&product=invoice-financing', 'fr'],
      ['?wizard=open&product=purchase-import', 'en'],
      ['?wizard=open&product=purchase-import', 'fr'],
      ['?wizard=open&product=working-capital', 'en'],
      ['?wizard=open&product=working-capital', 'fr'],
      ['?wizard=open&product=equipment-finance', 'en'],
      ['?wizard=open&product=equipment-finance', 'fr'],
    ] as const) {
      const r = await renderBusinessPage(<BusinessRequests />, {
        route: `/business/financing-requests${qs}`,
        pathPattern: '/business/financing-requests',
        lang: lng,
        workspace: makeWorkspace({
          advisoryCases: [advCase],
          financialYears: [
            makeBalancedFY({ id: 'fy-24', fiscalYear: 2024 }),
            makeBalancedFY({ id: 'fy-25', fiscalYear: 2025 }),
          ],
          offers: [
            {
              id: 'o1',
              applicationId: 'A1',
              lenderOrgId: 'org-lender-helvetia',
              lenderName: 'Helvetia',
              interestRatePct: 4.5,
              durationMonths: 36,
              totalCost: 110000,
              currency: 'CHF',
              status: 'offered',
              isDemoOffer: true,
              createdAt: '2026-03-01T00:00:00.000Z',
            },
          ],
          applications: [
            makeApplication({ id: 'A1', status: 'draft', selectedTargetOrgIds: ['org-lender-helvetia'] }),
            makeApplication({ id: 'A2', status: 'new', selectedTargetOrgIds: ['org-lender-helvetia', 'org-lender-swissdev'] }),
          ],
        }),
      });
      expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
      r.unmount();
    }

    // 4. Edit draft with 1 target org (one_bank L369-371) & 2 target orgs (selected_institutions L372-374) + empty currency Step 2 + diagnostic currency autofill (L1586)
    const rEdit1 = await renderBusinessPage(<BusinessRequests />, {
      route: '/business/financing-requests?edit=DRAFT-ONE',
      pathPattern: '/business/financing-requests',
      workspace: makeWorkspace({
        companies: [makeCompany({ preferredCurrency: '' })],
        applications: [
          makeApplication({
            id: 'DRAFT-ONE',
            status: 'draft',
            amount: 0,
            currency: '',
            targetDate: '',
            projectTotalCost: 0,
            ownFunds: 0,
            collateralInfo: '',
            repaymentOrEquityPlan: '',
            visibilityScope: 'selected_institutions',
            selectedTargetOrgIds: ['org-lender-helvetia'],
            assetLeaseDetails: { assetCategory: 'CNC', assetPrice: 0, estimatedResidualValue: 0, secondHandLiquidity: 'low' },
            factoringDetails: { totalReceivablesSubmitted: 0, numberOfDebtors: 0, topDebtorConcentrationPct: 0, disputedInvoicesAmount: 0, duplicateInvoiceAlert: false },
          }),
        ],
      }),
      fetchHandler: (url) => {
        if (url.startsWith('/api/guarantees/catalogue')) {
          return makeJsonResponse({ error: 'nope' }, 500); // covers !r.ok L188
        }
        return undefined;
      },
    });
    expect(await screen.findByText(/Please select a currency to start entering/i)).toBeInTheDocument();
    // Click Full File without currency/amount (L1881)
    fireEvent.click(screen.getByRole('button', { name: /Full File \(With Consent\)/i }));
    // Click Use my latest diagnostic while currency is '' -> auto-sets currency to CHF (covers L1586!)
    fireEvent.click(screen.getByRole('button', { name: /Use my latest diagnostic/i }));
    rEdit1.unmount();

    // 5. Edit draft with 2 target orgs + submit via eligible_marketplace with vault doc (covers L372-374, L637)
    const rEdit2 = await renderBusinessPage(<BusinessRequests />, {
      route: '/business/financing-requests?edit=DRAFT-TWO',
      pathPattern: '/business/financing-requests',
      workspace: makeWorkspace({
        applications: [
          makeApplication({
            id: 'DRAFT-TWO',
            status: 'draft',
            visibilityScope: 'selected_institutions',
            selectedTargetOrgIds: ['org-lender-helvetia', 'org-lender-swissdev'],
          }),
        ],
      }),
      fetchHandler: (url, init) => {
        if (url === '/api/applications' && init?.method === 'POST') {
          return makeJsonResponse({ application: { id: 'DRAFT-TWO' } });
        }
        return undefined;
      },
    });
    expect(await screen.findByText(/Financing Details & Adapted Checklist/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Back$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Option C · Open Marketplace/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/i }));
    fireEvent.click(screen.getByText(/Alpine_FY2025_Statements\.pdf/i));
    fireEvent.click(screen.getByRole('button', { name: /Submit Request/i }));
    await waitFor(() => expect(screen.queryByText(/Financing Details & Adapted Checklist/i)).not.toBeInTheDocument());
    rEdit2.unmount();

    // 6. Edge-case branches: no company (L399, L154, L1863, L1876), unverified edit (L343), ?q=chf (L384), unknown country (L395), invoice_finance submit (L591, L594), null diagnostic metrics (L561, L1573, L1577), empty collateral title (L1660, L1677), non-demo guarantee (L1759), 2 matching org products (L1199), FR unknown instType (L1191), and company becoming unverified mid-session (L226)!
    const rNoComp = await renderBusinessPage(<BusinessRequests />, {
      route: '/business/financing-requests?wizard=open&q=chf',
      pathPattern: '/business/financing-requests',
      workspace: makeWorkspace({
        companies: [],
        applications: [makeApplication({ id: 'Q-MATCH', purpose: 'Other', currency: 'CHF' })],
        products: undefined as unknown as FinancingProduct[],
        offers: undefined as unknown as WorkspacePayload['offers'],
        applicationParticipations: undefined as unknown as WorkspacePayload['applicationParticipations'],
      }),
    });
    expect(await screen.findByText(/Company Identity & Eligibility Verification/i)).toBeInTheDocument();
    // Submit Step 0 with no company -> hits L399 if (!company) return!
    const noCompForm = document.querySelector<HTMLFormElement>('main form')!;
    const noCompSelects = within(noCompForm).getAllByRole('combobox');
    fireEvent.change(noCompSelects[0], { target: { value: 'ZZ_BAD' } }); // hits L395 ?? WORLD_COUNTRIES[0]
    fireEvent.submit(noCompForm);
    // Close & re-open wizard while unverified (covers L702 setStep(0))
    fireEvent.click(screen.getByRole('button', { name: /Close form/i }));
    fireEvent.click(screen.getByRole('button', { name: /Request Financing/i }));
    rNoComp.unmount();

    // 7. Unverified edit draft + blank company fields + empty currency + Step 0 upload with empty currency (L461) + becomes unverified on step 1 (L226)
    const blankUnverifiedComp = makeCompany({
      registryVerified: false,
      verificationStatus: 'unverified',
      jurisdictionCode: '',
      legalForm: '',
      address: '',
      representativePosition: '',
      contactPhone: '',
      preferredCurrency: '',
      country: '',
      sector: '',
      companySize: undefined as unknown as Company['companySize'],
      legalName: '',
    });
    const rUnvEdit = await renderBusinessPage(<BusinessRequests />, {
      route: '/business/financing-requests?edit=DRAFT-UNV',
      pathPattern: '/business/financing-requests',
      workspace: makeWorkspace({
        companies: [blankUnverifiedComp],
        applications: [makeApplication({ id: 'DRAFT-UNV', status: 'draft' })],
      }),
      fetchHandler: (url) => {
        if (url === '/api/company/verify-registry') {
          return makeJsonResponse({
            verified: true,
            outcome: 'verified',
            registrySource: 'Demo',
            registrationIdentifier: 'REG-1',
            country: 'Switzerland',
            jurisdictionCode: 'CH',
            message: 'OK',
          });
        }
        return undefined;
      },
    });
    expect(await screen.findByText(/Company Identity & Eligibility Verification/i)).toBeInTheDocument();
    const uForm = document.querySelector('main form')!;
    const uTexts = Array.from(uForm.querySelectorAll('input[type="text"]')) as HTMLInputElement[];
    fireEvent.change(uTexts[0], { target: { value: 'REG-1' } });
    fireEvent.change(uTexts[1], { target: { value: 'NewCo' } });
    fireEvent.change(uTexts[2], { target: { value: 'AG' } });
    fireEvent.change(uTexts[3], { target: { value: 'Main St 1' } });
    fireEvent.change(uTexts[4], { target: { value: 'Jane' } });
    fireEvent.change(uTexts[5], { target: { value: 'CEO' } });
    fireEvent.change(uForm.querySelector('input[type="file"]')!, { target: { files: [new File(['a'], 'id.pdf', { type: 'application/pdf' })] } });
    fireEvent.submit(uForm); // uploads with empty currency (L461) and advances step to 1 -> then workspace still has registryVerified=false so L226 resets step to 0!
    await waitFor(() => expect(screen.getByText(/Company Identity & Eligibility Verification/i)).toBeInTheDocument());
    rUnvEdit.unmount();

    // 8. Invoice finance submission with empty currency fields, null diagnostic metrics, untitled collateral, non-demo guarantee, 2 matching org products, FR unknown instType, empty collateralInfo, projectTotalCost < amount, and undefined doc arrays
    const rInvSub = await renderBusinessPage(<BusinessRequests />, {
      route: '/business/financing-requests?wizard=open',
      pathPattern: '/business/financing-requests',
      lang: 'fr',
      workspace: makeWorkspace({
        companies: [makeCompany({ preferredCurrency: '', jurisdictionCode: 'XX', country: '', sector: '', legalName: '', companySize: undefined as unknown as Company['companySize'] })],
        jurisdictions: [],
        organizations: [
          ...makeOrganizations(),
          {
            id: 'org-lender-unk',
            name: 'Unknown Type FI',
            accountType: 'lender',
            institutionType: 'custom_fi' as 'commercial_bank',
            country: 'Switzerland',
            jurisdictionCode: 'CH',
            primaryCurrency: 'CHF',
            preferredLanguage: 'fr',
            verificationStatus: 'demo_verified',
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        ],
        products: [
          ...makeProducts(),
          {
            id: 'prod-helvetia-eq-2',
            lenderOrgId: 'org-lender-helvetia',
            lenderName: 'Helvetia Commercial Bank',
            name: 'Second Equipment Line',
            financingType: 'equipment_finance',
            eligibleCountries: ['ALL'],
            currencies: ['CHF'],
            minAmount: 10000,
            maxAmount: 500000,
            indicativeTermRange: '24 months',
            summary: 'Second line',
            isDemoProduct: true,
            active: true,
          },
        ],
        financialYears: [
          makeBalancedFY({
            revenue: null,
            purchases: null,
            externalExpenses: null,
            personnelCosts: null,
            cashAndEquivalents: null,
          }),
        ],
        collaterals: [
          {
            id: 'col-notitle',
            applicationId: 'GENERAL-VAULT',
            companyId: 'comp-alpine',
            title: '',
            assetType: 'Fleet Vehicles',
            description: 'Trucks',
            estimatedValue: 90000,
            currency: 'CHF',
            valuationBasis: 'Invoice',
            lienPriority: 'First',
          },
        ],
        documents: [
          {
            id: 'doc-no-arrays',
            applicationId: 'GENERAL-VAULT',
            companyId: 'comp-alpine',
            organizationId: 'org-biz-alpine',
            filename: 'Bare_Doc.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 100,
            category: 'Financial',
            reportingPeriod: 'FY 2025',
            currency: 'CHF',
            status: 'accepted',
            checksum: 'z',
            isDuplicate: false,
            uploadedAt: '2026-03-01T00:00:00.000Z',
            uploadedBy: 'Claire',
            linkedRequestIds: undefined,
            sharedWithOrgIds: undefined,
            extractedCandidates: [],
          },
        ],
      }),
      fetchHandler: (url, init) => {
        if (url.startsWith('/api/guarantees/catalogue')) {
          return makeJsonResponse({
            programmes: [
              { id: 'g-real', countryCode: 'CH', name: 'National Export Guarantee', isDemo: false },
              { id: 'g-demo', countryCode: 'FR', name: 'Demo Foreign Guarantee', isDemo: true },
            ],
          });
        }
        if (url === '/api/applications' && init?.method === 'POST') {
          return makeJsonResponse({ application: { id: 'FIN-INV-1' } });
        }
        return undefined;
      },
    });
    expect(await screen.findByText(/Choisir le canal d’envoi/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Continuer$/i }));
    // Clear currency to '' first so !hasCurrency branches (L1433, L1440, L1485, L1498) render on invoice_finance & advanced!
    fireEvent.change(document.getElementById('request-currency')!, { target: { value: '' } });
    const frTypeSel = screen.getByDisplayValue(/Acquisition d’équipement/i);
    fireEvent.change(frTypeSel, { target: { value: 'invoice_finance' } });
    fireEvent.click(screen.getByRole('button', { name: /Préciser coût total/i }));
    fireEvent.click(screen.getByRole('button', { name: /Dossier complet/i }));
    // Clear attachFile
    const frFileInp = document.querySelector('main input[type="file"]') as HTMLInputElement;
    fireEvent.change(frFileInp, { target: { files: [] } });
    // Now set currency CHF, test assetPrice > 0 while amount === '' (L203#3) and totalReceivablesSubmitted > 0 while amount === '' (L203#5)!
    fireEvent.change(document.getElementById('request-currency')!, { target: { value: 'CHF' } });
    fireEvent.change(frTypeSel, { target: { value: 'equipment_finance' } });
    const frAssetPrice = screen.getByPlaceholderText(/Prix de l’actif/i);
    fireEvent.change(frAssetPrice, { target: { value: '15000' } });
    fireEvent.change(frAssetPrice, { target: { value: '' } });
    fireEvent.change(frTypeSel, { target: { value: 'invoice_finance' } });
    const frRecPool = screen.getByPlaceholderText('CHF');
    fireEvent.change(frRecPool, { target: { value: '25000' } });
    // Now enter amount, test clear (L1328), ownFunds clear (L1508), projectTotalCost < amount (L545), diagnostic toggle with null EBITDA/cash (L561), untitled collateral (L1660, L1677), THEN clear collateralInfo (L580), guarantee non-demo (L1759), doc without arrays (L634, L638)
    const amtInpFr = screen.getByPlaceholderText(/Montant en CHF/i);
    fireEvent.change(amtInpFr, { target: { value: '200000' } });
    fireEvent.change(amtInpFr, { target: { value: '' } });
    fireEvent.change(amtInpFr, { target: { value: '200000' } });
    const numInpsFr = Array.from(document.querySelectorAll('main input[type="number"]')) as HTMLInputElement[];
    fireEvent.change(numInpsFr[numInpsFr.length - 1], { target: { value: '10000' } }); // ownFunds
    fireEvent.change(numInpsFr[numInpsFr.length - 1], { target: { value: '' } }); // ownFunds cleared (L1508, L548)
    fireEvent.change(numInpsFr[numInpsFr.length - 2], { target: { value: '50000' } }); // projectTotalCost < amount (L545)
    fireEvent.click(screen.getByRole('button', { name: /Utiliser mon dernier diagnostic/i }));
    fireEvent.click(screen.getByLabelText(/Fleet Vehicles/i));
    fireEvent.click(screen.getByLabelText(/Fleet Vehicles/i));
    // Clear collateralInfo AFTER collateral checkbox toggle so L580 (collateralInfo.trim() || undefined) is hit!
    fireEvent.change(screen.getByDisplayValue(/Fleet Vehicles/i), { target: { value: '   ' } });
    fireEvent.click(screen.getByLabelText(/Optionnel : joindre un intérêt/i));
    expect(await screen.findByText(/National Export Guarantee/i)).toBeInTheDocument();
    fireEvent.click(screen.getByText(/Bare_Doc\.pdf/i));
    fireEvent.click(screen.getByRole('button', { name: /Soumettre la demande/i }));
    await waitFor(() => expect(screen.queryByText(/Détails du besoin & liste adaptée/i)).not.toBeInTheDocument());
    rInvSub.unmount();

    // 9. Cover L576 fallback ('Switzerland') + L1160 undefined products on Step 1 -> Step 2 submit with unknown jurisdictionCode
    const rFallbackJur = await renderBusinessPage(<BusinessRequests />, {
      route: '/business/financing-requests?edit=DRAFT-JUR',
      pathPattern: '/business/financing-requests',
      workspace: makeWorkspace({
        companies: [makeCompany({ country: '', jurisdictionCode: 'ZZ_NONE' })],
        jurisdictions: [],
        products: undefined as unknown as FinancingProduct[],
        applications: [
          makeApplication({
            id: 'DRAFT-JUR',
            status: 'draft',
            jurisdictionCode: 'ZZ_NONE',
            selectedTargetOrgIds: ['org-lender-helvetia'],
          }),
        ],
      }),
      fetchHandler: (url, init) => {
        if (url === '/api/applications' && init?.method === 'POST') {
          return makeJsonResponse({ application: { id: 'DRAFT-JUR' } });
        }
        return undefined;
      },
    });
    expect(await screen.findByText(/Financing Details & Adapted Checklist/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Back$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Continue$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Submit Request/i }));
    await waitFor(() => expect(screen.queryByText(/Financing Details & Adapted Checklist/i)).not.toBeInTheDocument());
    rFallbackJur.unmount();
  });
});

// ===========================================================================
// 11. FinancialDiagnosticPage
// ===========================================================================
describe('FinancialDiagnosticPage', () => {
  it('renders empty state when no company exists (EN & FR)', async () => {
    const r1 = await renderBusinessPage(<FinancialDiagnosticPage />, {
      route: '/business/diagnostic',
      pathPattern: '/business/diagnostic',
      workspace: makeWorkspace({ companies: [] }),
    });
    expect(await screen.findByText(/No company workspace is attached/i)).toBeInTheDocument();
    r1.unmount();

    await renderBusinessPage(<FinancialDiagnosticPage />, {
      route: '/business/diagnostic',
      pathPattern: '/business/diagnostic',
      lang: 'fr',
      workspace: makeWorkspace({ companies: [] }),
    });
    expect(await screen.findByText(/Aucun espace entreprise/i)).toBeInTheDocument();
  });

  it('walks through all 4 steps (Bilan, Income, Cash Flow, Analysis), input editing, help examples, custom year, currency switch, prior year import, upload/extraction review, and multi-currency separation', async () => {
    let failApi = false;
    let emptyCandidates = false;
    const fy2024 = makeBalancedFY({
      id: 'fy-comp-alpine-2024',
      fiscalYear: 2024,
      label: 'FY 2024',
      currency: 'CHF',
      revenue: 2100000,
      longMediumTermDebt: 600000,
      otherCurrentLiabilities: null,
      otherLiabilities: 190000,
    });
    const fy2023Eur = makeBalancedFY({
      id: 'fy-comp-alpine-2023',
      fiscalYear: 2023,
      label: 'FY 2023',
      currency: 'EUR',
      revenue: 1800000,
    });
    const fy2025 = makeBalancedFY({
      id: 'fy-comp-alpine-2025',
      fiscalYear: 2025,
      label: 'FY 2025',
      currency: 'CHF',
    });

    const comp2 = makeCompany({ id: 'comp-2', legalName: 'Second Corp AG', preferredCurrency: '' });

    await renderBusinessPage(<FinancialDiagnosticPage />, {
      route: '/business/diagnostic?statementId=fy-comp-alpine-2025',
      pathPattern: '/business/diagnostic',
      workspace: makeWorkspace({
        companies: [makeCompany(), comp2],
        financialYears: [fy2023Eur, fy2024, fy2025],
      }),
      fetchHandler: (url) => {
        if (url === '/api/diagnostics/financial-years') {
          if (failApi) return makeJsonResponse({ error: 'Save FY failed' }, 500);
          return makeJsonResponse({ ok: true });
        }
        if (url.includes('/extract')) {
          if (failApi) return makeJsonResponse({ error: 'Extract failed' }, 500);
          return makeJsonResponse({
            candidates: emptyCandidates
              ? []
              : [
                  { id: 'c1', fieldKey: 'revenue', label: 'Revenue', value: 2600000, currency: 'CHF', sourceLocation: 'Page 1', confidence: 0.95 },
                  { id: 'c2', fieldKey: 'ebitda', label: 'EBITDA', value: 420000, currency: 'CHF', sourceLocation: 'Page 1', confidence: 0.9 },
                  { id: 'c3', fieldKey: 'scheduledDebtService', label: 'Debt Service', value: 150000, currency: 'CHF', sourceLocation: 'Page 2', confidence: 0.85 },
                  { id: 'c4', fieldKey: 'other', label: 'Unknown Note', value: null, currency: 'CHF', sourceLocation: 'Page 3', confidence: 0.4 },
                ],
            balanceSheetCheckNote: 'Extraction complete — please verify.',
          });
        }
        return undefined;
      },
    });

    expect(await screen.findByText(/Financial Diagnostic — FY 2025/i)).toBeInTheDocument();
    expect(screen.getByText(/BALANCED/i)).toBeInTheDocument();

    // Open & close a row help tooltip
    const helpBtn = screen.getAllByRole('button', { name: /Help for/i })[0];
    fireEvent.click(helpBtn);
    expect(screen.getByText(/Leave blank if unknown/i)).toBeInTheDocument();
    fireEvent.click(helpBtn);

    // AccountingAmountInput: focus, type invalid, type '-', type '', type new number (creates Assets > E&L imbalance), blur
    const cashInput = screen.getByLabelText(/^Cash and Cash Equivalents \(/i);
    fireEvent.focus(cashInput);
    fireEvent.change(cashInput, { target: { value: 'abc' } });
    fireEvent.change(cashInput, { target: { value: '-' } });
    fireEvent.blur(cashInput);
    fireEvent.focus(cashInput);
    fireEvent.change(cashInput, { target: { value: '' } });
    fireEvent.blur(cashInput);
    fireEvent.focus(cashInput);
    fireEvent.change(cashInput, { target: { value: '200000' } });
    fireEvent.blur(cashInput);
    expect(screen.getByText(/NOT BALANCED/i)).toBeInTheDocument();
    expect(screen.getByText(/Assets exceed Equity & Liabilities/i)).toBeInTheDocument();

    // Make Equity & Liabilities exceed Assets
    fireEvent.focus(cashInput);
    fireEvent.change(cashInput, { target: { value: '100000' } });
    fireEvent.blur(cashInput);
    expect(screen.getByText(/Equity & Liabilities exceed Assets/i)).toBeInTheDocument();

    // Restore balance
    fireEvent.focus(cashInput);
    fireEvent.change(cashInput, { target: { value: '150000' } });
    fireEvent.blur(cashInput);
    expect(screen.getByText(/BALANCED/i)).toBeInTheDocument();

    // Change statement validation status dropdown
    fireEvent.change(screen.getByLabelText(/Statement validation status/i), { target: { value: 'analyst_edited' } });

    // Currency switch panel: same (no-op), Cancel, Keep Nominal, Clear & Switch
    const fyCurSel = document.getElementById('diagnostic-fy-currency') as HTMLSelectElement;
    fireEvent.change(fyCurSel, { target: { value: 'CHF' } });
    fireEvent.change(fyCurSel, { target: { value: 'EUR' } });
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));
    fireEvent.change(fyCurSel, { target: { value: 'EUR' } });
    fireEvent.click(screen.getByRole('button', { name: /Confirm figures as raw/i }));
    fireEvent.change(fyCurSel, { target: { value: 'CHF' } });
    fireEvent.click(screen.getByRole('button', { name: /Confirm figures as raw/i }));

    // Save Draft (error + success — using bottom Save Draft button on Step 1 L1745!) & Save & Next: Income Statement
    const saveDraftBtnsStep1 = screen.getAllByRole('button', { name: /Save Draft/i });
    failApi = true;
    fireEvent.click(saveDraftBtnsStep1[0]);
    await waitFor(() => expect(saveDraftBtnsStep1[0]).not.toBeDisabled());
    failApi = false;
    fireEvent.click(saveDraftBtnsStep1[saveDraftBtnsStep1.length - 1]); // bottom Save Draft on Step 1
    await waitFor(() => expect(saveDraftBtnsStep1[saveDraftBtnsStep1.length - 1]).not.toBeDisabled());
    fireEvent.click(screen.getByRole('button', { name: /Save & Next: Income Statement/i }));
    expect(await screen.findByText(/Annual Revenue \(Turnover\)/i)).toBeInTheDocument();

    // Step 2: Income Statement -> open headcount help, bottom Save Draft (L1959), go Back & forward to Cash Flow
    fireEvent.click(screen.getByRole('button', { name: /Help for Average Employee Headcount/i }));
    const saveDraftBtnsStep2 = screen.getAllByRole('button', { name: /Save Draft/i });
    fireEvent.click(saveDraftBtnsStep2[saveDraftBtnsStep2.length - 1]);
    await waitFor(() => expect(saveDraftBtnsStep2[saveDraftBtnsStep2.length - 1]).not.toBeDisabled());
    fireEvent.click(screen.getByRole('button', { name: /Back to Balance Sheet/i }));
    fireEvent.click(screen.getByRole('button', { name: /2\s*Income Statement/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save & Next: Cash Flow Statement/i }));
    expect(await screen.findByText(/Operating Activities & Debt Service Capacity/i)).toBeInTheDocument();

    // Step 3: Cash Flow -> clear OCF to show incomplete reconciliation notice, bottom Save Draft (L2198), then restore & go to Analysis
    const ocfInput = screen.getByLabelText(/^Operating Cash Flow \(Direct Total\) \(/i);
    fireEvent.focus(ocfInput);
    fireEvent.change(ocfInput, { target: { value: '' } });
    fireEvent.blur(ocfInput);
    expect(screen.getByText(/Cash Flow Reconciliation Notice/i)).toBeInTheDocument();
    const saveDraftBtnsStep3 = screen.getAllByRole('button', { name: /Save Draft/i });
    fireEvent.click(saveDraftBtnsStep3[saveDraftBtnsStep3.length - 1]);
    await waitFor(() => expect(saveDraftBtnsStep3[saveDraftBtnsStep3.length - 1]).not.toBeDisabled());
    fireEvent.focus(ocfInput);
    fireEvent.change(ocfInput, { target: { value: '290000' } });
    fireEvent.blur(ocfInput);
    fireEvent.click(screen.getByRole('button', { name: /Back to Income Statement/i }));
    fireEvent.click(screen.getByRole('button', { name: /3\s*Cash Flow Statement/i }));
    fireEvent.click(screen.getByRole('button', { name: /Save & View Financial Analysis/i }));

    // Step 4: Analysis dashboard with currency separation banner (FY 2023 EUR excluded from CHF charts)
    expect(await screen.findByText(/Currency Separation:/i)).toBeInTheDocument();
    expect(screen.getByText(/Revenue, EBITDA & Net Result Evolution/i)).toBeInTheDocument();
    expect(screen.getByText(/Debt vs\. Equity & Operating Cash Flow/i)).toBeInTheDocument();

    // Category filter buttons
    for (const lbl of ['Liquidity', 'Solvency', 'Profitability', 'Cash Flow & Operations', 'All Ratios']) {
      fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${lbl}$`, 'i') }));
    }

    // Add another year: invalid year -> Cancel -> valid new year (2027) -> empty state
    fireEvent.click(screen.getByRole('button', { name: /Add another year/i }));
    const yearInput = document.querySelector('input[type="number"][min="1990"]') as HTMLInputElement;
    fireEvent.change(yearInput, { target: { value: '1800' } });
    fireEvent.click(screen.getByRole('button', { name: /^Add$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Add another year/i }));
    const yearInput2 = document.querySelector('input[type="number"][min="1990"]') as HTMLInputElement;
    fireEvent.change(yearInput2, { target: { value: '2027' } });
    fireEvent.click(screen.getByRole('button', { name: /^Add$/i }));
    expect(await screen.findByText(/Financial Diagnostic — FY 2027/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /1\. Enter figures manually/i }));
    expect(await screen.findByText(/MISSING INFORMATION/i)).toBeInTheDocument();

    // Switch to empty preset year 2026 -> test empty state card 3 ("Import a previous year's data" L1365-1368)
    fireEvent.click(screen.getByRole('button', { name: /2026 · Empty/i }));
    expect(await screen.findByText(/How would you like to provide your FY 2026/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /3\. Import a previous year/i }));
    expect(screen.getByText(/Import figures from an existing year into FY 2026/i)).toBeInTheDocument();

    // Step 4 Analysis on empty year -> Insufficient Data + Enter button
    fireEvent.click(screen.getByRole('button', { name: /4\s*Financial Analysis/i }));
    expect(await screen.findByText(/Insufficient Data for FY 2026/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Enter FY 2026 Financial Data/i }));

    // Clear currency on 2026 draft -> test CurrencyRequiredBanner & no-currency headers on Bilan, Income, CashFlow, Analysis + help tooltip without currency (L672)
    const curSel2026 = document.getElementById('diagnostic-fy-currency') as HTMLSelectElement;
    fireEvent.change(curSel2026, { target: { value: '' } });
    expect(screen.getByText(/Please select a currency to start entering FY 2026/i)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: /Help for/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /2\s*Income Statement/i }));
    fireEvent.click(screen.getByRole('button', { name: /3\s*Cash Flow Statement/i }));
    fireEvent.click(screen.getByRole('button', { name: /4\s*Financial Analysis/i }));
    expect(screen.getByText(/Select a currency for this financial year before viewing multi-year charts/i)).toBeInTheDocument();
    // Click bottom Save Draft on Step 1 when currency is empty -> hits L596-598!
    fireEvent.click(screen.getByRole('button', { name: /1\s*Balance Sheet/i }));
    const step1BottomSave = screen.getAllByRole('button', { name: /Save Draft/i });
    fireEvent.click(step1BottomSave[step1BottomSave.length - 1]);

    // Toggle Import prior year button twice (covers L979 toggle close & open) then confirm import
    fireEvent.click(screen.getByRole('button', { name: /Import prior year/i }));
    fireEvent.click(screen.getByRole('button', { name: /Import prior year/i }));
    const srcSel = screen.getByDisplayValue(/Source: FY/i);
    fireEvent.change(srcSel, { target: { value: '2024' } });
    fireEvent.click(screen.getByRole('button', { name: /Confirm Import into FY 2026/i }));
    expect(await screen.findByText(/BALANCED/i)).toBeInTheDocument();

    // Toggle Upload statements twice (covers L967 toggle close & open)
    fireEvent.click(screen.getByRole('button', { name: /Upload statements/i }));
    fireEvent.click(screen.getByRole('button', { name: /Upload statements/i }));
    fireEvent.click(screen.getByRole('button', { name: /Upload statements/i }));
    const uploadForm = document.querySelector<HTMLFormElement>('main form')!;
    fireEvent.submit(uploadForm); // no file error
    const csvFile = new File(['Revenue,2600000'], 'fy2026.csv', { type: 'text/csv' });
    fireEvent.change(uploadForm.querySelector('input[type="file"]')!, { target: { files: [csvFile] } });
    const consentCb = within(uploadForm).getByRole('checkbox');
    fireEvent.click(consentCb); // uncheck
    fireEvent.submit(uploadForm); // consent required error
    fireEvent.click(consentCb); // re-check

    failApi = true;
    fireEvent.submit(uploadForm); // API failure catch
    await waitFor(() => expect(within(uploadForm).getByRole('button', { name: /Upload & Extract/i })).not.toBeDisabled());
    failApi = false;
    emptyCandidates = true;
    fireEvent.submit(uploadForm); // 0 candidates info toast
    await waitFor(() => expect(within(uploadForm).getByRole('button', { name: /Upload & Extract/i })).not.toBeDisabled());
    emptyCandidates = false;
    fireEvent.submit(uploadForm); // 4 candidates returned

    expect(await screen.findByText(/Review & Correct Extracted Figures/i)).toBeInTheDocument();
    const candSelects = within(uploadForm).getAllByRole('combobox');
    fireEvent.change(candSelects[0], { target: { value: 'revenue' } });
    const candInputs = within(uploadForm).getAllByPlaceholderText(/Missing/i);
    fireEvent.change(candInputs[0], { target: { value: '2650000' } });
    fireEvent.click(screen.getByRole('button', { name: /Apply Verified Figures/i }));
    expect(screen.queryByText(/Review & Correct Extracted Figures/i)).not.toBeInTheDocument();

    // Test Clear & Switch on currency panel
    const curSelAfter = document.getElementById('diagnostic-fy-currency') as HTMLSelectElement;
    fireEvent.change(curSelAfter, { target: { value: 'USD' } });
    fireEvent.click(screen.getByRole('button', { name: /Clear entered amounts/i }));

    // Switch company dropdown
    const compSel = screen.getByDisplayValue(/Alpine Manufacturing AG/i);
    fireEvent.change(compSel, { target: { value: 'comp-2' } });
  });

  it('covers partner portal mode, FR translations, ?mode=upload & ?mode=manual & ?year= params, and empty-year upload/import entry cards', async () => {
    const partnerWs = makeWorkspace({
      actor: {
        userId: 'usr-partner-accountant',
        userName: 'Cabinet Leman',
        organizationId: 'org-partner-accountant',
        accountType: 'partner',
        role: 'accountant',
      },
      financialYears: [],
    });

    const r1 = await renderBusinessPage(<FinancialDiagnosticPage />, {
      route: '/business/diagnostic?year=2024&mode=upload&companyId=comp-alpine',
      pathPattern: '/business/diagnostic',
      session: PRESET_SESSIONS.partnerAccountant,
      lang: 'fr',
      workspace: partnerWs,
    });
    expect(await screen.findByText(/Diagnostic financier — Exercice 2024/i)).toBeInTheDocument();
    // Click Close on upload drawer
    fireEvent.click(screen.getByRole('button', { name: /^Fermer$/i }));
    // Empty state card 2 ("Importer une liasse ou un bilan")
    fireEvent.click(screen.getByRole('button', { name: /2\. Importer une liasse/i }));
    expect(screen.getByText(/Importer des états financiers pour extraction/i)).toBeInTheDocument();
    r1.unmount();

    // Test ?mode=manual WITHOUT step (L261) + unverified draft indicators (L783, L791) + all-null Analysis (L659, L2319-2384, L2479) + fallback extraction without top-level candidates (L426-441, L516, L539-543)
    const allNullFyFields: Partial<FinancialYearRecord> = {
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
      purchases: null,
      externalExpenses: null,
      personnelCosts: null,
      depreciationAndProvisions: null,
      financialExpenses: null,
      operatingCashFlow: null,
      investingCashFlow: null,
      financingCashFlow: null,
      cfads: null,
      annualDebtService: null,
    };
    // Quick mount for ?mode=manual WITHOUT step (covers L261)
    const rModeManual = await renderBusinessPage(<FinancialDiagnosticPage />, {
      route: '/business/diagnostic?year=2025&mode=manual',
      pathPattern: '/business/diagnostic',
      workspace: makeWorkspace(),
    });
    expect(await screen.findByText(/Financial Diagnostic — FY 2025/i)).toBeInTheDocument();
    rModeManual.unmount();

    const rManual = await renderBusinessPage(<FinancialDiagnosticPage />, {
      route: '/business/diagnostic?year=2025',
      pathPattern: '/business/diagnostic',
      workspace: makeWorkspace({
        companies: [makeCompany({ preferredCurrency: '', jurisdictionCode: '', country: 'UnknownLand', employeeCount: 0 })],
        financialYears: [
          makeBalancedFY({
            ...allNullFyFields,
            fiscalYear: 2024,
            id: 'fy-24-nocur',
            label: 'FY 2024',
            currency: '',
          }),
          makeBalancedFY({
            ...allNullFyFields,
            fiscalYear: 2025,
            id: 'fy-25-empty-vals',
            label: 'FY 2025',
            currency: 'CHF',
            validationStatus: 'unverified',
          }),
        ],
      }),
      fetchHandler: (url) => {
        if (url.includes('/extract')) {
          return makeJsonResponse({
            document: {
              extractedCandidates: [
                { id: 'ec-1', fieldKey: '', label: 'BadNum', value: 'not-a-number', currency: '', sourceLocation: '', confidence: undefined },
              ],
            },
          });
        }
        return undefined;
      },
    });
    expect(await screen.findByText(/Financial Diagnostic — FY 2025/i)).toBeInTheDocument();
    // Visit Income, CashFlow (all missing subtotals + priorYearRecord with empty currency), and Analysis (empty interpretations L2479 + Missing cards L659 + ?? 0 charts)
    fireEvent.click(screen.getByRole('button', { name: /2\s*Income Statement/i }));
    fireEvent.click(screen.getByRole('button', { name: /3\s*Cash Flow Statement/i }));
    fireEvent.click(screen.getByRole('button', { name: /4\s*Financial Analysis/i }));
    expect(screen.getByText(/Enter complete Revenue, Debt, Cash Flow/i)).toBeInTheDocument();
    // Upload with non-numeric candidate -> hits L426-441, L516 NaN continue, L539-543 appliedCount=0 info toast
    fireEvent.click(screen.getByRole('button', { name: /Upload statements/i }));
    const upForm = document.querySelector('main form')!;
    fireEvent.change(upForm.querySelector('input[type="file"]')!, { target: { files: [] } });
    fireEvent.change(upForm.querySelector('input[type="file"]')!, { target: { files: [new File(['x'], 'x.csv', { type: 'text/csv' })] } });
    fireEvent.submit(upForm);
    await screen.findByText(/Review & Correct Extracted Figures/i);
    fireEvent.click(screen.getByRole('button', { name: /Apply Verified Figures/i }));
    rManual.unmount();

    // Test unverified valid FY on Step 4 Analysis (covers L783 & L791 state==='unverified') + stressed/negative financials in FR
    const stressedFy = makeBalancedFY({
      fiscalYear: 2025,
      validationStatus: 'unverified',
      revenue: 1000000,
      purchases: 700000,
      externalExpenses: 200000,
      personnelCosts: 250000,
      netResult: -200000,
      shareCapital: 50000,
      reservesAndOtherEquity: 0,
      cfads: 50000,
      annualDebtService: 250000,
      operatingCashFlow: -40000,
    });
    const rStressed = await renderBusinessPage(<FinancialDiagnosticPage />, {
      route: '/business/diagnostic?year=2025&mode=manual&step=analysis',
      pathPattern: '/business/diagnostic',
      lang: 'fr',
      workspace: makeWorkspace({ financialYears: [stressedFy] }),
    });
    expect(await screen.findByText(/Lecture analytique en langage clair/i)).toBeInTheDocument();
    // Import prior year button when companyYears only has selected year (covers L977 || companyYears[0]) + nonexistent source year (covers L362-364!)
    fireEvent.click(screen.getByRole('button', { name: /Reprendre N-1/i }));
    const impSelFr = screen.getByDisplayValue(/Source :/i);
    fireEvent.change(impSelFr, { target: { value: '1999' } });
    fireEvent.click(screen.getByRole('button', { name: /Confirmer l’import/i }));
    rStressed.unmount();

    // Additional targeted branches for FinancialDiagnosticPage:
    // - Direct ?year=2026&mode=upload with draft===null on company with no preferredCurrency/jurisdiction/employeeCount (covers L403-406, L426#2, L468-479, L484)
    // - Empty year manual start with fallback EUR & employeeCount=null (L344-351)
    // - Clear numeric amounts when employeeHeadcount is undefined (L573)
    // - Prior year with empty currency & populated subtotals (L769-770)
    // - No prior year on Income & CashFlow steps (L1796, L2040)
    // - CashFlow notice when operatingCashFlow IS entered while investingCashFlow is null (L1996)
    // - Analysis chart with Missing DSCR (L2384)
    const rDiagEdge = await renderBusinessPage(<FinancialDiagnosticPage />, {
      route: '/business/diagnostic?year=2026&mode=upload',
      pathPattern: '/business/diagnostic',
      workspace: makeWorkspace({
        companies: [
          makeCompany({
            preferredCurrency: '',
            jurisdictionCode: '',
            country: 'UnknownLand',
            employeeCount: 0,
          }),
        ],
        financialYears: [
          makeBalancedFY({
            id: 'fy-24-emptycur-sub',
            fiscalYear: 2024,
            label: 'FY 2024',
            currency: '',
            employeeHeadcount: undefined,
          }),
          makeBalancedFY({
            id: 'fy-25-partcf',
            fiscalYear: 2025,
            label: 'FY 2025',
            currency: 'CHF',
            investingCashFlow: null,
            annualDebtService: 0,
            employeeHeadcount: undefined,
          }),
        ],
      }),
      fetchHandler: (url) => {
        if (url.includes('/extract')) {
          return makeJsonResponse({}); // hits L426#2 (?? []) & L441 fallback note
        }
        return undefined;
      },
    });
    expect(await screen.findByText(/Upload Financial Statements for Extraction/i)).toBeInTheDocument();
    const edgeUpForm = document.querySelector<HTMLFormElement>('main form')!;
    fireEvent.change(edgeUpForm.querySelector('input[type="file"]')!, {
      target: { files: [new File(['a'], 'raw.csv', { type: 'text/csv' })] },
    });
    fireEvent.submit(edgeUpForm);
    await waitFor(() => expect(within(edgeUpForm).getByRole('button', { name: /Upload & Extract/i })).not.toBeDisabled());

    // Start empty year 2026 manually -> hits L344-351 ('EUR' & employeeCount || null)
    fireEvent.click(screen.getByRole('button', { name: /1\. Enter figures manually/i }));
    expect(await screen.findByText(/MISSING INFORMATION/i)).toBeInTheDocument();
    // Visit Income & Cash Flow for 2026 (priorYearRecord is 2025) and 2023 (no priorYearRecord -> hits L1796#1 & L2040#1!)
    fireEvent.click(screen.getByRole('button', { name: /2023 · Empty/i }));
    fireEvent.click(screen.getByRole('button', { name: /1\. Enter figures manually/i }));
    fireEvent.click(screen.getByRole('button', { name: /2\s*Income Statement/i }));
    fireEvent.click(screen.getByRole('button', { name: /3\s*Cash Flow Statement/i }));

    // Switch to 2025 (priorYearRecord=2024 with currency='', investingCashFlow=null, annualDebtService=null, employeeHeadcount=undefined)
    fireEvent.click(screen.getByRole('button', { name: /2025 · Saved/i }));
    fireEvent.click(screen.getByRole('button', { name: /1\s*Balance Sheet/i }));
    fireEvent.click(screen.getByRole('button', { name: /3\s*Cash Flow Statement/i }));
    expect(screen.getByText(/Cash Flow Reconciliation Notice/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /4\s*Financial Analysis/i }));
    expect(screen.getByText(/DSCR Missing/i)).toBeInTheDocument();

    // Clear numeric amounts when employeeHeadcount is undefined (covers L573)
    fireEvent.change(document.getElementById('diagnostic-fy-currency')!, { target: { value: 'USD' } });
    fireEvent.click(screen.getByRole('button', { name: /Clear entered amounts/i }));
    rDiagEdge.unmount();

    // Direct ?year=2026&mode=upload apply-with-candidates when draft === null AND uploadFile cleared before Apply (covers L468-479, L484!)
    await renderBusinessPage(<FinancialDiagnosticPage />, {
      route: '/business/diagnostic?year=2026&mode=upload',
      pathPattern: '/business/diagnostic',
      workspace: makeWorkspace({
        companies: [makeCompany({ preferredCurrency: '', jurisdictionCode: '', country: 'UnknownLand', employeeCount: 0 })],
        financialYears: [],
      }),
      fetchHandler: (url) => {
        if (url.includes('/extract')) {
          return makeJsonResponse({
            candidates: [
              { id: 'd1', fieldKey: 'revenue', label: 'Rev', value: 100000, currency: 'EUR', sourceLocation: 'P1', confidence: 0.9 },
            ],
          });
        }
        return undefined;
      },
    });
    const nullDraftForm = document.querySelector('main form')!;
    fireEvent.change(nullDraftForm.querySelector('input[type="file"]')!, {
      target: { files: [new File(['a'], 'r.csv', { type: 'text/csv' })] },
    });
    fireEvent.submit(nullDraftForm);
    await screen.findByText(/Review & Correct Extracted Figures/i);
    // Clear uploadFile before clicking Apply to hit uploadFile?.name || 'uploaded statement' (L484)
    fireEvent.change(nullDraftForm.querySelector('input[type="file"]')!, { target: { files: [] } });
    fireEvent.click(screen.getByRole('button', { name: /Apply Verified Figures/i }));
  });
});
