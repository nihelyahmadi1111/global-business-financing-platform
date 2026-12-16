import type {
  Company,
  CompanySizeCategory,
  CreditBureauReportRecord,
  FinancingApplication,
  InstitutionType,
  RiskEvaluationBreakdownItem,
  RiskEvaluationRecord,
  RiskMethodologyProfile,
  UserRole,
} from '../types/domain.ts';
import type { FinancialYearComputedSummary } from './diagnosticEngine.ts';

export const INSTITUTION_TYPE_LABELS: Record<InstitutionType, string> = {
  commercial_bank: 'Commercial Bank',
  development_bank: 'Development Bank',
  investment_bank: 'Investment Bank',
  sicar_pe: 'SICAR / Private Equity',
  leasing: 'Leasing Company',
  factoring: 'Factoring Company',
  credit_insurance: 'Credit Insurance Company',
  guarantee_fund: 'Guarantee Fund',
  credit_bureau: 'Credit Bureau (Data Provider)',
  other_fi: 'Financial Institution',
};

const DEFAULT_QUANT_QUAL: Record<CompanySizeCategory, { quantitativePct: number; qualitativePct: number }> = {
  micro: { quantitativePct: 30, qualitativePct: 70 },
  small: { quantitativePct: 40, qualitativePct: 60 },
  medium: { quantitativePct: 55, qualitativePct: 45 },
  large: { quantitativePct: 70, qualitativePct: 30 },
};

const DEFAULT_THRESHOLDS: RiskMethodologyProfile['thresholdsBySize'] = {
  micro: { minEquityToAssetsPct: 10, minDscr: 1.1, maxDebtToEbitda: 4.0, maxMajorIncidents12m: 0 },
  small: { minEquityToAssetsPct: 10, minDscr: 1.1, maxDebtToEbitda: 4.0, maxMajorIncidents12m: 0 },
  medium: { minEquityToAssetsPct: 15, minDscr: 1.2, maxDebtToEbitda: 3.5, maxMajorIncidents12m: 0 },
  large: { minEquityToAssetsPct: 20, minDscr: 1.25, maxDebtToEbitda: 3.0, maxMajorIncidents12m: 0 },
};

const DEFAULT_BANDS: RiskMethodologyProfile['ratingBands'] = [
  { minScore: 80, maxScore: 100, riskClass: 'Low', recommendation: 'Approval recommendation', defaultDelegation: 'local_branch' },
  { minScore: 65, maxScore: 79, riskClass: 'Moderate', recommendation: 'Approval subject to conditions', defaultDelegation: 'regional_committee' },
  { minScore: 50, maxScore: 64, riskClass: 'Watchlist', recommendation: 'Mandatory manual review', defaultDelegation: 'central_committee' },
  { minScore: 0, maxScore: 49, riskClass: 'High', recommendation: 'Refusal recommendation, subject to authorised exception', defaultDelegation: 'board_committee' },
];

