import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as XLSX from 'xlsx';

import {
  FINANCING_FAMILIES,
  FINANCING_PURPOSE_OPTIONS,
  FINANCING_TAXONOMY_BY_ID,
  FINANCING_TAXONOMY_ITEMS,
  MISSING_PROVIDER_INFO_TEXT,
  PLATFORM_FINANCING_DISCLAIMER,
  doesCountryMatchEligibility,
  doesProductMatchTaxonomy,
  getConfiguredProvidersForSolution,
  getTaxonomyFamilyById,
  getTaxonomyItemById,
  recommendFinancingSolutions,
} from '../../src/config/financingTaxonomy.ts';
import {
  GUIDE_NODES,
  GUIDE_ROOT_NODE_ID,
  PARTNER_SPECIALTY_CATEGORY,
  buildGuideDestinationUrl,
  getPlannedAlternativeUrl,
  resolveFirstChoiceLabel,
  resolveGuideNode,
  resolveGuideOptions,
  type GuideDynamicContext,
  type GuideNode,
  type GuideRole,
} from '../../src/config/guideFlowsConfig.ts';
import {
  ROOT_8_OBJECTIVES,
  buildQuestionSequence,
  evaluateGuidedAssessment,
  type PublicGuideAnswers,
  type PublicGuideUserProfile,
} from '../../src/config/publicGuideEngine.ts';
import {
  FEATURE_FLAGS,
  ROUTE_REGISTRY,
  ROUTE_REGISTRY_BY_ID,
  buildRouteUrl,
  getRouteEntryById,
  getSidebarSectionsForRole,
  isFeatureFlagEnabled,
  validateDestinationForRole,
  type RegistryRole,
  type RouteRegistryEntry,
} from '../../src/config/routeRegistry.ts';

import {
  PRIORITY_12_CODE_SET,
  PRIORITY_12_COUNTRIES,
  getCorridorStatusForCountry,
  getCountryCoverageNote,
  getDefaultCurrencyForCountry,
  isPriority12Country,
} from '../../src/data/countryConfig.ts';
import {
  BASELINE_DOCUMENT_RULES,
  CANONICAL_STATUS_LABELS,
  DOCUMENT_CENTRE_CATEGORIES,
  normalizeDocumentCategory,
  normalizeDocumentStatus,
  resolveDocumentChecklist,
  type DocumentRequirementRule,
} from '../../src/data/documentRequirementsConfig.ts';
import {
  EXPANSION_COUNTRIES,
  EXPANSION_INDUSTRIES,
  EXPANSION_REGIONS,
  INVESTMENT_OBJECTIVES,
  getCountryIndustryProfile,
} from '../../src/data/expansionCountriesAndIndustries.ts';
import {
  DIRECTORY_BANKS,
  INVESTMENT_CONTACTS,
  INVESTMENT_INCENTIVES,
  INVESTMENT_RULES,
  OFFICIAL_SOURCES_CATALOG,
  REQUIRED_DOCUMENT_RULES,
  TAX_CATEGORY_META,
  getFormationStepsForCountryAndStructure,
  getSectorRegulationsFor,
  getTaxRulesForCountry,
} from '../../src/data/expansionRulesTaxesAndDirectories.ts';
import {
  EXTENDED_ALERTS,
  EXTENDED_APPLICATIONS,
  EXTENDED_BUREAU_REPORTS,
  EXTENDED_BUSINESS_PLANS,
  EXTENDED_CLASSIFICATION_RULES,
  EXTENDED_COLLABORATORS,
  EXTENDED_CURRENCIES,
  EXTENDED_FINANCIAL_YEARS,
  EXTENDED_JURISDICTIONS,
  EXTENDED_MEMBERSHIPS,
  EXTENDED_METRICS,
  EXTENDED_ORGANIZATIONS,
  EXTENDED_PARTICIPATIONS,
  EXTENDED_STRATEGIC_DIAGNOSTICS,
  EXTENDED_USERS,
  buildExtendedCompanies,
  buildInitialRiskEvaluations,
  createDefaultRiskProfiles,
} from '../../src/data/extendedSeedRecords.ts';
import {
  BUSINESS_INSURANCE_CATEGORIES,
  DEFAULT_GUARANTEE_CONFIG,
  DEFAULT_SWISS_CANTON_MAP,
  GUARANTEE_COUNTRIES,
  GUARANTEE_REGIONS,
  OFFICIAL_EXPORT_RISK_REFERENCES,
  TRADE_INSTRUMENT_EXPLAINER,
  createCatalogueInstitutions,
  createCatalogueInsuranceProviders,
  createCatalogueProgrammes,
} from '../../src/data/guaranteesCatalogueSeed.ts';
import { createGuaranteesDemoSeed } from '../../src/data/guaranteesDemoSeed.ts';
import { GOAL_TO_HERO_KEY, HOME_IMAGES } from '../../src/data/homeImages.ts';
import {
  ILLUSTRATIVE_SECTOR_BENCHMARKS,
  findSectorBenchmarkCohort,
} from '../../src/data/sectorBenchmarks.ts';
import { createInitialSeedDatabase } from '../../src/data/seedData.ts';
import {
  BROWSE_TOPIC_BUCKETS,
  BUSINESS_NEEDS,
  FINANCIAL_GLOSSARY,
  PROVIDERS_SEED,
  PUBLIC_7_GOALS,
  SOLUTIONS_BY_ID,
  SOLUTIONS_LIST,
  SUPPORTED_12_COUNTRIES,
  SUPPORTED_12_COUNTRY_VERIFIED_CODES,
  getCountryDisplayName,
  getCountryVerificationBadge,
  getProviderTypeCategory,
  getRecommendedSolutionsForNeed,
  getSavedCustomerLocation,
  getSavedSessionCountry,
  saveSessionCountry,
  saveSessionCustomerLocation,
} from '../../src/data/solutionsSupportData.ts';
import { WORLD_COUNTRIES, findWorldCountry } from '../../src/data/worldCountries.ts';

import {
  CANONICAL_STATUS_LABELS_FR,
  COMPANY_SIZE_LABELS_FR,
  DOCUMENT_CATEGORY_LABELS_FR,
  INSTITUTION_TYPE_LABELS_FR,
  PORTAL_CHROME_COPY,
  translateBreadcrumbSegment,
  translateCanonicalDocStatus,
  translateDocCategory,
  translateRoleLabel,
} from '../../src/i18n/portalCopy.ts';

import {
  useGuaranteesCatalogue,
  type GuaranteesCataloguePayload,
} from '../../src/hooks/useGuaranteesCatalogue.ts';

import type {
  Company,
  DemoDatabase,
  DocumentRecord,
  FinancingApplication,
  FinancingProduct,
} from '../../src/types/domain.ts';
import type { DestinationCountryCode, ExpansionIndustryId } from '../../src/types/expansion.ts';

// Helper: build an XLSX buffer from sheets map
function makeWorkbookBuffer(
  sheets: Record<string, (string | number | null | undefined)[][]>,
  bookType: XLSX.BookType = 'xlsx'
): Buffer {
  const wb = XLSX.utils.book_new();
  for (const [name, aoa] of Object.entries(sheets)) {
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    XLSX.utils.book_append_sheet(wb, ws, name);
  }
  const out = XLSX.write(wb, { type: 'buffer', bookType }) as Buffer | Uint8Array;
  return Buffer.isBuffer(out) ? out : Buffer.from(out);
}

afterEach(() => {
  vi.restoreAllMocks();
});

// ============================================================================
// 1. CONFIG MODULES
// ============================================================================
describe('src/config/financingTaxonomy.ts', () => {
  const sampleProducts: FinancingProduct[] = [
    {
      id: 'prod-1',
      lenderOrgId: 'org-l1',
      lenderName: 'Helvetia Bank',
      name: 'Swiss Revolving Working Capital',
      financingType: 'credit_line',
      eligibleTaxonomyIds: ['revolving-credit-line'],
      currencies: ['CHF', 'EUR'],
      minAmount: 50_000,
      maxAmount: 1_000_000,
      indicativeTermRange: '6-24 months',
      eligibleCountries: ['CH', 'France'],
      summary: 'SME working capital',
      isDemoProduct: true,
      active: true,
    },
    {
      id: 'prod-2',
      lenderOrgId: 'org-l2',
      lenderName: 'Global Factor',
      name: 'Factoring Express',
      financingType: 'factoring',
      currencies: [],
      minAmount: 0,
      maxAmount: 0,
      indicativeTermRange: '1-12 months',
      eligibleCountries: ['ALL'],
      summary: 'B2B factoring',
      isDemoProduct: true,
      active: true,
    },
    {
      id: 'prod-inactive',
      lenderOrgId: 'org-l3',
      lenderName: 'Paused Bank',
      name: 'Paused Line',
      financingType: 'credit_line',
      currencies: ['CHF'],
      minAmount: 10_000,
      maxAmount: 500_000,
      indicativeTermRange: '6-24 months',
      eligibleCountries: ['CH'],
      summary: 'SME paused line',
      isDemoProduct: true,
      active: false,
    },
    {
      id: 'prod-no-countries',
      lenderOrgId: 'org-l4',
      lenderName: 'Open Factor',
      name: 'Open Receivables',
      financingType: 'factoring',
      eligibleTaxonomyIds: [],
      currencies: ['USD'],
      minAmount: 10_000,
      maxAmount: 200_000,
      indicativeTermRange: '1-12 months',
      eligibleCountries: [],
      summary: 'Open B2B receivables',
      isDemoProduct: true,
      active: true,
    },
  ];

  it('exposes taxonomy metadata, disclaimers, lookup helpers, and fallbacks', () => {
    expect(PLATFORM_FINANCING_DISCLAIMER.en).toContain('institutions');
    expect(MISSING_PROVIDER_INFO_TEXT.fr).toContain('prestataire');
    expect(FINANCING_FAMILIES).toHaveLength(6);
    expect(FINANCING_TAXONOMY_ITEMS.length).toBe(26);
    expect(Object.keys(FINANCING_TAXONOMY_BY_ID)).toHaveLength(26);
    expect(FINANCING_PURPOSE_OPTIONS).toHaveLength(8);

    expect(getTaxonomyItemById(undefined)).toBeUndefined();
    expect(getTaxonomyItemById(null)).toBeUndefined();
    expect(getTaxonomyItemById('')).toBeUndefined();
    expect(getTaxonomyItemById('unknown-id')).toBeUndefined();
    expect(getTaxonomyItemById('factoring')?.familyId).toBe('B');

    expect(getTaxonomyFamilyById('D').id).toBe('D');
    expect(getTaxonomyFamilyById('Z' as never).id).toBe('A');
  });

  it('matches country eligibility across codes, names, ALL, and unknown strings', () => {
    expect(doesCountryMatchEligibility(['CH'], undefined)).toBe(true);
    expect(doesCountryMatchEligibility(['CH'], null)).toBe(true);
    expect(doesCountryMatchEligibility(['CH'], 'All')).toBe(true);
    expect(doesCountryMatchEligibility(['CH'], 'ALL')).toBe(true);

    expect(doesCountryMatchEligibility(undefined, 'CH')).toBe(false);
    expect(doesCountryMatchEligibility([], 'CH')).toBe(false);
    expect(doesCountryMatchEligibility([' all '], 'US')).toBe(true);

    expect(doesCountryMatchEligibility(['CH'], 'CH')).toBe(true);
    expect(doesCountryMatchEligibility(['CH'], 'Switzerland')).toBe(true);
    expect(doesCountryMatchEligibility(['Switzerland'], 'CH')).toBe(true);
    expect(doesCountryMatchEligibility(['France'], 'FR')).toBe(true);
    expect(doesCountryMatchEligibility(['US'], 'CH')).toBe(false);

    // Unknown country entries and queries
    expect(doesCountryMatchEligibility(['Wakanda'], 'wakanda')).toBe(true);
    expect(doesCountryMatchEligibility(['UnknownLand', 'US'], 'Wakanda')).toBe(false);
    expect(doesCountryMatchEligibility(['UnknownLand'], 'CH')).toBe(false);
  });

  it('matches products against taxonomy IDs and filters configured providers', () => {
    expect(doesProductMatchTaxonomy(sampleProducts[0], 'non-existent')).toBe(false);
    expect(doesProductMatchTaxonomy(sampleProducts[0], 'revolving-credit-line')).toBe(true);
    expect(doesProductMatchTaxonomy(sampleProducts[0], 'authorized-overdraft')).toBe(false);
    expect(doesProductMatchTaxonomy(sampleProducts[1], 'factoring')).toBe(true);
    expect(doesProductMatchTaxonomy(sampleProducts[1], 'equipment-leasing')).toBe(false);
    expect(doesProductMatchTaxonomy(sampleProducts[3], 'factoring')).toBe(true);

    expect(getConfiguredProvidersForSolution('non-existent', sampleProducts)).toEqual([]);
    expect(getConfiguredProvidersForSolution('factoring')).toEqual([]);

    // Active, country, currency, min/max amount filters
    expect(
      getConfiguredProvidersForSolution('revolving-credit-line', sampleProducts, 'CH', {
        currency: 'chf',
        amount: 250_000,
      }).map((p) => p.id)
    ).toEqual(['prod-1']);

    // Country mismatch
    expect(
      getConfiguredProvidersForSolution('revolving-credit-line', sampleProducts, 'DE')
    ).toEqual([]);
    // Currency mismatch
    expect(
      getConfiguredProvidersForSolution('revolving-credit-line', sampleProducts, 'CH', {
        currency: 'JPY',
      })
    ).toEqual([]);
    // Amount above maxAmount / below minAmount
    expect(
      getConfiguredProvidersForSolution('revolving-credit-line', sampleProducts, 'CH', {
        amount: 2_000_000,
      })
    ).toEqual([]);
    expect(
      getConfiguredProvidersForSolution('revolving-credit-line', sampleProducts, 'CH', {
        amount: 10_000,
      })
    ).toEqual([]);
    // NaN / 0 amounts ignored; empty eligibleCountries and empty currencies pass
    expect(
      getConfiguredProvidersForSolution('factoring', sampleProducts, 'DE', {
        currency: 'USD',
        amount: 50_000,
      }).map((p) => p.id)
    ).toEqual(['prod-2', 'prod-no-countries']);
    expect(
      getConfiguredProvidersForSolution('factoring', sampleProducts, undefined, {
        amount: Number.NaN,
      }).map((p) => p.id)
    ).toEqual(['prod-2', 'prod-no-countries']);
  });

  it('recommends financing solutions across all rule-scoring factors and country overlays', () => {
    // Urgent short-term cash + under_50k + existing financials
    const r1 = recommendFinancingSolutions({
      purpose: 'short_term_cash',
      timing: 'urgent',
      amountBand: 'under_50k',
      hasExistingFinancials: true,
    });
    expect(r1.length).toBeGreaterThan(0);
    expect(r1.length).toBeLessThanOrEqual(3);

    // France Dailly inclusion vs non-France exclusion
    const frRecs = recommendFinancingSolutions({
      purpose: 'get_paid_earlier',
      timing: 'urgent',
      assetsAvailable: 'b2b_invoices',
      countryCode: 'FR',
    });
    expect(frRecs.some((r) => r.item.id === 'dailly-assignment')).toBe(true);

    const chRecs = recommendFinancingSolutions({
      purpose: 'get_paid_earlier',
      assetsAvailable: 'b2b_invoices',
      countryCode: 'CH',
    });
    expect(chRecs.some((r) => r.item.id === 'dailly-assignment')).toBe(false);

    // Equipment urgent (hits equipment-leasing / sale-and-leaseback bonus) + equipment_real_estate
    const eqUrgent = recommendFinancingSolutions({
      purpose: 'equipment_vehicles',
      timing: 'urgent',
      assetsAvailable: 'equipment_real_estate',
      amountBand: 'under_50k',
      hasExistingFinancials: true,
    });
    expect(eqUrgent).toHaveLength(3);

    // Real estate 3+ months + FR overlay + 250k_1m / over_1m
    const reLong = recommendFinancingSolutions({
      purpose: 'buildings_real_estate',
      timing: '3_plus_months',
      assetsAvailable: 'equipment_real_estate',
      amountBand: '250k_1m',
      countryCode: 'FR',
    });
    expect(reLong.length).toBeGreaterThan(0);

    // International trade + inventory_po
    const trade = recommendFinancingSolutions({
      purpose: 'international_trade',
      timing: '1_3_months',
      assetsAvailable: 'inventory_po',
      amountBand: 'over_1m',
    });
    expect(trade).toHaveLength(3);

    // Growth / equity + none_growth + 3_plus_months + over_1m
    const growth = recommendFinancingSolutions({
      purpose: 'growth_rd_hiring',
      timing: '3_plus_months',
      assetsAvailable: 'none_growth',
      amountBand: 'over_1m',
    });
    expect(growth).toHaveLength(3);

    const eqNonBank = recommendFinancingSolutions({
      purpose: 'equity_non_bank',
      timing: '3_plus_months',
      assetsAvailable: 'none_growth',
      amountBand: 'under_50k',
    });
    expect(eqNonBank).toHaveLength(3);

    // Unknown purpose returns empty array cleanly
    expect(recommendFinancingSolutions({ purpose: 'invalid_purpose' as never })).toEqual([]);
  });
});

