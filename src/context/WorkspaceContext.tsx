import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  AccessGrant,
  AccessRequest,
  AccountType,
  ApplicationBankParticipation,
  AuditLog,
  BusinessPlanRecord,
  ClassificationHistoryEntry,
  ClassificationThresholdRule,
  CollaboratorAuthorization,
  Collateral,
  Company,
  ContactInquiry,
  CreditBureauReportRecord,
  CreditDecision,
  CurrencyMetadata,
  DocumentRecord,
  DocumentRequirementRule,
  EarlyWarningThresholds,
  ExistingLoan,
  FeatureSnapshot,
  FinancingAdvisoryCase,
  FinancingApplication,
  FinancingOffer,
  FinancingProduct,
  FinancialMetric,
  FinancialStatement,
  FinancialYearRecord,
  InvestmentCommitment,
  InvestmentInterest,
  InvestmentOpportunity,
  JurisdictionConfig,
  LenderInternalNote,
  Loan,
  ModelVersion,
  NotificationItem,
  Organization,
  OrganizationMembership,
  PortfolioAlert,
  Prediction,
  Projection,
  RiskEvaluationRecord,
  RiskMethodologyProfile,
  SecureMessage,
  SourcesUses,
  StrategicDiagnosticRecord,
  User,
  UserRole,
  ValidationEvent,
} from '../types/domain.ts';

export interface ScopedApplication extends FinancingApplication {
  accessGrantedForViewer?: boolean;
}

export interface ScopedInvestment extends InvestmentOpportunity {
  accessGrantedForViewer?: boolean;
}

export interface WorkspacePayload {
  actor: {
    userId: string;
    userName: string;
    organizationId: string;
    accountType: AccountType;
    role: UserRole;
  };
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
  applications: ScopedApplication[];
  applicationParticipations: ApplicationBankParticipation[];
  products: FinancingProduct[];
  accessRequests: AccessRequest[];
  accessGrants: AccessGrant[];
  decisions: CreditDecision[];
  offers: FinancingOffer[];
  loans: Loan[];
  investments: ScopedInvestment[];
  investmentInterests: InvestmentInterest[];
  investmentCommitments: InvestmentCommitment[];
  financialStatements: FinancialStatement[];
  financialMetrics: FinancialMetric[];
  existingLoans: ExistingLoan[];
  projections: Projection[];
  sourcesUses: SourcesUses[];
  collaterals: Collateral[];
  documents: DocumentRecord[];
  documentRequirementRules?: DocumentRequirementRule[];
  validationEvents: ValidationEvent[];
  lenderInternalNotes: LenderInternalNote[];
  contactInquiries: ContactInquiry[];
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
  currencies: CurrencyMetadata[];
  jurisdictions: JurisdictionConfig[];
  earlyWarningThresholds: EarlyWarningThresholds;
  investmentProjects: import('../types/expansion.ts').InvestmentProject[];
  expansionEnquiries: import('../types/expansion.ts').ExpansionEnquiry[];
  expansionOverrides: Record<string, import('../types/expansion.ts').ExpansionVerificationOverride>;
  guaranteeApplications: import('../types/guarantees.ts').GuaranteeApplication[];
  guaranteeApplicationDocuments: import('../types/guarantees.ts').GuaranteeApplicationDocument[];
  guaranteeApplicationEvents: import('../types/guarantees.ts').GuaranteeApplicationEvent[];
  bankGuaranteeReviews: import('../types/guarantees.ts').BankGuaranteeReview[];
  eligibilityAssessments: import('../types/guarantees.ts').EligibilityAssessment[];
  guaranteeConfig: import('../types/guarantees.ts').GuaranteeConfig;
  advisoryCases: FinancingAdvisoryCase[];
}

export interface PublicMetaPayload {
  currencies: CurrencyMetadata[];
  jurisdictions: JurisdictionConfig[];
  products: FinancingProduct[];
}

export interface DemoSession {
  userId: string;
  orgId: string;
  role: UserRole;
  token?: string;
}

interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface WorkspaceContextValue {
  session: DemoSession | null;
  workspace: WorkspacePayload | null;
  publicMeta: PublicMetaPayload | null;
  loading: boolean;
  error: string | null;
  activeUser: User | null;
  activeOrg: Organization | null;
  switchSession: (next: DemoSession) => void;
  signOut: () => Promise<void>;
  refreshWorkspace: () => Promise<void>;
  apiRequest: <T = unknown>(url: string, options?: RequestInit) => Promise<T>;
  uploadDocument: (formData: FormData) => Promise<{ document: DocumentRecord }>;
  downloadDocument: (docId: string, filename: string) => Promise<void>;
  toast: (message: string, tone?: 'success' | 'error' | 'info') => void;
  resetDemoData: () => Promise<void>;
}

const DEFAULT_SESSION: DemoSession = {
  userId: 'usr-biz-alpine',
  orgId: 'org-biz-alpine',
  role: 'business_owner',
};

const STORAGE_KEY = 'gbfp_demo_session_v1';

const WorkspaceContext = createContext<WorkspaceContextValue | undefined>(undefined);

