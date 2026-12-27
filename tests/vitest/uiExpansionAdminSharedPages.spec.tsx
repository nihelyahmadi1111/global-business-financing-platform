import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { LanguageProvider } from '../../src/context/LanguageContext.tsx';
import {
  WorkspaceProvider,
  type DemoSession,
  type WorkspacePayload,
} from '../../src/context/WorkspaceContext.tsx';
import { WorkflowCurrencyProvider, useWorkflowCurrency } from '../../src/context/WorkflowCurrencyContext.tsx';
import { FINANCING_TAXONOMY_ITEMS } from '../../src/config/financingTaxonomy.ts';
import { GuideProvider } from '../../src/components/guide/GuideContext.tsx';
import { GuidedQuestionnaire } from '../../src/components/guide/GuidedQuestionnaire.tsx';
import { PRESET_SESSIONS, setTestSession } from './helpers/renderWithProviders.tsx';
import { createInitialSeedDatabase } from '../../src/data/seedData.ts';
import { DEFAULT_GUARANTEE_CONFIG } from '../../src/data/guaranteesCatalogueSeed.ts';
import {
  EXPANSION_COUNTRIES,
  EXPANSION_INDUSTRIES,
  EXPANSION_REGIONS,
  INVESTMENT_OBJECTIVES,
} from '../../src/data/expansionCountriesAndIndustries.ts';
import {
  DIRECTORY_BANKS,
  INVESTMENT_CONTACTS,
  INVESTMENT_INCENTIVES,
  INVESTMENT_RULES,
  OFFICIAL_SOURCES_CATALOG,
} from '../../src/data/expansionRulesTaxesAndDirectories.ts';
import { DEFAULT_SCORING_WEIGHTS } from '../../src/services/expansionEngine.ts';
import type { ExpansionCatalogData } from '../../src/components/expansion/ExpansionShell.tsx';
import type {
  AccountType,
  DocumentRecord,
  FinancingProduct,
  UserRole,
} from '../../src/types/domain.ts';
import type { InvestmentProject } from '../../src/types/expansion.ts';

// 6 Global Expansion Intelligence Pages
import { BankDirectoryPage } from '../../src/pages/expansion/BankDirectoryPage.tsx';
import { CompareCountriesPage } from '../../src/pages/expansion/CompareCountriesPage.tsx';
import { CountryGuidePage } from '../../src/pages/expansion/CountryGuidePage.tsx';
import { FindCountryPage } from '../../src/pages/expansion/FindCountryPage.tsx';
import { InvestmentContactsPage } from '../../src/pages/expansion/InvestmentContactsPage.tsx';
import { MyInvestmentProjectsPage } from '../../src/pages/expansion/MyInvestmentProjectsPage.tsx';

// 2 Platform Governance Admin Pages
import { AdminDashboard } from '../../src/pages/admin/AdminDashboard.tsx';
import { MethodologyAdminPage } from '../../src/pages/admin/MethodologyAdminPage.tsx';

// 5 Shared Workspace Pages
import { AuditLogPage } from '../../src/pages/shared/AuditLogPage.tsx';
import { DocumentCentrePage } from '../../src/pages/shared/DocumentCentrePage.tsx';
import { MessagesPage } from '../../src/pages/shared/MessagesPage.tsx';
import { NotificationsPage } from '../../src/pages/shared/NotificationsPage.tsx';
import { SettingsPage } from '../../src/pages/shared/SettingsPage.tsx';

// ===========================================================================
// Shared Test Harness, Seeded Workspace Builder & Controlled Fetch Mock
// ===========================================================================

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

function makeDefaultCatalog(overrides: Partial<ExpansionCatalogData> = {}): ExpansionCatalogData {
  return {
    countries: EXPANSION_COUNTRIES,
    regions: EXPANSION_REGIONS,
    industries: EXPANSION_INDUSTRIES,
    objectives: INVESTMENT_OBJECTIVES,
    rules: INVESTMENT_RULES,
    incentives: INVESTMENT_INCENTIVES,
    banks: DIRECTORY_BANKS,
    contacts: INVESTMENT_CONTACTS,
    sources: OFFICIAL_SOURCES_CATALOG,
    defaultWeights: DEFAULT_SCORING_WEIGHTS,
    ...overrides,
  };
}

function makeSeedWorkspace(
  actorOverride?: Partial<WorkspacePayload['actor']>,
  overrides: Partial<WorkspacePayload> = {}
): WorkspacePayload {
  const seed = createInitialSeedDatabase();
  const defaultActor: WorkspacePayload['actor'] = {
    userId: 'usr-biz-alpine',
    userName: 'Claire Keller',
    organizationId: 'org-biz-alpine',
    accountType: 'business' as AccountType,
    role: 'business_owner' as UserRole,
    ...actorOverride,
  };
  return {
    actor: defaultActor,
    users: seed.users,
    organizations: seed.organizations,
    memberships: seed.memberships,
    collaboratorAuthorizations: seed.collaboratorAuthorizations,
    companies: seed.companies,
    classificationRules: seed.classificationRules,
    classificationHistory: seed.classificationHistory,
    financialYears: seed.financialYears,
    strategicDiagnostics: seed.strategicDiagnostics,
    businessPlans: seed.businessPlans,
    applications: seed.applications,
    applicationParticipations: seed.applicationParticipations,
    products: seed.products,
    accessRequests: seed.accessRequests,
    accessGrants: seed.accessGrants,
    decisions: seed.decisions,
    offers: seed.offers,
    loans: seed.loans,
    investments: seed.investments,
    investmentInterests: seed.investmentInterests,
    investmentCommitments: seed.investmentCommitments,
    financialStatements: seed.financialStatements,
    financialMetrics: seed.financialMetrics,
    existingLoans: seed.existingLoans,
    projections: seed.projections,
    sourcesUses: seed.sourcesUses,
    collaterals: seed.collaterals,
    documents: seed.documents,
    documentRequirementRules: seed.documentRequirementRules,
    validationEvents: seed.validationEvents,
    lenderInternalNotes: seed.lenderInternalNotes,
    contactInquiries: seed.contactInquiries,
    auditLogs: seed.auditLogs,
    featureSnapshots: seed.featureSnapshots,
    modelVersions: seed.modelVersions,
    predictions: seed.predictions,
    riskMethodologyProfiles: seed.riskMethodologyProfiles,
    riskEvaluations: seed.riskEvaluations,
    creditBureauReports: seed.creditBureauReports,
    portfolioAlerts: seed.portfolioAlerts,
    messages: seed.messages,
    notifications: seed.notifications,
    currencies: seed.currencies,
    jurisdictions: seed.jurisdictions,
    earlyWarningThresholds: seed.earlyWarningThresholds,
    investmentProjects: seed.investmentProjects ?? [],
    expansionEnquiries: seed.expansionEnquiries ?? [],
    expansionOverrides: seed.expansionOverrides ?? {},
    guaranteeApplications: seed.guaranteeApplications ?? [],
    guaranteeApplicationDocuments: seed.guaranteeApplicationDocuments ?? [],
    guaranteeApplicationEvents: seed.guaranteeApplicationEvents ?? [],
    bankGuaranteeReviews: seed.bankGuaranteeReviews ?? [],
    eligibilityAssessments: seed.eligibilityAssessments ?? [],
    guaranteeConfig: seed.guaranteeConfig ?? DEFAULT_GUARANTEE_CONFIG,
    advisoryCases: seed.advisoryCases ?? [],
    ...overrides,
  };
}

type FetchHandler = (url: string, init?: RequestInit) => Response | Promise<Response | undefined> | undefined;

function installMockFetch(
  workspaceRef: { current: WorkspacePayload },
  catalogRef: { current: ExpansionCatalogData },
  customHandler?: FetchHandler
) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;

    if (customHandler) {
      const custom = await customHandler(url, init);
      if (custom) return custom;
    }

    if (url === '/api/expansion/catalog') {
      return makeJsonResponse(catalogRef.current);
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
    if (url === '/api/documents/upload') {
      return makeJsonResponse({
        document: {
          id: 'doc-new-upload',
          applicationId: 'GENERAL-VAULT',
          companyId: 'comp-alpine',
          organizationId: 'org-biz-alpine',
          filename: 'balance-sheet.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 2048,
          category: 'Financial',
          reportingPeriod: 'FY 2025',
          currency: 'CHF',
          status: 'uploaded',
          version: 1,
          checksum: 'chk-1',
          isDuplicate: false,
          uploadedAt: '2026-11-20T10:00:00Z',
          uploadedBy: 'Claire Keller',
          extractedCandidates: [],
        } as DocumentRecord,
      });
    }
    if (url.includes('/download')) {
      return new Response(new Blob(['file-bytes'], { type: 'application/pdf' }), { status: 200 });
    }
    if (url.includes('/preview')) {
      return makeJsonResponse({
        document: workspaceRef.current.documents[0],
        previewText: 'Sample PDF preview content line 1\nLine 2',
      });
    }
    return makeJsonResponse({ ok: true });
  });
}

async function renderPage(
  ui: React.ReactElement,
  options: {
    route?: string;
    pathPattern?: string;
    session?: DemoSession | null;
    lang?: 'en' | 'fr';
    workspace?: WorkspacePayload;
    catalog?: ExpansionCatalogData;
    fetchHandler?: FetchHandler;
    waitForCatalog?: boolean;
  } = {}
) {
  const {
    route = '/',
    pathPattern = '*',
    session = PRESET_SESSIONS.businessAlpine,
    lang = 'en',
    workspace = makeSeedWorkspace(),
    catalog = makeDefaultCatalog(),
    fetchHandler,
    waitForCatalog = false,
  } = options;

  const workspaceRef = { current: workspace };
  const catalogRef = { current: catalog };
  const fetchSpy = installMockFetch(workspaceRef, catalogRef, fetchHandler);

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
  } else {
    await waitFor(() => {
      const metaCalls = fetchSpy.mock.calls.filter(([inp]) => {
        const u = typeof inp === 'string' ? inp : inp instanceof URL ? inp.href : inp.url;
        return u.includes('/api/public/meta');
      });
      expect(metaCalls.length).toBeGreaterThan(0);
    });
  }

  if (waitForCatalog) {
    await waitFor(() => {
      const catCalls = fetchSpy.mock.calls.filter(([inp]) => {
        const u = typeof inp === 'string' ? inp : inp instanceof URL ? inp.href : inp.url;
        return u.includes('/api/expansion/catalog');
      });
      expect(catCalls.length).toBeGreaterThan(0);
    });
  }

  // Let initial microtask state updates commit cleanly
  await act(async () => {
    await new Promise((r) => setTimeout(r, 15));
  });

  return { ...utils, workspaceRef, catalogRef, fetchSpy };
}

afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
  window.sessionStorage.clear();
});