describe('src/config/routeRegistry.ts', () => {
  it('validates destinations, feature flags, route URLs, and sidebar groupings for every role', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(FEATURE_FLAGS.showPlannedSidebarItems).toBe(false);
    expect(ROUTE_REGISTRY.length).toBeGreaterThan(20);
    expect(ROUTE_REGISTRY_BY_ID['biz_dashboard']).toBeDefined();
    expect(getRouteEntryById('biz_dashboard')?.path).toBe('/business/dashboard');
    expect(getRouteEntryById('does_not_exist')).toBeUndefined();

    expect(isFeatureFlagEnabled(undefined)).toBe(true);
    expect(isFeatureFlagEnabled('showPlannedSidebarItems')).toBe(false);

    // validateDestinationForRole
    expect(validateDestinationForRole('unknown_dest', 'business')).toEqual({
      valid: false,
      reason: 'unknown_destination',
    });
    expect(validateDestinationForRole('lender_dashboard', 'business')).toEqual({
      valid: false,
      reason: 'role_not_allowed',
    });
    const okCheck = validateDestinationForRole('biz_dashboard', 'business');
    expect(okCheck.valid).toBe(true);
    expect(okCheck.entry?.id).toBe('biz_dashboard');
    expect(warnSpy).toHaveBeenCalled();

    // buildRouteUrl variations
    const dash = getRouteEntryById('biz_dashboard')!;
    expect(buildRouteUrl(dash)).toBe('/business/dashboard');

    const startReq = getRouteEntryById('biz_start_request')!;
    expect(
      buildRouteUrl(
        startReq,
        { taxonomyId: 'factoring', ignoredEmpty: '', ignoredUndef: undefined, id: 'skip-warn', badParam: 'x' },
        { fromGuide: true, guideChoice: 'biz_goal_finance' }
      )
    ).toBe('/business/financing-requests?wizard=open&taxonomyId=factoring&fromGuide=1&guideChoice=biz_goal_finance');

    expect(
      buildRouteUrl(dash, undefined, { fromGuide: true })
    ).toBe('/business/dashboard?fromGuide=1');

    expect(
      buildRouteUrl(dash, undefined, { fromGuide: false })
    ).toBe('/business/dashboard');

    // Path param substitution (:solutionId and double :id to hit defensive replace)
    const solEntry = getRouteEntryById('biz_financing_solution')!;
    expect(buildRouteUrl(solEntry, { solutionId: 'factoring', country: 'CH' })).toBe(
      '/business/financing/solutions/factoring?country=CH'
    );
    const syntheticDoubleId: RouteRegistryEntry = {
      ...dash,
      id: 'synthetic_double_id',
      path: '/items/:id/copy/:id',
    };
    expect(buildRouteUrl(syntheticDoubleId, { id: 'abc 123' })).toBe('/items/abc%20123/copy/abc%20123');

    // Sidebar sections for every role & flag combination
    const roles: RegistryRole[] = ['business', 'lender', 'partner', 'investor', 'admin'];
    for (const role of roles) {
      const std = getSidebarSectionsForRole(role);
      expect(std.length).toBeGreaterThan(0);
    }

    // showPlanned + isCurator combinations hit all sorting branches (ia === -1, ib === -1, both -1, both found)
    const bizPlannedCurator = getSidebarSectionsForRole('business', {
      showPlanned: true,
      isCurator: true,
    });
    expect(bizPlannedCurator.some((s) => s.items.some((i) => i.status === 'planned'))).toBe(true);
    expect(bizPlannedCurator.some((s) => s.items.some((i) => i.id === 'admin_guarantees'))).toBe(true);

    const lenderCurator = getSidebarSectionsForRole('lender', { isCurator: true });
    expect(lenderCurator.some((s) => s.sectionKey === 'guarantees_protection')).toBe(true);
    expect(lenderCurator.some((s) => s.sectionKey === 'communication')).toBe(true);

    const partnerPlanned = getSidebarSectionsForRole('partner', {
      showPlanned: true,
      isCurator: true,
    });
    expect(partnerPlanned.some((s) => s.sectionKey === 'advisory_modules')).toBe(true);
    expect(partnerPlanned.some((s) => s.sectionKey === 'advisory_reports')).toBe(true);
    expect(partnerPlanned.some((s) => s.sectionKey === 'communication')).toBe(true);

    const investorSections = getSidebarSectionsForRole('investor');
    expect(investorSections.length).toBeGreaterThanOrEqual(2);
  });
});

