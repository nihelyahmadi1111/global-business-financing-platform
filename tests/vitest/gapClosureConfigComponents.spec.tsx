import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';

import {
  ROUTE_REGISTRY_BY_ID,
  getSidebarSectionsForRole,
  validateDestinationForRole,
} from '../../src/config/routeRegistry.ts';
import { LanguageProvider } from '../../src/context/LanguageContext.tsx';
import {
  WorkspaceProvider,
  useWorkspace,
  type DemoSession,
  type PublicMetaPayload,
  type WorkspacePayload,
} from '../../src/context/WorkspaceContext.tsx';
import {
  WorkflowCurrencyProvider,
  useWorkflowCurrency,
} from '../../src/context/WorkflowCurrencyContext.tsx';
import { createInitialSeedDatabase } from '../../src/data/seedData.ts';
import type { AccountType, UserRole } from '../../src/types/domain.ts';
import type { FinancingPurposeId } from '../../src/config/financingTaxonomy.ts';
import { GuideProvider, useGuide } from '../../src/components/guide/GuideContext.tsx';
import { GuidedQuestionnaire } from '../../src/components/guide/GuidedQuestionnaire.tsx';
import { ExpressAndCoachingPanel } from '../../src/components/ExpressAndCoachingPanel.tsx';
import { BusinessPlanningSuite } from '../../src/components/public/BusinessPlanningSuite.tsx';
import { FreeFinancialToolsSuite } from '../../src/components/public/FreeFinancialToolsSuite.tsx';
import * as analytics from '../../src/services/analytics.ts';

const SEED_BASE = createInitialSeedDatabase();

const BUSINESS_SESSION: DemoSession = {
  userId: 'usr-biz-alpine',
  orgId: 'org-biz-alpine',
  role: 'business_owner' as UserRole,
};

function makeWorkspacePayload(
  session: DemoSession = BUSINESS_SESSION,
  overrides: Partial<WorkspacePayload> = {}
): WorkspacePayload {
  const db = createInitialSeedDatabase();
  const org = db.organizations.find((o) => o.id === session.orgId) ?? db.organizations[0];
  const user = db.users.find((u) => u.id === session.userId) ?? db.users[0];
  const accountType: AccountType =
    session.role === 'operations_admin' ? 'business' : (org?.accountType ?? 'business');

  return {
    actor: {
      userId: session.userId,
      userName: user?.fullName ?? 'Demo User',
      organizationId: session.orgId,
      accountType,
      role: session.role,
    },
    users: db.users,
    organizations: db.organizations,
    memberships: db.memberships,
    collaboratorAuthorizations: db.collaboratorAuthorizations,
    companies: db.companies,
    classificationRules: db.classificationRules,
    classificationHistory: db.classificationHistory,
    financialYears: db.financialYears,
    strategicDiagnostics: db.strategicDiagnostics,
    businessPlans: db.businessPlans,
    applications: db.applications.map((a) => ({ ...a, accessGrantedForViewer: true })),
    applicationParticipations: db.applicationParticipations,
    products: db.products,
    accessRequests: db.accessRequests,
    accessGrants: db.accessGrants,
    decisions: db.decisions,
    offers: db.offers,
    loans: db.loans,
    investments: db.investments.map((i) => ({ ...i, accessGrantedForViewer: true })),
    investmentInterests: db.investmentInterests,
    investmentCommitments: db.investmentCommitments,
    financialStatements: db.financialStatements,
    financialMetrics: db.financialMetrics,
    existingLoans: db.existingLoans,
    projections: db.projections,
    sourcesUses: db.sourcesUses,
    collaterals: db.collaterals,
    documents: db.documents,
    documentRequirementRules: db.documentRequirementRules,
    validationEvents: db.validationEvents,
    lenderInternalNotes: db.lenderInternalNotes,
    contactInquiries: db.contactInquiries,
    auditLogs: db.auditLogs,
    featureSnapshots: db.featureSnapshots,
    modelVersions: db.modelVersions,
    predictions: db.predictions,
    riskMethodologyProfiles: db.riskMethodologyProfiles,
    riskEvaluations: db.riskEvaluations,
    creditBureauReports: db.creditBureauReports,
    portfolioAlerts: db.portfolioAlerts,
    messages: db.messages,
    notifications: db.notifications,
    currencies: db.currencies,
    jurisdictions: db.jurisdictions,
    earlyWarningThresholds: db.earlyWarningThresholds,
    investmentProjects: db.investmentProjects ?? [],
    expansionEnquiries: db.expansionEnquiries ?? [],
    expansionOverrides: db.expansionOverrides ?? {},
    guaranteeApplications: db.guaranteeApplications ?? [],
    guaranteeApplicationDocuments: db.guaranteeApplicationDocuments ?? [],
    guaranteeApplicationEvents: db.guaranteeApplicationEvents ?? [],
    bankGuaranteeReviews: db.bankGuaranteeReviews ?? [],
    eligibilityAssessments: db.eligibilityAssessments ?? [],
    guaranteeConfig: db.guaranteeConfig!,
    advisoryCases: db.advisoryCases ?? [],
    ...overrides,
  };
}

