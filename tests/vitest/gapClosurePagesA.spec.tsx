import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../../src/context/LanguageContext.tsx';
import {
  WorkspaceProvider,
  useWorkspace,
  type WorkspacePayload,
} from '../../src/context/WorkspaceContext.tsx';
import { WorkflowCurrencyProvider } from '../../src/context/WorkflowCurrencyContext.tsx';
import { GuideProvider } from '../../src/components/guide/GuideContext.tsx';
import { PRESET_SESSIONS, setTestSession } from './helpers/renderWithProviders.tsx';
import {
  buildAdvisoryAssessment,
  buildDefaultAdvisoryNextSteps,
  createDefaultQuestionnaire,
} from '../../src/services/advisoryEngine.ts';
import type {
  AccountType,
  Company,
  DocumentRecord,
  FinancingAdvisoryCase,
  FinancialYearRecord,
  Organization,
  UserRole,
} from '../../src/types/domain.ts';
import { BusinessRequests } from '../../src/pages/business/BusinessRequests.tsx';
import { FinancialDiagnosticPage } from '../../src/pages/business/FinancialDiagnosticPage.tsx';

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
    verificationChecklist: [],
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
    productionOrOperatingRevenue: null,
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
    cashGeneratedFromOperations: 320000,
    workingCapitalChanges: -30000,
    operatingCashFlow: 290000,
    equipmentAcquisitions: 220000,
    otherInvestments: 0,
    investingCashFlow: -180000,
    newLoans: 120000,
    loanRepayments: 150000,
    capitalContributions: 0,
    dividendsPaid: 25000,
    financingCashFlow: -90000,
    openingCashBalance: 130000,
    cfads: 270000,
    annualDebtService: 180000,
    employeeHeadcount: 34,
    ...overrides,
  };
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
  ];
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
    businessPlans: [],
    applications: [],
    applicationParticipations: [],
    products: [],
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
    documents: [],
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
          id: 'doc-uploaded-gap',
          applicationId: 'FIN-NEW-1',
          companyId: 'comp-alpine',
          organizationId: 'org-biz-alpine',
          filename: 'statement.csv',
          mimeType: 'text/csv',
          sizeBytes: 512,
          category: 'Financial',
          reportingPeriod: 'FY 2025',
          currency: 'CHF',
          status: 'uploaded',
          version: 1,
          checksum: 'gap123',
          isDuplicate: false,
          uploadedAt: '2026-03-10T10:00:00.000Z',
          uploadedBy: 'Claire Keller',
          extractedCandidates: [],
        },
      });
    }
    if (url === '/api/applications') {
      return makeJsonResponse({ application: { id: 'FIN-2026-GAP-1' } });
    }
    if (url.startsWith('/api/documents/') && url.endsWith('/sharing')) {
      return makeJsonResponse({ ok: true });
    }
    if (url === '/api/company/verify-registry') {
      return makeJsonResponse({
        verified: true,
        outcome: 'verified',
        registrySource: 'Swiss Zefix (DEMO)',
        registrationIdentifier: 'CHE-104.882.910',
        country: 'Switzerland',
        jurisdictionCode: 'CH',
        message: 'Verified in DEMO mode.',
      });
    }
    if (url.startsWith('/api/company/')) {
      return makeJsonResponse({ company: workspaceRef.current.companies[0] });
    }
    if (url.startsWith('/api/express-diagnostic') || url.startsWith('/api/readiness-passport')) {
      return makeJsonResponse({});
    }
    return makeJsonResponse({ ok: true });
  });
}

const RefreshWorkspaceTrigger: React.FC = () => {
  const { refreshWorkspace } = useWorkspace();
  return (
    <button type="button" data-testid="trigger-refresh" onClick={() => void refreshWorkspace()}>
      Refresh Workspace
    </button>
  );
};