describe('src/config/guideFlowsConfig.ts', () => {
  const sampleCompany: Company = {
    id: 'comp-1',
    organizationId: 'org-1',
    legalName: 'Alpine Precision AG',
    legalForm: 'AG',
    registrationIdentifier: 'CHE-123',
    taxIdentifier: 'CHE-123',
    country: 'Switzerland',
    jurisdictionCode: 'CH',
    address: 'Zurich',
    sector: 'Manufacturing',
    incorporationYear: 2018,
    employeeCount: 40,
    employeeRange: '10-49',
    annualTurnover: 3_000_000,
    balanceSheetTotal: 2_000_000,
    revenueRange: '2M-5M',
    companySize: 'small',
    sizeClassificationStatus: 'confirmed',
    sizeClassificationExplanation: 'Small SME',
    beneficialOwnersCount: 2,
    contactName: 'Anna',
    contactEmail: 'anna@example.test',
    contactPhone: '+41 00',
    businessSummary: 'Summary',
    preferredCurrency: 'CHF',
    preferredLanguage: 'en',
    verificationStatus: 'demo_verified',
    verificationChecklist: [],
    registryVerified: true,
    emailVerified: true,
    isDemoFictional: true,
  };

  const sampleApps: FinancingApplication[] = [
    {
      id: 'APP-001',
      companyId: 'comp-1',
      organizationId: 'org-1',
      financingType: 'debt_loan',
      amount: 250_000,
      currency: 'CHF',
      desiredTermMonths: 36,
      repaymentStructure: 'Amortizing',
      targetDate: '2026-06-01',
      operatingCountry: 'Switzerland',
      jurisdictionCode: 'CH',
      projectTotalCost: 300_000,
      ownFunds: 50_000,
      repaymentOrEquityPlan: 'Operating cash flows',
      purpose: 'CNC Expansion',
      status: 'under_review',
      priority: 'standard',
      visibilityScope: 'selected_institutions',
      selectedTargetOrgIds: ['org-l1'],
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
      statusHistory: [],
      publicTeaser: {
        anonymizedLabel: 'Swiss Precision SME',
        country: 'Switzerland',
        region: 'Zurich',
        sector: 'Manufacturing',
        companySize: 'small',
        amountRangeLabel: 'CHF 250k',
        currency: 'CHF',
        financingType: 'debt_loan',
        highLevelPurpose: 'CNC',
        termLabel: '36 months',
      },
    },
    {
      id: 'APP-002',
      companyId: 'comp-missing-in-list',
      organizationId: 'org-2',
      financingType: 'credit_line',
      amount: 100_000,
      currency: 'EUR',
      desiredTermMonths: 12,
      repaymentStructure: 'Revolving',
      targetDate: '2026-06-01',
      operatingCountry: 'France',
      jurisdictionCode: 'FR',
      projectTotalCost: 120_000,
      ownFunds: 20_000,
      repaymentOrEquityPlan: 'Receivables collection',
      purpose: 'Working Capital',
      status: 'under_review',
      priority: 'standard',
      visibilityScope: 'selected_institutions',
      selectedTargetOrgIds: [],
      createdAt: '2026-01-02T00:00:00Z',
      updatedAt: '2026-01-02T00:00:00Z',
      statusHistory: [],
      publicTeaser: {
        anonymizedLabel: 'Anonymized Export SME',
        country: 'France',
        region: 'Ile-de-France',
        sector: 'Trade',
        companySize: 'small',
        amountRangeLabel: 'EUR 100k',
        currency: 'EUR',
        financingType: 'credit_line',
        highLevelPurpose: 'WC',
        termLabel: '12 months',
      },
    },
  ];

  it('resolves guide nodes, skipIf chains, dynamic options, labels, and planned alternatives', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(GUIDE_ROOT_NODE_ID.business).toBe('biz_q0');
    expect(PARTNER_SPECIALTY_CATEGORY.chartered_accountant).toBe('Financial');

    const baseCtx: GuideDynamicContext = {
      role: 'business',
      companyCountryCode: 'CH',
      latestFinancialYear: EXTENDED_FINANCIAL_YEARS[0],
      grantedApplications: sampleApps,
      allCompanies: [sampleCompany],
    };

    // resolveGuideNode
    expect(resolveGuideNode('nonexistent', baseCtx)).toBeUndefined();
    expect(resolveGuideNode('biz_q0', baseCtx)?.id).toBe('biz_q0');
    expect(resolveGuideNode('expert_dd_scope', { ...baseCtx, role: 'partner' })?.id).toBe('expert_dd_scope');
    expect(
      resolveGuideNode('expert_dd_scope', {
        ...baseCtx,
        role: 'partner',
        partnerSubcategory: 'chartered_accountant',
      })?.id
    ).toBe('expert_dd_pick');
    // depth >= 2 halts skipIf recursion
    expect(
      resolveGuideNode(
        'expert_dd_scope',
        { ...baseCtx, role: 'partner', partnerSubcategory: 'chartered_accountant' },
        2
      )?.id
    ).toBe('expert_dd_scope');

    // resolveGuideOptions: business root (startsFinancingJourney + nextNodeId)
    const bizRootOpts = resolveGuideOptions(GUIDE_NODES.biz_q0, baseCtx);
    expect(bizRootOpts.some((o) => o.startsFinancingJourney)).toBe(true);
    expect(bizRootOpts.some((o) => Boolean(o.nextNodeId))).toBe(true);

    // biz_q1_health with and without latestFinancialYear
    const healthWithFy = resolveGuideOptions(GUIDE_NODES.biz_q1_health, baseCtx);
    expect(healthWithFy[0].id).toBe('biz_dyn_latest_diag');
    const healthWithoutFy = resolveGuideOptions(GUIDE_NODES.biz_q1_health, {
      ...baseCtx,
      latestFinancialYear: undefined,
    });
    expect(healthWithoutFy.some((o) => o.id === 'biz_dyn_latest_diag')).toBe(false);

    // biz_q1_protect injects country into guarantees_finder & guarantees_trade_protection
    const protectOpts = resolveGuideOptions(GUIDE_NODES.biz_q1_protect, baseCtx);
    expect(protectOpts.find((o) => o.id === 'biz_prot_guarantees')?.prefill?.country).toBe('CH');
    expect(protectOpts.find((o) => o.id === 'biz_prot_trade')?.prefill).toEqual({
      need: 'export',
      country: 'CH',
    });

    // All 6 bank dynamic option kinds (including matched company and fallback anonymizedLabel)
    const bankNodeIds = [
      'bank_pick_app_summary',
      'bank_pick_app_analysis',
      'bank_pick_app_risk',
      'bank_pick_app_req_docs',
      'bank_pick_app_collateral',
      'bank_pick_app_decision',
    ] as const;
    const lenderCtx: GuideDynamicContext = { ...baseCtx, role: 'lender' };
    for (const id of bankNodeIds) {
      const opts = resolveGuideOptions(GUIDE_NODES[id], lenderCtx);
      expect(opts.length).toBeGreaterThanOrEqual(3);
      expect(opts[0].label_en).toContain('Alpine Precision AG');
      expect(opts[1].label_en).toContain('Anonymized Export SME');
    }

    // expert_dd_pick with partnerSubcategory specialty injection (both with and without existing prefill)
    const partnerDdOpts = resolveGuideOptions(GUIDE_NODES.expert_dd_pick, {
      ...baseCtx,
      role: 'partner',
      partnerSubcategory: 'business_consultant',
    });
    expect(partnerDdOpts.find((o) => o.id === 'exp_dd_pick_docs')?.prefill?.category).toBe(
      'Business and Legal'
    );
    const partnerDdNoPrefillNode: GuideNode = {
      ...GUIDE_NODES.expert_dd_pick,
      options: [
        { ...GUIDE_NODES.expert_dd_pick.options[0], prefill: undefined },
      ],
    };
    const partnerDdNoPrefillOpts = resolveGuideOptions(partnerDdNoPrefillNode, {
      ...baseCtx,
      role: 'partner',
      partnerSubcategory: 'trainer_org',
    });
    expect(partnerDdNoPrefillOpts[0]?.prefill?.category).toBe('Company');

    // Role filtering rejects unauthorized destinations + synthetic node with invalid/empty option
    const filteredForInvestor = resolveGuideOptions(GUIDE_NODES.biz_q1_ma, {
      ...baseCtx,
      role: 'investor',
    });
    expect(filteredForInvestor.some((o) => o.id === 'biz_ma_buy')).toBe(false);
    expect(filteredForInvestor.some((o) => o.id === 'biz_ma_prep')).toBe(true);

    const syntheticNode: GuideNode = {
      id: 'synth',
      role: 'business',
      stepNumber: 1,
      question_en: 'Test',
      question_fr: 'Test',
      options: [
        { id: 'opt_dead', label_en: 'Dead', label_fr: 'Dead', nextNodeId: 'nonexistent_node' },
        { id: 'opt_empty', label_en: 'Empty', label_fr: 'Vide' },
      ],
    };
    expect(resolveGuideOptions(syntheticNode, baseCtx)).toEqual([]);

    // resolveFirstChoiceLabel
    expect(resolveFirstChoiceLabel(undefined, 'en')).toBeUndefined();
    expect(resolveFirstChoiceLabel('financing_journey', 'en')).toBe('Financing Journey');
    expect(resolveFirstChoiceLabel('financing_journey', 'fr')).toBe('Parcours financement');
    expect(resolveFirstChoiceLabel('biz_goal_health', 'en')).toBe('Understand my financial health');
    expect(resolveFirstChoiceLabel('biz_goal_health', 'fr')).toBe('Comprendre ma santé financière');
    expect(resolveFirstChoiceLabel('no_such_choice', 'en')).toBeUndefined();

    // buildGuideDestinationUrl
    const validOpt = protectOpts.find((o) => o.id === 'biz_prot_guarantees')!;
    expect(buildGuideDestinationUrl(validOpt, 'biz_goal_protect')).toContain(
      '/guarantees/finder?country=CH&fromGuide=1&guideChoice=biz_goal_protect'
    );
    expect(
      buildGuideDestinationUrl(
        { id: 'x', label_en: 'X', label_fr: 'X', isPlanned: false },
        'choice'
      )
    ).toBeNull();

    // getPlannedAlternativeUrl: no alternative, valid alternative, disallowed alternative across all 4 roles
    expect(
      getPlannedAlternativeUrl(getRouteEntryById('biz_dashboard')!, 'business', 'c1')
    ).toBeNull();
    const plannedBuy = getRouteEntryById('biz_buy_company')!;
    expect(getPlannedAlternativeUrl(plannedBuy, 'business', 'biz_goal_ma')?.entry.id).toBe(
      'growth_hub'
    );

    const syntheticDisallowedAlt: RouteRegistryEntry = {
      ...plannedBuy,
      plannedAlternativeId: 'admin_dashboard',
    };
    const roleExpectedFallback: Record<GuideRole, string> = {
      business: 'biz_dashboard',
      lender: 'lender_dashboard',
      investor: 'investor_dashboard',
      partner: 'partner_home',
    };
    for (const [role, expectedId] of Object.entries(roleExpectedFallback) as [GuideRole, string][]) {
      const alt = getPlannedAlternativeUrl(syntheticDisallowedAlt, role, 'choice');
      expect(alt?.entry.id).toBe(expectedId);
      expect(alt?.url).toContain('fromGuide=1');
    }
  });
});

