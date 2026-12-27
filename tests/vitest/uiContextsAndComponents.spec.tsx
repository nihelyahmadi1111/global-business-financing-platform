import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

import { LanguageProvider, useLanguage, type AppLanguage } from '../../src/context/LanguageContext.tsx';
import {
  DEMO_PRESET_SESSIONS,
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
import { FINANCING_PURPOSE_OPTIONS } from '../../src/config/financingTaxonomy.ts';
import { createInitialSeedDatabase } from '../../src/data/seedData.ts';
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
import type { AccountType, DocumentRecord, UserRole } from '../../src/types/domain.ts';
import type { VerificationStatus } from '../../src/types/expansion.ts';
import type { EligibilityOutcome, ProgrammeStatus } from '../../src/types/guarantees.ts';

import { AbstractGeometricMark, NeutralPlatformHeaderMark } from '../../src/components/BrandMark.tsx';
import {
  CurrencyRequiredBanner,
  CurrencySelector,
  CurrencySwitchConfirmPanel,
} from '../../src/components/CurrencySelector.tsx';
import { DocumentPickerPanel } from '../../src/components/DocumentPickerPanel.tsx';
import { ExpressAndCoachingPanel } from '../../src/components/ExpressAndCoachingPanel.tsx';
import { PortalLayout, PublicLayout, resolvePortalType } from '../../src/components/LayoutShell.tsx';
import { ArchitecturalImage, PLATFORM_IMAGES, getOpportunityPhoto } from '../../src/components/MediaVisuals.tsx';
import {
  ConfirmModal,
  DemoNoticeBanner,
  EmptyStateBlock,
  StatusText,
  getApplicationStatusTone,
} from '../../src/components/UiPrimitives.tsx';
import { CountryFlag } from '../../src/components/expansion/CountryFlag.tsx';
import {
  ExpansionShell,
  VerificationLabel,
  useExpansionCatalog,
} from '../../src/components/expansion/ExpansionShell.tsx';
import {
  IncentivesAndEligibilitySection,
  InvestmentCostEstimatorWidget,
  TaxEstimatorWidget,
} from '../../src/components/expansion/TaxAndCostCalculators.tsx';
import {
  GuaranteeDemoBadge,
  GuaranteeDisclaimerBar,
  GuaranteeOutcomeLabel,
  GuaranteeProgrammeStatusText,
  GuaranteesShell,
} from '../../src/components/guarantees/GuaranteesShell.tsx';
import { DashboardGuideCard } from '../../src/components/guide/DashboardGuideCard.tsx';
import { FirstLoginWelcomeModal } from '../../src/components/guide/FirstLoginWelcomeModal.tsx';
import { GuideProvider, useGuide } from '../../src/components/guide/GuideContext.tsx';
import { GuidedQuestionnaire } from '../../src/components/guide/GuidedQuestionnaire.tsx';
import { EditorialPhoto } from '../../src/components/home/EditorialMedia.tsx';
import { InternationalNetworkMap } from '../../src/components/home/InternationalNetworkMap.tsx';
import { BusinessPlanningSuite } from '../../src/components/public/BusinessPlanningSuite.tsx';
import { BusinessSupportCentre } from '../../src/components/public/BusinessSupportCentre.tsx';
import { EDUCATION_ARTICLES, FinancialEducationReader } from '../../src/components/public/FinancialEducationReader.tsx';
import { FinancingCategoriesShowcase } from '../../src/components/public/FinancingCategoriesShowcase.tsx';
import { FreeFinancialToolsSuite } from '../../src/components/public/FreeFinancialToolsSuite.tsx';
import { GuidedNeedsAssessment } from '../../src/components/solutions/GuidedNeedsAssessment.tsx';
import { NeedsWizardSection } from '../../src/components/solutions/NeedsWizardSection.tsx';
import {
  GlossaryTerm,
  SolutionsShell,
  useModuleLang,
} from '../../src/components/solutions/SolutionsShell.tsx';
import App from '../../src/App.tsx';

// ============================================================================
// Shared Test Fixtures & Deterministic Fetch Mock Helpers
// ============================================================================

const SEED_BASE = createInitialSeedDatabase();

const SESSIONS = {
  businessAlpine: {
    userId: 'usr-biz-alpine',
    orgId: 'org-biz-alpine',
    role: 'business_owner' as UserRole,
  },
  lenderHelvetia: {
    userId: 'usr-lender-helvetia',
    orgId: 'org-lender-helvetia',
    role: 'credit_analyst' as UserRole,
  },
  partnerAccountant: {
    userId: 'usr-partner-accountant',
    orgId: 'org-partner-accountant',
    role: 'accountant' as UserRole,
  },
  investorHorizon: {
    userId: 'usr-inv-1',
    orgId: 'org-inv-horizon',
    role: 'investor_analyst' as UserRole,
  },
  adminOps: {
    userId: 'usr-admin-1',
    orgId: 'org-platform-admin',
    role: 'operations_admin' as UserRole,
  },
};

function makeWorkspacePayload(
  session: DemoSession = SESSIONS.businessAlpine,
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

type FetchHandler = (url: string, init?: RequestInit) => Response | Promise<Response> | null | undefined;

function installMockFetch(
  customHandler?: FetchHandler,
  defaultWorkspaceSession: DemoSession = SESSIONS.businessAlpine,
  workspaceOverrides: Partial<WorkspacePayload> = {}
) {
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (customHandler) {
      const custom = await customHandler(url, init);
      if (custom) return custom;
    }

    if (url.includes('/api/public/meta')) {
      return jsonResponse(makePublicMeta());
    }
    if (url.includes('/api/workspace')) {
      const headers = (init?.headers ?? {}) as Record<string, string>;
      let userId = headers['x-demo-user-id'] ?? defaultWorkspaceSession.userId;
      let orgId = headers['x-demo-org-id'] ?? defaultWorkspaceSession.orgId;
      let role = (headers['x-demo-role'] as UserRole | undefined) ?? defaultWorkspaceSession.role;
      const authHeader = headers.Authorization ?? headers.authorization;
      if (authHeader?.startsWith('Bearer tok:')) {
        const [u, o, r] = authHeader.slice('Bearer tok:'.length).split('|');
        if (u && o && r) {
          userId = u;
          orgId = o;
          role = r as UserRole;
        }
      }
      return jsonResponse(makeWorkspacePayload({ userId, orgId, role }, workspaceOverrides));
    }
    if (url.includes('/api/auth/logout')) {
      return jsonResponse({ ok: true });
    }
    if (url.includes('/api/auth/demo-session')) {
      try {
        const parsed = JSON.parse(String(init?.body ?? '{}')) as { userId?: string; orgId?: string; role?: string };
        return jsonResponse({ token: `tok:${parsed.userId}|${parsed.orgId}|${parsed.role}` });
      } catch {
        return jsonResponse({ token: 'mock-jwt-token-123' });
      }
    }
    if (url.includes('/api/demo/reset')) {
      return jsonResponse({ ok: true });
    }
    if (url.includes('/api/expansion/catalog')) {
      return jsonResponse({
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
      });
    }
    if (url.includes('/api/public/contact')) {
      return jsonResponse({ inquiry: { id: 'INQ-DEMO-1' } });
    }
    if (url.includes('/api/guarantees/catalogue')) {
      return jsonResponse({
        institutions: SEED_BASE.guaranteeInstitutions ?? [],
        programmes: SEED_BASE.guaranteeProgrammes ?? [],
        versions: SEED_BASE.guaranteeProgrammeVersions ?? [],
        rules: SEED_BASE.guaranteeProgrammeRules ?? [],
        documents: SEED_BASE.guaranteeProgrammeDocuments ?? [],
        banks: SEED_BASE.guaranteeProgrammeBanks ?? [],
        insuranceProviders: SEED_BASE.insuranceProviders ?? [],
        insuranceProducts: SEED_BASE.insuranceProducts ?? [],
      });
    }
    return jsonResponse({ ok: true });
  });

  vi.spyOn(globalThis, 'fetch').mockImplementation(fn as unknown as typeof fetch);
  return fn;
}

function seedLocalState(options: {
  lang?: AppLanguage;
  session?: DemoSession | null;
  dismissWelcome?: boolean;
} = {}) {
  window.localStorage.clear();
  window.sessionStorage.clear();
  if (options.lang) {
    window.localStorage.setItem('gbfp_module_lang_v1', options.lang);
  }
  if (options.session === null) {
    window.localStorage.setItem('gbfp_demo_session_v1', 'null');
  } else if (options.session) {
    window.localStorage.setItem('gbfp_demo_session_v1', JSON.stringify(options.session));
    if (options.dismissWelcome !== false) {
      const choices: Record<string, string> = {};
      for (const role of ['business', 'lender', 'partner', 'investor']) {
        choices[`${options.session.userId}:${role}`] = 'menu';
      }
      window.localStorage.setItem('gbfp_welcome_choice_v1', JSON.stringify(choices));
    }
  }
}

function LocationProbe() {
  const loc = useLocation();
  return <div data-testid="loc-probe">{loc.pathname}{loc.search}</div>;
}

async function flushMicrotasks() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

function renderWithStack(
  ui: React.ReactElement,
  options: {
    route?: string;
    lang?: AppLanguage;
    session?: DemoSession | null;
    dismissWelcome?: boolean;
    includeGuidedModal?: boolean;
  } = {}
) {
  seedLocalState({
    lang: options.lang ?? 'en',
    session: options.session === undefined ? null : options.session,
    dismissWelcome: options.dismissWelcome,
  });

  return render(
    <LanguageProvider>
      <WorkspaceProvider>
        <WorkflowCurrencyProvider>
          <MemoryRouter initialEntries={[options.route ?? '/']}>
            <GuideProvider>
              {options.includeGuidedModal && <GuidedQuestionnaire />}
              <LocationProbe />
              <Routes>
                <Route path="*" element={ui} />
              </Routes>
            </GuideProvider>
          </MemoryRouter>
        </WorkflowCurrencyProvider>
      </WorkspaceProvider>
    </LanguageProvider>
  );
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  vi.restoreAllMocks();
  installMockFetch();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

// ============================================================================
// 1. LanguageContext.tsx
// ============================================================================

describe('LanguageContext.tsx', () => {
  it('covers default context value outside LanguageProvider', () => {
    let captured = '';
    function BareConsumer() {
      const ctx = useLanguage();
      ctx.setLang('fr');
      captured = `${ctx.lang}:${ctx.tr('EN', 'FR')}`;
      return <div>{captured}</div>;
    }
    render(<BareConsumer />);
    expect(captured).toBe('en:EN');
  });

  it('reads stored lang (en, fr, stale invalid, storage error) and applies document metadata', () => {
    const meta = document.createElement('meta');
    meta.setAttribute('name', 'description');
    meta.setAttribute('content', '');
    document.head.appendChild(meta);

    // 1. Stored 'fr'
    window.localStorage.setItem('gbfp_module_lang_v1', 'fr');
    function LangProbe() {
      const { lang, setLang, tr } = useLanguage();
      return (
        <div>
          <span data-testid="lang-val">{lang}</span>
          <span data-testid="tr-val">{tr('Hello', 'Bonjour')}</span>
          <button type="button" onClick={() => setLang('en')}>to-en</button>
          <button type="button" onClick={() => setLang('fr')}>to-fr</button>
          <button type="button" onClick={() => setLang('xx' as AppLanguage)}>to-invalid</button>
        </div>
      );
    }

    const r1 = render(<LanguageProvider><LangProbe /></LanguageProvider>);
    expect(screen.getByTestId('lang-val').textContent).toBe('fr');
    expect(screen.getByTestId('tr-val').textContent).toBe('Bonjour');
    expect(document.documentElement.lang).toBe('fr');
    expect(meta.getAttribute('content')).toContain('plateforme internationale');

    // Switch to en and invalid fallback
    fireEvent.click(screen.getByText('to-en'));
    expect(screen.getByTestId('lang-val').textContent).toBe('en');
    expect(document.title).toBe('Global Business Financing Platform');
    fireEvent.click(screen.getByText('to-invalid'));
    expect(screen.getByTestId('lang-val').textContent).toBe('en');

    // CustomEvent & StorageEvent listeners
    act(() => {
      window.dispatchEvent(new CustomEvent('gbfp-lang-change', { detail: 'fr' }));
    });
    expect(screen.getByTestId('lang-val').textContent).toBe('fr');
    act(() => {
      window.dispatchEvent(new CustomEvent('gbfp-lang-change', { detail: 'en' }));
      window.dispatchEvent(new CustomEvent('gbfp-lang-change', { detail: 'de' }));
    });
    expect(screen.getByTestId('lang-val').textContent).toBe('en');

    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'gbfp_module_lang_v1', newValue: 'fr' })
      );
    });
    expect(screen.getByTestId('lang-val').textContent).toBe('fr');
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'gbfp_module_lang_v1', newValue: 'en' })
      );
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'other_key', newValue: 'fr' })
      );
    });
    expect(screen.getByTestId('lang-val').textContent).toBe('en');

    // setItem throwing error inside setLang
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    fireEvent.click(screen.getByText('to-fr'));
    expect(screen.getByTestId('lang-val').textContent).toBe('fr');
    setItemSpy.mockRestore();
    r1.unmount();

    // 2. Stale obsolete language stored -> resets to 'en'
    meta.remove(); // Also cover metaDesc missing branch
    window.localStorage.setItem('gbfp_module_lang_v1', 'de');
    const r2 = render(<LanguageProvider><LangProbe /></LanguageProvider>);
    expect(screen.getByTestId('lang-val').textContent).toBe('en');
    expect(window.localStorage.getItem('gbfp_module_lang_v1')).toBe('en');
    r2.unmount();

    // 3. Stored 'en' directly
    window.localStorage.setItem('gbfp_module_lang_v1', 'en');
    const r3 = render(<LanguageProvider><LangProbe /></LanguageProvider>);
    expect(screen.getByTestId('lang-val').textContent).toBe('en');
    r3.unmount();

    // 4. localStorage.getItem throws -> falls back to 'en'
    const getItemSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const r4 = render(<LanguageProvider><LangProbe /></LanguageProvider>);
    expect(screen.getByTestId('lang-val').textContent).toBe('en');
    getItemSpy.mockRestore();
    r4.unmount();
  });
});

// ============================================================================
// 2. WorkspaceContext.tsx
// ============================================================================