function renderPage(
  route: string,
  pathPattern: string,
  element: React.ReactElement,
  workspace: WorkspacePayload,
  customHandler?: FetchHandler,
  extraNode?: React.ReactNode
) {
  window.localStorage.setItem('gbfp_lang', 'en');
  setTestSession(PRESET_SESSIONS.businessAlpine);
  const workspaceRef = { current: workspace };
  const fetchSpy = installMockFetch(workspaceRef, customHandler);
  const utils = render(
    <MemoryRouter initialEntries={[route]}>
      <LanguageProvider>
        <WorkspaceProvider>
          <WorkflowCurrencyProvider>
            <GuideProvider>
              {extraNode}
              <Routes>
                <Route path={pathPattern} element={element} />
                <Route path="*" element={<div data-testid="fallback-route" />} />
              </Routes>
            </GuideProvider>
          </WorkflowCurrencyProvider>
        </WorkspaceProvider>
      </LanguageProvider>
    </MemoryRouter>
  );
  return { ...utils, workspaceRef, fetchSpy };
}

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe('Gap Closure — BusinessRequests edge branches', () => {
  it('covers zero ownFunds/projectTotalCost, Option C upload with 0 target orgs, and vault doc without sharedWithOrgIds', async () => {
    const unsharedDoc: DocumentRecord = {
      id: 'doc-unshared-gap',
      applicationId: 'GENERAL-VAULT',
      companyId: 'comp-alpine',
      organizationId: 'org-biz-alpine',
      filename: 'Unshared_Balance_Sheet.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 2048,
      category: 'Financial',
      reportingPeriod: 'FY 2025',
      currency: 'CHF',
      status: 'uploaded',
      version: 1,
      checksum: 'unshared1',
      isDuplicate: false,
      uploadedAt: '2026-03-01T10:00:00.000Z',
      uploadedBy: 'Claire Keller',
      extractedCandidates: [],
    };
    let uploadedFormData: FormData | null = null;
    let sharingPayload: Record<string, unknown> | null = null;

    const ws = makeWorkspace({ documents: [unsharedDoc] });
    const { container } = renderPage(
      '/business/financing-requests?wizard=open',
      '/business/financing-requests',
      <BusinessRequests />,
      ws,
      (url, init) => {
        if (url === '/api/documents/upload' && init?.body instanceof FormData) {
          uploadedFormData = init.body;
        }
        if (url === '/api/documents/doc-unshared-gap/sharing' && typeof init?.body === 'string') {
          sharingPayload = JSON.parse(init.body) as Record<string, unknown>;
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      }
    );

    await screen.findByText(/Choose Submission Channel/i);

    // Deselect Helvetia so selectedTargetOrgIds becomes []
    fireEvent.click(screen.getByRole('button', { name: /Helvetia Commercial Bank/i }));
    // Switch to Option C (Open Marketplace)
    fireEvent.click(screen.getByRole('button', { name: /Option C · Open Marketplace/i }));
    // Advance to Step 2
    fireEvent.click(screen.getByRole('button', { name: /3\s*Financing Details/i }));

    await screen.findByText(/Edit project cost, collateral, target date & document/i);

    // Open advanced fields to exercise ownFunds='0' and projectTotalCost='0' (Number('0') || 0)
    fireEvent.click(screen.getByRole('button', { name: /Edit project cost, collateral, target date & document/i }));

    const numberInputs = container.querySelectorAll<HTMLInputElement>('input[type="number"]');
    // Set amount > 0 first, then set Total Project Cost and Own Contribution to '0'
    const amountInput = numberInputs[0];
    fireEvent.change(amountInput, { target: { value: '180000' } });

    const ownContribLabel = screen.getByText(/Own Contribution/i);
    const ownContribInput = ownContribLabel.parentElement?.querySelector('input') as HTMLInputElement;
    fireEvent.change(ownContribInput, { target: { value: '0' } });

    const totalCostLabel = screen.getByText(/Total Project Cost/i);
    const totalCostInput = totalCostLabel.parentElement?.querySelector('input') as HTMLInputElement;
    fireEvent.change(totalCostInput, { target: { value: '0' } });

    // Attach a new financial statement file in Step 2 (so attachFile is truthy while selectedTargetOrgIds is [])
    const attachFileLabel = screen.getByText(/Upload New Financial Statement/i);
    const attachFileInput = attachFileLabel.parentElement?.querySelector('input[type="file"]') as HTMLInputElement;
    const stmtFile = new File(['rev,100'], 'stmt.csv', { type: 'text/csv' });
    fireEvent.change(attachFileInput, { target: { files: [stmtFile] } });

    // Select the unshared vault document via DocumentPickerPanel
    const vaultCheckbox = screen.getByLabelText(/Unshared_Balance_Sheet\.pdf/i);
    fireEvent.click(vaultCheckbox);

    // Submit final request
    fireEvent.click(screen.getByRole('button', { name: /^Submit Request$/i }));

    await waitFor(() => {
      expect(uploadedFormData).not.toBeNull();
      expect(sharingPayload).not.toBeNull();
    });
    expect(uploadedFormData!.get('sharedWithOrgIds')).toBeNull();
    expect(sharingPayload!.sharedWithOrgIds).toEqual([]);
  });

  it('snaps wizard back to Step 0 when company.registryVerified becomes false mid-wizard', async () => {
    const ws = makeWorkspace({ companies: [makeCompany({ registryVerified: true })] });
    const { workspaceRef } = renderPage(
      '/business/financing-requests?wizard=open',
      '/business/financing-requests',
      <BusinessRequests />,
      ws,
      undefined,
      <RefreshWorkspaceTrigger />
    );

    // Starts on Step 1 when verified
    await screen.findByText(/Choose Submission Channel/i);

    // Simulate backend revoking verification status
    workspaceRef.current = makeWorkspace({
      companies: [makeCompany({ registryVerified: false, verificationStatus: 'unverified' })],
    });
    fireEvent.click(screen.getByTestId('trigger-refresh'));

    // Effect L225-226 should reset step back to 0 (Company Identity Verification)
    await screen.findByText(/Company Identity & Eligibility Verification/i);
  });

  it('submits Step 0 verification without attaching a document (verifyDocFile null branch)', async () => {
    let uploadCalled = false;
    let verifyCalled = false;
    const ws = makeWorkspace({
      companies: [makeCompany({ registryVerified: false, verificationStatus: 'unverified' })],
    });
    renderPage(
      '/business/financing-requests?wizard=open',
      '/business/financing-requests',
      <BusinessRequests />,
      ws,
      (url) => {
        if (url === '/api/documents/upload') uploadCalled = true;
        if (url === '/api/company/verify-registry') verifyCalled = true;
        return undefined;
      }
    );

    await screen.findByDisplayValue('Alpine Manufacturing AG');
    fireEvent.click(screen.getByRole('button', { name: /Verify Company Identity \(DEMO\) & Continue/i }));

    await waitFor(() => expect(verifyCalled).toBe(true));
    expect(uploadCalled).toBe(false);
  });

  it('falls back to company.preferredCurrency or empty string on Step 0 file upload when wizard currency is cleared', async () => {
    // Subcase A: company.preferredCurrency = 'CHF', wizard currency cleared to ''
    const uploadedCurrencies: Array<FormDataEntryValue | null> = [];
    const wsA = makeWorkspace({ companies: [makeCompany({ registryVerified: true, preferredCurrency: 'CHF' })] });
    const viewA = renderPage(
      '/business/financing-requests?wizard=open',
      '/business/financing-requests',
      <BusinessRequests />,
      wsA,
      (url, init) => {
        if (url === '/api/documents/upload' && init?.body instanceof FormData) {
          uploadedCurrencies.push(init.body.get('currency'));
        }
        return undefined;
      }
    );

    await screen.findByText(/Choose Submission Channel/i);
    fireEvent.click(screen.getByRole('button', { name: /3\s*Financing Details/i }));
    const curSelectA = await screen.findByLabelText(/Select your currency/i);
    fireEvent.change(curSelectA, { target: { value: '' } });

    // Return to Step 0 via Identity Verified · Edit
    fireEvent.click(screen.getByRole('button', { name: /Identity Verified/i }));
    const fileInputA = viewA.container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInputA, { target: { files: [new File(['uid'], 'zefix.pdf', { type: 'application/pdf' })] } });
    fireEvent.click(screen.getByRole('button', { name: /Verify Company Identity \(DEMO\) & Continue/i }));

    await waitFor(() => expect(uploadedCurrencies.length).toBe(1));
    expect(uploadedCurrencies[0]).toBe('CHF');
    viewA.unmount();

    // Subcase B: company.preferredCurrency = '', wizard currency cleared to ''
    const wsB = makeWorkspace({ companies: [makeCompany({ registryVerified: true, preferredCurrency: '' })] });
    const viewB = renderPage(
      '/business/financing-requests?wizard=open',
      '/business/financing-requests',
      <BusinessRequests />,
      wsB,
      (url, init) => {
        if (url === '/api/documents/upload' && init?.body instanceof FormData) {
          uploadedCurrencies.push(init.body.get('currency'));
        }
        return undefined;
      }
    );

    await screen.findByText(/Choose Submission Channel/i);
    fireEvent.click(screen.getByRole('button', { name: /3\s*Financing Details/i }));
    const curSelectB = await screen.findByLabelText(/Select your currency/i);
    fireEvent.change(curSelectB, { target: { value: '' } });

    fireEvent.click(screen.getByRole('button', { name: /Identity Verified/i }));
    const fileInputB = viewB.container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInputB, { target: { files: [new File(['uid'], 'zefix2.pdf', { type: 'application/pdf' })] } });
    fireEvent.click(screen.getByRole('button', { name: /Verify Company Identity \(DEMO\) & Continue/i }));

    await waitFor(() => expect(uploadedCurrencies.length).toBe(2));
    expect(uploadedCurrencies[1]).toBe('');
  });

  it('handles taxonomy without timing, unknown product preset, minimal advisory without jurisdiction/guarantees, and missing edit draft', async () => {
    const q = createDefaultQuestionnaire({
      companyName: 'Alpine Manufacturing AG',
      jurisdictionCode: '',
      availableGuarantees: '',
      requiredAmount: 0,
      currency: '',
      desiredDurationMonths: 0,
      projectSummary: '',
    });
    const minimalAdvisory: FinancingAdvisoryCase = {
      id: 'adv-minimal-gap',
      organizationId: 'org-biz-alpine',
      companyId: 'comp-alpine',
      status: 'assessment_ready',
      advisorStatus: 'not_requested',
      questionnaire: q,
      assessment: buildAdvisoryAssessment(q, null),
      recommendations: [],
      nextSteps: buildDefaultAdvisoryNextSteps(false),
      documentRequests: [],
      communications: [],
      createdAt: '2026-03-01T10:00:00.000Z',
      updatedAt: '2026-03-01T10:00:00.000Z',
    };

    // 1. taxonomyId with no timingParam (hits L249 false) + minimal advisory (hits L299/L315 false)
    const v1 = renderPage(
      '/business/financing-requests?wizard=open&taxonomyId=revolving-credit-line&advisoryId=adv-minimal-gap',
      '/business/financing-requests',
      <BusinessRequests />,
      makeWorkspace({ advisoryCases: [minimalAdvisory] })
    );
    await screen.findByText(/Selected financing mechanism:/i);
    v1.unmount();

    // 2. unknown product preset without taxonomyId (hits L284 false)
    const v2 = renderPage(
      '/business/financing-requests?wizard=open&product=custom-special',
      '/business/financing-requests',
      <BusinessRequests />,
      makeWorkspace()
    );
    await screen.findByText(/Choose Submission Channel/i);
    v2.unmount();

    // 3. edit param referencing non-existent draft (hits L340 false)
    const v3 = renderPage(
      '/business/financing-requests?edit=non-existent-draft-999',
      '/business/financing-requests',
      <BusinessRequests />,
      makeWorkspace()
    );
    await screen.findByText(/Financing Requests/i);
    v3.unmount();
  });
});