describe('src/config/publicGuideEngine.ts', () => {
  const customUnmappedRule: DocumentRequirementRule = {
    id: 'rule-custom-unmapped',
    financingType: 'debt_loan',
    countryCode: 'CH',
    title: 'Custom Swiss Debt Rule',
    updatedAt: '2026-11-15T10:00:00Z',
    items: [
      {
        id: 'item-1',
        label: 'Commercial registry extract & beneficial ownership / KYC',
        category: 'Company',
        required: true,
      },
      {
        id: 'item-2',
        label: 'Bespoke Unmapped Institutional Covenant Pack',
        category: 'Business and Legal',
        required: false,
      },
    ],
  };

  const anonProfile: PublicGuideUserProfile = {
    isAuthenticated: false,
    products: [],
    documentRules: [],
  };

  const authProfile: PublicGuideUserProfile = {
    isAuthenticated: true,
    accountType: 'business',
    companyName: 'Alpine AG',
    companyCountryCode: 'CH',
    reportingCurrency: 'CHF',
    hasExistingFinancials: true,
    products: [
      {
        id: 'p-1',
        lenderOrgId: 'l-1',
        lenderName: 'Helvetia Bank',
        name: 'SME Credit Line',
        financingType: 'credit_line',
        currencies: ['CHF'],
        minAmount: 10_000,
        maxAmount: 500_000,
        indicativeTermRange: '6-24 months',
        eligibleCountries: ['CH'],
        summary: 'SME working capital line',
        isDemoProduct: true,
        active: true,
      },
    ],
    documentRules: [customUnmappedRule, ...BASELINE_DOCUMENT_RULES],
  };

  it('builds dynamic question sequences for all 8 objectives and conditional follow-ups', () => {
    expect(ROOT_8_OBJECTIVES).toHaveLength(8);
    expect(buildQuestionSequence({}, anonProfile)).toEqual([]);

    // 1. find-financing branches
    expect(buildQuestionSequence({ objective: 'find-financing' }, anonProfile)).toHaveLength(1);

    // unpaid_invoices: not yet answered -> yes_issued -> not_due / mixed / overdue
    expect(
      buildQuestionSequence({ objective: 'find-financing', financingUse: 'unpaid_invoices' }, anonProfile).map((s) => s.key)
    ).toEqual(['financingUse', 'invoicesIssued', 'countryCode']);
    expect(
      buildQuestionSequence(
        { objective: 'find-financing', financingUse: 'unpaid_invoices', invoicesIssued: 'not_yet_order' },
        anonProfile
      ).map((s) => s.key)
    ).toEqual(['financingUse', 'invoicesIssued', 'countryCode']);
    expect(
      buildQuestionSequence(
        {
          objective: 'find-financing',
          financingUse: 'unpaid_invoices',
          invoicesIssued: 'yes_issued',
          invoicesDueStatus: 'not_due',
        },
        anonProfile
      ).map((s) => s.key)
    ).toEqual(['financingUse', 'invoicesIssued', 'invoicesDueStatus', 'invoiceCollectionPref', 'countryCode']);
    expect(
      buildQuestionSequence(
        {
          objective: 'find-financing',
          financingUse: 'unpaid_invoices',
          invoicesIssued: 'yes_issued',
          invoicesDueStatus: 'mixed',
        },
        authProfile
      ).map((s) => s.key)
    ).toEqual(['financingUse', 'invoicesIssued', 'invoicesDueStatus', 'invoiceCollectionPref']);
    expect(
      buildQuestionSequence(
        {
          objective: 'find-financing',
          financingUse: 'unpaid_invoices',
          invoicesIssued: 'yes_issued',
          invoicesDueStatus: 'overdue',
          countryCode: 'FR',
        },
        authProfile
      ).map((s) => s.key)
    ).toEqual(['financingUse', 'invoicesIssued', 'invoicesDueStatus', 'countryCode']);

    // daily_operating, equipment_machinery, investment_expansion, import_export, acquire_company, order_contract, other_financing
    expect(
      buildQuestionSequence({ objective: 'find-financing', financingUse: 'daily_operating' }, anonProfile).map((s) => s.key)
    ).toEqual(['financingUse', 'operatingDuration', 'amountBand', 'countryCode']);
    expect(
      buildQuestionSequence(
        { objective: 'find-financing', financingUse: 'equipment_machinery', equipmentType: 'machinery_new' },
        anonProfile
      ).map((s) => s.key)
    ).toEqual(['financingUse', 'equipmentType', 'equipmentOwnershipPref', 'amountBand', 'countryCode']);
    expect(
      buildQuestionSequence(
        { objective: 'find-financing', financingUse: 'equipment_machinery', equipmentType: 'already_owned' },
        anonProfile
      ).map((s) => s.key)
    ).toEqual(['financingUse', 'equipmentType', 'amountBand', 'countryCode']);
    expect(
      buildQuestionSequence({ objective: 'find-financing', financingUse: 'investment_expansion' }, anonProfile).map((s) => s.key)
    ).toEqual(['financingUse', 'investmentFocus', 'investmentTimeline', 'amountBand', 'countryCode']);
    expect(
      buildQuestionSequence({ objective: 'find-financing', financingUse: 'import_export' }, anonProfile).map((s) => s.key)
    ).toEqual(['financingUse', 'tradeDirection', 'tradeSecurityNeed', 'countryCode']);
    expect(
      buildQuestionSequence({ objective: 'find-financing', financingUse: 'acquire_company' }, anonProfile).map((s) => s.key)
    ).toEqual(['financingUse', 'acquisitionStructure', 'acquisitionReadiness', 'countryCode']);
    expect(
      buildQuestionSequence({ objective: 'find-financing', financingUse: 'order_contract' }, anonProfile).map((s) => s.key)
    ).toEqual(['financingUse', 'orderGapFocus', 'countryCode']);
    expect(
      buildQuestionSequence({ objective: 'find-financing', financingUse: 'other_financing' }, anonProfile).map((s) => s.key)
    ).toEqual(['financingUse', 'otherMechanismFocus']);

    // 2..8 remaining objectives (plus no-risk-type protect & unknown objective)
    expect(buildQuestionSequence({ objective: 'understand-financial-health' }, anonProfile).map((s) => s.key)).toEqual([
      'healthFocus',
    ]);
    expect(buildQuestionSequence({ objective: 'protect-my-business' }, anonProfile).map((s) => s.key)).toEqual([
      'protectRiskType',
    ]);
    expect(
      buildQuestionSequence({ objective: 'protect-my-business', protectRiskType: 'customer_nonpayment' }, anonProfile).map(
        (s) => s.key
      )
    ).toEqual(['protectRiskType', 'customerLocation', 'countryCode']);
    expect(
      buildQuestionSequence(
        { objective: 'protect-my-business', protectRiskType: 'loan_guarantee_collateral' },
        anonProfile
      ).map((s) => s.key)
    ).toEqual(['protectRiskType', 'countryCode']);
    expect(buildQuestionSequence({ objective: 'develop-business' }, anonProfile).map((s) => s.key)).toEqual([
      'developFocus',
    ]);
    expect(buildQuestionSequence({ objective: 'expand-abroad' }, anonProfile).map((s) => s.key)).toEqual([
      'expandStage',
    ]);
    expect(buildQuestionSequence({ objective: 'find-partner-subcontractor' }, anonProfile).map((s) => s.key)).toEqual([
      'partnerNeed',
    ]);
    expect(buildQuestionSequence({ objective: 'buy-sell-value-company' }, anonProfile).map((s) => s.key)).toEqual([
      'maIntent',
    ]);
    expect(buildQuestionSequence({ objective: 'find-professional-support' }, anonProfile).map((s) => s.key)).toEqual([
      'supportType',
    ]);
    expect(buildQuestionSequence({ objective: 'unknown_obj' as never }, anonProfile)).toEqual([]);
  });

  it('evaluates guided assessment across every objective, sub-path, auth state, and country', () => {
    const scenarios: Array<{ answers: PublicGuideAnswers; profile: PublicGuideUserProfile }> = [
      // Unpaid invoices
      { answers: { objective: 'find-financing', financingUse: 'unpaid_invoices', invoicesIssued: 'not_yet_order' }, profile: authProfile },
      { answers: { objective: 'find-financing', financingUse: 'unpaid_invoices', invoicesIssued: 'yes_issued', invoicesDueStatus: 'overdue' }, profile: anonProfile },
      { answers: { objective: 'find-financing', financingUse: 'unpaid_invoices', invoicesIssued: 'yes_issued', invoicesDueStatus: 'not_due', invoiceCollectionPref: 'in_house_confidential', countryCode: 'FR' }, profile: authProfile },
      { answers: { objective: 'find-financing', financingUse: 'unpaid_invoices', invoicesIssued: 'yes_issued', invoicesDueStatus: 'not_due', invoiceCollectionPref: 'in_house_confidential', countryCode: 'OTHER' }, profile: anonProfile },
      { answers: { objective: 'find-financing', financingUse: 'unpaid_invoices', invoicesIssued: 'yes_issued', invoicesDueStatus: 'not_due', invoiceCollectionPref: 'large_buyer_program' }, profile: authProfile },
      { answers: { objective: 'find-financing', financingUse: 'unpaid_invoices', invoicesIssued: 'yes_issued', invoicesDueStatus: 'not_due', invoiceCollectionPref: 'factor_collects', countryCode: 'CH' }, profile: anonProfile },
      // Daily operating (including authenticated user without companyCountryCode -> effectiveCountry 'ALL')
      { answers: { objective: 'find-financing', financingUse: 'daily_operating', operatingDuration: 'very_short_days' }, profile: anonProfile },
      { answers: { objective: 'find-financing', financingUse: 'daily_operating', operatingDuration: 'very_short_days' }, profile: { isAuthenticated: true, products: [], documentRules: [] } },
      { answers: { objective: 'find-financing', financingUse: 'daily_operating', operatingDuration: 'seasonal_months' }, profile: authProfile },
      { answers: { objective: 'find-financing', financingUse: 'daily_operating', amountBand: 'under_50k' }, profile: anonProfile },
      { answers: { objective: 'find-financing', financingUse: 'daily_operating', operatingDuration: 'ongoing_12_24m', amountBand: 'over_1m', countryCode: 'CH' }, profile: authProfile },
      { answers: { objective: 'find-financing', financingUse: 'daily_operating', operatingDuration: 'ongoing_12_24m', amountBand: '50k_250k' }, profile: anonProfile },
      // Equipment
      { answers: { objective: 'find-financing', financingUse: 'equipment_machinery', equipmentType: 'already_owned' }, profile: authProfile },
      { answers: { objective: 'find-financing', financingUse: 'equipment_machinery', equipmentType: 'vehicles_it_new', equipmentOwnershipPref: 'preserve_cash_lease' }, profile: anonProfile },
      { answers: { objective: 'find-financing', financingUse: 'equipment_machinery', equipmentType: 'machinery_new', equipmentOwnershipPref: 'own_day_one' }, profile: authProfile },
      { answers: { objective: 'find-financing', financingUse: 'equipment_machinery' }, profile: anonProfile },
      // Investment / expansion
      { answers: { objective: 'find-financing', financingUse: 'investment_expansion', investmentFocus: 'real_estate' }, profile: authProfile },
      { answers: { objective: 'find-financing', financingUse: 'investment_expansion', investmentFocus: 'rd_software_hiring' }, profile: anonProfile },
      { answers: { objective: 'find-financing', financingUse: 'investment_expansion', investmentFocus: 'recurring_growth_capital' }, profile: authProfile },
      { answers: { objective: 'find-financing', financingUse: 'investment_expansion' }, profile: anonProfile },
      // Import/export
      { answers: { objective: 'find-financing', financingUse: 'import_export', tradeDirection: 'import_pay_supplier', tradeSecurityNeed: 'letter_of_credit' }, profile: authProfile },
      { answers: { objective: 'find-financing', financingUse: 'import_export', tradeDirection: 'import_pay_supplier', tradeSecurityNeed: 'cash_advance' }, profile: anonProfile },
      { answers: { objective: 'find-financing', financingUse: 'import_export', tradeDirection: 'export_buyer_credit', countryCode: 'FR' }, profile: anonProfile },
      { answers: { objective: 'find-financing', financingUse: 'import_export' }, profile: authProfile },
      // Acquire company
      { answers: { objective: 'find-financing', financingUse: 'acquire_company', acquisitionStructure: 'senior_plus_equity', acquisitionReadiness: 'pack_ready' }, profile: authProfile },
      { answers: { objective: 'find-financing', financingUse: 'acquire_company', acquisitionStructure: 'bridge_valuation_gap', acquisitionReadiness: 'still_preparing' }, profile: anonProfile },
      { answers: { objective: 'find-financing', financingUse: 'acquire_company' }, profile: anonProfile },
      // Order / contract
      { answers: { objective: 'find-financing', financingUse: 'order_contract', orderGapFocus: 'contract_guarantee_bond', countryCode: 'OTHER' }, profile: anonProfile },
      { answers: { objective: 'find-financing', financingUse: 'order_contract', orderGapFocus: 'pay_supplier_upfront' }, profile: authProfile },
      { answers: { objective: 'find-financing', financingUse: 'order_contract' }, profile: anonProfile },
      // Other financing
      { answers: { objective: 'find-financing', financingUse: 'other_financing', otherMechanismFocus: 'revenue_linked' }, profile: anonProfile },
      { answers: { objective: 'find-financing', financingUse: 'other_financing', otherMechanismFocus: 'crowdlending' }, profile: anonProfile },
      { answers: { objective: 'find-financing', financingUse: 'other_financing', otherMechanismFocus: 'equity_investors' }, profile: authProfile },
      { answers: { objective: 'find-financing', financingUse: 'other_financing' }, profile: authProfile },
      // Financial health
      { answers: { objective: 'understand-financial-health', healthFocus: 'quick_calculators' }, profile: anonProfile },
      { answers: { objective: 'understand-financial-health', healthFocus: 'full_diagnostic' }, profile: authProfile },
      { answers: { objective: 'understand-financial-health' }, profile: anonProfile },
      // Protect my business
      { answers: { objective: 'protect-my-business', protectRiskType: 'customer_nonpayment', customerLocation: 'same_country', countryCode: 'FR' }, profile: anonProfile },
      { answers: { objective: 'protect-my-business', protectRiskType: 'customer_nonpayment', customerLocation: 'abroad', countryCode: 'OTHER' }, profile: anonProfile },
      { answers: { objective: 'protect-my-business', protectRiskType: 'customer_nonpayment' }, profile: anonProfile },
      { answers: { objective: 'protect-my-business', protectRiskType: 'loan_guarantee_collateral', countryCode: 'CH' }, profile: authProfile },
      { answers: { objective: 'protect-my-business', protectRiskType: 'loan_guarantee_collateral', countryCode: 'OTHER' }, profile: anonProfile },
      { answers: { objective: 'protect-my-business', protectRiskType: 'contract_bond' }, profile: anonProfile },
      { answers: { objective: 'protect-my-business', protectRiskType: 'collateral_register' }, profile: authProfile },
      { answers: { objective: 'protect-my-business', protectRiskType: 'collateral_register' }, profile: anonProfile },
      { answers: { objective: 'protect-my-business' }, profile: anonProfile },
      // Develop business
      { answers: { objective: 'develop-business', developFocus: 'consortium_subcontracting' }, profile: anonProfile },
      { answers: { objective: 'develop-business', developFocus: 'international_entry' }, profile: anonProfile },
      { answers: { objective: 'develop-business' }, profile: anonProfile },
      // Expand abroad
      { answers: { objective: 'expand-abroad', expandStage: 'select_compare_country' }, profile: anonProfile },
      { answers: { objective: 'expand-abroad', expandStage: 'export_cover_local_banks' }, profile: anonProfile },
      { answers: { objective: 'expand-abroad', expandStage: 'manage_project' }, profile: authProfile },
      { answers: { objective: 'expand-abroad', expandStage: 'manage_project' }, profile: anonProfile },
      { answers: { objective: 'expand-abroad' }, profile: anonProfile },
      // Find partner / subcontractor
      { answers: { objective: 'find-partner-subcontractor', partnerNeed: 'find_subcontractor' }, profile: anonProfile },
      { answers: { objective: 'find-partner-subcontractor', partnerNeed: 'subcontracting_opps' }, profile: anonProfile },
      { answers: { objective: 'find-partner-subcontractor', partnerNeed: 'co_contracting' }, profile: anonProfile },
      { answers: { objective: 'find-partner-subcontractor', partnerNeed: 'commercial_partner' }, profile: anonProfile },
      { answers: { objective: 'find-partner-subcontractor' }, profile: anonProfile },
      // Buy/sell/value
      { answers: { objective: 'buy-sell-value-company', maIntent: 'buy_company' }, profile: authProfile },
      { answers: { objective: 'buy-sell-value-company', maIntent: 'sell_company' }, profile: anonProfile },
      { answers: { objective: 'buy-sell-value-company', maIntent: 'value_company' }, profile: anonProfile },
      { answers: { objective: 'buy-sell-value-company' }, profile: anonProfile },
      // Professional support
      { answers: { objective: 'find-professional-support', supportType: 'accountant_advisor' }, profile: anonProfile },
      { answers: { objective: 'find-professional-support', supportType: 'playbooks_templates' }, profile: anonProfile },
      { answers: { objective: 'find-professional-support' }, profile: anonProfile },
    ];

    for (const { answers, profile } of scenarios) {
      const result = evaluateGuidedAssessment(answers, profile);
      expect(result.solutions.length).toBeGreaterThan(0);
      expect(result.compareRows.length).toBeGreaterThan(0);
    }

    // Verify compareLink branches: authenticated taxonomy compare, guarantees compare, and undefined
    const emptyResult = evaluateGuidedAssessment({}, anonProfile);
    expect(emptyResult.solutions).toEqual([]);
    expect(emptyResult.compareLink).toBeUndefined();

    const authMultiTax = evaluateGuidedAssessment(
      { objective: 'find-financing', financingUse: 'investment_expansion', investmentFocus: 'real_estate' },
      authProfile
    );
    expect(authMultiTax.compareLink?.to).toContain('/business/financing/compare?ids=');

    const protectCompare = evaluateGuidedAssessment(
      { objective: 'protect-my-business', protectRiskType: 'loan_guarantee_collateral', countryCode: 'CH' },
      anonProfile
    );
    expect(protectCompare.compareLink?.to).toBe('/guarantees/compare');
  });
});