describe('WorkspaceContext.tsx', () => {
  it('throws when useWorkspace is called outside WorkspaceProvider', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    function Bad() {
      useWorkspace();
      return null;
    }
    expect(() => render(<Bad />)).toThrow('useWorkspace must be used inside WorkspaceProvider');
    errSpy.mockRestore();
  });

  it('handles storage edge cases, publicMeta errors, session switching, toasts, apiRequest, upload, download, reset, and signOut', async () => {
    // 1. Corrupt localStorage JSON -> safely null session + publicMeta fetch rejection
    window.localStorage.setItem('gbfp_demo_session_v1', '{bad-json');
    let failPublicMeta = true;
    installMockFetch((url) => {
      if (url.includes('/api/public/meta') && failPublicMeta) {
        return Promise.reject(new Error('offline'));
      }
      return null;
    });

    let wsCtx!: ReturnType<typeof useWorkspace>;
    function Probe() {
      wsCtx = useWorkspace();
      return (
        <div data-testid="ws-state">
          {wsCtx.loading ? 'loading' : wsCtx.error ?? wsCtx.activeOrg?.name ?? 'anon'}
        </div>
      );
    }

    const r1 = render(<WorkspaceProvider><Probe /></WorkspaceProvider>);
    await waitFor(() => expect(screen.getByTestId('ws-state').textContent).toBe('anon'));
    expect(wsCtx.session).toBeNull();
    expect(wsCtx.activeUser).toBeNull();
    expect(wsCtx.activeOrg).toBeNull();

    // apiRequest while session === null (skips fetchWorkspace)
    const anonRes = await act(async () => wsCtx.apiRequest<{ ok: boolean }>('/api/public/ping'));
    expect(anonRes.ok).toBe(true);
    r1.unmount();

    // 2. publicMeta non-ok response & 'null' stored session
    window.localStorage.setItem('gbfp_demo_session_v1', 'null');
    failPublicMeta = false;
    installMockFetch((url) => {
      if (url.includes('/api/public/meta')) return jsonResponse({}, 503);
      return null;
    });
    const r2 = render(<WorkspaceProvider><Probe /></WorkspaceProvider>);
    await waitFor(() => expect(screen.getByTestId('ws-state').textContent).toBe('anon'));
    expect(wsCtx.publicMeta).toBeNull();
    r2.unmount();

    // 3. Full authenticated lifecycle with token & demo headers, all mutations, errors, and toasts
    let workspaceMode: 'ok' | 'jsonError' | 'textError' | 'nonErrorReject' = 'ok';
    let logoutFail = false;
    let uploadMode: 'ok' | 'jsonErr' | 'textErr' = 'ok';
    let downloadMode: 'ok' | 'jsonErr' | 'textErr' = 'ok';
    let apiMode: 'ok' | 'jsonErr' | 'textErr' = 'ok';

    installMockFetch((url) => {
      if (url.includes('/api/workspace')) {
        if (workspaceMode === 'jsonError') return jsonResponse({ error: 'Expired token' }, 401);
        if (workspaceMode === 'textError') return new Response('gateway fail', { status: 502 });
        if (workspaceMode === 'nonErrorReject') return Promise.reject('raw-string-error');
        return jsonResponse(makeWorkspacePayload(SESSIONS.businessAlpine));
      }
      if (url.includes('/api/auth/logout') && logoutFail) {
        return Promise.reject(new Error('network'));
      }
      if (url.includes('/api/documents/upload')) {
        if (uploadMode === 'jsonErr') return jsonResponse({ error: 'Invalid MIME' }, 400);
        if (uploadMode === 'textErr') return new Response('bad', { status: 413 });
        return jsonResponse({ document: SEED_BASE.documents[0] });
      }
      if (url.includes('/api/documents/doc-1/download')) {
        if (downloadMode === 'jsonErr') return jsonResponse({ error: 'Forbidden doc' }, 403);
        if (downloadMode === 'textErr') return new Response('fail', { status: 500 });
        return new Response('pdf-bytes', { status: 200, headers: { 'Content-Type': 'application/pdf' } });
      }
      if (url.includes('/api/test-action')) {
        if (apiMode === 'jsonErr') return jsonResponse({ error: 'Validation error' }, 422);
        if (apiMode === 'textErr') return new Response('boom', { status: 500 });
        return jsonResponse({ saved: true });
      }
      return null;
    });

    window.localStorage.setItem(
      'gbfp_demo_session_v1',
      JSON.stringify({ ...SESSIONS.businessAlpine, token: 'tok-abc' })
    );

    render(<WorkspaceProvider><Probe /></WorkspaceProvider>);
    await waitFor(() => expect(wsCtx.workspace).not.toBeNull());
    expect(wsCtx.activeUser?.id).toBe('usr-biz-alpine');
    expect(wsCtx.activeOrg?.id).toBe('org-biz-alpine');

    // Toast tones (info default, success, error) + manual dismiss button
    act(() => {
      wsCtx.toast('Info notice');
      wsCtx.toast('Saved ok', 'success');
      wsCtx.toast('Failed op', 'error');
    });
    expect(screen.getByText('Info notice')).toBeInTheDocument();
    expect(screen.getByText('Saved ok')).toBeInTheDocument();
    expect(screen.getByText('Failed op')).toBeInTheDocument();
    const closeBtns = screen.getAllByLabelText('Dismiss notification');
    fireEvent.click(closeBtns[0]);
    expect(screen.queryByText('Info notice')).not.toBeInTheDocument();

    // Workspace error branches via refreshWorkspace
    workspaceMode = 'jsonError';
    await act(async () => { await wsCtx.refreshWorkspace(); });
    expect(wsCtx.error).toBe('Expired token');

    workspaceMode = 'textError';
    await act(async () => { await wsCtx.refreshWorkspace(); });
    expect(wsCtx.error).toContain('Failed to load workspace (502)');

    workspaceMode = 'nonErrorReject';
    await act(async () => { await wsCtx.refreshWorkspace(); });
    expect(wsCtx.error).toBe('Unable to load workspace');

    workspaceMode = 'ok';
    await act(async () => { await wsCtx.refreshWorkspace(); });
    expect(wsCtx.error).toBeNull();

    // switchSession without token (demo headers path) + setItem error catch
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('storage-full');
    });
    act(() => {
      wsCtx.switchSession(SESSIONS.lenderHelvetia);
    });
    await waitFor(() => expect(wsCtx.session?.userId).toBe('usr-lender-helvetia'));
    setItemSpy.mockRestore();

    // apiRequest success, jsonErr, textErr
    const okRes = await act(async () =>
      wsCtx.apiRequest<{ saved: boolean }>('/api/test-action', {
        method: 'POST',
        headers: { 'X-Custom': '1' },
      })
    );
    expect(okRes.saved).toBe(true);

    apiMode = 'jsonErr';
    await expect(act(async () => wsCtx.apiRequest('/api/test-action'))).rejects.toThrow('Validation error');
    apiMode = 'textErr';
    await expect(act(async () => wsCtx.apiRequest('/api/test-action'))).rejects.toThrow('Request failed (500)');

    // uploadDocument success, jsonErr, textErr
    const fd = new FormData();
    fd.append('file', new Blob(['x']), 'test.pdf');
    const upRes = await act(async () => wsCtx.uploadDocument(fd));
    expect(upRes.document.id).toBeTruthy();

    uploadMode = 'jsonErr';
    await expect(act(async () => wsCtx.uploadDocument(fd))).rejects.toThrow('Invalid MIME');
    uploadMode = 'textErr';
    await expect(act(async () => wsCtx.uploadDocument(fd))).rejects.toThrow('Upload failed (413)');

    // downloadDocument success, jsonErr, textErr
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    await act(async () => wsCtx.downloadDocument('doc-1', 'report.pdf'));
    expect(clickSpy).toHaveBeenCalled();
    clickSpy.mockRestore();

    downloadMode = 'jsonErr';
    await expect(act(async () => wsCtx.downloadDocument('doc-1', 'report.pdf'))).rejects.toThrow('Forbidden doc');
    downloadMode = 'textErr';
    await expect(act(async () => wsCtx.downloadDocument('doc-1', 'report.pdf'))).rejects.toThrow('Download failed (500)');

    // resetDemoData
    await act(async () => wsCtx.resetDemoData());
    expect(screen.getByText(/Demo database restored/)).toBeInTheDocument();

    // signOut with logout fetch failure + storage write failure
    logoutFail = true;
    const setSpy2 = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    await act(async () => wsCtx.signOut());
    expect(wsCtx.session).toBeNull();
    setSpy2.mockRestore();
  });

  it('auto-dismisses toasts after 4500ms timeout', async () => {
    installMockFetch();
    let wsCtx!: ReturnType<typeof useWorkspace>;
    function ToastOnly() {
      wsCtx = useWorkspace();
      return null;
    }
    render(<WorkspaceProvider><ToastOnly /></WorkspaceProvider>);
    await flushMicrotasks();
    vi.useFakeTimers();
    act(() => {
      wsCtx.toast('Auto-expire toast', 'info');
    });
    expect(screen.getByText('Auto-expire toast')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(4600);
    });
    expect(screen.queryByText('Auto-expire toast')).not.toBeInTheDocument();
    vi.useRealTimers();
  });
});

// ============================================================================
// 3. WorkflowCurrencyContext.tsx
// ============================================================================

describe('WorkflowCurrencyContext.tsx', () => {
  it('throws outside provider and infers/overrides/clears currency across sessions', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    function Bare() {
      useWorkflowCurrency();
      return null;
    }
    expect(() => render(<Bare />)).toThrow('useWorkflowCurrency must be used inside WorkflowCurrencyProvider');
    errSpy.mockRestore();

    let companyMode: 'preferred' | 'jurisdiction' | 'countryOnly' | 'unknown' | 'fallbackFirst' = 'preferred';
    installMockFetch((url) => {
      if (url.includes('/api/workspace')) {
        const base = makeWorkspacePayload(SESSIONS.businessAlpine);
        const c0 = { ...base.companies[0] };
        if (companyMode === 'preferred') {
          c0.preferredCurrency = 'CHF';
          base.companies = [c0];
        } else if (companyMode === 'jurisdiction') {
          c0.preferredCurrency = '';
          c0.jurisdictionCode = 'US';
          base.companies = [c0];
        } else if (companyMode === 'countryOnly') {
          c0.preferredCurrency = '';
          c0.jurisdictionCode = '';
          c0.country = 'France';
          base.companies = [c0];
        } else if (companyMode === 'unknown') {
          c0.preferredCurrency = '';
          c0.jurisdictionCode = '';
          c0.country = 'Nowhere';
          base.companies = [c0];
        } else {
          c0.organizationId = 'org-other';
          c0.preferredCurrency = 'GBP';
          base.companies = [c0];
        }
        return jsonResponse(base);
      }
      return null;
    });

    let curCtx!: ReturnType<typeof useWorkflowCurrency>;
    let wsCtx!: ReturnType<typeof useWorkspace>;
    function Probe() {
      curCtx = useWorkflowCurrency();
      wsCtx = useWorkspace();
      return <div data-testid="cur">{curCtx.workflowCurrency}</div>;
    }

    // Unauthenticated -> EUR
    window.localStorage.setItem('gbfp_demo_session_v1', 'null');
    render(
      <WorkspaceProvider>
        <WorkflowCurrencyProvider>
          <Probe />
        </WorkflowCurrencyProvider>
      </WorkspaceProvider>
    );
    await waitFor(() => expect(screen.getByTestId('cur').textContent).toBe('EUR'));

    // Switch to business -> preferred CHF
    act(() => wsCtx.switchSession(SESSIONS.businessAlpine));
    await waitFor(() => expect(screen.getByTestId('cur').textContent).toBe('CHF'));

    // Manual override should stick on refresh
    act(() => curCtx.setWorkflowCurrency(' usd '));
    expect(screen.getByTestId('cur').textContent).toBe('USD');
    await act(async () => wsCtx.refreshWorkspace());
    expect(screen.getByTestId('cur').textContent).toBe('USD');

    // Clear currency
    act(() => curCtx.clearWorkflowCurrency());
    expect(screen.getByTestId('cur').textContent).toBe('');

    // Switch session resets override and tests jurisdiction inference (US -> USD)
    companyMode = 'jurisdiction';
    act(() => wsCtx.switchSession(SESSIONS.lenderHelvetia));
    await waitFor(() => expect(screen.getByTestId('cur').textContent).toBe('USD'));

    // countryOnly fallback (France -> EUR)
    companyMode = 'countryOnly';
    act(() => wsCtx.switchSession(SESSIONS.partnerAccountant));
    await waitFor(() => expect(screen.getByTestId('cur').textContent).toBe('EUR'));

    // unknown country fallback (inferred falsy -> EUR)
    companyMode = 'unknown';
    act(() => wsCtx.switchSession(SESSIONS.investorHorizon));
    await waitFor(() => expect(screen.getByTestId('cur').textContent).toBe('EUR'));

    // Switch session again while workspace ALREADY holds unknown-country company (hits first useEffect inferred || 'EUR')
    act(() => wsCtx.switchSession(SESSIONS.businessAlpine));
    await waitFor(() => expect(screen.getByTestId('cur').textContent).toBe('EUR'));

    // fallbackFirst (no org match -> companies[0])
    companyMode = 'fallbackFirst';
    act(() => wsCtx.switchSession(SESSIONS.adminOps));
    await waitFor(() => expect(screen.getByTestId('cur').textContent).toBe('GBP'));
  });
});

// ============================================================================
// 4. BrandMark, MediaVisuals, UiPrimitives, CurrencySelector
// ============================================================================

describe('Core UI Primitives: BrandMark, MediaVisuals, UiPrimitives, CurrencySelector', () => {
  it('renders BrandMark in light/dark, regular/compact, EN/FR', () => {
    const { rerender } = render(
      <LanguageProvider>
        <AbstractGeometricMark />
        <AbstractGeometricMark dark className="w-8 h-8" />
        <NeutralPlatformHeaderMark />
        <NeutralPlatformHeaderMark dark compact />
      </LanguageProvider>
    );
    expect(screen.getAllByText('Business Financing Platform')).toHaveLength(2);
    window.localStorage.setItem('gbfp_module_lang_v1', 'fr');
    rerender(
      <LanguageProvider>
        <NeutralPlatformHeaderMark dark />
      </LanguageProvider>
    );
    // Remount to read FR
    cleanup();
    render(
      <LanguageProvider>
        <NeutralPlatformHeaderMark compact />
      </LanguageProvider>
    );
    expect(screen.getByText('Plateforme de Financement')).toBeInTheDocument();
  });

  it('covers MediaVisuals getOpportunityPhoto and ArchitecturalImage fallback', () => {
    expect(getOpportunityPhoto('Logistics', 0)).toBe(PLATFORM_IMAGES.logisticsHub);
    expect(getOpportunityPhoto('Industrial manufacturing', 1)).toBe(PLATFORM_IMAGES.companyCampus);
    expect(getOpportunityPhoto('Commercial bank credit', 0)).toBe(PLATFORM_IMAGES.bankFacade);
    expect(getOpportunityPhoto('Retail', 0)).toBe(PLATFORM_IMAGES.companyCampus);
    expect(getOpportunityPhoto('', 2)).toBe(PLATFORM_IMAGES.bankFacade);

    render(
      <div>
        <ArchitecturalImage src="/missing1.jpg" alt="Campus" label="Fallback Label" />
        <ArchitecturalImage src="/missing2.jpg" alt="NoLabel" className="w-10 h-10" />
      </div>
    );
    fireEvent.error(screen.getByAltText('Campus'));
    expect(screen.getByText('Fallback Label')).toBeInTheDocument();
    fireEvent.error(screen.getByAltText('NoLabel'));
    expect(screen.queryByAltText('NoLabel')).not.toBeInTheDocument();
  });

  it('covers UiPrimitives StatusText, getApplicationStatusTone, ConfirmModal, EmptyStateBlock, DemoNoticeBanner', () => {
    expect(getApplicationStatusTone('approved')).toBe('success');
    expect(getApplicationStatusTone('validated')).toBe('success');
    expect(getApplicationStatusTone('accepted')).toBe('success');
    expect(getApplicationStatusTone('documents_requested')).toBe('warning');
    expect(getApplicationStatusTone('additional_info_required')).toBe('warning');
    expect(getApplicationStatusTone('awaiting_review')).toBe('warning');
    expect(getApplicationStatusTone('watchlist')).toBe('warning');
    expect(getApplicationStatusTone('missing')).toBe('warning');
    expect(getApplicationStatusTone('declined')).toBe('danger');
    expect(getApplicationStatusTone('rejected')).toBe('danger');
    expect(getApplicationStatusTone('overdue')).toBe('danger');
    expect(getApplicationStatusTone('expired')).toBe('danger');
    expect(getApplicationStatusTone('under_review')).toBe('info');
    expect(getApplicationStatusTone('financial_analysis')).toBe('info');
    expect(getApplicationStatusTone('awaiting_decision')).toBe('info');
    expect(getApplicationStatusTone('uploaded')).toBe('info');
    expect(getApplicationStatusTone('draft')).toBe('neutral');

    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    const onAction = vi.fn();

    render(
      <LanguageProvider>
        <StatusText label="Default" />
        <StatusText label="Success" tone="success" />
        <StatusText label="Danger" tone="danger" />
        <DemoNoticeBanner text="Neutral notice" />
        <DemoNoticeBanner text="Warning notice" tone="warning" />
        <EmptyStateBlock title="Empty" description="Nothing yet" />
        <EmptyStateBlock title="WithBtn" description="Desc" actionLabel="Create" onAction={onAction} />
        <ConfirmModal open={false} title="Hidden" description="No" onCancel={onCancel} onConfirm={onConfirm} />
        <ConfirmModal open={true} title="Delete?" description="Sure?" danger confirmLabel="Delete now" onCancel={onCancel} onConfirm={onConfirm} />
        <ConfirmModal open={true} title="Approve?" description="Ok?" onCancel={onCancel} onConfirm={onConfirm} />
      </LanguageProvider>
    );

    fireEvent.click(screen.getByText('Create'));
    expect(onAction).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('Delete now'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getAllByText('Cancel')[0]);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Confirm')).toBeInTheDocument();
  });

  it('covers CurrencySelector, CurrencyRequiredBanner, and CurrencySwitchConfirmPanel in EN and FR', () => {
    const onChange = vi.fn();
    const onClear = vi.fn();
    const onKeep = vi.fn();
    const onCancel = vi.fn();

    render(
      <LanguageProvider>
        <CurrencySelector value="" onChange={onChange} />
        <CurrencySelector id="cur-2" label="Working" value="CHF" onChange={onChange} compact disabled />
        <CurrencyRequiredBanner />
        <CurrencyRequiredBanner message="Custom banner" />
        <CurrencySwitchConfirmPanel
          fromCurrency="EUR"
          toCurrency="USD"
          onClearAndSwitch={onClear}
          onConfirmKeepNominal={onKeep}
          onCancel={onCancel}
        />
        <CurrencySwitchConfirmPanel
          fromCurrency="EUR"
          toCurrency=""
          onClearAndSwitch={onClear}
          onConfirmKeepNominal={onKeep}
          onCancel={onCancel}
        />
      </LanguageProvider>
    );

    fireEvent.change(screen.getByLabelText('Select your currency'), { target: { value: 'CHF' } });
    expect(onChange).toHaveBeenCalledWith('CHF');
    fireEvent.click(screen.getByText(/Clear entered amounts & switch to USD/));
    fireEvent.click(screen.getByText(/Confirm figures as raw USD/));
    fireEvent.click(screen.getAllByText(/Cancel \(stay in EUR\)/)[0]);
    expect(onClear).toHaveBeenCalledTimes(1);
    expect(onKeep).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);

    // FR coverage
    cleanup();
    window.localStorage.setItem('gbfp_module_lang_v1', 'fr');
    render(
      <LanguageProvider>
        <CurrencySelector value="" onChange={onChange} />
        <CurrencyRequiredBanner />
        <CurrencySwitchConfirmPanel
          fromCurrency="EUR"
          toCurrency=""
          onClearAndSwitch={onClear}
          onConfirmKeepNominal={onKeep}
          onCancel={onCancel}
        />
      </LanguageProvider>
    );
    expect(screen.getByText(/Sélectionnez votre devise/)).toBeInTheDocument();
    expect(screen.getAllByText(/Aucune devise sélectionnée/).length).toBeGreaterThanOrEqual(1);
  });
});