export function createDefaultRiskProfiles(): RiskMethodologyProfile[] {
  const effectiveDate = '2026-11-01';
  return [
    {
      id: 'rmp-commercial-bank-v2',
      institutionType: 'commercial_bank',
      name: 'Commercial Bank — Quantitative + 5C Credit Methodology',
      version: '2.0-demo-template',
      effectiveDate,
      approvalStatus: 'demo_template',
      description:
        'Evaluates repayment & default risk combining size-weighted quantitative ratios with weighted 5C assessment (Character, Capacity, Capital, Collateral, Conditions). Illustrative template requiring institutional validation.',
      quantQualWeightsBySize: DEFAULT_QUANT_QUAL,
      criteriaWeightsBySize: {
        micro: [
          { key: 'character', label: 'Character', weightPct: 30 },
          { key: 'capacity', label: 'Capacity', weightPct: 15 },
          { key: 'capital', label: 'Capital', weightPct: 10 },
          { key: 'collateral', label: 'Collateral', weightPct: 35 },
          { key: 'conditions', label: 'Conditions', weightPct: 10 },
        ],
        small: [
          { key: 'character', label: 'Character', weightPct: 25 },
          { key: 'capacity', label: 'Capacity', weightPct: 20 },
          { key: 'capital', label: 'Capital', weightPct: 10 },
          { key: 'collateral', label: 'Collateral', weightPct: 30 },
          { key: 'conditions', label: 'Conditions', weightPct: 15 },
        ],
        medium: [
          { key: 'character', label: 'Character', weightPct: 15 },
          { key: 'capacity', label: 'Capacity', weightPct: 25 },
          { key: 'capital', label: 'Capital', weightPct: 15 },
          { key: 'collateral', label: 'Collateral', weightPct: 20 },
          { key: 'conditions', label: 'Conditions', weightPct: 25 },
        ],
        large: [
          { key: 'character', label: 'Character', weightPct: 10 },
          { key: 'capacity', label: 'Capacity', weightPct: 30 },
          { key: 'capital', label: 'Capital', weightPct: 20 },
          { key: 'collateral', label: 'Collateral', weightPct: 15 },
          { key: 'conditions', label: 'Conditions', weightPct: 25 },
        ],
      },
      thresholdsBySize: DEFAULT_THRESHOLDS,
      ratingBands: DEFAULT_BANDS,
      dataRetentionDays: 2555,
    },
    {
      id: 'rmp-development-bank-v2',
      institutionType: 'development_bank',
      name: 'Development Bank — Commercial Credit + Socio-Economic Impact',
      version: '2.0-demo-template',
      effectiveDate,
      approvalStatus: 'demo_template',
      description:
        'Extends commercial credit evaluation with a configurable 10–15% socio-economic development dimension (employment creation, regional impact, additionality, priority sectors).',
      quantQualWeightsBySize: DEFAULT_QUANT_QUAL,
      socioEconomicOverlayPct: 15,
      criteriaWeightsBySize: {
        micro: [
          { key: 'character', label: 'Character', weightPct: 25 },
          { key: 'capacity', label: 'Capacity', weightPct: 13 },
          { key: 'capital', label: 'Capital', weightPct: 9 },
          { key: 'collateral', label: 'Collateral', weightPct: 29 },
          { key: 'conditions', label: 'Conditions', weightPct: 9 },
          { key: 'socio_economic', label: 'Socio-Economic Impact & Additionality', weightPct: 15 },
        ],
        small: [
          { key: 'character', label: 'Character', weightPct: 21 },
          { key: 'capacity', label: 'Capacity', weightPct: 17 },
          { key: 'capital', label: 'Capital', weightPct: 9 },
          { key: 'collateral', label: 'Collateral', weightPct: 25 },
          { key: 'conditions', label: 'Conditions', weightPct: 13 },
          { key: 'socio_economic', label: 'Socio-Economic Impact & Additionality', weightPct: 15 },
        ],
        medium: [
          { key: 'character', label: 'Character', weightPct: 13 },
          { key: 'capacity', label: 'Capacity', weightPct: 22 },
          { key: 'capital', label: 'Capital', weightPct: 13 },
          { key: 'collateral', label: 'Collateral', weightPct: 18 },
          { key: 'conditions', label: 'Conditions', weightPct: 22 },
          { key: 'socio_economic', label: 'Socio-Economic Impact & Additionality', weightPct: 12 },
        ],
        large: [
          { key: 'character', label: 'Character', weightPct: 9 },
          { key: 'capacity', label: 'Capacity', weightPct: 27 },
          { key: 'capital', label: 'Capital', weightPct: 18 },
          { key: 'collateral', label: 'Collateral', weightPct: 13 },
          { key: 'conditions', label: 'Conditions', weightPct: 23 },
          { key: 'socio_economic', label: 'Socio-Economic Impact & Additionality', weightPct: 10 },
        ],
      },
      thresholdsBySize: DEFAULT_THRESHOLDS,
      ratingBands: DEFAULT_BANDS,
      dataRetentionDays: 2555,
    },
    {
      id: 'rmp-investment-bank-v2',
      institutionType: 'investment_bank',
      name: 'Investment Bank — Transaction & Underwriting Risk',
      version: '2.0-demo-template',
      effectiveDate,
      approvalStatus: 'demo_template',
      description:
        'Evaluates structured transactions (M&A, Capital Raising, Project Finance, LBO, Bridge) across structure, deal complexity, valuation, underwriting exposure, market risk, and exit/placement feasibility.',
      quantQualWeightsBySize: {
        micro: { quantitativePct: 40, qualitativePct: 60 },
        small: { quantitativePct: 45, qualitativePct: 55 },
        medium: { quantitativePct: 55, qualitativePct: 45 },
        large: { quantitativePct: 60, qualitativePct: 40 },
      },
      criteriaWeightsBySize: {
        micro: [
          { key: 'transaction_structure', label: 'Transaction Structure & Covenants', weightPct: 20 },
          { key: 'valuation', label: 'Valuation & Pricing Discipline', weightPct: 20 },
          { key: 'underwriting_exposure', label: 'Underwriting Exposure', weightPct: 20 },
          { key: 'market_risk', label: 'Market & Placement Risk', weightPct: 20 },
          { key: 'legal_dd', label: 'Financial & Legal Due Diligence', weightPct: 20 },
        ],
        small: [
          { key: 'transaction_structure', label: 'Transaction Structure & Covenants', weightPct: 20 },
          { key: 'valuation', label: 'Valuation & Pricing Discipline', weightPct: 20 },
          { key: 'underwriting_exposure', label: 'Underwriting Exposure', weightPct: 20 },
          { key: 'market_risk', label: 'Market & Placement Risk', weightPct: 20 },
          { key: 'legal_dd', label: 'Financial & Legal Due Diligence', weightPct: 20 },
        ],
        medium: [
          { key: 'transaction_structure', label: 'Transaction Structure & Covenants', weightPct: 25 },
          { key: 'valuation', label: 'Valuation & Pricing Discipline', weightPct: 20 },
          { key: 'underwriting_exposure', label: 'Underwriting Exposure', weightPct: 20 },
          { key: 'market_risk', label: 'Market & Placement Risk', weightPct: 15 },
          { key: 'legal_dd', label: 'Financial & Legal Due Diligence', weightPct: 20 },
        ],
        large: [
          { key: 'transaction_structure', label: 'Transaction Structure & Covenants', weightPct: 25 },
          { key: 'valuation', label: 'Valuation & Pricing Discipline', weightPct: 20 },
          { key: 'underwriting_exposure', label: 'Underwriting Exposure', weightPct: 25 },
          { key: 'market_risk', label: 'Market & Placement Risk', weightPct: 15 },
          { key: 'legal_dd', label: 'Financial & Legal Due Diligence', weightPct: 15 },
        ],
      },
      thresholdsBySize: DEFAULT_THRESHOLDS,
      ratingBands: DEFAULT_BANDS,
      dataRetentionDays: 2555,
    },
    {
      id: 'rmp-sicar-pe-v2',
      institutionType: 'sicar_pe',
      name: 'SICAR / Private Equity — Equity Growth & Exit Potential',
      version: '2.0-demo-template',
      effectiveDate,
      approvalStatus: 'demo_template',
      description:
        'Evaluates equity attractiveness rather than senior loan repayment: market potential, management & governance, business plan & projections, financial structure, and exit pathway.',
      quantQualWeightsBySize: {
        micro: { quantitativePct: 25, qualitativePct: 75 },
        small: { quantitativePct: 35, qualitativePct: 65 },
        medium: { quantitativePct: 45, qualitativePct: 55 },
        large: { quantitativePct: 55, qualitativePct: 45 },
      },
      criteriaWeightsBySize: {
        micro: [
          { key: 'growth_market', label: 'Growth & Market Potential', weightPct: 30 },
          { key: 'management_governance', label: 'Management Team & Governance', weightPct: 30 },
          { key: 'business_plan', label: 'Business Plan / Projections', weightPct: 20 },
          { key: 'financial_structure', label: 'Current Financial Structure', weightPct: 10 },
          { key: 'exit_strategy', label: 'Exit Strategy', weightPct: 10 },
        ],
        small: [
          { key: 'growth_market', label: 'Growth & Market Potential', weightPct: 30 },
          { key: 'management_governance', label: 'Management Team & Governance', weightPct: 25 },
          { key: 'business_plan', label: 'Business Plan / Projections', weightPct: 20 },
          { key: 'financial_structure', label: 'Current Financial Structure', weightPct: 15 },
          { key: 'exit_strategy', label: 'Exit Strategy', weightPct: 10 },
        ],
        medium: [
          { key: 'growth_market', label: 'Growth & Market Potential', weightPct: 25 },
          { key: 'management_governance', label: 'Management Team & Governance', weightPct: 20 },
          { key: 'business_plan', label: 'Business Plan / Projections', weightPct: 20 },
          { key: 'financial_structure', label: 'Current Financial Structure', weightPct: 20 },
          { key: 'exit_strategy', label: 'Exit Strategy', weightPct: 15 },
        ],
        large: [
          { key: 'growth_market', label: 'Growth & Market Potential', weightPct: 20 },
          { key: 'management_governance', label: 'Management Team & Governance', weightPct: 15 },
          { key: 'business_plan', label: 'Business Plan / Projections', weightPct: 15 },
          { key: 'financial_structure', label: 'Current Financial Structure', weightPct: 25 },
          { key: 'exit_strategy', label: 'Exit Strategy', weightPct: 25 },
        ],
      },
      thresholdsBySize: DEFAULT_THRESHOLDS,
      ratingBands: DEFAULT_BANDS,
      dataRetentionDays: 2555,
    },
    {
      id: 'rmp-leasing-v2',
      institutionType: 'leasing',
      name: 'Leasing Company — Financed Asset & Residual Value Risk',
      version: '2.0-demo-template',
      effectiveDate,
      approvalStatus: 'demo_template',
      description:
        'Prioritizes legal asset ownership protection: residual value & second-hand liquidity, lessee solvency, payment relationship history, and asset-use sector.',
      quantQualWeightsBySize: {
        micro: { quantitativePct: 35, qualitativePct: 65 },
        small: { quantitativePct: 45, qualitativePct: 55 },
        medium: { quantitativePct: 55, qualitativePct: 45 },
        large: { quantitativePct: 65, qualitativePct: 35 },
      },
      criteriaWeightsBySize: {
        micro: [
          { key: 'residual_liquidity', label: 'Residual Value / Asset Liquidity', weightPct: 45 },
          { key: 'customer_solvency', label: 'Customer Solvency', weightPct: 20 },
          { key: 'payment_history', label: 'Payment History / Relationship', weightPct: 25 },
          { key: 'asset_sector', label: 'Asset-Use Sector', weightPct: 10 },
        ],
        small: [
          { key: 'residual_liquidity', label: 'Residual Value / Asset Liquidity', weightPct: 40 },
          { key: 'customer_solvency', label: 'Customer Solvency', weightPct: 25 },
          { key: 'payment_history', label: 'Payment History / Relationship', weightPct: 25 },
          { key: 'asset_sector', label: 'Asset-Use Sector', weightPct: 10 },
        ],
        medium: [
          { key: 'residual_liquidity', label: 'Residual Value / Asset Liquidity', weightPct: 30 },
          { key: 'customer_solvency', label: 'Customer Solvency', weightPct: 35 },
          { key: 'payment_history', label: 'Payment History / Relationship', weightPct: 20 },
          { key: 'asset_sector', label: 'Asset-Use Sector', weightPct: 15 },
        ],
        large: [
          { key: 'residual_liquidity', label: 'Residual Value / Asset Liquidity', weightPct: 20 },
          { key: 'customer_solvency', label: 'Customer Solvency', weightPct: 45 },
          { key: 'payment_history', label: 'Payment History / Relationship', weightPct: 20 },
          { key: 'asset_sector', label: 'Asset-Use Sector', weightPct: 15 },
        ],
      },
      thresholdsBySize: DEFAULT_THRESHOLDS,
      ratingBands: DEFAULT_BANDS,
      dataRetentionDays: 2555,
    },
    {
      id: 'rmp-factoring-v2',
      institutionType: 'factoring',
      name: 'Factoring Company — Receivables Quality & Assigned Debtor Risk',
      version: '2.0-demo-template',
      effectiveDate,
      approvalStatus: 'demo_template',
      description:
        'Evaluates assigned invoice debtors rather than relying primarily on seller balance sheet: diversification, debtor solvency, seller operational/fraud controls, and dispute history.',
      quantQualWeightsBySize: DEFAULT_QUANT_QUAL,
      criteriaWeightsBySize: {
        micro: [
          { key: 'receivables_quality', label: 'Receivables Quality / Diversification', weightPct: 25 },
          { key: 'debtor_solvency', label: 'Assigned Debtor Solvency', weightPct: 30 },
          { key: 'fraud_operational', label: 'Operational / Fraud Risk', weightPct: 30 },
          { key: 'disputes_credit_notes', label: 'Disputes / Credit Notes', weightPct: 15 },
        ],
        small: [
          { key: 'receivables_quality', label: 'Receivables Quality / Diversification', weightPct: 30 },
          { key: 'debtor_solvency', label: 'Assigned Debtor Solvency', weightPct: 30 },
          { key: 'fraud_operational', label: 'Operational / Fraud Risk', weightPct: 25 },
          { key: 'disputes_credit_notes', label: 'Disputes / Credit Notes', weightPct: 15 },
        ],
        medium: [
          { key: 'receivables_quality', label: 'Receivables Quality / Diversification', weightPct: 35 },
          { key: 'debtor_solvency', label: 'Assigned Debtor Solvency', weightPct: 30 },
          { key: 'fraud_operational', label: 'Operational / Fraud Risk', weightPct: 20 },
          { key: 'disputes_credit_notes', label: 'Disputes / Credit Notes', weightPct: 15 },
        ],
        large: [
          { key: 'receivables_quality', label: 'Receivables Quality / Diversification', weightPct: 40 },
          { key: 'debtor_solvency', label: 'Assigned Debtor Solvency', weightPct: 35 },
          { key: 'fraud_operational', label: 'Operational / Fraud Risk', weightPct: 10 },
          { key: 'disputes_credit_notes', label: 'Disputes / Credit Notes', weightPct: 15 },
        ],
      },
      thresholdsBySize: DEFAULT_THRESHOLDS,
      ratingBands: DEFAULT_BANDS,
      dataRetentionDays: 2555,
    },
    {
      id: 'rmp-credit-insurance-v2',
      institutionType: 'credit_insurance',
      name: 'Credit Insurance — Buyer Portfolio & Concentration Risk',
      version: '2.0-demo-template',
      effectiveDate,
      approvalStatus: 'demo_template',
      description:
        'Evaluates insured buyer portfolio risk across sector loss experience, buyer concentration, insured buyer solvency, and geographic spread.',
      quantQualWeightsBySize: DEFAULT_QUANT_QUAL,
      criteriaWeightsBySize: {
        micro: [
          { key: 'sector_loss', label: 'Sector Loss Experience', weightPct: 20 },
          { key: 'buyer_concentration', label: 'Buyer Concentration', weightPct: 35 },
          { key: 'buyer_solvency', label: 'Insured Buyer Solvency', weightPct: 30 },
          { key: 'geo_diversification', label: 'Geographic Diversification', weightPct: 15 },
        ],
        small: [
          { key: 'sector_loss', label: 'Sector Loss Experience', weightPct: 20 },
          { key: 'buyer_concentration', label: 'Buyer Concentration', weightPct: 30 },
          { key: 'buyer_solvency', label: 'Insured Buyer Solvency', weightPct: 35 },
          { key: 'geo_diversification', label: 'Geographic Diversification', weightPct: 15 },
        ],
        medium: [
          { key: 'sector_loss', label: 'Sector Loss Experience', weightPct: 20 },
          { key: 'buyer_concentration', label: 'Buyer Concentration', weightPct: 25 },
          { key: 'buyer_solvency', label: 'Insured Buyer Solvency', weightPct: 35 },
          { key: 'geo_diversification', label: 'Geographic Diversification', weightPct: 20 },
        ],
        large: [
          { key: 'sector_loss', label: 'Sector Loss Experience', weightPct: 20 },
          { key: 'buyer_concentration', label: 'Buyer Concentration', weightPct: 15 },
          { key: 'buyer_solvency', label: 'Insured Buyer Solvency', weightPct: 40 },
          { key: 'geo_diversification', label: 'Geographic Diversification', weightPct: 25 },
        ],
      },
      thresholdsBySize: DEFAULT_THRESHOLDS,
      ratingBands: DEFAULT_BANDS,
      dataRetentionDays: 2555,
    },
    {
      id: 'rmp-guarantee-fund-v2',
      institutionType: 'guarantee_fund',
      name: 'Guarantee Fund — Eligibility & Residual Risk Coverage',
      version: '2.0-demo-template',
      effectiveDate,
      approvalStatus: 'demo_template',
      description:
        'Assesses guarantee eligibility and configurable coverage percentages by company size (Micro 70–80%, Small 60–70%, Medium 50%, Large generally ineligible) separately from standalone creditworthiness.',
      quantQualWeightsBySize: DEFAULT_QUANT_QUAL,
      guaranteeCoverageMaxBySize: {
        micro: 75,
        small: 65,
        medium: 50,
        large: 0,
      },
      criteriaWeightsBySize: {
        micro: [
          { key: 'eligibility_mandate', label: 'Sector & Regional Mandate Fit', weightPct: 40 },
          { key: 'additionality', label: 'Financing Additionality', weightPct: 35 },
          { key: 'residual_viability', label: 'Base Repayment Viability', weightPct: 25 },
        ],
        small: [
          { key: 'eligibility_mandate', label: 'Sector & Regional Mandate Fit', weightPct: 40 },
          { key: 'additionality', label: 'Financing Additionality', weightPct: 35 },
          { key: 'residual_viability', label: 'Base Repayment Viability', weightPct: 25 },
        ],
        medium: [
          { key: 'eligibility_mandate', label: 'Sector & Regional Mandate Fit', weightPct: 35 },
          { key: 'additionality', label: 'Financing Additionality', weightPct: 35 },
          { key: 'residual_viability', label: 'Base Repayment Viability', weightPct: 30 },
        ],
        large: [
          { key: 'eligibility_mandate', label: 'Mandate Exception Review', weightPct: 50 },
          { key: 'residual_viability', label: 'Base Repayment Viability', weightPct: 50 },
        ],
      },
      thresholdsBySize: DEFAULT_THRESHOLDS,
      ratingBands: DEFAULT_BANDS,
      dataRetentionDays: 2555,
    },
    {
      id: 'rmp-credit-bureau-v2',
      institutionType: 'credit_bureau',
      name: 'Credit Bureau — Exposure & Payment Behavior Data Feed',
      version: '2.0-demo-template',
      effectiveDate,
      approvalStatus: 'demo_template',
      description:
        'Functions strictly as an informational data provider (payment incidents, active commitments, defaults). Never issues an independent financing decision or fabricated bureau score.',
      quantQualWeightsBySize: DEFAULT_QUANT_QUAL,
      criteriaWeightsBySize: {
        micro: [{ key: 'bureau_record', label: 'Reported Payment History & Incidents', weightPct: 100 }],
        small: [{ key: 'bureau_record', label: 'Reported Payment History & Incidents', weightPct: 100 }],
        medium: [{ key: 'bureau_record', label: 'Reported Payment History & Incidents', weightPct: 100 }],
        large: [{ key: 'bureau_record', label: 'Reported Payment History & Incidents', weightPct: 100 }],
      },
      thresholdsBySize: DEFAULT_THRESHOLDS,
      ratingBands: DEFAULT_BANDS,
      dataRetentionDays: 2555,
    },
  ];
}