// ============================================================================
// 2. DATA MODULES (ALL 12 FILES IN src/data/*.ts)
// ============================================================================
describe('src/data/countryConfig.ts & src/data/worldCountries.ts', () => {
  it('resolves priority countries, currencies, coverage notes, corridors, and world lookup', () => {
    expect(PRIORITY_12_COUNTRIES).toHaveLength(12);
    expect(PRIORITY_12_CODE_SET.has('CH')).toBe(true);
    expect(WORLD_COUNTRIES.length).toBeGreaterThan(150);

    expect(isPriority12Country(undefined)).toBe(false);
    expect(isPriority12Country(null)).toBe(false);
    expect(isPriority12Country('ch')).toBe(true);
    expect(isPriority12Country('Switzerland')).toBe(true);
    expect(isPriority12Country('JP')).toBe(false);

    expect(getDefaultCurrencyForCountry(undefined)).toBe('EUR');
    expect(getDefaultCurrencyForCountry(null, 'USD')).toBe('USD');
    expect(getDefaultCurrencyForCountry('CH')).toBe('CHF');
    expect(getDefaultCurrencyForCountry('United States')).toBe('USD');
    expect(getDefaultCurrencyForCountry('JP')).toBe('JPY');
    expect(getDefaultCurrencyForCountry('Atlantis', 'GBP')).toBe('GBP');

    expect(getCountryCoverageNote('CH').isPriority).toBe(true);
    expect(getCountryCoverageNote('JP').isPriority).toBe(false);

    expect(getCorridorStatusForCountry(undefined)).toBe('readiness_export_only');
    expect(getCorridorStatusForCountry('CH')).toBe('live_marketplace');
    expect(getCorridorStatusForCountry('France')).toBe('live_marketplace');
    expect(getCorridorStatusForCountry('JP')).toBe('readiness_export_only');

    expect(findWorldCountry(undefined)).toBeUndefined();
    expect(findWorldCountry('')).toBeUndefined();
    expect(findWorldCountry('CH')?.name).toBe('Switzerland');
    expect(findWorldCountry('france')?.code).toBe('FR');
    expect(findWorldCountry('nowhere')).toBeUndefined();
  });
});

describe('src/data/documentRequirementsConfig.ts', () => {
  it('normalizes document categories, statuses, and resolves checklists with rule specificity', () => {
    expect(DOCUMENT_CENTRE_CATEGORIES).toHaveLength(9);
    expect(CANONICAL_STATUS_LABELS.accepted).toBe('Accepted');
    expect(BASELINE_DOCUMENT_RULES.length).toBeGreaterThanOrEqual(10);

    // normalizeDocumentCategory all branches
    expect(normalizeDocumentCategory(undefined)).toBe('Business and Legal');
    expect(normalizeDocumentCategory(null)).toBe('Business and Legal');
    expect(normalizeDocumentCategory('financial')).toBe('Financial');
    expect(normalizeDocumentCategory('  Guarantee ')).toBe('Guarantee');
    expect(normalizeDocumentCategory('Company Profile')).toBe('Company');
    expect(normalizeDocumentCategory('Commercial registry extract')).toBe('Company');
    expect(normalizeDocumentCategory('KYC proof')).toBe('Company');
    expect(normalizeDocumentCategory('Identity card')).toBe('Company');
    expect(normalizeDocumentCategory('Financial Statements')).toBe('Financial');
    expect(normalizeDocumentCategory('Annual statement')).toBe('Financial');
    expect(normalizeDocumentCategory('Bank records')).toBe('Financial');
    expect(normalizeDocumentCategory('Debt schedule')).toBe('Financial');
    expect(normalizeDocumentCategory('Bilan 2025')).toBe('Financial');
    expect(normalizeDocumentCategory('Receivables aging')).toBe('Financial');
    expect(normalizeDocumentCategory('Collateral pledge')).toBe('Collateral and Assets');
    expect(normalizeDocumentCategory('Asset deed')).toBe('Collateral and Assets');
    expect(normalizeDocumentCategory('Ownership title')).toBe('Collateral and Assets');
    expect(normalizeDocumentCategory('Equipment quote')).toBe('Collateral and Assets');
    expect(normalizeDocumentCategory('Valuation memo')).toBe('Valuation Reports');
    expect(normalizeDocumentCategory('Real estate appraisal')).toBe('Valuation Reports');
    expect(normalizeDocumentCategory('Insurance certificate')).toBe('Insurance');
    expect(normalizeDocumentCategory('Credit policy')).toBe('Insurance');
    expect(normalizeDocumentCategory('Guarantee letter')).toBe('Guarantee');
    expect(normalizeDocumentCategory('Due diligence pack')).toBe('Due Diligence');
    expect(normalizeDocumentCategory('Sources & Uses')).toBe('Financing Application');
    expect(normalizeDocumentCategory('Application cover')).toBe('Financing Application');
    expect(normalizeDocumentCategory('Financing summary')).toBe('Financing Application');
    expect(normalizeDocumentCategory('Loan request')).toBe('Financing Application');
    expect(normalizeDocumentCategory('Unrelated miscellaneous note')).toBe('Business and Legal');

    // normalizeDocumentStatus all branches
    expect(normalizeDocumentStatus({ status: 'uploaded', expiresAt: '2020-01-01T00:00:00Z' })).toBe('expired');
    expect(normalizeDocumentStatus({ status: 'uploaded', expiresAt: '2099-01-01T00:00:00Z' })).toBe('uploaded');
    expect(normalizeDocumentStatus({ status: 'uploaded', expiresAt: 'not-a-date' })).toBe('uploaded');
    expect(normalizeDocumentStatus({ status: 'expired' })).toBe('expired');
    expect(normalizeDocumentStatus({ status: 'missing' })).toBe('missing');
    expect(normalizeDocumentStatus({ status: 'additional_info_required' })).toBe('missing');
    expect(normalizeDocumentStatus({ status: 'rejected' })).toBe('missing');
    expect(normalizeDocumentStatus({ status: 'validated' })).toBe('accepted');
    expect(normalizeDocumentStatus({ status: 'accepted' })).toBe('accepted');
    expect(normalizeDocumentStatus({ status: 'under_review' })).toBe('awaiting_review');
    expect(normalizeDocumentStatus({ status: 'processing' })).toBe('awaiting_review');
    expect(normalizeDocumentStatus({ status: 'awaiting_review' })).toBe('awaiting_review');
    expect(normalizeDocumentStatus({ status: 'received' })).toBe('uploaded');
    expect(normalizeDocumentStatus({ status: 'uploaded' })).toBe('uploaded');
    expect(normalizeDocumentStatus({ status: 'custom_unknown' as never })).toBe('uploaded');

    // resolveDocumentChecklist: institution specificity, country mismatch, fallbacks, status precedence
    const instRule: DocumentRequirementRule = {
      id: 'rule-inst-ch',
      financingType: 'debt_loan',
      countryCode: 'CH',
      institutionOrgId: 'org-bank-1',
      title: 'Bank 1 Swiss Debt Rule',
      updatedAt: '2026-11-15T10:00:00Z',
      items: [
        { id: 'i1', label: 'Company', category: 'Company', required: true },
        { id: 'i2', label: 'Financial', category: 'Financial', required: true },
        { id: 'i3', label: 'App', category: 'Financing Application', required: true },
        { id: 'i4', label: 'Collateral', category: 'Collateral and Assets', required: false },
        { id: 'i5', label: 'Insurance', category: 'Insurance', required: false },
        { id: 'i6', label: 'Guarantee', category: 'Guarantee', required: false },
      ],
    };
    const otherInstRule: DocumentRequirementRule = {
      ...instRule,
      id: 'rule-inst-other',
      institutionOrgId: 'org-bank-other',
    };
    const frRule: DocumentRequirementRule = {
      ...instRule,
      id: 'rule-fr',
      institutionOrgId: undefined,
      countryCode: 'FR',
    };

    const mkDoc = (overrides: Partial<DocumentRecord>): DocumentRecord => ({
      id: 'doc-x',
      applicationId: 'APP-1',
      companyId: 'comp-1',
      organizationId: 'org-biz',
      filename: 'file.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 1024,
      category: 'Company',
      reportingPeriod: 'FY2025',
      currency: 'CHF',
      checksum: 'sha256-mock',
      isDuplicate: false,
      uploadedAt: '2026-10-01T00:00:00Z',
      uploadedBy: 'user-1',
      status: 'uploaded',
      extractedCandidates: [],
      ...overrides,
    });

    const docs: DocumentRecord[] = [
      mkDoc({ id: 'd1', category: 'Company', status: 'accepted', applicationId: 'GENERAL-VAULT' }),
      mkDoc({ id: 'd2', category: 'Financial', status: 'under_review', applicationId: 'OTHER', linkedRequestIds: ['APP-1'] }),
      mkDoc({ id: 'd3', category: 'Financing Application', status: 'uploaded', applicationId: 'APP-1' }),
      mkDoc({ id: 'd4', category: 'Collateral and Assets', status: 'expired', applicationId: 'APP-1' }),
      mkDoc({ id: 'd5', category: 'Insurance', status: 'missing', applicationId: 'APP-1' }),
      mkDoc({ id: 'd6', category: 'Guarantee', status: 'missing', applicationId: 'GENERAL-VAULT' }),
      mkDoc({ id: 'd7', category: 'Guarantee', status: 'accepted', applicationId: 'UNRELATED-APP' }),
    ];

    const resInst = resolveDocumentChecklist({
      rules: [otherInstRule, frRule, instRule, ...BASELINE_DOCUMENT_RULES],
      documents: docs,
      financingType: 'debt_loan',
      countryCode: 'CH',
      institutionOrgId: 'org-bank-1',
      applicationId: 'APP-1',
    });
    expect(resInst.rule.id).toBe('rule-inst-ch');
    expect(resInst.counts).toEqual({
      requiredTotal: 3,
      optionalTotal: 3,
      uploaded: 1,
      awaitingReview: 1,
      accepted: 1,
      missing: 2,
      expired: 1,
    });

    // Empty rules falls back to BASELINE_DOCUMENT_RULES; empty countryCode -> 'ALL'
    const resEmptyRules = resolveDocumentChecklist({
      rules: [],
      documents: [],
      financingType: 'factoring',
      countryCode: '',
    });
    expect(resEmptyRules.rule.financingType).toBe('factoring');

    // Unknown financingType falls back to debt_loan/ALL in sourceRules, and if absent, BASELINE_DOCUMENT_RULES[0]
    const resFallback1 = resolveDocumentChecklist({
      rules: BASELINE_DOCUMENT_RULES,
      documents: [],
      financingType: 'other',
      countryCode: 'CH',
    });
    expect(resFallback1.rule.id).toBe('rule-default-debt');

    const resFallback2 = resolveDocumentChecklist({
      rules: [frRule],
      documents: [],
      financingType: 'other',
      countryCode: 'US',
    });
    expect(resFallback2.rule.id).toBe(BASELINE_DOCUMENT_RULES[0].id);
  });
});

