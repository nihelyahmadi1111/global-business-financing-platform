import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { LanguageProvider } from '../../src/context/LanguageContext.tsx';
import {
  WorkspaceProvider,
  type DemoSession,
  type WorkspacePayload,
} from '../../src/context/WorkspaceContext.tsx';
import { WorkflowCurrencyProvider } from '../../src/context/WorkflowCurrencyContext.tsx';
import { GuideProvider } from '../../src/components/guide/GuideContext.tsx';
import { GuidedQuestionnaire } from '../../src/components/guide/GuidedQuestionnaire.tsx';
import { PRESET_SESSIONS, setTestSession } from './helpers/renderWithProviders.tsx';
import {
  buildAdvisoryAssessment,
  buildDefaultAdvisoryNextSteps,
  createDefaultQuestionnaire,
} from '../../src/services/advisoryEngine.ts';
import type {
  Company,
  ExistingLoan,
  FinancingAdvisoryCase,
  FinancingProduct,
  FinancialYearRecord,
  UserRole,
  AccountType,
} from '../../src/types/domain.ts';
import { SOLUTIONS_LIST, type Opportunity } from '../../src/data/solutionsSupportData.ts';

// Target 14 page modules
import { SignUpPage, SignInPage, ForgotPasswordPage } from '../../src/pages/public/AuthPages.tsx';
import { FinancingAdvisoryPage } from '../../src/pages/public/FinancingAdvisoryPage.tsx';
import { HomePage } from '../../src/pages/public/HomePage.tsx';
import { InstitutionsPage } from '../../src/pages/public/InstitutionsPage.tsx';
import { FinancingSolutionsPage } from '../../src/pages/public/PublicEcosystemPages.tsx';
import {
  AboutPage,
  AudienceInfoPage,
  DemoLegalOrContactPage,
  FaqPage,
  HowItWorksPage,
  SecurityPage,
} from '../../src/pages/public/PublicInfoPages.tsx';
import { ResourcesHubPage } from '../../src/pages/resources/ResourcesHubPage.tsx';
import { GrowthTransactionsPage } from '../../src/pages/growth/GrowthTransactionsPage.tsx';
import { CollaborationPage } from '../../src/pages/collaboration/CollaborationPage.tsx';
import { FindSolutionPage } from '../../src/pages/solutions/FindSolutionPage.tsx';
import { NeedResultPage } from '../../src/pages/solutions/NeedResultPage.tsx';
import { ProviderDetailPage } from '../../src/pages/solutions/ProviderDetailPage.tsx';
import { ProviderDirectoryPage } from '../../src/pages/solutions/ProviderDirectoryPage.tsx';
import { SolutionExplainerPage } from '../../src/pages/solutions/SolutionExplainerPage.tsx';

// ---------------------------------------------------------------------------
// Test Helpers: Location Probe, Mock Workspace Factory & Controlled Fetch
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

const SAMPLE_PRODUCTS: FinancingProduct[] = [
  {
    id: 'prod-ch-wc',
    lenderOrgId: 'org-lender-helvetia',
    lenderName: 'Helvetia Commercial Bank',
    name: 'Swiss Revolving Working Capital Line',
    financingType: 'credit_line',
    eligibleCountries: ['Switzerland', 'CH', 'Global'],
    currencies: ['CHF', 'EUR'],
    minAmount: 50000,
    maxAmount: 2000000,
    indicativeTermRange: '6–60 months',
    summary: 'Demo working capital line',
    isDemoProduct: true,
    active: true,
  },
  {
    id: 'prod-ch-eq',
    lenderOrgId: 'org-lender-helvetia',
    lenderName: 'Helvetia Equipment Finance',
    name: 'Industrial Machinery Loan',
    financingType: 'equipment_finance',
    eligibleCountries: ['Switzerland', 'CH'],
    currencies: ['CHF'],
    minAmount: 50000,
    maxAmount: 1500000,
    indicativeTermRange: '12–84 months',
    summary: 'Demo machinery loan',
    isDemoProduct: true,
    active: true,
  },
];

function makeMockCompany(overrides: Partial<Company> = {}): Company {
  return {
    id: 'comp-alpine',
    organizationId: 'org-biz-alpine',
    legalName: 'Alpine Manufacturing AG',
    registrationIdentifier: 'CHE-101.222.333',
    taxIdentifier: 'CHE-101.222.333 TVA',
    country: 'Switzerland',
    jurisdictionCode: 'CH',
    sector: 'Manufacturing',
    incorporationYear: 2015,
    employeeCount: 35,
    employeeRange: '10-49',
    annualTurnover: 4200000,
    balanceSheetTotal: 3400000,
    revenueRange: '2M-10M',
    companySize: 'small',
    sizeClassificationStatus: 'confirmed',
    sizeClassificationExplanation: 'Confirmed small enterprise',
    beneficialOwnersCount: 2,
    contactName: 'Claire Keller',
    contactEmail: 'claire@alpine-mfg.example',
    contactPhone: '+41 44 000 00 00',
    businessSummary: 'Precision CNC components manufacturer for industrial robotics.',
    preferredCurrency: 'CHF',
    preferredLanguage: 'en',
    verificationStatus: 'demo_verified',
    verificationChecklist: [],
    isDemoFictional: true,
    ...overrides,
  };
}

function makeMockFy(overrides: Partial<FinancialYearRecord> = {}): FinancialYearRecord {
  return {
    id: 'fy-2025',
    companyId: 'comp-alpine',
    fiscalYear: 2025,
    label: 'FY 2025',
    currency: 'CHF',
    accountingStandard: 'Swiss CO',
    validationStatus: 'validated',
    source: 'Demo seed',
    netFixedAssets: 1500000,
    inventory: 400000,
    tradeReceivables: 700000,
    otherCurrentAssets: 200000,
    cashAndEquivalents: 600000,
    shareCapital: 500000,
    reservesAndOtherEquity: 700000,
    netResult: 250000,
    longMediumTermDebt: 800000,
    shortTermBankDebt: 250000,
    operatingLiabilities: 600000,
    otherLiabilities: 300000,
    revenue: 4200000,
    productionOrOperatingRevenue: 4200000,
    purchases: 1800000,
    externalExpenses: 650000,
    personnelCosts: 1100000,
    depreciationAndProvisions: 180000,
    financialExpenses: 40000,
    operatingCashFlow: 540000,
    investingCashFlow: -120000,
    financingCashFlow: -80000,
    cfads: 540000,
    annualDebtService: 120000,
    ...overrides,
  };
}

function makeMockExistingLoan(overrides: Partial<ExistingLoan> = {}): ExistingLoan {
  return {
    id: 'exloan-1',
    companyId: 'comp-alpine',
    lenderLabel: 'Demo Bank',
    facilityType: 'term_loan',
    outstandingAmount: 300000,
    currency: 'CHF',
    annualDebtService: 60000,
    interestRatePct: 4.2,
    maturityYear: 2029,
    ...overrides,
  };
}

function makeMockWorkspace(overrides: Partial<WorkspacePayload> = {}): WorkspacePayload {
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
        fullName: actor.userName,
        email: 'claire@alpine-mfg.example',
        accountType: actor.accountType,
        preferredLocale: 'en-US',
        preferredTimeZone: 'Europe/Zurich',
        preferredDateFormat: 'YYYY-MM-DD',
        preferredCurrencyDisplay: 'CHF',
        status: 'active',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ],
    organizations: [
      {
        id: actor.organizationId,
        name: 'Alpine Manufacturing AG',
        accountType: actor.accountType,
        country: 'Switzerland',
        jurisdictionCode: 'CH',
        primaryCurrency: 'CHF',
        preferredLanguage: 'en',
        verificationStatus: 'demo_verified',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ],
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
    companies: [makeMockCompany({ organizationId: actor.organizationId })],
    classificationRules: [],
    classificationHistory: [],
    financialYears: [
      makeMockFy({ id: 'fy-2024', fiscalYear: 2024, label: 'FY 2024', revenue: 3800000, cfads: 480000, annualDebtService: 110000 }),
      makeMockFy({ id: 'fy-2025', fiscalYear: 2025, label: 'FY 2025' }),
    ],
    strategicDiagnostics: [],
    businessPlans: [],
    applications: [],
    applicationParticipations: [],
    products: SAMPLE_PRODUCTS,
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
    existingLoans: [makeMockExistingLoan()],
    projections: [],
    sourcesUses: [],
    collaterals: [],
    documents: [
      {
        id: 'doc-fs-2025',
        organizationId: actor.organizationId,
        companyId: 'comp-alpine',
        applicationId: 'APP-1',
        filename: 'Alpine_FY2025_Statements.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 128000,
        category: 'Financial Statements',
        reportingPeriod: 'FY 2025',
        currency: 'CHF',
        status: 'validated',
        checksum: 'sha256-demo',
        isDuplicate: false,
        extractedCandidates: [],
        uploadedBy: actor.userId,
        uploadedAt: '2026-02-15T10:00:00.000Z',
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
      { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', decimals: 2, illustrativeUsdRate: 1.12, rateSourceLabel: 'Demo', rateTimestamp: '2026-01-01' },
      { code: 'EUR', symbol: '€', name: 'Euro', decimals: 2, illustrativeUsdRate: 1.08, rateSourceLabel: 'Demo', rateTimestamp: '2026-01-01' },
      { code: 'USD', symbol: '$', name: 'US Dollar', decimals: 2, illustrativeUsdRate: 1.0, rateSourceLabel: 'Demo', rateTimestamp: '2026-01-01' },
    ],
    jurisdictions: [],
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
      euSmeRules: { maxEmployees: 250, maxTurnoverEur: 50000000, maxBalanceSheetEur: 43000000 },
      swissCantonToInstitution: {},
    } as unknown as WorkspacePayload['guaranteeConfig'],
    advisoryCases: [],
    ...overrides,
  };
}

function makeMockAdvisoryCase(overrides: Partial<FinancingAdvisoryCase> = {}): FinancingAdvisoryCase {
  const q = createDefaultQuestionnaire({
    companyName: 'Alpine Manufacturing AG',
    country: 'Switzerland',
    jurisdictionCode: 'CH',
    industry: 'Manufacturing',
    businessActivity: 'Precision CNC manufacturing',
    companySize: 'small',
    financingPurpose: 'working_capital',
    requiredAmount: 250000,
    currency: 'CHF',
    desiredDurationMonths: 36,
    projectSummary: 'Expand Swiss robotics supply chain',
    ...(overrides.questionnaire ?? {}),
  });
  const baseAssessment = buildAdvisoryAssessment(q, null);
  return {
    id: 'ADV-2026-001',
    organizationId: 'org-biz-alpine',
    companyId: 'comp-alpine',
    status: 'assessment_ready',
    advisorStatus: 'not_requested',
    questionnaire: q,
    assessment: {
      ...baseAssessment,
      diagnosticLabel: 'FY 2025',
      diagnosticRevenue: 4200000,
      diagnosticEbitda: 650000,
      diagnosticCfads: 540000,
      diagnosticDscr: 2.35,
      diagnosticEquityToAssetsPct: 42.6,
      ...(overrides.assessment ?? {}),
    },
    recommendations: [],
    nextSteps: buildDefaultAdvisoryNextSteps(true),
    documentRequests: [
      {
        id: 'dreq-1',
        title: 'Annual Financial Statements',
        category: 'Financial Statements',
        requestedBy: 'Advisory Checklist',
        status: 'requested',
        createdAt: '2026-03-01T10:00:00.000Z',
      },
      {
        id: 'dreq-2',
        title: 'Commercial Register Extract',
        category: 'Legal & Governance',
        requestedBy: 'Advisory Checklist',
        status: 'uploaded',
        linkedDocumentId: 'doc-fs-2025',
        createdAt: '2026-03-01T10:00:00.000Z',
      },
      {
        id: 'dreq-3',
        title: 'Cash-Flow Forecast',
        category: 'Business Plan',
        requestedBy: 'Advisory Checklist',
        status: 'verified',
        linkedDocumentId: 'doc-fs-2025',
        createdAt: '2026-03-01T10:00:00.000Z',
      },
    ],
    communications: [],
    createdAt: '2026-03-01T10:00:00.000Z',
    updatedAt: '2026-03-01T10:00:00.000Z',
    ...overrides,
  };
}

type FetchHandler = (url: string, init?: RequestInit) => Response | Promise<Response> | undefined;

function installMockFetch(customHandler?: FetchHandler, workspaceRef?: { current: WorkspacePayload }) {
  const defaultWorkspace = workspaceRef ?? { current: makeMockWorkspace() };
  const spy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const url = rawUrl.replace(/^https?:\/\/[^/]+/, '');

    if (customHandler) {
      const custom = await customHandler(url, init);
      if (custom) return custom;
    }

    if (url === '/api/public/meta') {
      return makeJsonResponse({
        currencies: defaultWorkspace.current.currencies,
        jurisdictions: defaultWorkspace.current.jurisdictions,
        products: defaultWorkspace.current.products,
      });
    }
    if (url === '/api/workspace') {
      return makeJsonResponse(defaultWorkspace.current);
    }
    if (url === '/api/auth/logout') {
      return makeJsonResponse({ ok: true });
    }
    if (url === '/api/collaboration/opportunities' && (!init?.method || init.method === 'GET')) {
      return makeJsonResponse({ opportunities: [] });
    }
    return makeJsonResponse({ ok: true });
  });
  return spy;
}

async function renderPage(
  ui: React.ReactElement,
  options: {
    route?: string;
    pathPattern?: string;
    session?: DemoSession | null;
    lang?: 'en' | 'fr';
    waitForAuthWorkspace?: boolean;
    preSeed?: () => void;
  } = {}
) {
  const {
    route = '/',
    pathPattern = '*',
    session = null,
    lang = 'en',
    waitForAuthWorkspace = Boolean(session),
    preSeed,
  } = options;

  setTestSession(session, lang, true);
  window.localStorage.setItem('gbfp_module_lang_v1', lang);
  preSeed?.();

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

  if (waitForAuthWorkspace) {
    await waitFor(() => {
      expect(utils.container.textContent?.length ?? 0).toBeGreaterThan(20);
    });
  }
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });

  return utils;
}

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
  window.sessionStorage.clear();
});