export const DEMO_PRESET_SESSIONS: {
  label: string;
  accountType: AccountType | 'admin';
  userId: string;
  orgId: string;
  role: UserRole;
  description: string;
}[] = [
  {
    label: 'Alpine Manufacturing AG (CH · Small) · Owner',
    accountType: 'business',
    userId: 'usr-biz-alpine',
    orgId: 'org-biz-alpine',
    role: 'business_owner',
    description: 'CHF · FIN-2026-000145 · 3 banks · Full 3-yr Financial Diagnostic & Business Plan.',
  },
  {
    label: 'Geneva Digital Solutions SA (CH · Small)',
    accountType: 'business',
    userId: 'usr-biz-geneva',
    orgId: 'org-biz-geneva',
    role: 'business_owner',
    description: 'CHF 120k Working Capital Bridge · Open Marketplace scenario.',
  },
  {
    label: 'Tunis Textile Industries (TN · Medium)',
    accountType: 'business',
    userId: 'usr-biz-tunis',
    orgId: 'org-biz-tunis',
    role: 'business_owner',
    description: 'TND 850k Equipment & Export Expansion · Cross-border scenario.',
  },
  {
    label: 'Northstar Build Group Ltd · Business Owner',
    accountType: 'business',
    userId: 'usr-biz-1',
    orgId: 'org-biz-northstar',
    role: 'business_owner',
    description: 'USD · Manage APP-2026-014, upload documents, review access requests.',
  },
  {
    label: 'Helvetia Commercial Bank · Credit Analyst',
    accountType: 'lender',
    userId: 'usr-lender-helvetia',
    orgId: 'org-lender-helvetia',
    role: 'credit_analyst',
    description: 'Commercial Bank (Quant + 5C) evaluating Alpine FIN-2026-000145 & Bern alert.',
  },
  {
    label: 'Swiss Development Finance · Development Bank',
    accountType: 'lender',
    userId: 'usr-lender-swissdev',
    orgId: 'org-lender-swissdev',
    role: 'credit_analyst',
    description: 'Development Bank (Commercial + 15% Socio-Economic Overlay) methodology.',
  },
  {
    label: 'Leasing Partner · Asset Finance Risk',
    accountType: 'lender',
    userId: 'usr-lender-leasing',
    orgId: 'org-lender-leasing',
    role: 'credit_analyst',
    description: 'Leasing Co methodology: Asset residual value, liquidity & customer solvency.',
  },
  {
    label: 'Factoring Partner · Receivables Finance',
    accountType: 'lender',
    userId: 'usr-lender-factoring',
    orgId: 'org-lender-factoring',
    role: 'credit_analyst',
    description: 'Factoring Co methodology: Debtor diversification, aging & disputed invoices.',
  },
  {
    label: 'Investment Partner (SICAR / Private Equity)',
    accountType: 'lender',
    userId: 'usr-lender-sicar',
    orgId: 'org-lender-sicar',
    role: 'investor_analyst',
    description: 'SICAR / PE methodology: Growth potential, governance & exit strategy.',
  },
  {
    label: 'Fiduciaire Léman SA · Chartered Accountant',
    accountType: 'partner',
    userId: 'usr-partner-accountant',
    orgId: 'org-partner-accountant',
    role: 'accountant',
    description: 'Professional Partner RBAC: edits client financials/plans; confidential bank decisions hidden.',
  },
  {
    label: 'Atlantic Commercial Credit · Credit Analyst',
    accountType: 'lender',
    userId: 'usr-lender-1',
    orgId: 'org-lender-atlantic',
    role: 'credit_analyst',
    description: 'Review APP-2026-014, validate extractions, run simulations.',
  },
  {
    label: 'Atlantic Commercial Credit · Credit Committee',
    accountType: 'lender',
    userId: 'usr-lender-2',
    orgId: 'org-lender-atlantic',
    role: 'credit_committee',
    description: 'Record final credit decisions and approve loan commitments.',
  },
  {
    label: 'Horizon Growth Capital · Investor Analyst',
    accountType: 'investor',
    userId: 'usr-inv-1',
    orgId: 'org-inv-horizon',
    role: 'investor_analyst',
    description: 'Screen opportunities, request access, track diligence & non-binding interest.',
  },
  {
    label: 'Platform Governance · Operations Admin',
    accountType: 'admin',
    userId: 'usr-admin-1',
    orgId: 'org-platform-admin',
    role: 'operations_admin',
    description: 'Configure Risk Methodologies, Classification Rules, Orgs, Users & Full Audit.',
  },
];

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<DemoSession | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'null') return null;
      if (saved) return JSON.parse(saved) as DemoSession;
    } catch {
      // ignore storage errors
    }
    return DEFAULT_SESSION;
  });

  const [workspace, setWorkspace] = useState<WorkspacePayload | null>(null);
  const [publicMeta, setPublicMeta] = useState<PublicMetaPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, tone: 'success' | 'error' | 'info' = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const buildHeaders = useCallback(
    (s: DemoSession | null, includeJson = true): HeadersInit => {
      const headers: Record<string, string> = {};
      if (s?.token) {
        headers.Authorization = `Bearer ${s.token}`;
      } else if (s) {
        headers['x-demo-user-id'] = s.userId;
        headers['x-demo-org-id'] = s.orgId;
        headers['x-demo-role'] = s.role;
      }
      if (includeJson) headers['Content-Type'] = 'application/json';
      return headers;
    },
    []
  );

  const fetchPublicMeta = useCallback(async () => {
    try {
      const res = await fetch('/api/public/meta');
      if (res.ok) {
        const meta = (await res.json()) as PublicMetaPayload;
        setPublicMeta(meta);
      }
    } catch {
      // ignore
    }
  }, []);

  const fetchWorkspace = useCallback(
    async (targetSession: DemoSession | null) => {
      if (!targetSession) {
        setWorkspace(null);
        setLoading(false);
        setError(null);
        await fetchPublicMeta();
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/workspace', {
          headers: buildHeaders(targetSession, false),
        });
        if (!res.ok) {
          const errJson = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errJson.error || `Failed to load workspace (${res.status})`);
        }
        const data = (await res.json()) as WorkspacePayload;
        setWorkspace(data);
        setPublicMeta({
          currencies: data.currencies,
          jurisdictions: data.jurisdictions,
          products: data.products,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load workspace');
      } finally {
        setLoading(false);
      }
    },
    [buildHeaders, fetchPublicMeta]
  );

  useEffect(() => {
    fetchWorkspace(session);
  }, [session, fetchWorkspace]);

  const switchSession = useCallback((next: DemoSession) => {
    setSession(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: buildHeaders(session, false),
      });
    } catch {
      // ignore
    }
    setSession(null);
    setWorkspace(null);
    try {
      localStorage.setItem(STORAGE_KEY, 'null');
    } catch {
      // ignore
    }
    toast('Signed out of workspace.', 'info');
  }, [buildHeaders, session, toast]);

  const refreshWorkspace = useCallback(async () => {
    await fetchWorkspace(session);
  }, [fetchWorkspace, session]);

  const apiRequest = useCallback(
    async <T = unknown>(url: string, options: RequestInit = {}): Promise<T> => {
      const res = await fetch(url, {
        ...options,
        headers: {
          ...buildHeaders(session, true),
          ...(options.headers || {}),
        },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = (json as { error?: string }).error || `Request failed (${res.status})`;
        toast(msg, 'error');
        throw new Error(msg);
      }
      if (session) {
        await fetchWorkspace(session);
      }
      return json as T;
    },
    [buildHeaders, fetchWorkspace, session, toast]
  );

  const uploadDocument = useCallback(
    async (formData: FormData): Promise<{ document: DocumentRecord }> => {
      const res = await fetch('/api/documents/upload', {
        method: 'POST',
        headers: buildHeaders(session, false),
        body: formData,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = (json as { error?: string }).error || `Upload failed (${res.status})`;
        toast(msg, 'error');
        throw new Error(msg);
      }
      await fetchWorkspace(session);
      return json as { document: DocumentRecord };
    },
    [buildHeaders, fetchWorkspace, session, toast]
  );

  const downloadDocument = useCallback(
    async (docId: string, filename: string): Promise<void> => {
      const res = await fetch(`/api/documents/${docId}/download`, {
        headers: buildHeaders(session, false),
      });
      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as { error?: string };
        const msg = errJson.error || `Download failed (${res.status})`;
        toast(msg, 'error');
        throw new Error(msg);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      await fetchWorkspace(session);
    },
    [buildHeaders, fetchWorkspace, session, toast]
  );

  const resetDemoData = useCallback(async () => {
    await apiRequest('/api/demo/reset', { method: 'POST' });
    toast('Demo database restored to initial fictional seed data.', 'success');
  }, [apiRequest, toast]);

  const activeUser = workspace?.users.find((u) => u.id === workspace.actor.userId) ?? null;
  const activeOrg = workspace?.organizations.find((o) => o.id === workspace.actor.organizationId) ?? null;

  return (
    <WorkspaceContext.Provider
      value={{
        session,
        workspace,
        publicMeta,
        loading,
        error,
        activeUser,
        activeOrg,
        switchSession,
        signOut,
        refreshWorkspace,
        apiRequest,
        uploadDocument,
        downloadDocument,
        toast,
        resetDemoData,
      }}
    >
      {children}
      {/* Toast feedback container */}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-[calc(100vw-2.5rem)] sm:max-w-sm w-full pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-lg border px-4 py-3 text-sm shadow-lg transition-all duration-200 ${
              t.tone === 'error'
                ? 'bg-white border-red-300 text-red-900'
                : t.tone === 'success'
                ? 'bg-[#10233F] border-[#183256] text-white'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <span>{t.message}</span>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                className="text-xs opacity-70 hover:opacity-100 shrink-0"
                aria-label="Dismiss notification"
              >
                Close
              </button>
            </div>
          </div>
        ))}
      </div>
    </WorkspaceContext.Provider>
  );
};

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