describe('src/data/expansionCountriesAndIndustries.ts & src/data/expansionRulesTaxesAndDirectories.ts', () => {
  it('exercises country-industry profiles, sector regulations, formation steps, and tax rules', () => {
    expect(INVESTMENT_OBJECTIVES.length).toBeGreaterThan(0);
    expect(EXPANSION_INDUSTRIES.length).toBe(10);
    expect(EXPANSION_COUNTRIES.length).toBe(12);
    expect(EXPANSION_REGIONS.length).toBeGreaterThan(0);
    expect(INVESTMENT_RULES.length).toBeGreaterThan(0);
    expect(REQUIRED_DOCUMENT_RULES.length).toBeGreaterThan(0);
    expect(TAX_CATEGORY_META.length).toBe(10);
    expect(INVESTMENT_INCENTIVES.length).toBeGreaterThan(0);
    expect(DIRECTORY_BANKS.length).toBeGreaterThan(0);
    expect(INVESTMENT_CONTACTS.length).toBeGreaterThan(0);
    expect(OFFICIAL_SOURCES_CATALOG.length).toBeGreaterThan(0);

    // Override hit
    const chHealth = getCountryIndustryProfile('CH', 'healthcare');
    expect(chHealth.ecosystemStrengthScore).toBe(95);
    expect(chHealth.majorClusters.length).toBeGreaterThan(0);

    // Non-override with strong cluster & commonlyRegulated true/false, plus without matching region
    const chTourism = getCountryIndustryProfile('CH', 'tourism');
    expect(chTourism.countryCode).toBe('CH');
    const frManufacturing = getCountryIndustryProfile('FR', 'manufacturing');
    expect(frManufacturing.countryCode).toBe('FR');
    const mtLogistics = getCountryIndustryProfile('MT', 'logistics');
    expect(mtLogistics.countryCode).toBe('MT');
    const mtTechnology = getCountryIndustryProfile('MT', 'technology');
    expect(mtTechnology.countryCode).toBe('MT');
    expect(mtTechnology.industryOverview).toContain('Standard corporate registration');
    const mtAutomotive = getCountryIndustryProfile('MT', 'automotive');
    expect(mtAutomotive.countryCode).toBe('MT');

    // Fallback when invalid country/industry passed
    const invalidProfile = getCountryIndustryProfile('XX' as DestinationCountryCode, 'unknown' as ExpansionIndustryId);
    expect(invalidProfile.id).toBe('ci-xx-unknown');

    // Sector regulations: exact seed match + dynamic fallback for all 10 industries + unknown country fallback
    expect(getSectorRegulationsFor('CH', 'healthcare').length).toBeGreaterThan(0);
    const allIndustries: ExpansionIndustryId[] = [
      'healthcare',
      'technology',
      'manufacturing',
      'renewable_energy',
      'agri_food',
      'logistics',
      'financial_services',
      'tourism',
      'construction',
      'automotive',
    ];
    for (const ind of allIndustries) {
      const regs = getSectorRegulationsFor('MT', ind);
      expect(regs.length).toBeGreaterThan(0);
    }
    expect(getSectorRegulationsFor('XX' as DestinationCountryCode, 'technology').length).toBe(1);

    // Formation steps: all 12 countries + branch structures for CH/FR/NL + fallback structure
    for (const country of EXPANSION_COUNTRIES) {
      const defaultSteps = getFormationStepsForCountryAndStructure(country.code);
      expect(defaultSteps).toHaveLength(10);

      const branchStruct = country.legalStructures.find((s) => s.id.includes('branch'));
      if (branchStruct) {
        const branchSteps = getFormationStepsForCountryAndStructure(country.code, branchStruct.id);
        expect(branchSteps).toHaveLength(10);
      }

      const fallbackStructSteps = getFormationStepsForCountryAndStructure(country.code, 'nonexistent-structure');
      expect(fallbackStructSteps).toHaveLength(10);

      // Tax rules for all 12 countries (including US sales tax branch)
      const taxes = getTaxRulesForCountry(country.code);
      expect(taxes).toHaveLength(10);
    }
    expect(
      getFormationStepsForCountryAndStructure('CH', 'ch_branch').find((s) => s.stepOrder === 6)?.title
    ).toContain('parent-company');
    expect(() => getFormationStepsForCountryAndStructure('XX' as DestinationCountryCode)).toThrow();
    expect(() => getTaxRulesForCountry('XX' as DestinationCountryCode)).toThrow();
  });
});

describe('src/data/extendedSeedRecords.ts, guarantees seeds, homeImages, sectorBenchmarks, seedData, solutionsSupportData', () => {
  it('validates extended seed builders, guarantee seeds, seedData, homeImages, and sector benchmarks', () => {
    expect(EXTENDED_CURRENCIES.length).toBeGreaterThan(0);
    expect(EXTENDED_JURISDICTIONS.length).toBeGreaterThan(0);
    expect(EXTENDED_USERS.length).toBeGreaterThan(0);
    expect(EXTENDED_ORGANIZATIONS.length).toBeGreaterThan(0);
    expect(EXTENDED_MEMBERSHIPS.length).toBeGreaterThan(0);
    expect(EXTENDED_COLLABORATORS.length).toBeGreaterThan(0);
    expect(EXTENDED_CLASSIFICATION_RULES.length).toBeGreaterThan(0);
    expect(EXTENDED_FINANCIAL_YEARS.length).toBeGreaterThan(0);
    expect(EXTENDED_STRATEGIC_DIAGNOSTICS.length).toBeGreaterThan(0);
    expect(EXTENDED_BUSINESS_PLANS.length).toBeGreaterThan(0);
    expect(EXTENDED_APPLICATIONS.length).toBeGreaterThan(0);
    expect(EXTENDED_PARTICIPATIONS.length).toBeGreaterThan(0);
    expect(EXTENDED_BUREAU_REPORTS.length).toBeGreaterThan(0);
    expect(EXTENDED_METRICS.length).toBeGreaterThan(0);
    expect(EXTENDED_ALERTS.length).toBeGreaterThan(0);

    const { companies, history } = buildExtendedCompanies();
    expect(companies).toHaveLength(3);
    expect(history).toHaveLength(3);

    const profiles = createDefaultRiskProfiles();
    expect(buildInitialRiskEvaluations(companies, profiles)).toHaveLength(4);
    expect(buildInitialRiskEvaluations([], profiles)).toEqual([]);

    // Guarantees catalogue & demo seeds
    expect(GUARANTEE_COUNTRIES).toHaveLength(12);
    expect(Object.keys(DEFAULT_SWISS_CANTON_MAP).length).toBeGreaterThan(20);
    expect(GUARANTEE_REGIONS.length).toBeGreaterThan(0);
    expect(DEFAULT_GUARANTEE_CONFIG.staleThresholdDays).toBeGreaterThan(0);
    expect(OFFICIAL_EXPORT_RISK_REFERENCES).toHaveLength(9);
    expect(BUSINESS_INSURANCE_CATEGORIES.length).toBeGreaterThan(0);
    expect(TRADE_INSTRUMENT_EXPLAINER.length).toBeGreaterThan(0);
    expect(createCatalogueInstitutions().length).toBeGreaterThan(20);
    expect(createCatalogueProgrammes().length).toBeGreaterThan(20);
    expect(createCatalogueInsuranceProviders().length).toBeGreaterThan(0);

    const demoGuarantees = createGuaranteesDemoSeed();
    expect(demoGuarantees.programmes.length).toBeGreaterThan(0);
    expect(demoGuarantees.programmeVersions.length).toBe(demoGuarantees.programmes.length);
    expect(demoGuarantees.insuranceProducts.length).toBeGreaterThan(0);

    // Seed database
    const seedDb = createInitialSeedDatabase();
    expect(seedDb.applications.length).toBeGreaterThan(0);
    expect(seedDb.organizations.length).toBeGreaterThan(0);

    // Home images
    expect(HOME_IMAGES['hero-1'].src).toContain('.jpg');
    expect(GOAL_TO_HERO_KEY['find-financing']).toBe('hero-1');

    // Sector benchmarks
    expect(ILLUSTRATIVE_SECTOR_BENCHMARKS).toHaveLength(5);
    expect(findSectorBenchmarkCohort(undefined).id).toBe('Construction SME');
    expect(findSectorBenchmarkCohort(null).id).toBe('Construction SME');
    expect(findSectorBenchmarkCohort('Manufacturing SME').id).toBe('Manufacturing SME');
    expect(findSectorBenchmarkCohort('Precision Industrial Clean Tech').id).toBe('Manufacturing SME');
    expect(findSectorBenchmarkCohort('Digital Software SaaS').id).toBe('Technology Growth');
    expect(findSectorBenchmarkCohort('Global Logistics & Retail').id).toBe('Trade & Wholesale SME');
    expect(findSectorBenchmarkCohort('Healthcare Consulting Services').id).toBe('Services & Consulting SME');
    expect(findSectorBenchmarkCohort('Niche Aerospace Craft').id).toBe('Construction SME');
  });

  it('validates solutionsSupportData helpers and sessionStorage persistence + error resilience', () => {
    expect(SUPPORTED_12_COUNTRIES).toHaveLength(12);
    expect(SUPPORTED_12_COUNTRY_VERIFIED_CODES.has('CH')).toBe(true);
    expect(Object.keys(FINANCIAL_GLOSSARY).length).toBeGreaterThan(0);
    expect(SOLUTIONS_LIST.length).toBeGreaterThan(0);
    expect(Object.keys(SOLUTIONS_BY_ID).length).toBe(SOLUTIONS_LIST.length);
    expect(PUBLIC_7_GOALS).toHaveLength(7);
    expect(BUSINESS_NEEDS.length).toBeGreaterThan(0);
    expect(PROVIDERS_SEED.length).toBeGreaterThan(0);
    expect(BROWSE_TOPIC_BUCKETS.length).toBeGreaterThan(0);

    expect(getCountryVerificationBadge('CH')).toBe('verified');
    expect(getCountryVerificationBadge('DK')).toBe('requires_confirmation');

    const nonpaymentNeed = BUSINESS_NEEDS.find((n) => n.id === 'protect-from-nonpayment')!;
    expect(getRecommendedSolutionsForNeed(nonpaymentNeed, 'same-country').recommended.map((s) => s.id)).toEqual([
      'trade-credit-insurance',
      'domestic-credit-insurance',
    ]);
    expect(getRecommendedSolutionsForNeed(nonpaymentNeed, 'abroad').recommended.map((s) => s.id)).toEqual([
      'trade-credit-insurance',
      'export-credit-insurance',
    ]);
    expect(getRecommendedSolutionsForNeed(nonpaymentNeed, 'not-sure').recommended).toHaveLength(3);
    const otherNeed = BUSINESS_NEEDS.find((n) => n.id !== 'protect-from-nonpayment')!;
    expect(getRecommendedSolutionsForNeed(otherNeed).recommended.length).toBeGreaterThan(0);

    expect(getProviderTypeCategory('Government export agency / private insurer')).toBe('Government export agency');
    expect(getProviderTypeCategory('Government export agency')).toBe('Government export agency');
    expect(getProviderTypeCategory('Private credit insurer')).toBe('Private insurer');
    expect(getProviderTypeCategory('Mutual guarantee fund')).toBe('Other');

    expect(getCountryDisplayName('GLOBAL', 'en')).toBe('International (GLOBAL)');
    expect(getCountryDisplayName('GLOBAL', 'fr')).toBe('International (GLOBAL)');
    expect(getCountryDisplayName('OTHER', 'en')).toBe('Other country');
    expect(getCountryDisplayName('OTHER', 'fr')).toBe('Autre pays');
    expect(getCountryDisplayName('CH')).toBe('Switzerland');
    expect(getCountryDisplayName('CH', 'fr')).toBe('Suisse');
    expect(getCountryDisplayName('ZZ', 'en')).toBe('ZZ');

    // sessionStorage normal path
    sessionStorage.clear();
    expect(getSavedSessionCountry()).toBe('');
    saveSessionCountry('CH');
    expect(getSavedSessionCountry()).toBe('CH');
    saveSessionCountry('');
    expect(getSavedSessionCountry()).toBe('');

    expect(getSavedCustomerLocation()).toBe('');
    saveSessionCustomerLocation('abroad');
    expect(getSavedCustomerLocation()).toBe('abroad');
    saveSessionCustomerLocation('');
    expect(getSavedCustomerLocation()).toBe('');

    // sessionStorage error catch branches
    const getSpy = vi.spyOn(sessionStorage, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const setSpy = vi.spyOn(sessionStorage, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    expect(getSavedSessionCountry()).toBe('');
    expect(getSavedCustomerLocation()).toBe('');
    expect(() => saveSessionCountry('FR')).not.toThrow();
    expect(() => saveSessionCustomerLocation('same-country')).not.toThrow();
    getSpy.mockRestore();
    setSpy.mockRestore();
  });
});

// ============================================================================
// 3. I18N MODULE
// ============================================================================
describe('src/i18n/portalCopy.ts', () => {
  it('translates roles, breadcrumb segments, document categories, and statuses in EN and FR', () => {
    expect(PORTAL_CHROME_COPY.en.activeWorkspace).toBe('Active workspace');
    expect(PORTAL_CHROME_COPY.fr.activeWorkspace).toBe('Espace actif');
    expect(INSTITUTION_TYPE_LABELS_FR.commercial_bank).toBe('Banque commerciale');
    expect(COMPANY_SIZE_LABELS_FR.mid_cap).toBe('ETI');
    expect(DOCUMENT_CATEGORY_LABELS_FR.Financial).toBe('Financier');
    expect(CANONICAL_STATUS_LABELS_FR.accepted).toBe('Accepté');

    expect(translateRoleLabel('credit_analyst', 'en')).toBe('credit analyst');
    expect(translateRoleLabel('credit_analyst', 'fr')).toBe('analyste crédit');
    expect(translateRoleLabel('custom_observer', 'fr')).toBe('custom observer');

    expect(translateBreadcrumbSegment('financing-requests', 'en')).toBe('Financing Requests');
    expect(translateBreadcrumbSegment('financing-requests', 'fr')).toBe('Demandes de financement');
    expect(translateBreadcrumbSegment('custom-segment', 'fr')).toBe('Custom Segment');

    expect(translateDocCategory('Financial', 'en')).toBe('Financial');
    expect(translateDocCategory('Financial', 'fr')).toBe('Financier');
    expect(translateDocCategory('Unmapped Category', 'fr')).toBe('Unmapped Category');

    expect(translateCanonicalDocStatus('accepted', 'en')).toBe('accepted');
    expect(translateCanonicalDocStatus('accepted', 'fr')).toBe('Accepté');
    expect(translateCanonicalDocStatus('custom_status', 'fr')).toBe('custom_status');
  });
});

// ============================================================================
// 4. HOOK: src/hooks/useGuaranteesCatalogue.ts
// ============================================================================
describe('src/hooks/useGuaranteesCatalogue.ts', () => {
  const mockPayload: GuaranteesCataloguePayload = {
    countries: [],
    regions: [],
    institutions: [],
    programmes: [],
    rules: [],
    documents: [],
    banks: [],
    versions: [],
    statusHistory: [],
    insuranceProviders: [],
    insuranceProducts: [],
    exportRiskReferences: [],
    businessInsuranceCategories: [],
    tradeExplainer: [],
    config: DEFAULT_GUARANTEE_CONFIG,
  };

  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('loads catalogue successfully, toggles includeDemo & compareIds, and supports refreshCatalogue()', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockPayload,
    });
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useGuaranteesCatalogue());
    expect(result.current.loading).toBe(true);
    expect(result.current.includeDemo).toBe(true);

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.catalogue).toEqual(mockPayload);
    expect(result.current.error).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith('/api/guarantees/catalogue?includeDemo=true');

    // Toggle includeDemo -> refetches with includeDemo=false and persists
    act(() => {
      result.current.setIncludeDemo(false);
    });
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith('/api/guarantees/catalogue?includeDemo=false')
    );
    expect(localStorage.getItem('guarantees_include_demo_v1')).toBe('false');

    // Compare toggles up to 4 max, rejects 5th, removes existing, clears all
    act(() => {
      expect(result.current.toggleCompare('p1')).toEqual({ ok: true });
    });
    act(() => {
      expect(result.current.toggleCompare('p2')).toEqual({ ok: true });
    });
    act(() => {
      expect(result.current.toggleCompare('p3')).toEqual({ ok: true });
    });
    act(() => {
      expect(result.current.toggleCompare('p4')).toEqual({ ok: true });
    });
    act(() => {
      const fifth = result.current.toggleCompare('p5');
      expect(fifth.ok).toBe(false);
      expect(fifth.reason).toContain('Maximum of 4');
    });
    act(() => {
      expect(result.current.toggleCompare('p2')).toEqual({ ok: true });
    });
    expect(result.current.compareIds).toEqual(['p1', 'p3', 'p4']);

    act(() => {
      result.current.clearCompare();
    });
    expect(result.current.compareIds).toEqual([]);

    // Manual refreshCatalogue()
    const beforeCalls = fetchMock.mock.calls.length;
    await act(async () => {
      await result.current.refreshCatalogue();
    });
    expect(fetchMock.mock.calls.length).toBe(beforeCalls + 1);
  });

  it('handles HTTP error, network Error, non-Error rejection, and localStorage edge cases', async () => {
    // Saved includeDemo='false' and 5 compareIds (truncated to 4)
    localStorage.setItem('guarantees_include_demo_v1', 'false');
    localStorage.setItem('guarantees_compare_ids_v1', JSON.stringify(['a', 'b', 'c', 'd', 'e']));

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, json: async () => ({}) })
      .mockRejectedValueOnce(new Error('Network offline'))
      .mockRejectedValueOnce('raw-string-error');
    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useGuaranteesCatalogue());
    expect(result.current.includeDemo).toBe(false);
    expect(result.current.compareIds).toEqual(['a', 'b', 'c', 'd']);

    // HTTP error
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('Unable to load guarantees catalogue');

    // Network Error
    await act(async () => {
      await result.current.refreshCatalogue();
    });
    expect(result.current.error).toBe('Network offline');

    // Non-Error rejection
    await act(async () => {
      await result.current.refreshCatalogue();
    });
    expect(result.current.error).toBe('Unable to load guarantees catalogue');

    // Non-array JSON in localStorage -> []
    localStorage.setItem('guarantees_compare_ids_v1', JSON.stringify({ nope: true }));
    const fetchOk = vi.fn().mockResolvedValue({ ok: true, json: async () => mockPayload });
    vi.stubGlobal('fetch', fetchOk);

    const { result: resNonArr } = renderHook(() => useGuaranteesCatalogue());
    expect(resNonArr.current.compareIds).toEqual([]);
    await waitFor(() => expect(resNonArr.current.loading).toBe(false));

    // Corrupt JSON in localStorage -> []
    localStorage.setItem('guarantees_compare_ids_v1', '{invalid-json');
    const { result: resCorrupt } = renderHook(() => useGuaranteesCatalogue());
    expect(resCorrupt.current.compareIds).toEqual([]);
    await waitFor(() => expect(resCorrupt.current.loading).toBe(false));

    // Throwing storage on getItem / setItem
    const getSpy = vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
      throw new Error('storage disabled');
    });
    const setSpy = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded');
    });

    const { result: resStorageErr } = renderHook(() => useGuaranteesCatalogue());
    expect(resStorageErr.current.includeDemo).toBe(true);
    expect(resStorageErr.current.compareIds).toEqual([]);
    await waitFor(() => expect(resStorageErr.current.loading).toBe(false));

    act(() => {
      resStorageErr.current.setIncludeDemo(false);
      resStorageErr.current.setCompareIds(['x1']);
    });
    await waitFor(() => expect(resStorageErr.current.loading).toBe(false));
    expect(resStorageErr.current.includeDemo).toBe(false);
    expect(resStorageErr.current.compareIds).toEqual(['x1']);

    getSpy.mockRestore();
    setSpy.mockRestore();
  });
});