// ============================================================================
// 5. DocumentPickerPanel.tsx
// ============================================================================

describe('DocumentPickerPanel.tsx', () => {
  it('filters, selects/deselects documents, and uploads with success and error paths in EN and FR', async () => {
    let uploadShouldFail = false;
    let resolveUpload: ((r: Response) => void) | null = null;
    const uploadedDoc: DocumentRecord = {
      ...SEED_BASE.documents[0],
      id: 'doc-new-upload',
      filename: 'uploaded-pack.pdf',
      version: undefined as unknown as number,
    };

    const wsWithNoVersion = makeWorkspacePayload(SESSIONS.businessAlpine, {
      documents: [
        { ...SEED_BASE.documents[0], id: 'doc-a', filename: 'balance-2025.pdf', category: 'Financial', version: 2 },
        { ...SEED_BASE.documents[0], id: 'doc-b', filename: 'misc-doc.pdf', category: 'Other', version: undefined as unknown as number },
      ],
    });

    installMockFetch((url) => {
      if (url.includes('/api/workspace')) return jsonResponse(wsWithNoVersion);
      if (url.includes('/api/documents/upload')) {
        if (uploadShouldFail) return jsonResponse({ error: 'Upload rejected' }, 400);
        return new Promise<Response>((res) => {
          resolveUpload = res;
        });
      }
      return null;
    });

    const onChangeSelected = vi.fn();
    function Harness({ selectedInitial = ['doc-a'], lang = 'en' as AppLanguage }: { selectedInitial?: string[]; lang?: AppLanguage }) {
      const [selected, setSelected] = React.useState<string[]>(selectedInitial);
      return (
        <DocumentPickerPanel
          selectedDocIds={selected}
          onChangeSelected={(ids) => {
            setSelected(ids);
            onChangeSelected(ids);
          }}
          linkedCollateralId="col-1"
          sharedWithOrgIds={['org-lender-helvetia']}
          defaultCurrency="CHF"
        />
      );
    }

    const { container } = renderWithStack(<Harness />, { session: SESSIONS.businessAlpine, lang: 'en' });
    await waitFor(() => expect(screen.getByText('balance-2025.pdf')).toBeInTheDocument());
    expect(screen.getByText('v1')).toBeInTheDocument(); // fallback version || 1

    // Toggle existing doc off and on
    fireEvent.click(screen.getByText('balance-2025.pdf'));
    expect(onChangeSelected).toHaveBeenLastCalledWith([]);
    fireEvent.click(screen.getByText('misc-doc.pdf'));
    expect(onChangeSelected).toHaveBeenLastCalledWith(['doc-b']);

    // Filter category -> empty list message
    const selects = container.querySelectorAll('select');
    fireEvent.change(selects[0], { target: { value: 'Tax & Compliance' } });
    expect(screen.getByText(/No existing documents in this category yet/)).toBeInTheDocument();
    fireEvent.change(selects[0], { target: { value: 'Financial' } });
    expect(screen.getByText('balance-2025.pdf')).toBeInTheDocument();
    fireEvent.change(selects[0], { target: { value: 'ALL' } });

    // Upload controls
    fireEvent.change(selects[1], { target: { value: 'Financial' } });
    const periodInput = screen.getByPlaceholderText('Period');
    fireEvent.change(periodInput, { target: { value: 'FY 2025' } });

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    // Empty files change (covers ?? null)
    fireEvent.change(fileInput, { target: { files: [] } });
    // Real file
    const testFile = new File(['hello'], 'uploaded-pack.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInput, { target: { files: [testFile] } });

    const uploadBtn = screen.getByRole('button', { name: /Upload/ });
    fireEvent.click(uploadBtn);
    await waitFor(() => expect(screen.getByText('Uploading...')).toBeInTheDocument());

    act(() => {
      resolveUpload?.(jsonResponse({ document: uploadedDoc }));
    });
    await waitFor(() => expect(screen.getByText(/Uploaded "uploaded-pack.pdf"/)).toBeInTheDocument());

    // Error path + FR locale + no linkedCollateralId / empty sharedWithOrgIds
    cleanup();
    uploadShouldFail = true;
    installMockFetch((url) => {
      if (url.includes('/api/workspace')) return jsonResponse(wsWithNoVersion);
      if (url.includes('/api/documents/upload')) return jsonResponse({ error: 'Échec' }, 400);
      return null;
    });
    const r2 = renderWithStack(
      <DocumentPickerPanel title="Custom FR" selectedDocIds={[]} onChangeSelected={vi.fn()} />,
      { session: SESSIONS.businessAlpine, lang: 'fr' }
    );
    await waitFor(() => expect(screen.getByText('Custom FR')).toBeInTheDocument());
    const fi2 = r2.container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fi2, { target: { files: [testFile] } });
    fireEvent.click(screen.getByRole('button', { name: /Importer/ }));
    await waitFor(() => expect(screen.getByText('Échec')).toBeInTheDocument());
  });
});

// ============================================================================
// 6. ExpressAndCoachingPanel.tsx
// ============================================================================