describe('Gap Closure — FinancialDiagnosticPage edge branches', () => {
  it('handles unmatched ?statementId=, out-of-range ?year=1800, unmappable extracted fieldKey, duplicate custom year, and empty companyYears', async () => {
    // 1. Unmatched ?statementId= (hits L244 false)
    const v1 = renderPage(
      '/business/diagnostic?statementId=fy-does-not-exist',
      '/business/diagnostic',
      <FinancialDiagnosticPage />,
      makeWorkspace()
    );
    await screen.findByText(/Financial Diagnostic — FY 2025/i);
    v1.unmount();

    // 2. Out-of-range ?year=1800 (hits L250 false)
    const v2 = renderPage(
      '/business/diagnostic?year=1800',
      '/business/diagnostic',
      <FinancialDiagnosticPage />,
      makeWorkspace()
    );
    await screen.findByText(/Financial Diagnostic — FY 2025/i);
    v2.unmount();

    // 3. Upload & extract candidate with fieldKey='other' (hits L523 false) + add duplicate custom year 2025 (hits L634 false)
    const v3 = renderPage(
      '/business/diagnostic?mode=upload',
      '/business/diagnostic',
      <FinancialDiagnosticPage />,
      makeWorkspace(),
      (url) => {
        if (url.endsWith('/extract')) {
          return makeJsonResponse({
            candidates: [
              {
                id: 'cand-other-1',
                fieldKey: 'other',
                label: 'Audit Footnote Memo',
                value: 45000,
                currency: 'CHF',
                sourceLocation: 'Note 12',
                confidence: 0.72,
              },
            ],
            balanceSheetCheckNote: 'Checked note.',
          });
        }
        return undefined;
      }
    );

    await screen.findByText(/Upload Financial Statements for Extraction/i);
    const fileInput = v3.container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [new File(['memo,45000'], 'memo.csv', { type: 'text/csv' })] } });
    fireEvent.click(screen.getByRole('button', { name: /Upload & Extract Figures/i }));

    await screen.findByText(/Audit Footnote Memo/i);
    fireEvent.click(screen.getByRole('button', { name: /Apply Verified Figures to FY 2025 Draft/i }));
    await screen.findByText(/No mappable numeric fields were selected/i);

    // Add duplicate custom year 2025 (already in companyYears -> hits L634 false)
    fireEvent.click(screen.getByRole('button', { name: /Add another year/i }));
    const yearInput = screen.getByDisplayValue('2027') as HTMLInputElement;
    fireEvent.change(yearInput, { target: { value: '2025' } });
    fireEvent.click(screen.getByRole('button', { name: /^Add$/i }));
    await screen.findByText(/Financial Diagnostic — FY 2025/i);
    v3.unmount();

    // 4. Empty companyYears initial state (verifies disabled prior-year import card)
    const v4 = renderPage(
      '/business/diagnostic',
      '/business/diagnostic',
      <FinancialDiagnosticPage />,
      makeWorkspace({ financialYears: [] })
    );
    const importCardBtn = await screen.findByRole('button', { name: /3\. Import a previous year/i });
    expect(importCardBtn).toBeDisabled();
    expect(screen.getByText(/Available once at least one prior year has been saved/i)).toBeInTheDocument();
    v4.unmount();
  });
});