// ============================================================================
// 5. SERVER ADAPTER: server/gemini.ts
// ============================================================================
describe('server/gemini.ts', () => {
  const originalKey = process.env.GEMINI_API_KEY;

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
    vi.resetModules();
    vi.doUnmock('@google/genai');
  });

  it('throws clear configuration error when GEMINI_API_KEY is missing', async () => {
    delete process.env.GEMINI_API_KEY;
    vi.resetModules();
    const { extractFinancialCandidatesWithGemini } = await import('../../server/gemini.ts');

    await expect(
      extractFinancialCandidatesWithGemini({
        filename: 'report.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from('%PDF-1.4'),
        defaultCurrency: 'CHF',
        defaultPeriod: 'FY2025',
      })
    ).rejects.toThrow(/GEMINI_API_KEY is not configured/i);
  });

  it('extracts JSON candidates with mocked @google/genai across spreadsheets, PDFs, clamping, nullables, and errors', async () => {
    process.env.GEMINI_API_KEY = 'test-secret-key-000';
    const generateContentMock = vi.fn();
    const ctorSpy = vi.fn();

    vi.resetModules();
    vi.doMock('@google/genai', () => ({
      Type: {
        OBJECT: 'OBJECT',
        ARRAY: 'ARRAY',
        STRING: 'STRING',
        NUMBER: 'NUMBER',
        BOOLEAN: 'BOOLEAN',
      },
      GoogleGenAI: class MockGoogleGenAI {
        models = { generateContent: generateContentMock };
        constructor(opts: unknown) {
          ctorSpy(opts);
        }
      },
    }));

    const { extractFinancialCandidatesWithGemini } = await import('../../server/gemini.ts');

    // 1. Multi-sheet XLSX with null/empty cells and an empty second sheet
    const xlsxBuf = makeWorkbookBuffer({
      Income: [
        ['Revenue', 2400000, '', null, undefined],
        ['', null],
        ['Net Result', 310000, 'CHF'],
      ],
      EmptySheet: [],
    });

    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({
        balanceSheetCheckNote: 'Assets equal Liabilities + Equity.',
        candidates: [
          {
            fieldKey: 'revenue',
            label: 'Total Revenue',
            valueNumber: 2400000,
            valueText: null,
            currency: 'CHF',
            reportingPeriod: 'FY2025',
            sourceLocation: 'Income!B1',
            confidence: 1.4, // clamped to 1
            needsReview: false,
          },
          {
            fieldKey: 'legalName',
            label: 'Company Name',
            valueNumber: null,
            valueText: 'Alpine AG',
            currency: null,
            reportingPeriod: null,
            sourceLocation: 'Income!A1',
            confidence: -0.2, // clamped to 0
            needsReview: false,
          },
          {
            fieldKey: '',
            label: '',
            valueNumber: null,
            valueText: null,
            sourceLocation: '',
            confidence: undefined,
            needsReview: true,
          },
        ],
      }),
    });

    const resXlsx = await extractFinancialCandidatesWithGemini({
      filename: 'financials.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: xlsxBuf,
      defaultCurrency: 'CHF',
      defaultPeriod: 'FY2025',
    });

    expect(ctorSpy).toHaveBeenCalledWith({
      apiKey: 'test-secret-key-000',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    expect(resXlsx.modelUsed).toBe('gemini-4-hydrogen');
    expect(resXlsx.balanceSheetCheckNote).toBe('Assets equal Liabilities + Equity.');
    expect(resXlsx.candidates).toHaveLength(3);
    expect(resXlsx.candidates[0]).toMatchObject({
      fieldKey: 'revenue',
      value: 2400000,
      confidence: 1,
      reviewStatus: 'pending_review',
    });
    expect(resXlsx.candidates[1]).toMatchObject({
      fieldKey: 'legalName',
      value: 'Alpine AG',
      confidence: 0,
      reportingPeriod: 'FY2025',
      reviewStatus: 'pending_review',
    });
    expect(resXlsx.candidates[2]).toMatchObject({
      fieldKey: 'other',
      label: 'Extracted Item',
      value: null,
      currency: null,
      sourceLocation: 'Document body',
      confidence: 0.5,
      reviewStatus: 'needs_review',
    });

    // 2. Empty spreadsheet -> 'Empty spreadsheet' prompt branch + undefined response.text fallback
    const emptyXlsx = makeWorkbookBuffer({ Blank: [] });
    generateContentMock.mockResolvedValueOnce({ text: undefined });
    const resEmpty = await extractFinancialCandidatesWithGemini({
      filename: 'empty.csv',
      mimeType: 'text/csv',
      buffer: emptyXlsx,
      defaultCurrency: 'EUR',
      defaultPeriod: 'FY2025',
    });
    expect(resEmpty.candidates).toEqual([]);
    expect(resEmpty.balanceSheetCheckNote).toContain('No balance sheet totals detected');
    expect(generateContentMock.mock.calls[1][0].contents).toContain('Empty spreadsheet');

    // 3. Binary PDF with empty mimeType (falls back to 'application/pdf')
    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({ balanceSheetCheckNote: '', candidates: [] }),
    });
    const resPdf = await extractFinancialCandidatesWithGemini({
      filename: 'annual-report.pdf',
      mimeType: '',
      buffer: Buffer.from('%PDF-test'),
      defaultCurrency: 'EUR',
      defaultPeriod: 'FY2025',
    });
    expect(resPdf.candidates).toEqual([]);
    expect(generateContentMock.mock.calls[2][0].contents.parts[0].inlineData.mimeType).toBe(
      'application/pdf'
    );

    // 4. Invalid JSON returned by Gemini -> throws SyntaxError
    generateContentMock.mockResolvedValueOnce({ text: '{not-valid-json' });
    await expect(
      extractFinancialCandidatesWithGemini({
        filename: 'bad.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from('pdf'),
        defaultCurrency: 'CHF',
        defaultPeriod: 'FY2025',
      })
    ).rejects.toThrow(SyntaxError);

    // 5. Thrown API error propagates cleanly
    generateContentMock.mockRejectedValueOnce(new Error('Gemini quota exceeded'));
    await expect(
      extractFinancialCandidatesWithGemini({
        filename: 'fail.pdf',
        mimeType: 'application/pdf',
        buffer: Buffer.from('pdf'),
        defaultCurrency: 'CHF',
        defaultPeriod: 'FY2025',
      })
    ).rejects.toThrow('Gemini quota exceeded');
  });

  it('runs deterministic spreadsheet fallback across PDF notice, multi-sheet, non-numeric, and empty workbooks', async () => {
    vi.resetModules();
    const { extractStructuredFallbackFromSpreadsheet } = await import('../../server/gemini.ts');

    // Non-tabular PDF -> manual entry notice
    const pdfRes = extractStructuredFallbackFromSpreadsheet({
      filename: 'audited-accounts.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4'),
      defaultCurrency: 'CHF',
      defaultPeriod: 'FY2025',
    });
    expect(pdfRes.modelUsed).toBe('manual-entry-required');
    expect(pdfRes.candidates).toEqual([]);
    expect(pdfRes.balanceSheetCheckNote).toContain('GEMINI_API_KEY');

    // Multi-sheet XLSX (3 sheets -> slices to first 2), mixed row types
    const multiBuf = makeWorkbookBuffer({
      Sheet1: [
        ['OnlyOneColumn'],
        ['', 12345],
        [null, 999],
        ['Unmatched Header', 'Text Only Column'],
        ['Total Revenue', 2400000, 'CHF', 'FY2025'],
        ['EBITDA', '1,250,000', 'EUR', '2024'],
        ['Cash & Equivalents', 'Pending verification'],
        ['Custom Metric Row', 42000],
      ],
      Sheet2: [
        ['Total Assets', 5100000],
      ],
      Sheet3Ignored: [
        ['Revenue', 9999999],
      ],
    });

    const parsed = extractStructuredFallbackFromSpreadsheet({
      filename: 'accounts.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: multiBuf,
      defaultCurrency: '',
      defaultPeriod: '',
    });

    expect(parsed.modelUsed).toBe('deterministic-spreadsheet-parser');
    expect(parsed.candidates).toHaveLength(5);
    expect(parsed.balanceSheetCheckNote).toContain('Parsed 5 numeric rows');

    expect(parsed.candidates[0]).toMatchObject({
      fieldKey: 'revenue',
      value: 2400000,
      currency: 'CHF',
      reportingPeriod: 'FY2025',
      confidence: 0.85,
      reviewStatus: 'pending_review',
    });
    expect(parsed.candidates[1]).toMatchObject({
      fieldKey: 'ebitda',
      value: 1250000,
      currency: 'EUR',
      reportingPeriod: '2024',
      confidence: 0.85,
    });
    expect(parsed.candidates[2]).toMatchObject({
      fieldKey: 'cashAndEquivalents',
      value: null,
      currency: null,
      reportingPeriod: null,
      confidence: 0.55,
      reviewStatus: 'needs_review',
    });
    expect(parsed.candidates[3]).toMatchObject({
      fieldKey: 'other',
      value: 42000,
      confidence: 0.55,
      reviewStatus: 'pending_review',
    });
    expect(parsed.candidates[4]).toMatchObject({
      fieldKey: 'totalAssets',
      sourceLocation: 'Sheet2!Row 1',
    });

    // Empty / non-numeric CSV -> no standard rows detected
    const emptyCsvRes = extractStructuredFallbackFromSpreadsheet({
      filename: 'notes.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('HeaderA,HeaderB\nAlpha,Beta\n'),
      defaultCurrency: 'USD',
      defaultPeriod: 'FY2025',
    });
    expect(emptyCsvRes.candidates).toEqual([]);
    expect(emptyCsvRes.balanceSheetCheckNote).toContain('No standard financial rows were auto-detected');

    // Trigger MIME detection without tabular extension
    const mimeTabular = extractStructuredFallbackFromSpreadsheet({
      filename: 'upload.bin',
      mimeType: 'text/csv',
      buffer: Buffer.from('Revenue,1000\n'),
      defaultCurrency: 'CHF',
      defaultPeriod: 'FY2025',
    });
    expect(mimeTabular.candidates).toHaveLength(1);
  });
});