export interface MultiInstitutionEvaluationInput {
  company: Company;
  application: FinancingApplication;
  institutionOrgId: string;
  institutionOrgName: string;
  institutionType: InstitutionType;
  profile: RiskMethodologyProfile;
  financialSummary: FinancialYearComputedSummary | null;
  bureauReport?: CreditBureauReportRecord;
  evaluatorName: string;
  evaluatorRole: UserRole;
  // Adjustable criterion overrides (0–100) for qualitative / domain-specific inputs
  qualitativeScores: Record<string, number | null>;
  // Illustrative EL inputs
  illustrativePdPct?: number;
  illustrativeLgdPct?: number;
  // Guarantee requested coverage override
  requestedGuaranteePct?: number;
  analystComments?: string;
}

function clamp0to100(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function evaluateInstitutionSpecificRisk(input: MultiInstitutionEvaluationInput): RiskEvaluationRecord {
  const {
    company,
    application,
    institutionOrgId,
    institutionOrgName,
    institutionType,
    profile,
    financialSummary,
    bureauReport,
    evaluatorName,
    evaluatorRole,
    qualitativeScores,
    illustrativePdPct,
    illustrativeLgdPct,
    requestedGuaranteePct,
    analystComments,
  } = input;

  const size = company.companySize;
  const thresholds = profile.thresholdsBySize[size];
  const now = new Date().toISOString();

  // Extract latest ratios cleanly without inventing missing data
  const getInd = (k: string) => financialSummary?.indicators.find((i) => i.key === k)?.value ?? null;
  const dscr = getInd('dscr');
  const equityToAssetsPct = getInd('financialAutonomy');
  const debtToEbitda = getInd('debtToEbitda');
  const ebitdaMargin = getInd('ebitdaMargin');
  const currentRatio = getInd('currentRatio');

  const thresholdWarnings: string[] = [];
  const missingValues: string[] = [];
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const breakdown: RiskEvaluationBreakdownItem[] = [];

  if (dscr === null) missingValues.push('DSCR');
  else if (dscr < thresholds.minDscr) {
    thresholdWarnings.push(`DSCR (${dscr.toFixed(2)}x) is below configured ${size} minimum threshold of ${thresholds.minDscr.toFixed(2)}x.`);
  } else {
    strengths.push(`DSCR of ${dscr.toFixed(2)}x meets ${size} threshold (>= ${thresholds.minDscr.toFixed(2)}x).`);
  }

  if (equityToAssetsPct === null) missingValues.push('Equity / Total Assets');
  else if (equityToAssetsPct < thresholds.minEquityToAssetsPct) {
    thresholdWarnings.push(`Equity / Total Assets (${equityToAssetsPct.toFixed(1)}%) is below configured ${size} minimum of ${thresholds.minEquityToAssetsPct}%.`);
  } else {
    strengths.push(`Capital adequacy (Equity/Assets ${equityToAssetsPct.toFixed(1)}%) clears ${thresholds.minEquityToAssetsPct}% threshold.`);
  }

  if (debtToEbitda === null) missingValues.push('Financial Debt / EBITDA');
  else if (debtToEbitda > thresholds.maxDebtToEbitda) {
    thresholdWarnings.push(`Financial Debt / EBITDA (${debtToEbitda.toFixed(2)}x) exceeds configured maximum of ${thresholds.maxDebtToEbitda.toFixed(1)}x.`);
  }

  if (bureauReport && bureauReport.paymentIncidents12m > thresholds.maxMajorIncidents12m) {
    thresholdWarnings.push(`${bureauReport.paymentIncidents12m} major payment incident(s) recorded in prior 12 months.`);
    weaknesses.push('Prior payment incidents flagged by bureau data.');
  } else if (bureauReport) {
    strengths.push('Zero major payment incidents reported in previous 12 months.');
  }

  // Credit Bureau special mode: strictly informational data provider
  if (institutionType === 'credit_bureau') {
    breakdown.push({
      criterionKey: 'bureau_record',
      label: 'Credit Bureau Data Summary (Informational Only)',
      category: 'quantitative',
      rawInputSummary: bureauReport
        ? `${bureauReport.paymentIncidents12m} incidents (12m), ${bureauReport.activeCreditCommitmentsCount} active commitments, ${bureauReport.currency} ${bureauReport.outstandingReportedExposures.toLocaleString()} exposure`
        : 'No bureau report linked',
      criterionScore0to100: null,
      weightPct: 100,
      weightedContribution: 0,
      impactDirection: bureauReport ? 'neutral' : 'missing',
      explanation: 'Credit bureaus act as data providers and do not issue independent financing approvals or scores.',
    });

    return {
      id: `reval-${Date.now()}`,
      applicationId: application.id,
      companyId: company.id,
      institutionOrgId,
      institutionOrgName,
      institutionType,
      companySize: size,
      methodologyProfileId: profile.id,
      methodologyVersion: profile.version,
      evaluatedBy: evaluatorName,
      evaluatedByRole: evaluatorRole,
      evaluatedAt: now,
      overallScore: null,
      riskClass: 'Informational Only',
      recommendation: 'Supply verified exposure and payment history to authorised lending institutions.',
      delegationLevel: 'local_branch',
      manualReviewRequired: Boolean(bureauReport && bureauReport.paymentIncidents12m > 0),
      thresholdWarnings,
      missingValues: bureauReport ? [] : ['Credit Bureau Exposure Feed'],
      strengths,
      weaknesses,
      breakdown,
      analystComments: analystComments || 'Bureau exposure summary attached for authorized counterparty review.',
      isIllustrativeDemo: true,
    };
  }

  // Compute quantitative financial score (0–100, illustrative rule conversion)
  let quantScore: number | null = null;
  if (financialSummary) {
    let qSum = 0;
    let qCount = 0;
    if (dscr !== null) {
      qSum += clamp0to100(dscr >= 1.6 ? 90 : dscr >= 1.3 ? 78 : dscr >= 1.1 ? 64 : 40);
      qCount++;
    }
    if (equityToAssetsPct !== null) {
      qSum += clamp0to100(equityToAssetsPct >= 35 ? 88 : equityToAssetsPct >= 20 ? 75 : equityToAssetsPct >= 10 ? 60 : 35);
      qCount++;
    }
    if (debtToEbitda !== null) {
      qSum += clamp0to100(debtToEbitda <= 2.0 ? 88 : debtToEbitda <= 3.0 ? 76 : debtToEbitda <= 4.0 ? 60 : 35);
      qCount++;
    }
    if (ebitdaMargin !== null) {
      qSum += clamp0to100(ebitdaMargin >= 18 ? 88 : ebitdaMargin >= 12 ? 75 : ebitdaMargin >= 6 ? 60 : 40);
      qCount++;
    }
    if (currentRatio !== null) {
      qSum += clamp0to100(currentRatio >= 1.5 ? 85 : currentRatio >= 1.15 ? 72 : currentRatio >= 1.0 ? 58 : 38);
      qCount++;
    }
    quantScore = qCount > 0 ? Math.round(qSum / qCount) : null;
  }

  const criteriaList = profile.criteriaWeightsBySize[size] || [];
  let overallWeightedScore = 0;
  let totalWeightsApplied = 0;

  if (institutionType === 'commercial_bank' || institutionType === 'development_bank') {
    const qq = profile.quantQualWeightsBySize[size];
    if (quantScore !== null) {
      const qContrib = Number(((quantScore * qq.quantitativePct) / 100).toFixed(2));
      overallWeightedScore += qContrib;
      totalWeightsApplied += qq.quantitativePct;
      breakdown.push({
        criterionKey: 'quantitative_ratios',
        label: 'Quantitative Financial Ratios Composite',
        category: 'quantitative',
        rawInputSummary: `DSCR ${dscr?.toFixed(2) ?? 'N/A'}x · Eq/Assets ${equityToAssetsPct?.toFixed(1) ?? 'N/A'}% · Debt/EBITDA ${debtToEbitda?.toFixed(2) ?? 'N/A'}x`,
        criterionScore0to100: quantScore,
        weightPct: qq.quantitativePct,
        weightedContribution: qContrib,
        impactDirection: quantScore >= 70 ? 'positive' : quantScore >= 55 ? 'neutral' : 'negative',
        explanation: `Size-based quantitative weighting (${qq.quantitativePct}% for ${size} enterprise).`,
      });
    } else {
      missingValues.push('Quantitative Financial Diagnostic');
    }

    const totalQualCriteriaWeight = criteriaList.reduce((acc, c) => acc + c.weightPct, 0) || 100;
    for (const crit of criteriaList) {
      const rawInput = qualitativeScores[crit.key];
      const effectiveGlobalWeight = Number(((crit.weightPct / totalQualCriteriaWeight) * qq.qualitativePct).toFixed(2));
      if (rawInput === null || rawInput === undefined) {
        missingValues.push(crit.label);
        breakdown.push({
          criterionKey: crit.key,
          label: crit.label,
          category: crit.key === 'socio_economic' ? 'socio_economic' : 'qualitative',
          rawInputSummary: 'Not supplied',
          criterionScore0to100: null,
          weightPct: effectiveGlobalWeight,
          weightedContribution: 0,
          impactDirection: 'missing',
          explanation: `Requires analyst score (${crit.weightPct}% of qualitative / ${effectiveGlobalWeight}% overall).`,
        });
      } else {
        const s = clamp0to100(rawInput);
        const contrib = Number(((s * effectiveGlobalWeight) / 100).toFixed(2));
        overallWeightedScore += contrib;
        totalWeightsApplied += effectiveGlobalWeight;
        if (s >= 78) strengths.push(`Strong ${crit.label} (${s}/100).`);
        if (s < 55) weaknesses.push(`Weakness noted in ${crit.label} (${s}/100).`);
        breakdown.push({
          criterionKey: crit.key,
          label: crit.label,
          category: crit.key === 'socio_economic' ? 'socio_economic' : 'qualitative',
          rawInputSummary: `Analyst score ${s}/100 (${crit.weightPct}% qualitative share)`,
          criterionScore0to100: s,
          weightPct: effectiveGlobalWeight,
          weightedContribution: contrib,
          impactDirection: s >= 70 ? 'positive' : s >= 55 ? 'neutral' : 'negative',
          explanation:
            crit.key === 'socio_economic'
              ? 'Development bank socio-economic impact, employment, and additionality weight.'
              : `Weighted per ${size} enterprise 5C framework.`,
        });
      }
    }
  } else {
    // Non-commercial-bank dedicated models: SICAR/PE, Leasing, Factoring, Credit Insurance, Investment Bank, Guarantee Fund
    for (const crit of criteriaList) {
      const rawInput = qualitativeScores[crit.key];
      if (rawInput === null || rawInput === undefined) {
        missingValues.push(crit.label);
        breakdown.push({
          criterionKey: crit.key,
          label: crit.label,
          category: 'institution_specific',
          rawInputSummary: 'Input missing',
          criterionScore0to100: null,
          weightPct: crit.weightPct,
          weightedContribution: 0,
          impactDirection: 'missing',
          explanation: `Assigned ${crit.weightPct}% weight for ${size} enterprise under ${INSTITUTION_TYPE_LABELS[institutionType]} model.`,
        });
      } else {
        const s = clamp0to100(rawInput);
        const contrib = Number(((s * crit.weightPct) / 100).toFixed(2));
        overallWeightedScore += contrib;
        totalWeightsApplied += crit.weightPct;
        if (s >= 78) strengths.push(`Strong ${crit.label} (${s}/100).`);
        if (s < 55) weaknesses.push(`Attention on ${crit.label} (${s}/100).`);
        breakdown.push({
          criterionKey: crit.key,
          label: crit.label,
          category: 'institution_specific',
          rawInputSummary: `${INSTITUTION_TYPE_LABELS[institutionType]} criterion input (${s}/100)`,
          criterionScore0to100: s,
          weightPct: crit.weightPct,
          weightedContribution: contrib,
          impactDirection: s >= 70 ? 'positive' : s >= 55 ? 'neutral' : 'negative',
          explanation: `Method v2 weight: ${crit.weightPct}% for ${size} company size.`,
        });
      }
    }
  }

  // Factoring concentration & duplicate checks
  if (institutionType === 'factoring' && application.factoringDetails) {
    if (application.factoringDetails.duplicateInvoiceAlert) {
      thresholdWarnings.push('Duplicate invoice alert detected in factoring batch — manual fraud review mandatory.');
    }
    if (application.factoringDetails.topDebtorConcentrationPct > 40) {
      thresholdWarnings.push(
        `Top debtor concentration (${application.factoringDetails.topDebtorConcentrationPct}%) exceeds 40% concentration guideline.`
      );
    }
  }

  // Leasing residual note
  if (institutionType === 'leasing' && application.assetLeaseDetails) {
    const resRatio =
      application.assetLeaseDetails.assetPrice > 0
        ? Math.round((application.assetLeaseDetails.estimatedResidualValue / application.assetLeaseDetails.assetPrice) * 100)
        : 0;
    strengths.push(
      `Retained legal ownership of ${application.assetLeaseDetails.assetCategory} (${resRatio}% estimated residual coverage, ${application.assetLeaseDetails.secondHandLiquidity} market liquidity).`
    );
  }

  const normalizedScore =
    totalWeightsApplied > 0 ? clamp0to100((overallWeightedScore / totalWeightsApplied) * 100) : null;

  const matchedBand =
    normalizedScore !== null
      ? profile.ratingBands.find((b) => normalizedScore >= b.minScore && normalizedScore <= b.maxScore) ||
        profile.ratingBands[profile.ratingBands.length - 1]
      : null;

  // Guarantee Fund eligibility calculation (distinct from borrower creditworthiness)
  let guaranteeSummary: RiskEvaluationRecord['guaranteeSummary'];
  if (institutionType === 'guarantee_fund') {
    const maxCap = profile.guaranteeCoverageMaxBySize?.[size] ?? 0;
    const covPct = size === 'large' ? 0 : Math.min(maxCap, requestedGuaranteePct ?? maxCap);
    const coveredAmount = Math.round((application.amount * covPct) / 100);
    const uncoveredAmount = Math.max(0, application.amount - coveredAmount);
    guaranteeSummary = {
      requestedAmount: application.amount,
      eligibleAmount: size === 'large' ? 0 : application.amount,
      coveragePct: covPct,
      coveredAmount,
      residualUncoveredAmount: uncoveredAmount,
      currency: application.currency,
      eligibilityNote:
        size === 'large'
          ? 'Large enterprises are generally ineligible under standard SME guarantee ceilings without board mandate exception.'
          : `Eligible for up to ${maxCap}% (${size} tier configured cap). Guarantee mitigates lender loss separately from borrower creditworthiness.`,
    };
  }

  // Illustrative Expected Loss = PD × LGD × EAD (clearly marked illustrative)
  const pd = illustrativePdPct ?? (normalizedScore !== null ? Number(Math.max(0.5, (100 - normalizedScore) * 0.14).toFixed(1)) : 3.0);
  const lgd = illustrativeLgdPct ?? (institutionType === 'leasing' ? 25 : 40);
  const ead = application.amount;
  const expectedLossAmount = Math.round((pd / 100) * (lgd / 100) * ead);

  const manualReviewRequired =
    thresholdWarnings.length > 0 ||
    missingValues.length > 0 ||
    matchedBand?.riskClass === 'Watchlist' ||
    matchedBand?.riskClass === 'High' ||
    company.sizeClassificationStatus === 'ambiguous_review_required';

  return {
    id: `reval-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    applicationId: application.id,
    companyId: company.id,
    institutionOrgId,
    institutionOrgName,
    institutionType,
    companySize: size,
    methodologyProfileId: profile.id,
    methodologyVersion: profile.version,
    evaluatedBy: evaluatorName,
    evaluatedByRole: evaluatorRole,
    evaluatedAt: now,
    overallScore: normalizedScore,
    riskClass: matchedBand?.riskClass || 'Watchlist',
    recommendation: matchedBand?.recommendation || 'Manual underwriting review required due to incomplete data.',
    delegationLevel: matchedBand?.defaultDelegation || 'central_committee',
    manualReviewRequired,
    thresholdWarnings,
    missingValues,
    strengths,
    weaknesses,
    breakdown,
    expectedLoss:
      institutionType === 'commercial_bank' || institutionType === 'development_bank' || institutionType === 'leasing'
        ? {
            pdPct: pd,
            lgdPct: lgd,
            eadAmount: ead,
            currency: application.currency,
            expectedLossAmount,
            isIllustrative: true,
          }
        : undefined,
    guaranteeSummary,
    analystComments:
      analystComments ||
      `Evaluated using ${INSTITUTION_TYPE_LABELS[institutionType]} methodology for ${size} enterprise profile (Illustrative Demo Rule Set).`,
    isIllustrativeDemo: true,
  };
}