// ===========================================================================
// 1. HomePage.tsx
// ===========================================================================
describe('HomePage', () => {
  it('renders complete homepage content in English and French', async () => {
    installMockFetch();
    const { unmount } = await renderPage(<HomePage />, { route: '/', lang: 'en' });
    expect(screen.getByText(/Your Business\. Your Financing\. Your Next Opportunity\./i)).toBeInTheDocument();
    expect(screen.getByText(/How Can We Help Your Business\?/i)).toBeInTheDocument();
    expect(screen.getByText(/Resources and Knowledge Centre/i)).toBeInTheDocument();
    expect(screen.getByText(/Move Forward With Clear Financing Preparation/i)).toBeInTheDocument();
    unmount();

    await renderPage(<HomePage />, { route: '/', lang: 'fr' });
    expect(screen.getByText(/Votre entreprise\. Votre financement\. Votre prochaine opportunité\./i)).toBeInTheDocument();
    expect(screen.getByText(/Comment pouvons-nous accompagner votre entreprise \?/i)).toBeInTheDocument();
    expect(screen.getByText(/Ressources et Centre de connaissances/i)).toBeInTheDocument();
    expect(screen.getByText(/Structurez votre financement avec méthode/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 2. InstitutionsPage.tsx
// ===========================================================================
describe('InstitutionsPage', () => {
  it('renders institutional portal tracks and governance section in EN and FR', async () => {
    installMockFetch();
    const { unmount } = await renderPage(<InstitutionsPage />, { route: '/institutions', lang: 'en' });
    expect(screen.getByText(/One institutional portal for banks, guarantee funds, and insurers\./i)).toBeInTheDocument();
    expect(screen.getByText(/Institutional Isolation & Audit Architecture/i)).toBeInTheDocument();
    unmount();

    await renderPage(<InstitutionsPage />, { route: '/institutions', lang: 'fr' });
    expect(screen.getByText(/Un portail institutionnel unifié pour les banques/i)).toBeInTheDocument();
    expect(screen.getByText(/Architecture de cloisonnement et d’audit/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 3. PublicEcosystemPages.tsx
// ===========================================================================
describe('PublicEcosystemPages (FinancingSolutionsPage)', () => {
  it('renders FinancingSolutionsPage in EN and FR', async () => {
    installMockFetch();
    const { unmount } = await renderPage(<FinancingSolutionsPage />, {
      route: '/financing-solutions',
      lang: 'en',
    });
    expect(screen.getByText(/Find the Right Financing for Your Business\./i)).toBeInTheDocument();
    unmount();

    await renderPage(<FinancingSolutionsPage />, {
      route: '/financing-solutions',
      lang: 'fr',
    });
    expect(screen.getByText(/Trouvez le financement adapté à votre entreprise\./i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 4. PublicInfoPages.tsx
// ===========================================================================
describe('PublicInfoPages', () => {
  it('renders HowItWorks, AudienceInfo (all 3 audiences), Security, FAQ, About in EN and FR', async () => {
    installMockFetch();

    for (const lang of ['en', 'fr'] as const) {
      const r1 = await renderPage(<HowItWorksPage />, { route: '/how-it-works', lang });
      expect(r1.container.textContent).toMatch(lang === 'en' ? /For Businesses/i : /Pour les entreprises/i);
      r1.unmount();

      for (const audience of ['businesses', 'lenders', 'investors'] as const) {
        const ra = await renderPage(<AudienceInfoPage audience={audience} />, {
          route: `/for-${audience}`,
          lang,
        });
        expect(ra.container.querySelector('h1')).toBeTruthy();
        if (audience === 'lenders') {
          expect(ra.container.textContent).toMatch(
            lang === 'en' ? /Onboard Capital \/ Equity Partner/i : /Inscrire un partenaire en capital/i
          );
        }
        ra.unmount();
      }

      const rSec = await renderPage(<SecurityPage />, { route: '/security', lang });
      expect(rSec.container.textContent).toMatch(
        lang === 'en' ? /Organization-Level Isolation/i : /Cloisonnement par organisation/i
      );
      rSec.unmount();

      const rFaq = await renderPage(<FaqPage />, { route: '/faq', lang });
      expect(rFaq.container.textContent).toMatch(
        lang === 'en' ? /Frequently Asked Questions/i : /Foire aux questions/i
      );
      rFaq.unmount();

      const rAbout = await renderPage(<AboutPage />, { route: '/about', lang });
      expect(rAbout.container.textContent).toMatch(
        lang === 'en' ? /Consent-First Disclosure/i : /Partage soumis au consentement/i
      );
      rAbout.unmount();

      for (const legalPage of ['privacy', 'terms', 'cookies', 'risk-disclaimer'] as const) {
        const rl = await renderPage(<DemoLegalOrContactPage page={legalPage} />, {
          route: `/${legalPage}`,
          lang,
        });
        expect(rl.container.querySelector('h1')).toBeTruthy();
        rl.unmount();
      }
    }
  });

  it('exercises Contact form validation, error, success, reset, and FR defaults', async () => {
    let failContact = true;
    installMockFetch((url, init) => {
      if (url === '/api/public/contact' && init?.method === 'POST') {
        if (failContact) return makeJsonResponse({ error: 'Queue offline' }, 500);
        return makeJsonResponse({ inquiry: { id: 'INQ-2026-099' } });
      }
      return undefined;
    });

    const { container, unmount } = await renderPage(<DemoLegalOrContactPage page="contact" />, {
      route: '/contact',
      lang: 'en',
    });

    // Submit empty form to trigger validation toast
    const form = container.querySelector('form')!;
    fireEvent.submit(form);
    await waitFor(() => {
      expect(screen.getByText(/Please provide your name, a valid email address, and a message/i)).toBeInTheDocument();
    });

    // Fill fields and trigger API error
    fireEvent.change(screen.getByPlaceholderText('Alex Morgan'), { target: { value: 'Jane Doe' } });
    fireEvent.change(screen.getByPlaceholderText('alex@company.example'), {
      target: { value: 'jane@corp.example' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Company or Institution name/i), {
      target: { value: 'Acme Corp' },
    });
    const subjectInput = screen.getByDisplayValue('Platform workflow inquiry');
    fireEvent.change(subjectInput, { target: { value: '   ' } }); // hit fallback subject
    fireEvent.change(screen.getByPlaceholderText(/Describe your question/i), {
      target: { value: 'Need onboarding details.' },
    });

    fireEvent.submit(form);
    await waitFor(() => {
      expect(screen.getByText(/Queue offline/i)).toBeInTheDocument();
    });

    // Now succeed
    failContact = false;
    fireEvent.submit(form);
    await waitFor(() => {
      expect(screen.getByText(/Inquiry received \(INQ-2026-099\)/i)).toBeInTheDocument();
    });

    // Reset via "Send another message"
    fireEvent.click(screen.getByRole('button', { name: /Send another message/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Submit inquiry/i })).toBeInTheDocument();
    });
    unmount();

    // French contact page with empty subject fallback
    await renderPage(<DemoLegalOrContactPage page="contact" />, {
      route: '/contact',
      lang: 'fr',
    });
    fireEvent.change(screen.getByPlaceholderText('Alex Morgan'), { target: { value: 'Jean' } });
    fireEvent.change(screen.getByPlaceholderText('alex@company.example'), {
      target: { value: 'jean@corp.example' },
    });
    fireEvent.change(screen.getByDisplayValue('Demande d’information plateforme'), {
      target: { value: '' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Décrivez votre question/i), {
      target: { value: 'Bonjour' },
    });
    fireEvent.submit(document.querySelector('form')!);
    await waitFor(() => {
      expect(screen.getByText(/Demande reçue \(INQ-2026-099\)/i)).toBeInTheDocument();
    });
  });
});

// ===========================================================================
// 5. AuthPages.tsx (SignUpPage, SignInPage, ForgotPasswordPage)
// ===========================================================================
describe('AuthPages', () => {
  it('SignUpPage covers business registration, PLG handoff, non-priority country note, email verification, validations, errors, and fromAdvisory navigation', async () => {
    let failSendCode = false;
    let failVerifyCode = false;
    let failRegister = false;

    installMockFetch((url, init) => {
      if (url === '/api/auth/send-email-code' && init?.method === 'POST') {
        if (failSendCode) return makeJsonResponse({ error: 'SMTP error' }, 500);
        return makeJsonResponse({ demoCodePreview: '654321' });
      }
      if (url === '/api/auth/verify-email-code' && init?.method === 'POST') {
        if (failVerifyCode) return makeJsonResponse({ error: 'Bad code' }, 400);
        return makeJsonResponse({ verified: true });
      }
      if (url === '/api/auth/register' && init?.method === 'POST') {
        if (failRegister) return makeJsonResponse({ error: 'Email already used' }, 409);
        const body = JSON.parse(String(init.body));
        return makeJsonResponse({
          token: 'tok-signup-1',
          user: { id: 'usr-new' },
          organization: { id: 'org-new', accountType: body.accountType },
          role:
            body.accountType === 'business'
              ? 'business_owner'
              : body.accountType === 'partner'
              ? 'accountant'
              : body.accountType === 'investor'
              ? 'investor_analyst'
              : 'credit_analyst',
        });
      }
      return undefined;
    });

    // 1. Test malformed sessionStorage PLG handoff catch + default route without ?type= + unknown country fallback
    const origGetItem = Storage.prototype.getItem;
    const origRemoveItem = Storage.prototype.removeItem;
    const rDefault = await renderPage(<SignUpPage />, {
      route: '/auth/sign-up',
      pathPattern: '/auth/sign-up',
      lang: 'en',
    });
    expect(rDefault.container.textContent).toMatch(/Create your company account/i);
    rDefault.unmount();

    const rBad = await renderPage(<SignUpPage />, {
      route: '/auth/sign-up?type=bogus&country=ZZ',
      pathPattern: '/auth/sign-up',
      lang: 'fr',
      preSeed: () => {
        window.sessionStorage.setItem('gbfp_plg_handoff_v1', '{bad-json');
      },
    });
    expect(rBad.container.textContent).toMatch(/Créer votre compte entreprise/i);
    rBad.unmount();

    // 2. Test valid PLG handoff + non-priority country (JP) + fromAdvisory=1
    const { container, unmount } = await renderPage(<SignUpPage />, {
      route: '/auth/sign-up?type=business&country=JP&fromAdvisory=1',
      pathPattern: '/auth/sign-up',
      lang: 'en',
      preSeed: () => {
        window.sessionStorage.setItem(
          'gbfp_plg_handoff_v1',
          JSON.stringify({ sourceTool: 'loan', currency: 'CHF', amount: 300000, createdAtMs: Date.now() })
        );
      },
    });

    expect(screen.getByText(/Saved Calculator Scenario Ready: CHF 300,000/i)).toBeInTheDocument();
    // Non-priority coverage warning note for JP
    expect(container.textContent).toMatch(/JP|Global|Worldwide|Standard|Priority/i);

    const form = container.querySelector('form')!;

    // Validation 1: missing org name / invalid email
    fireEvent.submit(form);
    await waitFor(() => {
      expect(screen.getByText(/Please enter your company\/organization name/i)).toBeInTheDocument();
    });

    // Send code with invalid email
    fireEvent.click(screen.getByRole('button', { name: /Send verification code/i }));
    await waitFor(() => {
      expect(screen.getByText(/Enter a valid email address first/i)).toBeInTheDocument();
    });

    // Fill org name + valid email
    fireEvent.change(screen.getByLabelText(/Company Name \*/i), { target: { value: 'Horizon SA' } });
    fireEvent.change(screen.getByLabelText(/Contact Person Name/i), { target: { value: 'Marc' } });
    fireEvent.change(screen.getByLabelText(/Email Address & Confirmation Code/i), {
      target: { value: 'marc@horizon.example' },
    });

    // Send code API failure
    failSendCode = true;
    fireEvent.click(screen.getByRole('button', { name: /Send verification code/i }));
    await waitFor(() => {
      expect(screen.getByText(/SMTP error/i)).toBeInTheDocument();
    });

    // Send code API success
    failSendCode = false;
    fireEvent.click(screen.getByRole('button', { name: /Send verification code/i }));
    await waitFor(() => {
      expect(screen.getByText('654321')).toBeInTheDocument();
    });

    // Verify with empty code -> error
    const codeInput = screen.getByLabelText(/6-digit verification code/i);
    fireEvent.change(codeInput, { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: /Confirm email/i }));
    await waitFor(() => {
      expect(screen.getByText(/Enter the 6-digit verification code/i)).toBeInTheDocument();
    });

    // Validation 3: submit while email NOT verified
    fireEvent.submit(form);
    await waitFor(() => {
      expect(screen.getByText(/Please confirm your email address with the verification code/i)).toBeInTheDocument();
    });

    // Verify code API failure
    fireEvent.change(codeInput, { target: { value: '654321' } });
    failVerifyCode = true;
    fireEvent.click(screen.getByRole('button', { name: /Confirm email/i }));
    await waitFor(() => {
      expect(screen.getByText(/Bad code/i)).toBeInTheDocument();
    });

    // Verify code API success
    failVerifyCode = false;
    fireEvent.click(screen.getByRole('button', { name: /Confirm email/i }));
    await waitFor(() => {
      expect(screen.getByText(/Email confirmed — ready to activate workspace/i)).toBeInTheDocument();
    });

    // Validation 4: short password
    fireEvent.change(screen.getByLabelText(/^Password \*/i), { target: { value: '123' } });
    fireEvent.submit(form);
    await waitFor(() => {
      expect(screen.getByText(/Please choose a password of at least 6 characters/i)).toBeInTheDocument();
    });

    // Validation 5: mismatch password
    fireEvent.change(screen.getByLabelText(/^Password \*/i), { target: { value: 'secret123' } });
    fireEvent.change(screen.getByLabelText(/Confirm Password \*/i), { target: { value: 'secret999' } });
    fireEvent.submit(form);
    await waitFor(() => {
      expect(screen.getByText(/Passwords do not match/i)).toBeInTheDocument();
    });

    // Fix confirmPassword + test register API failure
    fireEvent.change(screen.getByLabelText(/Confirm Password \*/i), { target: { value: 'secret123' } });
    failRegister = true;
    fireEvent.submit(form);
    await waitFor(() => {
      expect(screen.getByText(/Email already used/i)).toBeInTheDocument();
    });

    // Now succeed (also force sessionStorage.removeItem to throw once to cover catch)
    failRegister = false;
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementationOnce(() => {
      throw new Error('storage blocked');
    });
    fireEvent.submit(form);
    await waitFor(() => {
      expect(screen.getByTestId('nav-destination').textContent).toBe('/financing-advisory?view=workspace');
    });

    Storage.prototype.getItem = origGetItem;
    Storage.prototype.removeItem = origRemoveItem;
    unmount();
  });

  it('SignUpPage covers standard business, lender, investor, and partner registrations + mandate controls', async () => {
    installMockFetch((url, init) => {
      if (url === '/api/auth/send-email-code') return makeJsonResponse({ demoCodePreview: '111222' });
      if (url === '/api/auth/verify-email-code') return makeJsonResponse({ verified: true });
      if (url === '/api/auth/register' && init?.method === 'POST') {
        const body = JSON.parse(String(init.body));
        return makeJsonResponse({
          token: 'tok-ok',
          user: { id: 'usr-2' },
          organization: { id: 'org-2', accountType: body.accountType },
          role:
            body.accountType === 'business'
              ? 'business_owner'
              : body.accountType === 'partner'
              ? 'accountant'
              : body.accountType === 'investor'
              ? 'investor_analyst'
              : 'credit_analyst',
        });
      }
      return undefined;
    });

    // Helper to complete registration for each accountType
    const scenarios: Array<{
      accountType: AccountType;
      expectedPath: string;
      lang: 'en' | 'fr';
      testNonBizValidations?: boolean;
    }> = [
      { accountType: 'business', expectedPath: '/business/dashboard', lang: 'en' },
      { accountType: 'lender', expectedPath: '/lender/dashboard', lang: 'en' },
      { accountType: 'lender', expectedPath: '/lender/dashboard', lang: 'fr', testNonBizValidations: true },
      { accountType: 'investor', expectedPath: '/investor/dashboard', lang: 'en' },
      { accountType: 'partner', expectedPath: '/partner/dashboard', lang: 'en' },
    ];

    for (const sc of scenarios) {
      const { container, unmount } = await renderPage(<SignUpPage />, {
        route: `/auth/sign-up?type=${sc.accountType}`,
        pathPattern: '/auth/sign-up',
        lang: sc.lang,
      });

      // Exercise account type switcher buttons on lender scenario
      if (sc.accountType === 'lender' && sc.lang === 'en') {
        fireEvent.change(container.querySelector('#signup-org-currency')!, { target: { value: 'CHF' } });
      }
      if (sc.accountType === 'lender' && sc.lang === 'fr') {
        fireEvent.click(screen.getByRole('button', { name: /Investisseur/i }));
        fireEvent.click(screen.getByRole('button', { name: /Conseil\/EC/i }));
        fireEvent.click(screen.getByRole('button', { name: /Entreprise/i }));
        fireEvent.click(screen.getByRole('button', { name: /Institution/i }));

        // Change institution type and operating country
        fireEvent.change(screen.getByLabelText(/Type d’établissement/i), {
          target: { value: 'development_bank' },
        });
        fireEvent.change(screen.getByLabelText(/Pays d’activité/i), { target: { value: 'FR' } });

        // Toggle target sectors off (all 4 default) and toggle Cleantech on then off -> test empty sector fallback
        for (const sec of ['Manufacturing', 'Technology', 'Logistics', 'Healthcare']) {
          fireEvent.click(screen.getByRole('button', { name: sec }));
        }
        fireEvent.click(screen.getByRole('button', { name: 'Cleantech' }));
        fireEvent.click(screen.getByRole('button', { name: 'Cleantech' }));
      }

      if (sc.accountType === 'investor') {
        // Select currency so ticket inputs unlock, then edit min/max ticket
        fireEvent.change(screen.getByLabelText(/Select your currency/i), { target: { value: 'EUR' } });
        fireEvent.change(screen.getByLabelText(/Minimum Ticket/i), { target: { value: '200000' } });
        fireEvent.change(screen.getByLabelText(/Maximum Ticket/i), { target: { value: '5000000' } });
        fireEvent.click(screen.getByRole('button', { name: 'Agri-Food' }));
      }

      if (sc.accountType === 'partner') {
        fireEvent.change(screen.getByLabelText(/Select your currency/i), { target: { value: 'CHF' } });
      }

      const orgInput = container.querySelector('#signup-org-name')!;
      const contactInput = container.querySelector('#signup-contact-name')!;
      const emailInput = container.querySelector('#signup-email')!;
      const passInput = container.querySelector('#signup-password')!;
      const confirmInput = container.querySelector('#signup-confirm-password')!;
      const form = container.querySelector('form')!;

      fireEvent.change(orgInput, { target: { value: `Org ${sc.accountType}` } });
      fireEvent.change(emailInput, { target: { value: `${sc.accountType}@corp.example` } });

      if (sc.testNonBizValidations) {
        // Missing full name for non-business
        fireEvent.submit(form);
        await waitFor(() => {
          expect(screen.getByText(/Veuillez saisir votre nom complet/i)).toBeInTheDocument();
        });
      }

      if (sc.accountType !== 'business') {
        fireEvent.change(contactInput, { target: { value: 'Sophie Blanc' } });
      }

      // Send & confirm verification code
      fireEvent.click(
        screen.getByRole('button', {
          name: sc.lang === 'fr' ? /Envoyer le code/i : /Send verification code/i,
        })
      );
      await waitFor(() => expect(screen.getByText('111222')).toBeInTheDocument());
      fireEvent.click(
        screen.getByRole('button', {
          name: sc.lang === 'fr' ? /Confirmer/i : /Confirm email/i,
        })
      );
      await waitFor(() => {
        expect(
          screen.getByText(
            sc.lang === 'fr'
              ? /E-mail confirmé — prêt à activer votre espace/i
              : /Email confirmed — ready to activate workspace/i
          )
        ).toBeInTheDocument();
      });

      fireEvent.change(passInput, { target: { value: 'password123' } });
      fireEvent.change(confirmInput, { target: { value: 'password123' } });

      if (sc.testNonBizValidations) {
        // Missing currency for non-business
        fireEvent.submit(form);
        await waitFor(() => {
          expect(screen.getByText(/Veuillez sélectionner la devise/i)).toBeInTheDocument();
        });
        fireEvent.change(container.querySelector('#signup-org-currency')!, { target: { value: 'CHF' } });
      }

      fireEvent.submit(form);
      await waitFor(() => {
        expect(screen.getByTestId('nav-destination').textContent).toBe(sc.expectedPath);
      });
      unmount();
    }
  });

  it('SignInPage covers manual login (validation, errors, all accountType/role redirects, fromAdvisory) and demo presets', async () => {
    let loginRole: UserRole = 'business_owner';
    let loginAccountType: AccountType = 'business';
    let failLogin = false;
    let failDemo = false;

    installMockFetch((url, init) => {
      if (url === '/api/auth/login' && init?.method === 'POST') {
        if (failLogin) return makeJsonResponse({ error: 'Invalid credentials' }, 401);
        return makeJsonResponse({
          token: 'tok-login',
          user: { id: 'u1', fullName: 'Claire Keller' },
          organization: { id: 'o1', accountType: loginAccountType, name: 'Demo Org' },
          role: loginRole,
        });
      }
      if (url === '/api/auth/demo-session' && init?.method === 'POST') {
        if (failDemo) return makeJsonResponse({ error: 'Demo error' }, 500);
        return makeJsonResponse({ token: 'tok-demo' });
      }
      return undefined;
    });

    // 1. Validation, country select (valid + unknown value), manual login error, and fromAdvisory business redirect
    const r1 = await renderPage(<SignInPage />, {
      route: '/auth/sign-in?fromAdvisory=1',
      pathPattern: '/auth/sign-in',
      lang: 'fr',
    });
    const countrySelect = r1.container.querySelector('#signin-country')!;
    fireEvent.change(countrySelect, { target: { value: 'FR' } });
    fireEvent.change(countrySelect, { target: { value: 'UNKNOWN_XX' } });

    const form1 = r1.container.querySelector('form')!;
    fireEvent.submit(form1);
    await waitFor(() => {
      expect(screen.getByText(/Saisissez votre e-mail et mot de passe/i)).toBeInTheDocument();
    });

    fireEvent.change(r1.container.querySelector('#signin-email')!, { target: { value: 'user@corp.example' } });
    fireEvent.change(r1.container.querySelector('#signin-password')!, { target: { value: 'secret123' } });
    failLogin = true;
    fireEvent.submit(form1);
    await waitFor(() => expect(screen.getByText(/Invalid credentials/i)).toBeInTheDocument());

    failLogin = false;
    fireEvent.submit(form1);
    await waitFor(() => {
      expect(screen.getByTestId('nav-destination').textContent).toBe('/financing-advisory?view=workspace');
    });
    r1.unmount();

    // 2. Manual login redirects for business, partner, investor, lender, and operations_admin
    const redirectCases: Array<{
      accountType: AccountType;
      role: UserRole;
      expected: string;
    }> = [
      { accountType: 'business', role: 'business_owner', expected: '/business/dashboard' },
      { accountType: 'partner', role: 'accountant', expected: '/partner/dashboard' },
      { accountType: 'investor', role: 'investor_analyst', expected: '/investor/dashboard' },
      { accountType: 'lender', role: 'credit_analyst', expected: '/lender/dashboard' },
      { accountType: 'lender', role: 'operations_admin', expected: '/admin/dashboard' },
    ];

    for (const rc of redirectCases) {
      loginAccountType = rc.accountType;
      loginRole = rc.role;
      const r = await renderPage(<SignInPage />, {
        route: '/auth/sign-in',
        pathPattern: '/auth/sign-in',
        lang: 'en',
      });
      fireEvent.change(r.container.querySelector('#signin-email')!, { target: { value: 'u@corp.example' } });
      fireEvent.change(r.container.querySelector('#signin-password')!, { target: { value: 'secret123' } });
      fireEvent.submit(r.container.querySelector('form')!);
      await waitFor(() => {
        expect(screen.getByTestId('nav-destination').textContent).toBe(rc.expected);
      });
      r.unmount();
    }

    // 3. Instant Demo Workspaces tabs, failure, and success (business + admin presets)
    const rDemo = await renderPage(<SignInPage />, {
      route: '/auth/sign-in',
      pathPattern: '/auth/sign-in',
      lang: 'en',
    });
    for (const tabName of ['Institutions', 'Advisor/CPA', 'Investor', 'Admin', 'Company']) {
      fireEvent.click(screen.getByRole('button', { name: tabName }));
    }

    // Fail first demo preset click
    failDemo = true;
    fireEvent.click(screen.getByText(/Alpine Manufacturing AG/i));
    await waitFor(() => expect(screen.getByText(/Demo error/i)).toBeInTheDocument());

    // Succeed on Business preset (exercises non-admin preset.accountType branch)
    failDemo = false;
    fireEvent.click(screen.getByText(/Alpine Manufacturing AG/i));
    await waitFor(() => {
      expect(screen.getByTestId('nav-destination').textContent).toBe('/business/dashboard');
    });
    rDemo.unmount();

    // Succeed on Admin preset (exercises preset.accountType === 'admin' branch)
    const rDemoAdmin = await renderPage(<SignInPage />, {
      route: '/auth/sign-in',
      pathPattern: '/auth/sign-in',
      lang: 'en',
    });
    fireEvent.click(screen.getByRole('button', { name: 'Admin' }));
    fireEvent.click(screen.getByText(/Platform Governance · Operations Admin/i));
    await waitFor(() => {
      expect(screen.getByTestId('nav-destination').textContent).toBe('/admin/dashboard');
    });
    rDemoAdmin.unmount();
  });

  it('ForgotPasswordPage covers request, confirm, change email, validations, errors, no-preview fallback, and done step in EN and FR', async () => {
    let failReq = false;
    let includePreview = true;
    let failConfirm = false;

    installMockFetch((url, init) => {
      if (url === '/api/auth/password-reset/request' && init?.method === 'POST') {
        if (failReq) return makeJsonResponse({ error: 'Rate limited' }, 429);
        return makeJsonResponse({
          ...(includePreview ? { demoResetCodePreview: '998877' } : {}),
          message: 'Reset code issued',
        });
      }
      if (url === '/api/auth/password-reset/confirm' && init?.method === 'POST') {
        if (failConfirm) return makeJsonResponse({ error: 'Invalid code' }, 400);
        return makeJsonResponse({ ok: true });
      }
      return undefined;
    });

    const { container, unmount } = await renderPage(<ForgotPasswordPage />, {
      route: '/auth/forgot-password',
      lang: 'en',
    });

    // Invalid email validation
    fireEvent.submit(container.querySelector('form')!);
    await waitFor(() => expect(screen.getByText(/Enter a valid email address/i)).toBeInTheDocument());

    fireEvent.change(container.querySelector('#reset-email')!, { target: { value: 'ceo@alpine.example' } });

    // Request error
    failReq = true;
    fireEvent.submit(container.querySelector('form')!);
    await waitFor(() => expect(screen.getByText(/Rate limited/i)).toBeInTheDocument());

    // Request success without demoResetCodePreview
    failReq = false;
    includePreview = false;
    fireEvent.submit(container.querySelector('form')!);
    await waitFor(() => expect(container.querySelector('#reset-code')).toBeTruthy());

    // Go back with "Change email"
    fireEvent.click(screen.getByRole('button', { name: /Change email/i }));
    await waitFor(() => expect(container.querySelector('#reset-email')).toBeTruthy());

    // Request again WITH demoResetCodePreview
    includePreview = true;
    fireEvent.submit(container.querySelector('form')!);
    await waitFor(() => expect(screen.getByText('998877')).toBeInTheDocument());

    const confirmForm = container.querySelector('form')!;
    // Validation: empty code / short password
    fireEvent.submit(confirmForm);
    await waitFor(() => {
      expect(screen.getByText(/Enter the reset code and a new password/i)).toBeInTheDocument();
    });

    // Validation: mismatched passwords
    fireEvent.change(container.querySelector('#reset-code')!, { target: { value: '998877' } });
    fireEvent.change(container.querySelector('#reset-new-password')!, { target: { value: 'newpass123' } });
    fireEvent.change(container.querySelector('#reset-confirm-password')!, { target: { value: 'diffpass' } });
    fireEvent.submit(confirmForm);
    await waitFor(() => expect(screen.getByText(/Passwords do not match/i)).toBeInTheDocument());

    // Confirm API failure
    fireEvent.change(container.querySelector('#reset-confirm-password')!, { target: { value: 'newpass123' } });
    failConfirm = true;
    fireEvent.submit(confirmForm);
    await waitFor(() => expect(screen.getByText(/Invalid code/i)).toBeInTheDocument());

    // Confirm API success -> done step
    failConfirm = false;
    fireEvent.submit(confirmForm);
    await waitFor(() => {
      expect(screen.getByText(/Password updated for/i)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /Return to sign in/i })).toBeInTheDocument();
    });
    unmount();

    // Quick FR render
    await renderPage(<ForgotPasswordPage />, { route: '/auth/forgot-password', lang: 'fr' });
    expect(screen.getByText(/Réinitialiser le mot de passe/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 6. FinancingAdvisoryPage.tsx
// ===========================================================================
describe('FinancingAdvisoryPage', () => {
  it('covers visitor overview, 3-step questionnaire, validations, local draft storage, and visitor workspace preview (EN & FR)', async () => {
    installMockFetch();

    // Corrupted localStorage draft -> catch branch
    const { container, unmount } = await renderPage(<FinancingAdvisoryPage />, {
      route: '/financing-advisory',
      pathPattern: '/financing-advisory',
      session: null,
      lang: 'en',
      preSeed: () => {
        window.localStorage.setItem('gbfp_advisory_draft_v1', '{invalid');
      },
    });

    // Overview hero + category select jump to step 2
    expect(screen.getByText(/Find the Right Financing for Your Business/i)).toBeInTheDocument();
    const selectBtns = screen.getAllByRole('button', { name: /Select/i });
    fireEvent.click(selectBtns[0]);
    expect(screen.getByText(/Step 2 of 3/i)).toBeInTheDocument();

    // Previous to step 1 -> Back to overview -> Start from bottom CTA
    fireEvent.click(screen.getByRole('button', { name: /Previous Step/i }));
    expect(screen.getByText(/Step 1 of 3/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Back to overview/i }));
    expect(screen.getByText(/What Financing Advisory Offers/i)).toBeInTheDocument();

    // Top sub-nav questionnaire button
    fireEvent.click(screen.getByRole('button', { name: /Financing Needs Questionnaire/i }));
    expect(screen.getByText(/Step 1 of 3/i)).toBeInTheDocument();

    // Submit with empty companyName -> toast error & stays/jumps to step 1
    const form = container.querySelector('form')!;
    fireEvent.submit(form);
    await waitFor(() => expect(screen.getByText(/Please enter your company name/i)).toBeInTheDocument());

    // Fill step 1 inputs
    fireEvent.change(screen.getByPlaceholderText(/Alpine Precision SA/i), {
      target: { value: 'Leman Robotics SA' },
    });
    const step1Selects = container.querySelectorAll('form select');
    fireEvent.change(step1Selects[0], { target: { value: 'UNKNOWN_ZZ' } }); // unknown country fallback
    fireEvent.change(step1Selects[0], { target: { value: 'FR' } }); // country
    fireEvent.change(step1Selects[1], { target: { value: 'Technology' } }); // industry
    fireEvent.change(step1Selects[2], { target: { value: 'medium' } }); // size
    fireEvent.change(screen.getByPlaceholderText(/Briefly describe your core products/i), {
      target: { value: 'Automated vision systems' },
    });

    // Continue to step 2
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(screen.getByText(/Step 2 of 3/i)).toBeInTheDocument();

    // Test invalid requiredAmount <= 0 validation
    const amountInput = container.querySelector('input[type="number"]')!;
    fireEvent.change(amountInput, { target: { value: '0' } });
    fireEvent.submit(form);
    await waitFor(() => {
      expect(screen.getByText(/Please enter a required financing amount greater than zero/i)).toBeInTheDocument();
    });

    // Select purpose, valid amount, currency, duration
    fireEvent.click(screen.getByRole('button', { name: /Equipment or vehicle financing/i }));
    fireEvent.change(amountInput, { target: { value: '350000' } });
    const step2Selects = container.querySelectorAll('form select');
    fireEvent.change(step2Selects[0], { target: { value: 'EUR' } });
    fireEvent.change(step2Selects[1], { target: { value: '' } }); // hit || 36 fallback
    fireEvent.change(step2Selects[1], { target: { value: '60' } });

    // Continue to step 3
    fireEvent.click(screen.getByRole('button', { name: /Continue/i }));
    expect(screen.getByText(/Step 3 of 3/i)).toBeInTheDocument();

    // Previous step (3 -> 2) and click step tab 3
    fireEvent.click(screen.getByRole('button', { name: /Previous Step/i }));
    expect(screen.getByText(/Step 2 of 3/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /3\. Financial Context/i }));
    expect(screen.getByText(/Step 3 of 3/i)).toBeInTheDocument();

    // Fill step 3: financialSituation, annualRevenueApprox (number & empty), existing commitments checkbox + inputs, collateral toggle ON/OFF, guarantees, projectSummary
    const finSitSelect = container.querySelector('form select')!;
    fireEvent.change(finSitSelect, { target: { value: 'profitable_growing' } });
    const revInput = screen.getByPlaceholderText(/in EUR/i);
    fireEvent.change(revInput, { target: { value: '2400000' } });
    fireEvent.change(revInput, { target: { value: '' } });
    fireEvent.change(revInput, { target: { value: '2400000' } });

    const existingCheckbox = container.querySelector('input[type="checkbox"]')!;
    fireEvent.click(existingCheckbox);
    fireEvent.change(screen.getByPlaceholderText(/Equipment lease \+ working capital line/i), {
      target: { value: 'CNC lease' },
    });
    const numberInputsStep3 = container.querySelectorAll('form input[type="number"]');
    fireEvent.change(numberInputsStep3[1], { target: { value: '45000' } });
    fireEvent.change(numberInputsStep3[1], { target: { value: '' } });
    fireEvent.change(numberInputsStep3[1], { target: { value: '45000' } });

    // Toggle collateral button ON then OFF then another ON
    const eqCollBtn = screen.getByRole('button', { name: /Machinery or commercial vehicles/i });
    fireEvent.click(eqCollBtn);
    fireEvent.click(eqCollBtn);
    fireEvent.click(screen.getByRole('button', { name: /Commercial real estate/i }));
    fireEvent.change(screen.getByPlaceholderText(/Optional details on asset value/i), {
      target: { value: 'Warehouse pledge' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Describe your timeline/i), {
      target: { value: 'Acquire new CNC line Q3' },
    });

    // Submit visitor questionnaire (simulate localStorage.setItem throwing once to cover catch)
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
      throw new Error('QuotaExceeded');
    });
    fireEvent.submit(form);
    await waitFor(() => {
      expect(screen.getByText(/Preliminary Preview Mode/i)).toBeInTheDocument();
    });
    setItemSpy.mockRestore();

    // Visitor workspace tabs: assessment, advisor (not_requested -> visitor link), matching, preparation (visitor prompt)
    fireEvent.click(screen.getByRole('button', { name: /View Matched Solutions/i }));
    expect(screen.getByText(/All Financing Categories Reference/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Advisor Support/i }));
    expect(screen.getByRole('link', { name: /Create Account to Request Consultation/i })).toBeInTheDocument();
    // Submit consultation form as visitor -> exercises !canPersistWorkspace guard in handleRequestConsultation
    const visitorConsultForm = screen.getByPlaceholderText(/Optional questions or timing notes/i).closest('form')!;
    fireEvent.submit(visitorConsultForm);

    fireEvent.click(screen.getByRole('button', { name: /Application & Follow-Up/i }));
    expect(screen.getByText(/Document Upload Requires a Company Account/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Create Business Account to Submit/i })).toBeInTheDocument();

    // Edit Answers button -> returns to questionnaire
    fireEvent.click(screen.getByRole('button', { name: /Edit Answers/i }));
    expect(screen.getByText(/Step 1 of 3/i)).toBeInTheDocument();

    // Overview CTA when activeCase exists -> Open My Advisory Workspace & New Advisory File
    fireEvent.click(screen.getByRole('button', { name: /Service Overview/i }));
    expect(screen.getByRole('button', { name: /Open My Advisory Workspace/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Open My Advisory Workspace/i }));
    expect(screen.getByText(/Preliminary Preview Mode/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /New Advisory File/i }));
    expect(screen.getByText(/Step 1 of 3/i)).toBeInTheDocument();

    // Also test top-bar Advisory Workspace preview button and bottom overview CTA
    fireEvent.click(screen.getByRole('button', { name: /Advisory Workspace/i }));
    fireEvent.click(screen.getByRole('button', { name: /Service Overview/i }));
    const getSupportBtns = screen.getAllByRole('button', { name: /Get Financing Support/i });
    fireEvent.click(getSupportBtns[0]);
    fireEvent.click(screen.getByRole('button', { name: /Service Overview/i }));
    const getSupportBtns2 = screen.getAllByRole('button', { name: /Get Financing Support/i });
    fireEvent.click(getSupportBtns2[getSupportBtns2.length - 1]);
    unmount();
  });

  it('covers authenticated advisory workspace: auto-import draft (error + success), multiple cases, consultation, messaging, document linking, linked app, and all statuses in EN & FR', async () => {
    const case1 = makeMockAdvisoryCase({
      id: 'ADV-2026-001',
      status: 'assessment_ready',
      advisorStatus: 'not_requested',
      questionnaire: createDefaultQuestionnaire({
        companyName: 'Alpine Manufacturing AG',
        country: 'Switzerland',
        jurisdictionCode: 'CH',
        financingPurpose: 'working_capital',
        requiredAmount: 250000,
        currency: 'CHF',
        desiredDurationMonths: 12, // <= 18 -> urgent timing
        projectSummary: 'Urgent bridge',
      }),
    });
    const case2 = makeMockAdvisoryCase({
      id: 'ADV-2026-002',
      status: 'submitted_to_marketplace',
      advisorStatus: 'assigned',
      assignedAdvisorName: 'Dr. Lukas Weber',
      linkedApplicationId: 'APP-LINKED-1',
      questionnaire: createDefaultQuestionnaire({
        companyName: 'Alpine Manufacturing AG',
        country: 'Switzerland',
        jurisdictionCode: 'CH',
        financingPurpose: 'equipment',
        requiredAmount: 500000,
        currency: 'CHF',
        desiredDurationMonths: 60, // > 36 -> 3_plus_months
        projectSummary: '',
      }),
      assessment: {
        ...buildAdvisoryAssessment(
          createDefaultQuestionnaire({
            companyName: 'Alpine Manufacturing AG',
            financingPurpose: 'equipment',
            requiredAmount: 500000,
            currency: 'CHF',
            desiredDurationMonths: 60,
          }),
          null
        ),
        estimatedAnnualPayment: null,
        diagnosticLabel: 'FY 2025',
        diagnosticRevenue: null,
        diagnosticEbitda: null,
        diagnosticCfads: null,
        diagnosticDscr: null,
        diagnosticEquityToAssetsPct: null,
      },
      recommendations: [
        {
          id: 'rec-1',
          authorName: 'Dr. Lukas Weber',
          authorRole: 'Senior Advisor',
          title: 'Pair leasing with guarantee',
          body: 'Combine machinery loan with public guarantee.',
          status: 'reviewed',
          createdAt: '2026-03-02T10:00:00.000Z',
        },
      ],
      communications: [
        {
          id: 'msg-1',
          senderName: 'Claire Keller',
          senderRole: 'business_owner',
          body: 'Uploaded audited statements.',
          createdAt: '2026-03-02T11:00:00.000Z',
        },
      ],
    });
    const case3 = makeMockAdvisoryCase({
      id: 'ADV-2026-003',
      status: 'advisor_requested',
      advisorStatus: 'pending_assignment',
      questionnaire: createDefaultQuestionnaire({
        companyName: 'Alpine Manufacturing AG',
        desiredDurationMonths: 36,
      }),
      assessment: {
        ...buildAdvisoryAssessment(createDefaultQuestionnaire({ companyName: 'Alpine' }), null),
        diagnosticLabel: undefined,
        suggestedTaxonomyIds: [],
      },
    });
    const case4 = makeMockAdvisoryCase({
      id: 'ADV-2026-004',
      status: 'closed',
      advisorStatus: 'assigned',
      assignedAdvisorName: undefined,
    });
    const case5 = makeMockAdvisoryCase({
      id: 'ADV-2026-005',
      status: 'draft',
    });
    const case6 = makeMockAdvisoryCase({
      id: 'ADV-2026-006',
      status: 'in_preparation',
      linkedApplicationId: 'APP-MISSING-999',
      questionnaire: createDefaultQuestionnaire({
        companyName: 'Alpine Manufacturing AG',
        requiredAmount: 0,
        currency: '',
      }),
    });
    const case7 = makeMockAdvisoryCase({
      id: 'ADV-2026-007',
      status: 'custom_unknown' as FinancingAdvisoryCase['status'],
    });

    // 1. Test auto-import of visitor draft (fail, unmount-cancelled, then succeed)
    const draftCase = makeMockAdvisoryCase({ id: 'DRAFT-123' });
    const emptyWsRef = { current: makeMockWorkspace({ advisoryCases: [], financialYears: [] }) };
    let failImport = true;
    let resolveDelayedImport: ((r: Response) => void) | null = null;

    installMockFetch((url, init) => {
      if (url === '/api/advisory' && init?.method === 'POST') {
        if (resolveDelayedImport) {
          return new Promise<Response>((resolve) => {
            resolveDelayedImport = resolve;
          });
        }
        if (failImport) return makeJsonResponse({ error: 'Import failed' }, 500);
        emptyWsRef.current = makeMockWorkspace({ advisoryCases: [case1] });
        return makeJsonResponse({ advisoryCase: case1 });
      }
      return undefined;
    }, emptyWsRef);

    // Seed draft in localStorage and render as authenticated business -> triggers failed import catch
    const rImpFail = await renderPage(<FinancingAdvisoryPage />, {
      route: '/financing-advisory?view=workspace',
      pathPattern: '/financing-advisory',
      session: PRESET_SESSIONS.businessAlpine,
      lang: 'en',
      preSeed: () => {
        window.localStorage.setItem('gbfp_advisory_draft_v1', JSON.stringify(draftCase));
      },
    });
    await waitFor(() => expect(screen.getByText(/Import failed/i)).toBeInTheDocument());
    rImpFail.unmount();

    // Test cancelled=true cleanup path: start import, unmount before resolving, then resolve
    resolveDelayedImport = () => {};
    const rImpCancel = await renderPage(<FinancingAdvisoryPage />, {
      route: '/financing-advisory?view=workspace',
      pathPattern: '/financing-advisory',
      session: PRESET_SESSIONS.businessAlpine,
      lang: 'en',
      preSeed: () => {
        window.localStorage.setItem('gbfp_advisory_draft_v1', JSON.stringify(draftCase));
      },
    });
    rImpCancel.unmount();
    const finishDelayed = resolveDelayedImport;
    resolveDelayedImport = null;
    finishDelayed?.(makeJsonResponse({ advisoryCase: case1 }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    // Now succeed auto-import
    failImport = false;
    const rImpOk = await renderPage(<FinancingAdvisoryPage />, {
      route: '/financing-advisory?view=workspace',
      pathPattern: '/financing-advisory',
      session: PRESET_SESSIONS.businessAlpine,
      lang: 'en',
      preSeed: () => {
        window.localStorage.setItem('gbfp_advisory_draft_v1', JSON.stringify(draftCase));
      },
    });
    await waitFor(() => {
      expect(screen.getByText(/Your saved advisory questionnaire was imported/i)).toBeInTheDocument();
    });
    rImpOk.unmount();

    // 1b. Test partner & operations_admin canPersistWorkspace, auto-select first case when no caseId param,
    // unknown caseId fallback, and company prefill fallbacks (empty questionnaire fields, missing loans/fy/currency)
    const blankDraftCase = makeMockAdvisoryCase({
      id: 'DRAFT-BLANK',
      questionnaire: {
        companyName: '',
        country: '',
        jurisdictionCode: '',
        industry: '',
        businessActivity: '',
        companySize: '' as FinancingAdvisoryCase['questionnaire']['companySize'],
        financingPurpose: 'working_capital',
        requiredAmount: 100000,
        currency: '',
        desiredDurationMonths: 36,
        financialSituation: 'profitable_stable',
        annualRevenueApprox: null,
        hasExistingCommitments: false,
        existingLoansSummary: '',
        existingAnnualDebtService: null,
        availableGuarantees: '',
        collateralTypes: [],
        projectSummary: '',
      },
    });
    const partnerWs = makeMockWorkspace({
      actor: {
        userId: PRESET_SESSIONS.partnerAccountant.userId,
        userName: 'Partner CPA',
        organizationId: PRESET_SESSIONS.partnerAccountant.orgId,
        accountType: 'partner',
        role: 'accountant',
      },
      companies: [
        makeMockCompany({
          id: 'comp-min',
          organizationId: PRESET_SESSIONS.partnerAccountant.orgId,
          legalName: 'Minimal Co',
          country: 'Unknownland',
          jurisdictionCode: 'ZZ',
          preferredCurrency: '',
          companySize: '' as unknown as 'small',
          sector: '',
          businessSummary: '',
          annualTurnover: undefined,
        }),
      ],
      financialYears: [],
      existingLoans: undefined as unknown as WorkspacePayload['existingLoans'],
      documents: undefined as unknown as WorkspacePayload['documents'],
      advisoryCases: [case1],
    });
    installMockFetch(undefined, { current: partnerWs });
    const rPartner = await renderPage(<FinancingAdvisoryPage />, {
      route: '/financing-advisory?view=workspace',
      pathPattern: '/financing-advisory',
      session: PRESET_SESSIONS.partnerAccountant,
      lang: 'en',
      preSeed: () => {
        window.localStorage.setItem('gbfp_advisory_draft_v1', JSON.stringify(blankDraftCase));
      },
    });
    await waitFor(() => expect(screen.getAllByText(/ADV-2026-001/i).length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole('button', { name: /Advisor Support/i }));
    rPartner.unmount();

    const adminWs = makeMockWorkspace({
      actor: {
        userId: PRESET_SESSIONS.adminOps.userId,
        userName: 'Ops Admin',
        organizationId: PRESET_SESSIONS.adminOps.orgId,
        accountType: 'lender',
        role: 'operations_admin',
      },
      companies: [
        makeMockCompany({
          id: 'comp-fy-only',
          organizationId: PRESET_SESSIONS.adminOps.orgId,
          legalName: 'FY Fallback Co',
          country: 'Switzerland',
          jurisdictionCode: 'CH',
          preferredCurrency: '',
          companySize: 'small',
          sector: 'Technology',
          businessSummary: 'Tech',
          annualTurnover: undefined,
        }),
      ],
      financialYears: [
        makeMockFy({
          id: 'fy-only',
          companyId: 'comp-fy-only',
          fiscalYear: 2025,
          label: 'FY 2025',
          currency: 'CHF',
          revenue: 900000,
        }),
      ],
      existingLoans: [
        makeMockExistingLoan({
          id: 'ex-zero',
          companyId: 'comp-fy-only',
          lenderLabel: 'Zero Debt Bank',
          outstandingAmount: 0,
          annualDebtService: 0,
          interestRatePct: 0,
          maturityYear: 2027,
        }),
      ],
      advisoryCases: [case1],
    });
    installMockFetch(undefined, { current: adminWs });
    const rAdmin = await renderPage(<FinancingAdvisoryPage />, {
      route: '/financing-advisory?view=workspace&caseId=UNKNOWN_ID',
      pathPattern: '/financing-advisory',
      session: PRESET_SESSIONS.adminOps,
      lang: 'en',
      preSeed: () => {
        window.localStorage.setItem('gbfp_advisory_draft_v1', JSON.stringify(blankDraftCase));
      },
    });
    await waitFor(() => expect(screen.getAllByText(/ADV-2026-001/i).length).toBeGreaterThan(0));
    rAdmin.unmount();

    // 1c. Authenticated fresh questionnaire creation (no existing advisoryCases, no caseId -> hits selectedCaseId || undefined)
    const freshWs = makeMockWorkspace({ advisoryCases: [] });
    installMockFetch((url, init) => {
      if (url === '/api/advisory' && init?.method === 'POST') {
        return makeJsonResponse({ advisoryCase: case1 });
      }
      return undefined;
    }, { current: freshWs });
    const rFresh = await renderPage(<FinancingAdvisoryPage />, {
      route: '/financing-advisory?view=questionnaire',
      pathPattern: '/financing-advisory',
      session: PRESET_SESSIONS.businessAlpine,
      lang: 'en',
    });
    await waitFor(() => expect(screen.getByText(/Step 1 of 3/i)).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /3\. Financial Context/i }));
    fireEvent.submit(screen.getByRole('button', { name: /Generate Advisory Assessment/i }).closest('form')!);
    await waitFor(() => {
      expect(screen.getByText(/Advisory assessment generated and saved to your workspace/i)).toBeInTheDocument();
    });
    rFresh.unmount();

    // 2. Full authenticated multi-case workspace test
    const wsRef = {
      current: makeMockWorkspace({
        advisoryCases: [case1, case2, case3, case4, case5, case6, case7],
        applications: [
          {
            id: 'APP-LINKED-1',
            organizationId: 'org-biz-alpine',
            companyId: 'comp-alpine',
            financingType: 'equipment_finance',
            amount: 500000,
            currency: 'CHF',
            purpose: 'CNC machine',
            desiredTermMonths: 60,
            repaymentStructure: 'monthly',
            targetDate: '2026-06-01',
            operatingCountry: 'Switzerland',
            jurisdictionCode: 'CH',
            projectTotalCost: 600000,
            ownFunds: 100000,
            repaymentOrEquityPlan: 'Operating cash flow',
            status: 'under_review',
            priority: 'standard',
            visibilityScope: 'selected_institutions',
            selectedTargetOrgIds: ['org-lender-helvetia'],
            publicTeaser: {
              anonymizedLabel: 'Swiss CNC SME',
              sector: 'Manufacturing',
              companySize: 'small',
              country: 'Switzerland',
              region: 'Europe',
              financingType: 'equipment_finance',
              amountRangeLabel: 'CHF 500k',
              currency: 'CHF',
              highLevelPurpose: 'CNC machine',
              termLabel: '60m',
            },
            createdAt: '2026-03-01T00:00:00.000Z',
            updatedAt: '2026-03-01T00:00:00.000Z',
            statusHistory: [],
          },
        ],
        offers: [
          {
            id: 'OFF-1',
            applicationId: 'APP-LINKED-1',
            lenderOrgId: 'org-lender-helvetia',
            lenderName: 'Helvetia Commercial Bank',
            interestRatePct: 4.9,
            durationMonths: 60,
            totalCost: 565000,
            currency: 'CHF',
            status: 'offered',
            conditions: 'Equipment pledge',
            isDemoOffer: true,
            createdAt: '2026-03-05T00:00:00.000Z',
          },
        ],
        decisions: [
          {
            id: 'DEC-1',
            applicationId: 'APP-LINKED-1',
            lenderOrgId: 'org-lender-helvetia',
            recommendation: 'recommend_conditional',
            decisionStatus: 'approved',
            conditions: ['Equipment pledge'],
            rationale: 'Strong DSCR',
            approverName: 'Credit Committee',
            approverRole: 'credit_committee',
            decidedAt: '2026-03-06T00:00:00.000Z',
          },
        ],
      }),
    };

    let failSaveCase = false;
    let failConsult = false;
    let failMsg = false;
    let failLinkDoc = false;

    installMockFetch((url, init) => {
      if (url === '/api/advisory' && init?.method === 'POST') {
        if (failSaveCase) return makeJsonResponse({ error: 'Save failed' }, 500);
        return makeJsonResponse({ advisoryCase: case1 });
      }
      if (url.endsWith('/request-consultation') && init?.method === 'POST') {
        if (failConsult) return makeJsonResponse({ error: 'Consult failed' }, 500);
        return makeJsonResponse({ ok: true });
      }
      if (url.endsWith('/communications') && init?.method === 'POST') {
        if (failMsg) return makeJsonResponse({ error: 'Message failed' }, 500);
        return makeJsonResponse({ ok: true });
      }
      if (url.includes('/documents/') && init?.method === 'POST') {
        if (failLinkDoc) return makeJsonResponse({ error: 'Link doc failed' }, 500);
        return makeJsonResponse({ ok: true });
      }
      return undefined;
    }, wsRef);

    const { container, unmount } = await renderPage(<FinancingAdvisoryPage />, {
      route: '/financing-advisory?view=workspace&caseId=ADV-2026-001',
      pathPattern: '/financing-advisory',
      session: PRESET_SESSIONS.businessAlpine,
      lang: 'en',
    });

    await waitFor(() => {
      expect(screen.getByText(/ADV-2026-001 · Assessment Ready/i)).toBeInTheDocument();
    });

    // Assessment tab shows linked diagnostic KPIs
    expect(screen.getByText('DSCR: 2.35x')).toBeInTheDocument();
    expect(screen.getByText('42.6%')).toBeInTheDocument();

    // Switch to Advisor Support tab on case1 (not_requested, 0 messages, 0 recommendations, 3 doc requests)
    fireEvent.click(screen.getByRole('button', { name: /Advisor Support/i }));
    expect(screen.getByText(/Consultation Not Yet Requested/i)).toBeInTheDocument();

    // Consultation error then success
    fireEvent.change(screen.getByPlaceholderText(/Optional questions or timing notes/i), {
      target: { value: 'Prefer morning call' },
    });
    failConsult = true;
    fireEvent.click(screen.getByRole('button', { name: /Request a Consultation/i }));
    await waitFor(() => expect(screen.getByText(/Consult failed/i)).toBeInTheDocument());

    failConsult = false;
    fireEvent.click(screen.getByRole('button', { name: /Request a Consultation/i }));
    await waitFor(() => expect(screen.getByText(/Consultation request submitted/i)).toBeInTheDocument());

    // Communication empty guard, error, then success
    const msgInput = screen.getByPlaceholderText(/Add a preparation note or question/i);
    fireEvent.submit(msgInput.closest('form')!); // empty messageBody guard
    fireEvent.change(msgInput, { target: { value: 'Question about tenor' } });
    failMsg = true;
    fireEvent.click(screen.getByRole('button', { name: /Post Note/i }));
    await waitFor(() => expect(screen.getByText(/Message failed/i)).toBeInTheDocument());

    failMsg = false;
    fireEvent.click(screen.getByRole('button', { name: /Post Note/i }));
    await waitFor(() => expect((msgInput as HTMLInputElement).value).toBe(''));

    // Document linking select: empty value guard, error, and success
    const docSelects = Array.from(container.querySelectorAll('select')).filter((s) =>
      s.textContent?.includes('Link existing document')
    );
    fireEvent.change(docSelects[0], { target: { value: '' } }); // guard: !docId
    failLinkDoc = true;
    fireEvent.change(docSelects[0], { target: { value: 'doc-fs-2025' } });
    await waitFor(() => expect(screen.getByText(/Link doc failed/i)).toBeInTheDocument());

    failLinkDoc = false;
    fireEvent.change(docSelects[0], { target: { value: 'doc-fs-2025' } });
    await waitFor(() => expect(screen.getByText(/Document linked to advisory checklist/i)).toBeInTheDocument());

    // Switch to Solution Matching tab (authenticated with configured products)
    fireEvent.click(screen.getByRole('button', { name: /Solution Matching/i }));
    expect(screen.getAllByText(/Helvetia Commercial Bank/i).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('link', { name: /Prepare Application With This Solution/i }).length).toBeGreaterThan(0);

    // Switch to Application & Follow-Up tab on case1 (unlinked -> click Submit to Financial Institutions)
    fireEvent.click(screen.getByRole('button', { name: /Application & Follow-Up/i }));
    expect(screen.getByText(/Ready to Submit via Marketplace/i)).toBeInTheDocument();

    // Use case selector dropdown to switch through case2 (assigned + linkedApp + null metrics), case3 (pending_assignment), case4 (assigned w/o name), case5 (draft), case6 (in_preparation), case7 (unknown)
    const caseSelector = Array.from(container.querySelectorAll('select')).find((s) =>
      s.textContent?.includes('ADV-2026-002')
    )!;
    fireEvent.change(caseSelector, { target: { value: 'ADV-2026-002' } });
    await waitFor(() => expect(screen.getByText(/Linked Request: APP-LINKED-1/i)).toBeInTheDocument());
    expect(screen.getByText(/Dr\. Lukas Weber/i)).toBeInTheDocument();

    // Check case2 assessment (null metrics + null estimatedAnnualPayment) & advisor (recommendations + communications)
    fireEvent.click(screen.getByRole('button', { name: /Advisory Assessment/i }));
    expect(screen.getByText(/Optional detailed ratios/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Advisor Support/i }));
    expect(screen.getByText(/Pair leasing with guarantee/i)).toBeInTheDocument();
    expect(screen.getByText(/Uploaded audited statements/i)).toBeInTheDocument();

    // Switch to case3 (pending_assignment + no diagnosticLabel)
    fireEvent.change(caseSelector, { target: { value: 'ADV-2026-003' } });
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: /Pending Assignment/i })).toBeInTheDocument()
    );
    fireEvent.click(screen.getByRole('button', { name: /Advisory Assessment/i }));
    expect(screen.getByText(/Not linked yet/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Application & Follow-Up/i }));
    expect(screen.getAllByText(/Pending Assignment/i).length).toBeGreaterThan(0);

    // Switch to case4 (assigned without assignedAdvisorName + closed)
    fireEvent.change(caseSelector, { target: { value: 'ADV-2026-004' } });
    await waitFor(() => expect(screen.getByText(/ADV-2026-004 · Closed/i)).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /Advisor Support/i }));
    expect(screen.getByText(/Advisor Assigned/i)).toBeInTheDocument();

    // Switch through draft, in_preparation (missing linkedApp + 0 amount + empty currency -> preparation tab), unknown
    fireEvent.change(caseSelector, { target: { value: 'ADV-2026-005' } });
    await waitFor(() => expect(screen.getByText(/ADV-2026-005 · Draft/i)).toBeInTheDocument());
    fireEvent.change(caseSelector, { target: { value: 'ADV-2026-006' } });
    await waitFor(() => expect(screen.getByText(/ADV-2026-006 · File In Preparation/i)).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /Application & Follow-Up/i }));
    fireEvent.change(caseSelector, { target: { value: 'ADV-2026-007' } });
    await waitFor(() => expect(screen.getByText(/ADV-2026-007 · custom_unknown/i)).toBeInTheDocument());

    // New Advisory File (clears selectedCaseId -> id: undefined) and submit authenticated save (error then success)
    fireEvent.click(screen.getByRole('button', { name: /New Advisory File/i }));
    fireEvent.click(screen.getByRole('button', { name: /3\. Financial Context/i }));
    failSaveCase = true;
    fireEvent.submit(screen.getByRole('button', { name: /Generate Advisory Assessment/i }).closest('form')!);
    await waitFor(() => expect(screen.getByText(/Save failed/i)).toBeInTheDocument());

    failSaveCase = false;
    fireEvent.submit(screen.getByRole('button', { name: /Generate Advisory Assessment/i }).closest('form')!);
    await waitFor(() => {
      expect(screen.getByText(/Advisory assessment generated and saved to your workspace/i)).toBeInTheDocument();
    });

    // Also submit with existing selectedCaseId (edit answers)
    fireEvent.click(screen.getByRole('button', { name: /Edit Answers/i }));
    fireEvent.click(screen.getByRole('button', { name: /3\. Financial Context/i }));
    fireEvent.submit(screen.getByRole('button', { name: /Generate Advisory Assessment/i }).closest('form')!);
    await waitFor(() => {
      expect(screen.getByText(/ADV-2026-001 · Assessment Ready/i)).toBeInTheDocument();
    });

    // Click "Submit to Financial Institutions" on case1 to navigate
    fireEvent.click(screen.getByRole('button', { name: /Application & Follow-Up/i }));
    fireEvent.click(screen.getByRole('button', { name: /Submit to Financial Institutions/i }));
    await waitFor(() => {
      expect(screen.getByTestId('nav-destination').textContent).toMatch(/\/business\/financing-requests\?/);
    });
    unmount();

    // 3. Quick French authenticated render across overview, questionnaire & workspace tabs
    const rFr = await renderPage(<FinancingAdvisoryPage />, {
      route: '/financing-advisory?view=workspace&caseId=ADV-2026-002',
      pathPattern: '/financing-advisory',
      session: PRESET_SESSIONS.businessAlpine,
      lang: 'fr',
    });
    await waitFor(() => expect(screen.getByText(/ADV-2026-002 · Transmis à la Marketplace/i)).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /Suivi Conseiller/i }));
    fireEvent.click(screen.getByRole('button', { name: /Solutions adaptées/i }));
    fireEvent.click(screen.getByRole('button', { name: /Dossier & Suivi/i }));
    fireEvent.click(screen.getByRole('button', { name: /Présentation du service/i }));
    fireEvent.click(screen.getByRole('button', { name: /Questionnaire de besoins/i }));
    // Navigate through all 3 steps in FR so FR purpose & collateral labels are covered
    fireEvent.click(screen.getByRole('button', { name: /2\. Besoin de financement/i }));
    expect(screen.getByText(/Besoin en fonds de roulement/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /3\. Contexte financier/i }));
    expect(screen.getByText(/Machines ou véhicules professionnels/i)).toBeInTheDocument();
    rFr.unmount();
  });
});

// ===========================================================================
// 7. ResourcesHubPage.tsx
// ===========================================================================
describe('ResourcesHubPage', () => {
  it('renders public & authenticated layouts, switches all 5 tabs, and validates ?tab= & ?tool= query params in EN & FR', async () => {
    installMockFetch();

    // Public with valid tab & tool
    const r1 = await renderPage(<ResourcesHubPage />, {
      route: '/resources?tab=tools&tool=bfr',
      pathPattern: '/resources',
      session: null,
      lang: 'en',
    });
    expect(screen.getByText(/Business Support, Financial Calculators & Advisory Resources/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Business Support/i }));
    fireEvent.click(screen.getByRole('button', { name: /Financial Education/i }));
    fireEvent.click(screen.getByRole('button', { name: /Business Plan Guide/i }));
    fireEvent.click(screen.getByRole('button', { name: /Expert Directory/i }));
    fireEvent.click(screen.getByRole('button', { name: /Financial Calculators/i }));
    r1.unmount();

    // Authenticated with invalid tab/tool fallback + FR
    const r2 = await renderPage(<ResourcesHubPage defaultTab="education" />, {
      route: '/resources?tab=invalid&tool=unknown',
      pathPattern: '/resources',
      session: PRESET_SESSIONS.businessAlpine,
      lang: 'fr',
    });
    await waitFor(() => {
      expect(screen.getByText(/Accompagnement d’entreprise, calculateurs financiers/i)).toBeInTheDocument();
    });
    r2.unmount();
  });
});

// ===========================================================================
// 8. GrowthTransactionsPage.tsx
// ===========================================================================
describe('GrowthTransactionsPage', () => {
  it('covers public/visitor intents, authenticated portal roles (business/lender/investor/partner/admin), and EN/FR copy', async () => {
    // Public intents: none, due-diligence, buy-company, sell-company, evaluate-company
    installMockFetch();
    for (const intent of ['', 'due-diligence', 'buy-company', 'sell-company', 'evaluate-company']) {
      const r = await renderPage(<GrowthTransactionsPage />, {
        route: intent ? `/growth?intent=${intent}` : '/growth',
        pathPattern: '/growth',
        session: null,
        lang: intent === 'sell-company' ? 'fr' : 'en',
      });
      expect(r.container.querySelector('h1')).toBeTruthy();
      r.unmount();
    }

    // Authenticated across all 5 portalType branches + due-diligence & buy-company intents
    const roleConfigs: Array<{
      session: DemoSession;
      accountType: AccountType;
      role: UserRole;
      intent: string;
    }> = [
      { session: PRESET_SESSIONS.businessAlpine, accountType: 'business', role: 'business_owner', intent: 'due-diligence' },
      { session: PRESET_SESSIONS.lenderHelvetia, accountType: 'lender', role: 'credit_analyst', intent: 'buy-company' },
      { session: PRESET_SESSIONS.investorHorizon, accountType: 'investor', role: 'investor_analyst', intent: '' },
      { session: PRESET_SESSIONS.partnerAccountant, accountType: 'partner', role: 'accountant', intent: '' },
      { session: PRESET_SESSIONS.adminOps, accountType: 'lender', role: 'operations_admin', intent: '' },
    ];

    for (const cfg of roleConfigs) {
      const ws = makeMockWorkspace({
        actor: {
          userId: cfg.session.userId,
          userName: 'Test User',
          organizationId: cfg.session.orgId,
          accountType: cfg.accountType,
          role: cfg.role,
        },
        investmentProjects: [
          {
            id: 'proj-1',
            organizationId: cfg.session.orgId,
            title: 'DACH Expansion',
            destinationCountryCode: 'CH',
            status: 'draft',
            createdAt: '2026-01-01T00:00:00.000Z',
            updatedAt: '2026-01-01T00:00:00.000Z',
          } as unknown as WorkspacePayload['investmentProjects'][number],
        ],
      });
      installMockFetch(undefined, { current: ws });
      const r = await renderPage(<GrowthTransactionsPage />, {
        route: cfg.intent ? `/growth?intent=${cfg.intent}` : '/growth',
        pathPattern: '/growth',
        session: cfg.session,
        lang: 'en',
      });
      await waitFor(() => {
        expect(screen.getByText(/My Investment & Expansion Projects \(1\)/i)).toBeInTheDocument();
      });
      r.unmount();
    }
  });
});

// ===========================================================================
// 9. CollaborationPage.tsx
// ===========================================================================
describe('CollaborationPage', () => {
  it('covers overview, invalid route fallback, triangular-financing, spin-off (with back navigate), and inclusive-subcontracting in EN & FR', async () => {
    installMockFetch();

    // Overview default fallback (neither initialSection nor :section param) + invalid section fallback
    const rDef = await renderPage(<CollaborationPage />, {
      route: '/collaboration',
      pathPattern: '/collaboration',
      lang: 'en',
    });
    expect(screen.getByText(/Co-contracting: companies work together/i)).toBeInTheDocument();
    rDef.unmount();

    const rOv = await renderPage(<CollaborationPage />, {
      route: '/collaboration/non-existent-section',
      pathPattern: '/collaboration/:section',
      lang: 'en',
    });
    expect(screen.getByText(/Co-contracting: companies work together/i)).toBeInTheDocument();
    expect(screen.getByText(/Find a subcontractor/i)).toBeInTheDocument();
    rOv.unmount();

    const rOvFr = await renderPage(<CollaborationPage initialSection="overview" />, {
      route: '/collaboration',
      lang: 'fr',
    });
    expect(screen.getByText(/Cotraitance : plusieurs entreprises coopèrent/i)).toBeInTheDocument();
    rOvFr.unmount();

    // Triangular financing EN & FR
    for (const lang of ['en', 'fr'] as const) {
      const rTri = await renderPage(<CollaborationPage initialSection="triangular-financing" />, {
        route: '/collaboration/triangular-financing',
        lang,
      });
      expect(rTri.container.textContent).toMatch(
        lang === 'fr' ? /montage tripartite/i : /three-party arrangement/i
      );
      rTri.unmount();
    }

    // Spin-off EN & FR + back button navigate('/collaboration')
    const rSpinFr = await renderPage(<CollaborationPage initialSection="spin-off" />, {
      route: '/collaboration/spin-off',
      lang: 'fr',
    });
    expect(screen.getByText(/3 questions clés à se poser/i)).toBeInTheDocument();
    rSpinFr.unmount();

    const rSpin = await renderPage(<CollaborationPage />, {
      route: '/collaboration/spin-off',
      pathPattern: '/collaboration/:section',
      lang: 'en',
    });
    expect(screen.getByText(/3 questions to consider/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /← Subcontracting & Business Collaboration/i }));
    await waitFor(() => {
      expect(screen.getByTestId('nav-destination').textContent).toBe('/collaboration');
    });
    rSpin.unmount();

    // Inclusive subcontracting EN & FR + filter button
    for (const lang of ['en', 'fr'] as const) {
      const rInc = await renderPage(<CollaborationPage initialSection="inclusive-subcontracting" />, {
        route: '/collaboration/inclusive-subcontracting',
        lang,
      });
      const filterBtn = screen.getByRole('button', {
        name:
          lang === 'fr'
            ? /Filtrer les opportunités inclusives/i
            : /View inclusive subcontracting opportunities/i,
      });
      fireEvent.click(filterBtn);
      rInc.unmount();
    }
  });

  it('covers discovery listings, fetch error & retry, filters, demo company profiles + hide toggle, empty states, and publish form validation/error/success', async () => {
    const seededOpps: Opportunity[] = [
      {
        id: 'opp-1',
        type: 'subcontractor-search',
        title: 'CNC Milling Subcontract',
        description: 'Need Swiss precision milling partner.',
        country: 'CH',
        sector: 'Manufacturing',
        deadline: '2026-09-30',
        status: 'open',
        createdBy: 'Alpine AG',
        isDemo: true,
      },
      {
        id: 'opp-2',
        type: 'custom_other' as Opportunity['type'],
        title: 'Logistics Yard Partnership',
        description: 'Cross-border freight partner.',
        country: 'FR',
        sector: 'Logistics',
        status: 'open',
        createdBy: 'Lyon Freight',
        isDemo: false,
      },
      {
        id: 'opp-3',
        type: 'business-partner',
        title: 'General Trade Partner',
        description: 'Cross-sector collaboration.',
        country: 'CH',
        sector: '',
        status: 'open',
        createdBy: 'Swiss Trade',
        isDemo: false,
      },
    ];

    let getMode: 'error' | 'nonArray' | 'seeded' | 'empty' = 'error';
    let postMode: 'errorWithMsg' | 'errorNoMsg' | 'badJson' | 'networkThrow' | 'success' = 'errorWithMsg';

    const collabWs = makeMockWorkspace({
      companies: [
        makeMockCompany({
          id: 'comp-alpine',
          organizationId: 'org-biz-alpine',
          legalName: 'Alpine Manufacturing AG',
          country: 'Switzerland',
          jurisdictionCode: 'CH',
          sector: 'Manufacturing',
          businessSummary: 'Precision CNC components.',
        }),
        makeMockCompany({
          id: 'comp-no-jur',
          organizationId: 'org-biz-alpine',
          legalName: 'Geneva Holding SA',
          country: 'Switzerland',
          jurisdictionCode: '',
          sector: '',
          businessSummary: 'General holding.',
        }),
      ],
    });

    installMockFetch((url, init) => {
      if (url === '/api/collaboration/opportunities' && (!init?.method || init.method === 'GET')) {
        if (getMode === 'error') return makeJsonResponse({ error: 'Down' }, 500);
        if (getMode === 'nonArray') return makeJsonResponse({ opportunities: null });
        if (getMode === 'empty') return makeJsonResponse({ opportunities: [] });
        return makeJsonResponse({ opportunities: seededOpps });
      }
      if (url === '/api/collaboration/opportunities' && init?.method === 'POST') {
        if (postMode === 'errorWithMsg') return makeJsonResponse({ error: 'Validation rejected' }, 400);
        if (postMode === 'errorNoMsg') return makeJsonResponse({}, 500);
        if (postMode === 'badJson') return new Response('Not JSON', { status: 502 });
        if (postMode === 'networkThrow') return Promise.reject('raw string error');
        const body = JSON.parse(String(init.body));
        return makeJsonResponse({
          opportunity: {
            id: 'opp-new-1',
            ...body,
            status: 'open',
          },
        });
      }
      return undefined;
    }, { current: collabWs });

    // 1. Authenticated join-project section (shows co-contracting explainer + demoCompanyItems)
    const r = await renderPage(<CollaborationPage />, {
      route: '/collaboration/join-project',
      pathPattern: '/collaboration/:section',
      session: PRESET_SESSIONS.businessAlpine,
      lang: 'en',
    });

    // Initial GET failed -> error banner + Retry button
    await waitFor(() => {
      expect(screen.getByText(/Unable to load published collaboration opportunities right now/i)).toBeInTheDocument();
    });

    // Retry with nonArray response -> shows demoCompanyItems + bottom empty state ("No published opportunities yet for this category")
    getMode = 'nonArray';
    fireEvent.click(screen.getByRole('button', { name: /Retry/i }));
    await waitFor(() => {
      expect(screen.getByText(/Existing platform company profiles/i)).toBeInTheDocument();
      expect(screen.getByText(/No published opportunities yet for this category/i)).toBeInTheDocument();
    });

    // Click bottom empty state action -> opens publish form, then close via Close button
    const publishBtns = screen.getAllByRole('button', { name: /Publish an opportunity/i });
    fireEvent.click(publishBtns[publishBtns.length - 1]);
    expect(screen.getByLabelText(/Title \*/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Close$/i }));
    expect(screen.queryByLabelText(/Title \*/i)).not.toBeInTheDocument();

    // Hide demo examples -> now shows full EmptyStateBlock ("No published opportunities match these filters yet")
    fireEvent.click(screen.getByRole('button', { name: /Hide demo examples/i }));
    await waitFor(() => {
      expect(screen.getByText(/No published opportunities match these filters yet/i)).toBeInTheDocument();
    });

    // Open publish form via empty state button -> test Cancel button
    fireEvent.click(screen.getAllByRole('button', { name: /Publish an opportunity/i })[1]);
    fireEvent.click(screen.getByRole('button', { name: /Cancel/i }));
    expect(screen.queryByLabelText(/Title \*/i)).not.toBeInTheDocument();

    // Open publish form via header button -> validation failure -> server errors -> success
    fireEvent.click(screen.getAllByRole('button', { name: /^Publish an opportunity$/i })[0]);
    const form = screen.getByLabelText(/Title \*/i).closest('form')!;
    fireEvent.submit(form);
    await waitFor(() => {
      expect(screen.getByText(/Please provide a title, sector, and description/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Title \*/i), { target: { value: 'Consortium Solar Bid' } });
    fireEvent.change(screen.getByLabelText(/Type \*/i), { target: { value: 'consortium-joint-project' } });
    fireEvent.change(screen.getByLabelText(/Country \*/i), { target: { value: 'CH' } });
    fireEvent.change(screen.getByLabelText(/Sector \*/i), { target: { value: 'Energy' } });
    fireEvent.change(screen.getByLabelText(/Deadline/i), { target: { value: '2026-10-15' } });
    fireEvent.change(screen.getByLabelText(/Description \*/i), {
      target: { value: 'Joint EPC tender in Zurich.' },
    });
    fireEvent.change(screen.getByLabelText(/Contact preference/i), { target: { value: 'Platform inbox' } });

    postMode = 'errorWithMsg';
    fireEvent.submit(form);
    await waitFor(() => expect(screen.getByText(/Validation rejected/i)).toBeInTheDocument());

    postMode = 'errorNoMsg';
    fireEvent.submit(form);
    await waitFor(() => expect(screen.getByText(/Failed to publish/i)).toBeInTheDocument());

    postMode = 'badJson';
    fireEvent.submit(form);
    await waitFor(() => expect(screen.getAllByText(/Failed to publish/i).length).toBeGreaterThan(0));

    postMode = 'networkThrow';
    fireEvent.submit(form);
    await waitFor(() => expect(screen.getByText(/Unable to publish opportunity/i)).toBeInTheDocument());

    postMode = 'success';
    fireEvent.submit(form);
    await waitFor(() => {
      expect(screen.getByText(/Opportunity published\./i)).toBeInTheDocument();
      expect(screen.getByText(/Consortium Solar Bid/i)).toBeInTheDocument();
    });
    r.unmount();

    // 2. Seeded opportunities in EN (covers custom_other EN fallback + demoCompanyItems countryFilter mismatch)
    getMode = 'seeded';
    const rSeedEn = await renderPage(<CollaborationPage />, {
      route: '/collaboration/subcontractors?type=ALL',
      pathPattern: '/collaboration/:section',
      session: PRESET_SESSIONS.businessAlpine,
      lang: 'en',
    });
    await waitFor(() => {
      expect(screen.getByText(/Logistics Yard Partnership/i)).toBeInTheDocument();
      expect(screen.getByText('custom_other')).toBeInTheDocument();
    });
    // Filter country to FR -> excludes CH demoCompanyItems (line 297 return false)
    fireEvent.change(rSeedEn.container.querySelector('#collab-filter-country')!, { target: { value: 'FR' } });
    expect(screen.queryByText(/Precision CNC components\./i)).not.toBeInTheDocument();
    rSeedEn.unmount();

    // 2b. Authenticated join-project in FR with 0 opportunities (covers FR co-contracting explainer & FR bottom EmptyStateBlock)
    getMode = 'empty';
    const rJoinFr = await renderPage(<CollaborationPage />, {
      route: '/collaboration/join-project',
      pathPattern: '/collaboration/:section',
      session: PRESET_SESSIONS.businessAlpine,
      lang: 'fr',
    });
    await waitFor(() => {
      expect(screen.getByText(/Aucune opportunité publiée pour ce filtre/i)).toBeInTheDocument();
    });
    rJoinFr.unmount();

    // 2c. Seeded opportunities + filters (country, sector, type) + query params + French labels
    getMode = 'seeded';
    const r2 = await renderPage(<CollaborationPage />, {
      route: '/collaboration/subcontractors?type=ALL',
      pathPattern: '/collaboration/:section',
      session: PRESET_SESSIONS.businessAlpine,
      lang: 'fr',
    });
    await waitFor(() => {
      expect(screen.getByText(/CNC Milling Subcontract/i)).toBeInTheDocument();
      expect(screen.getByText(/Logistics Yard Partnership/i)).toBeInTheDocument();
    });

    // Exercise filters
    fireEvent.change(r2.container.querySelector('#collab-filter-country')!, { target: { value: 'CH' } });
    expect(screen.getByText(/CNC Milling Subcontract/i)).toBeInTheDocument();
    expect(screen.queryByText(/Logistics Yard Partnership/i)).not.toBeInTheDocument();

    fireEvent.change(r2.container.querySelector('#collab-filter-sector')!, { target: { value: 'Logistics' } });
    expect(screen.queryByText(/CNC Milling Subcontract/i)).not.toBeInTheDocument();

    fireEvent.change(r2.container.querySelector('#collab-filter-country')!, { target: { value: 'ALL' } });
    fireEvent.change(r2.container.querySelector('#collab-filter-sector')!, { target: { value: 'ALL' } });
    fireEvent.change(r2.container.querySelector('#collab-filter-type')!, {
      target: { value: 'subcontractor-search' },
    });
    expect(screen.getByText(/CNC Milling Subcontract/i)).toBeInTheDocument();

    // Visitor publish in FR (activeOrg & activeUser absent -> 'Business Visitor', optional deadline/contact empty)
    r2.unmount();

    getMode = 'empty';
    const rVisFr = await renderPage(<CollaborationPage />, {
      route: '/collaboration/opportunities',
      pathPattern: '/collaboration/:section',
      session: null,
      lang: 'fr',
    });
    await waitFor(() => {
      expect(screen.getByText(/Aucune opportunité publiée pour ces critères/i)).toBeInTheDocument();
    });
    fireEvent.click(screen.getAllByRole('button', { name: /Publier une opportunité/i })[0]);
    fireEvent.submit(rVisFr.container.querySelector('form')!);
    await waitFor(() => {
      expect(screen.getByText(/Veuillez renseigner le titre, le secteur et la description/i)).toBeInTheDocument();
    });
    fireEvent.change(rVisFr.container.querySelector('#opp-title')!, { target: { value: 'Lot Usinage' } });
    fireEvent.change(rVisFr.container.querySelector('#opp-sector')!, { target: { value: 'Industrie' } });
    fireEvent.change(rVisFr.container.querySelector('#opp-desc')!, { target: { value: 'Description' } });
    postMode = 'success';
    fireEvent.submit(rVisFr.container.querySelector('form')!);
    await waitFor(() => expect(screen.getByText(/Opportunité publiée avec succès/i)).toBeInTheDocument());
    rVisFr.unmount();

    // Fetch error in FR
    getMode = 'error';
    const rErrFr = await renderPage(<CollaborationPage initialSection="partners" />, {
      route: '/collaboration/partners',
      lang: 'fr',
    });
    await waitFor(() => {
      expect(screen.getByText(/Impossible de charger les opportunités publiées/i)).toBeInTheDocument();
    });
    rErrFr.unmount();
  });
});

// ===========================================================================
// 10. FindSolutionPage.tsx
// ===========================================================================
describe('FindSolutionPage', () => {
  it('renders guided solution finder in EN and FR', async () => {
    installMockFetch();
    const rEn = await renderPage(<FindSolutionPage />, { route: '/find-solution', lang: 'en' });
    expect(screen.getByText(/Let's find the right solution for your business\./i)).toBeInTheDocument();
    rEn.unmount();

    const rFr = await renderPage(<FindSolutionPage />, { route: '/find-solution', lang: 'fr' });
    expect(screen.getByText(/Trouvons la solution adaptée à votre entreprise\./i)).toBeInTheDocument();
    rFr.unmount();
  });
});

// ===========================================================================
// 11. NeedResultPage.tsx
// ===========================================================================
describe('NeedResultPage', () => {
  it('covers canonical goals, customer location toggles, country verification badges, accordion, legacy needs with overrides, ROOT_8_OBJECTIVES fallback, and not-found in EN & FR', async () => {
    installMockFetch();

    // 1. Canonical goal 'protect-my-business' with customerLoc toggles, country select (CH verified, LU unverified, empty delete), specialNote & accordion
    for (const lang of ['en', 'fr'] as const) {
      const r = await renderPage(<NeedResultPage />, {
        route: '/find-solution/protect-my-business?country=CH',
        pathPattern: '/find-solution/:needId',
        lang,
      });

      expect(
        screen.getByText(lang === 'fr' ? /Contenu vérifié/i : /Verified content/i)
      ).toBeInTheDocument();

      // Switch customer location: same-country -> abroad -> not-sure
      fireEvent.click(screen.getByRole('button', { name: lang === 'fr' ? /Même pays/i : /Same country/i }));
      fireEvent.click(screen.getByRole('button', { name: lang === 'fr' ? /À l’étranger/i : /Abroad/i }));
      fireEvent.click(screen.getByRole('button', { name: lang === 'fr' ? /Je ne sais pas/i : /Not sure/i }));

      // Switch country: LU (requires confirmation), then '' (clears param)
      const countrySel = r.container.querySelector('#result-country-select')!;
      fireEvent.change(countrySel, { target: { value: 'LU' } });
      expect(
        screen.getByText(lang === 'fr' ? /À confirmer/i : /Requires confirmation/i)
      ).toBeInTheDocument();
      fireEvent.change(countrySel, { target: { value: '' } });

      // Toggle "Other options" accordion open and closed
      const otherBtn = screen.getByRole('button', {
        name: lang === 'fr' ? /Autres options/i : /Other options/i,
      });
      fireEvent.click(otherBtn);
      expect(otherBtn).toHaveAttribute('aria-expanded', 'true');
      fireEvent.click(otherBtn);
      expect(otherBtn).toHaveAttribute('aria-expanded', 'false');
      r.unmount();
    }

    // 2. Canonical goal 'expand-abroad' with supported country (?country=FR -> updates /expansion/guides link) + 'find-financing' + 'understand-financial-health' (no recommended/other)
    const rExp = await renderPage(<NeedResultPage />, {
      route: '/find-solution/expand-abroad?country=FR',
      pathPattern: '/find-solution/:needId',
      lang: 'en',
    });
    expect(rExp.container.querySelector('a[href="/expansion/guides?country=FR"]')).toBeTruthy();
    rExp.unmount();

    const rFin = await renderPage(<NeedResultPage />, {
      route: '/find-solution/find-financing',
      pathPattern: '/find-solution/:needId',
      lang: 'en',
    });
    expect(screen.getByText(/Purchase Financing/i)).toBeInTheDocument();
    expect(screen.getByText(/Invoice Financing/i)).toBeInTheDocument();
    rFin.unmount();

    const rHealth = await renderPage(<NeedResultPage />, {
      route: '/find-solution/understand-financial-health',
      pathPattern: '/find-solution/:needId',
      lang: 'en',
    });
    expect(screen.getByText(/Open Free Financial Calculators/i)).toBeInTheDocument();
    rHealth.unmount();

    // 3. Legacy needs: 'buy-import' (has solutionContextOverrides on trade-credit-insurance inside Other options!) & 'financing-guarantee' (specialNote + bond icon)
    for (const lang of ['en', 'fr'] as const) {
      const rLeg = await renderPage(<NeedResultPage />, {
        route: '/find-solution/buy-import?country=CH',
        pathPattern: '/find-solution/:needId',
        lang,
      });
      fireEvent.click(
        screen.getByRole('button', { name: lang === 'fr' ? /Autres options/i : /Other options/i })
      );
      expect(rLeg.container.textContent).toMatch(
        lang === 'fr' ? /L'assurance-crédit de votre fournisseur/i : /Your supplier's insurance/i
      );
      rLeg.unmount();
    }

    const rGuar = await renderPage(<NeedResultPage />, {
      route: '/find-solution/financing-guarantee',
      pathPattern: '/find-solution/:needId',
      lang: 'en',
    });
    expect(screen.getByText(/Surety \/ Performance Bond/i)).toBeInTheDocument();
    rGuar.unmount();

    // 4. ROOT_8_OBJECTIVES fallback ('develop-business' is in ROOT_8_OBJECTIVES but not PUBLIC_7_GOALS/BUSINESS_NEEDS)
    for (const lang of ['en', 'fr'] as const) {
      const rRoot = await renderPage(<NeedResultPage />, {
        route: '/find-solution/develop-business',
        pathPattern: '/find-solution/:needId',
        lang,
      });
      expect(rRoot.container.textContent).toMatch(
        lang === 'fr' ? /Lancer le parcours guidé interactif/i : /Start Interactive Guided Questions/i
      );
      rRoot.unmount();
    }

    // 5. Unknown goal -> Not found in EN & FR
    for (const lang of ['en', 'fr'] as const) {
      const r404 = await renderPage(<NeedResultPage />, {
        route: '/find-solution/does-not-exist',
        pathPattern: '/find-solution/:needId',
        lang,
      });
      expect(screen.getByText(lang === 'fr' ? /Objectif non trouvé/i : /Goal not found/i)).toBeInTheDocument();
      r404.unmount();
    }
  });
});

// ===========================================================================
// 12. ProviderDetailPage.tsx
// ===========================================================================
describe('ProviderDetailPage', () => {
  it('covers valid provider, missing optional fields, Prepare Request builder, copy (success & error), platform team message (validation, error, success), and not-found in EN & FR', async () => {
    let failContact = false;
    installMockFetch((url, init) => {
      if (url === '/api/public/contact' && init?.method === 'POST') {
        if (failContact) return makeJsonResponse({ error: 'Contact failed' }, 500);
        return makeJsonResponse({ inquiry: { id: 'INQ-PROV-7' } });
      }
      return undefined;
    });

    // 1. Not-found provider in EN & FR
    for (const lang of ['en', 'fr'] as const) {
      const r404 = await renderPage(<ProviderDetailPage />, {
        route: '/providers/non-existent-provider',
        pathPattern: '/providers/:id',
        lang,
      });
      expect(
        screen.getByText(lang === 'fr' ? /Fournisseur introuvable/i : /Provider not found/i)
      ).toBeInTheDocument();
      r404.unmount();
    }

    // 2. Valid provider 'allianz-trade-ch' in EN
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: writeTextMock },
    });

    const rEn = await renderPage(<ProviderDetailPage />, {
      route: '/providers/allianz-trade-ch',
      pathPattern: '/providers/:id',
      lang: 'en',
    });
    expect(screen.getByRole('heading', { name: 'Allianz Trade in Switzerland' })).toBeInTheDocument();
    expect(screen.getAllByText(/Contact provider to confirm/i).length).toBeGreaterThan(0);

    // Open "Prepare my request", close, reopen
    fireEvent.click(screen.getByRole('button', { name: /Prepare my request/i }));
    expect(screen.getByLabelText(/Summary ready to copy/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Close$/i }));
    expect(screen.queryByLabelText(/Summary ready to copy/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Prepare my request/i }));

    // Fill request builder fields (also test amount without currency, then with currency)
    fireEvent.change(rEn.container.querySelector('#prep-need')!, {
      target: { value: 'I want protection if my customers do not pay' },
    });
    fireEvent.change(rEn.container.querySelector('#prep-company-country')!, { target: { value: 'CH' } });
    fireEvent.change(rEn.container.querySelector('#prep-counterparty-country')!, {
      target: { value: 'Germany' },
    });
    fireEvent.change(rEn.container.querySelector('#prep-amount')!, { target: { value: '75,000' } });
    expect((rEn.container.querySelector('#prep-summary-output') as HTMLTextAreaElement).value).toContain(
      'Approximate amount: 75,000'
    );
    fireEvent.change(rEn.container.querySelector('#prep-currency')!, { target: { value: 'CHF' } });
    fireEvent.change(rEn.container.querySelector('#prep-terms')!, { target: { value: '60 days' } });
    expect((rEn.container.querySelector('#prep-summary-output') as HTMLTextAreaElement).value).toContain(
      'Approximate amount: CHF 75,000'
    );

    // Copy success -> shows 'Copied' state in EN, then 2500ms timeout resets back to 'Copy'
    const origSetTimeout = globalThis.setTimeout;
    const timeoutSpy = vi.spyOn(globalThis, 'setTimeout').mockImplementation(((fn: TimerHandler, ms?: number) => {
      if (ms === 2500 && typeof fn === 'function') {
        return origSetTimeout(fn, 10);
      }
      return origSetTimeout(fn as () => void, ms);
    }) as typeof setTimeout);
    fireEvent.click(screen.getByRole('button', { name: /^Copy$/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: /^Copied$/i })).toBeInTheDocument());
    await waitFor(() => expect(screen.getByRole('button', { name: /^Copy$/i })).toBeInTheDocument());
    timeoutSpy.mockRestore();
    expect(writeTextMock).toHaveBeenCalled();

    // Copy rejection -> fallback toast
    writeTextMock.mockRejectedValueOnce(new Error('Clipboard denied'));
    fireEvent.click(screen.getByRole('button', { name: /^Copy$/i }));
    await waitFor(() => expect(screen.getByText(/Please copy the text manually/i)).toBeInTheDocument());

    // Open platform team message form -> validation error -> server error -> success
    fireEvent.click(
      screen.getByRole('button', { name: /Send an interest message to the platform team/i })
    );
    const teamForm = rEn.container.querySelector('form')!;
    fireEvent.submit(teamForm);
    await waitFor(() => {
      expect(screen.getByText(/Please enter your name and a valid email/i)).toBeInTheDocument();
    });

    fireEvent.change(rEn.container.querySelector('#team-msg-name')!, { target: { value: 'Claire' } });
    fireEvent.change(rEn.container.querySelector('#team-msg-email')!, {
      target: { value: 'claire@alpine.example' },
    });

    failContact = true;
    fireEvent.submit(teamForm);
    await waitFor(() => expect(screen.getByText(/Contact failed/i)).toBeInTheDocument());

    failContact = false;
    fireEvent.submit(teamForm);
    await waitFor(() => {
      expect(screen.getByText(/Interest message logged with the platform team \(INQ-PROV-7\)/i)).toBeInTheDocument();
    });
    rEn.unmount();

    // 3. Valid provider 'allianz-trade-global' (product without url falls back to provider.website) in FR
    const rFr = await renderPage(<ProviderDetailPage />, {
      route: '/providers/allianz-trade-global',
      pathPattern: '/providers/:id',
      lang: 'fr',
    });
    fireEvent.click(screen.getByRole('button', { name: /Préparer ma demande/i }));
    expect((rFr.container.querySelector('#prep-summary-output') as HTMLTextAreaElement).value).toContain(
      "Objet : Demande d'information — Allianz Trade (group)"
    );
    fireEvent.change(rFr.container.querySelector('#prep-company-country')!, { target: { value: 'FR' } });
    fireEvent.change(rFr.container.querySelector('#prep-amount')!, { target: { value: '50000' } });
    fireEvent.change(rFr.container.querySelector('#prep-currency')!, { target: { value: 'EUR' } });

    writeTextMock.mockResolvedValueOnce(undefined);
    fireEvent.click(screen.getByRole('button', { name: /^Copier$/i }));
    await waitFor(() => expect(screen.getByText(/Résumé copié dans le presse-papiers/i)).toBeInTheDocument());

    writeTextMock.mockRejectedValueOnce(new Error('denied'));
    fireEvent.click(screen.getByRole('button', { name: /Copi/i }));
    await waitFor(() => expect(screen.getByText(/Copie manuelle requise/i)).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: /Envoyer un message d’intérêt/i }));
    const teamFormFr = rFr.container.querySelector('form')!;
    fireEvent.submit(teamFormFr);
    await waitFor(() => expect(screen.getByText(/Indiquez votre nom et un e-mail valide/i)).toBeInTheDocument());
    fireEvent.change(rFr.container.querySelector('#team-msg-name')!, { target: { value: 'Claire' } });
    fireEvent.change(rFr.container.querySelector('#team-msg-email')!, {
      target: { value: 'claire@alpine.example' },
    });
    fireEvent.submit(teamFormFr);
    await waitFor(() => {
      expect(screen.getByText(/Demande enregistrée auprès de l’équipe plateforme \(INQ-PROV-7\)/i)).toBeInTheDocument();
    });
    rFr.unmount();
  });
});