// ============================================================================
// 6. SERVER ADAPTER: server/store.ts (fully isolated in os.tmpdir())
// ============================================================================
describe('server/store.ts', () => {
  let tmpDir: string;

  afterEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
    vi.doUnmock('../../src/data/seedData.ts');
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('seeds cleanly when no snapshot exists, caches reads, saves mutations, resets, and survives write failures', async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gbfp-store-fresh-'));
    const cwdSpy = vi.spyOn(process, 'cwd').mockReturnValue(tmpDir);

    vi.resetModules();
    const { demoStore } = await import('../../server/store.ts');

    const first = demoStore.getDatabase();
    expect(first.applications.length).toBeGreaterThan(0);
    expect(fs.existsSync(path.join(tmpDir, '.demo-db.json'))).toBe(true);

    // Second call hits in-memory cache
    const second = demoStore.getDatabase();
    expect(second).toBe(first);

    // saveDatabase persists updated state
    const mutated: DemoDatabase = { ...first, auditLogs: [] };
    demoStore.saveDatabase(mutated);
    expect(demoStore.getDatabase().auditLogs).toEqual([]);
    const onDisk = JSON.parse(fs.readFileSync(path.join(tmpDir, '.demo-db.json'), 'utf-8')) as DemoDatabase;
    expect(onDisk.auditLogs).toEqual([]);

    // resetToSeed restores initial seed
    const reset = demoStore.resetToSeed();
    expect(reset.auditLogs.length).toBeGreaterThan(0);

    // Write failure catch resilience
    const writeSpy = vi.spyOn(fs, 'writeFileSync').mockImplementation(() => {
      throw new Error('EROFS: read-only file system');
    });
    expect(() => demoStore.saveDatabase(mutated)).not.toThrow();
    expect(demoStore.getDatabase()).toBe(mutated);
    writeSpy.mockRestore();
    cwdSpy.mockRestore();
  });

  it('loads valid snapshot, backfills missing arrays/configs/org tiers, and handles corrupt or invalid snapshots', async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gbfp-store-snap-'));
    const dbFile = path.join(tmpDir, '.demo-db.json');
    vi.spyOn(process, 'cwd').mockReturnValue(tmpDir);

    // 1. Partial snapshot missing arrays, expansionOverrides, expansionWeightsConfig, guaranteeConfig,
    //    and users/orgs exercising every default & explicit branch
    const baseSeed = createInitialSeedDatabase();
    const partialSnapshot = {
      applications: baseSeed.applications,
      users: [
        { ...baseSeed.users[0], aiCalibrationCompletedAt: undefined },
        { ...baseSeed.users[1], aiCalibrationCompletedAt: '2026-10-10T10:00:00.000Z' },
      ],
      organizations: [
        { ...baseSeed.organizations[0], accountType: 'business', isDemo: undefined, planTier: undefined, aiSpreadingCreditsRemaining: undefined },
        { ...baseSeed.organizations[0], id: 'org-p', accountType: 'partner', isDemo: undefined, planTier: undefined, aiSpreadingCreditsRemaining: undefined },
        { ...baseSeed.organizations[0], id: 'org-l', accountType: 'lender', isDemo: undefined, planTier: undefined, aiSpreadingCreditsRemaining: undefined },
        { ...baseSeed.organizations[0], id: 'org-i', accountType: 'investor', isDemo: undefined, planTier: undefined, aiSpreadingCreditsRemaining: undefined },
        { ...baseSeed.organizations[0], id: 'org-explicit', accountType: 'business', isDemo: false, planTier: 'pro_plus', aiSpreadingCreditsRemaining: 77 },
      ],
      offers: [{ id: 'existing-offer' }],
      expansionOverrides: 'invalid-non-object',
    };
    fs.writeFileSync(dbFile, JSON.stringify(partialSnapshot), 'utf-8');

    vi.resetModules();
    const mod1 = await import('../../server/store.ts');
    const loaded = mod1.demoStore.getDatabase();

    expect(loaded.offers).toHaveLength(1);
    expect(Array.isArray(loaded.supportTickets)).toBe(true);
    expect(loaded.expansionOverrides).toBeTypeOf('object');
    expect(loaded.expansionWeightsConfig).toBeDefined();
    expect(loaded.guaranteeConfig).toBeDefined();
    expect(loaded.users[0].aiCalibrationCompletedAt).toBe('2026-11-01T09:00:00.000Z');
    expect(loaded.users[1].aiCalibrationCompletedAt).toBe('2026-10-10T10:00:00.000Z');
    expect(loaded.organizations[0].planTier).toBe('free_core');
    expect(loaded.organizations[1].planTier).toBe('partner_practice_10');
    expect(loaded.organizations[2].planTier).toBe('institution_saas');
    expect(loaded.organizations[2].aiSpreadingCreditsRemaining).toBe(25);
    expect(loaded.organizations[3].planTier).toBe('investor_discovery');
    expect(loaded.organizations[4]).toMatchObject({
      isDemo: false,
      planTier: 'pro_plus',
      aiSpreadingCreditsRemaining: 77,
    });

    // 2. Snapshot WITH expansionOverrides / expansionWeightsConfig / guaranteeConfig already valid
    const completeSnapshot = {
      ...baseSeed,
      expansionOverrides: { custom: true },
    };
    fs.writeFileSync(dbFile, JSON.stringify(completeSnapshot), 'utf-8');
    vi.resetModules();
    const mod2 = await import('../../server/store.ts');
    expect(mod2.demoStore.getDatabase().expansionOverrides).toEqual({ custom: true });

    // 3. Corrupt JSON falls back cleanly to seed
    fs.writeFileSync(dbFile, '{corrupt json!!!', 'utf-8');
    vi.resetModules();
    const mod3 = await import('../../server/store.ts');
    expect(mod3.demoStore.getDatabase().applications.length).toBeGreaterThan(0);

    // 4. Valid JSON missing applications/organizations arrays falls back to seed
    fs.writeFileSync(dbFile, JSON.stringify({ notValid: true }), 'utf-8');
    vi.resetModules();
    const mod4 = await import('../../server/store.ts');
    expect(mod4.demoStore.getDatabase().applications.length).toBeGreaterThan(0);
  });

  it('exercises pre-populated seed user/org fields during initial seed and resetToSeed', async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gbfp-store-mockseed-'));
    vi.spyOn(process, 'cwd').mockReturnValue(tmpDir);

    const realSeed = createInitialSeedDatabase();
    vi.resetModules();
    vi.doMock('../../src/data/seedData.ts', () => ({
      createInitialSeedDatabase: () => ({
        ...realSeed,
        users: [
          { ...realSeed.users[0], aiCalibrationCompletedAt: undefined },
          { ...realSeed.users[1], aiCalibrationCompletedAt: '2026-09-01T00:00:00.000Z' },
        ],
        organizations: [
          { ...realSeed.organizations[0], accountType: 'business', isDemo: undefined, planTier: undefined, aiSpreadingCreditsRemaining: undefined },
          { ...realSeed.organizations[0], id: 'o-partner', accountType: 'partner', isDemo: undefined, planTier: undefined, aiSpreadingCreditsRemaining: undefined },
          { ...realSeed.organizations[0], id: 'o-lender', accountType: 'lender', isDemo: undefined, planTier: undefined, aiSpreadingCreditsRemaining: undefined },
          { ...realSeed.organizations[0], id: 'o-investor', accountType: 'investor', isDemo: undefined, planTier: undefined, aiSpreadingCreditsRemaining: undefined },
          { ...realSeed.organizations[0], id: 'o-custom', accountType: 'lender', isDemo: false, planTier: 'enterprise', aiSpreadingCreditsRemaining: 50 },
        ],
      }),
    }));

    const { demoStore } = await import('../../server/store.ts');
    const seeded = demoStore.getDatabase();
    expect(seeded.users[1].aiCalibrationCompletedAt).toBe('2026-09-01T00:00:00.000Z');
    expect(seeded.organizations[4].planTier).toBe('enterprise');
    expect(seeded.organizations[4].aiSpreadingCreditsRemaining).toBe(50);

    const reset = demoStore.resetToSeed();
    expect(reset.users[0].aiCalibrationCompletedAt).toBe('2026-11-01T09:00:00.000Z');
    expect(reset.organizations[4].isDemo).toBe(false);

    // Partial snapshot when seedFallback.expansionOverrides is also undefined -> falls back to {}
    const dbFile = path.join(tmpDir, '.demo-db.json');
    fs.writeFileSync(
      dbFile,
      JSON.stringify({
        applications: realSeed.applications,
        users: realSeed.users,
        organizations: realSeed.organizations,
      }),
      'utf-8'
    );
    vi.resetModules();
    vi.doMock('../../src/data/seedData.ts', () => ({
      createInitialSeedDatabase: () => ({
        ...realSeed,
        expansionOverrides: undefined,
      }),
    }));
    const { demoStore: storeNoOverrides } = await import('../../server/store.ts');
    expect(storeNoOverrides.getDatabase().expansionOverrides).toEqual({});
  });
});