function makePublicMeta(): PublicMetaPayload {
  return {
    currencies: SEED_BASE.currencies,
    jurisdictions: SEED_BASE.jurisdictions,
    products: SEED_BASE.products,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function installMockFetch(
  workspaceFactory: () => WorkspacePayload = () => makeWorkspacePayload()
) {
  const fn = vi.fn(async (input: RequestInfo | URL): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (url.includes('/api/public/meta')) {
      return jsonResponse(makePublicMeta());
    }
    if (url.includes('/api/workspace')) {
      return jsonResponse(workspaceFactory());
    }
    return jsonResponse({ ok: true });
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}

const LocationReadout: React.FC = () => {
  const loc = useLocation();
  return <div data-testid="loc">{`${loc.pathname}${loc.search}`}</div>;
};

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

// ============================================================================
// 1. routeRegistry.ts: non-DEV silence + partner planned sidebar ordering
// ============================================================================
describe('src/config/routeRegistry.ts gap closure', () => {
  it('suppresses console.warn for unknown destinations and disallowed roles when DEV is false', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const envObj = import.meta.env as Record<string, unknown>;
    const originalDev = envObj.DEV;
    envObj.DEV = false;
    try {
      expect(validateDestinationForRole('unknown_route_xyz', 'business')).toEqual({
        valid: false,
        reason: 'unknown_destination',
      });
      expect(validateDestinationForRole('admin_dashboard', 'business')).toEqual({
        valid: false,
        reason: 'role_not_allowed',
      });
      expect(warnSpy).not.toHaveBeenCalled();
    } finally {
      envObj.DEV = originalDev;
    }
  });

  it('sorts ordered partner sidebar sections before unordered planned sections (ib === -1)', () => {
    const sections = getSidebarSectionsForRole('partner', { showPlanned: true });
    const keys = sections.map((s) => s.sectionKey);
    expect(keys).toContain('overview');
    expect(keys).toContain('communication');
    expect(keys).toContain('advisory_reports');
    expect(keys.indexOf('communication')).toBeLessThan(keys.indexOf('advisory_reports'));
  });
});

// ============================================================================
// 2. GuideContext.tsx & GuidedQuestionnaire.tsx edge branches
// ============================================================================
describe('GuideContext.tsx & GuidedQuestionnaire.tsx gap closure', () => {
  it('covers non-Escape keydown, currency backfill effect, no-op/missing options, root planned notice, and launch without currency/timing/financials', async () => {
    let preferredCurrency = 'CHF';
    installMockFetch(() => {
      const base = makeWorkspacePayload(BUSINESS_SESSION, { financialYears: [] });
      return {
        ...base,
        companies: base.companies.map((c, idx) =>
          idx === 0 ? { ...c, preferredCurrency } : c
        ),
      };
    });

    localStorage.setItem('gbfp_demo_session_v1', JSON.stringify(BUSINESS_SESSION));

    let latestGuide: ReturnType<typeof useGuide> | null = null;
    let latestWorkspace: ReturnType<typeof useWorkspace> | null = null;

    const Harness: React.FC = () => {
      latestGuide = useGuide();
      latestWorkspace = useWorkspace();
      return (
        <>
          <LocationReadout />
          <GuidedQuestionnaire />
        </>
      );
    };

    render(
      <MemoryRouter initialEntries={['/business/dashboard']}>
        <LanguageProvider>
          <WorkspaceProvider>
            <GuideProvider>
              <Harness />
            </GuideProvider>
          </WorkspaceProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(latestWorkspace?.workspace).toBeTruthy();
      expect(latestGuide?.financingJourney.currency).toBe('CHF');
    });

    // Open guide and press non-Escape key (Enter) -> dialog must remain open (GuidedQuestionnaire L128)
    act(() => {
      latestGuide!.openGuide('business');
    });
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Enter' });
    expect(screen.getByRole('dialog')).toBeTruthy();

    // selectOption with neither destinationId nor nextNodeId (GuideContext L499 false)
    const nodeBefore = latestGuide!.currentNode?.id;
    act(() => {
      latestGuide!.selectOption({
        id: 'noop_option',
        label_en: 'No-op',
        label_fr: 'Sans effet',
        isPlanned: false,
      });
    });
    expect(latestGuide!.currentNode?.id).toBe(nodeBefore);

    // selectOption with nextNodeId pointing to non-existent node (GuideContext L501 false)
    act(() => {
      latestGuide!.selectOption({
        id: 'missing_next_option',
        label_en: 'Missing Next',
        label_fr: 'Suivant absent',
        nextNodeId: 'node_does_not_exist',
        isPlanned: false,
      });
    });
    expect(latestGuide!.currentNode?.id).toBe(nodeBefore);

    // Planned option selected at root (history empty) -> openPlannedAlternative uses plannedNotice.option.id (L515)
    act(() => {
      latestGuide!.selectOption({
        id: 'root_planned_opt',
        label_en: 'Root Planned',
        label_fr: 'Prévu racine',
        destinationId: 'biz_buy_company',
        registryEntry: ROUTE_REGISTRY_BY_ID['biz_buy_company'],
        isPlanned: true,
      });
    });
    expect(latestGuide!.plannedNotice?.option.id).toBe('root_planned_opt');
    act(() => {
      latestGuide!.openPlannedAlternative();
    });
    expect(screen.getByTestId('loc').textContent).toContain('guideChoice=root_planned_opt');

    // setFinancingPurpose with unknown purpose id (L557 false)
    act(() => {
      latestGuide!.setFinancingPurpose('unknown_purpose' as FinancingPurposeId);
    });
    expect(latestGuide!.financingJourney.step).toBe(2);

    // openSolutionFromGuide with unknown solution id (L618 false)
    act(() => {
      latestGuide!.openSolutionFromGuide('nonexistent-solution-id');
    });
    expect(screen.getByTestId('loc').textContent).toContain(
      '/business/financing/solutions/nonexistent-solution-id'
    );

    // Clear currency & timing, then launchFinancingRequestFromGuide with unknown id and no financials (L670/671/672/679 false)
    act(() => {
      latestGuide!.updateFinancingContext({ currency: '', timing: undefined });
    });
    act(() => {
      latestGuide!.launchFinancingRequestFromGuide('nonexistent-solution-id');
    });
    const launchedLoc = screen.getByTestId('loc').textContent ?? '';
    expect(launchedLoc).toContain('taxonomyId=nonexistent-solution-id');
    expect(launchedLoc).not.toContain('currency=');
    expect(launchedLoc).not.toContain('timing=');
    expect(launchedLoc).not.toContain('useLatestDiagnostic=');

    // Backfill financingJourney.currency when prev.currency is empty and defaultCurrency changes (L230)
    preferredCurrency = 'USD';
    await act(async () => {
      await latestWorkspace!.refreshWorkspace();
    });
    await waitFor(() => {
      expect(latestGuide!.financingJourney.currency).toBe('USD');
    });
  });
});

// ============================================================================
// 3. FreeFinancialToolsSuite, ExpressAndCoachingPanel, BusinessPlanningSuite
// ============================================================================
describe('Numeric overflow & currency-unset guards', () => {
  it('ignores analytics tracking when loan inputs change with unset currency and rejects Infinity in FreeFinancialToolsSuite', async () => {
    const fetchSpy = installMockFetch();
    const trackSpy = vi.spyOn(analytics, 'trackEvent').mockImplementation(() => {});

    let clearCur: (() => void) | null = null;
    let setCur: ((c: string) => void) | null = null;

    const Wrapper: React.FC = () => {
      const { clearWorkflowCurrency, setWorkflowCurrency } = useWorkflowCurrency();
      clearCur = clearWorkflowCurrency;
      setCur = setWorkflowCurrency;
      return <FreeFinancialToolsSuite initialTool="loan" />;
    };

    render(
      <MemoryRouter>
        <LanguageProvider>
          <WorkspaceProvider>
            <WorkflowCurrencyProvider>
              <Wrapper />
            </WorkflowCurrencyProvider>
          </WorkspaceProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(fetchSpy).toHaveBeenCalled());

    // Clear workflow currency so hasCurrency === false
    act(() => {
      clearCur!();
    });
    trackSpy.mockClear();

    fireEvent.change(document.getElementById('loan-amount-input')!, { target: { value: '50000' } });
    fireEvent.change(document.getElementById('loan-rate-input')!, { target: { value: '4.5' } });
    fireEvent.change(document.getElementById('loan-months-input')!, { target: { value: '24' } });
    fireEvent.change(document.getElementById('loan-frequency-select')!, {
      target: { value: 'quarterly' },
    });
    expect(trackSpy).not.toHaveBeenCalledWith('loan_calculator_use', expect.anything());

    // Restore valid currency and enter non-finite numeric overflow (1e309 -> Infinity) to cover parseNumeric L70
    act(() => {
      setCur!('EUR');
    });
    fireEvent.change(document.getElementById('loan-amount-input')!, { target: { value: '1e309' } });
    expect(screen.getByText(/Enter your financing amount in EUR/i)).toBeTruthy();
  });

  it('rejects non-finite overflow input (1e309) in ExpressAndCoachingPanel toNum', async () => {
    const fetchSpy = installMockFetch();
    render(
      <MemoryRouter>
        <LanguageProvider>
          <WorkspaceProvider>
            <ExpressAndCoachingPanel companyId="comp-alpine" fiscalYear={2025} currency="CHF" />
          </WorkspaceProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(fetchSpy).toHaveBeenCalled());

    fireEvent.click(screen.getByRole('button', { name: /6-Number Express Mode/i }));
    fireEvent.change(document.getElementById('exp-rev')!, { target: { value: '1e309' } });
    expect(screen.getByText(/EBITDA %:/i)).toBeTruthy();
  });

  it('rejects non-finite overflow input (1e309) in BusinessPlanningSuite parseNumeric', async () => {
    const fetchSpy = installMockFetch();
    render(
      <MemoryRouter>
        <LanguageProvider>
          <WorkspaceProvider>
            <BusinessPlanningSuite />
          </WorkspaceProvider>
        </LanguageProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(fetchSpy).toHaveBeenCalled());

    // Select currency EUR and switch to Investment Budget tab
    fireEvent.change(document.getElementById('business-planning-currency')!, {
      target: { value: 'EUR' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Investment Budget/i }));

    const numberInputs = document.querySelectorAll<HTMLInputElement>('input[type="number"]');
    expect(numberInputs.length).toBeGreaterThan(0);
    fireEvent.change(numberInputs[0], { target: { value: '1e309' } });
    expect(screen.getByText(/Total Planned Investment Budget/i)).toBeTruthy();
  });
});