// ===========================================================================
// 13. ProviderDirectoryPage.tsx
// ===========================================================================
describe('ProviderDirectoryPage', () => {
  it('covers ALL, verified country, unverified country / OTHER, GLOBAL, canonical & legacy need filters, type filters, empty states & resets in EN & FR', async () => {
    installMockFetch();

    for (const lang of ['en', 'fr'] as const) {
      const r = await renderPage(<ProviderDirectoryPage />, {
        route: '/providers',
        pathPattern: '/providers',
        lang,
      });

      const countrySel = r.container.querySelector('#prov-filter-country')!;
      const needSel = r.container.querySelector('#prov-filter-need')!;
      const typeSel = r.container.querySelector('#prov-filter-type')!;

      // 1. ALL + type='Other' -> EmptyStateBlock -> Reset filters button
      fireEvent.change(typeSel, { target: { value: 'Other' } });
      expect(
        screen.getByText(lang === 'fr' ? /Aucun fournisseur correspondant/i : /No matching providers/i)
      ).toBeInTheDocument();
      fireEvent.click(
        screen.getByRole('button', {
          name: lang === 'fr' ? /Réinitialiser les filtres/i : /Reset filters/i,
        })
      );
      expect(screen.getByText(/Allianz Trade in Switzerland/i)).toBeInTheDocument();

      // 2. Canonical goal need filter ('find-financing') & legacy need filter ('export-protect')
      fireEvent.change(needSel, { target: { value: 'find-financing' } });
      expect(screen.getByText(/SERV Swiss Export Risk Insurance/i)).toBeInTheDocument();
      fireEvent.change(needSel, { target: { value: 'export-protect' } });
      expect(screen.getByText(/Bpifrance Assurance Export/i)).toBeInTheDocument();
      fireEvent.change(needSel, { target: { value: 'ALL' } });

      // 3. Verified country 'CH' -> local + global section
      fireEvent.change(countrySel, { target: { value: 'CH' } });
      expect(screen.getByText(/Allianz Trade in Switzerland/i)).toBeInTheDocument();
      expect(screen.getByText(/Allianz Trade \(group\)/i)).toBeInTheDocument();

      // Verified country 'CH' + legacy need 'buy-import' -> 0 local AND 0 global -> click "Show all needs"
      fireEvent.change(needSel, { target: { value: 'buy-import' } });
      expect(
        screen.getByText(
          lang === 'fr' ? /Aucun fournisseur local pour ces filtres/i : /No local providers match the selected filters/i
        )
      ).toBeInTheDocument();
      fireEvent.click(
        screen.getByRole('button', {
          name: lang === 'fr' ? /Effacer le filtre besoin/i : /Show all needs/i,
        })
      );

      // 4. Unverified country without local seed ('LU') & 'OTHER' -> verifying notice + global providers, then type='Other' -> empty + "Show all"
      fireEvent.change(countrySel, { target: { value: 'LU' } });
      expect(screen.getByText(/Allianz Trade \(group\)/i)).toBeInTheDocument();
      fireEvent.change(countrySel, { target: { value: 'OTHER' } });
      fireEvent.change(typeSel, { target: { value: 'Other' } });
      expect(
        screen.getByText(
          lang === 'fr'
            ? /Aucun fournisseur international ne correspond/i
            : /No international providers match the selected filters/i
        )
      ).toBeInTheDocument();
      fireEvent.click(
        screen.getByRole('button', {
          name: lang === 'fr' ? /Voir tous les fournisseurs/i : /Show all/i,
        })
      );

      // 5. GLOBAL country filter with matches and without matches
      fireEvent.change(countrySel, { target: { value: 'GLOBAL' } });
      expect(screen.getByText(/Coface \(group\)/i)).toBeInTheDocument();
      fireEvent.change(typeSel, { target: { value: 'Government export agency' } });
      expect(
        screen.getByText(lang === 'fr' ? /Aucun résultat/i : /No matching international providers/i)
      ).toBeInTheDocument();

      r.unmount();
    }
  });
});