// ===========================================================================
// 1. BankDirectoryPage
// ===========================================================================
describe('BankDirectoryPage', () => {
  it('filters by country, bank type, sector, company size, financing type, search (name/regulator/code), empty state + reset', async () => {
    const customCatalog = makeDefaultCatalog({
      banks: [
        {
          ...DIRECTORY_BANKS[0],
          id: 'bank-single-word',
          institutionName: 'UBS',
          countryCode: 'CH',
          institutionType: 'Commercial Bank',
          regulatorName: 'FINMA',
          relevantSectors: 'Cross-sector corporate banking',
          supportedCompanySizes: ['small', 'medium', 'large'],
          financingTypesSupported: ['Verify directly on official institution website'],
        },
        {
          ...DIRECTORY_BANKS[1],
          id: 'bank-multi-word',
          institutionName: 'BNP Paribas (Corporate)',
          countryCode: 'FR',
          institutionType: 'Development Bank',
          regulatorName: 'ACPR',
          relevantSectors: 'Healthcare & Pharmaceuticals',
          supportedCompanySizes: ['medium', 'large'],
          financingTypesSupported: ['Corporate term loans'],
        },
        {
          ...DIRECTORY_BANKS[2],
          id: 'bank-unknown-country',
          institutionName: 'Nordic Export Credit',
          countryCode: 'ZZ' as unknown as 'CH',
          institutionType: 'SME Financing Institution',
          regulatorName: 'NordicFSA',
          relevantSectors: 'Agriculture',
          supportedCompanySizes: ['small'],
          financingTypesSupported: ['Verify directly on official institution website'],
        },
      ],
    });

    await renderPage(<BankDirectoryPage />, {
      route: '/expansion/banks?country=CH',
      pathPattern: '/expansion/banks',
      catalog: customCatalog,
      waitForCatalog: true,
    });

    expect(await screen.findByText(/International Banking Directory/i)).toBeInTheDocument();
    // Initial country=CH filter shows UBS only (single-word monogram UB)
    expect(screen.getByText('UB')).toBeInTheDocument();
    expect(screen.queryByText('BNP Paribas (Corporate)')).not.toBeInTheDocument();

    // Switch country to ALL -> shows all 3 including unknown country fallback 'ZZ' and multi-word monogram 'BP'
    const countrySelect = screen.getByLabelText(/Filter by country/i);
    fireEvent.change(countrySelect, { target: { value: 'ALL' } });
    expect(screen.getByText('BP')).toBeInTheDocument();
    expect(screen.getByText(/ZZ · SME Financing Institution/)).toBeInTheDocument();

    // Filter by bank type
    const bankTypeSelect = screen.getByLabelText(/Filter by bank type/i);
    fireEvent.change(bankTypeSelect, { target: { value: 'Development Bank' } });
    expect(screen.getByText('BNP Paribas (Corporate)')).toBeInTheDocument();
    expect(screen.queryByText('UBS')).not.toBeInTheDocument();
    fireEvent.change(bankTypeSelect, { target: { value: 'ALL' } });

    // Filter by company size
    const sizeSelect = screen.getByLabelText(/Filter by company size/i);
    fireEvent.change(sizeSelect, { target: { value: 'small' } });
    expect(screen.queryByText('BNP Paribas (Corporate)')).not.toBeInTheDocument();
    expect(screen.getByText('UBS')).toBeInTheDocument();
    fireEvent.change(sizeSelect, { target: { value: 'ALL' } });

    // Filter by financing type ('Verify directly' excludes BNP Paribas)
    const finSelect = screen.getByLabelText(/Financing Filter/i);
    fireEvent.change(finSelect, { target: { value: 'Verify directly' } });
    expect(screen.getByText('UBS')).toBeInTheDocument();
    expect(screen.queryByText('BNP Paribas (Corporate)')).not.toBeInTheDocument();
    fireEvent.change(finSelect, { target: { value: 'ALL' } });

    // Filter by industry (keeps Healthcare + Cross-sector, excludes Agriculture)
    const indSelect = screen.getByLabelText(/Filter by industry/i);
    fireEvent.change(indSelect, { target: { value: 'Healthcare & Pharmaceuticals' } });
    expect(screen.getByText('UBS')).toBeInTheDocument();
    expect(screen.getByText('BNP Paribas (Corporate)')).toBeInTheDocument();
    expect(screen.queryByText('Nordic Export Credit')).not.toBeInTheDocument();
    fireEvent.change(indSelect, { target: { value: 'ALL' } });

    // Search by regulator, country code, and non-matching -> empty state
    const searchInput = screen.getByPlaceholderText(/Search bank name or regulator/i);
    fireEvent.change(searchInput, { target: { value: 'ACPR' } });
    expect(screen.getByText('BNP Paribas (Corporate)')).toBeInTheDocument();
    fireEvent.change(searchInput, { target: { value: 'zz' } });
    expect(screen.getByText('Nordic Export Credit')).toBeInTheDocument();
    fireEvent.change(searchInput, { target: { value: 'no-such-bank-999' } });
    expect(screen.getByText(/No candidate banks match your current filters/i)).toBeInTheDocument();

    // Reset Filters button restores all
    fireEvent.click(screen.getByRole('button', { name: /Reset Filters/i }));
    expect(screen.getByText('UBS')).toBeInTheDocument();
    expect(screen.getByText('BNP Paribas (Corporate)')).toBeInTheDocument();
  });

  it('renders unauthenticated French directory without country param', async () => {
    await renderPage(<BankDirectoryPage />, {
      route: '/expansion/banks',
      pathPattern: '/expansion/banks',
      session: null,
      lang: 'fr',
      waitForCatalog: true,
    });
    expect(await screen.findByText(/Annuaire bancaire international/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 2. CompareCountriesPage
// ===========================================================================
describe('CompareCountriesPage', () => {
  it('toggles countries (min 2, max 4), changes industry, saves comparison project when authenticated, and handles missing rules fallback', async () => {
    const postCalls: unknown[] = [];
    const customCatalog = makeDefaultCatalog({ rules: [] });

    await renderPage(<CompareCountriesPage />, {
      route: '/expansion/compare?countries=CH&industry=technology',
      pathPattern: '/expansion/compare',
      catalog: customCatalog,
      waitForCatalog: true,
      fetchHandler: (url, init) => {
        if (url === '/api/expansion/projects' && init?.method === 'POST') {
          postCalls.push(JSON.parse(String(init.body)));
          return makeJsonResponse({ project: { id: 'proj-cmp-1' } });
        }
        return undefined;
      },
    });

    // Only 1 country in query -> falls back to ['CH', 'NL', 'FR'] (3/4 active)
    expect(await screen.findByText(/Select 2 to 4 Countries \(3\/4 active\)/i)).toBeInTheDocument();
    // Missing rules triggers fallback text
    expect(screen.getAllByText(/Check national FDI framework/i).length).toBeGreaterThan(0);

    // Add 4th country (Ireland)
    fireEvent.click(screen.getByRole('button', { name: /Ireland/i }));
    expect(screen.getByText(/Select 2 to 4 Countries \(4\/4 active\)/i)).toBeInTheDocument();

    // Attempt adding 5th country (Denmark) -> info toast, stays 4/4
    fireEvent.click(screen.getByRole('button', { name: /Denmark/i }));
    expect(screen.getByText(/Maximum of four countries can be compared at once/i)).toBeInTheDocument();

    // Remove down to 2 countries
    fireEvent.click(screen.getByRole('button', { name: /Ireland/i }));
    fireEvent.click(screen.getByRole('button', { name: /France/i }));
    expect(screen.getByText(/Select 2 to 4 Countries \(2\/4 active\)/i)).toBeInTheDocument();

    // Attempt removing below 2 -> info toast
    fireEvent.click(screen.getByRole('button', { name: /Netherlands/i }));
    expect(screen.getByText(/Select at least two countries to compare/i)).toBeInTheDocument();

    // Change target industry
    const industrySelect = screen.getByLabelText(/Target Industry/i);
    fireEvent.change(industrySelect, { target: { value: 'manufacturing' } });

    // Save comparison project
    fireEvent.click(screen.getByRole('button', { name: /Save Comparison to My Projects/i }));
    await waitFor(() => {
      expect(postCalls.length).toBe(1);
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/expansion/projects?highlight=proj-cmp-1');
    });
  });

  it('redirects unauthenticated visitor to /auth/sign-in on save and falls back cleanly for unknown industry in FR', async () => {
    await renderPage(<CompareCountriesPage />, {
      route: '/expansion/compare?countries=CH,NL,FR,IE&industry=unknown_ind',
      pathPattern: '/expansion/compare',
      session: null,
      lang: 'fr',
      waitForCatalog: true,
    });

    expect(await screen.findByText(/Comparer les pays de destination/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Enregistrer dans Mes projets/i }));
    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/auth/sign-in');
    });
  });

  it('handles authenticated save with unknown industry fallback (industryId)', async () => {
    const postCalls: Record<string, unknown>[] = [];
    const wsNoCompany = makeSeedWorkspace(undefined, { companies: [] });
    await renderPage(<CompareCountriesPage />, {
      route: '/expansion/compare?countries=CH,NL&industry=custom_sector',
      pathPattern: '/expansion/compare',
      workspace: wsNoCompany,
      waitForCatalog: true,
      fetchHandler: (url, init) => {
        if (url === '/api/expansion/projects' && init?.method === 'POST') {
          postCalls.push(JSON.parse(String(init.body)));
          return makeJsonResponse({ project: { id: 'proj-cmp-2' } });
        }
        return undefined;
      },
    });

    fireEvent.click(screen.getByRole('button', { name: /Save Comparison to My Projects/i }));
    await waitFor(() => {
      expect(postCalls.length).toBe(1);
      expect(String(postCalls[0].title)).toContain('custom_sector');
    });
  });

  it('uses default countries and default industry when query parameters are omitted', async () => {
    await renderPage(<CompareCountriesPage />, {
      route: '/expansion/compare',
      pathPattern: '/expansion/compare',
      waitForCatalog: true,
    });
    expect(await screen.findByText(/Select 2 to 4 Countries \(4\/4 active\)/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 3. CountryGuidePage
// ===========================================================================
describe('CountryGuidePage', () => {
  it('navigates all 9 sections, switches country & industry, toggles formation steps & document checks backed by matching project, and saves cost snapshot', async () => {
    const putCalls: Array<{ url: string; body: Record<string, unknown> }> = [];
    await renderPage(<CountryGuidePage />, {
      route: '/expansion/guides?country=NL&industry=healthcare&section=overview',
      pathPattern: '/expansion/guides',
      waitForCatalog: true,
      fetchHandler: (url, init) => {
        if (url.startsWith('/api/expansion/projects/') && init?.method === 'PUT') {
          putCalls.push({ url, body: JSON.parse(String(init.body)) });
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    // Section A: Overview
    expect(await screen.findByText(/Macro Profile & Market Access/i)).toBeInTheDocument();

    // Section B: Industry
    fireEvent.click(screen.getByRole('button', { name: /B\. Industry Intelligence/i }));
    expect(screen.getByText(/Ecosystem Strength Index/i)).toBeInTheDocument();

    // Section C: Laws
    fireEvent.click(screen.getByRole('button', { name: /C\. Investment Laws/i }));
    expect(screen.getByText(/General Investment & FDI Rules/i)).toBeInTheDocument();

    // Section D: Formation — toggle an already checked step OFF and an unchecked step ON + change legal structure
    fireEvent.click(screen.getByRole('button', { name: /D\. Company Formation/i }));
    expect(screen.getByText(/Step-by-Step Company Formation/i)).toBeInTheDocument();
    const step1Btn = screen.getByLabelText(/Mark step 1 complete/i);
    fireEvent.click(step1Btn); // removes step 1 (already completed in NL seed project)
    const step4Btn = screen.getByLabelText(/Mark step 4 complete/i);
    fireEvent.click(step4Btn); // adds step 4
    await waitFor(() => expect(putCalls.length).toBeGreaterThanOrEqual(2));

    const legalStructSelect = screen.getByLabelText(/Legal Structure/i);
    const legalOpts = within(legalStructSelect).getAllByRole('option');
    if (legalOpts.length > 1) {
      fireEvent.change(legalStructSelect, { target: { value: (legalOpts[1] as HTMLOptionElement).value } });
    }

    // Section E: Documents — toggle doc check OFF & ON, switch ownership to domestic & toggle regulated checkbox
    fireEvent.click(screen.getByRole('button', { name: /E\. Document Checklist/i }));
    expect(screen.getByText(/Country-Adapted Document Requirements/i)).toBeInTheDocument();
    const docToggles = screen.getAllByRole('button', { name: /^Toggle /i });
    fireEvent.click(docToggles[0]);
    fireEvent.click(docToggles[docToggles.length - 1]);
    await waitFor(() => expect(putCalls.length).toBeGreaterThanOrEqual(4));

    // Change legal structure in Documents tab, switch to domestic (hides Foreign Company Documents), uncheck regulated
    const docStructSelect = screen.getByLabelText(/Legal Structure/i);
    fireEvent.change(docStructSelect, { target: { value: (within(docStructSelect).getAllByRole('option')[0] as HTMLOptionElement).value } });
    fireEvent.change(screen.getByLabelText(/Shareholder Ownership/i), { target: { value: 'domestic' } });
    expect(screen.queryByText(/Foreign Company Documents/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/Regulated Sector Activity/i));

    // Section F: Taxation
    fireEvent.click(screen.getByRole('button', { name: /F\. Taxation & Estimator/i }));
    expect(screen.getByText(/Categorised Tax Framework/i)).toBeInTheDocument();

    // Section G: Incentives & Cost Estimator -> select currency & save cost snapshot to project
    fireEvent.click(screen.getByRole('button', { name: /G\. Incentives & Costs/i }));
    expect(screen.getByText(/Investment Establishment Cost Estimator/i)).toBeInTheDocument();
    const costCurrencySelect = document.getElementById('cost-est-currency-NL') as HTMLSelectElement;
    fireEvent.change(costCurrencySelect, { target: { value: 'EUR' } });
    const saveEstBtn = await screen.findByRole('button', { name: /Save Estimate to Project/i });
    fireEvent.click(saveEstBtn);
    await waitFor(() => {
      expect(putCalls.some((c) => Boolean(c.body.costEstimateSnapshot))).toBe(true);
    });

    // Section H: Banks
    fireEvent.click(screen.getByRole('button', { name: /H\. Banks/i }));
    expect(screen.getByText(/Banking Institutions Operating in Netherlands/i)).toBeInTheDocument();

    // Section I: Contacts
    fireEvent.click(screen.getByRole('button', { name: /I\. Contacts & Agencies/i }));
    expect(screen.getByText(/Investment Contacts & Business Support Agencies/i)).toBeInTheDocument();

    // Switch Country & Industry dropdowns in context bar (triggers legalStructure reset effect)
    fireEvent.change(screen.getByLabelText(/^Country:/i), { target: { value: 'FR' } });
    fireEvent.change(screen.getByLabelText(/^Industry:/i), { target: { value: 'technology' } });
    expect(screen.getByText(/France — Technology, AI & Software/i)).toBeInTheDocument();
  });

  it('handles invalid query params, unauthenticated local checklist toggling, fallback project, and French labels', async () => {
    await renderPage(<CountryGuidePage defaultSection="formation" />, {
      route: '/expansion/formation?country=INVALID&industry=INVALID',
      pathPattern: '/expansion/formation',
      session: null,
      lang: 'fr',
      waitForCatalog: true,
    });

    // Falls back to Switzerland (CH) & Healthcare in French
    expect(await screen.findByText(/Création d’entreprise étape par étape — Switzerland/i)).toBeInTheDocument();

    // Local formation step toggle ON and OFF (no matchingProject)
    const step1 = screen.getByLabelText(/Marquer l’étape 1 comme terminée/i);
    fireEvent.click(step1);
    fireEvent.click(step1);

    // Switch to Documents tab in FR to hit DOC_CATEGORY_LABELS_FR & DOC_LEVEL_LABELS_FR + local doc toggle ON & OFF
    fireEvent.click(screen.getByRole('button', { name: /E\. Liste des documents/i }));
    expect(screen.getByText(/Documents de l’entreprise/i)).toBeInTheDocument();
    const docButtons = screen.getAllByRole('button', { name: /^Toggle /i });
    fireEvent.click(docButtons[0]);
    fireEvent.click(docButtons[0]);

    // Switch to Incentives tab when unauthenticated (no Save Estimate button)
    fireEvent.click(screen.getByRole('button', { name: /G\. Aides & Coûts/i }));
    expect(screen.queryByRole('button', { name: /Enregistrer dans le projet/i })).not.toBeInTheDocument();
  });

  it('uses default country/industry when params omitted and falls back gracefully when catalog shrinks or has empty legalStructures', async () => {
    const { unmount } = await renderPage(<CountryGuidePage />, {
      route: '/expansion/guides',
      pathPattern: '/expansion/guides',
      waitForCatalog: true,
    });
    expect(await screen.findByText(/Switzerland — Healthcare & Pharmaceuticals/i)).toBeInTheDocument();
    unmount();

    const shrunkCatalog = makeDefaultCatalog({
      countries: [{ ...EXPANSION_COUNTRIES[0], code: 'CH', legalStructures: [] }],
      industries: [EXPANSION_INDUSTRIES[0]], // healthcare only
    });
    await renderPage(<CountryGuidePage />, {
      route: '/expansion/guides?country=NL&industry=technology',
      pathPattern: '/expansion/guides',
      catalog: shrunkCatalog,
      waitForCatalog: true,
    });
    expect(await screen.findByText(/Switzerland — Healthcare & Pharmaceuticals/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 4. FindCountryPage
// ===========================================================================
describe('FindCountryPage', () => {
  it('completes 5-step wizard, edits all inputs, weights, compare selection (0..4+max), and saves project when authenticated', async () => {
    const postCalls: Record<string, unknown>[] = [];
    const customCatalog = makeDefaultCatalog({
      industries: [
        ...EXPANSION_INDUSTRIES,
        {
          id: 'space_tech' as unknown as 'technology',
          name: 'Space & Orbital Systems',
          description: 'Satellite payloads',
          subSectors: [],
          typicalCapitalIntensity: 'High',
          commonlyRegulated: false,
        },
      ],
      incentives: [], // hits fallback 'See Incentives Guide'
    });
    const baseWs = makeSeedWorkspace();
    const wsMultiFy = makeSeedWorkspace(undefined, {
      companies: [
        { ...baseWs.companies[0], annualTurnover: undefined },
      ],
      financialYears: [
        ...baseWs.financialYears,
        { ...baseWs.financialYears[0], id: 'fy-comp0-2023', companyId: baseWs.companies[0].id, fiscalYear: 2023, revenue: 1800000 },
        { ...baseWs.financialYears[0], id: 'fy-comp0-2025', companyId: baseWs.companies[0].id, fiscalYear: 2025, revenue: 2600000 },
      ],
    });

    await renderPage(<FindCountryPage />, {
      route: '/expansion/find-country',
      pathPattern: '/expansion/find-country',
      workspace: wsMultiFy,
      catalog: customCatalog,
      waitForCatalog: true,
      fetchHandler: (url, init) => {
        if (url === '/api/expansion/projects' && init?.method === 'POST') {
          postCalls.push(JSON.parse(String(init.body)));
          return makeJsonResponse({ project: { id: 'proj-fc-1' } });
        }
        return undefined;
      },
    });

    // Step 1 pre-filled from Alpine Manufacturing AG
    expect(await screen.findByText(/Step 1 — Understand Your Company/i)).toBeInTheDocument();
    expect(screen.getByText(/Connected to Company Profile/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Company Name/i), { target: { value: 'Alpine Global AG' } });
    fireEvent.change(screen.getByLabelText(/Current Country of Operation/i), { target: { value: 'Switzerland' } });
    fireEvent.change(screen.getByLabelText(/Company Size Tier/i), { target: { value: 'medium' } });
    fireEvent.change(screen.getByLabelText(/Main Business Activity/i), { target: { value: 'MedTech Robotics' } });
    fireEvent.change(screen.getByLabelText(/Current Employees/i), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText(/Current Employees/i), { target: { value: '45' } });
    fireEvent.change(screen.getByLabelText(/Annual Revenue/i), { target: { value: '0' } });
    fireEvent.change(screen.getByLabelText(/Annual Revenue/i), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText(/Annual Revenue/i), { target: { value: '5000000' } });
    fireEvent.change(screen.getByLabelText(/Existing International Presence/i), { target: { value: 'DACH & Benelux exports' } });

    // Continue -> Step 2
    fireEvent.click(screen.getByRole('button', { name: /Continue to Industry Selection/i }));
    expect(screen.getByText(/Step 2 — Select Target Industry/i)).toBeInTheDocument();
    // Pick custom industry without icon or subSectors (hits || Building2 and || ''), then Technology
    fireEvent.click(screen.getByRole('button', { name: /Space & Orbital Systems/i }));
    fireEvent.click(screen.getByRole('button', { name: /Technology, AI & Software/i }));
    fireEvent.click(screen.getByRole('button', { name: /Artificial intelligence & data/i }));
    // Back -> Step 1 -> top progress button directly to Step 3
    fireEvent.click(screen.getByRole('button', { name: /^Back$/i }));
    expect(screen.getByText(/Step 1 — Understand Your Company/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /2\. Industry & Sub-sector/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue to Investment Objective/i }));

    // Step 3
    expect(screen.getByText(/Step 3 — Define Your Investment Objective/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Develop a joint venture/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Back$/i }));
    fireEvent.click(screen.getByRole('button', { name: /3\. Investment Objective/i }));
    fireEvent.click(screen.getByRole('button', { name: /Continue to Investment Preferences/i }));

    // Step 4 — Currency required banner initially shown
    expect(screen.getByText(/Please select a currency to enter your investment budget/i)).toBeInTheDocument();
    const currencySel = document.getElementById('find-country-currency') as HTMLSelectElement;
    fireEvent.change(currencySel, { target: { value: 'EUR' } });
    const budgetInput = screen.getByLabelText(/Estimated Investment Budget/i);
    fireEvent.change(budgetInput, { target: { value: '0' } });
    fireEvent.change(budgetInput, { target: { value: '1250000' } });
    fireEvent.change(budgetInput, { target: { value: '' } });
    fireEvent.change(budgetInput, { target: { value: '950000' } });

    fireEvent.change(screen.getByLabelText(/Expected Local Employees/i), { target: { value: '0' } });
    fireEvent.change(screen.getByLabelText(/Expected Local Employees/i), { target: { value: '20' } });
    fireEvent.change(screen.getByLabelText(/Target Market Scope/i), { target: { value: 'Global export hub' } });
    fireEvent.change(screen.getByLabelText(/Required Infrastructure/i), { target: { value: 'R&D / laboratory facility' } });
    fireEvent.change(screen.getByLabelText(/Desired Timeline/i), { target: { value: 'Immediate (0–6 months)' } });
    fireEvent.change(screen.getByLabelText(/Preferred Geographical Region/i), { target: { value: 'Western Europe' } });
    fireEvent.change(screen.getByLabelText(/Cost Focus/i), { target: { value: 'High' } });
    fireEvent.change(screen.getByLabelText(/Incentives/i), { target: { value: 'Medium' } });
    fireEvent.change(screen.getByLabelText(/Workforce/i), { target: { value: 'Low' } });

    // Back -> Step 3 -> Step 4 -> Step 5
    fireEvent.click(screen.getByRole('button', { name: /^Back$/i }));
    fireEvent.click(screen.getByRole('button', { name: /4\. Preferences & Budget/i }));
    fireEvent.click(screen.getByRole('button', { name: /View Country Recommendations/i }));

    // Step 5
    expect(screen.getByText(/Step 5 — Destination Suitability Results/i)).toBeInTheDocument();
    expect(screen.getAllByText(/See Incentives Guide/i).length).toBeGreaterThan(0);

    // Weights editor open, slide range, reset, close
    fireEvent.click(screen.getByRole('button', { name: /Configure Scoring Weights/i }));
    const sliders = screen.getAllByRole('slider');
    fireEvent.change(sliders[0], { target: { value: '40' } });
    fireEvent.click(screen.getByRole('button', { name: /Reset to default/i }));
    fireEvent.click(screen.getByRole('button', { name: /Hide Scoring Weights/i }));

    // Compare checkboxes: initially 3 checked (CH, NL, FR). Check a 4th, try 5th -> toast info, then uncheck all -> 0
    const checkboxes = screen.getAllByLabelText(/Select to compare/i) as HTMLInputElement[];
    const unchecked = checkboxes.filter((cb) => !cb.checked);
    fireEvent.click(unchecked[0]); // 4th
    fireEvent.click(unchecked[1]); // 5th -> toast
    expect(screen.getByText(/You can compare up to four countries side by side/i)).toBeInTheDocument();
    // Uncheck all 4 checked checkboxes so selectedCompareCodes becomes []
    checkboxes.filter((cb) => cb.checked).forEach((cb) => fireEvent.click(cb));

    // Save as Project (with 0 selectedCompareCodes -> falls back to [countryCode])
    const saveBtns = screen.getAllByRole('button', { name: /Save as Project/i });
    fireEvent.click(saveBtns[0]);
    await waitFor(() => {
      expect(postCalls.length).toBe(1);
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/expansion/projects?highlight=proj-fc-1');
    });
  });

  it('handles unauthenticated mode (no company), French labels, and redirects to sign-in on save', async () => {
    await renderPage(<FindCountryPage />, {
      route: '/expansion/find-country',
      pathPattern: '/expansion/find-country',
      session: null,
      lang: 'fr',
      waitForCatalog: true,
    });

    expect(await screen.findByText(/Étape 1 — Comprendre votre entreprise/i)).toBeInTheDocument();
    expect(screen.getByText(/Renseignez la situation de votre entreprise/i)).toBeInTheDocument();

    // Jump straight to Step 5 and click Save as Project -> redirects to /auth/sign-in
    fireEvent.click(screen.getByRole('button', { name: /5\. Pays recommandés/i }));
    const saveBtns = screen.getAllByRole('button', { name: /Enregistrer le projet/i });
    fireEvent.click(saveBtns[0]);
    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/auth/sign-in');
    });
  });

  it('covers FindCountryPage null revenue fallback, industry catalog fallback, and saving with >=2 compared countries', async () => {
    const postCalls: Record<string, unknown>[] = [];
    const baseWs = makeSeedWorkspace();
    const wsNoRev = makeSeedWorkspace(undefined, {
      companies: [{ ...baseWs.companies[0], annualTurnover: undefined }],
      financialYears: [],
    });
    const catalogNoHealthcare = makeDefaultCatalog({
      industries: [EXPANSION_INDUSTRIES[1]], // technology only -> healthcare not found
    });

    await renderPage(<FindCountryPage />, {
      route: '/expansion/find-country',
      pathPattern: '/expansion/find-country',
      workspace: wsNoRev,
      catalog: catalogNoHealthcare,
      waitForCatalog: true,
      fetchHandler: (url, init) => {
        if (url === '/api/expansion/projects' && init?.method === 'POST') {
          postCalls.push(JSON.parse(String(init.body)));
          return makeJsonResponse({ project: { id: 'proj-fc-2' } });
        }
        return undefined;
      },
    });

    fireEvent.click(screen.getByRole('button', { name: /5\. Country Recommendations/i }));
    // Keep default 3 compared countries (length >= 2) and save
    const saveBtns = screen.getAllByRole('button', { name: /Save as Project/i });
    fireEvent.click(saveBtns[0]);
    await waitFor(() => {
      expect(postCalls.length).toBe(1);
      expect((postCalls[0].comparedCountries as string[]).length).toBe(3);
    });
  });

  it('pre-fills employeeCount from company when cleared to 0 prior to workspace arrival', async () => {
    let resolveWs!: (res: Response) => void;
    const wsPending = new Promise<Response>((resolve) => {
      resolveWs = resolve;
    });
    const baseWs = makeSeedWorkspace();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url === '/api/workspace') return wsPending;
      if (url === '/api/expansion/catalog') return makeJsonResponse(makeDefaultCatalog());
      return makeJsonResponse({ ok: true });
    });

    setTestSession(PRESET_SESSIONS.businessAlpine, 'en', true);
    window.localStorage.setItem('gbfp_module_lang_v1', 'en');
    render(
      <LanguageProvider>
        <WorkspaceProvider>
          <WorkflowCurrencyProvider>
            <MemoryRouter initialEntries={['/expansion/find-country']}>
              <GuideProvider>
                <Routes>
                  <Route path="/expansion/find-country" element={<FindCountryPage />} />
                </Routes>
              </GuideProvider>
            </MemoryRouter>
          </WorkflowCurrencyProvider>
        </WorkspaceProvider>
      </LanguageProvider>
    );

    const empInput = screen.getByLabelText(/Current Employees/i) as HTMLInputElement;
    fireEvent.change(empInput, { target: { value: '' } });
    expect(empInput.value).toBe('0');

    resolveWs(makeJsonResponse(baseWs));
    await waitFor(() => {
      const freshEmp = screen.getByLabelText(/Current Employees/i) as HTMLInputElement;
      expect(Number(freshEmp.value)).toBeGreaterThan(0);
    });
    expect(fetchSpy).toHaveBeenCalled();
  });
});

// ===========================================================================
// 5. InvestmentContactsPage
// ===========================================================================
describe('InvestmentContactsPage', () => {
  it('filters agencies by search, country, org type, empty state, and opens/cancels/submits enquiry modal', async () => {
    const postCalls: Record<string, unknown>[] = [];
    const customCatalog = makeDefaultCatalog({
      contacts: [
        ...INVESTMENT_CONTACTS.slice(0, 3),
        {
          ...INVESTMENT_CONTACTS[0],
          id: 'cnt-unknown',
          name: 'Global Trade Board',
          countryCode: 'ZZ' as unknown as 'CH',
          organizationType: 'Chamber of Commerce',
          region: 'Zurich Region',
          description: 'Cross-border advisory desk',
        },
      ],
    });

    await renderPage(<InvestmentContactsPage />, {
      route: '/expansion/contacts?country=CH',
      pathPattern: '/expansion/contacts',
      catalog: customCatalog,
      waitForCatalog: true,
      fetchHandler: (url, init) => {
        if (url === '/api/expansion/enquiries' && init?.method === 'POST') {
          postCalls.push(JSON.parse(String(init.body)));
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    expect(await screen.findByText(/Investment Contacts & Business Support Agencies/i)).toBeInTheDocument();

    // Switch country to ALL -> shows unknown country code fallback 'ZZ'
    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: 'ALL' } });
    expect(screen.getByText(/ZZ · Zurich Region/)).toBeInTheDocument();

    // Filter by org type
    fireEvent.change(selects[1], { target: { value: 'Chamber of Commerce' } });
    expect(screen.getByText('Global Trade Board')).toBeInTheDocument();
    fireEvent.change(selects[1], { target: { value: 'ALL' } });

    // Search by description, region, and non-matching -> empty state
    const searchInput = screen.getByPlaceholderText(/Search agency, city, or service/i);
    fireEvent.change(searchInput, { target: { value: 'advisory desk' } });
    expect(screen.getByText('Global Trade Board')).toBeInTheDocument();
    fireEvent.change(searchInput, { target: { value: 'Zurich Region' } });
    expect(screen.getByText('Global Trade Board')).toBeInTheDocument();
    fireEvent.change(searchInput, { target: { value: 'no-matching-agency-xyz' } });
    expect(screen.getByText(/No agencies match the selected filters/i)).toBeInTheDocument();

    // Clear search -> open enquiry modal -> Close -> reopen -> Cancel -> reopen -> fill & submit
    fireEvent.change(searchInput, { target: { value: '' } });
    const enquiryBtns = screen.getAllByRole('button', { name: /Submit Enquiry/i });
    fireEvent.click(enquiryBtns[0]);
    expect(screen.getByText(/Prototype Enquiry Preparation/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Close$/i }));
    expect(screen.queryByText(/Prototype Enquiry Preparation/i)).not.toBeInTheDocument();

    fireEvent.click(enquiryBtns[0]);
    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));
    expect(screen.queryByText(/Prototype Enquiry Preparation/i)).not.toBeInTheDocument();

    fireEvent.click(enquiryBtns[0]);
    fireEvent.change(screen.getByLabelText(/Your Name/i), { target: { value: 'Claire Keller' } });
    fireEvent.change(screen.getByLabelText(/Work Email/i), { target: { value: 'claire@alpine.example' } });
    fireEvent.change(screen.getByLabelText(/Company Name/i), { target: { value: 'Alpine Manufacturing AG' } });
    fireEvent.change(screen.getByLabelText(/Project Summary & Questions/i), {
      target: { value: 'Planning CHF 1.5M MedTech expansion.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Log Enquiry Brief/i }));

    await waitFor(() => {
      expect(postCalls.length).toBe(1);
      expect(screen.getByText(/Enquiry logged in your prototype workspace/i)).toBeInTheDocument();
    });
  });

  it('renders unauthenticated French contacts page without query params', async () => {
    await renderPage(<InvestmentContactsPage />, {
      route: '/expansion/contacts',
      pathPattern: '/expansion/contacts',
      session: null,
      lang: 'fr',
      waitForCatalog: true,
    });
    expect(await screen.findByText(/Contacts d’investissement & Agences d’appui/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 6. MyInvestmentProjectsPage
// ===========================================================================
describe('MyInvestmentProjectsPage', () => {
  it('manages projects: highlight selection, switch projects, cost snapshot display, status update, notes save, create, delete, and connected workflows', async () => {
    const apiCalls: Array<{ method: string; url: string; body?: Record<string, unknown> }> = [];
    const baseWs = makeSeedWorkspace();
    const projectWithSnapshot: InvestmentProject = {
      ...baseWs.investmentProjects[0],
      costEstimateSnapshot: {
        countryCode: 'NL',
        regionName: 'Eindhoven',
        industryId: 'healthcare',
        legalStructureId: 'nl_bv',
        currency: 'EUR',
        budgetAmount: 2000000,
        employeeCount: 10,
        premisesType: 'Commercial Office',
        premisesSqm: 200,
        equipmentBudget: 250000,
        monthlyOperatingExpense: 30000,
        officialRegistryFeesTotal: 850,
        estimatedAdvisoryAndLegalFees: 9000,
        estimatedAccountingAnnual: 12000,
        estimatedPremisesAnnual: 48000,
        estimatedEmployeeCostAnnual: 650000,
        estimatedInitialOpex6m: 180000,
        estimatedTaxesAndContributions: 40000,
        estimatedWorkingCapitalBuffer: 210000,
        estimatedTotalEstablishmentNeed: 1399850,
        assumptions: ['Illustrative'],
        updatedAt: '2026-11-18T10:00:00Z',
      },
    };
    const projectMinimal: InvestmentProject = {
      ...baseWs.investmentProjects[1],
      destinationRegion: undefined,
      budgetAmount: null,
      currency: '',
      savedComparisonNote: undefined,
      costEstimateSnapshot: undefined,
    };
    const ws = makeSeedWorkspace(undefined, {
      investmentProjects: [projectWithSnapshot, projectMinimal],
    });

    await renderPage(<MyInvestmentProjectsPage />, {
      route: '/expansion/projects?highlight=proj-exp-fr-tech',
      pathPattern: '/expansion/projects',
      workspace: ws,
      waitForCatalog: true,
      fetchHandler: (url, init) => {
        if (url.startsWith('/api/expansion/projects')) {
          const body = init?.body ? JSON.parse(String(init.body)) : undefined;
          apiCalls.push({ method: init?.method || 'GET', url, body });
          if (init?.method === 'POST') {
            return makeJsonResponse({
              project: {
                ...projectMinimal,
                id: 'proj-created-1',
                title: body?.title || 'Created Project',
              },
            });
          }
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    // Highlight selected FR minimal project (no cost snapshot, no region)
    expect(await screen.findByText(/No cost estimate snapshot saved yet/i)).toBeInTheDocument();

    // Switch to NL project with snapshot & savedComparisonNote
    fireEvent.click(screen.getByRole('button', { name: /Netherlands — Medical Equipment/i }));
    expect(screen.getByText(/Latest Saved Establishment Cost Estimate/i)).toBeInTheDocument();
    expect(screen.getByText(/Brainport Eindhoven & Brabant/i)).toBeInTheDocument();

    // Update status
    fireEvent.change(screen.getByLabelText(/Project status/i), {
      target: { value: 'Ready for financing request' },
    });
    await waitFor(() => {
      expect(apiCalls.some((c) => c.method === 'PUT' && c.body?.status === 'Ready for financing request')).toBe(true);
    });

    // Edit & save notes
    const notesTextarea = screen.getByDisplayValue(/Evaluating Brainport Eindhoven/i);
    fireEvent.change(notesTextarea, { target: { value: 'Updated expansion execution notes.' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Notes/i }));
    await waitFor(() => {
      expect(apiCalls.some((c) => c.method === 'PUT' && c.body?.notes === 'Updated expansion execution notes.')).toBe(true);
    });

    // Open New Project drawer -> Cancel -> reopen -> fill with valid currency + budget & submit
    fireEvent.click(screen.getByRole('button', { name: /New Investment Project/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));
    fireEvent.click(screen.getByRole('button', { name: /New Investment Project/i }));

    fireEvent.change(screen.getByLabelText(/Project Title/i), { target: { value: 'Ireland MedTech Hub' } });
    fireEvent.change(screen.getByLabelText(/Destination Country/i), { target: { value: 'IE' } });
    fireEvent.change(screen.getByLabelText(/Industry Sector/i), { target: { value: 'technology' } });
    fireEvent.change(screen.getByLabelText(/Investment Objective/i), { target: { value: 'subsidiary' } });
    const currSel = document.getElementById('new-project-currency') as HTMLSelectElement;
    fireEvent.change(currSel, { target: { value: 'EUR' } });
    fireEvent.change(screen.getByLabelText(/Investment Budget/i), { target: { value: '750000' } });
    fireEvent.change(screen.getByLabelText(/Project Scope & Notes/i), { target: { value: 'Dublin office' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Project/i }));

    await waitFor(() => {
      expect(apiCalls.some((c) => c.method === 'POST' && c.body?.budgetAmount === 750000)).toBe(true);
    });

    // Delete project
    fireEvent.click(screen.getByLabelText(/Delete project/i));
    await waitFor(() => {
      expect(apiCalls.some((c) => c.method === 'DELETE')).toBe(true);
    });

    // Click connected platform workflows
    fireEvent.click(screen.getByRole('button', { name: /Business Plan/i }));
    expect(screen.getByTestId('location-probe')).toHaveTextContent('/business/business-plan?projectId=');
  });

  it('navigates remaining workflow buttons and covers empty projects state + French creation without title/currency', async () => {
    const apiCalls: Array<{ body?: Record<string, unknown> }> = [];
    const wsEmpty = makeSeedWorkspace(undefined, { investmentProjects: [] });

    await renderPage(<MyInvestmentProjectsPage />, {
      route: '/expansion/projects',
      pathPattern: '/expansion/projects',
      workspace: wsEmpty,
      lang: 'fr',
      waitForCatalog: true,
      fetchHandler: (url, init) => {
        if (url === '/api/expansion/projects' && init?.method === 'POST') {
          const body = JSON.parse(String(init.body));
          apiCalls.push({ body });
          return makeJsonResponse({
            project: {
              id: 'proj-fr-1',
              companyId: 'comp-alpine',
              organizationId: 'org-biz-alpine',
              title: 'Projet auto',
              destinationCountryCode: 'NL',
              industryId: 'healthcare',
              objectiveId: 'manufacturing_facility',
              legalStructureId: 'nl_bv',
              currency: '',
              budgetAmount: null,
              status: 'Researching destinations',
              notes: '',
              comparedCountries: ['NL'],
              completedFormationStepIds: [],
              checkedDocumentIds: [],
              savedIncentiveIds: [],
              savedBankIds: [],
              savedContactIds: [],
              createdAt: '2026-11-20T10:00:00Z',
              updatedAt: '2026-11-20T10:00:00Z',
            },
          });
        }
        return undefined;
      },
    });

    expect(await screen.findByText(/Aucun projet d’implantation pour le moment/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Créer un projet manuellement/i }));
    // Submit without title or currency (budgetAmount: null, title: undefined)
    fireEvent.click(screen.getByRole('button', { name: /^Créer le projet$/i }));
    await waitFor(() => {
      expect(apiCalls.length).toBe(1);
      expect(apiCalls[0].body?.budgetAmount).toBeNull();
    });
  });

  it('exercises remaining 3 workflow navigation buttons (Diagnostic, Document Centre, Request Financing) and French status update', async () => {
    const routes: Array<{ label: RegExp; expected: string }> = [
      { label: /Diagnostic financier/i, expected: '/business/diagnostic' },
      { label: /Centre documentaire/i, expected: '/documents' },
      { label: /Demander un financement/i, expected: '/business/financing-requests?wizard=open&projectId=' },
    ];
    for (const r of routes) {
      const wsCustomStatus = makeSeedWorkspace(undefined, {
        investmentProjects: [
          {
            ...makeSeedWorkspace().investmentProjects[0],
            status: 'Custom Stage' as unknown as InvestmentProject['status'],
          },
        ],
      });
      const { unmount } = await renderPage(<MyInvestmentProjectsPage />, {
        route: '/expansion/projects',
        pathPattern: '/expansion/projects',
        lang: 'fr',
        workspace: r.expected === '/business/diagnostic' ? wsCustomStatus : undefined,
        waitForCatalog: true,
      });
      // Also update status in French on first iteration
      if (r.expected === '/business/diagnostic') {
        fireEvent.change(screen.getByLabelText(/Statut du projet/i), {
          target: { value: 'Comparing countries' },
        });
        await waitFor(() => expect(screen.getByText(/Statut du projet mis à jour/i)).toBeInTheDocument());
      }
      fireEvent.click(screen.getByRole('button', { name: r.label }));
      expect(screen.getByTestId('location-probe')).toHaveTextContent(r.expected);
      unmount();
    }
  });
});

// ===========================================================================
// 7. AdminDashboard
// ===========================================================================
describe('AdminDashboard', () => {
  it('blocks non-admin roles with Access Restricted view', async () => {
    await renderPage(<AdminDashboard />, {
      route: '/admin/dashboard',
      pathPattern: '/admin/dashboard',
      session: PRESET_SESSIONS.businessAlpine,
    });
    expect(await screen.findByText(/Access Restricted · Operations Administrator Role Required/i)).toBeInTheDocument();
  });

  it('exercises all 6 admin tabs (users, orgs, applications, inquiries, expansion verification & errors, reference) in EN and FR', async () => {
    const apiCalls: Array<{ method: string; url: string; body?: Record<string, unknown> }> = [];
    const baseWs = makeSeedWorkspace({
      userId: 'usr-admin-1',
      userName: 'Alex Chen (Ops Admin)',
      organizationId: 'org-platform-admin',
      accountType: 'admin' as unknown as AccountType,
      role: 'operations_admin',
    });

    const enrichedWs: WorkspacePayload = {
      ...baseWs,
      users: [
        ...baseWs.users.slice(0, 4),
        {
          id: 'usr-admin-1',
          email: 'alex.chen@platform-admin.example',
          fullName: 'Alex Chen (Ops Admin)',
          accountType: 'lender',
          preferredLocale: 'en-US',
          preferredTimeZone: 'UTC',
          preferredDateFormat: 'YYYY-MM-DD',
          preferredCurrencyDisplay: 'USD',
          emailVerified: true,
          status: 'active',
          createdAt: '2026-08-01T09:00:00Z',
        },
        {
          id: 'usr-suspended-no-org',
          email: 'suspended@demo.example',
          fullName: 'Suspended User',
          accountType: 'business',
          preferredLocale: 'en-US',
          preferredTimeZone: 'UTC',
          preferredDateFormat: 'YYYY-MM-DD',
          preferredCurrencyDisplay: 'EUR',
          emailVerified: false,
          status: 'suspended',
          createdAt: '2026-08-02T09:00:00Z',
        },
      ],
      organizations: [
        { ...baseWs.organizations[0], verificationStatus: 'demo_verified', verificationNote: 'Verified registry extract' },
        { ...baseWs.organizations[1], verificationStatus: 'demo_pending', verificationNote: undefined },
        { ...baseWs.organizations[2], verificationStatus: 'unverified', verificationNote: undefined },
        { ...baseWs.organizations[3], verificationStatus: 'rejected', verificationNote: 'Missing docs' },
        { ...baseWs.organizations[4], verificationStatus: 'suspended', verificationNote: 'Suspended for audit' },
      ],
      applications: [
        { ...baseWs.applications[0], flaggedReason: 'Initial compliance flag' },
        { ...baseWs.applications[1], flaggedReason: undefined },
      ],
      contactInquiries: [
        {
          id: 'inq-1',
          name: 'Jane Doe',
          email: 'jane@example.com',
          organization: 'Acme Corp',
          subject: 'Onboarding question',
          message: 'How do we onboard?',
          status: 'open',
          createdAt: '2026-11-15T10:00:00Z',
        },
        {
          id: 'inq-2',
          name: 'John Smith',
          email: 'john@example.com',
          organization: '',
          subject: '',
          message: 'Resolved inquiry body',
          status: 'resolved',
          createdAt: '2026-11-14T10:00:00Z',
        },
      ],
      expansionEnquiries: [
        {
          id: 'exp-enq-1',
          contactId: 'cnt-ch-sge',
          contactName: 'Switzerland Global Enterprise',
          countryCode: 'CH',
          senderName: 'Claire Keller',
          senderEmail: 'claire@alpine.example',
          companyName: 'Alpine Manufacturing AG',
          projectSummary: 'Canton setup brief',
          status: 'recorded_demo',
          createdAt: '2026-11-18T10:00:00Z',
        },
      ],
    };

    const customCatalog = makeDefaultCatalog({
      banks: [
        { ...DIRECTORY_BANKS[0], verificationStatus: 'Verified', officialWebsite: 'https://ubs.example' },
        { ...DIRECTORY_BANKS[1], verificationStatus: 'Outdated', officialWebsite: '' },
        { ...DIRECTORY_BANKS[2], verificationStatus: 'Requires Review' },
        { ...DIRECTORY_BANKS[3], verificationStatus: 'Information Unavailable' },
        { ...DIRECTORY_BANKS[4], verificationStatus: 'Illustrative Demo' },
      ],
      contacts: [
        { ...INVESTMENT_CONTACTS[0], websiteUrl: 'https://s-ge.example' },
        { ...INVESTMENT_CONTACTS[1], websiteUrl: '' },
      ],
    });

    let failNextVerify = 0;

    await renderPage(<AdminDashboard />, {
      route: '/admin/dashboard',
      pathPattern: '/admin/dashboard',
      session: PRESET_SESSIONS.adminOps,
      workspace: enrichedWs,
      catalog: customCatalog,
      fetchHandler: (url, init) => {
        if (url.startsWith('/api/admin/')) {
          const body = init?.body ? JSON.parse(String(init.body)) : undefined;
          apiCalls.push({ method: init?.method || 'GET', url, body });
          if (url.includes('/expansion/verify/') && failNextVerify === 1) {
            failNextVerify = 0;
            return makeJsonResponse({ error: 'Verification error' }, 400);
          }
          if (url.includes('/expansion/verify/') && failNextVerify === 2) {
            failNextVerify = 0;
            return Promise.reject('string-rejection');
          }
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    // Tab 1: Users
    expect(await screen.findByText(/Platform Operations & Administration/i)).toBeInTheDocument();
    const userSearch = screen.getByLabelText(/Search users/i);
    fireEvent.change(userSearch, { target: { value: 'Suspended' } });
    expect(screen.getByText('Suspended User')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reactivate/i }));
    await waitFor(() => expect(apiCalls.some((c) => c.url.includes('/users/usr-suspended-no-org/status'))).toBe(true));

    fireEvent.change(userSearch, { target: { value: '' } });
    const suspendBtns = screen.getAllByRole('button', { name: /Suspend user/i });
    fireEvent.click(suspendBtns[0]);
    await waitFor(() => expect(apiCalls.some((c) => c.body?.status === 'suspended')).toBe(true));

    // Tab 2: Organizations
    fireEvent.click(screen.getByRole('button', { name: /Organizations \(5\)/i }));
    const noteInputs = screen.getAllByPlaceholderText(/Verification decision note/i);
    fireEvent.change(noteInputs[0], { target: { value: 'Registry confirmed' } });
    fireEvent.click(screen.getAllByRole('button', { name: /^Verify$/i })[0]);
    fireEvent.click(screen.getAllByRole('button', { name: /^Reject$/i })[1]);
    fireEvent.click(screen.getAllByRole('button', { name: /^Suspend$/i })[2]);
    await waitFor(() => {
      expect(apiCalls.filter((c) => c.url.includes('/verify')).length).toBeGreaterThanOrEqual(3);
    });

    // Tab 3: Applications
    fireEvent.click(screen.getByRole('button', { name: /Applications \(2\)/i }));
    const flagInputs = screen.getAllByPlaceholderText(/Flag reason/i);
    fireEvent.change(flagInputs[0], { target: { value: 'Custom review flag' } });
    fireEvent.click(screen.getAllByRole('button', { name: /Flag case/i })[0]);
    fireEvent.click(screen.getAllByRole('button', { name: /Flag case/i })[1]); // default reason fallback
    fireEvent.click(screen.getByRole('button', { name: /Clear flag/i }));
    await waitFor(() => {
      expect(apiCalls.filter((c) => c.url.includes('/flag')).length).toBeGreaterThanOrEqual(3);
    });

    // Tab 4: Inquiries
    fireEvent.click(screen.getByRole('button', { name: /Inquiries \(3\)/i }));
    expect(screen.getByText('Onboarding question')).toBeInTheDocument();
    expect(screen.getByText('Resolved inquiry body')).toBeInTheDocument();
    expect(screen.getByText(/Switzerland Global Enterprise \(CH\)/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: /Mark resolved/i })[0]);
    await waitFor(() => expect(apiCalls.some((c) => c.url.includes('/contact-inquiries/inq-1'))).toBe(true));

    // Tab 5: Expansion Data & Sources — test all 6 entity types, search, empty search, save success & errors
    fireEvent.click(screen.getByRole('button', { name: /Expansion Data & Sources/i }));
    await waitFor(() => expect(screen.getAllByRole('button', { name: /Save override/i }).length).toBeGreaterThan(0));

    const entitySelect = screen.getByLabelText(/Select expansion entity type/i);
    for (const et of ['country', 'incentive', 'rule', 'contact', 'source', 'bank'] as const) {
      fireEvent.change(entitySelect, { target: { value: et } });
      expect(screen.getAllByRole('button', { name: /Save override/i }).length).toBeGreaterThan(0);
    }

    // Filter search matching & non-matching
    const expSearch = screen.getByLabelText(/Filter expansion records/i);
    fireEvent.change(expSearch, { target: { value: 'zzzz-no-match' } });
    expect(screen.getByText(/No expansion records match your current filter/i)).toBeInTheDocument();
    fireEvent.change(expSearch, { target: { value: '' } });

    // Edit status, URL, reviewer note on row 0 and save override (success)
    const firstStatusSelect = screen.getAllByLabelText(/Verification status for/i)[0];
    const firstUrlInput = screen.getAllByLabelText(/Official register URL for/i)[0];
    const firstNoteInput = screen.getAllByLabelText(/Reviewer note for/i)[0];
    fireEvent.change(firstStatusSelect, { target: { value: 'Verified' } });
    fireEvent.change(firstUrlInput, { target: { value: 'https://finma.ch/verified' } });
    fireEvent.change(firstNoteInput, { target: { value: 'Confirmed on register' } });
    fireEvent.click(screen.getAllByRole('button', { name: /Save override/i })[0]);
    await waitFor(() => expect(apiCalls.some((c) => c.url.includes('/expansion/verify/bank/'))).toBe(true));

    // Save override without editing draft (row 1) -> hits Error catch, then non-Error catch
    failNextVerify = 1;
    fireEvent.click(screen.getAllByRole('button', { name: /Save override/i })[1]);
    await waitFor(() => expect(screen.getAllByText(/Verification error/i).length).toBeGreaterThan(0));

    failNextVerify = 2;
    fireEvent.click(screen.getAllByRole('button', { name: /Save override/i })[1]);
    await waitFor(() => expect(screen.getByText(/Unable to update verification override/i)).toBeInTheDocument());

    // Tab 6: Reference Data
    fireEvent.click(screen.getByRole('button', { name: /Jurisdictions & Currencies/i }));
    expect(screen.getByText(/Configured Jurisdictions/i)).toBeInTheDocument();
    expect(screen.getByText(/Supported ISO 4217 Currencies/i)).toBeInTheDocument();
  });

  it('covers empty inquiries, expansion catalog fetch failure, and French status translations', async () => {
    const baseWs = makeSeedWorkspace({
      userId: 'usr-admin-1',
      userName: 'Alex Chen (Ops Admin)',
      organizationId: 'org-platform-admin',
      accountType: 'admin' as unknown as AccountType,
      role: 'operations_admin',
    });
    const ws = {
      ...baseWs,
      contactInquiries: [],
      expansionEnquiries: [],
      organizations: [
        { ...baseWs.organizations[0], verificationStatus: 'demo_verified' as const },
        { ...baseWs.organizations[1], verificationStatus: 'custom_status' as unknown as 'demo_verified' },
      ],
    };

    let catalogShouldThrow = true;
    await renderPage(<AdminDashboard />, {
      route: '/admin/dashboard',
      pathPattern: '/admin/dashboard',
      session: PRESET_SESSIONS.adminOps,
      lang: 'fr',
      workspace: ws,
      fetchHandler: (url) => {
        if (url === '/api/expansion/catalog' && catalogShouldThrow) {
          return Promise.reject(new Error('network blip'));
        }
        return undefined;
      },
    });

    // Organizations tab in French (translateOrgStatus known + unknown)
    fireEvent.click(screen.getByRole('button', { name: /Organisations/i }));
    expect(screen.getByText(/vérifié \(démo\)/i)).toBeInTheDocument();
    expect(screen.getByText(/custom status/i)).toBeInTheDocument();

    // Inquiries empty state in French
    fireEvent.click(screen.getByRole('button', { name: /Contacts \(0\)/i }));
    expect(screen.getByText(/Aucune demande de contact enregistrée/i)).toBeInTheDocument();
    expect(screen.getByText(/Aucune demande d’implantation enregistrée/i)).toBeInTheDocument();

    // Expansion tab -> failed catalog fetch leaves loading message cleanly
    fireEvent.click(screen.getByRole('button', { name: /Données d’implantation & Sources/i }));
    expect(await screen.findByText(/Chargement du catalogue d’implantation internationale/i)).toBeInTheDocument();

    // Also verify French verification statuses when catalog loads
    catalogShouldThrow = false;
  });

  it('renders French expansion verification labels across all VerificationStatus values', async () => {
    const baseWs = makeSeedWorkspace({
      userId: 'usr-admin-1',
      userName: 'Alex Chen (Ops Admin)',
      organizationId: 'org-platform-admin',
      accountType: 'admin' as unknown as AccountType,
      role: 'operations_admin',
    });
    const customCatalog = makeDefaultCatalog({
      banks: [
        { ...DIRECTORY_BANKS[0], verificationStatus: 'Verified' },
        { ...DIRECTORY_BANKS[1], verificationStatus: 'Requires Review' },
        { ...DIRECTORY_BANKS[2], verificationStatus: 'Outdated' },
        { ...DIRECTORY_BANKS[3], verificationStatus: 'Information Unavailable' },
        { ...DIRECTORY_BANKS[4], verificationStatus: 'Illustrative Demo' },
        { ...DIRECTORY_BANKS[5], verificationStatus: 'CustomStatus' as unknown as 'Verified' },
      ],
    });
    const { unmount } = await renderPage(<AdminDashboard />, {
      route: '/admin/dashboard',
      pathPattern: '/admin/dashboard',
      session: PRESET_SESSIONS.adminOps,
      lang: 'fr',
      workspace: baseWs,
      catalog: customCatalog,
    });

    fireEvent.click(screen.getByRole('button', { name: /Données d’implantation & Sources/i }));
    await waitFor(() => expect(screen.getAllByText('Obsolète').length).toBeGreaterThan(0));
    expect(screen.getAllByText('Information indisponible').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Démo illustrative').length).toBeGreaterThan(0);
    expect(screen.getByText('CustomStatus')).toBeInTheDocument();
    unmount();

    // Non-ok catalog response (res.ok === false) + undefined optional workspace arrays fallback
    const sparseWs = {
      ...baseWs,
      applications: undefined as unknown as WorkspacePayload['applications'],
      contactInquiries: undefined as unknown as WorkspacePayload['contactInquiries'],
      expansionEnquiries: undefined as unknown as WorkspacePayload['expansionEnquiries'],
      jurisdictions: undefined as unknown as WorkspacePayload['jurisdictions'],
      currencies: undefined as unknown as WorkspacePayload['currencies'],
    };
    await renderPage(<AdminDashboard />, {
      route: '/admin/dashboard',
      pathPattern: '/admin/dashboard',
      session: PRESET_SESSIONS.adminOps,
      workspace: sparseWs,
      fetchHandler: (url) => {
        if (url === '/api/expansion/catalog') {
          return makeJsonResponse({ error: 'unavailable' }, 503);
        }
        return undefined;
      },
    });
    fireEvent.click(screen.getByRole('button', { name: /Expansion Data & Sources/i }));
    expect(await screen.findByText(/Loading Global Investment & Expansion catalog/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Jurisdictions & Currencies/i }));
    expect(screen.getByText(/Configured Jurisdictions/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 8. MethodologyAdminPage
// ===========================================================================
describe('MethodologyAdminPage', () => {
  it('exercises Products CRUD (validation, create, edit, pause/activate, delete cancel/confirm, doc jump) as Operations Admin', async () => {
    const apiCalls: Array<{ method: string; url: string; body?: Record<string, unknown> }> = [];
    const baseWs = makeSeedWorkspace({
      userId: 'usr-admin-1',
      userName: 'Alex Chen (Ops Admin)',
      organizationId: 'org-platform-admin',
      accountType: 'admin' as unknown as AccountType,
      role: 'operations_admin',
    });

    const specialProducts: FinancingProduct[] = [
      {
        id: 'prod-edit-1',
        lenderOrgId: 'org-lender-helvetia',
        lenderName: 'Helvetia Commercial Bank',
        name: 'Swiss Machinery Line',
        financingType: 'debt_loan',
        eligibleTaxonomyIds: [
          FINANCING_TAXONOMY_ITEMS.find((t) => t.mappedFinancingType !== 'debt_loan')?.id || FINANCING_TAXONOMY_ITEMS[0].id,
          'unknown-tax-id',
        ], // mismatched taxonomy -> sets showAllTaxonomy true + hits valid tItem in EN
        eligibleCountries: ['CH'],
        currencies: ['CHF'],
        minAmount: 50000,
        maxAmount: 0, // hits ∞ display
        indicativeTermRange: '12–60 months',
        summary: 'Working capital and equipment',
        isDemoProduct: true,
        active: true,
      },
      {
        id: 'prod-paused-empty',
        lenderOrgId: 'org-lender-helvetia',
        lenderName: 'Helvetia Commercial Bank',
        name: 'Paused Blank Product',
        financingType: 'grant_subsidy' as FinancingProduct['financingType'],
        eligibleTaxonomyIds: undefined,
        eligibleCountries: undefined as unknown as string[],
        currencies: undefined as unknown as string[],
        minAmount: 0,
        maxAmount: 0,
        indicativeTermRange: undefined as unknown as string,
        summary: undefined as unknown as string,
        isDemoProduct: true,
        active: false,
      },
      {
        id: 'prod-no-curr-max',
        lenderOrgId: 'org-lender-helvetia',
        lenderName: 'Helvetia Commercial Bank',
        name: 'Range With Empty Currencies',
        financingType: 'debt_loan',
        eligibleTaxonomyIds: [FINANCING_TAXONOMY_ITEMS[0].id],
        eligibleCountries: ['CH', 'FR'],
        currencies: [],
        minAmount: 10000,
        maxAmount: 50000,
        indicativeTermRange: '12m',
        summary: 'Range summary',
        isDemoProduct: true,
        active: true,
      },
    ];

    // Ensure undefined arrays on prod-paused-empty don't break render: use safe empty arrays for display & another object for edit
    specialProducts[1] = {
      ...specialProducts[1],
      eligibleCountries: [],
      currencies: [],
    };

    let failMode: string | null = null;

    const ws: WorkspacePayload = {
      ...baseWs,
      products: specialProducts,
    };

    const { container } = await renderPage(<MethodologyAdminPage />, {
      route: '/admin/methodology?tab=products',
      pathPattern: '/admin/methodology',
      session: PRESET_SESSIONS.adminOps,
      workspace: ws,
      fetchHandler: (url, init) => {
        if (url.startsWith('/api/products')) {
          const body = init?.body ? JSON.parse(String(init.body)) : undefined;
          apiCalls.push({ method: init?.method || 'GET', url, body });
          if (failMode === 'save' || failMode === 'toggle' || failMode === 'delete') {
            failMode = null;
            return makeJsonResponse({ error: 'Product API failure' }, 400);
          }
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    expect(await screen.findByText(/All Configured Institution Products/i)).toBeInTheDocument();
    expect(screen.getByText(/50,000 – ∞/i)).toBeInTheDocument();
    expect(screen.getByText('unknown-tax-id')).toBeInTheDocument();
    expect(screen.getByText('Paused')).toBeInTheDocument();

    const form = screen.getByRole('button', { name: /Publish Financing Product/i }).closest('form')!;
    const nameInput = screen.getByPlaceholderText(/Swiss SME Revolving Working Capital Line/i);
    const minInput = screen.getByPlaceholderText('50000');
    const maxInput = screen.getByPlaceholderText('2000000');

    // Validation 1: empty name
    fireEvent.submit(form);
    expect(await screen.findByText(/Please enter a product name/i)).toBeInTheDocument();

    // Validation 2: negative min/max
    fireEvent.change(nameInput, { target: { value: 'New Term Loan' } });
    fireEvent.change(minInput, { target: { value: '-10' } });
    fireEvent.submit(form);
    expect(await screen.findByText(/valid positive numbers/i)).toBeInTheDocument();

    // Validation 3: min > max
    fireEvent.change(minInput, { target: { value: '500000' } });
    fireEvent.change(maxInput, { target: { value: '100000' } });
    fireEvent.submit(form);
    expect(await screen.findByText(/Minimum amount cannot exceed maximum amount/i)).toBeInTheDocument();

    // Fill valid fields: select org, category, toggle taxonomy, toggle ALL & priority countries & extra country & remove chip, toggle currency
    const selects = within(form).getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: 'org-lender-helvetia' } });
    fireEvent.change(selects[1], { target: { value: 'equipment_finance' } });
    fireEvent.click(screen.getByRole('button', { name: /Show all 26 mechanisms/i }));
    const taxChecks = within(form).getAllByRole('checkbox');
    fireEvent.click(taxChecks[0]); // check taxonomy
    fireEvent.click(taxChecks[0]); // uncheck taxonomy
    fireEvent.click(taxChecks[0]); // check taxonomy

    // Countries: toggle ALL on & off, toggle CH on, add extra country from WORLD_COUNTRIES, remove chip via ×
    fireEvent.click(screen.getByRole('button', { name: /All countries \(ALL\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /All countries \(ALL\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /CH · Switzerland/i }));
    const worldSelect = within(form).getAllByRole('combobox')[2];
    fireEvent.change(worldSelect, { target: { value: 'JP' } });
    fireEvent.change(worldSelect, { target: { value: 'JP' } }); // duplicate ignored (implicit else L799)
    fireEvent.change(worldSelect, { target: { value: '' } });
    const removeChipBtns = within(form).getAllByRole('button', { name: '×' });
    fireEvent.click(removeChipBtns[0]);

    // Currencies: toggle USD on & off
    fireEvent.click(screen.getByRole('button', { name: /^USD$/ }));
    fireEvent.click(screen.getByRole('button', { name: /^USD$/ }));

    fireEvent.change(minInput, { target: { value: '100000' } });
    fireEvent.change(maxInput, { target: { value: '1000000' } });
    fireEvent.change(screen.getByPlaceholderText(/12–60 months/i), { target: { value: '24–60 months' } });
    fireEvent.change(screen.getByPlaceholderText(/Describe eligibility criteria/i), { target: { value: 'Equipment summary' } });
    // Toggle Active checkbox
    fireEvent.click(screen.getByLabelText(/Active in Marketplace/i));
    fireEvent.click(screen.getByLabelText(/Active in Marketplace/i));

    // Create product (error catch first, then success) + create with blank min/max amounts
    failMode = 'save';
    fireEvent.submit(form);
    await waitFor(() => expect(apiCalls.some((c) => c.method === 'POST' && c.url === '/api/products')).toBe(true));

    fireEvent.submit(form);
    await waitFor(() => expect(apiCalls.filter((c) => c.method === 'POST').length).toBe(2));

    fireEvent.change(nameInput, { target: { value: 'Blank Amounts Product' } });
    fireEvent.change(minInput, { target: { value: '' } });
    fireEvent.change(maxInput, { target: { value: '' } });
    fireEvent.submit(form);
    await waitFor(() => expect(apiCalls.filter((c) => c.method === 'POST').length).toBe(3));

    // Edit paused product (minAmount=0, maxAmount=0, undefined taxonomy/summary/term) & prod-no-curr-max (maxAmount > 0)
    fireEvent.click(screen.getAllByRole('button', { name: /^Edit$/i })[1]);
    fireEvent.click(screen.getByRole('button', { name: /Cancel edit/i }));
    fireEvent.click(screen.getAllByRole('button', { name: /^Edit$/i })[2]);
    fireEvent.click(screen.getByRole('button', { name: /Cancel edit/i }));

    // Edit first product -> Cancel edit -> Edit again -> Save changes (PUT)
    fireEvent.click(screen.getAllByRole('button', { name: /^Edit$/i })[0]);
    expect(screen.getByText(/Edit Financing Product/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Cancel edit/i }));
    expect(screen.getByText(/Add Financing Product/i)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /^Edit$/i })[0]);
    fireEvent.submit(form);
    await waitFor(() => expect(apiCalls.some((c) => c.method === 'PUT' && c.url === '/api/products/prod-edit-1')).toBe(true));

    // Pause active product (error + success) & Activate paused product
    failMode = 'toggle';
    fireEvent.click(screen.getAllByRole('button', { name: /^Pause$/i })[0]);
    await waitFor(() => expect(apiCalls.filter((c) => c.url === '/api/products/prod-edit-1').length).toBe(2));
    fireEvent.click(screen.getAllByRole('button', { name: /^Pause$/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /^Activate$/i }));
    await waitFor(() => expect(apiCalls.some((c) => c.url === '/api/products/prod-paused-empty')).toBe(true));

    // Delete flow: edit prod-edit-1 first so deleting it hits `if (editingProductId === id) resetProductForm()`
    fireEvent.click(screen.getAllByRole('button', { name: /^Edit$/i })[0]);
    fireEvent.click(screen.getAllByRole('button', { name: /^Delete$/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));
    fireEvent.click(screen.getAllByRole('button', { name: /^Delete$/i })[0]);
    failMode = 'delete';
    fireEvent.click(screen.getByRole('button', { name: /Confirm delete/i }));
    await waitFor(() => expect(apiCalls.some((c) => c.method === 'DELETE')).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: /Confirm delete/i }));
    await waitFor(() => expect(apiCalls.filter((c) => c.method === 'DELETE').length).toBe(2));

    // Also delete prod-paused-empty when NOT editing it (hits implicit else of `if (editingProductId === id)`)
    fireEvent.click(screen.getAllByRole('button', { name: /^Delete$/i })[1]);
    fireEvent.click(screen.getByRole('button', { name: /Confirm delete/i }));
    await waitFor(() => expect(apiCalls.filter((c) => c.method === 'DELETE').length).toBe(3));

    // Jump to document checklist from product without baseline (creates fallback rule) and product with baseline
    fireEvent.click(screen.getAllByRole('button', { name: /Document checklist/i })[1]);
    expect(await screen.findByText(/Checklist Rules/i)).toBeInTheDocument();

    // Jump back to products and click doc checklist on prod-edit-1 (baseline match with 1 country) -> then click again (existing own rule match)
    fireEvent.click(screen.getByRole('button', { name: /My Financing Products/i }));
    fireEvent.click(screen.getAllByRole('button', { name: /Document checklist/i })[0]);
    expect(await screen.findByText(/Checklist Rules/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /My Financing Products/i }));
    fireEvent.click(screen.getAllByRole('button', { name: /Document checklist/i })[0]);
    expect(await screen.findByText(/Checklist Rules/i)).toBeInTheDocument();
  });

  it('exercises Methodologies editor (all size tiers, guarantee caps, weights, thresholds, save/error), Classification rules + audited override, and Document rules CRUD', async () => {
    const apiCalls: Array<{ method: string; url: string; body?: Record<string, unknown> }> = [];
    const baseWs = makeSeedWorkspace({
      userId: 'usr-admin-1',
      userName: 'Alex Chen (Ops Admin)',
      organizationId: 'org-platform-admin',
      accountType: 'admin' as unknown as AccountType,
      role: 'operations_admin',
    });

    const ws: WorkspacePayload = {
      ...baseWs,
      riskMethodologyProfiles: [
        ...baseWs.riskMethodologyProfiles.map((p) =>
          p.institutionType === 'guarantee_fund'
            ? {
                ...p,
                dataRetentionDays: undefined,
                guaranteeCoverageMaxBySize: {
                  micro: undefined as unknown as number,
                  small: 80,
                  medium: 70,
                  large: 50,
                },
              }
            : p
        ),
        {
          ...baseWs.riskMethodologyProfiles[0],
          id: 'prof-custom-inst',
          institutionType: 'custom_inst' as unknown as 'commercial_bank',
          approvalStatus: 'custom_state' as unknown as 'draft',
          name: 'Custom Institution Model',
        },
      ],
      companies: [
        { ...baseWs.companies[0], sizeClassificationStatus: 'confirmed' },
        { ...baseWs.companies[1], sizeClassificationStatus: 'ambiguous_review_required', annualTurnover: 0, balanceSheetTotal: 0 },
        { ...baseWs.companies[2], sizeClassificationStatus: 'overridden', companySize: 'enterprise' as unknown as 'large' },
      ],
      classificationHistory: [
        {
          id: 'ch-1',
          companyId: baseWs.companies[0].id,
          previousSize: 'micro',
          newSize: 'small',
          ambiguousFlag: false,
          explanation: 'Headcount increased',
          changedBy: 'Alex Chen',
          changedAt: '2026-11-10T10:00:00Z',
        },
        {
          id: 'ch-2',
          companyId: 'comp-unknown-id',
          previousSize: null,
          newSize: 'medium',
          ambiguousFlag: true,
          explanation: 'Initial classification',
          changedBy: 'System',
          changedAt: '2026-11-09T10:00:00Z',
        },
      ],
    };

    let failOnce = false;

    const { container } = await renderPage(<MethodologyAdminPage />, {
      route: '/admin/methodology?tab=invalid_tab',
      pathPattern: '/admin/methodology',
      session: PRESET_SESSIONS.adminOps,
      workspace: ws,
      fetchHandler: (url, init) => {
        if (
          url.startsWith('/api/admin/risk-profiles/') ||
          url === '/api/admin/classification-rules' ||
          url.includes('/classify-override') ||
          url === '/api/document-requirements'
        ) {
          const body = init?.body ? JSON.parse(String(init.body)) : undefined;
          apiCalls.push({ method: init?.method || 'GET', url, body });
          if (failOnce) {
            failOnce = false;
            return makeJsonResponse({ error: 'Save failed' }, 400);
          }
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    // Invalid tab falls back to methodologies
    expect(await screen.findByText(/Select Institution Profile/i)).toBeInTheDocument();

    // Select Guarantee Fund profile to hit guaranteeCoverageMaxBySize inputs
    const gfBtn = screen.getByRole('button', { name: /Guarantee Fund/i });
    fireEvent.click(gfBtn);

    // Edit version, approvalStatus, retentionDays (valid & 0 -> 2555)
    const textInputs = container.querySelectorAll('input[type="text"]');
    fireEvent.change(textInputs[0], { target: { value: 'v2.1-beta' } });
    const approvalSel = container.querySelector('select')!;
    fireEvent.change(approvalSel, { target: { value: 'institution_approved' } });
    const numInputs = Array.from(container.querySelectorAll('input[type="number"]')) as HTMLInputElement[];
    // Retention days
    fireEvent.change(numInputs[0], { target: { value: '' } });
    fireEvent.change(numInputs[0], { target: { value: '1825' } });

    // Switch size tiers
    fireEvent.click(screen.getByRole('button', { name: /Micro Enterprise/i }));
    fireEvent.click(screen.getByRole('button', { name: /Medium Enterprise/i }));
    fireEvent.click(screen.getByRole('button', { name: /Large \/ Key Account/i }));
    fireEvent.click(screen.getByRole('button', { name: /Small Enterprise/i }));

    // Edit quant weight, dimension weight (triggers != 100 warning), thresholds, and guarantee cap (set '5' then '0' for || 0 branches even when initially 0, then positive)
    const activeNumInputs = Array.from(container.querySelectorAll('input[type="number"]:not([disabled])')) as HTMLInputElement[];
    activeNumInputs.forEach((inp, idx) => {
      if (idx >= 1) {
        fireEvent.change(inp, { target: { value: '5' } });
        fireEvent.change(inp, { target: { value: '0' } });
      }
      if (idx === 1) fireEvent.change(inp, { target: { value: '65' } }); // quant weight
      else if (idx === 2) fireEvent.change(inp, { target: { value: '5' } }); // dimension weight -> total != 100
      else if (idx > 2) fireEvent.change(inp, { target: { value: '12' } }); // thresholds & guarantee caps
    });
    expect(screen.getByText(/\(Adjust to 100%\)/i)).toBeInTheDocument();

    // Save methodology (error then success)
    failOnce = true;
    fireEvent.click(screen.getByRole('button', { name: /Save Methodology/i }));
    await waitFor(() => expect(apiCalls.some((c) => c.url.includes('/risk-profiles/'))).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: /Save Methodology/i }));
    await waitFor(() => expect(apiCalls.filter((c) => c.url.includes('/risk-profiles/')).length).toBe(2));

    // Switch to Classification tab
    fireEvent.click(screen.getByRole('button', { name: /SME Size Rules & Manual Overrides/i }));
    expect(await screen.findByText(/SME Size Classification Rules by Jurisdiction/i)).toBeInTheDocument();
    expect(screen.getByText(/Review required/i)).toBeInTheDocument();
    expect(screen.getByText(/Overridden/i)).toBeInTheDocument();
    expect(screen.getByText('comp-unknown-id')).toBeInTheDocument();

    // Change jurisdiction rule selector & edit all 9 threshold numeric inputs
    const jurSelect = screen.getByLabelText(/Select jurisdiction rule/i);
    const jurOpts = within(jurSelect).getAllByRole('option');
    if (jurOpts.length > 1) {
      fireEvent.change(jurSelect, { target: { value: (jurOpts[1] as HTMLOptionElement).value } });
    }
    const ruleNumInputs = Array.from(container.querySelectorAll('input[type="number"]')) as HTMLInputElement[];
    ruleNumInputs.forEach((inp) => {
      fireEvent.change(inp, { target: { value: '0' } });
      fireEvent.change(inp, { target: { value: '150' } });
    });
    failOnce = true;
    fireEvent.click(screen.getByRole('button', { name: /Save Jurisdiction Rule/i }));
    await waitFor(() => expect(apiCalls.some((c) => c.url === '/api/admin/classification-rules')).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: /Save Jurisdiction Rule/i }));
    await waitFor(() => expect(apiCalls.filter((c) => c.url === '/api/admin/classification-rules').length).toBe(2));

    // Manual override: empty reason -> error toast
    fireEvent.click(screen.getByRole('button', { name: /Apply Audited Size Override/i }));
    expect(await screen.findByText(/Enter a justification before overriding/i)).toBeInTheDocument();

    // Select target company & new size, enter reason -> error then success
    const classSelects = Array.from(container.querySelectorAll('select'));
    fireEvent.change(classSelects[1], { target: { value: ws.companies[0].id } });
    fireEvent.change(classSelects[2], { target: { value: 'medium' } });
    fireEvent.change(screen.getByPlaceholderText(/Subsidiary of parent industrial group/i), {
      target: { value: 'Group consolidated revenue exceeds threshold' },
    });
    failOnce = true;
    fireEvent.click(screen.getByRole('button', { name: /Apply Audited Size Override/i }));
    await waitFor(() => expect(apiCalls.some((c) => c.url.includes('/classify-override'))).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: /Apply Audited Size Override/i }));
    await waitFor(() => expect(apiCalls.filter((c) => c.url.includes('/classify-override')).length).toBe(2));

    // Switch to Documents tab -> click another rule in left sidebar (hits L1937), Add rule, edit fields, Add item, edit item, toggle required, remove item, save (error + success)
    fireEvent.click(screen.getByRole('button', { name: /Document Requirements/i }));
    expect(await screen.findByText(/Checklist Rules/i)).toBeInTheDocument();
    const ruleBtns = screen.getAllByRole('button', { name: /items/i });
    if (ruleBtns.length > 1) {
      fireEvent.click(ruleBtns[1]);
    }

    fireEvent.click(screen.getByRole('button', { name: /Add rule/i }));
    const docSelects = Array.from(container.querySelectorAll('select'));
    fireEvent.change(docSelects[0], { target: { value: 'credit_line' } });
    const docTextInputs = Array.from(container.querySelectorAll('input[type="text"]')) as HTMLInputElement[];
    // Country scope: clear -> 'ALL', then 'CH'
    fireEvent.change(docTextInputs[0], { target: { value: '' } });
    fireEvent.change(docTextInputs[0], { target: { value: 'ch' } });
    // Title
    fireEvent.change(docTextInputs[1], { target: { value: 'Custom Swiss Credit Line Checklist' } });

    // Add item, edit item label/category/required, remove second item
    fireEvent.click(screen.getByRole('button', { name: /Add item/i }));
    const itemTextInputs = Array.from(container.querySelectorAll('input[type="text"]')) as HTMLInputElement[];
    fireEvent.change(itemTextInputs[itemTextInputs.length - 1], { target: { value: 'Audited balance sheet' } });
    const itemSelects = Array.from(container.querySelectorAll('select'));
    fireEvent.change(itemSelects[itemSelects.length - 1], { target: { value: 'Financial' } });
    const reqCheckboxes = Array.from(container.querySelectorAll('input[type="checkbox"]'));
    fireEvent.click(reqCheckboxes[reqCheckboxes.length - 1]);
    const removeBtns = screen.getAllByTitle(/Remove checklist item/i);
    fireEvent.click(removeBtns[removeBtns.length - 1]);

    failOnce = true;
    fireEvent.click(screen.getByRole('button', { name: /Save Document Rules/i }));
    await waitFor(() => expect(apiCalls.some((c) => c.url === '/api/document-requirements')).toBe(true));
    fireEvent.click(screen.getByRole('button', { name: /Save Document Rules/i }));
    await waitFor(() => expect(apiCalls.filter((c) => c.url === '/api/document-requirements').length).toBe(2));

    // Switching back to methodologies clears `?tab=`
    fireEvent.click(screen.getByRole('button', { name: /Institution Risk Methodologies/i }));
    expect(screen.getByTestId('location-probe')).toHaveTextContent('/admin/methodology');
  });

  it('covers lender role (otherMarketplaceProducts, empty own products, clone baseline doc rule, read-only methodology/rules) and French localization', async () => {
    const baseWs = makeSeedWorkspace({
      userId: 'usr-lender-helvetia',
      userName: 'Marc Weber',
      organizationId: 'org-lender-helvetia',
      accountType: 'lender',
      role: 'credit_analyst',
    });
    const ws: WorkspacePayload = {
      ...baseWs,
      products: baseWs.products.filter((p) => p.lenderOrgId !== 'org-lender-helvetia'),
    };

    await renderPage(<MethodologyAdminPage />, {
      route: '/admin/methodology?tab=products',
      pathPattern: '/admin/methodology',
      session: PRESET_SESSIONS.lenderHelvetia,
      lang: 'fr',
      workspace: ws,
    });

    // Empty own products + other marketplace products section shown in French
    expect(await screen.findByText(/Aucun produit de financement configuré pour cet établissement/i)).toBeInTheDocument();
    expect(screen.getByText(/Autres établissements participants/i)).toBeInTheDocument();

    // Methodologies tab in French -> read-only button for credit_analyst
    fireEvent.click(screen.getByRole('button', { name: /Méthodologies par établissement/i }));
    expect(screen.getByText(/Lecture seule \(rôle restreint\)/i)).toBeInTheDocument();

    // Classification tab -> Operations Admin required label
    fireEvent.click(screen.getByRole('button', { name: /Règles de taille PME/i }));
    expect(screen.getByText(/Rôle Admin requis/i)).toBeInTheDocument();

    // Documents tab -> clone baseline rule for lender institution
    fireEvent.click(screen.getByRole('button', { name: /Exigences documentaires/i }));
    const cloneBtn = await screen.findByRole('button', { name: /Personnaliser pour mon établissement/i });
    fireEvent.click(cloneBtn);
    expect(await screen.findByText(/Votre règle/i)).toBeInTheDocument();
  });

  it('renders empty documents checklist fallback when documentRequirementRules is empty', async () => {
    const baseWs = makeSeedWorkspace({
      userId: 'usr-admin-1',
      userName: 'Alex Chen (Ops Admin)',
      organizationId: 'org-platform-admin',
      accountType: 'admin' as unknown as AccountType,
      role: 'operations_admin',
    });
    await renderPage(<MethodologyAdminPage />, {
      route: '/admin/methodology?tab=documents',
      pathPattern: '/admin/methodology',
      session: PRESET_SESSIONS.adminOps,
      workspace: { ...baseWs, documentRequirementRules: [] },
    });
    expect(await screen.findByText(/Select or add a document requirement checklist rule/i)).toBeInTheDocument();
  });

  it('covers French taxonomy/unknown institution/size/approval fallbacks, lender resetProductForm, admin empty institutionOrgs, and missing orgName fallback in doc rules', async () => {
    const lenderWs = makeSeedWorkspace({
      userId: 'usr-lender-helvetia',
      userName: 'Marc Weber',
      organizationId: '',
      accountType: 'lender',
      role: 'credit_analyst',
    });
    lenderWs.products = [
      {
        id: 'prod-lender-fr-1',
        lenderOrgId: '',
        lenderName: 'Ghost Bank',
        name: 'Produit Factoring FR',
        financingType: 'debt_loan',
        eligibleTaxonomyIds: [FINANCING_TAXONOMY_ITEMS[0].id],
        eligibleCountries: ['CH'],
        currencies: ['CHF'],
        minAmount: 50000,
        maxAmount: 500000,
        indicativeTermRange: '12-36 mois',
        summary: 'Résumé',
        isDemoProduct: true,
        active: true,
      },
    ];
    lenderWs.riskMethodologyProfiles = [
      ...lenderWs.riskMethodologyProfiles,
      {
        ...lenderWs.riskMethodologyProfiles[0],
        id: 'prof-fr-unknown',
        institutionType: 'unknown_inst_fr' as unknown as 'commercial_bank',
        approvalStatus: 'unknown_approval_fr' as unknown as 'draft',
        name: 'Modèle inconnu',
      },
    ];
    lenderWs.companies = [
      { ...lenderWs.companies[0], companySize: 'unknown_size_fr' as unknown as 'small' },
    ];

    const { unmount } = await renderPage(<MethodologyAdminPage />, {
      route: '/admin/methodology?tab=products',
      pathPattern: '/admin/methodology',
      session: PRESET_SESSIONS.lenderHelvetia,
      lang: 'fr',
      workspace: lenderWs,
    });

    // Lender edits own product and cancels edit (hits lender branch of resetProductForm) + French taxonomy label
    expect(await screen.findByText('Produit Factoring FR')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Modifier$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Annuler$/i }));

    // Methodologies & Classification in French with unknown institutionType, approvalStatus, companySize
    fireEvent.click(screen.getByRole('button', { name: /Méthodologies par établissement/i }));
    expect(screen.getByText('unknown_inst_fr')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Règles de taille PME/i }));
    expect(screen.getByText('unknown_size_fr')).toBeInTheDocument();

    // Documents tab with actor organizationId absent from organizations -> hits tr('Institution', 'Établissement') in both clone and add rule
    fireEvent.click(screen.getByRole('button', { name: /Exigences documentaires/i }));
    fireEvent.click(screen.getByRole('button', { name: /Personnaliser pour mon établissement/i }));
    fireEvent.click(screen.getByRole('button', { name: /Ajouter une règle/i }));
    unmount();

    // Admin with empty organizations & non-empty actor.organizationId -> hits L187 fallback
    const adminEmptyOrgsWithId = makeSeedWorkspace({
      userId: 'usr-admin-1',
      userName: 'Alex Chen',
      organizationId: 'org-platform-admin',
      accountType: 'admin' as unknown as AccountType,
      role: 'operations_admin',
    });
    adminEmptyOrgsWithId.organizations = [];
    const { unmount: unmountAdmin1 } = await renderPage(<MethodologyAdminPage />, {
      route: '/admin/methodology?tab=products',
      pathPattern: '/admin/methodology',
      session: PRESET_SESSIONS.adminOps,
      workspace: adminEmptyOrgsWithId,
    });
    expect(await screen.findByText(/All Configured Institution Products/i)).toBeInTheDocument();
    unmountAdmin1();

    // Admin with empty organizations & empty actor.organizationId -> hits `|| ''` in resetProductForm (L215)
    const adminEmptyOrgs = makeSeedWorkspace({
      userId: 'usr-admin-1',
      userName: 'Alex Chen',
      organizationId: '',
      accountType: 'admin' as unknown as AccountType,
      role: 'operations_admin',
    });
    adminEmptyOrgs.organizations = [];
    await renderPage(<MethodologyAdminPage />, {
      route: '/admin/methodology?tab=products',
      pathPattern: '/admin/methodology',
      session: PRESET_SESSIONS.adminOps,
      workspace: adminEmptyOrgs,
    });
    expect(await screen.findByText(/All Configured Institution Products/i)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: /^Edit$/i })[0]);
    fireEvent.click(screen.getByRole('button', { name: /Cancel edit/i }));
  });
});

// ===========================================================================
// 9. AuditLogPage
// ===========================================================================
describe('AuditLogPage', () => {
  it('renders audit logs and filters by category in EN and FR', async () => {
    const ws = makeSeedWorkspace(undefined, {
      auditLogs: [
        {
          id: 'al-1',
          organizationId: 'org-biz-alpine',
          actorUserId: 'usr-biz-alpine',
          actorName: 'Claire Keller',
          actorRole: 'business_owner',
          actionType: 'application_submitted',
          entityType: 'FinancingApplication',
          entityId: 'FIN-2026-000145',
          summary: 'Submitted financing request',
          timestamp: '2026-11-18T10:00:00Z',
        },
        {
          id: 'al-2',
          organizationId: 'org-biz-alpine',
          actorUserId: 'usr-biz-alpine',
          actorName: 'Claire Keller',
          actorRole: 'business_owner',
          actionType: 'document_uploaded',
          entityType: 'DocumentRecord',
          entityId: 'doc-1',
          summary: 'Uploaded FY 2025 balance sheet',
          timestamp: '2026-11-17T09:00:00Z',
        },
      ],
    });

    await renderPage(<AuditLogPage />, {
      route: '/audit-log',
      pathPattern: '/audit-log',
      workspace: ws,
    });

    expect(await screen.findByText(/Organization Audit Log/i)).toBeInTheDocument();
    expect(screen.getByText('Submitted financing request')).toBeInTheDocument();
    expect(screen.getByText('Uploaded FY 2025 balance sheet')).toBeInTheDocument();

    const filterSelect = screen.getByRole('combobox');
    fireEvent.change(filterSelect, { target: { value: 'document' } });
    expect(screen.queryByText('Submitted financing request')).not.toBeInTheDocument();
    expect(screen.getByText('Uploaded FY 2025 balance sheet')).toBeInTheDocument();
  });

  it('renders French audit log cleanly with empty logs', async () => {
    await renderPage(<AuditLogPage />, {
      route: '/audit-log',
      pathPattern: '/audit-log',
      lang: 'fr',
      workspace: makeSeedWorkspace(undefined, { auditLogs: [] }),
    });
    expect(await screen.findByText(/Journal d’audit de l’organisation/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 10. DocumentCentrePage
// ===========================================================================
describe('DocumentCentrePage', () => {
  it('exercises business upload (missing file, normal, duplicate, version replacement, error), filtering, preview, download, and sharing modal', async () => {
    const apiCalls: Array<{ method: string; url: string; body?: unknown }> = [];
    const docs: DocumentRecord[] = [
      {
        id: 'doc-1',
        applicationId: 'FIN-2026-000145',
        companyId: 'comp-alpine',
        organizationId: 'org-biz-alpine',
        filename: 'FY2025_Financials.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 102400,
        category: 'Financial',
        reportingPeriod: 'FY 2025',
        currency: 'CHF',
        status: 'uploaded',
        version: 2,
        checksum: 'c1',
        isDuplicate: true,
        reviewNotes: 'Check page 4',
        uploadedAt: '2026-11-18T10:00:00Z',
        expiresAt: '2027-12-31',
        uploadedBy: 'Claire Keller',
        linkedRequestIds: ['FIN-2026-000145'],
        sharedWithOrgIds: ['org-lender-helvetia'],
        extractedCandidates: [],
      },
      {
        id: 'doc-2',
        applicationId: 'GENERAL-VAULT',
        companyId: 'comp-alpine',
        organizationId: 'org-biz-alpine',
        filename: 'Expired_Tax_Certificate.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 51200,
        category: 'Company',
        reportingPeriod: 'FY 2024',
        currency: '',
        status: 'expired',
        checksum: 'c2',
        isDuplicate: false,
        uploadedAt: '',
        expiresAt: '2024-01-01',
        uploadedBy: 'Claire Keller',
        extractedCandidates: [],
      },
      {
        id: 'doc-no-appid',
        applicationId: '',
        companyId: 'comp-alpine',
        organizationId: 'org-biz-alpine',
        filename: 'General_Memo.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 1000,
        category: 'Business and Legal',
        reportingPeriod: 'FY 2025',
        currency: 'CHF',
        status: 'uploaded',
        version: 0,
        checksum: 'c4',
        isDuplicate: false,
        uploadedAt: '2026-11-18T10:00:00Z',
        uploadedBy: 'Claire Keller',
        extractedCandidates: [],
      },
      {
        id: 'doc-3',
        applicationId: 'APP-2026-014',
        companyId: 'comp-alpine',
        organizationId: 'org-biz-alpine',
        filename: 'Pending_Missing_Guarantee.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 0,
        category: 'Guarantee',
        reportingPeriod: 'FY 2026',
        currency: 'EUR',
        status: 'missing',
        checksum: '',
        isDuplicate: false,
        uploadedAt: '',
        uploadedBy: '',
        extractedCandidates: [],
      },
    ];

    let uploadMode: 'normal' | 'duplicate' | 'error' = 'normal';
    let failPreview = false;
    let failSharing = false;

    const ws = makeSeedWorkspace(undefined, { documents: docs });

    const { container } = await renderPage(<DocumentCentrePage />, {
      route: '/documents',
      pathPattern: '/documents',
      workspace: ws,
      fetchHandler: (url, init) => {
        if (url === '/api/documents/upload') {
          apiCalls.push({ method: 'POST', url });
          if (uploadMode === 'error') return makeJsonResponse({ error: 'Upload rejected' }, 400);
          return makeJsonResponse({
            document: {
              ...docs[0],
              id: 'doc-uploaded',
              filename: 'new-upload.pdf',
              version: uploadMode === 'duplicate' ? 1 : 0,
              isDuplicate: uploadMode === 'duplicate',
            },
          });
        }
        if (url.includes('/preview')) {
          if (failPreview) return makeJsonResponse({ error: 'Preview unavailable' }, 500);
          return makeJsonResponse({ document: { ...docs[0], version: 0 }, previewText: 'PDF preview body' });
        }
        if (url.includes('/sharing')) {
          apiCalls.push({ method: 'PATCH', url, body: JSON.parse(String(init?.body)) });
          if (failSharing) return makeJsonResponse({ error: 'Sharing failed' }, 400);
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    expect(await screen.findByRole('heading', { name: /^Shared Document Centre$/i })).toBeInTheDocument();
    expect(screen.getByText(/Duplicate checksum flagged/i)).toBeInTheDocument();
    expect(screen.getByText(/Check page 4/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Reusable Vault/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Pending upload/i).length).toBeGreaterThan(0);

    // 1. Submit upload without file -> error toast
    fireEvent.click(screen.getByRole('button', { name: /Upload File/i }));
    expect(await screen.findByText(/Please select a file/i)).toBeInTheDocument();

    // 2. Fill upload metadata & attach file -> normal upload (also test empty files -> null, and empty currency fallback)
    const form = screen.getByRole('button', { name: /Upload File/i }).closest('form')!;
    const formSelects = within(form).getAllByRole('combobox');
    fireEvent.change(formSelects[0], { target: { value: 'Company' } });
    fireEvent.change(formSelects[1], { target: { value: ws.applications[0].id } });
    fireEvent.change(formSelects[2], { target: { value: '' } });
    fireEvent.change(screen.getByPlaceholderText(/FY 2025 or Q1 2026/i), { target: { value: 'Q1 2026' } });
    const dateInput = form.querySelector('input[type="date"]') as HTMLInputElement;
    fireEvent.change(dateInput, { target: { value: '2027-06-30' } });
    const fileInput = form.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [] } });
    const mockFile = new File(['hello'], 'new-upload.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInput, { target: { files: [mockFile] } });
    fireEvent.click(screen.getByRole('button', { name: /Upload File/i }));
    await waitFor(() => expect(apiCalls.some((c) => c.url === '/api/documents/upload')).toBe(true));

    // 3. Version replacement mode: click History -> Cancel -> click History again -> upload duplicate -> upload error
    const versionBtns = screen.getAllByTitle(/Upload New Version/i);
    fireEvent.click(versionBtns[0]);
    expect(screen.getByText(/Upload New Document Version/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Cancel version replacement/i }));
    expect(screen.getByText(/Upload to Shared Document Centre/i)).toBeInTheDocument();

    fireEvent.click(versionBtns[0]);
    uploadMode = 'duplicate';
    fireEvent.change(fileInput, { target: { files: [mockFile] } });
    fireEvent.click(within(form).getByRole('button', { name: /Upload New Version/i }));
    await waitFor(() => expect(screen.getAllByText(/duplicate checksum flagged/i).length).toBeGreaterThanOrEqual(2));

    uploadMode = 'error';
    fireEvent.change(fileInput, { target: { files: [mockFile] } });
    fireEvent.click(screen.getByRole('button', { name: /Upload File/i }));
    await waitFor(() => expect(screen.getByText(/Upload rejected/i)).toBeInTheDocument());

    // 4. Category sidebar, Status dropdown, Search input + empty table state
    fireEvent.click(screen.getByRole('button', { name: /Financial/i }));
    expect(screen.getByText('FY2025_Financials.pdf')).toBeInTheDocument();
    expect(screen.queryByText('Expired_Tax_Certificate.pdf')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /All Documents/i }));

    const allSelects = screen.getAllByRole('combobox');
    const statusSelect = allSelects[allSelects.length - 1];
    fireEvent.change(statusSelect, { target: { value: 'expired' } });
    expect(screen.getByText('Expired_Tax_Certificate.pdf')).toBeInTheDocument();
    fireEvent.change(statusSelect, { target: { value: 'ALL' } });

    const searchInput = screen.getByPlaceholderText(/Search filename, period, request ID/i);
    fireEvent.change(searchInput, { target: { value: 'FY2025' } });
    expect(screen.getByText('FY2025_Financials.pdf')).toBeInTheDocument();
    fireEvent.change(searchInput, { target: { value: 'no-doc-match-999' } });
    expect(screen.getByText(/No documents match the current filters/i)).toBeInTheDocument();
    fireEvent.change(searchInput, { target: { value: '' } });

    // 5. Preview modal (error, then success + Download Full File + close) & row download
    failPreview = true;
    fireEvent.click(screen.getAllByTitle(/^Preview$/i)[0]);
    await waitFor(() => expect(screen.getByText(/Preview unavailable/i)).toBeInTheDocument());

    failPreview = false;
    fireEvent.click(screen.getAllByTitle(/^Preview$/i)[0]);
    expect(await screen.findByText('PDF preview body')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Download Full File/i }));
    const previewDialog = screen.getByRole('dialog');
    const closePreviewBtn = within(previewDialog).getAllByRole('button')[0];
    fireEvent.click(closePreviewBtn);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Direct row download
    fireEvent.click(screen.getAllByTitle(/^Download$/i)[0]);

    // 6. Sharing modal: test doc with applicationId (doc-3), doc with GENERAL-VAULT (doc-2), doc with linkedRequestIds (doc-1)
    const shareBtns = screen.getAllByTitle(/Manage Consent & Links/i);
    fireEvent.click(shareBtns[3]); // doc-3 (applicationId !== GENERAL-VAULT)
    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));
    fireEvent.click(shareBtns[1]); // doc-2 (GENERAL-VAULT)
    const dialog2 = screen.getByRole('dialog');
    fireEvent.click(within(dialog2).getAllByRole('button')[0]); // X close

    fireEvent.click(shareBtns[0]); // doc-1
    const shareDialog = screen.getByRole('dialog');
    const checkboxes = within(shareDialog).getAllByRole('checkbox');
    // Toggle bank checkbox off & on, app checkbox off & on
    fireEvent.click(checkboxes[0]);
    fireEvent.click(checkboxes[0]);
    fireEvent.click(checkboxes[checkboxes.length - 1]);
    fireEvent.click(checkboxes[checkboxes.length - 1]);

    failSharing = true;
    fireEvent.click(screen.getByRole('button', { name: /Save Consent & Links/i }));
    await waitFor(() => expect(screen.getByText(/Sharing failed/i)).toBeInTheDocument());

    failSharing = false;
    fireEvent.click(screen.getByRole('button', { name: /Save Consent & Links/i }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('covers Lender & Investor views (hides upload form, exercises Accept status success & error) and French labels + empty apps in sharing modal', async () => {
    let failStatus = true;
    const baseWs = makeSeedWorkspace({
      userId: 'usr-lender-helvetia',
      userName: 'Marc Weber',
      organizationId: 'org-lender-helvetia',
      accountType: 'lender',
      role: 'credit_analyst',
    });
    const docs: DocumentRecord[] = [
      {
        ...baseWs.documents[0],
        id: 'doc-lender-1',
        status: 'awaiting_review',
        category: 'Financial',
      },
    ];

    const { unmount } = await renderPage(<DocumentCentrePage />, {
      route: '/documents?category=Financial&status=awaiting_review',
      pathPattern: '/documents',
      session: PRESET_SESSIONS.lenderHelvetia,
      lang: 'fr',
      workspace: { ...baseWs, documents: docs },
      fetchHandler: (url, init) => {
        if (url.includes('/status') && init?.method === 'PATCH') {
          if (failStatus) {
            failStatus = false;
            return makeJsonResponse({ error: 'Status error' }, 400);
          }
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    expect(await screen.findByText(/Centre documentaire partagé/i)).toBeInTheDocument();
    expect(screen.queryByText(/Importer le fichier/i)).not.toBeInTheDocument();

    const acceptBtn = screen.getByRole('button', { name: /Accepter/i });
    fireEvent.click(acceptBtn); // error
    await waitFor(() => expect(screen.getByText(/Status error/i)).toBeInTheDocument());
    fireEvent.click(acceptBtn); // success
    await waitFor(() => expect(screen.getByText(/Document marqué comme/i)).toBeInTheDocument());
    unmount();

    // Investor portalType check + business sharing modal with applications: []
    const invWs = makeSeedWorkspace({
      userId: 'usr-inv-1',
      userName: 'Kenji Tanaka',
      organizationId: 'org-inv-horizon',
      accountType: 'investor',
      role: 'investor_analyst',
    });
    const { unmount: unmountInv } = await renderPage(<DocumentCentrePage />, {
      route: '/documents',
      pathPattern: '/documents',
      session: PRESET_SESSIONS.investorHorizon,
      workspace: invWs,
    });
    expect(await screen.findByText(/Shared Document Centre/i)).toBeInTheDocument();
    unmountInv();

    // Business with 0 applications -> empty applications text in sharing modal & EUR fallback currency
    const bizNoApps = makeSeedWorkspace(undefined, { applications: [], documents: docs });
    const { unmount: unmountNoApps } = await renderPage(<DocumentCentrePage />, {
      route: '/documents',
      pathPattern: '/documents',
      lang: 'fr',
      workspace: bizNoApps,
      fetchHandler: (url) => {
        if (url === '/api/documents/upload') {
          return makeJsonResponse({
            document: { ...docs[0], id: 'doc-fr-v0', filename: 'fr-upload.pdf', version: 0, isDuplicate: false },
          });
        }
        return undefined;
      },
    });
    const frForm = screen.getByRole('button', { name: /Importer le fichier/i }).closest('form')!;
    const frFile = frForm.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(frFile, { target: { files: [new File(['a'], 'fr-upload.pdf', { type: 'application/pdf' })] } });
    fireEvent.click(screen.getByRole('button', { name: /Importer le fichier/i }));
    await waitFor(() => expect(screen.getByText(/fr-upload\.pdf/i)).toBeInTheDocument());
    fireEvent.click(screen.getAllByTitle(/Gérer le partage et les liens/i)[0]);
    expect(await screen.findByText(/Aucune demande de financement active/i)).toBeInTheDocument();
    unmountNoApps();

    // Business with app currency fallback (GBP) & empty app id option + cleared workflowCurrency
    const WithClearedWorkflowCurrency: React.FC<{ children: React.ReactNode }> = ({ children }) => {
      const { workflowCurrency, clearWorkflowCurrency } = useWorkflowCurrency();
      const [ready, setReady] = React.useState(false);
      React.useEffect(() => {
        if (workflowCurrency !== '') {
          clearWorkflowCurrency();
        } else if (!ready) {
          setReady(true);
        }
      }, [workflowCurrency, clearWorkflowCurrency, ready]);
      return ready ? <>{children}</> : null;
    };

    const bizAppCurr = makeSeedWorkspace(undefined, {
      applications: [{ ...baseWs.applications[0], id: '', currency: 'GBP' }],
      documents: docs,
    });
    const { unmount: unmountAppCurr } = await renderPage(
      <WithClearedWorkflowCurrency>
        <DocumentCentrePage />
      </WithClearedWorkflowCurrency>,
      {
        route: '/documents',
        pathPattern: '/documents',
        workspace: bizAppCurr,
      }
    );
    const form2 = (await screen.findByRole('button', { name: /Upload File/i })).closest('form')!;
    const sel2 = within(form2).getAllByRole('combobox');
    fireEvent.change(sel2[1], { target: { value: '' } });
    fireEvent.change(sel2[2], { target: { value: '' } }); // empty docCurrency + empty workflowCurrency -> hits 'EUR' fallback on L168
    const f2 = form2.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(f2, { target: { files: [new File(['b'], 'b.pdf', { type: 'application/pdf' })] } });
    fireEvent.click(screen.getByRole('button', { name: /Upload File/i }));
    await waitFor(() => expect(screen.getByText(/Uploaded "balance-sheet\.pdf"/i)).toBeInTheDocument());
    unmountAppCurr();

    // Empty applications + empty workflowCurrency -> hits 'EUR' fallback on L90
    const bizNoAppCleared = makeSeedWorkspace(undefined, {
      applications: [],
      documents: docs,
    });
    await renderPage(
      <WithClearedWorkflowCurrency>
        <DocumentCentrePage />
      </WithClearedWorkflowCurrency>,
      {
        route: '/documents',
        pathPattern: '/documents',
        workspace: bizNoAppCleared,
      }
    );
    expect(await screen.findByRole('heading', { name: /^Shared Document Centre$/i })).toBeInTheDocument();
  });
});

// ===========================================================================
// 11. MessagesPage
// ===========================================================================
describe('MessagesPage', () => {
  it('renders messages, ignores empty body submit, sends message, and covers empty state + French account type labels', async () => {
    const postCalls: Record<string, unknown>[] = [];
    const baseWs = makeSeedWorkspace();
    const extraOrgs = [
      ...baseWs.organizations,
      {
        ...baseWs.organizations[0],
        id: 'org-admin-demo',
        name: 'Governance Desk',
        accountType: 'admin' as unknown as AccountType,
      },
      {
        ...baseWs.organizations[0],
        id: 'org-custom-demo',
        name: 'Custom Entity',
        accountType: 'custom_type' as unknown as AccountType,
      },
    ];

    const { unmount } = await renderPage(<MessagesPage />, {
      route: '/messages',
      pathPattern: '/messages',
      workspace: { ...baseWs, organizations: extraOrgs },
      fetchHandler: (url, init) => {
        if (url === '/api/messages' && init?.method === 'POST') {
          postCalls.push(JSON.parse(String(init.body)));
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    expect(await screen.findByText(/Secure-Message Demo Inbox/i)).toBeInTheDocument();
    // Submit with empty body -> does NOT call API
    fireEvent.click(screen.getByRole('button', { name: /Send secure message/i }));
    expect(postCalls.length).toBe(0);

    // Select recipient, edit subject & body, submit
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'org-lender-helvetia' } });
    fireEvent.change(screen.getByDisplayValue(/APP-2026-014/i), { target: { value: 'Covenant update' } });
    fireEvent.change(screen.getByPlaceholderText(/Write a clarification/i), {
      target: { value: 'Updated Q4 financials attached.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send secure message/i }));

    await waitFor(() => {
      expect(postCalls.length).toBe(1);
      expect(postCalls[0].body).toBe('Updated Q4 financials attached.');
    });
    unmount();

    // Empty state + French accountTypeLabel branches (business, lender, investor, partner, admin, custom_type)
    await renderPage(<MessagesPage />, {
      route: '/messages',
      pathPattern: '/messages',
      lang: 'fr',
      workspace: { ...baseWs, messages: [], organizations: extraOrgs },
    });
    expect(await screen.findByText(/Aucun message pour le moment/i)).toBeInTheDocument();
    expect(screen.getByText(/Governance Desk \(administration\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Custom Entity \(custom_type\)/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 12. NotificationsPage
// ===========================================================================
describe('NotificationsPage', () => {
  it('renders unread & read notifications, marks all as read, hides button when all read, and shows empty state in FR', async () => {
    const postCalls: string[] = [];
    const wsUnread = makeSeedWorkspace(undefined, {
      notifications: [
        {
          id: 'notif-1',
          organizationId: 'org-biz-alpine',
          title: 'Access Granted',
          description: 'Helvetia Bank can view your dossier.',
          linkTo: '/documents',
          category: 'access',
          read: false,
          createdAt: '2026-11-18T10:00:00Z',
        },
        {
          id: 'notif-2',
          organizationId: 'org-biz-alpine',
          title: 'Older Notice',
          description: 'Previously read notice.',
          linkTo: '/audit-log',
          category: 'document',
          read: true,
          createdAt: '2026-11-17T10:00:00Z',
        },
      ],
    });

    const { unmount } = await renderPage(<NotificationsPage />, {
      route: '/notifications',
      pathPattern: '/notifications',
      workspace: wsUnread,
      fetchHandler: (url, init) => {
        if (url === '/api/notifications/read-all' && init?.method === 'POST') {
          postCalls.push(url);
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    expect(await screen.findByText('Access Granted')).toBeInTheDocument();
    expect(screen.getByText('Unread')).toBeInTheDocument();
    expect(screen.getByText('Read')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Mark all as read/i }));
    await waitFor(() => expect(postCalls.length).toBe(1));
    unmount();

    // All read -> button hidden
    const wsAllRead = makeSeedWorkspace(undefined, {
      notifications: [{ ...wsUnread.notifications[1] }],
    });
    const { unmount: unmount2 } = await renderPage(<NotificationsPage />, {
      route: '/notifications',
      pathPattern: '/notifications',
      workspace: wsAllRead,
    });
    expect(await screen.findByText('Older Notice')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Mark all as read/i })).not.toBeInTheDocument();
    unmount2();

    // Empty state in French
    await renderPage(<NotificationsPage />, {
      route: '/notifications',
      pathPattern: '/notifications',
      lang: 'fr',
      workspace: makeSeedWorkspace(undefined, { notifications: [] }),
    });
    expect(await screen.findByText(/Aucune notification/i)).toBeInTheDocument();
  });
});

// ===========================================================================
// 13. SettingsPage
// ===========================================================================
describe('SettingsPage', () => {
  it('exercises language switch, localization/jurisdiction/threshold save, emergency kill-switch (cancel, confirm, error), support ticket (success & error), demo switcher, JSON export, deletion placeholder, and reset modal', async () => {
    const apiCalls: Array<{ method: string; url: string; body?: Record<string, unknown> }> = [];
    let failKillSwitch = false;
    let failSupport = false;
    let failSwitch = false;

    const { container } = await renderPage(<SettingsPage />, {
      route: '/settings',
      pathPattern: '/settings',
      fetchHandler: (url, init) => {
        const body = init?.body ? JSON.parse(String(init.body)) : undefined;
        if (url === '/api/settings' && init?.method === 'PUT') {
          apiCalls.push({ method: 'PUT', url, body });
          return makeJsonResponse({ ok: true });
        }
        if (url === '/api/security/revoke-all-access' && init?.method === 'POST') {
          apiCalls.push({ method: 'POST', url, body });
          if (failKillSwitch) {
            failKillSwitch = false;
            return makeJsonResponse({ error: 'Kill-switch error' }, 500);
          }
          return makeJsonResponse({
            revokedSummary: {
              accessGrants: 2,
              businessPlanShares: 1,
              collateralShares: 1,
              magicLinks: 1,
              collaboratorAuthorizations: 1,
            },
          });
        }
        if (url === '/api/support/tickets' && init?.method === 'POST') {
          apiCalls.push({ method: 'POST', url, body });
          if (failSupport) {
            failSupport = false;
            return makeJsonResponse({ error: 'Support error' }, 500);
          }
          return makeJsonResponse({ ok: true });
        }
        if (url === '/api/auth/demo-session' && init?.method === 'POST') {
          apiCalls.push({ method: 'POST', url, body });
          if (failSwitch) {
            failSwitch = false;
            return makeJsonResponse({ error: 'Switch error' }, 403);
          }
          return makeJsonResponse({ token: 'mock-jwt-token' });
        }
        if (url === '/api/demo/reset' && init?.method === 'POST') {
          apiCalls.push({ method: 'POST', url });
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    expect(await screen.findByText(/Workspace, Language & Regional Settings/i)).toBeInTheDocument();

    // Language toggle FR -> EN
    fireEvent.click(screen.getByRole('button', { name: /Français \(FR\)/i }));
    expect(screen.getByText(/Paramètres de l’espace/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /English \(EN\)/i }));
    expect(screen.getByText(/Workspace, Language & Regional Settings/i)).toBeInTheDocument();

    // Main settings form inputs
    const mainForm = screen.getByRole('button', { name: /Save settings/i }).closest('form')!;
    const selects = within(mainForm).getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: 'fr-CH' } });
    fireEvent.change(selects[1], { target: { value: 'DD/MM/YYYY' } });
    fireEvent.change(selects[2], { target: { value: 'Europe/Zurich' } });
    fireEvent.change(selects[3], { target: { value: 'DE' } });
    fireEvent.change(selects[4], { target: { value: 'EUR' } });
    const numInputs = within(mainForm).getAllByRole('spinbutton');
    fireEvent.change(numInputs[0], { target: { value: '1.2' } });
    fireEvent.change(numInputs[1], { target: { value: '15' } });
    fireEvent.submit(mainForm);
    await waitFor(() => expect(apiCalls.some((c) => c.url === '/api/settings')).toBe(true));

    // Emergency Kill-Switch modal: Cancel -> Confirm (error) -> Confirm (success)
    fireEvent.click(screen.getByRole('button', { name: /Emergency: Revoke All External Access/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));

    failKillSwitch = true;
    fireEvent.click(screen.getByRole('button', { name: /Emergency: Revoke All External Access/i }));
    fireEvent.click(screen.getByRole('button', { name: /Revoke all external access now/i }));
    await waitFor(() => expect(screen.getByText(/Kill-switch error/i)).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: /Emergency: Revoke All External Access/i }));
    fireEvent.click(screen.getByRole('button', { name: /Revoke all external access now/i }));
    await waitFor(() => expect(screen.getByText(/Emergency Kill-Switch complete/i)).toBeInTheDocument());

    // Support ticket form: error + success
    fireEvent.change(screen.getByLabelText(/Support SLA Severity/i), { target: { value: 'sev1' } });
    fireEvent.change(screen.getByLabelText(/Ticket Subject/i), { target: { value: 'Access sync check' } });
    fireEvent.change(screen.getByLabelText(/Context \/ Details/i), { target: { value: 'Need diagnostic review' } });
    failSupport = true;
    fireEvent.click(screen.getByRole('button', { name: /Open Contextual Ticket/i }));
    await waitFor(() => expect(screen.getByText(/Support error/i)).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: /Open Contextual Ticket/i }));
    await waitFor(() => expect(screen.getByText(/Contextual support ticket logged/i)).toBeInTheDocument());

    // Demo Role Switcher: error + success
    failSwitch = true;
    const presetBtn = screen.getByRole('button', { name: /Helvetia Commercial Bank/i });
    fireEvent.click(presetBtn);
    await waitFor(() => expect(screen.getByText(/Switch error/i)).toBeInTheDocument());

    fireEvent.click(presetBtn);
    await waitFor(() => expect(screen.getByText(/Switched to Helvetia Commercial Bank/i)).toBeInTheDocument());

    // Export JSON + Deletion placeholder + Reset modal (Cancel & Confirm)
    fireEvent.click(screen.getByRole('button', { name: /Export organization data/i }));
    expect(screen.getByText(/Downloaded demo organization JSON export/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Request data deletion/i }));
    expect(screen.getByText(/Data deletion request placeholder logged/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Reset all demo data/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Reset all demo data/i }));
    fireEvent.click(screen.getByRole('button', { name: /Reset demo data/i }));
    await waitFor(() => expect(apiCalls.some((c) => c.url === '/api/demo/reset')).toBe(true));
  });

  it('exercises Lender & Investor Organization Profile & Mandate form (success + error), AI spreading credits, and null-workspace JSON export guard', async () => {
    const apiCalls: Array<{ url: string; body?: Record<string, unknown> }> = [];
    let failMandate = true;

    const lenderWs = makeSeedWorkspace({
      userId: 'usr-lender-helvetia',
      userName: 'Marc Weber',
      organizationId: 'org-lender-helvetia',
      accountType: 'lender',
      role: 'credit_analyst',
    });
    // Strip mandate & planTier & aiSpreadingCreditsRemaining to test fallbacks
    lenderWs.organizations = lenderWs.organizations.map((o) =>
      o.id === 'org-lender-helvetia'
        ? { ...o, mandate: undefined, planTier: undefined, aiSpreadingCreditsRemaining: undefined }
        : o
    );

    const { container, unmount } = await renderPage(<SettingsPage />, {
      route: '/settings',
      pathPattern: '/settings',
      session: PRESET_SESSIONS.lenderHelvetia,
      workspace: lenderWs,
      fetchHandler: (url, init) => {
        if (url === '/api/organizations/profile' && init?.method === 'PUT') {
          apiCalls.push({ url, body: JSON.parse(String(init.body)) });
          if (failMandate) {
            failMandate = false;
            return makeJsonResponse({ error: 'Mandate update failed' }, 400);
          }
          return makeJsonResponse({ ok: true });
        }
        return undefined;
      },
    });

    expect(await screen.findByText(/Institution Profile & Credit Mandate/i)).toBeInTheDocument();
    expect(screen.getByText(/AI Spreading Credits/i)).toBeInTheDocument();
    expect(screen.getByText('free_core')).toBeInTheDocument();
    expect(screen.getByText('25')).toBeInTheDocument();

    const mandateForm = screen.getByRole('button', { name: /Save organization profile & mandate/i }).closest('form')!;
    const inputs = within(mandateForm).getAllByRole('textbox');
    fireEvent.change(inputs[0], { target: { value: 'Helvetia Updated Bank' } });
    fireEvent.change(inputs[1], { target: { value: 'CH, DE, FR' } });
    fireEvent.change(inputs[2], { target: { value: 'CHF, EUR' } });
    fireEvent.change(inputs[3], { target: { value: 'Manufacturing, MedTech' } });
    fireEvent.change(within(mandateForm).getByRole('combobox'), { target: { value: 'conservative' } });
    const numInputs = within(mandateForm).getAllByRole('spinbutton');
    fireEvent.change(numInputs[0], { target: { value: '150000' } });
    fireEvent.change(numInputs[1], { target: { value: '5000000' } });

    fireEvent.click(screen.getByRole('button', { name: /Save organization profile & mandate/i }));
    await waitFor(() => expect(screen.getByText(/Mandate update failed/i)).toBeInTheDocument());

    fireEvent.click(screen.getByRole('button', { name: /Save organization profile & mandate/i }));
    await waitFor(() => expect(screen.getByText(/Organization profile & mandate updated/i)).toBeInTheDocument());
    unmount();

    // Investor mandate heading + French
    const invWs = makeSeedWorkspace({
      userId: 'usr-inv-1',
      userName: 'Kenji Tanaka',
      organizationId: 'org-inv-horizon',
      accountType: 'investor',
      role: 'investor_analyst',
    });
    const { unmount: unmountInv } = await renderPage(<SettingsPage />, {
      route: '/settings',
      pathPattern: '/settings',
      session: PRESET_SESSIONS.investorHorizon,
      lang: 'fr',
      workspace: invWs,
    });
    expect(await screen.findByText(/Profil investisseur & critères d’investissement/i)).toBeInTheDocument();
    unmountInv();

    // Unauthenticated (workspace === null) -> clicking Export returns early cleanly
    const { unmount: unmountNull } = await renderPage(<SettingsPage />, {
      route: '/settings',
      pathPattern: '/settings',
      session: null,
    });
    fireEvent.click(screen.getByRole('button', { name: /Export organization data/i }));
    expect(screen.queryByText(/Downloaded demo organization JSON export/i)).not.toBeInTheDocument();
    unmountNull();

    // Missing jurisdiction match (jur undefined -> activeOrg?.country fallback) + missing activeOrg (organizations: [] -> 'workspace' export filename fallback)
    const wsNoJurNoOrg = makeSeedWorkspace(undefined, {
      jurisdictions: [],
      organizations: [],
    });
    await renderPage(<SettingsPage />, {
      route: '/settings',
      pathPattern: '/settings',
      workspace: wsNoJurNoOrg,
    });
    const mainForm = screen.getByRole('button', { name: /Save settings/i }).closest('form')!;
    fireEvent.submit(mainForm);
    await waitFor(() => expect(screen.getByText(/Localization, jurisdiction, and policy settings saved/i)).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: /Export organization data/i }));
    expect(screen.getByText(/Downloaded demo organization JSON export/i)).toBeInTheDocument();
  });
});