describe('ExpressAndCoachingPanel.tsx', () => {
  it('exercises Express Mode, FEC import, Passport & Magic Link, and Micro-Coaching in EN and FR', async () => {
    let failExpress = false;
    let failFec = false;
    let failPassport = false;
    let failMagic = false;

    installMockFetch((url) => {
      if (url.includes('/api/diagnostics/express')) {
        if (failExpress) return jsonResponse({ error: 'Express err' }, 400);
        return jsonResponse({
          evaluation: { dscr: 1.8, debtToEquity: 0.75, ebitdaMarginPct: 15, warnings: [] },
        });
      }
      if (url.includes('/api/diagnostics/import-accounting')) {
        if (failFec) return jsonResponse({ error: 'FEC err' }, 400);
        return jsonResponse({ unmappedAccounts: [{ accountCode: '999999' }] });
      }
      if (url.includes('/magic-links')) {
        if (failMagic) return jsonResponse({ error: 'Magic err' }, 400);
        return jsonResponse({ magicLink: { token: 'magictok1234567890abcdef', allowedDomain: 'ubs.ch' } });
      }
      if (url.includes('/credit-memo')) {
        return jsonResponse({
          memo: { title: 'Credit Memo Alpine', summaryText: 'Strong cash flows', integrityHash: 'abc123def' },
        });
      }
      if (url.includes('/api/passports')) {
        if (failPassport) return jsonResponse({ error: 'Passport err' }, 500);
        return jsonResponse({ passport: { id: 'pass-1' } });
      }
      return null;
    });

    const onSaved = vi.fn();
    const { container } = renderWithStack(
      <ExpressAndCoachingPanel companyId="comp-alpine" fiscalYear={2025} currency="CHF" onSaved={onSaved} />,
      { session: SESSIONS.businessAlpine, lang: 'en' }
    );
    await waitFor(() => expect(screen.getByText('6-Number Express Mode')).toBeInTheDocument());

    // 1. Micro-coaching drawer & all 4 topics + close
    fireEvent.click(screen.getByText('Why CFADS (not EBITDA)?'));
    expect(screen.getByRole('region')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Balance Sheet Equilibrium'));
    fireEvent.click(screen.getByText('DSCR < 1.00x Remedies'));
    fireEvent.click(screen.getByText('Negative Equity'));
    fireEvent.click(screen.getByText('CFADS vs EBITDA'));
    fireEvent.click(screen.getByLabelText('Close coaching explanation'));
    expect(screen.queryByRole('region')).not.toBeInTheDocument();
    // Toggle open then toggle closed via header button
    fireEvent.click(screen.getByText('Why CFADS (not EBITDA)?'));
    fireEvent.click(screen.getByText('Why CFADS (not EBITDA)?'));
    expect(screen.queryByRole('region')).not.toBeInTheDocument();

    // 2. Express mode form
    fireEvent.click(screen.getByText('6-Number Express Mode'));
    // Edit all 7 inputs + blank CFADS & negative equity & blank revenue to hit N/A branches
    fireEvent.change(screen.getByLabelText(/Revenue/), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText(/EBITDA/), { target: { value: '300000' } });
    fireEvent.change(screen.getByLabelText(/CFADS/), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText(/Cash/), { target: { value: '100000' } });
    fireEvent.change(screen.getByLabelText(/Total Equity/), { target: { value: '-50000' } });
    fireEvent.change(screen.getByLabelText(/Financial Debt/), { target: { value: '400000' } });
    fireEvent.change(screen.getByLabelText(/Annual Debt Service/), { target: { value: '120000' } });
    expect(screen.getByText('N/A (Missing CFADS)')).toBeInTheDocument();

    // Restore valid values & submit success
    fireEvent.change(screen.getByLabelText(/Revenue/), { target: { value: '2500000' } });
    fireEvent.change(screen.getByLabelText(/CFADS/), { target: { value: '280000' } });
    fireEvent.change(screen.getByLabelText(/Total Equity/), { target: { value: '600000' } });
    fireEvent.click(screen.getByRole('button', { name: /Save & Promote/ }));
    await waitFor(() => expect(screen.getByText('Borrower-Attested Express Saved')).toBeInTheDocument());
    expect(onSaved).toHaveBeenCalledTimes(1);

    // Express failure branch
    failExpress = true;
    fireEvent.click(screen.getByRole('button', { name: /Save & Promote/ }));
    await waitFor(() => expect(screen.getByText('Express err')).toBeInTheDocument());
    // Close express
    fireEvent.click(screen.getByText('6-Number Express Mode'));

    // 3. FEC / Bexio CSV Import
    fireEvent.click(screen.getByText('Import FEC / Bexio CSV'));
    const fecForm = container.querySelector('form')!;
    // Empty submit triggers validation toast
    fireEvent.submit(fecForm);
    await waitFor(() => expect(screen.getByText(/Select a currency and paste\/load/)).toBeInTheDocument());

    fireEvent.change(screen.getByLabelText(/Standardized Accounting/), { target: { value: 'bexio_csv' } });
    fireEvent.click(screen.getByText('Load sample balanced FEC'));
    fireEvent.change(screen.getByLabelText('Accounting trial balance rows'), {
      target: { value: 'CompteNum|CompteLib|Debit|Credit\n701000|CA|0|1000' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Import & Reconcile/ }));
    await waitFor(() => expect(screen.getByText(/Accounting trial balance imported/)).toBeInTheDocument());

    failFec = true;
    fireEvent.click(screen.getByRole('button', { name: /Import & Reconcile/ }));
    await waitFor(() => expect(screen.getByText('FEC err')).toBeInTheDocument());
    // Close FEC
    fireEvent.click(screen.getByText('Import FEC / Bexio CSV'));

    // 4. Financial Passport & Credit Memo + Magic Link
    fireEvent.click(screen.getByText('Financial Passport & Credit Memo'));
    await waitFor(() => expect(screen.getByText('Credit Memo Alpine')).toBeInTheDocument());
    fireEvent.change(screen.getByLabelText(/Authorized Bank Domain/), { target: { value: 'ubs.ch' } });
    fireEvent.click(screen.getByText('Issue 7-Day Banker Verification Link'));
    await waitFor(() => expect(screen.getByText(/magictok12345678/)).toBeInTheDocument());

    failMagic = true;
    fireEvent.click(screen.getByText('Issue 7-Day Banker Verification Link'));
    await waitFor(() => expect(screen.getByText('Magic err')).toBeInTheDocument());

    failPassport = true;
    fireEvent.click(screen.getByText('Financial Passport & Credit Memo'));
    await waitFor(() => expect(screen.getByText('Passport err')).toBeInTheDocument());

    // 5. Invalid/empty currency + FR locale
    cleanup();
    installMockFetch();
    const r2 = renderWithStack(
      <ExpressAndCoachingPanel companyId="comp-alpine" fiscalYear={2025} currency="" />,
      { session: SESSIONS.businessAlpine, lang: 'fr' }
    );
    await waitFor(() => expect(screen.getByText(/Mode Express/)).toBeInTheDocument());
    fireEvent.click(screen.getByText(/Mode Express/));
    fireEvent.submit(r2.container.querySelector('form')!);
    await waitFor(() => expect(screen.getByText(/Sélectionnez d’abord une devise ISO 4217/)).toBeInTheDocument());

    fireEvent.click(screen.getByText(/Importer FEC/));
    fireEvent.click(screen.getByText(/Charger un exemple FEC/));
    expect((screen.getByLabelText(/Lignes de balance/) as HTMLTextAreaElement).value).toContain('# Currency: EUR');
  });
});

// ============================================================================
// 7. LayoutShell.tsx (PublicLayout, resolvePortalType, PortalLayout)
// ============================================================================

describe('LayoutShell.tsx', () => {
  it('covers resolvePortalType for all account types and fallbacks', () => {
    expect(resolvePortalType({ actor: { role: 'operations_admin', accountType: 'business' } })).toBe('admin');
    expect(resolvePortalType({ actor: { role: 'business_owner', accountType: 'business' } })).toBe('business');
    expect(resolvePortalType({ actor: { role: 'credit_analyst', accountType: 'lender' } })).toBe('lender');
    expect(resolvePortalType({ actor: { role: 'investor_analyst', accountType: 'investor' } })).toBe('investor');
    expect(resolvePortalType({ actor: { role: 'accountant', accountType: 'partner' } })).toBe('partner');
    expect(resolvePortalType(null)).toBe('business');
    expect(resolvePortalType({ actor: { role: 'guest', accountType: 'unknown' } })).toBe('business');
  });

  it('covers PublicLayout transparent scroll, mobile menu, EN/FR toggles, and analytics consent', async () => {
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
    renderWithStack(
      <PublicLayout transparentHeaderOnTop>
        <div>Hero Body</div>
      </PublicLayout>,
      { route: '/', lang: 'en', session: null }
    );
    await flushMicrotasks();
    expect(screen.getByText('Hero Body')).toBeInTheDocument();

    // Toggle EN -> FR -> EN WHILE header is still transparent (covers isTransparent active/inactive lang button styles)
    fireEvent.click(screen.getAllByRole('button', { name: 'FR' })[0]);
    expect(screen.getAllByText('Conseil en financement').length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getAllByRole('button', { name: 'EN' })[0]);

    // Scroll past 40px -> solid header
    Object.defineProperty(window, 'scrollY', { value: 120, configurable: true });
    fireEvent.scroll(window);

    // Desktop EN | FR toggle while solid
    const frBtns = screen.getAllByRole('button', { name: 'FR' });
    fireEvent.click(frBtns[0]);
    expect(screen.getAllByText('Conseil en financement').length).toBeGreaterThanOrEqual(1);

    // Footer FR and EN toggles + analytics consent cycle (unset -> granted -> denied)
    const footerEnBtns = screen.getAllByRole('button', { name: 'EN' });
    fireEvent.click(footerEnBtns[footerEnBtns.length - 1]);
    const footerFrBtns = screen.getAllByRole('button', { name: 'FR' });
    fireEvent.click(footerFrBtns[footerFrBtns.length - 1]);
    fireEvent.click(screen.getAllByRole('button', { name: 'EN' }).slice(-1)[0]);

    expect(screen.getByText('Essential only')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Allow anonymous analytics'));
    expect(screen.getByText('Accepted')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Disable analytics'));
    expect(screen.getByText('Declined')).toBeInTheDocument();

    // Mobile drawer open -> toggle lang -> click mobile nav link, sign in, create account, and X
    fireEvent.click(screen.getByLabelText('Open navigation menu'));
    const allFr = screen.getAllByRole('button', { name: 'FR' });
    fireEvent.click(allFr[1]); // mobile drawer FR button
    const allEn = screen.getAllByRole('button', { name: 'EN' });
    fireEvent.click(allEn[1]); // mobile drawer EN button
    // Click mobile navLink (closes drawer via onClick={() => setMobileOpen(false)})
    const aboutLinks = screen.getAllByText('About Us');
    fireEvent.click(aboutLinks[1]);
    // Open again and click mobile sign in
    fireEvent.click(screen.getByLabelText('Open navigation menu'));
    const signIns = screen.getAllByText('Sign in');
    fireEvent.click(signIns[signIns.length - 1]);
    // Open again and click create account
    fireEvent.click(screen.getByLabelText('Open navigation menu'));
    const createAccts = screen.getAllByText('Create account');
    fireEvent.click(createAccts[createAccts.length - 1]);
    fireEvent.click(screen.getByLabelText('Open navigation menu'));
    fireEvent.click(screen.getByLabelText('Close navigation menu'));

    // Non-transparent default PublicLayout
    cleanup();
    renderWithStack(<PublicLayout><div>Standard</div></PublicLayout>, { route: '/about', lang: 'en', session: null });
    await flushMicrotasks();
    expect(screen.getByText('Standard')).toBeInTheDocument();
  });

  it('covers PortalLayout desktop/mobile sidebar, full-menu highlight, nav matching, search, profile menu, role switcher, guide banner, loading and error states', async () => {
    let demoSessionMode: 'ok' | 'badJson' | 'fail' = 'ok';
    let workspaceError = false;

    installMockFetch((url, init) => {
      if (url.includes('/api/auth/demo-session')) {
        if (demoSessionMode === 'fail') return Promise.reject(new Error('offline'));
        if (demoSessionMode === 'badJson') return new Response('not-json', { status: 200 });
        return null;
      }
      if (url.includes('/api/workspace')) {
        if (workspaceError) return jsonResponse({ error: 'Server down' }, 500);
        const headers = (init?.headers ?? {}) as Record<string, string>;
        let userId = headers['x-demo-user-id'] ?? SESSIONS.businessAlpine.userId;
        let orgId = headers['x-demo-org-id'] ?? SESSIONS.businessAlpine.orgId;
        let role = (headers['x-demo-role'] as UserRole | undefined) ?? SESSIONS.businessAlpine.role;
        const authHeader = headers.Authorization ?? headers.authorization;
        if (authHeader?.startsWith('Bearer tok:')) {
          const [u, o, r] = authHeader.slice('Bearer tok:'.length).split('|');
          if (u && o && r) {
            userId = u;
            orgId = o;
            role = r as UserRole;
          }
        }
        const payload = makeWorkspacePayload({ userId, orgId, role });
        payload.notifications = [
          {
            id: 'n1',
            organizationId: orgId,
            title: 'Alert',
            description: 'Unread',
            linkTo: '/documents',
            category: 'document',
            createdAt: '2026-01-01T00:00:00Z',
            read: false,
          },
        ];
        return jsonResponse(payload);
      }
      return null;
    });

    function PortalHarness() {
      const { triggerFullMenu } = useGuide();
      return (
        <div>
          <div data-testid="portal-body">Portal Body</div>
          <button type="button" onClick={triggerFullMenu}>trigger-full-menu</button>
        </div>
      );
    }

    const r = renderWithStack(
      <PortalLayout portalType="shared">
        <PortalHarness />
      </PortalLayout>,
      {
        route: '/business/financing-requests?wizard=open&fromGuide=1&guideChoice=biz_goal_finance',
        session: SESSIONS.businessAlpine,
        lang: 'en',
        includeGuidedModal: true,
      }
    );

    await waitFor(() => expect(screen.getByTestId('portal-body')).toBeInTheDocument());

    // From-guide banner + Back to guide button
    expect(screen.getByText('Back to guide')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Back to guide'));
    // Close guide modal if opened
    const closeGuideBtn = screen.queryByLabelText('Close guide');
    if (closeGuideBtn) fireEvent.click(closeGuideBtn);

    // Header Guide Me button
    fireEvent.click(screen.getByLabelText('Guide me'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Close guide'));

    // Full menu handler on desktop (>= 1024) and mobile (< 1024)
    vi.useFakeTimers();
    Object.defineProperty(window, 'innerWidth', { value: 1280, configurable: true });
    fireEvent.click(screen.getByLabelText('Collapse sidebar'));
    fireEvent.click(screen.getByText('trigger-full-menu'));
    act(() => { vi.advanceTimersByTime(1900); });

    Object.defineProperty(window, 'innerWidth', { value: 800, configurable: true });
    fireEvent.click(screen.getByText('trigger-full-menu'));
    act(() => { vi.advanceTimersByTime(1900); });
    vi.useRealTimers();

    // Mobile drawer close via X, open again via hamburger, click sidebar main & footer nav links, open again & click backdrop (hits L921)
    const closeSidebarBtns = screen.queryAllByLabelText('Close sidebar');
    if (closeSidebarBtns.length > 0) fireEvent.click(closeSidebarBtns[closeSidebarBtns.length - 1]);
    fireEvent.click(screen.getByLabelText('Open workspace navigation'));
    const aside = r.container.querySelector('aside')!;
    const mainSidebarLinks = aside.querySelectorAll('nav a');
    if (mainSidebarLinks[0]) fireEvent.click(mainSidebarLinks[0]);
    const footerSidebarLinks = aside.querySelectorAll('div.border-t a');
    if (footerSidebarLinks[0]) fireEvent.click(footerSidebarLinks[0]);
    fireEvent.click(screen.getByLabelText('Open workspace navigation'));
    const backdrop = r.container.querySelector('.bg-slate-950\\/50')!;
    fireEvent.click(backdrop);

    // Language switch inside PortalLayout header (FR & back to EN)
    fireEvent.click(screen.getByRole('button', { name: 'FR' }));
    fireEvent.click(screen.getByRole('button', { name: 'EN' }));

    // Global search: empty (noop) then non-empty (business route)
    const searchInput = screen.getByRole('searchbox');
    fireEvent.submit(searchInput.closest('form')!);
    fireEvent.change(searchInput, { target: { value: 'FIN-2026' } });
    fireEvent.submit(searchInput.closest('form')!);
    expect(screen.getByTestId('loc-probe').textContent).toContain('/business/financing-requests?q=FIN-2026');

    // Profile menu dropdown & links
    const profileBtn = r.container.querySelector('button[aria-expanded]') as HTMLButtonElement;
    fireEvent.click(profileBtn);
    fireEvent.click(screen.getByText('Company Profile'));
    fireEvent.click(profileBtn);
    fireEvent.click(screen.getAllByText('Document Centre').slice(-1)[0]);
    fireEvent.click(profileBtn);
    fireEvent.click(screen.getByText('Messages'));
    fireEvent.click(profileBtn);
    fireEvent.click(screen.getByText('Notifications'));
    fireEvent.click(profileBtn);
    fireEvent.click(screen.getByText(/Audit log/i));
    fireEvent.click(profileBtn);
    fireEvent.click(screen.getAllByText('Settings').slice(-1)[0]);

    // Role switcher: switch across partner (badJson), investor, admin, lender (fail), and business
    demoSessionMode = 'badJson';
    const roleBtn = screen.getByRole('button', { name: /Role:/ });
    fireEvent.click(roleBtn);
    fireEvent.click(screen.getByText(/Fiduciaire Léman SA/));
    await waitFor(() => expect(screen.getByTestId('loc-probe').textContent).toContain('/partner/dashboard'));
    demoSessionMode = 'ok';

    fireEvent.click(screen.getByRole('button', { name: /Role:/ }));
    fireEvent.click(screen.getByText(/Horizon Growth Capital/));
    await waitFor(() => expect(screen.getByTestId('loc-probe').textContent).toContain('/investor/dashboard'));
    // Global search as investor
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'OPP' } });
    fireEvent.submit(screen.getByRole('searchbox').closest('form')!);
    expect(screen.getByTestId('loc-probe').textContent).toContain('/investor/opportunities?q=OPP');

    fireEvent.click(screen.getByRole('button', { name: /Role:/ }));
    fireEvent.click(screen.getByText(/Platform Governance/));
    await waitFor(() => expect(screen.getByTestId('loc-probe').textContent).toContain('/admin/dashboard'));

    demoSessionMode = 'fail';
    fireEvent.click(screen.getByRole('button', { name: /Role:/ }));
    fireEvent.click(screen.getByText(/Helvetia Commercial Bank/));
    await waitFor(() => expect(screen.getByTestId('loc-probe').textContent).toContain('/lender/dashboard'));
    // Global search as lender
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'APP' } });
    fireEvent.submit(screen.getByRole('searchbox').closest('form')!);
    expect(screen.getByTestId('loc-probe').textContent).toContain('/lender/applications?q=APP');

    demoSessionMode = 'ok';
    fireEvent.click(screen.getByRole('button', { name: /Role:/ }));
    fireEvent.click(screen.getByText(/Alpine Manufacturing AG/));
    await waitFor(() => expect(screen.getByTestId('loc-probe').textContent).toContain('/business/dashboard'));

    // Sign out from profile menu dropdown (last Sign out button in DOM)
    fireEvent.click(r.container.querySelector('button[aria-expanded]') as HTMLButtonElement);
    fireEvent.click(screen.getAllByText('Sign out').slice(-1)[0]);
    await waitFor(() => expect(screen.getByTestId('loc-probe').textContent).toContain('/auth/sign-in'));

    // Also click sidebar Sign out button directly and test EN ?fromGuide=1 without guideChoice + lender unknown institutionType in FR
    cleanup();
    const customLenderWs = makeWorkspacePayload(SESSIONS.lenderHelvetia);
    customLenderWs.organizations = customLenderWs.organizations.map((o) =>
      o.id === SESSIONS.lenderHelvetia.orgId ? { ...o, institutionType: 'custom_inst' as unknown as typeof o.institutionType } : o
    );
    installMockFetch((url) => (url.includes('/api/workspace') ? jsonResponse(customLenderWs) : null));
    const rFrInst = renderWithStack(
      <PortalLayout portalType="lender"><div>Inst FR</div></PortalLayout>,
      { route: '/lender/dashboard', session: SESSIONS.lenderHelvetia, lang: 'fr' }
    );
    await waitFor(() => expect(screen.getByText('Inst FR')).toBeInTheDocument());
    fireEvent.click(screen.getByText('Déconnexion'));
    await waitFor(() => expect(screen.getByTestId('loc-probe').textContent).toContain('/auth/sign-in'));
    rFrInst.unmount();

    // Test specific isNavItemActive query branches (step=bilan, intent=due-diligence, status=awaiting_review, admin/methodology?tab=products, EN fromGuide without guideChoice)
    installMockFetch();
    const specialRoutes: Array<{ route: string; portal: 'business' | 'lender' | 'admin'; session: DemoSession; lang?: AppLanguage }> = [
      { route: '/business/diagnostic?step=bilan&fromGuide=1', portal: 'business', session: SESSIONS.businessAlpine, lang: 'en' },
      { route: '/growth?intent=due-diligence', portal: 'business', session: SESSIONS.businessAlpine },
      { route: '/documents?status=awaiting_review&fromGuide=1', portal: 'business', session: SESSIONS.businessAlpine, lang: 'fr' },
      { route: '/admin/methodology?tab=products', portal: 'lender', session: SESSIONS.lenderHelvetia, lang: 'fr' },
      { route: '/admin/methodology?tab=documents', portal: 'admin', session: SESSIONS.adminOps },
    ];
    for (const cfg of specialRoutes) {
      const rr = renderWithStack(
        <PortalLayout portalType={cfg.portal}><div>Content</div></PortalLayout>,
        { route: cfg.route, session: cfg.session, lang: cfg.lang ?? 'en' }
      );
      await waitFor(() => expect(screen.getByText('Content')).toBeInTheDocument());
      rr.unmount();
    }

    // Loading skeleton & Error panel with Retry
    let releaseWorkspace: (() => void) | null = null;
    installMockFetch((url) => {
      if (url.includes('/api/workspace')) {
        return new Promise<Response>((res) => {
          releaseWorkspace = () => res(jsonResponse({ error: 'Load failed' }, 500));
        });
      }
      return null;
    });
    const rLoad = renderWithStack(
      <PortalLayout portalType="lender"><div>Never</div></PortalLayout>,
      { route: '/lender/dashboard', session: SESSIONS.lenderHelvetia }
    );
    // Open profile dropdown while activeUser/activeOrg are null (hits L1073-1074 fallbacks)
    fireEvent.click(rLoad.container.querySelector('button[aria-expanded]') as HTMLButtonElement);
    expect(rLoad.container.querySelector('.animate-pulse')).toBeInTheDocument();
    act(() => { releaseWorkspace?.(); });
    await waitFor(() => expect(screen.getByText('Load failed')).toBeInTheDocument());
    fireEvent.click(screen.getByText('Retry'));
    rLoad.unmount();
  });
});

// ============================================================================
// 8. Expansion: CountryFlag, ExpansionShell, TaxAndCostCalculators
// ============================================================================