// ===========================================================================
// 14. SolutionExplainerPage.tsx
// ===========================================================================
describe('SolutionExplainerPage', () => {
  it('covers all 14 solutions (every glossary branch, financing & guarantees CTAs), query params (?need=&country=), and not-found in EN & FR', async () => {
    installMockFetch();

    // Missing :solutionId param -> covers solutionId ? ... : undefined false branch
    const rMissing = await renderPage(<SolutionExplainerPage />, {
      route: '/solutions',
      pathPattern: '/solutions',
      lang: 'en',
    });
    expect(screen.getByText(/Solution not found/i)).toBeInTheDocument();
    rMissing.unmount();

    // Not found in EN & FR
    for (const lang of ['en', 'fr'] as const) {
      const r404 = await renderPage(<SolutionExplainerPage />, {
        route: '/solutions/unknown-solution-id',
        pathPattern: '/solutions/:solutionId',
        lang,
      });
      expect(
        screen.getByText(lang === 'fr' ? /Solution introuvable/i : /Solution not found/i)
      ).toBeInTheDocument();
      r404.unmount();
    }

    // All 14 solutions across EN and FR (some with ?need=&country=, some without)
    for (let i = 0; i < SOLUTIONS_LIST.length; i++) {
      const sol = SOLUTIONS_LIST[i];
      const withQuery = i % 2 === 0;
      const lang: 'en' | 'fr' = i % 3 === 0 ? 'fr' : 'en';
      const route = withQuery
        ? `/solutions/${sol.id}?need=protect-my-business&country=CH`
        : `/solutions/${sol.id}`;

      const r = await renderPage(<SolutionExplainerPage />, {
        route,
        pathPattern: '/solutions/:solutionId',
        lang,
      });
      expect(
        screen.getByRole('heading', { name: lang === 'fr' ? sol.nameFr : sol.name })
      ).toBeInTheDocument();

      if (sol.topicBucket === 'guarantees') {
        expect(r.container.querySelector('a[href="/guarantees/finder"]')).toBeTruthy();
      }
      if (sol.category === 'financing') {
        expect(r.container.querySelector('a[href="/business/financing-requests?wizard=open"]')).toBeTruthy();
      }
      r.unmount();
    }

    // Ensure both EN and FR branches for financing & guarantees links are covered explicitly
    const rGuarFr = await renderPage(<SolutionExplainerPage />, {
      route: '/solutions/bank-guarantee',
      pathPattern: '/solutions/:solutionId',
      lang: 'fr',
    });
    expect(rGuarFr.container.querySelector('a[href="/guarantees/finder"]')).toBeTruthy();
    rGuarFr.unmount();

    const rFinFr = await renderPage(<SolutionExplainerPage />, {
      route: '/solutions/factoring?need=find-financing&country=FR',
      pathPattern: '/solutions/:solutionId',
      lang: 'fr',
    });
    expect(rFinFr.container.querySelector('a[href="/business/financing-requests?wizard=open"]')).toBeTruthy();
    rFinFr.unmount();
  });
});
