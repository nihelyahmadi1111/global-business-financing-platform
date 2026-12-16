import type { DocumentRecord, FinancingType } from '../types/domain.ts';

export const DOCUMENT_CENTRE_CATEGORIES = [
  'Company',
  'Financial',
  'Financing Application',
  'Collateral and Assets',
  'Insurance',
  'Guarantee',
  'Due Diligence',
  'Valuation Reports',
  'Business and Legal',
] as const;

export type DocumentCentreCategory = (typeof DOCUMENT_CENTRE_CATEGORIES)[number];

export type CanonicalDocumentStatus =
  | 'uploaded'
  | 'awaiting_review'
  | 'accepted'
  | 'missing'
  | 'expired';

export interface DocumentRequirementItem {
  id: string;
  label: string;
  category: DocumentCentreCategory;
  required: boolean;
  notes?: string;
}

export interface DocumentRequirementRule {
  id: string;
  financingType: FinancingType;
  countryCode: string; // 'ALL' or ISO-2 such as 'CH', 'FR', 'US'
  institutionOrgId?: string;
  institutionName?: string;
  title: string;
  updatedAt: string;
  items: DocumentRequirementItem[];
}

export function normalizeDocumentCategory(raw?: string | null): DocumentCentreCategory {
  if (!raw) return 'Business and Legal';
  const exact = DOCUMENT_CENTRE_CATEGORIES.find((c) => c.toLowerCase() === raw.trim().toLowerCase());
  if (exact) return exact;

  const q = raw.toLowerCase();
  if (q.includes('company') || q.includes('registry') || q.includes('kyc') || q.includes('identity')) {
    return 'Company';
  }
  if (
    q.includes('financial') ||
    q.includes('statement') ||
    q.includes('bank') ||
    q.includes('debt') ||
    q.includes('bilan') ||
    q.includes('receivable')
  ) {
    return 'Financial';
  }
  if (q.includes('collateral') || q.includes('asset') || q.includes('ownership') || q.includes('equipment')) {
    return 'Collateral and Assets';
  }
  if (q.includes('valuation') || q.includes('appraisal')) {
    return 'Valuation Reports';
  }
  if (q.includes('insurance') || q.includes('policy')) {
    return 'Insurance';
  }
  if (q.includes('guarantee')) {
    return 'Guarantee';
  }
  if (q.includes('diligence')) {
    return 'Due Diligence';
  }
  if (q.includes('sources') || q.includes('application') || q.includes('financing') || q.includes('request')) {
    return 'Financing Application';
  }
  return 'Business and Legal';
}

export function normalizeDocumentStatus(doc: Pick<DocumentRecord, 'status' | 'expiresAt'>): CanonicalDocumentStatus {
  if (doc.expiresAt) {
    const expMs = new Date(doc.expiresAt).getTime();
    if (Number.isFinite(expMs) && expMs < Date.now()) {
      return 'expired';
    }
  }
  switch (doc.status) {
    case 'expired':
      return 'expired';
    case 'missing':
    case 'additional_info_required':
    case 'rejected':
      return 'missing';
    case 'validated':
    case 'accepted':
      return 'accepted';
    case 'under_review':
    case 'processing':
    case 'awaiting_review':
      return 'awaiting_review';
    case 'received':
    case 'uploaded':
    default:
      return 'uploaded';
  }
}

export const CANONICAL_STATUS_LABELS: Record<CanonicalDocumentStatus, string> = {
  uploaded: 'Uploaded',
  awaiting_review: 'Awaiting review',
  accepted: 'Accepted',
  missing: 'Missing',
  expired: 'Expired',
};

const BASE_COMPANY_ITEM: DocumentRequirementItem = {
  id: 'req-company-reg',
  label: 'Commercial registry extract & beneficial ownership / KYC',
  category: 'Company',
  required: true,
  notes: 'Required once in Shared Document Centre; reusable across institutions.',
};