describe('Expansion Components', () => {
  it('renders CountryFlag for all 12 countries plus default fallback', () => {
    const codes = ['CH', 'FR', 'NL', 'BE', 'LU', 'MT', 'PL', 'CZ', 'IE', 'DK', 'CA', 'US', 'ch', 'ZZ'];
    render(
      <div>
        {codes.map((c, idx) => (
          <CountryFlag key={`${c}-${idx}`} code={c} className={idx === 0 ? 'w-6 h-4' : undefined} />
        ))}
      </div>
    );
    expect(screen.getAllByLabelText('Switzerland flag')).toHaveLength(2);
    expect(screen.getAllByLabelText('United States flag')).toHaveLength(2);
    expect(screen.getByLabelText('France flag')).toBeInTheDocument();
    expect(screen.getByLabelText('Malta flag')).toBeInTheDocument();
  });

  it('covers ExpansionShell, useExpansionCatalog (ok/non-ok/reject/unmount), and VerificationLabel', async () => {
    // 1. Catalog ok
    installMockFetch();
    function CatalogProbe() {
      const { catalog, loading } = useExpansionCatalog();
      return <div data-testid="cat">{loading ? 'loading' : catalog.countries.length}</div>;
    }
    const r1 = render(<CatalogProbe />);
    await waitFor(() => expect(screen.getByTestId('cat').textContent).toBe(String(EXPANSION_COUNTRIES.length)));
    r1.unmount();

    // 2. Catalog non-ok
    installMockFetch((url) => (url.includes('/api/expansion/catalog') ? jsonResponse({}, 500) : null));
    const r2 = render(<CatalogProbe />);
    await waitFor(() => expect(screen.getByTestId('cat').textContent).toBe(String(EXPANSION_COUNTRIES.length)));
    r2.unmount();

    // 3. Catalog reject & unmount before resolve
    installMockFetch((url) => (url.includes('/api/expansion/catalog') ? Promise.reject(new Error('net')) : null));
    const r3 = render(<CatalogProbe />);
    await waitFor(() => expect(screen.getByTestId('cat').textContent).toBe(String(EXPANSION_COUNTRIES.length)));
    r3.unmount();

    const pendingHolder: { resolve?: (r: Response) => void } = {};
    installMockFetch((url) =>
      url.includes('/api/expansion/catalog') ? new Promise<Response>((res) => { pendingHolder.resolve = res; }) : null
    );
    const r4 = render(<CatalogProbe />);
    r4.unmount();
    pendingHolder.resolve?.(jsonResponse({ countries: EXPANSION_COUNTRIES }));

    // 4. VerificationLabel all statuses (EN & FR)
    const statuses: VerificationStatus[] = [
      'Verified',
      'Requires Review',
      'Outdated',
      'Information Unavailable',
      'Illustrative Demo',
      'CustomStatus' as VerificationStatus,
    ];
    for (const lang of ['en', 'fr'] as const) {
      const rv = renderWithStack(
        <div>
          {statuses.map((s) => (
            <VerificationLabel key={s} status={s} date={s === 'Verified' ? '2026-01-10' : undefined} />
          ))}
        </div>,
        { lang, session: null }
      );
      expect(rv.container.textContent).toContain('2026-01-10');
      rv.unmount();
    }

    // 5. ExpansionShell public (countryCode+industryId, countryCode-only, industryId-only) and authenticated (neither, FR)
    installMockFetch();
    const rp = renderWithStack(
      <ExpansionShell
        title="Expand"
        subtitle="Sub"
        countryCode="CH"
        industryId="manufacturing"
        actions={<button type="button">ActionBtn</button>}
      >
        <div>Shell Body</div>
      </ExpansionShell>,
      { route: '/expansion/guides', lang: 'en', session: null }
    );
    await flushMicrotasks();
    expect(screen.getByText('ActionBtn')).toBeInTheDocument();
    expect(screen.getByText('Shell Body')).toBeInTheDocument();
    rp.unmount();

    const rpCountry = renderWithStack(
      <ExpansionShell title="Country Only" subtitle="Sub" countryCode="CH">
        <div>Only Country</div>
      </ExpansionShell>,
      { route: '/expansion/guides', lang: 'en', session: null }
    );
    await flushMicrotasks();
    rpCountry.unmount();

    const rpInd = renderWithStack(
      <ExpansionShell title="Industry Only" subtitle="Sub" industryId="manufacturing">
        <div>Only Ind</div>
      </ExpansionShell>,
      { route: '/expansion/guides', lang: 'en', session: null }
    );
    await flushMicrotasks();
    rpInd.unmount();

    const ra = renderWithStack(
      <ExpansionShell title="Expansion FR" subtitle="Sous-titre">
        <div>Portal Expansion Body</div>
      </ExpansionShell>,
      { route: '/expansion/find-country', lang: 'fr', session: SESSIONS.businessAlpine }
    );
    await waitFor(() => expect(screen.getByRole('searchbox')).toBeInTheDocument());
    expect(screen.getByText('Portal Expansion Body')).toBeInTheDocument();
    ra.unmount();
  });

  it('covers TaxEstimatorWidget, InvestmentCostEstimatorWidget, and IncentivesAndEligibilitySection in EN and FR', async () => {
    const chCountry = EXPANSION_COUNTRIES.find((c) => c.code === 'CH')!;
    const chRegions = EXPANSION_REGIONS.filter((r) => r.countryCode === 'CH').map((r) => r.name);
    const chIncentives = INVESTMENT_INCENTIVES.filter((i) => i.countryCode === 'CH');
    const onSaveSnapshot = vi.fn().mockResolvedValue(undefined);

    const { container } = renderWithStack(
      <div>
        <TaxEstimatorWidget country={chCountry} legalStructureId="" />
        <InvestmentCostEstimatorWidget
          country={chCountry}
          industryId="manufacturing"
          legalStructureId={chCountry.legalStructures[0].id}
          regions={chRegions}
          onSaveSnapshot={onSaveSnapshot}
        />
        <IncentivesAndEligibilitySection
          countryCode="CH"
          industryId="manufacturing"
          incentives={chIncentives}
        />
      </div>,
      { lang: 'en', session: null }
    );

    // TaxEstimatorWidget: select currency, edit all inputs (including empty/0 fallbacks), set profitOverride
    await flushMicrotasks();
    fireEvent.change(container.querySelector('#tax-est-currency-CH')!, { target: { value: 'CHF' } });
    expect(screen.getByText('Estimated Taxable Profit')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Legal Structure'), {
      target: { value: chCountry.legalStructures[chCountry.legalStructures.length - 1].id },
    });
    fireEvent.change(screen.getByLabelText('Location / City'), { target: { value: 'Zurich' } });
    fireEvent.change(screen.getByLabelText('Planned Employees'), { target: { value: '20' } });
    fireEvent.change(screen.getByLabelText('Planned Employees'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText(/Annual Revenue/), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText(/Annual Operating Expenses/), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText(/Profit Override/), { target: { value: '0' } });
    fireEvent.change(screen.getByLabelText(/Annual Revenue/), { target: { value: '2000000' } });
    fireEvent.change(screen.getByLabelText(/Annual Operating Expenses/), { target: { value: '1500000' } });
    fireEvent.change(screen.getByLabelText(/Profit Override/), { target: { value: '450000' } });

    // InvestmentCostEstimatorWidget: select currency, test empty/0 fallbacks & valid inputs, save snapshot
    fireEvent.change(container.querySelector('#cost-est-currency-CH')!, { target: { value: 'CHF' } });
    expect(screen.getByText('Estimated First-Year Total Establishment Need')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Target Region / City'), { target: { value: chCountry.capital } });
    fireEvent.change(screen.getByLabelText('Premises Type'), { target: { value: 'Industrial / Warehouse' } });
    fireEvent.change(screen.getByLabelText('Premises Size (m²)'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Local Headcount (Year 1)'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText(/Target Budget/), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText(/Equipment \/ Fit-Out Capex/), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText(/Expected Monthly Operational Expenses/), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Premises Size (m²)'), { target: { value: '300' } });
    fireEvent.change(screen.getByLabelText('Local Headcount (Year 1)'), { target: { value: '15' } });
    fireEvent.change(screen.getByLabelText(/Target Budget/), { target: { value: '1800000' } });
    fireEvent.change(screen.getByLabelText(/Equipment \/ Fit-Out Capex/), { target: { value: '300000' } });
    fireEvent.change(screen.getByLabelText(/Expected Monthly Operational Expenses/), { target: { value: '35000' } });
    fireEvent.click(screen.getByText('Save Estimate to Project'));
    await waitFor(() => expect(onSaveSnapshot).toHaveBeenCalledTimes(1));

    // IncentivesAndEligibilitySection: open eligibility checker, toggle filters, close, search & category
    fireEvent.click(screen.getByText('CHECK MY ELIGIBILITY'));
    expect(screen.getByText('Interactive Candidate Eligibility Check')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Company Size'), { target: { value: 'large' } });
    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[0]); // conductsRnd -> false
    fireEvent.click(checkboxes[1]); // plansHiring -> false
    fireEvent.click(checkboxes[2]); // greenInvestment -> true
    fireEvent.click(checkboxes[2]); // greenInvestment -> false
    fireEvent.click(screen.getByText('Close'));

    const searchBox = screen.getByPlaceholderText(/Search programmes/);
    fireEvent.change(searchBox, { target: { value: 'zzzzz-no-match' } });
    fireEvent.change(searchBox, { target: { value: chIncentives[0]?.programmeName.slice(0, 5) ?? 'Innos' } });
    fireEvent.change(searchBox, { target: { value: '' } });

    const catSelect = screen.getByDisplayValue('All Incentive Categories');
    if (chIncentives[0]) {
      fireEvent.change(catSelect, { target: { value: chIncentives[0].category } });
      fireEvent.change(catSelect, { target: { value: 'ALL' } });
    }

    // Also cover FR + empty regions + empty legalStructures + empty eligibility result
    cleanup();
    const emptyCountry = { ...chCountry, legalStructures: [] };
    renderWithStack(
      <div>
        <TaxEstimatorWidget country={emptyCountry} legalStructureId="" />
        <InvestmentCostEstimatorWidget
          country={chCountry}
          industryId="manufacturing"
          legalStructureId={chCountry.legalStructures[0].id}
          regions={[]}
        />
        <IncentivesAndEligibilitySection
          countryCode="MT"
          industryId="automotive"
          incentives={[]}
        />
      </div>,
      { lang: 'fr', session: null }
    );
    fireEvent.click(screen.getByText('VÉRIFIER MON ÉLIGIBILITÉ'));
    const frChecks = screen.getAllByRole('checkbox');
    fireEvent.click(frChecks[0]);
    fireEvent.click(frChecks[1]);
    await flushMicrotasks();
    expect(screen.getByText(/Pré-évaluation interactive/)).toBeInTheDocument();
  });
});

// ============================================================================
// 9. GuaranteesShell.tsx
// ============================================================================

describe('GuaranteesShell.tsx', () => {
  it('covers badges, statuses, outcomes, disclaimer, and GuaranteesShell across all auth roles in EN and FR', async () => {
    const statuses: ProgrammeStatus[] = [
      'active',
      'requires_confirmation',
      'paused',
      'closed',
      'expired',
      'suspended',
      'other' as ProgrammeStatus,
    ];
    const outcomes: EligibilityOutcome[] = [
      'Potential Match',
      'Further Information Required',
      'Not Matching Current Criteria',
      'Not Currently Available',
    ];

    for (const lang of ['en', 'fr'] as const) {
      const onToggleDemo = vi.fn();
      const r = renderWithStack(
        <GuaranteesShell
          title="Guarantees"
          subtitle="Sub"
          includeDemo={true}
          onToggleDemo={onToggleDemo}
          compareCount={2}
          actions={<button type="button">ExtraAction</button>}
          lastVerifiedAt="2026-03-10T00:00:00Z"
        >
          <GuaranteeDemoBadge />
          <GuaranteeDemoBadge isDemo={false} />
          {statuses.map((s) => (
            <GuaranteeProgrammeStatusText key={s} status={s} />
          ))}
          {outcomes.map((o) => (
            <GuaranteeOutcomeLabel key={o} outcome={o} />
          ))}
          <GuaranteeDisclaimerBar lastVerifiedAt={null} />
        </GuaranteesShell>,
        { route: '/guarantees', lang, session: null }
      );
      fireEvent.click(screen.getByRole('checkbox'));
      expect(onToggleDemo).toHaveBeenCalledWith(false);
      r.unmount();
    }

    // Authenticated roles: business, lender, admin (curator)
    installMockFetch();
    for (const sess of [SESSIONS.businessAlpine, SESSIONS.lenderHelvetia, SESSIONS.adminOps]) {
      const ra = renderWithStack(
        <GuaranteesShell title="Auth Guarantees" subtitle="Sub">
          <div>Guarantee Child</div>
        </GuaranteesShell>,
        { route: '/guarantees/finder', lang: 'en', session: sess }
      );
      await waitFor(() => expect(screen.getByText('Guarantee Child')).toBeInTheDocument());
      ra.unmount();
    }
  });
});

// ============================================================================
// 10. Guide: GuideContext, GuidedQuestionnaire, DashboardGuideCard, FirstLoginWelcomeModal
// ============================================================================

describe('Guide Suite: GuideContext, GuidedQuestionnaire, DashboardGuideCard, FirstLoginWelcomeModal', () => {
  it('throws when useGuide is called outside GuideProvider', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    function Bare() {
      useGuide();
      return null;
    }
    expect(() => render(<Bare />)).toThrow('useGuide must be used inside GuideProvider');
    errSpy.mockRestore();
  });

  it('exercises FirstLoginWelcomeModal visibility, all 4 role badges, storage resilience, and both choices', async () => {
    installMockFetch();

    // 1. Non-workspace route -> returns null
    const rPub = renderWithStack(<FirstLoginWelcomeModal portalRole="business" />, {
      route: '/',
      session: SESSIONS.businessAlpine,
      dismissWelcome: false,
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    rPub.unmount();

    // 2. Corrupt JSON in gbfp_welcome_choice_v1 + all role badges + Go to a module
    for (const [role, route, sess] of [
      ['business', '/business/dashboard', SESSIONS.businessAlpine],
      ['lender', '/lender/dashboard', SESSIONS.lenderHelvetia],
      ['partner', '/documents', SESSIONS.partnerAccountant],
      ['investor', '/investor/dashboard', SESSIONS.investorHorizon],
    ] as const) {
      const fullMenuSpy = vi.fn();
      function ModalWrap() {
        const { registerFullMenuHandler } = useGuide();
        React.useEffect(() => registerFullMenuHandler(fullMenuSpy), [registerFullMenuHandler]);
        return <FirstLoginWelcomeModal portalRole={role} />;
      }
      seedLocalState({ session: sess, lang: role === 'partner' ? 'fr' : 'en', dismissWelcome: false });
      if (role === 'business') {
        // leave gbfp_welcome_choice_v1 absent (covers if (!raw) return {})
      } else if (role === 'lender') {
        window.localStorage.setItem('gbfp_welcome_choice_v1', 'null'); // covers parsed && typeof parsed === 'object' false
      } else {
        window.localStorage.setItem('gbfp_welcome_choice_v1', '{bad'); // covers JSON.parse catch
      }
      const rm = render(
        <LanguageProvider>
          <WorkspaceProvider>
            <WorkflowCurrencyProvider>
              <MemoryRouter initialEntries={[route]}>
                <GuideProvider>
                  <GuidedQuestionnaire />
                  <ModalWrap />
                </GuideProvider>
              </MemoryRouter>
            </WorkflowCurrencyProvider>
          </WorkspaceProvider>
        </LanguageProvider>
      );
      await waitFor(() => expect(screen.getByRole('dialog')).toBeInTheDocument());
      if (role === 'business') {
        // Test writeWelcomeChoice catch branch
        const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
          throw new Error('denied');
        });
        fireEvent.click(screen.getByText('Go to a module'));
        setSpy.mockRestore();
        expect(fullMenuSpy).toHaveBeenCalled();
      } else if (role === 'lender') {
        fireEvent.click(screen.getByText('Help me find what I need'));
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      }
      rm.unmount();
    }
  });

  it('exercises full GuidedQuestionnaire flows: standard branching, planned notice, summary mode, Escape key, Financing Journey 3 steps, and DashboardGuideCard', async () => {
    // Workspace with 2 financialYears (triggers .sort & hasExistingFinancials) and a matching CH working_capital product (triggers providers.length > 0)
    const richWs = makeWorkspacePayload(SESSIONS.businessAlpine);
    const alpineComp = richWs.companies[0];
    richWs.financialYears = [
      {
        ...SEED_BASE.financialYears[0],
        id: 'fy-2024',
        companyId: alpineComp.id,
        fiscalYear: 2024,
        label: 'FY 2024',
        revenue: null,
        ebitdaOverride: null,
        cashAndEquivalents: null,
        shareCapital: 100000,
      },
      {
        ...SEED_BASE.financialYears[0],
        id: 'fy-2025',
        companyId: alpineComp.id,
        fiscalYear: 2025,
        label: 'FY 2025',
        revenue: null,
        ebitdaOverride: null,
        cashAndEquivalents: null,
        shareCapital: 250000,
      },
    ];
    richWs.products = [
      ...richWs.products,
      {
        ...SEED_BASE.products[0],
        id: 'prod-ch-wc',
        lenderName: 'Helvetia Commercial Bank',
        financingType: 'credit_line',
        active: true,
        eligibleTaxonomyIds: [
          'authorized-overdraft',
          'short-term-cash-facility',
          'revolving-credit-line',
          'factoring',
          'invoice-discounting',
          'seasonal-credit',
        ],
        eligibleCountries: [],
        currencies: ['CHF', 'EUR'],
        minAmount: 1000,
        maxAmount: 5000000,
      },
    ];
    installMockFetch((url) => (url.includes('/api/workspace') ? jsonResponse(richWs) : null));

    let guideCtx!: ReturnType<typeof useGuide>;
    function GuideDriver() {
      guideCtx = useGuide();
      return (
        <div>
          <DashboardGuideCard portalRole="business" />
          <DashboardGuideCard portalRole="lender" />
          <DashboardGuideCard portalRole="partner" />
          <DashboardGuideCard portalRole="investor" />
        </div>
      );
    }

    seedLocalState({ session: SESSIONS.businessAlpine, lang: 'en', dismissWelcome: true });
    // Valid + invalid recent paths in storage to cover loadRecentPaths filter branches
    window.localStorage.setItem(
      'gbfp_recent_guide_paths_v1',
      JSON.stringify([
        null,
        { role: 'invalid', url: '/x', destinationId: 'x', label_en: 'X', label_fr: 'X' },
        { role: 'lender', url: '/lender/dashboard', destinationId: 'lender_dashboard', label_en: 'Lender', label_fr: 'Banque' },
        { role: 'partner', url: '/partner/dashboard', destinationId: 'partner_dashboard', label_en: 'Partner', label_fr: 'Partenaire' },
        { role: 'business', url: '/business/diagnostic', destinationId: 'biz_diagnostic', label_en: 'Diagnostic', label_fr: 'Diagnostic FR' },
      ])
    );
    const r1 = render(
      <LanguageProvider>
        <WorkspaceProvider>
          <WorkflowCurrencyProvider>
            <MemoryRouter initialEntries={['/business/dashboard']}>
              <GuideProvider>
                <GuidedQuestionnaire />
                <LocationProbe />
                <GuideDriver />
              </GuideProvider>
            </MemoryRouter>
          </WorkflowCurrencyProvider>
        </WorkspaceProvider>
      </LanguageProvider>
    );
    await waitFor(() => expect(screen.getByText('Find financing (3-step guide)')).toBeInTheDocument());

    // 1. Standard role flow: open via DashboardGuideCard -> branch -> history pill -> summary -> reset -> destination
    fireEvent.click(screen.getAllByText('Guide me')[0]);
    expect(within(screen.getByRole('dialog')).getByText('What would you like to achieve today?')).toBeInTheDocument();

    // Escape closes guide
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Open again, go to Health branch
    fireEvent.click(screen.getAllByText('Guide me')[0]);
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Understand my financial health'));
    expect(within(screen.getByRole('dialog')).getByText('Which financial intelligence task do you need?')).toBeInTheDocument();

    // Summary mode via "Change my answers"
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Change my answers'));
    expect(within(screen.getByRole('dialog')).getByText('Change my answers')).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Continue current step'));
    // Go back via footer Back button
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Back'));
    expect(within(screen.getByRole('dialog')).getByText('What would you like to achieve today?')).toBeInTheDocument();

    // Summary when history is empty (via context)
    act(() => guideCtx.toggleSummaryMode());
    expect(within(screen.getByRole('dialog')).getByText('You are currently on the first question.')).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Back')); // exits summaryMode

    // Branch again -> click history breadcrumb pill -> jumpToHistoryIndex
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Understand my financial health'));
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Understand my financial health')); // breadcrumb pill
    expect(within(screen.getByRole('dialog')).getByText('What would you like to achieve today?')).toBeInTheDocument();

    // Planned Feature Notice flow: Buy, sell or value a company -> Buy (planned)
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Buy, sell or value a company'));
    const plannedBtn = within(screen.getByRole('dialog')).getByText(/Buy a company|Buy an existing/i);
    fireEvent.click(plannedBtn);
    expect(within(screen.getByRole('dialog')).getByText('This module is planned')).toBeInTheDocument();
    // Back dismisses plannedNotice
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Back'));
    expect(within(screen.getByRole('dialog')).queryByText('This module is planned')).not.toBeInTheDocument();
    // Trigger again and dismiss via "Choose another option"
    fireEvent.click(within(screen.getByRole('dialog')).getByText(/Buy a company|Buy an existing/i));
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Choose another option'));
    // Trigger again and open closest available alternative
    fireEvent.click(within(screen.getByRole('dialog')).getByText(/Buy a company|Buy an existing/i));
    fireEvent.click(within(screen.getByRole('dialog')).getByText(/Open closest available tool/));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Now DashboardGuideCard renders recentPaths!
    expect(screen.getAllByText('Recent & saved:').length).toBeGreaterThanOrEqual(1);

    // Open atSummary with history populated via context
    act(() => guideCtx.openGuide('business', { atSummary: true }));
    expect(within(screen.getByRole('dialog')).getByText('Start over')).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Change'));
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Understand my financial health'));
    fireEvent.click(within(screen.getByRole('dialog')).getByText(/Use free financial calculators/));
    expect(screen.getByTestId('loc-probe').textContent).toContain('/resources');

    // 2. 3-Step Financing Journey Flow
    fireEvent.click(screen.getByText('Find financing (3-step guide)'));
    expect(within(screen.getByRole('dialog')).getByText('What do you need financing for?')).toBeInTheDocument();
    // Back from step 1 returns to root
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Back'));
    expect(within(screen.getByRole('dialog')).getByText('What would you like to achieve today?')).toBeInTheDocument();
    // Start financing journey from root option
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Find financing'));
    // Step 1 -> select purpose
    fireEvent.click(within(screen.getByRole('dialog')).getByText(/Short-term cash|Day-to-day cash/i));
    // Step 2: change currency, enter amount, click all 4 bands, timings, assets
    fireEvent.change(within(screen.getByRole('dialog')).getByLabelText('Currency *'), { target: { value: 'CHF' } });
    fireEvent.change(within(screen.getByRole('dialog')).getByLabelText(/Exact amount/), { target: { value: '120000' } });
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Under 50k'));
    fireEvent.click(within(screen.getByRole('dialog')).getByText('50k – 250k'));
    fireEvent.click(within(screen.getByRole('dialog')).getByText('250k – 1M'));
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Over 1M'));
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Urgent (within weeks)'));
    fireEvent.click(within(screen.getByRole('dialog')).getByText('1 to 3 months'));
    fireEvent.click(within(screen.getByRole('dialog')).getByText(/Unpaid B2B customer invoices/));

    // Summary mode during Financing Journey
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Change my answers'));
    const changeBtns = within(screen.getByRole('dialog')).getAllByText('Change');
    fireEvent.click(changeBtns[0]); // goToFinancingStep(1)
    fireEvent.click(within(screen.getByRole('dialog')).getByText(/Short-term cash|Day-to-day cash/i)); // back to step 2
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Change my answers'));
    fireEvent.click(within(screen.getByRole('dialog')).getAllByText('Change')[1]); // goToFinancingStep(2)

    // Back from step 2 -> step 1, then forward to step 2 -> step 3
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Back'));
    fireEvent.click(within(screen.getByRole('dialog')).getByText(/Short-term cash|Day-to-day cash/i));
    fireEvent.click(within(screen.getByRole('dialog')).getByText('See recommended mechanisms'));

    // Step 3: recommended matches
    expect(within(screen.getByRole('dialog')).getByText('Top matching financing options')).toBeInTheDocument();
    // Back from step 3 -> step 2 -> step 3
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Back'));
    fireEvent.click(within(screen.getByRole('dialog')).getByText('See recommended mechanisms'));

    // Toggle Compare checkboxes (check & uncheck)
    const cmpChecks = within(screen.getByRole('dialog')).getAllByRole('checkbox');
    fireEvent.click(cmpChecks[0]);
    fireEvent.click(cmpChecks[0]); // uncheck
    fireEvent.click(cmpChecks[0]); // check again
    // Save for later twice (covers duplicate guard)
    const saveBtns = within(screen.getByRole('dialog')).getAllByText('Save for later');
    fireEvent.click(saveBtns[0]);
    expect(within(screen.getByRole('dialog')).getByText('Saved')).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Saved'));

    // Compare selected
    fireEvent.click(within(screen.getByRole('dialog')).getByText(/Compare selected/));
    expect(screen.getByTestId('loc-probe').textContent).toContain('/business/financing/compare');

    // Re-open with atSummary while financingJourney.active -> opens directly
    act(() => guideCtx.openGuide('business', { atSummary: true }));
    expect(within(screen.getByRole('dialog')).getByText('Top matching financing options')).toBeInTheDocument();

    // Open solution detail from guide
    fireEvent.click(within(screen.getByRole('dialog')).getAllByText('View details & checklist')[0]);
    expect(screen.getByTestId('loc-probe').textContent).toContain('/business/financing/solutions/');

    // Re-open and test Step 3 "Start a financing request" button directly + Compare all 3 (empty selectedCompareIds) + all amount bands
    act(() => guideCtx.openGuide('business', { atSummary: true }));
    fireEvent.click(within(screen.getByRole('dialog')).getAllByText('Start a financing request')[0]);
    expect(screen.getByTestId('loc-probe').textContent).toContain('useLatestDiagnostic=1');

    // Test each amount band including over_1m and undefined (separate act per state update!)
    for (const band of ['under_50k', '50k_250k', '250k_1m', 'over_1m', undefined] as const) {
      act(() => {
        guideCtx.updateFinancingContext({ exactAmount: '', amountBand: band });
      });
      act(() => {
        guideCtx.launchFinancingRequestFromGuide('authorized-overdraft');
      });
    }

    // Summary during Financing Journey with band (no exactAmount) & currency='' & purpose unset + Step 2 empty currency + Step 3 empty currency
    act(() => {
      guideCtx.openGuide('business', { startFinancingJourney: true });
      guideCtx.updateFinancingContext({ exactAmount: '', amountBand: '50k_250k', currency: '' });
    });
    act(() => {
      guideCtx.goToFinancingStep(2); // renders Step 2 with empty currency (L501)
    });
    act(() => {
      guideCtx.goToFinancingStep(3); // renders Step 3 with empty currency (L669)
    });
    act(() => {
      guideCtx.startFinancingJourneyFlow(); // prev.currency === '' -> defaultCurrency (L336)
      guideCtx.updateFinancingContext({ exactAmount: '', amountBand: '50k_250k', currency: '' });
    });
    act(() => {
      guideCtx.toggleSummaryMode();
    });
    expect(within(screen.getByRole('dialog')).getByText(/50k – 250k/)).toBeInTheDocument();

    // Compare with empty selectedCompareIds (uses financingMatches fallback), plus defensive no-op guards
    act(() => {
      guideCtx.updateFinancingContext({ currency: 'CHF' });
      guideCtx.setFinancingPurpose('short_term_cash');
    });
    act(() => {
      guideCtx.openCompareFromGuide();
      guideCtx.openCompareFromGuide(['authorized-overdraft', 'revolving-credit-line']);
      guideCtx.jumpToHistoryIndex(99);
      guideCtx.jumpToHistoryIndex(0);
      guideCtx.resetGuide();
    });
    act(() => {
      guideCtx.goBack(); // history.length === 0 in fresh render -> L424!
      guideCtx.openPlannedAlternative();
      guideCtx.saveFinancingMatchForLater('nonexistent-id');
      guideCtx.openGuide(); // no overrideRole -> derivedRole
    });

    // Separate act per role so GuidedQuestionnaire renders partner, lender, and investor badges
    act(() => guideCtx.openGuide('lender'));
    expect(within(screen.getByRole('dialog')).getByText(/Bank \/ Institution Space/)).toBeInTheDocument();
    act(() => guideCtx.openGuide('partner'));
    expect(within(screen.getByRole('dialog')).getByText(/Advisor \/ Expert Space/)).toBeInTheDocument();
    act(() => guideCtx.openGuide('investor'));
    expect(within(screen.getByRole('dialog')).getByText(/Private Capital \/ Investor Space/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByText('Show me the full menu').slice(-1)[0]);

    // Also cover saveRecentPaths setItem throw catch
    const setSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    act(() => guideCtx.saveFinancingMatchForLater('authorized-overdraft'));
    setSpy.mockRestore();

    r1.unmount();

    // 3. FR locale pass for GuidedQuestionnaire (standard branch + planned notice + summary + Financing Journey band summary + DashboardGuideCard FR recentPaths)
    seedLocalState({ session: SESSIONS.businessAlpine, lang: 'fr', dismissWelcome: true });
    window.localStorage.setItem(
      'gbfp_recent_guide_paths_v1',
      JSON.stringify([
        { role: 'business', firstChoiceId: 'biz_goal_health', url: '/business/diagnostic', destinationId: 'biz_diagnostic', label_en: 'Diagnostic', label_fr: 'Diagnostic FR' },
      ])
    );
    const rFr = render(
      <LanguageProvider>
        <WorkspaceProvider>
          <WorkflowCurrencyProvider>
            <MemoryRouter initialEntries={['/business/dashboard']}>
              <GuideProvider>
                <GuidedQuestionnaire />
                <DashboardGuideCard portalRole="business" />
              </GuideProvider>
            </MemoryRouter>
          </WorkflowCurrencyProvider>
        </WorkspaceProvider>
      </LanguageProvider>
    );
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(screen.getByText('Diagnostic FR')).toBeInTheDocument();

    // FR Standard branch + Planned Notice + Summary
    fireEvent.click(screen.getByText('Me guider'));
    const frDlg1 = screen.getByRole('dialog');
    fireEvent.click(within(frDlg1).getByText(/Acheter, céder ou valoriser/));
    fireEvent.click(within(frDlg1).getByText('Modifier mes réponses'));
    fireEvent.click(within(frDlg1).getByText('Poursuivre l’étape en cours'));
    fireEvent.click(within(frDlg1).getByText(/Acheter une entreprise|Acquérir/i));
    expect(within(frDlg1).getByText('Ce module est prévu prochainement')).toBeInTheDocument();
    fireEvent.click(within(frDlg1).getByLabelText('Fermer le guide'));

    // FR Financing Journey with band + summary (no purpose selected first, then selected)
    fireEvent.click(screen.getByText(/Trouver un financement \(3 étapes\)/));
    const frDialog = screen.getByRole('dialog');
    fireEvent.click(within(frDialog).getByText('Modifier mes réponses'));
    expect(within(frDialog).getByText('Non sélectionné')).toBeInTheDocument();
    fireEvent.click(within(frDialog).getByText('Poursuivre l’étape en cours'));
    fireEvent.click(within(frDialog).getByText(FINANCING_PURPOSE_OPTIONS[0].label_fr));
    fireEvent.click(within(frDialog).getByText('50 k – 250 k'));
    fireEvent.click(within(frDialog).getByText('Modifier mes réponses'));
    expect(within(frDialog).getByText(/50 k – 250 k/)).toBeInTheDocument();
    fireEvent.click(within(frDialog).getByText('Poursuivre l’étape en cours'));
    fireEvent.click(within(frDialog).getByText('Voir les mécanismes adaptés'));
    expect(within(frDialog).getByText('Solutions de financement recommandées')).toBeInTheDocument();
    rFr.unmount();

    // 4. Unauthenticated / unknown currency fallback ('EUR') + financials without countryCode & without latestFyLabel + non-array recentPaths
    const noCountryWs = makeWorkspacePayload(SESSIONS.businessAlpine);
    noCountryWs.companies = [{ ...noCountryWs.companies[0], preferredCurrency: '', jurisdictionCode: '' }];
    noCountryWs.organizations = noCountryWs.organizations.map((o) =>
      o.id === SESSIONS.businessAlpine.orgId ? { ...o, jurisdictionCode: '' } : o
    );
    noCountryWs.financialYears = [
      { ...SEED_BASE.financialYears[0], companyId: noCountryWs.companies[0].id, label: undefined as unknown as string, revenue: 1000 },
    ];
    installMockFetch((url) => (url.includes('/api/workspace') ? jsonResponse(noCountryWs) : null));
    seedLocalState({ session: SESSIONS.businessAlpine, lang: 'en', dismissWelcome: true });
    window.localStorage.setItem('gbfp_recent_guide_paths_v1', JSON.stringify({ not: 'array' }));
    let ctxNoCountry!: ReturnType<typeof useGuide>;
    function NoCountryProbe() {
      ctxNoCountry = useGuide();
      return null;
    }
    const rNc = render(
      <LanguageProvider>
        <WorkspaceProvider>
          <WorkflowCurrencyProvider>
            <MemoryRouter initialEntries={['/business/dashboard']}>
              <GuideProvider>
                <GuidedQuestionnaire />
                <NoCountryProbe />
              </GuideProvider>
            </MemoryRouter>
          </WorkflowCurrencyProvider>
        </WorkspaceProvider>
      </LanguageProvider>
    );
    await waitFor(() => expect(ctxNoCountry.knownCompanySummary.hasExistingFinancials).toBe(true));
    act(() => {
      ctxNoCountry.startFinancingJourneyFlow();
      ctxNoCountry.setFinancingPurpose('short_term_cash');
    });
    expect(within(screen.getByRole('dialog')).getByText(/Existing financial statements \(FY\)/)).toBeInTheDocument();
    rNc.unmount();

    // Corrupt JSON in recentPaths + unauthenticated workspace === null + missing financialYears fallback
    installMockFetch();
    seedLocalState({ session: null, lang: 'fr', dismissWelcome: true });
    window.localStorage.setItem('gbfp_recent_guide_paths_v1', '{corrupt');
    const rAnon = render(
      <LanguageProvider>
        <WorkspaceProvider>
          <WorkflowCurrencyProvider>
            <MemoryRouter initialEntries={['/']}>
              <GuideProvider>
                <GuidedQuestionnaire />
                <NoCountryProbe />
              </GuideProvider>
            </MemoryRouter>
          </WorkflowCurrencyProvider>
        </WorkspaceProvider>
      </LanguageProvider>
    );
    await flushMicrotasks();
    act(() => ctxNoCountry.openGuide('business'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    rAnon.unmount();

    // Workspace with company having no preferredCurrency/jurisdictionCode and undefined financialYears (hits L179 & L189)
    const emptyFyWs = makeWorkspacePayload(SESSIONS.businessAlpine);
    emptyFyWs.companies = [{ ...emptyFyWs.companies[0], preferredCurrency: '', jurisdictionCode: 'ZZ' }];
    emptyFyWs.financialYears = undefined as unknown as WorkspacePayload['financialYears'];
    installMockFetch((url) => (url.includes('/api/workspace') ? jsonResponse(emptyFyWs) : null));
    seedLocalState({ session: SESSIONS.businessAlpine, lang: 'en', dismissWelcome: true });
    const rEmptyFy = render(
      <LanguageProvider>
        <WorkspaceProvider>
          <WorkflowCurrencyProvider>
            <MemoryRouter initialEntries={['/business/dashboard']}>
              <GuideProvider>
                <NoCountryProbe />
              </GuideProvider>
            </MemoryRouter>
          </WorkflowCurrencyProvider>
        </WorkspaceProvider>
      </LanguageProvider>
    );
    await flushMicrotasks();
    act(() => {
      ctxNoCountry.updateFinancingContext({ currency: '' });
    });
    rEmptyFy.unmount();
  });
});

// ============================================================================
// 11. Home: EditorialMedia, InternationalNetworkMap
// ============================================================================

describe('Home Components: EditorialMedia & InternationalNetworkMap', () => {
  it('covers EditorialPhoto load, error, eager, and no-overlay states', () => {
    render(
      <div>
        <EditorialPhoto src="/photo1.jpg" alt="Photo 1" />
        <EditorialPhoto src="/photo2.jpg" alt="Photo 2" eager overlayClassName="">
          <span>Caption</span>
        </EditorialPhoto>
      </div>
    );
    const img1 = screen.getByAltText('Photo 1');
    fireEvent.load(img1);
    expect(img1.className).toContain('opacity-100');

    const img2 = screen.getByAltText('Photo 2');
    fireEvent.error(img2);
    expect(screen.queryByAltText('Photo 2')).not.toBeInTheDocument();
    expect(screen.getByText('Caption')).toBeInTheDocument();
  });

  it('covers InternationalNetworkMap pin click/hover/focus and country list hover/focus in EN and FR', () => {
    for (const lang of ['en', 'fr'] as const) {
      const r = render(
        <MemoryRouter>
          <InternationalNetworkMap lang={lang} />
        </MemoryRouter>
      );
      const caPin = screen.getByRole('button', { name: 'CA' });
      fireEvent.mouseEnter(caPin);
      fireEvent.focus(caPin);
      fireEvent.click(caPin);
      expect(screen.getAllByText('Canada').length).toBeGreaterThanOrEqual(1);

      const frPin = screen.getByRole('button', { name: 'FR' });
      fireEvent.click(frPin);
      expect(screen.getAllByText('France').length).toBeGreaterThanOrEqual(1);

      const mtLink = screen.getByRole('link', { name: /MT/ });
      fireEvent.mouseEnter(mtLink);
      fireEvent.focus(mtLink);
      r.unmount();
    }
  });
});

// ============================================================================
// 12. Public Components (5 files)
// ============================================================================

describe('Public Components', () => {
  it('covers BusinessPlanningSuite tabs, currency switch confirm, budget & financing gap states in EN and FR', async () => {
    const { container } = renderWithStack(<BusinessPlanningSuite />, { lang: 'en', session: null });
    await flushMicrotasks();
    expect(screen.getByText('10-Part Business Plan Starter Blueprint')).toBeInTheDocument();

    // Canvas tab
    fireEvent.click(screen.getByText('Business Model Canvas'));
    const textareas = container.querySelectorAll('textarea');
    fireEvent.change(textareas[0], { target: { value: 'Key supplier' } });

    // Budget tab without currency -> banner
    fireEvent.click(screen.getByText('Investment Budget Template'));
    expect(screen.getByRole('status')).toBeInTheDocument();

    // Financing tab without currency -> banner
    fireEvent.click(screen.getByText('Financing Plan & Gap'));
    expect(screen.getByRole('status')).toBeInTheDocument();

    // Select currency CHF
    const curSel = container.querySelector('#business-planning-currency') as HTMLSelectElement;
    fireEvent.change(curSel, { target: { value: 'CHF' } });
    // Same currency no-op
    fireEvent.change(curSel, { target: { value: 'CHF' } });

    // Budget tab with CHF -> enter amounts
    fireEvent.click(screen.getByText('Investment Budget Template'));
    const numInputs = container.querySelectorAll('input[type="number"]');
    fireEvent.change(numInputs[0], { target: { value: '100000' } });
    fireEvent.change(numInputs[5], { target: { value: '20000' } });
    fireEvent.click(screen.getByText('Continue to Financing Plan & Gap'));

    // Financing tab: Gap > 0, Balanced === 0, Surplus < 0
    expect(screen.getByText(/Remaining Financing Gap/)).toBeInTheDocument();
    const finInputs = container.querySelectorAll('input[type="number"]');
    fireEvent.change(finInputs[0], { target: { value: '40000' } });
    fireEvent.change(finInputs[1], { target: { value: '80000' } });
    expect(screen.getByText('Project Sources & Uses Balanced')).toBeInTheDocument();
    fireEvent.change(finInputs[2], { target: { value: '15000' } });
    expect(screen.getByText(/Funding Surplus \/ Buffer/)).toBeInTheDocument();

    // Currency switch confirmation: Cancel, KeepNominal, ClearAndSwitch
    fireEvent.change(curSel, { target: { value: 'USD' } });
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    fireEvent.click(screen.getByText(/Cancel \(stay in CHF\)/));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();

    fireEvent.change(curSel, { target: { value: 'USD' } });
    fireEvent.click(screen.getByText(/Confirm figures as raw USD/));
    expect(curSel.value).toBe('USD');

    fireEvent.change(curSel, { target: { value: 'EUR' } });
    fireEvent.click(screen.getByText(/Clear entered amounts & switch to EUR/));
    expect(curSel.value).toBe('EUR');

    // FR pass (with currency selected on budget tab so fmt runs with fr-FR)
    cleanup();
    const rFr = renderWithStack(<BusinessPlanningSuite />, { lang: 'fr', session: null });
    await flushMicrotasks();
    expect(screen.getByText('Trame Business Plan en 10 parties')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Ouvrir l’éditeur complet'));
    fireEvent.change(rFr.container.querySelector('#business-planning-currency')!, { target: { value: 'EUR' } });
    fireEvent.click(screen.getByText('Budget d’investissement'));
    fireEvent.change(rFr.container.querySelectorAll('input[type="number"]')[0], { target: { value: '50000' } });
    expect(screen.getByText(/Coût total du programme/)).toBeInTheDocument();
  });

  it('covers BusinessSupportCentre pillars, expert category filters, consultation modal validation/success/error in EN and FR', async () => {
    let contactFail = false;
    installMockFetch((url) => {
      if (url.includes('/api/public/contact')) {
        if (contactFail) return jsonResponse({ error: 'Contact failed' }, 500);
        return jsonResponse({ inquiry: { id: 'INQ-99' } });
      }
      return null;
    });

    const { container } = renderWithStack(<BusinessSupportCentre />, { lang: 'en', session: null });
    await flushMicrotasks();
    fireEvent.click(screen.getByText('B. Manage Your Business'));
    fireEvent.click(screen.getByText('C. Grow Your Business'));
    fireEvent.click(screen.getByText('D. Learn and Develop'));
    fireEvent.click(screen.getByText('Browse Professional Directory'));

    // Filter expert categories
    fireEvent.click(screen.getByText('Chartered Accountants'));
    fireEvent.click(screen.getByText('All'));

    // Open modal -> close via X -> open -> close via Cancel -> open -> invalid submit -> error -> success
    fireEvent.click(screen.getAllByText('Request Consultation')[0]);
    fireEvent.click(screen.getByLabelText('Close modal'));

    fireEvent.click(screen.getAllByText('Request Consultation')[0]);
    fireEvent.click(screen.getByText('Cancel'));

    fireEvent.click(screen.getAllByText('Request Consultation')[0]);
    const modalForm = container.querySelector('form')!;
    fireEvent.submit(modalForm); // invalid empty -> error toast
    await waitFor(() => expect(screen.getByText(/Please complete your name/)).toBeInTheDocument());

    const dialog = screen.getByRole('dialog');
    const inputs = dialog.querySelectorAll('input');
    const textarea = dialog.querySelector('textarea')!;
    fireEvent.change(inputs[0], { target: { value: 'Claire Martin' } });
    fireEvent.change(inputs[1], { target: { value: 'claire@acme.ch' } });
    fireEvent.change(inputs[2], { target: { value: 'Acme SA' } });
    fireEvent.change(textarea, { target: { value: 'Need balance sheet review' } });

    contactFail = true;
    fireEvent.submit(modalForm);
    await waitFor(() => expect(screen.getByText('Contact failed')).toBeInTheDocument());

    contactFail = false;
    fireEvent.submit(modalForm);
    await waitFor(() => expect(screen.getByText(/Consultation request recorded \(INQ-99\)/)).toBeInTheDocument());
    fireEvent.click(screen.getByText('Done'));

    // FR locale pass + submit with empty company (covers lang === 'fr' targetName & organization: undefined) + unknown initialPillar fallback
    cleanup();
    installMockFetch();
    const rFr = renderWithStack(<BusinessSupportCentre initialPillar={'experts'} />, { lang: 'fr', session: null });
    await flushMicrotasks();
    expect(screen.getByText(/Mention de transparence/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByText('Demander un rendez-vous')[0]);
    const frDlg = screen.getByRole('dialog');
    const frInputs = frDlg.querySelectorAll('input');
    fireEvent.change(frInputs[0], { target: { value: 'Jean Dupont' } });
    fireEvent.change(frInputs[1], { target: { value: 'jean@dupont.fr' } });
    // leave frInputs[2] (company) blank -> undefined
    fireEvent.change(frDlg.querySelector('textarea')!, { target: { value: 'Conseil bilan' } });
    fireEvent.submit(frDlg.querySelector('form')!);
    await waitFor(() => expect(screen.getByText(/Demande enregistrée/)).toBeInTheDocument());
    rFr.unmount();

    const rFallback = renderWithStack(
      <BusinessSupportCentre initialPillar={'unknown' as 'start'} />,
      { lang: 'en', session: null }
    );
    await flushMicrotasks();
    expect(screen.getAllByText('A. Start Your Business').length).toBeGreaterThanOrEqual(1);
    rFallback.unmount();
  });

  it('covers FinancialEducationReader modal open/close, query param ?article=, and EN/FR', async () => {
    // 1. Auto-open via ?article=ebitda and close (clears search param)
    const r1 = renderWithStack(<FinancialEducationReader />, {
      route: '/resources?tab=education&article=ebitda',
      lang: 'en',
      session: null,
    });
    await flushMicrotasks();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Plain-language definition')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Close'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Open manually via Read article and close via X
    fireEvent.click(screen.getAllByText('Read article')[0]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Close article'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    r1.unmount();

    // 2. Non-existent ?article=unknown + FR locale
    renderWithStack(<FinancialEducationReader />, {
      route: '/resources?article=nonexistent',
      lang: 'fr',
      session: null,
    });
    await flushMicrotasks();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getAllByText('Lire l’article')).toHaveLength(EDUCATION_ARTICLES.length);
    fireEvent.click(screen.getAllByText('Lire l’article')[0]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('covers FinancingCategoriesShowcase interactions and all mapTaxonomyToCategoryKey branches in EN and FR', () => {
    const mechanisms = [
      'seasonal-credit',
      'equipment-machinery-loan',
      'business-acquisition-loan',
      'participatory-subordinated-loan',
      'authorized-overdraft',
      'factoring',
      'commercial-real-estate-loan',
      'equipment-leasing',
      'import-letter-of-credit',
      'revenue-based-financing',
      'unknown-mech',
    ];
    for (const m of mechanisms) {
      const r = renderWithStack(<FinancingCategoriesShowcase />, {
        route: `/financing-solutions?mechanism=${m}`,
        lang: m === 'factoring' ? 'fr' : 'en',
        session: null,
      });
      if (m === 'seasonal-credit') {
        fireEvent.click(screen.getAllByText('Learn more')[0]);
        fireEvent.click(screen.getAllByText('Marketplace')[0]);
        fireEvent.click(screen.getByText('Prepare Request'));
      }
      r.unmount();
    }
  });

  it('covers FreeFinancialToolsSuite across all 6 tools, disabled/empty/invalid/valid/sample/export/switch states in EN and FR', async () => {
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    // Helper with currency clear button so we can test !hasCurrency banner on all tabs
    function ToolsHarness({ initialTool = 'loan' as const }: { initialTool?: 'loan' | 'health' | 'bfr' | 'breakeven' | 'investment' | 'cashflow' }) {
      const { clearWorkflowCurrency } = useWorkflowCurrency();
      return (
        <div>
          <button type="button" onClick={clearWorkflowCurrency}>clear-cur</button>
          <FreeFinancialToolsSuite initialTool={initialTool} />
        </div>
      );
    }

    const { container } = renderWithStack(<ToolsHarness />, { lang: 'en', session: null });
    await flushMicrotasks();

    // 1. Clear currency -> test !hasCurrency disabled view on all 5 visible tabs
    fireEvent.click(screen.getByText('clear-cur'));
    expect(screen.getByRole('status')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'WCR Calculator' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Break-even Calculator' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Investment Calculator' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Cash Flow Planner' }));
    fireEvent.click(screen.getByRole('tab', { name: 'Loan Calculator' }));

    // 2. Select EUR currency + same-currency no-op
    const curSel = container.querySelector('#free-tools-currency') as HTMLSelectElement;
    fireEvent.change(curSel, { target: { value: 'EUR' } });
    fireEvent.change(curSel, { target: { value: 'EUR' } });

    // LOAN tool: invalid amount -> error, then Fill sample -> valid -> edit inputs -> toggle schedule -> Download CSV
    fireEvent.change(screen.getByLabelText(/Financing amount/), { target: { value: '-100' } });
    fireEvent.change(screen.getByLabelText(/Annual interest rate/), { target: { value: '5' } });
    fireEvent.change(screen.getByLabelText(/Duration/), { target: { value: '36' } });
    fireEvent.change(screen.getByLabelText(/Repayment frequency/), { target: { value: 'quarterly' } });
    fireEvent.click(screen.getByText(/Fill sample figures/));
    fireEvent.change(screen.getByLabelText(/Repayment frequency/), { target: { value: 'monthly' } });
    fireEvent.click(screen.getByText(/View all \d+ periods/));
    fireEvent.click(screen.getByText('Show first 6 periods'));
    fireEvent.click(screen.getByText('Download Report'));

    // Currency switch confirm flow (Cancel -> KeepNominal -> ClearAndSwitch)
    fireEvent.change(curSel, { target: { value: 'CHF' } });
    fireEvent.click(screen.getByText(/Cancel \(stay in EUR\)/));
    fireEvent.change(curSel, { target: { value: 'CHF' } });
    fireEvent.click(screen.getByText(/Confirm figures as raw CHF/));
    fireEvent.change(curSel, { target: { value: 'EUR' } });
    fireEvent.click(screen.getByText(/Clear entered amounts & switch to EUR/));

    // WCR / BFR tool: partial null fields (inventory-only -> receivables-only) -> fill sample -> edit -> Download JSON
    fireEvent.click(screen.getByRole('tab', { name: 'WCR Calculator' }));
    fireEvent.change(screen.getByLabelText(/Inventory & Stock/), { target: { value: '50000' } });
    fireEvent.change(screen.getByLabelText(/Inventory & Stock/), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText(/Trade Receivables/), { target: { value: '80000' } });
    fireEvent.click(screen.getByText(/Fill sample figures/));
    fireEvent.change(screen.getByLabelText(/Inventory & Stock/), { target: { value: '150000' } });
    fireEvent.change(screen.getByLabelText(/Trade Receivables/), { target: { value: '200000' } });
    fireEvent.change(screen.getByLabelText(/Operating & Supplier Payables/), { target: { value: '120000' } });
    fireEvent.click(screen.getByText('Download Report'));

    // BREAK-EVEN tool: invalid (var >= price) -> fill sample -> edit -> Download JSON
    fireEvent.click(screen.getByRole('tab', { name: 'Break-even Calculator' }));
    fireEvent.change(screen.getByLabelText(/Annual Fixed Costs/), { target: { value: '100000' } });
    fireEvent.change(screen.getByLabelText(/Variable Cost per Unit/), { target: { value: '100' } });
    fireEvent.change(screen.getByLabelText(/Selling Price per Unit/), { target: { value: '50' } });
    fireEvent.click(screen.getByText(/Fill sample figures/));
    fireEvent.click(screen.getByText('Download Report'));

    // INVESTMENT tool: invalid (initial <= 0) -> edit discount rate -> unrecovered -> fill sample -> Download JSON
    fireEvent.click(screen.getByRole('tab', { name: 'Investment Calculator' }));
    fireEvent.change(screen.getByLabelText(/Initial Investment/), { target: { value: '0' } });
    fireEvent.change(screen.getByLabelText(/Horizon \(Years\)/), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText(/Optional Discount Rate/), { target: { value: '7.5' } });
    fireEvent.change(screen.getByLabelText(/Optional Discount Rate/), { target: { value: '' } });
    const yearInputs = container.querySelectorAll('input[placeholder="EUR"]');
    fireEvent.change(yearInputs[0], { target: { value: '1000' } });
    fireEvent.change(screen.getByLabelText(/Initial Investment/), { target: { value: '500000' } });
    fireEvent.change(yearInputs[0], { target: { value: '-1000' } });
    fireEvent.click(screen.getByText(/Fill sample figures/));
    fireEvent.click(screen.getByText('Download Report'));

    // CASH FLOW tool: sparse input (blank openingCash & blank columns -> CSV download) -> negative net change -> fill sample -> Clear amounts
    fireEvent.click(screen.getByRole('tab', { name: 'Cash Flow Planner' }));
    fireEvent.click(screen.getByText('Clear amounts'));
    fireEvent.change(screen.getByLabelText('Month 1 operatingExpenses'), { target: { value: '9000' } });
    fireEvent.click(screen.getByText('Download Report'));
    fireEvent.click(screen.getByText(/Fill sample figures/));
    fireEvent.change(screen.getByLabelText(/Opening cash/), { target: { value: '-90000' } });
    fireEvent.change(screen.getByLabelText('Month 1 revenue'), { target: { value: '1000' } });
    fireEvent.click(screen.getByText('Download Report'));
    fireEvent.click(screen.getByText('Clear amounts'));

    // Footer link
    fireEvent.click(screen.getByText('Create Free Account & Save Analysis'));
    expect(clickSpy).toHaveBeenCalled();

    // HEALTH merged tool view + Fill sample + Download JSON + FR locale + FR Loan formatting
    cleanup();
    renderWithStack(<ToolsHarness initialTool="health" />, { lang: 'fr', session: null });
    await flushMicrotasks();
    expect(screen.getByText(/Le bilan de santé financière est intégré/)).toBeInTheDocument();
    fireEvent.click(screen.getByText(/Remplir avec un exemple/));
    fireEvent.click(screen.getByText('Télécharger le rapport'));
    fireEvent.click(screen.getByRole('tab', { name: 'Simulateur de prêt' }));
    fireEvent.click(screen.getByText(/Remplir avec un exemple/));
    clickSpy.mockRestore();
  });
});

// ============================================================================
// 13. Solutions: SolutionsShell, NeedsWizardSection, GuidedNeedsAssessment
// ============================================================================

describe('Solutions Components', () => {
  it('covers SolutionsShell, useModuleLang, GlossaryTerm, and back navigation branches', async () => {
    installMockFetch();
    function LangShellTest({ backTo }: { backTo?: string }) {
      const [lang, setLang] = useModuleLang();
      return (
        <SolutionsShell
          kicker="Kicker"
          title="Solution Title"
          subtitle="Subtitle text"
          breadcrumbs={[
            { label: 'Home', to: '/' },
            { label: 'Middle' },
            { label: 'Current' },
          ]}
          backTo={backTo}
          lang={lang}
          onChangeLang={setLang}
          actions={<button type="button">ShellAct</button>}
        >
          <GlossaryTerm termKey="factoring" lang={lang} />
          <GlossaryTerm termKey="factoring" label="Custom Factoring" lang="fr" />
          <GlossaryTerm termKey={'nonexistent' as keyof typeof import('../../src/data/solutionsSupportData.ts').FINANCIAL_GLOSSARY} />
        </SolutionsShell>
      );
    }

    // Public + backTo provided
    const r1 = renderWithStack(<LangShellTest backTo="/resources" />, { lang: 'en', session: null });
    const termBtn = screen.getAllByRole('button', { name: /Factoring/i })[0];
    fireEvent.mouseEnter(termBtn);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    fireEvent.mouseLeave(termBtn);
    fireEvent.click(termBtn);
    expect(screen.getByRole('tooltip')).toBeInTheDocument();
    fireEvent.blur(termBtn);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

    // Switch EN <-> FR inside SolutionsShell's own main region (hits L246 & L261)
    const shellMain = r1.container.querySelector('main')!;
    fireEvent.click(within(shellMain).getByRole('button', { name: 'FR' }));
    fireEvent.click(within(shellMain).getByRole('button', { name: 'EN' }));

    // Back button with backTo
    fireEvent.click(screen.getByText('Back'));
    expect(screen.getByTestId('loc-probe').textContent).toBe('/resources');
    r1.unmount();

    // Authenticated + no backTo (history.length > 1 and history.length === 1)
    const histDesc = Object.getOwnPropertyDescriptor(window.history, 'length');
    Object.defineProperty(window.history, 'length', { value: 3, configurable: true });
    const r2 = renderWithStack(<LangShellTest />, { lang: 'en', session: SESSIONS.businessAlpine });
    await waitFor(() => expect(screen.getByText('Solution Title')).toBeInTheDocument());
    fireEvent.click(screen.getByText('Back'));
    Object.defineProperty(window.history, 'length', { value: 1, configurable: true });
    fireEvent.click(screen.getByText('Back'));
    expect(screen.getByTestId('loc-probe').textContent).toBe('/');
    if (histDesc) Object.defineProperty(window.history, 'length', histDesc);
    r2.unmount();
  });

  it('covers NeedsWizardSection compact/full, country selection/close/change in EN and FR', async () => {
    const r1 = renderWithStack(<NeedsWizardSection lang="en" />, { lang: 'en', session: null });
    await flushMicrotasks();
    expect(screen.getByText('Optional')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Set'));
    fireEvent.click(screen.getByText('Close'));
    fireEvent.click(screen.getByText('Set'));
    fireEvent.change(screen.getByLabelText(/Country where your company is based/), { target: { value: 'CH' } });
    expect(screen.getByText('Switzerland')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Change'));
    fireEvent.change(screen.getByLabelText(/Country where your company is based/), { target: { value: '' } });
    r1.unmount();

    renderWithStack(<NeedsWizardSection lang="fr" compact />, { lang: 'fr', session: null });
    await flushMicrotasks();
    expect(screen.getByText('Non sélectionné')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Choisir'));
    fireEvent.change(screen.getByLabelText(/Pays où votre entreprise est établie/), { target: { value: 'FR' } });
    expect(screen.getByText('France')).toBeInTheDocument();
  });

  it('covers GuidedNeedsAssessment root, conditional branching, trail rewind, profile country override, results & compare matrix in EN and FR', async () => {
    installMockFetch();

    // 1. Unauthenticated EN flow: Protect my business -> distinctionNotice + non-loan badge + compare table
    const r1 = renderWithStack(<GuidedNeedsAssessment lang="en" />, {
      route: '/find-solution',
      lang: 'en',
      session: null,
    });
    await flushMicrotasks();
    expect(screen.getByText('What would you like to achieve for your business?')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Protect my business and secure financing'));
    // Step 1: pick risk type
    fireEvent.click(screen.getByText(/Protect against B2B customers not paying/i));
    // Step 2: back to step 1 then back to root, then re-enter
    fireEvent.click(screen.getByText('Previous question'));
    fireEvent.click(screen.getByText('Previous question'));
    expect(screen.getByText('What would you like to achieve for your business?')).toBeInTheDocument();

    // Enter Protect flow to completion
    fireEvent.click(screen.getByText('Protect my business and secure financing'));
    fireEvent.click(screen.getByText(/Protect against B2B customers not paying/i));
    // Step 2: customer location
    fireEvent.click(screen.getByText(/Abroad/i));
    // Step 3: country grid
    fireEvent.click(screen.getByText('Switzerland'));
    // Now at results!
    expect(screen.getByText('Based on your answers, here are the solutions you may want to explore.')).toBeInTheDocument();
    // Click Previous question from results, then re-pick country to return to results
    fireEvent.click(screen.getByText('Previous question'));
    fireEvent.click(screen.getAllByText('Switzerland').slice(-1)[0]);
    // Click "Change an answer" -> back to question 0 -> change to 2nd option (preserves countryCode in sanitizeAnswersForBranch!)
    fireEvent.click(screen.getByText('Change an answer'));
    const q0Opts = r1.container.querySelectorAll('button[aria-pressed]');
    if (q0Opts[1]) fireEvent.click(q0Opts[1]);
    // Click objective pill to return to root
    fireEvent.click(screen.getByText('Protect my business and secure financing'));
    // Test Reset button
    fireEvent.click(screen.getByText('Protect my business and secure financing'));
    fireEvent.click(screen.getByText('Start new assessment'));
    expect(screen.getByText('What would you like to achieve for your business?')).toBeInTheDocument();

    // 1-solution grid layout (find-partner-subcontractor -> 2nd option subcontracting_opps -> 1 solution card)
    fireEvent.click(screen.getByText('Find business partners or subcontractors'));
    const partnerOpts = r1.container.querySelectorAll('button[aria-pressed]');
    fireEvent.click(partnerOpts[1]);
    expect(screen.getByText(/Based on your answers/)).toBeInTheDocument();
    // EN find-financing options with hint_en (covers L542)
    fireEvent.click(screen.getByText('Start new assessment'));
    fireEvent.click(screen.getByText('Find financing for my business'));
    r1.unmount();

    // FR root phase (covers L324, L475, L482, and FR opt.hint_fr at L542)
    const rFrRoot = renderWithStack(<GuidedNeedsAssessment lang="fr" />, {
      route: '/find-solution',
      lang: 'fr',
      session: null,
    });
    await flushMicrotasks();
    expect(screen.getByText(/Choix de l’objectif/)).toBeInTheDocument();
    fireEvent.click(screen.getByText('Trouver un financement pour mon entreprise'));
    rFrRoot.unmount();

    // 2. Authenticated business user + ?objective=find-financing + profile country override toggle + FR locale
    const r2 = renderWithStack(<GuidedNeedsAssessment lang="fr" />, {
      route: '/find-solution?objective=find-financing',
      lang: 'fr',
      session: SESSIONS.businessAlpine,
    });
    await waitFor(() => expect(screen.getByText(/Alpine Manufacturing/)).toBeInTheDocument());

    // Toggle "Tester un autre pays" then back to "Utiliser le pays de l’entreprise"
    fireEvent.click(screen.getByText('Tester un autre pays'));
    fireEvent.click(screen.getByText('Utiliser le pays de l’entreprise'));

    // Walk through financing use -> unpaid_invoices -> issued -> due status -> collection pref -> results
    fireEvent.click(screen.getByText(/Factures clients en attente|factures/i));
    for (let step = 0; step < 5; step++) {
      if (screen.queryByText(/Selon vos réponses, voici les solutions/)) break;
      const optBtns = r2.container.querySelectorAll('button[aria-pressed]');
      if (optBtns.length === 0) break;
      fireEvent.click(optBtns[0]);
    }
    expect(screen.getByText(/Selon vos réponses, voici les solutions/)).toBeInTheDocument();
    // Click an answered trail pill to jump back and select a different answer (triggers sanitizeAnswersForBranch)
    const trailBtns = Array.from(r2.container.querySelectorAll('button')).filter(
      (b) => b.className.includes('rounded-[2px]') && !b.textContent?.includes('Modifier')
    );
    if (trailBtns.length > 1) {
      fireEvent.click(trailBtns[1]);
      const optBtns = r2.container.querySelectorAll('button[aria-pressed]');
      if (optBtns.length > 1) fireEvent.click(optBtns[1]);
    }
    r2.unmount();

    // 3. Single-solution & 2-solution result grid variants + admin/lender accountType branches
    for (const [sess, obj] of [
      [SESSIONS.adminOps, 'understand-financial-health'],
      [SESSIONS.lenderHelvetia, 'find-professional-support'],
    ] as const) {
      const r3 = renderWithStack(<GuidedNeedsAssessment lang="en" />, {
        route: `/find-solution?objective=${obj}`,
        lang: 'en',
        session: sess,
      });
      await waitFor(() => expect(screen.getByText(/Question 1/)).toBeInTheDocument());
      // Pick first option repeatedly until results screen
      for (let i = 0; i < 4; i++) {
        if (screen.queryByText(/Based on your answers/)) break;
        const optBtn = r3.container.querySelector('button[aria-pressed]') as HTMLButtonElement | null;
        if (!optBtn) break;
        fireEvent.click(optBtn);
      }
      expect(screen.getByText(/Based on your answers/)).toBeInTheDocument();
      r3.unmount();
    }
  });
});

// ============================================================================
// 14. App.tsx & main.tsx
// ============================================================================

describe('App.tsx & main.tsx', () => {
  it('covers App routing, RouteAnalyticsObserver, and all ProtectedRoute branches', async () => {
    // 1. Unauthenticated access to protected route -> redirects to /auth/sign-in
    installMockFetch();
    seedLocalState({ session: null, lang: 'en' });
    window.history.pushState({}, '', '/business/dashboard');
    const rUnauth = render(<App />);
    await waitFor(() => expect(window.location.pathname).toBe('/auth/sign-in'));
    rUnauth.unmount();

    // 2. Loading/workspace null while authenticated -> renders children immediately
    let releaseWs: (() => void) | null = null;
    installMockFetch((url) => {
      if (url.includes('/api/workspace')) {
        return new Promise<Response>((res) => {
          releaseWs = () => res(jsonResponse(makeWorkspacePayload(SESSIONS.businessAlpine)));
        });
      }
      return null;
    });
    seedLocalState({ session: SESSIONS.businessAlpine, lang: 'en' });
    window.history.pushState({}, '', '/business/dashboard');
    const rLoading = render(<App />);
    expect(window.location.pathname).toBe('/business/dashboard');
    act(() => { releaseWs?.(); });
    await waitFor(() => expect(document.body.textContent?.length ?? 0).toBeGreaterThan(50));
    rLoading.unmount();

    // 3. Non-admin hitting adminOnly (/admin/dashboard) -> redirects to /
    installMockFetch();
    seedLocalState({ session: SESSIONS.businessAlpine, lang: 'en' });
    window.history.pushState({}, '', '/admin/dashboard');
    const rNonAdmin = render(<App />);
    await waitFor(() => expect(window.location.pathname).toBe('/'));
    rNonAdmin.unmount();

    // 4. Role mismatch fallback redirects for all 4 accountTypes
    const mismatchCases: Array<[DemoSession, string, string]> = [
      [SESSIONS.businessAlpine, '/lender/dashboard', '/business/dashboard'],
      [SESSIONS.partnerAccountant, '/lender/dashboard', '/partner/dashboard'],
      [SESSIONS.investorHorizon, '/lender/dashboard', '/investor/dashboard'],
      [SESSIONS.lenderHelvetia, '/investor/dashboard', '/lender/dashboard'],
    ];
    for (const [sess, startUrl, expectedFallback] of mismatchCases) {
      installMockFetch(undefined, sess);
      seedLocalState({ session: sess, lang: 'en' });
      window.history.pushState({}, '', startUrl);
      const rMis = render(<App />);
      await waitFor(() => expect(window.location.pathname).toBe(expectedFallback));
      rMis.unmount();
    }

    // 5. Admin allowed into /admin/dashboard
    installMockFetch(undefined, SESSIONS.adminOps);
    seedLocalState({ session: SESSIONS.adminOps, lang: 'en' });
    window.history.pushState({}, '', '/admin/dashboard');
    const rAdmin = render(<App />);
    await waitFor(() => expect(window.location.pathname).toBe('/admin/dashboard'));
    rAdmin.unmount();
  });

  it('mounts src/main.tsx into #root cleanly', async () => {
    installMockFetch();
    seedLocalState({ session: null, lang: 'en' });
    window.history.pushState({}, '', '/');
    const rootDiv = document.createElement('div');
    rootDiv.id = 'root';
    document.body.appendChild(rootDiv);

    await act(async () => {
      await import('../../src/main.tsx');
    });
    await waitFor(() => expect(rootDiv.textContent?.length ?? 0).toBeGreaterThan(20));
    rootDiv.remove();
  });
});