const BASE_FINANCIAL_ITEMS: DocumentRequirementItem[] = [
  {
    id: 'req-fin-stmt',
    label: 'Last 2–3 years Financial Statements (Balance Sheet, P&L, Cash Flow)',
    category: 'Financial',
    required: true,
  },
  {
    id: 'req-fin-debt',
    label: 'Existing Debt & Commitments Schedule',
    category: 'Financial',
    required: true,
  },
  {
    id: 'req-fin-bank',
    label: 'Recent 6-month Corporate Bank Statements',
    category: 'Financial',
    required: false,
    notes: 'Requested by most commercial lenders during final underwriting.',
  },
];

export const BASELINE_DOCUMENT_RULES: DocumentRequirementRule[] = [
  {
    id: 'rule-default-debt',
    financingType: 'debt_loan',
    countryCode: 'ALL',
    title: 'Term Loan Baseline Checklist (Configurable)',
    updatedAt: '2026-11-15T10:00:00Z',
    items: [
      BASE_COMPANY_ITEM,
      ...BASE_FINANCIAL_ITEMS,
      {
        id: 'req-app-su',
        label: 'Sources & Uses schedule and repayment plan',
        category: 'Financing Application',
        required: true,
      },
      {
        id: 'req-col-ev',
        label: 'Collateral ownership & valuation evidence (if secured)',
        category: 'Collateral and Assets',
        required: false,
      },
    ],
  },
  {
    id: 'rule-default-equipment',
    financingType: 'equipment_finance',
    countryCode: 'ALL',
    title: 'Equipment & Asset Finance Checklist (Configurable)',
    updatedAt: '2026-11-15T10:00:00Z',
    items: [
      BASE_COMPANY_ITEM,
      ...BASE_FINANCIAL_ITEMS,
      {
        id: 'req-equip-quote',
        label: 'Vendor pro-forma invoice / asset technical specification',
        category: 'Collateral and Assets',
        required: true,
      },
      {
        id: 'req-equip-val',
        label: 'Asset appraisal or residual value confirmation',
        category: 'Valuation Reports',
        required: false,
      },
      {
        id: 'req-equip-ins',
        label: 'Equipment property / all-risk insurance binder',
        category: 'Insurance',
        required: false,
      },
    ],
  },
  {
    id: 'rule-default-leasing',
    financingType: 'leasing',
    countryCode: 'ALL',
    title: 'Leasing Facility Checklist (Configurable)',
    updatedAt: '2026-11-15T10:00:00Z',
    items: [
      BASE_COMPANY_ITEM,
      ...BASE_FINANCIAL_ITEMS.slice(0, 2),
      {
        id: 'req-lease-quote',
        label: 'Supplier equipment quote & delivery timeline',
        category: 'Collateral and Assets',
        required: true,
      },
      {
        id: 'req-lease-ins',
        label: 'Asset insurance quote',
        category: 'Insurance',
        required: false,
      },
    ],
  },
  {
    id: 'rule-default-invoice',
    financingType: 'invoice_finance',
    countryCode: 'ALL',
    title: 'Invoice & Receivables Finance Checklist (Configurable)',
    updatedAt: '2026-11-15T10:00:00Z',
    items: [
      BASE_COMPANY_ITEM,
      BASE_FINANCIAL_ITEMS[0],
      {
        id: 'req-inv-aging',
        label: 'Receivables aging ledger & top customer concentration schedule',
        category: 'Financial',
        required: true,
      },
      {
        id: 'req-inv-sample',
        label: 'Sample customer contracts / disputed invoice log',
        category: 'Business and Legal',
        required: true,
      },
      {
        id: 'req-inv-tci',
        label: 'Trade credit insurance policy (if receivables insured)',
        category: 'Insurance',
        required: false,
      },
    ],
  },
  {
    id: 'rule-default-factoring',
    financingType: 'factoring',
    countryCode: 'ALL',
    title: 'Factoring Programme Checklist (Configurable)',
    updatedAt: '2026-11-15T10:00:00Z',
    items: [
      BASE_COMPANY_ITEM,
      BASE_FINANCIAL_ITEMS[0],
      {
        id: 'req-fac-ledger',
        label: 'Open B2B customer invoices & debtor list',
        category: 'Financial',
        required: true,
      },
      {
        id: 'req-fac-terms',
        label: 'Standard commercial terms & delivery confirmations',
        category: 'Business and Legal',
        required: true,
      },
    ],
  },
  {
    id: 'rule-default-credit-line',
    financingType: 'credit_line',
    countryCode: 'ALL',
    title: 'Working Capital Credit Line Checklist (Configurable)',
    updatedAt: '2026-11-15T10:00:00Z',
    items: [
      BASE_COMPANY_ITEM,
      ...BASE_FINANCIAL_ITEMS,
      {
        id: 'req-cl-cashflow',
        label: '12-month cash flow forecast & working capital schedule',
        category: 'Financing Application',
        required: true,
      },
    ],
  },
  {
    id: 'rule-default-equity',
    financingType: 'equity',
    countryCode: 'ALL',
    title: 'Equity & Growth Capital Checklist (Configurable)',
    updatedAt: '2026-11-15T10:00:00Z',
    items: [
      BASE_COMPANY_ITEM,
      BASE_FINANCIAL_ITEMS[0],
      {
        id: 'req-eq-bp',
        label: 'Multi-year Business Plan & 5-year projections',
        category: 'Financing Application',
        required: true,
      },
      {
        id: 'req-eq-dd',
        label: 'Shareholder agreement, cap table & IP ownership pack',
        category: 'Due Diligence',
        required: true,
      },
      {
        id: 'req-eq-val',
        label: 'Independent valuation memo (if completed)',
        category: 'Valuation Reports',
        required: false,
      },
    ],
  },
  {
    id: 'rule-default-guarantee',
    financingType: 'guarantee_backed',
    countryCode: 'ALL',
    title: 'Guarantee-Backed Financing Checklist (Configurable)',
    updatedAt: '2026-11-15T10:00:00Z',
    items: [
      BASE_COMPANY_ITEM,
      ...BASE_FINANCIAL_ITEMS.slice(0, 2),
      {
        id: 'req-gb-form',
        label: 'Credit guarantee eligibility checklist & supporting declaration',
        category: 'Guarantee',
        required: true,
      },
      {
        id: 'req-gb-su',
        label: 'Project purpose and Sources & Uses table',
        category: 'Financing Application',
        required: true,
      },
    ],
  },
  {
    id: 'rule-default-real-estate',
    financingType: 'real_estate',
    countryCode: 'ALL',
    title: 'Commercial Real Estate & Property Leasing Checklist (Configurable)',
    updatedAt: '2026-11-15T10:00:00Z',
    items: [
      BASE_COMPANY_ITEM,
      ...BASE_FINANCIAL_ITEMS,
      {
        id: 'req-re-title',
        label: 'Property purchase deed / preliminary sale agreement or building plans',
        category: 'Collateral and Assets',
        required: true,
      },
      {
        id: 'req-re-val',
        label: 'Independent real estate appraisal / market valuation report',
        category: 'Valuation Reports',
        required: true,
      },
      {
        id: 'req-re-su',
        label: 'Multi-year Business Plan & debt service coverage projection',
        category: 'Financing Application',
        required: true,
      },
      {
        id: 'req-re-ins',
        label: 'Building property insurance quote',
        category: 'Insurance',
        required: false,
      },
    ],
  },
  {
    id: 'rule-default-rbf',
    financingType: 'revenue_based',
    countryCode: 'ALL',
    title: 'Revenue-Based & Non-Dilutive Growth Checklist (Configurable)',
    updatedAt: '2026-11-15T10:00:00Z',
    items: [
      BASE_COMPANY_ITEM,
      BASE_FINANCIAL_ITEMS[0],
      BASE_FINANCIAL_ITEMS[2],
      {
        id: 'req-rbf-rev',
        label: 'Monthly recurring / contracted revenue schedule (12–24 months)',
        category: 'Financing Application',
        required: true,
      },
    ],
  },
  {
    id: 'rule-ch-debt',
    financingType: 'debt_loan',
    countryCode: 'CH',
    title: 'Switzerland (CH) Commercial Loan Checklist',
    updatedAt: '2026-11-15T10:00:00Z',
    items: [
      {
        id: 'req-ch-uid',
        label: 'Zefix / UID Commercial Register extract & Tax residence attestation',
        category: 'Company',
        required: true,
      },
      ...BASE_FINANCIAL_ITEMS,
      {
        id: 'req-ch-su',
        label: 'Sources & Uses plan + Debt Service forecast',
        category: 'Financing Application',
        required: true,
      },
      {
        id: 'req-ch-col',
        label: 'Collateral schedule / Swiss guarantee programme eligibility confirmation',
        category: 'Collateral and Assets',
        required: false,
      },
    ],
  },
];

export interface ResolvedChecklistRow {
  item: DocumentRequirementItem;
  status: CanonicalDocumentStatus;
  matchingDocuments: DocumentRecord[];
}

/**
 * Selects the most specific rule matching institution -> country -> financingType -> fallback,
 * then reconciles each checklist requirement against the company's Shared Document Centre records.
 */
export function resolveDocumentChecklist(params: {
  rules: DocumentRequirementRule[];
  documents: DocumentRecord[];
  financingType: FinancingType;
  countryCode: string;
  institutionOrgId?: string;
  applicationId?: string;
}): {
  rule: DocumentRequirementRule;
  rows: ResolvedChecklistRow[];
  counts: {
    requiredTotal: number;
    optionalTotal: number;
    uploaded: number;
    awaitingReview: number;
    accepted: number;
    missing: number;
    expired: number;
  };
} {
  const { rules, documents, financingType, countryCode, institutionOrgId, applicationId } = params;
  const sourceRules = rules.length > 0 ? rules : BASELINE_DOCUMENT_RULES;
  const upperCountry = (countryCode || 'ALL').toUpperCase();

  const candidates = sourceRules.filter((r) => r.financingType === financingType);
  const scored = candidates
    .map((r) => {
      let score = 0;
      if (institutionOrgId && r.institutionOrgId === institutionOrgId) score += 10;
      else if (r.institutionOrgId) return { rule: r, score: -1 };
      if (r.countryCode.toUpperCase() === upperCountry) score += 5;
      else if (r.countryCode.toUpperCase() !== 'ALL') return { rule: r, score: -1 };
      return { rule: r, score };
    })
    .filter((x) => x.score >= 0)
    .sort((a, b) => b.score - a.score);

  const selectedRule =
    scored[0]?.rule ||
    sourceRules.find((r) => r.financingType === 'debt_loan' && r.countryCode === 'ALL') ||
    BASELINE_DOCUMENT_RULES[0];

  const relevantDocs = documents.filter(
    (d) =>
      !applicationId ||
      d.applicationId === applicationId ||
      d.applicationId === 'GENERAL-VAULT' ||
      d.linkedRequestIds?.includes(applicationId)
  );

  const rows: ResolvedChecklistRow[] = selectedRule.items.map((item) => {
    const matching = relevantDocs.filter((d) => {
      if (normalizeDocumentCategory(d.category) !== item.category) return false;
      const st = normalizeDocumentStatus(d);
      if (st === 'missing' && applicationId && d.applicationId !== applicationId) return false;
      return true;
    });

    if (matching.length === 0) {
      return { item, status: 'missing', matchingDocuments: [] };
    }

    const statuses = matching.map((m) => normalizeDocumentStatus(m));
    let resolvedStatus: CanonicalDocumentStatus = 'uploaded';
    if (statuses.includes('accepted')) resolvedStatus = 'accepted';
    else if (statuses.includes('awaiting_review')) resolvedStatus = 'awaiting_review';
    else if (statuses.includes('uploaded')) resolvedStatus = 'uploaded';
    else if (statuses.includes('expired')) resolvedStatus = 'expired';
    else resolvedStatus = 'missing';

    return { item, status: resolvedStatus, matchingDocuments: matching };
  });

  const counts = {
    requiredTotal: rows.filter((r) => r.item.required).length,
    optionalTotal: rows.filter((r) => !r.item.required).length,
    uploaded: rows.filter((r) => r.status === 'uploaded').length,
    awaitingReview: rows.filter((r) => r.status === 'awaiting_review').length,
    accepted: rows.filter((r) => r.status === 'accepted').length,
    missing: rows.filter((r) => r.status === 'missing').length,
    expired: rows.filter((r) => r.status === 'expired').length,
  };

  return { rule: selectedRule, rows, counts };
}
