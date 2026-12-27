import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { LanguageProvider } from '../../src/context/LanguageContext.tsx';
import * as WorkspaceContextModule from '../../src/context/WorkspaceContext.tsx';
import type { DemoSession, WorkspacePayload } from '../../src/context/WorkspaceContext.tsx';
import { WorkflowCurrencyProvider } from '../../src/context/WorkflowCurrencyContext.tsx';
import { GuideProvider } from '../../src/components/guide/GuideContext.tsx';
import * as GuaranteesCatalogueHookModule from '../../src/hooks/useGuaranteesCatalogue.ts';
import type {
  EnrichedGuaranteeProgramme,
  GuaranteesCataloguePayload,
} from '../../src/hooks/useGuaranteesCatalogue.ts';
import type {
  BankGuaranteeReview,
  EligibilityAssessment,
  GuaranteeApplication,
  GuaranteeApplicationDocument,
  GuaranteeApplicationEvent,
  GuaranteeApplicationManualStatus,
  InsuranceProduct,
} from '../../src/types/guarantees.ts';
import type {
  Company,
  DocumentRecord,
  FinancialYearRecord,
  Organization,
  OrganizationMembership,
  User,
} from '../../src/types/domain.ts';

// All 11 Target Pages
import { BusinessInsuranceDirectoryPage } from '../../src/pages/guarantees/BusinessInsuranceDirectoryPage.tsx';
import { GuaranteeApplicationsPage } from '../../src/pages/guarantees/GuaranteeApplicationsPage.tsx';
import { GuaranteeCalculatorPage } from '../../src/pages/guarantees/GuaranteeCalculatorPage.tsx';
import { GuaranteeComparePage } from '../../src/pages/guarantees/GuaranteeComparePage.tsx';
import { GuaranteeCuratorAdminPage } from '../../src/pages/guarantees/GuaranteeCuratorAdminPage.tsx';
import { GuaranteeFinderPage } from '../../src/pages/guarantees/GuaranteeFinderPage.tsx';
import { GuaranteeProgrammeDetailPage } from '../../src/pages/guarantees/GuaranteeProgrammeDetailPage.tsx';
import { GuaranteesCountriesPage } from '../../src/pages/guarantees/GuaranteesCountriesPage.tsx';
import { GuaranteesHomePage } from '../../src/pages/guarantees/GuaranteesHomePage.tsx';
import { LenderGuaranteesPipelinePage } from '../../src/pages/guarantees/LenderGuaranteesPipelinePage.tsx';
import { TradeProtectionPage } from '../../src/pages/guarantees/TradeProtectionPage.tsx';

// ---------------------------------------------------------------------------
// Shared Helpers & Deterministic Mock Factories
// ---------------------------------------------------------------------------

const origFetch = globalThis.fetch;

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

function makeProgramme(
  overrides: Partial<EnrichedGuaranteeProgramme> & { id: string; name: string }
): EnrichedGuaranteeProgramme {
  return {
    institutionId: 'inst-ch-bg-ost',
    countryCode: 'CH',
    regionIds: [],
    summary: 'Structured SME guarantee facility.',
    instrumentType: 'loan_guarantee',
    status: 'active',
    coveragePctMin: 50,
    coveragePctMax: 80,
    coverageBasis: 'principal_based',
    capAmount: 1000000,
    minLoanAmount: 50000,
    maxLoanAmount: 2000000,
    currency: 'CHF',
    feeDescription: '1.25% guarantee commission',
    feeRatePct: 1.25,
    maxTermMonths: 120,
    deadlineDate: '2027-12-31',
    eligibleCompanySizes: ['micro', 'small', 'medium'],
    eligibleSectors: ['Manufacturing & Precision Engineering'],
    excludedSectors: [],
    officialSourceUrl: 'https://bgost.ch/sme',
    lastVerifiedAt: '2026-03-01T00:00:00Z',
    verifiedBy: 'Curator Alice',
    version: 2,
    curatorNotes: 'Verified against official 2026 schedule.',
    isDemo: false,
    isVerified: true,
    isStale: false,
    rulesCount: 2,
    documentsCount: 2,
    ...overrides,
  };
}

function makeMockCatalogue(
  overrides: Partial<GuaranteesCataloguePayload> = {}
): GuaranteesCataloguePayload {
  return {
    countries: [
      {
        code: 'CH',
        name: 'Switzerland',
        regionCluster: 'DACH',
        defaultCurrency: 'CHF',
        isEuMember: false,
        hasRegionalRouting: true,
        regionalRoutingLabel: 'Swiss 26-Canton Cooperative Routing',
        notes: 'Federal SME guarantee cooperatives (BG Mitte, BG Ost-Süd, Cautionnement Romand, SAFFA).',
        institutionsCount: 2,
        catalogueProgrammesCount: 3,
        verifiedProgrammesCount: 1,
      },
      {
        code: 'BE',
        name: 'Belgium',
        regionCluster: 'Western Europe',
        defaultCurrency: 'EUR',
        isEuMember: true,
        hasRegionalRouting: true,
        // Intentionally omit regionalRoutingLabel to cover fallback label branch
        notes: 'Regional public guarantee funds across Flanders, Wallonia, and Brussels.',
        institutionsCount: 1,
        catalogueProgrammesCount: 3,
        verifiedProgrammesCount: 0,
      },
      {
        code: 'FR',
        name: 'France',
        regionCluster: 'Western Europe',
        defaultCurrency: 'EUR',
        isEuMember: true,
        hasRegionalRouting: false,
        notes: 'Bpifrance national guarantee schemes.',
        institutionsCount: 0,
        catalogueProgrammesCount: 0,
        verifiedProgrammesCount: 0,
      },
    ],
    regions: [
      {
        id: 'reg-ch-zh',
        countryCode: 'CH',
        code: 'ZH',
        name: 'Zurich',
        regionType: 'canton',
        defaultRoutingInstitutionId: 'inst-ch-bg-ost',
        routingNote: 'Eastern & Zurich cooperative desk',
      },
      {
        id: 'reg-ch-ge',
        countryCode: 'CH',
        code: 'GE',
        name: 'Geneva',
        regionType: 'canton',
        defaultRoutingInstitutionId: 'inst-ch-cautionnement',
      },
      {
        id: 'reg-ch-ti',
        countryCode: 'CH',
        code: 'TI',
        name: 'Ticino',
        regionType: 'canton',
        // No defaultRoutingInstitutionId and not in config map -> covers null routedInstitution (targetInstId falsy)
      },
      {
        id: 'reg-ch-ur',
        countryCode: 'CH',
        code: 'UR',
        name: 'Uri',
        regionType: 'canton',
        defaultRoutingInstitutionId: 'inst-does-not-exist',
      },
      {
        id: 'reg-be-vla',
        countryCode: 'BE',
        code: 'VLA',
        name: 'Flanders',
        regionType: 'region',
        defaultRoutingInstitutionId: 'inst-be-pmv',
        routingNote: 'PMV Flanders guarantee portal',
      },
      {
        id: 'reg-be-wal',
        countryCode: 'BE',
        code: 'WAL',
        name: 'Wallonia',
        regionType: 'region',
      },
    ],
    institutions: [
      {
        id: 'inst-ch-bg-ost',
        countryCode: 'CH',
        name: 'BG Ost-Süd Bürgschaftsgenossenschaft',
        shortName: 'BG Ost-Süd',
        officialDomain: 'bgost.ch',
        officialUrl: 'https://bgost.ch',
        institutionKind: 'mutual_guarantee',
        verificationStatus: 'verified',
        lastVerifiedAt: '2026-03-01T00:00:00Z',
        verifiedBy: 'Curator Alice',
        notes: 'Eastern Switzerland federal guarantee cooperative.',
        isDemo: false,
      },
      {
        id: 'inst-ch-cautionnement',
        countryCode: 'CH',
        name: 'Cautionnement Romand',
        shortName: 'Cautionnement Romand',
        officialDomain: 'cautionnementromand.ch',
        officialUrl: 'https://cautionnementromand.ch',
        institutionKind: 'mutual_guarantee',
        verificationStatus: 'requires_confirmation',
        lastVerifiedAt: null,
        verifiedBy: null,
        notes: 'Western Switzerland guarantee cooperative.',
        isDemo: false,
      },
      {
        id: 'inst-be-pmv',
        countryCode: 'BE',
        name: 'PMV/z Waarborgen',
        shortName: 'PMV',
        officialDomain: 'pmv.eu',
        officialUrl: 'https://pmv.eu',
        institutionKind: 'regional_fund',
        verificationStatus: 'verified',
        lastVerifiedAt: '2026-02-15T00:00:00Z',
        verifiedBy: 'Curator Alice',
        notes: 'Flemish public guarantee vehicle.',
        isDemo: false,
      },
      {
        id: 'inst-demo-ch',
        countryCode: 'CH',
        name: 'Alpine Demo Guarantee Facility',
        shortName: 'Demo Guarantee',
        officialDomain: 'demo.invalid',
        officialUrl: 'https://example.invalid',
        institutionKind: 'demo_institution',
        verificationStatus: 'verified',
        lastVerifiedAt: '2026-03-01T00:00:00Z',
        verifiedBy: 'System',
        notes: 'Illustrative demo institution.',
        isDemo: true,
      },
    ],
    programmes: [
      makeProgramme({
        id: 'prog-ch-verified',
        name: 'Swiss Federal SME Guarantee',
        institutionId: 'inst-ch-bg-ost',
        countryCode: 'CH',
        status: 'active',
        coverageBasis: 'principal_based',
        coveragePctMin: 50,
        coveragePctMax: 80,
        capAmount: 1000000,
        minLoanAmount: 50000,
        maxLoanAmount: 2000000,
        currency: 'CHF',
        feeDescription: '1.25% guarantee commission',
        feeRatePct: 1.25,
        maxTermMonths: 120,
        deadlineDate: '2027-12-31',
        eligibleCompanySizes: ['micro', 'small', 'medium'],
        eligibleSectors: ['Manufacturing & Precision Engineering'],
        officialSourceUrl: 'https://bgost.ch/sme',
        lastVerifiedAt: '2026-03-01T00:00:00Z',
        verifiedBy: 'Curator Alice',
        curatorNotes: 'Verified against official 2026 schedule.',
        isVerified: true,
        isStale: false,
        isDemo: false,
      }),
      makeProgramme({
        id: 'prog-ch-unverified',
        name: 'Unverified Cantonal Pilot',
        institutionId: 'inst-missing-ref',
        countryCode: 'CH',
        status: 'requires_confirmation',
        coverageBasis: 'requires_confirmation',
        coveragePctMin: null,
        coveragePctMax: null,
        capAmount: null,
        minLoanAmount: null,
        maxLoanAmount: null,
        currency: null,
        feeDescription: null,
        feeRatePct: null,
        maxTermMonths: null,
        deadlineDate: null,
        eligibleCompanySizes: null,
        eligibleSectors: null,
        officialSourceUrl: null,
        lastVerifiedAt: null,
        verifiedBy: null,
        curatorNotes: undefined,
        isVerified: false,
        isStale: true,
        isDemo: false,
        version: 1,
      }),
      makeProgramme({
        id: 'prog-ch-loss',
        name: 'Swiss Net Loss Protection',
        institutionId: 'inst-ch-cautionnement',
        countryCode: 'CH',
        status: 'paused',
        coverageBasis: 'loss_percent',
        coveragePctMin: 75,
        coveragePctMax: 75,
        capAmount: 500000,
        minLoanAmount: 25000,
        maxLoanAmount: null,
        currency: null,
        feeDescription: null,
        feeRatePct: 0.9,
        maxTermMonths: 60,
        deadlineDate: null,
        eligibleCompanySizes: ['small'],
        eligibleSectors: null,
        officialSourceUrl: 'https://cautionnementromand.ch/loss',
        lastVerifiedAt: '2025-01-01T00:00:00Z',
        verifiedBy: null,
        curatorNotes: undefined,
        isVerified: false,
        isStale: true,
        isDemo: false,
        version: 1,
      }),
      makeProgramme({
        id: 'prog-be-closed',
        name: 'PMV Closed Guarantee Line',
        institutionId: 'inst-be-pmv',
        countryCode: 'BE',
        status: 'closed',
        coverageBasis: 'principal_based',
        coveragePctMin: null,
        coveragePctMax: 75,
        capAmount: 300000,
        minLoanAmount: null,
        maxLoanAmount: 1000000,
        currency: 'EUR',
        feeDescription: null,
        feeRatePct: null,
        maxTermMonths: 84,
        isVerified: false,
        isStale: false,
        isDemo: false,
      }),
      makeProgramme({
        id: 'prog-be-expired',
        name: 'PMV Expired Scheme',
        institutionId: 'inst-be-pmv',
        countryCode: 'BE',
        status: 'expired',
        coverageBasis: 'loss_percent',
        coveragePctMin: 60,
        coveragePctMax: 60,
        capAmount: 200000,
        currency: 'EUR',
        isVerified: false,
        isStale: false,
        isDemo: false,
      }),
      makeProgramme({
        id: 'prog-be-suspended',
        name: 'PMV Suspended Facility',
        institutionId: 'inst-be-pmv',
        countryCode: 'BE',
        status: 'suspended',
        coverageBasis: 'requires_confirmation',
        coveragePctMin: null,
        coveragePctMax: null,
        capAmount: null,
        currency: null,
        isVerified: false,
        isStale: false,
        isDemo: false,
      }),
      makeProgramme({
        id: 'prog-demo-1',
        name: 'Demo Growth Loan Guarantee',
        institutionId: 'inst-demo-ch',
        countryCode: 'CH',
        status: 'active',
        coverageBasis: 'principal_based',
        coveragePctMin: 80,
        coveragePctMax: 80,
        capAmount: 750000,
        currency: 'CHF',
        isVerified: false,
        isStale: false,
        isDemo: true,
      }),
      makeProgramme({
        id: 'prog-demo-2',
        name: 'Demo Loss-Share Guarantee',
        institutionId: 'inst-demo-ch',
        countryCode: 'CH',
        status: 'active',
        coverageBasis: 'loss_percent',
        coveragePctMin: 50,
        coveragePctMax: 70,
        capAmount: null,
        currency: null,
        isVerified: false,
        isStale: false,
        isDemo: true,
      }),
      makeProgramme({
        id: 'prog-demo-3',
        name: 'Demo Unconfirmed Guarantee',
        institutionId: 'inst-demo-ch',
        countryCode: 'CH',
        status: 'requires_confirmation',
        coverageBasis: 'requires_confirmation',
        coveragePctMin: null,
        coveragePctMax: null,
        capAmount: null,
        currency: null,
        isVerified: false,
        isStale: false,
        isDemo: true,
      }),
    ],
    rules: [
      {
        id: 'rule-1',
        programmeId: 'prog-ch-verified',
        fieldKey: 'employees',
        operator: 'lte',
        value: 249,
        label: 'SME Headcount Cap',
        isRequired: true,
      },
      {
        id: 'rule-2',
        programmeId: 'prog-ch-verified',
        fieldKey: 'requested_amount',
        operator: 'between',
        value: [50000, 1000000],
        currency: 'CHF',
        label: 'Guaranteed Facility Band',
        isRequired: false,
      },
    ],
    documents: [
      {
        id: 'pdoc-1',
        programmeId: 'prog-ch-verified',
        documentName: 'Audited Financial Statements (2 Years)',
        category: 'Financial Statements',
        isMandatory: true,
      },
      {
        id: 'pdoc-2',
        programmeId: 'prog-ch-verified',
        documentName: 'Equipment Vendor Proforma',
        category: 'Supporting Evidence',
        isMandatory: false,
      },
    ],
    banks: [
      {
        id: 'pbank-1',
        programmeId: 'prog-ch-verified',
        bankName: 'Helvetia Commercial Bank',
        participationStatus: 'verified',
        notes: 'Direct cooperative submission desk.',
        isDemo: false,
      },
      {
        id: 'pbank-2',
        programmeId: 'prog-ch-verified',
        bankName: 'Demo Partner Bank',
        participationStatus: 'demo',
        isDemo: true,
      },
    ],
    versions: [
      {
        id: 'pver-1',
        programmeId: 'prog-ch-verified',
        version: 2,
        changedBy: 'Curator Alice',
        changedAt: '2026-03-01T10:00:00Z',
        changeSummary: 'Confirmed 2026 guarantee cap.',
        snapshot: {},
      },
    ],
    statusHistory: [
      {
        id: 'psh-1',
        programmeId: 'prog-ch-verified',
        previousStatus: null,
        newStatus: 'requires_confirmation',
        changedBy: 'System',
        changedAt: '2026-01-10T09:00:00Z',
        reason: 'Initial seed import',
      },
      {
        id: 'psh-2',
        programmeId: 'prog-ch-verified',
        previousStatus: 'requires_confirmation',
        newStatus: 'active',
        changedBy: 'Curator Alice',
        changedAt: '2026-03-01T10:00:00Z',
        reason: 'Verified against official source',
      },
    ],
    insuranceProviders: [
      {
        id: 'prov-biz-verified',
        name: 'Helvetia Commercial Business Risk',
        providerKind: 'business_insurer',
        officialDomain: 'helvetia-biz.example',
        officialUrl: 'https://helvetia-biz.example',
        countryAvailability: { CH: 'verified' },
        verificationStatus: 'verified',
        lastVerifiedAt: '2026-03-01T00:00:00Z',
        notes: 'Verified commercial liability and machinery insurance carrier.',
        isDemo: false,
      },
      {
        id: 'prov-biz-demo',
        name: 'Demo Commercial Insurer',
        providerKind: 'business_insurer',
        officialDomain: 'demo-biz.invalid',
        officialUrl: 'https://example.invalid',
        countryAvailability: { CH: 'verified' },
        verificationStatus: 'requires_confirmation',
        lastVerifiedAt: null,
        notes: 'Demo business insurer shown only when demo toggle is active.',
        isDemo: true,
      },
      {
        id: 'prov-biz-unverified',
        name: 'Unverified Carrier Co',
        providerKind: 'business_insurer',
        officialDomain: 'unverified.example',
        officialUrl: 'https://unverified.example',
        countryAvailability: {},
        verificationStatus: 'requires_confirmation',
        lastVerifiedAt: null,
        notes: 'Should stay hidden.',
        isDemo: false,
      },
      {
        id: 'prov-tci-allianz',
        name: 'Allianz Trade Reference',
        providerKind: 'trade_credit_insurer',
        officialDomain: 'allianz-trade.com',
        officialUrl: 'https://allianz-trade.com',
        countryAvailability: { CH: 'verified', FR: 'unavailable', BE: 'requires_confirmation' },
        verificationStatus: 'verified',
        lastVerifiedAt: '2026-03-01T00:00:00Z',
        notes: 'Global B2B receivables protection.',
        isDemo: false,
      },
      {
        id: 'prov-tci-invalid',
        name: 'Coface Reference Placeholder',
        providerKind: 'trade_credit_insurer',
        officialDomain: 'coface.com',
        officialUrl: 'https://example.invalid',
        countryAvailability: {},
        verificationStatus: 'requires_confirmation',
        lastVerifiedAt: null,
        notes: 'Availability requires confirmation.',
        isDemo: false,
      },
      {
        id: 'prov-demo-tci',
        name: 'Demo Export Insurer',
        providerKind: 'demo_insurer',
        officialDomain: 'demo-tci.invalid',
        officialUrl: 'https://example.invalid',
        countryAvailability: { CH: 'verified' },
        verificationStatus: 'verified',
        lastVerifiedAt: null,
        notes: 'Illustrative demo trade insurer.',
        isDemo: true,
      },
    ],
    insuranceProducts: [],
    exportRiskReferences: [
      {
        countryCode: 'CH',
        agencyName: 'SERV Swiss Export Risk Insurance',
        officialUrl: 'https://www.serv-ch.com',
        note: 'Official Swiss ECA country risk classification.',
      },
    ],
    businessInsuranceCategories: [
      {
        id: 'cat-liability',
        name: 'General & Product Liability',
        summary: 'Protects against third-party bodily injury and property damage claims.',
        typicalUseCase: 'Required by industrial buyers and commercial landlords.',
        distinctFromGuaranteesNote: 'Does not secure debt repayment to lenders.',
      },
      {
        id: 'cat-cargo',
        name: 'Cargo & Marine Transit',
        summary: 'Covers physical loss or damage to goods during shipment.',
        typicalUseCase: 'Mandatory for cross-border export shipments.',
        distinctFromGuaranteesNote: 'Distinct from buyer insolvency trade credit insurance.',
      },
    ],
    tradeExplainer: [
      {
        instrument: 'Trade Credit Insurance',
        coversWhat: 'B2B unpaid invoices due to buyer insolvency or protracted default.',
        whoPays: 'Seller (supplier)',
        typicalUseCase: 'Open-account B2B export & domestic receivables.',
        keyDifference: 'Protects the supplier, not a bank loan principal.',
      },
    ],
    config: {
      staleThresholdDays: 90,
      startupMaxAgeYears: 5,
      euSmeRules: {
        microMaxEmployees: 9,
        microMaxTurnoverEur: 2000000,
        microMaxBalanceEur: 2000000,
        smallMaxEmployees: 49,
        smallMaxTurnoverEur: 10000000,
        smallMaxBalanceEur: 10000000,
        mediumMaxEmployees: 249,
        mediumMaxTurnoverEur: 50000000,
        mediumMaxBalanceEur: 43000000,
      },
      swissCantonToInstitution: {
        ZH: 'inst-ch-bg-ost',
        BE: 'inst-ch-bg-mitte',
        VD: 'inst-ch-cautionnement',
      },
    },
    ...overrides,
  };
}

function makeMockCompany(overrides: Partial<Company> = {}): Company {
  return {
    id: 'comp-alpine',
    organizationId: 'org-biz-alpine',
    legalName: 'Alpine Manufacturing AG',
    registrationIdentifier: 'CHE-101.222.333',
    taxIdentifier: 'CHE-101.222.333 TVA',
    country: 'Switzerland',
    jurisdictionCode: 'CH',
    sector: 'Manufacturing & Precision Engineering',
    incorporationYear: 2018,
    employeeCount: 35,
    employeeRange: '10-49',
    annualTurnover: 4200000,
    balanceSheetTotal: 2600000,
    preferredCurrency: 'CHF',
    companySizeCategory: 'small',
    createdAt: '2025-01-01T00:00:00Z',
    ...overrides,
  } as Company;
}

function makeMockFinancialYear(overrides: Partial<FinancialYearRecord> = {}): FinancialYearRecord {
  return {
    id: 'fy-2025',
    companyId: 'comp-alpine',
    fiscalYear: 2025,
    label: 'FY 2025',
    currency: 'CHF',
    accountingStandard: 'Swiss CO',
    validationStatus: 'validated',
    source: 'manual',
    netFixedAssets: 1000000,
    inventory: 380000,
    tradeReceivables: 540000,
    otherCurrentAssets: 60000,
    cashAndEquivalents: 620000,
    shareCapital: 500000,
    reservesAndOtherEquity: 450000,
    netResult: 480000,
    longMediumTermDebt: 580000,
    shortTermBankDebt: 150000,
    operatingLiabilities: 320000,
    otherLiabilities: 120000,
    revenue: 4200000,
    productionOrOperatingRevenue: 4200000,
    purchases: 1800000,
    externalExpenses: 500000,
    personnelCosts: 1100000,
    depreciationAndProvisions: 180000,
    financialExpenses: 45000,
    operatingCashFlow: 680000,
    investingCashFlow: -200000,
    financingCashFlow: -150000,
    cfads: 600000,
    annualDebtService: 190000,
    ...overrides,
  };
}

function makeMockGuaranteeApp(
  overrides: Partial<GuaranteeApplication> & { id: string }
): GuaranteeApplication {
  return {
    companyId: 'comp-alpine',
    organizationId: 'org-biz-alpine',
    programmeId: 'prog-ch-verified',
    programmeName: 'Swiss Federal SME Guarantee',
    institutionName: 'BG Ost-Süd Bürgschaftsgenossenschaft',
    countryCode: 'CH',
    linkedFinancingApplicationId: 'FIN-2026-000145',
    linkedLenderOrgIds: ['org-lender-helvetia'],
    financingCurrency: 'CHF',
    requestedFinancingAmount: 400000,
    estimatedCoveredAmount: 320000,
    estimatedUncoveredAmount: 80000,
    manualStatus: 'prepared',
    statusReportingLabel: 'Self-Reported',
    consentSharedWithBanks: true,
    notes: 'Submitted initial cooperative package.',
    isDemo: false,
    createdAt: '2026-03-01T09:00:00Z',
    updatedAt: '2026-03-05T12:00:00Z',
    ...overrides,
  };
}

function makeMockWorkspace(overrides: Partial<WorkspacePayload> = {}): WorkspacePayload {
  const adminUser: User = {
    id: 'usr-admin-1',
    email: 'admin@platform.example',
    fullName: 'Ops Admin',
    accountType: 'partner',
    preferredLocale: 'en',
    preferredTimeZone: 'Europe/Zurich',
    preferredDateFormat: 'YYYY-MM-DD',
    preferredCurrencyDisplay: 'CHF',
    canCurateGuarantees: true,
    createdAt: '2025-01-01T00:00:00Z',
  };
  const bizUser: User = {
    id: 'usr-biz-alpine',
    email: 'owner@alpine.example',
    fullName: 'Lukas Meyer',
    accountType: 'business',
    preferredLocale: 'en',
    preferredTimeZone: 'Europe/Zurich',
    preferredDateFormat: 'YYYY-MM-DD',
    preferredCurrencyDisplay: 'CHF',
    canCurateGuarantees: false,
    createdAt: '2025-01-01T00:00:00Z',
  };
  const unmappedUser: User = {
    id: 'usr-no-membership',
    email: 'analyst@independent.example',
    fullName: 'Independent Analyst',
    accountType: 'partner',
    preferredLocale: 'en',
    preferredTimeZone: 'Europe/Zurich',
    preferredDateFormat: 'YYYY-MM-DD',
    preferredCurrencyDisplay: 'EUR',
    canCurateGuarantees: true,
    createdAt: '2025-01-01T00:00:00Z',
  };

  const memberships: OrganizationMembership[] = [
    { id: 'mem-1', userId: 'usr-admin-1', organizationId: 'org-platform-admin', role: 'operations_admin', isPrimary: true },
    { id: 'mem-2', userId: 'usr-biz-alpine', organizationId: 'org-biz-alpine', role: 'business_owner', isPrimary: true },
  ];

  const org: Organization = {
    id: 'org-biz-alpine',
    name: 'Alpine Manufacturing AG',
    accountType: 'business',
    country: 'Switzerland',
    jurisdictionCode: 'CH',
    primaryCurrency: 'CHF',
    preferredLanguage: 'en',
    verificationStatus: 'demo_verified',
    createdAt: '2025-01-01T00:00:00Z',
  };

  const docs: DocumentRecord[] = [
    {
      id: 'doc-vault-1',
      organizationId: 'org-biz-alpine',
      applicationId: 'FIN-2026-000145',
      filename: 'Alpine_FY2025_Audited.pdf',
      category: 'Financial Statements',
      mimeType: 'application/pdf',
      sizeBytes: 120000,
      status: 'validated',
      reportingPeriod: 'FY 2025',
      currency: 'CHF',
      uploadedBy: 'Lukas Meyer',
      uploadedAt: '2026-02-20T10:00:00Z',
    } as DocumentRecord,
  ];

  const slots: GuaranteeApplicationDocument[] = [
    {
      id: 'slot-1',
      guaranteeApplicationId: 'gapp-1',
      documentName: 'Audited Financial Statements',
      category: 'Financial Statements',
      isMandatory: true,
      status: 'linked_from_vault',
      vaultDocumentId: 'doc-vault-1',
      vaultFilename: 'Alpine_FY2025_Audited.pdf',
      updatedAt: '2026-03-02T10:00:00Z',
    },
    {
      id: 'slot-2',
      guaranteeApplicationId: 'gapp-1',
      documentName: 'Equipment Vendor Proforma',
      category: '',
      isMandatory: false,
      status: 'missing',
      updatedAt: '2026-03-02T10:00:00Z',
    },
  ];

  const events: GuaranteeApplicationEvent[] = [
    {
      id: 'gev-1',
      guaranteeApplicationId: 'gapp-1',
      eventType: 'created',
      summary: 'Checklist initialized for Swiss Federal SME Guarantee.',
      actorName: 'Lukas Meyer',
      actorRole: 'business_owner',
      createdAt: '2026-03-01T09:15:00Z',
    },
  ];

  const reviews: BankGuaranteeReview[] = [
    {
      id: 'brev-1',
      financingApplicationId: 'FIN-2026-000145',
      guaranteeApplicationId: 'gapp-1',
      lenderOrgId: 'org-lender-helvetia',
      lenderOrgName: 'Helvetia Commercial Bank',
      reviewStatus: 'verified_by_bank',
      confirmedCoveragePct: 80,
      confirmedCapAmount: 320000,
      currency: 'CHF',
      internalNotes: 'Private internal note',
      reviewedBy: 'Credit Analyst',
      reviewedAt: '2026-03-06T14:00:00Z',
      isDemo: false,
    },
    {
      id: 'brev-2',
      financingApplicationId: 'FIN-2026-000145',
      lenderOrgId: 'org-lender-atlantic',
      lenderOrgName: 'Atlantic Credit',
      reviewStatus: 'conditional',
      confirmedCoveragePct: null,
      confirmedCapAmount: null,
      currency: null,
      internalNotes: '',
      reviewedBy: 'Risk Officer',
      reviewedAt: '2026-03-07T14:00:00Z',
      isDemo: false,
    },
    {
      id: 'brev-3',
      financingApplicationId: 'FIN-2026-000145',
      lenderOrgId: 'org-lender-currencyless',
      lenderOrgName: 'Nordic Guarantee Desk',
      reviewStatus: 'verified_by_bank',
      confirmedCoveragePct: 60,
      confirmedCapAmount: 150000,
      currency: null,
      internalNotes: '',
      reviewedBy: 'Officer',
      reviewedAt: '2026-03-08T14:00:00Z',
      isDemo: false,
    },
  ];

  return {
    actor: {
      userId: 'usr-biz-alpine',
      userName: 'Lukas Meyer',
      organizationId: 'org-biz-alpine',
      accountType: 'business',
      role: 'business_owner',
    },
    users: [adminUser, bizUser, unmappedUser],
    organizations: [org],
    memberships,
    collaboratorAuthorizations: [],
    companies: [makeMockCompany()],
    classificationRules: [],
    classificationHistory: [],
    financialYears: [makeMockFinancialYear()],
    strategicDiagnostics: [],
    businessPlans: [],
    applications: [
      {
        id: 'FIN-2026-000145',
        companyId: 'comp-alpine',
        organizationId: 'org-biz-alpine',
        financingType: 'equipment_finance',
        amount: 400000,
        currency: 'CHF',
        desiredTermMonths: 60,
        jurisdictionCode: 'CH',
        selectedTargetOrgIds: ['org-lender-helvetia'],
        status: 'under_review',
        purpose: 'CNC machine acquisition',
        visibilityScope: 'selected_institutions',
        createdAt: '2026-02-01T00:00:00Z',
        updatedAt: '2026-03-01T00:00:00Z',
      } as WorkspacePayload['applications'][number],
      {
        id: 'FIN-2026-MINIMAL',
        companyId: 'comp-alpine',
        organizationId: 'org-biz-alpine',
        financingType: 'debt_loan',
        amount: 150000,
        currency: '',
        desiredTermMonths: 0,
        jurisdictionCode: '',
        selectedTargetOrgIds: undefined,
        status: 'draft',
        purpose: 'Working capital',
        visibilityScope: 'one_bank',
        createdAt: '2026-02-01T00:00:00Z',
        updatedAt: '2026-03-01T00:00:00Z',
      } as unknown as WorkspacePayload['applications'][number],
    ],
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
    documents: docs,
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
    currencies: [],
    jurisdictions: [],
    earlyWarningThresholds: {
      minDscr: 1.2,
      maxDebtToEquity: 3,
      minCurrentRatio: 1.1,
      revenueDeclinePctTrigger: 15,
      overdueDaysTrigger: 30,
    },
    investmentProjects: [],
    expansionEnquiries: [],
    expansionOverrides: {},
    guaranteeApplications: [
      makeMockGuaranteeApp({ id: 'gapp-1' }),
      makeMockGuaranteeApp({
        id: 'gapp-2',
        programmeId: 'prog-demo-1',
        programmeName: 'Demo Growth Loan Guarantee',
        linkedFinancingApplicationId: undefined,
        financingCurrency: null,
        requestedFinancingAmount: null,
        estimatedCoveredAmount: null,
        estimatedUncoveredAmount: null,
        manualStatus: 'custom_unknown_status' as GuaranteeApplicationManualStatus,
        statusReportingLabel: 'Partner-Confirmed' as 'Self-Reported',
        consentSharedWithBanks: false,
        notes: undefined,
        isDemo: true,
      }),
    ],
    guaranteeApplicationDocuments: slots,
    guaranteeApplicationEvents: events,
    bankGuaranteeReviews: reviews,
    eligibilityAssessments: [],
    guaranteeConfig: makeMockCatalogue().config,
    advisoryCases: [],
    ...overrides,
  };
}

type MockWorkspaceCtx = ReturnType<typeof WorkspaceContextModule.useWorkspace>;

function makeMockWorkspaceContext(overrides: Partial<MockWorkspaceCtx> = {}): MockWorkspaceCtx {
  const workspace = 'workspace' in overrides ? overrides.workspace! : makeMockWorkspace();
  const session: DemoSession | null =
    'session' in overrides
      ? overrides.session!
      : {
          userId: workspace?.actor.userId || 'usr-biz-alpine',
          orgId: workspace?.actor.organizationId || 'org-biz-alpine',
          role: workspace?.actor.role || 'business_owner',
          token: 'test-token-123',
        };
  const activeUser =
    'activeUser' in overrides
      ? overrides.activeUser!
      : workspace?.users.find((u) => u.id === session?.userId) ?? workspace?.users[1] ?? null;
  const activeOrg =
    'activeOrg' in overrides ? overrides.activeOrg! : workspace?.organizations[0] ?? null;

  return {
    session,
    workspace,
    publicMeta: { currencies: [], jurisdictions: [], products: [] },
    loading: false,
    error: null,
    activeUser,
    activeOrg,
    switchSession: vi.fn(),
    signOut: vi.fn().mockResolvedValue(undefined),
    refreshWorkspace: vi.fn().mockResolvedValue(undefined),
    apiRequest: vi.fn().mockResolvedValue({}),
    uploadDocument: vi.fn().mockResolvedValue({
      document: {
        id: 'doc-uploaded-99',
        filename: 'new-evidence.pdf',
      },
    }),
    downloadDocument: vi.fn().mockResolvedValue(undefined),
    toast: vi.fn(),
    resetDemoData: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function dismissWelcomeForUser(userId?: string) {
  if (!userId) return;
  const choices: Record<string, string> = {};
  for (const r of ['business', 'lender', 'partner', 'investor']) {
    choices[`${userId}:${r}`] = 'menu';
  }
  window.localStorage.setItem('gbfp_welcome_choice_v1', JSON.stringify(choices));
}

function renderGuaranteeRoute(
  ui: React.ReactElement,
  options: {
    route?: string;
    pathPattern?: string;
    lang?: 'en' | 'fr';
    workspaceCtx?: MockWorkspaceCtx;
    initialCompareIds?: string[];
    initialIncludeDemo?: boolean;
  } = {}
) {
  const {
    route = '/guarantees',
    pathPattern = '/guarantees',
    lang = 'en',
    workspaceCtx = makeMockWorkspaceContext(),
    initialCompareIds,
    initialIncludeDemo,
  } = options;

  window.localStorage.setItem('gbfp_module_lang_v1', lang);
  if (initialCompareIds !== undefined) {
    window.localStorage.setItem('guarantees_compare_ids_v1', JSON.stringify(initialCompareIds));
  }
  if (initialIncludeDemo !== undefined) {
    window.localStorage.setItem('guarantees_include_demo_v1', String(initialIncludeDemo));
  }
  dismissWelcomeForUser(workspaceCtx.session?.userId);

  vi.spyOn(WorkspaceContextModule, 'useWorkspace').mockReturnValue(workspaceCtx);

  return render(
    <LanguageProvider>
      <WorkflowCurrencyProvider>
        <MemoryRouter initialEntries={[route]}>
          <GuideProvider>
            <LocationProbe />
            <Routes>
              <Route path={pathPattern} element={ui} />
              <Route path="*" element={<DestinationStub />} />
            </Routes>
          </GuideProvider>
        </MemoryRouter>
      </WorkflowCurrencyProvider>
    </LanguageProvider>
  );
}

function installCatalogueFetch(
  catalogue: GuaranteesCataloguePayload = makeMockCatalogue(),
  extraHandler?: (url: string, init?: RequestInit) => Response | null | Promise<Response | null>
) {
  const mockFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (extraHandler) {
      const handled = await extraHandler(url, init);
      if (handled) return handled;
    }
    if (url.startsWith('/api/guarantees/catalogue')) {
      const includeDemo = !url.includes('includeDemo=false');
      return makeJsonResponse({
        ...catalogue,
        programmes: includeDemo ? catalogue.programmes : catalogue.programmes.filter((p) => !p.isDemo),
        institutions: includeDemo
          ? catalogue.institutions
          : catalogue.institutions.filter((i) => !i.isDemo),
      });
    }
    return makeJsonResponse({});
  });
  globalThis.fetch = mockFetch as unknown as typeof fetch;
  return mockFetch;
}

afterEach(() => {
  vi.restoreAllMocks();
  globalThis.fetch = origFetch;
  window.localStorage.clear();
  window.sessionStorage.clear();
});

// ---------------------------------------------------------------------------
// 1. BusinessInsuranceDirectoryPage
// ---------------------------------------------------------------------------
describe('BusinessInsuranceDirectoryPage', () => {
  it('renders categories, verified & demo business insurers, and toggles demo visibility (EN & FR)', async () => {
    installCatalogueFetch();

    renderGuaranteeRoute(<BusinessInsuranceDirectoryPage />, {
      route: '/guarantees/insurance-directory',
      pathPattern: '/guarantees/insurance-directory',
      initialIncludeDemo: true,
    });

    await waitFor(() => {
      expect(screen.getByText('General & Product Liability')).toBeInTheDocument();
    });
    expect(screen.getByText('Cargo & Marine Transit')).toBeInTheDocument();
    expect(screen.getByText('Helvetia Commercial Business Risk')).toBeInTheDocument();
    expect(screen.getByText('Demo Commercial Insurer')).toBeInTheDocument();
    expect(screen.queryByText('Unverified Carrier Co')).not.toBeInTheDocument();

    // Toggle demo off -> demo insurer disappears while verified remains
    const demoToggle = screen.getByRole('checkbox', { name: /Show DEMO sample programmes/i });
    fireEvent.click(demoToggle);
    await waitFor(() => {
      expect(screen.queryByText('Demo Commercial Insurer')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Helvetia Commercial Business Risk')).toBeInTheDocument();
  });

  it('renders empty state when no verified business insurers exist and supports French locale', async () => {
    const emptyCat = makeMockCatalogue({
      insuranceProviders: [
        {
          id: 'prov-unv',
          name: 'Hidden Insurer',
          providerKind: 'business_insurer',
          officialDomain: 'hidden.example',
          officialUrl: 'https://hidden.example',
          countryAvailability: {},
          verificationStatus: 'requires_confirmation',
          lastVerifiedAt: null,
          notes: 'Unverified',
          isDemo: false,
        },
      ],
    });
    installCatalogueFetch(emptyCat);

    renderGuaranteeRoute(<BusinessInsuranceDirectoryPage />, {
      route: '/guarantees/insurance-directory',
      pathPattern: '/guarantees/insurance-directory',
      lang: 'fr',
      workspaceCtx: makeMockWorkspaceContext({ session: null, workspace: null }),
    });

    await waitFor(() => {
      expect(
        screen.getByText(/Aucun assureur professionnel vérifié n’a encore été publié/i)
      ).toBeInTheDocument();
    });
  });
});

// ---------------------------------------------------------------------------
// 2. GuaranteesHomePage
// ---------------------------------------------------------------------------
describe('GuaranteesHomePage', () => {
  it('renders authenticated snapshot KPIs, demo programme preview variants, and checklists CTA', async () => {
    installCatalogueFetch();

    renderGuaranteeRoute(<GuaranteesHomePage />, {
      route: '/guarantees',
      pathPattern: '/guarantees',
      initialIncludeDemo: true,
    });

    await waitFor(() => {
      expect(screen.getByText('Demo Growth Loan Guarantee')).toBeInTheDocument();
    });
    expect(screen.getByText('Demo Loss-Share Guarantee')).toBeInTheDocument();
    expect(screen.getByText('Demo Unconfirmed Guarantee')).toBeInTheDocument();
    expect(screen.getAllByText(/My guarantee checklists/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Open My Checklists/i)).toBeInTheDocument();
    expect(screen.getByText(/80%/)).toBeInTheDocument();
    expect(screen.getByText(/50–70%/)).toBeInTheDocument();
  });

  it('renders unauthenticated public view, fallback country count 12, and hides demo section when disabled (FR)', async () => {
    installCatalogueFetch(makeMockCatalogue({ countries: [], programmes: [], institutions: [] }));

    renderGuaranteeRoute(<GuaranteesHomePage />, {
      route: '/guarantees',
      pathPattern: '/guarantees',
      lang: 'fr',
      initialIncludeDemo: false,
      workspaceCtx: makeMockWorkspaceContext({ session: null, workspace: null }),
    });

    await waitFor(() => {
      expect(screen.getByText('12')).toBeInTheDocument();
    });
    expect(screen.getAllByText(/Comparateur/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Voir l’annuaire/i)).toBeInTheDocument();
    expect(screen.queryByText(/Programmes démo isolés/i)).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// 3. LenderGuaranteesPipelinePage
// ---------------------------------------------------------------------------
describe('LenderGuaranteesPipelinePage', () => {
  it('renders consent-shared guarantee apps with matched/unmatched reviews, companies, and cases (EN & FR)', async () => {
    installCatalogueFetch();
    const lenderWs = makeMockWorkspace({
      actor: {
        userId: 'usr-lender-1',
        userName: 'Claire Credit',
        organizationId: 'org-lender-helvetia',
        accountType: 'lender',
        role: 'credit_analyst',
      },
      guaranteeApplications: [
        makeMockGuaranteeApp({
          id: 'gapp-match-direct',
          companyId: 'comp-alpine',
          linkedFinancingApplicationId: 'FIN-2026-000145',
          manualStatus: 'prepared',
          statusReportingLabel: 'Self-Reported',
        }),
        makeMockGuaranteeApp({
          id: 'gapp-match-by-fin',
          companyId: 'comp-unknown-id',
          linkedFinancingApplicationId: 'FIN-2026-BY-FIN',
          manualStatus: 'custom_unknown_status' as GuaranteeApplicationManualStatus,
          statusReportingLabel: 'Bank-Confirmed' as 'Self-Reported',
        }),
        makeMockGuaranteeApp({
          id: 'gapp-no-review',
          companyId: 'comp-alpine',
          linkedFinancingApplicationId: undefined,
          manualStatus: 'draft_checklist',
          statusReportingLabel: 'Self-Reported',
        }),
      ],
      bankGuaranteeReviews: [
        {
          id: 'rev-direct',
          financingApplicationId: 'FIN-2026-000145',
          guaranteeApplicationId: 'gapp-match-direct',
          lenderOrgId: 'org-lender-helvetia',
          lenderOrgName: 'Helvetia Commercial Bank',
          reviewStatus: 'verified_by_bank',
          confirmedCoveragePct: 80,
          confirmedCapAmount: 320000,
          currency: 'CHF',
          internalNotes: '',
          reviewedBy: 'Analyst',
          reviewedAt: '2026-03-05T00:00:00Z',
          isDemo: false,
        },
        {
          id: 'rev-fin-only',
          financingApplicationId: 'FIN-2026-BY-FIN',
          lenderOrgId: 'org-lender-helvetia',
          lenderOrgName: 'Helvetia Commercial Bank',
          reviewStatus: 'conditional',
          confirmedCoveragePct: null,
          confirmedCapAmount: null,
          currency: null,
          internalNotes: '',
          reviewedBy: 'Analyst',
          reviewedAt: '2026-03-06T00:00:00Z',
          isDemo: false,
        },
      ],
    });

    const { unmount } = renderGuaranteeRoute(<LenderGuaranteesPipelinePage />, {
      route: '/lender/guarantees',
      pathPattern: '/lender/guarantees',
      workspaceCtx: makeMockWorkspaceContext({ workspace: lenderWs }),
    });

    await waitFor(() => {
      expect(screen.getByText('comp-unknown-id')).toBeInTheDocument();
    });
    expect(screen.getByText(/verified by bank \(80%\)/i)).toBeInTheDocument();
    expect(screen.getByText(/^conditional$/i)).toBeInTheDocument();
    expect(screen.getByText(/Risk Mitigation \(Unverified Until Bank Review\)/i)).toBeInTheDocument();
    expect(screen.getByText('No linked case')).toBeInTheDocument();
    expect(screen.getByText('Bank-Confirmed')).toBeInTheDocument();
    unmount();

    // French rendering covers MANUAL_STATUS_FR lookup & fallback
    renderGuaranteeRoute(<LenderGuaranteesPipelinePage />, {
      route: '/lender/guarantees',
      pathPattern: '/lender/guarantees',
      lang: 'fr',
      workspaceCtx: makeMockWorkspaceContext({ workspace: lenderWs }),
    });
    await waitFor(() => {
      expect(screen.getByText('prête pour dépôt')).toBeInTheDocument();
    });
    expect(screen.getByText('custom unknown status')).toBeInTheDocument();
  });

  it('renders empty state when workspace is null or has zero guarantee applications', async () => {
    installCatalogueFetch();

    renderGuaranteeRoute(<LenderGuaranteesPipelinePage />, {
      route: '/lender/guarantees',
      pathPattern: '/lender/guarantees',
      workspaceCtx: makeMockWorkspaceContext({ session: null, workspace: null }),
    });

    await waitFor(() => {
      expect(
        screen.getByText(/No candidate guarantees have been shared with your institution yet/i)
      ).toBeInTheDocument();
    });
  });
});

// ---------------------------------------------------------------------------
// 4. GuaranteesCountriesPage
// ---------------------------------------------------------------------------
describe('GuaranteesCountriesPage', () => {
  it('renders 12-country grid and navigates to a country on click', async () => {
    installCatalogueFetch();

    renderGuaranteeRoute(<GuaranteesCountriesPage />, {
      route: '/guarantees/countries',
      pathPattern: '/guarantees/countries',
    });

    await waitFor(() => {
      expect(screen.getByText('Switzerland')).toBeInTheDocument();
    });
    expect(screen.getByText('Belgium')).toBeInTheDocument();
    expect(screen.getAllByText(/EU Member/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /Switzerland/i }));
    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/guarantees/countries/CH');
    });
  });

  it('renders Jurisdiction Not Found for invalid country code', async () => {
    installCatalogueFetch();

    renderGuaranteeRoute(<GuaranteesCountriesPage />, {
      route: '/guarantees/countries/ZZ',
      pathPattern: '/guarantees/countries/:code',
    });

    await waitFor(() => {
      expect(screen.getByText('Jurisdiction Not Found')).toBeInTheDocument();
    });
  });

  it('renders CH detail with cantonal routing (config map, default fallback, and null), compare limit notice, and DEMO programmes', async () => {
    installCatalogueFetch();

    renderGuaranteeRoute(<GuaranteesCountriesPage />, {
      route: '/guarantees/countries/ch',
      pathPattern: '/guarantees/countries/:code',
      initialIncludeDemo: true,
      initialCompareIds: ['prog-be-closed', 'prog-be-expired', 'prog-be-suspended', 'prog-demo-2'],
    });

    await waitFor(() => {
      expect(screen.getByText(/Swiss 26-Canton Cooperative Routing/i)).toBeInTheDocument();
    });

    const regionSelect = screen.getByLabelText(/Select canton or region/i);
    // ZH -> hits swissCantonToInstitution map + routingNote
    fireEvent.change(regionSelect, { target: { value: 'ZH' } });
    expect(screen.getByText(/Eastern & Zurich cooperative desk/i)).toBeInTheDocument();

    // GE -> fallback to defaultRoutingInstitutionId (no routingNote)
    fireEvent.change(regionSelect, { target: { value: 'GE' } });
    expect(screen.getAllByText(/cautionnementromand\.ch/i).length).toBeGreaterThan(0);

    // TI -> no institution routed -> Requires Confirmation message
    fireEvent.change(regionSelect, { target: { value: 'TI' } });
    expect(screen.getByText(/Requires Confirmation with territorial cooperative/i)).toBeInTheDocument();

    // UR -> targetInstId points to missing institution -> find() ?? null fallback
    fireEvent.change(regionSelect, { target: { value: 'UR' } });
    expect(screen.getByText(/Requires Confirmation with territorial cooperative/i)).toBeInTheDocument();

    // Clicking + Compare when already at 4 triggers compareNotice
    const compareButtons = screen.getAllByRole('button', { name: /\+ Compare/i });
    fireEvent.click(compareButtons[0]);
    expect(screen.getByText(/Maximum of 4 programmes can be compared/i)).toBeInTheDocument();

    // Clicking an already-compared demo programme removes it and clears compareNotice
    const inCompareBtn = screen.getByRole('button', { name: /In Compare/i });
    fireEvent.click(inCompareBtn);
    expect(screen.queryByText(/Maximum of 4 programmes can be compared/i)).not.toBeInTheDocument();

    // Now adding a REAL CH catalogue programme (first + Compare button) hits inCompare=true in catalogue table
    const realCompareBtns = screen.getAllByRole('button', { name: /\+ Compare/i });
    fireEvent.click(realCompareBtns[0]);
    expect(screen.getByRole('button', { name: /In Compare/i })).toBeInTheDocument();

    // Remove it again and add a demo programme
    fireEvent.click(screen.getByRole('button', { name: /In Compare/i }));
    const demoCompareBtns = screen.getAllByRole('button', { name: /\+ Compare/i });
    fireEvent.click(demoCompareBtns[demoCompareBtns.length - 1]);
  });

  it('handles stale selectedRegionCode when regions list updates without matching code', async () => {
    const baseCat = makeMockCatalogue();
    let activeCat = baseCat;
    vi.spyOn(GuaranteesCatalogueHookModule, 'useGuaranteesCatalogue').mockImplementation(() => ({
      catalogue: activeCat,
      loading: false,
      error: null,
      includeDemo: false,
      setIncludeDemo: vi.fn(),
      compareIds: [],
      setCompareIds: vi.fn(),
      toggleCompare: vi.fn().mockReturnValue({ ok: true }),
      clearCompare: vi.fn(),
      refreshCatalogue: vi.fn().mockResolvedValue(undefined),
    }));

    const { rerender } = renderGuaranteeRoute(<GuaranteesCountriesPage />, {
      route: '/guarantees/countries/CH',
      pathPattern: '/guarantees/countries/:code',
    });

    const regionSelect = screen.getByLabelText(/Select canton or region/i);
    fireEvent.change(regionSelect, { target: { value: 'ZH' } });
    expect(screen.getByText(/Eastern & Zurich cooperative desk/i)).toBeInTheDocument();

    // Update catalogue regions so 'ZH' is no longer present -> covers `find(...) ?? null` on selectedRegion
    activeCat = makeMockCatalogue({
      regions: baseCat.regions.filter((r) => r.code !== 'ZH'),
    });
    rerender(
      <LanguageProvider>
        <WorkflowCurrencyProvider>
          <MemoryRouter initialEntries={['/guarantees/countries/CH']}>
            <GuideProvider>
              <LocationProbe />
              <Routes>
                <Route path="/guarantees/countries/:code" element={<GuaranteesCountriesPage />} />
              </Routes>
            </GuideProvider>
          </MemoryRouter>
        </WorkflowCurrencyProvider>
      </LanguageProvider>
    );
    expect(screen.queryByText(/Eastern & Zurich cooperative desk/i)).not.toBeInTheDocument();
  });

  it('renders BE regional routing without custom label and FR empty catalogue state', async () => {
    installCatalogueFetch();

    const { unmount } = renderGuaranteeRoute(<GuaranteesCountriesPage />, {
      route: '/guarantees/countries/BE',
      pathPattern: '/guarantees/countries/:code',
      initialIncludeDemo: false,
    });

    await waitFor(() => {
      expect(screen.getByText('Regional Cooperative Routing')).toBeInTheDocument();
    });
    const regionSelect = screen.getByLabelText(/Select canton or region/i);
    fireEvent.change(regionSelect, { target: { value: 'VLA' } });
    expect(screen.getByText(/PMV Flanders guarantee portal/i)).toBeInTheDocument();
    unmount();

    // France: hasRegionalRouting=false and 0 catalogue programmes
    renderGuaranteeRoute(<GuaranteesCountriesPage />, {
      route: '/guarantees/countries/FR',
      pathPattern: '/guarantees/countries/:code',
      lang: 'fr',
    });
    await waitFor(() => {
      expect(
        screen.getByText(/Aucune entrée au catalogue enregistrée pour ce pays/i)
      ).toBeInTheDocument();
    });
  });
});

// ---------------------------------------------------------------------------
// 5. GuaranteeComparePage
// ---------------------------------------------------------------------------
describe('GuaranteeComparePage', () => {
  it('renders empty state, adds up to 4 programmes, exercises all statuses/bases/fields, hits 4-programme limit, removes & clears', async () => {
    installCatalogueFetch();

    renderGuaranteeRoute(<GuaranteeComparePage />, {
      route: '/guarantees/compare',
      pathPattern: '/guarantees/compare',
      initialCompareIds: [],
      initialIncludeDemo: true,
    });

    await waitFor(() => {
      expect(screen.getByText('No programmes selected for comparison')).toBeInTheDocument();
    });

    const addSelect = screen.getByRole('combobox');
    const addBtn = screen.getByRole('button', { name: /Add Programme/i });

    // Add 4 diverse programmes: active, requires_confirmation, paused, closed
    for (const pid of ['prog-ch-verified', 'prog-ch-unverified', 'prog-ch-loss', 'prog-be-closed']) {
      fireEvent.change(addSelect, { target: { value: pid } });
      fireEvent.click(addBtn);
    }

    expect(screen.getByText('Swiss Federal SME Guarantee')).toBeInTheDocument();
    expect(screen.getByText('Unverified Cantonal Pilot')).toBeInTheDocument();
    expect(screen.getByText('Swiss Net Loss Protection')).toBeInTheDocument();
    expect(screen.getByText('PMV Closed Guarantee Line')).toBeInTheDocument();
    expect(screen.getByText('50%–80%')).toBeInTheDocument();
    expect(screen.getAllByText('75%').length).toBeGreaterThan(0);
    expect(screen.getByText('0.9% p.a.')).toBeInTheDocument();

    // Attempt to add a 5th programme -> hits limitError
    fireEvent.change(addSelect, { target: { value: 'prog-be-expired' } });
    fireEvent.click(addBtn);
    expect(screen.getByText(/Maximum of 4 programmes can be compared/i)).toBeInTheDocument();

    // Toggle highlightDifferences checkbox off & back on
    const highlightCb = screen.getByRole('checkbox', { name: /Highlight differences across columns/i });
    fireEvent.click(highlightCb);
    expect(screen.queryAllByText('Differs')).toHaveLength(0);
    fireEvent.click(highlightCb);
    expect(screen.getAllByText('Differs').length).toBeGreaterThan(0);

    // Remove one programme via X button (clears limitError)
    const removeBtn = screen.getByRole('button', { name: /Remove PMV Closed Guarantee Line from comparison/i });
    fireEvent.click(removeBtn);
    expect(screen.queryByText(/Maximum of 4 programmes/i)).not.toBeInTheDocument();

    // Add expired & suspended programmes to hit remaining status labels
    fireEvent.change(addSelect, { target: { value: 'prog-be-expired' } });
    fireEvent.click(addBtn);
    expect(screen.getAllByText('Expired').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /Remove Swiss Net Loss Protection from comparison/i }));
    fireEvent.change(addSelect, { target: { value: 'prog-be-suspended' } });
    fireEvent.click(addBtn);
    expect(screen.getAllByText('Suspended').length).toBeGreaterThan(0);

    // Clear all comparison items
    fireEvent.click(screen.getByRole('button', { name: /Clear comparison/i }));
    expect(screen.getByText('No programmes selected for comparison')).toBeInTheDocument();
  });

  it('covers French locale and defensive already-in-compare guard on Add', async () => {
    const cat = makeMockCatalogue();
    const toggleCompare = vi.fn().mockReturnValue({ ok: true });
    let currentCompareIds: string[] = [];
    vi.spyOn(GuaranteesCatalogueHookModule, 'useGuaranteesCatalogue').mockImplementation(() => ({
      catalogue: cat,
      loading: false,
      error: null,
      includeDemo: true,
      setIncludeDemo: vi.fn(),
      compareIds: currentCompareIds,
      setCompareIds: vi.fn(),
      toggleCompare,
      clearCompare: vi.fn(),
      refreshCatalogue: vi.fn().mockResolvedValue(undefined),
    }));

    const { rerender } = renderGuaranteeRoute(<GuaranteeComparePage />, {
      route: '/guarantees/compare',
      pathPattern: '/guarantees/compare',
      lang: 'fr',
    });

    // Select a programme while not yet in compareIds
    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'prog-ch-verified' } });

    // Simulate compareIds updating externally to already contain prog-ch-verified
    currentCompareIds = ['prog-ch-verified'];
    rerender(
      <LanguageProvider>
        <WorkflowCurrencyProvider>
          <MemoryRouter initialEntries={['/guarantees/compare']}>
            <GuideProvider>
              <LocationProbe />
              <Routes>
                <Route path="/guarantees/compare" element={<GuaranteeComparePage />} />
              </Routes>
            </GuideProvider>
          </MemoryRouter>
        </WorkflowCurrencyProvider>
      </LanguageProvider>
    );

    // Click Add Programme -> hits `if (compareIds.includes(addProgrammeId)) return;`
    fireEvent.click(screen.getByRole('button', { name: /Ajouter un programme/i }));
    expect(toggleCompare).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// 6. GuaranteeCalculatorPage
// ---------------------------------------------------------------------------
describe('GuaranteeCalculatorPage', () => {
  it('models Principal-Based and Loss-Based modes, programme prefill, FX mismatch validation, cap applied, and PLG handoff (EN & FR)', async () => {
    installCatalogueFetch();

    // Stub window.location.assign cleanly
    const assignMock = vi.fn();
    const origLocation = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...origLocation, assign: assignMock },
    });

    try {
      const { unmount } = renderGuaranteeRoute(<GuaranteeCalculatorPage />, {
        route: '/guarantees/calculator?programmeId=prog-demo-1',
        pathPattern: '/guarantees/calculator',
        initialIncludeDemo: true,
      });

      // Initially no currency selected -> banner & disabled inputs
      await waitFor(() => {
        expect(screen.getByText(/Illustrative DEMO parameters loaded/i)).toBeInTheDocument();
      });
      expect(
        screen.getByText(/Select a working currency on the left to enable calculations/i)
      ).toBeInTheDocument();

      // Select EUR currency while DEMO programme prefilled CHF cap -> triggers FX mismatch error & FX prompt!
      const currencySelect = screen.getByLabelText(/Select your currency/i);
      fireEvent.change(currencySelect, { target: { value: 'EUR' } });

      expect(screen.getByText(/Explicit FX Rate Required \(CHF → EUR\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Invalid Calculator Input/i)).toBeInTheDocument();

      // Enter explicit FX rate -> valid calculation with cap NOT restricting 200k * 80%
      const fxInput = screen.getByLabelText(/Explicit FX Rate Required/i);
      fireEvent.change(fxInput, { target: { value: '1.05' } });
      expect(screen.getByText(/Programme cap did not restrict effective coverage/i)).toBeInTheDocument();

      // Increase loan amount to 2,000,000 -> cap IS applied
      const loanInput = screen.getByLabelText(/Loan Amount/i);
      fireEvent.change(loanInput, { target: { value: '2000000' } });
      expect(screen.getByText(/reduced effective coverage below raw percentage/i)).toBeInTheDocument();

      // Change guarantee % and cap amount/currency
      fireEvent.change(screen.getByLabelText(/Guarantee %/i), { target: { value: '65' } });
      fireEvent.change(screen.getByLabelText(/Optional Cap Amount/i), { target: { value: '' } });
      fireEvent.change(screen.getByLabelText(/Cap Currency/i), { target: { value: 'eur' } });
      expect(screen.getByText(/Uncapped \/ Not specified/i)).toBeInTheDocument();

      // Test zero loan amount branch (coveredPctBar = 0)
      fireEvent.change(loanInput, { target: { value: '0' } });
      fireEvent.change(loanInput, { target: { value: '200000' } });

      // Prefill with loss-based programme (prog-demo-2 has loss_percent & null capAmount & null currency)
      const prefillSelect = screen.getByLabelText(/Optional: Prefill terms/i);
      fireEvent.change(prefillSelect, { target: { value: 'prog-demo-2' } });
      expect(screen.getByText(/Lender Residual Loss After Guarantee/i)).toBeInTheDocument();

      // Enter collateral / recovery amount
      const recoveryInput = screen.getByLabelText(/Collateral \/ Recovery Amount/i);
      fireEvent.change(recoveryInput, { target: { value: '50000' } });
      expect(screen.getByText(/Net Loss Before Guarantee/i)).toBeInTheDocument();

      // Switch back to Mode A manually, then back to Mode B
      fireEvent.click(screen.getByRole('button', { name: /Mode A · Principal-Based/i }));
      expect(screen.getByText(/Uncovered Principal Exposure/i)).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /Mode B · Loss-Based/i }));

      // Click Save & Continue in Free Workspace (happy path)
      fireEvent.click(screen.getByRole('button', { name: /Save & Continue in Free Workspace/i }));
      expect(assignMock).toHaveBeenCalledWith('/auth/sign-up?type=business&tool=guarantee_calculator');
      expect(window.sessionStorage.getItem('gbfp_plg_handoff_v1')).toContain('guarantee_calculator');

      // Click Save & Continue when sessionStorage.setItem throws -> covers catch block
      vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => {
        throw new Error('QuotaExceeded');
      });
      fireEvent.click(screen.getByRole('button', { name: /Save & Continue in Free Workspace/i }));
      expect(assignMock).toHaveBeenCalledTimes(2);
      unmount();

      // French locale + unknown programmeId + requires_confirmation programme coverageBasis + FX notice in FR
      const cat = makeMockCatalogue({
        programmes: [
          makeProgramme({
            id: 'prog-req-conf-pct',
            name: 'Unconfirmed Basis Prog',
            coverageBasis: 'requires_confirmation',
            coveragePctMax: 60,
            capAmount: 100000,
            currency: 'USD',
            isVerified: true,
          }),
        ],
      });
      installCatalogueFetch(cat);
      renderGuaranteeRoute(<GuaranteeCalculatorPage />, {
        route: '/guarantees/calculator?programmeId=non-existent-id',
        pathPattern: '/guarantees/calculator',
        lang: 'fr',
      });

      await waitFor(() => {
        expect(screen.getByLabelText(/Optionnel : préremplir/i)).toBeInTheDocument();
      });
      fireEvent.change(screen.getByLabelText(/Sélectionnez votre devise/i), {
        target: { value: 'EUR' },
      });
      fireEvent.change(screen.getByLabelText(/Optionnel : préremplir/i), {
        target: { value: 'prog-req-conf-pct' },
      });
      expect(screen.getByText(/Les devises ne sont jamais mélangées implicitement/i)).toBeInTheDocument();
    } finally {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: origLocation,
      });
    }
  });

  it('covers calculator without presetId, loss-based preset before currency selection, and preset with null coveragePctMax', async () => {
    installCatalogueFetch();

    // 1. No programmeId query param -> hits `searchParams.get('programmeId') || ''`
    const { unmount: unmount1 } = renderGuaranteeRoute(<GuaranteeCalculatorPage />, {
      route: '/guarantees/calculator',
      pathPattern: '/guarantees/calculator',
    });
    await waitFor(() => {
      expect(screen.getByLabelText(/Select your currency/i)).toBeInTheDocument();
    });
    unmount1();

    // 2. Preset with loss_percent while currency is STILL unselected -> hits `hasCurrency ? ... : ''` on recovery label
    const { unmount: unmount2 } = renderGuaranteeRoute(<GuaranteeCalculatorPage />, {
      route: '/guarantees/calculator?programmeId=prog-demo-2',
      pathPattern: '/guarantees/calculator',
    });
    await waitFor(() => {
      expect(screen.getByLabelText(/Collateral \/ Recovery Amount/i)).toBeInTheDocument();
    });
    unmount2();

    // 3. Preset whose coveragePctMax is null -> hits `if (prog.coveragePctMax !== null)` false branch
    renderGuaranteeRoute(<GuaranteeCalculatorPage />, {
      route: '/guarantees/calculator?programmeId=prog-ch-unverified',
      pathPattern: '/guarantees/calculator',
    });
    await waitFor(() => {
      expect(screen.getByLabelText(/Guarantee %/i)).toHaveValue(70);
    });
  });
});

// ---------------------------------------------------------------------------
// 7. GuaranteeProgrammeDetailPage
// ---------------------------------------------------------------------------
describe('GuaranteeProgrammeDetailPage', () => {
  it('renders loading state then full verified programme details, compare toggle & limit, and checklist creation (success & error)', async () => {
    installCatalogueFetch();
    const apiRequest = vi
      .fn()
      .mockResolvedValueOnce({ guaranteeApplication: { id: 'gapp-created-1' } })
      .mockRejectedValueOnce(new Error('API fail'));
    const wsCtx = makeMockWorkspaceContext({ apiRequest });

    const { unmount } = renderGuaranteeRoute(<GuaranteeProgrammeDetailPage />, {
      route: '/guarantees/programmes/prog-ch-verified',
      pathPattern: '/guarantees/programmes/:id',
      workspaceCtx: wsCtx,
      initialCompareIds: ['prog-be-closed', 'prog-be-expired', 'prog-be-suspended', 'prog-demo-1'],
    });

    // Wait for loaded state
    await waitFor(() => {
      expect(screen.getByText('Swiss Federal SME Guarantee')).toBeInTheDocument();
    });
    expect(screen.getByText(/50% – 80%/)).toBeInTheDocument();
    expect(screen.getByText('Verified against official 2026 schedule.')).toBeInTheDocument();
    expect(screen.getByText('SME Headcount Cap')).toBeInTheDocument();
    expect(screen.getByText('Audited Financial Statements (2 Years)')).toBeInTheDocument();
    expect(screen.getByText('Helvetia Commercial Bank')).toBeInTheDocument();
    expect(screen.getByText(/Confirmed 2026 guarantee cap/)).toBeInTheDocument();
    expect(screen.getByText(/Status: none → requires_confirmation/i)).toBeInTheDocument();

    // Toggle compare while at 4 -> shows compareMsg banner
    fireEvent.click(screen.getByRole('button', { name: /Add to Compare/i }));
    expect(screen.getByText(/Maximum of 4 programmes can be compared/i)).toBeInTheDocument();

    // Start Application Checklist -> succeeds & navigates
    fireEvent.click(screen.getByRole('button', { name: /Start Application Checklist/i }));
    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/guarantees/applications/gapp-created-1');
    });
    expect(wsCtx.toast).toHaveBeenCalled();
    unmount();

    // Render again with empty compareIds and failing apiRequest
    renderGuaranteeRoute(<GuaranteeProgrammeDetailPage />, {
      route: '/guarantees/programmes/prog-ch-verified',
      pathPattern: '/guarantees/programmes/:id',
      workspaceCtx: wsCtx,
      initialCompareIds: [],
    });
    await waitFor(() => {
      expect(screen.getByText('Swiss Federal SME Guarantee')).toBeInTheDocument();
    });
    // Add & remove from compare (ok=true path)
    fireEvent.click(screen.getByRole('button', { name: /Add to Compare/i }));
    expect(screen.getByRole('button', { name: /Selected for Compare/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Selected for Compare/i }));

    // Trigger apiRequest failure -> covers catch block
    fireEvent.click(screen.getByRole('button', { name: /Start Application Checklist/i }));
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledTimes(2);
    });
  });

  it('renders unverified/stale sparse programme, loss-based programme, not-found view, and unauthenticated redirect', async () => {
    installCatalogueFetch();

    // 1. Unverified & stale sparse programme, unauthenticated visitor -> clicking Start Checklist redirects to sign-in
    const unauthCtx = makeMockWorkspaceContext({ session: null, workspace: null });
    const { unmount: unmount1 } = renderGuaranteeRoute(<GuaranteeProgrammeDetailPage />, {
      route: '/guarantees/programmes/prog-ch-unverified',
      pathPattern: '/guarantees/programmes/:id',
      workspaceCtx: unauthCtx,
    });

    await waitFor(() => {
      expect(screen.getByText('Unverified Cantonal Pilot')).toBeInTheDocument();
    });
    expect(screen.getByText(/Verification older than 90 days or unverified/i)).toBeInTheDocument();
    expect(screen.getByText(/No structured eligibility rules verified yet/i)).toBeInTheDocument();
    expect(screen.getByText(/Standard checklist templates apply/i)).toBeInTheDocument();
    expect(screen.getByText(/Participating lender roster requires confirmation/i)).toBeInTheDocument();
    expect(screen.getByText(/Initial unverified catalogue record/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Start Application Checklist/i }));
    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/auth/sign-in');
    });
    unmount1();

    // 2. Loss-based programme with feeRatePct, minLoanAmount only, verifiedBy=null, and lender user (hides checklist button)
    const lenderWs = makeMockWorkspace({
      actor: {
        userId: 'usr-lender-1',
        userName: 'Claire',
        organizationId: 'org-lender-helvetia',
        accountType: 'lender',
        role: 'credit_analyst',
      },
    });
    const { unmount: unmount2 } = renderGuaranteeRoute(<GuaranteeProgrammeDetailPage />, {
      route: '/guarantees/programmes/prog-ch-loss',
      pathPattern: '/guarantees/programmes/:id',
      lang: 'fr',
      workspaceCtx: makeMockWorkspaceContext({ workspace: lenderWs }),
    });
    await waitFor(() => {
      expect(screen.getByText('Swiss Net Loss Protection')).toBeInTheDocument();
    });
    expect(screen.getByText(/Sur la perte nette/i)).toBeInTheDocument();
    expect(screen.getByText('75%')).toBeInTheDocument();
    expect(screen.getByText('0.9% / an')).toBeInTheDocument();
    expect(screen.getByText(/2025-01-01 \(Curateur\)/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Démarrer la liste de contrôle/i })).not.toBeInTheDocument();
    unmount2();

    // 3. Programme Not Found
    renderGuaranteeRoute(<GuaranteeProgrammeDetailPage />, {
      route: '/guarantees/programmes/does-not-exist',
      pathPattern: '/guarantees/programmes/:id',
    });
    await waitFor(() => {
      expect(screen.getByText('Programme Not Found')).toBeInTheDocument();
    });
  });

  it('renders loading title, minLoanAmount-only null branch, and fallback staleThresholdDays/arrays on partial catalogue (EN & FR)', async () => {
    vi.spyOn(GuaranteesCatalogueHookModule, 'useGuaranteesCatalogue').mockReturnValue({
      catalogue: null,
      loading: true,
      error: null,
      includeDemo: true,
      setIncludeDemo: vi.fn(),
      compareIds: [],
      setCompareIds: vi.fn(),
      toggleCompare: vi.fn().mockReturnValue({ ok: true }),
      clearCompare: vi.fn(),
      refreshCatalogue: vi.fn().mockResolvedValue(undefined),
    });

    const { unmount: unmount1 } = renderGuaranteeRoute(<GuaranteeProgrammeDetailPage />, {
      route: '/guarantees/programmes/prog-ch-verified',
      pathPattern: '/guarantees/programmes/:id',
    });
    expect(screen.getByText('Loading programme...')).toBeInTheDocument();
    unmount1();

    // Partial catalogue with undefined optional arrays & missing config.staleThresholdDays (EN & FR) + prog-be-closed (minLoanAmount=null, maxLoanAmount=1000000)
    const baseCat = makeMockCatalogue();
    const partialCat = {
      ...baseCat,
      rules: undefined as unknown as GuaranteesCataloguePayload['rules'],
      documents: undefined as unknown as GuaranteesCataloguePayload['documents'],
      banks: undefined as unknown as GuaranteesCataloguePayload['banks'],
      versions: undefined as unknown as GuaranteesCataloguePayload['versions'],
      statusHistory: undefined as unknown as GuaranteesCataloguePayload['statusHistory'],
      config: { ...baseCat.config, staleThresholdDays: undefined as unknown as number },
    };
    vi.spyOn(GuaranteesCatalogueHookModule, 'useGuaranteesCatalogue').mockReturnValue({
      catalogue: partialCat,
      loading: false,
      error: null,
      includeDemo: true,
      setIncludeDemo: vi.fn(),
      compareIds: [],
      setCompareIds: vi.fn(),
      toggleCompare: vi.fn().mockReturnValue({ ok: true }),
      clearCompare: vi.fn(),
      refreshCatalogue: vi.fn().mockResolvedValue(undefined),
    });

    const { unmount: unmount2 } = renderGuaranteeRoute(<GuaranteeProgrammeDetailPage />, {
      route: '/guarantees/programmes/prog-ch-unverified',
      pathPattern: '/guarantees/programmes/:id',
      lang: 'en',
    });
    expect(screen.getByText(/Verification older than 90 days or unverified/i)).toBeInTheDocument();
    unmount2();

    const { unmount: unmount3 } = renderGuaranteeRoute(<GuaranteeProgrammeDetailPage />, {
      route: '/guarantees/programmes/prog-ch-unverified',
      pathPattern: '/guarantees/programmes/:id',
      lang: 'fr',
    });
    expect(screen.getByText(/Vérification antérieure à 90 jours ou non vérifiée/i)).toBeInTheDocument();
    unmount3();

    renderGuaranteeRoute(<GuaranteeProgrammeDetailPage />, {
      route: '/guarantees/programmes/prog-be-closed',
      pathPattern: '/guarantees/programmes/:id',
    });
    expect(screen.getByText(/— to 1,000,000/)).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// 8. GuaranteeFinderPage
// ---------------------------------------------------------------------------
describe('GuaranteeFinderPage', () => {
  const SAMPLE_ASSESSMENT: EligibilityAssessment = {
    id: 'assess-1',
    companyId: 'comp-alpine',
    organizationId: 'org-biz-alpine',
    createdBy: 'Lukas Meyer',
    createdAt: '2026-03-10T10:00:00Z',
    answers: {
      countryCode: 'CH',
      regionCode: 'ZH',
      companyAgeYears: 8,
      employees: 35,
      annualTurnover: 4200000,
      balanceSheetTotal: 2600000,
      turnoverCurrency: 'CHF',
      sector: 'Manufacturing & Precision Engineering',
      financingPurpose: 'equipment_acquisition',
      requestedAmount: 400000,
      requestedCurrency: 'CHF',
      termMonths: 60,
      exportSharePct: 30,
      isWomanLed: false,
      isViableOrPositiveCashflow: true,
      hasCollateralAvailable: null,
      hasExistingPublicGuarantee: false,
    },
    derivedCompanySize: 'small',
    results: [
      {
        programmeId: 'prog-ch-verified',
        programmeName: 'Swiss Federal SME Guarantee',
        institutionId: 'inst-ch-bg-ost',
        institutionName: 'BG Ost-Süd',
        countryCode: 'CH',
        status: 'active',
        isDemo: false,
        outcome: 'Potential Match',
        routingNote: 'Canton ZH routes to BG Ost-Süd.',
        lastVerifiedAt: '2026-03-01T00:00:00Z',
        officialSourceUrl: 'https://bgost.ch/sme',
        ruleBreakdown: [
          { ruleId: 'r1', label: 'Jurisdiction', status: 'PASS', detail: 'CH matches' },
          { ruleId: 'r2', label: 'Headcount', status: 'FAIL', detail: 'Sample fail detail' },
          { ruleId: 'r3', label: 'Collateral', status: 'UNKNOWN', detail: 'Needs review' },
        ],
      },
      {
        programmeId: 'prog-ch-unverified',
        programmeName: 'Unverified Cantonal Pilot',
        institutionId: 'inst-missing-ref',
        institutionName: 'inst-missing-ref',
        countryCode: 'CH',
        status: 'requires_confirmation',
        isDemo: false,
        outcome: 'Further Information Required',
        lastVerifiedAt: null,
        officialSourceUrl: null,
        ruleBreakdown: [
          { ruleId: 'r4', label: 'Verification', status: 'UNKNOWN', detail: 'Unverified' },
        ],
      },
      {
        programmeId: 'prog-demo-1',
        programmeName: 'Demo Growth Loan Guarantee',
        institutionId: 'inst-demo-ch',
        institutionName: 'Alpine Demo',
        countryCode: 'CH',
        status: 'active',
        isDemo: true,
        outcome: 'Not Matching Current Criteria',
        lastVerifiedAt: '2026-03-01T00:00:00Z',
        officialSourceUrl: null,
        ruleBreakdown: [{ ruleId: 'r5', label: 'Cap', status: 'FAIL', detail: 'Exceeds cap' }],
      },
      {
        programmeId: 'prog-be-closed',
        programmeName: 'PMV Closed Guarantee Line',
        institutionId: 'inst-be-pmv',
        institutionName: 'PMV',
        countryCode: 'BE',
        status: 'closed',
        isDemo: false,
        outcome: 'Not Currently Available',
        lastVerifiedAt: '2026-01-01T00:00:00Z',
        officialSourceUrl: null,
        ruleBreakdown: [{ ruleId: 'r6', label: 'Status', status: 'FAIL', detail: 'Closed' }],
      },
    ],
  };

  it('exercises all 16 guided inputs, financing prefill, assessment results, rule breakdown, compare limit, checklist creation, and browse filters', async () => {
    let assessmentCallCount = 0;
    installCatalogueFetch(makeMockCatalogue(), async (url) => {
      if (url === '/api/guarantees/assessments') {
        assessmentCallCount += 1;
        if (assessmentCallCount === 1) {
          return makeJsonResponse({ assessment: SAMPLE_ASSESSMENT }, 200);
        }
        if (assessmentCallCount === 2) {
          return makeJsonResponse({ error: 'Custom server error' }, 400);
        }
        if (assessmentCallCount === 3) {
          return makeJsonResponse({}, 500);
        }
        throw new Error('Network unreachable');
      }
      return null;
    });

    const apiRequest = vi
      .fn()
      .mockRejectedValueOnce(new Error('Checklist create error'))
      .mockResolvedValueOnce({ guaranteeApplication: { id: 'gapp-from-finder' } });
    const wsCtx = makeMockWorkspaceContext({ apiRequest });

    renderGuaranteeRoute(<GuaranteeFinderPage />, {
      route: '/guarantees/finder',
      pathPattern: '/guarantees/finder',
      workspaceCtx: wsCtx,
      initialCompareIds: ['prog-be-closed', 'prog-be-expired', 'prog-be-suspended', 'prog-demo-2'],
    });

    await waitFor(() => {
      expect(screen.getAllByText(/16-Question Guided Eligibility Check/i).length).toBeGreaterThan(0);
    });

    // Currency warning banner appears because company has annualTurnover but turnoverCurrency is ''
    expect(screen.getByRole('status')).toBeInTheDocument();

    // Exercise Prefill from Financing Request: full app, minimal app (empty fields), then clear
    const allSelects = screen.getAllByRole('combobox');
    const prefillSelect = allSelects[0];
    fireEvent.change(prefillSelect, { target: { value: 'FIN-2026-000145' } });
    fireEvent.change(prefillSelect, { target: { value: 'FIN-2026-MINIMAL' } });
    fireEvent.change(prefillSelect, { target: { value: '' } });

    // Exercise Q1 Country -> FR (no regions -> text input appears for Q2!) -> change text input -> back to CH (select appears!)
    const countrySelect = allSelects[1];
    fireEvent.change(countrySelect, { target: { value: 'FR' } });
    const regionTextInput = screen.getByPlaceholderText(/National \/ Not region-specific/i);
    fireEvent.change(regionTextInput, { target: { value: 'IDF' } });
    fireEvent.change(countrySelect, { target: { value: 'CH' } });

    // Q2 Region select
    const regionSelect = screen.getAllByRole('combobox')[2];
    fireEvent.change(regionSelect, { target: { value: 'ZH' } });

    // Q3, Q4, Q5, Q7, Q10, Q12, Q13 numeric inputs (set value first so null->number->null covers empty branches too!)
    const numberInputs = screen.getAllByRole('spinbutton');
    for (const input of numberInputs) {
      fireEvent.change(input, { target: { value: '25' } });
      fireEvent.change(input, { target: { value: '' } });
      fireEvent.change(input, { target: { value: '25' } });
    }

    // Q6 Turnover Currency & Q11 Requested Currency
    fireEvent.change(screen.getByLabelText(/6\. Turnover \/ Balance Currency/i), {
      target: { value: 'CHF' },
    });
    fireEvent.change(screen.getByLabelText(/11\. Requested Facility Currency/i), {
      target: { value: 'CHF' },
    });

    // Q8 Sector, Q9 Purpose, Q14 Woman-Led, Q15 Viability, Q16 Existing Guarantee
    const updatedSelects = screen.getAllByRole('combobox');
    // Find selects by their options
    const sectorSel = updatedSelects.find((s) =>
      within(s).queryByText('Software, SaaS & IT Services')
    )!;
    fireEvent.change(sectorSel, { target: { value: 'Software, SaaS & IT Services' } });

    const purposeSel = updatedSelects.find((s) => within(s).queryByText('working capital'))!;
    fireEvent.change(purposeSel, { target: { value: 'working_capital' } });

    const womanSel = updatedSelects.find((s) => within(s).queryByText('Yes'))!;
    fireEvent.change(womanSel, { target: { value: 'true' } });
    fireEvent.change(womanSel, { target: { value: 'false' } });
    fireEvent.change(womanSel, { target: { value: '' } });

    const viableSel = updatedSelects.find((s) =>
      within(s).queryByText(/Yes \(positive operating EBITDA/i)
    )!;
    fireEvent.change(viableSel, { target: { value: 'false' } });
    fireEvent.change(viableSel, { target: { value: 'true' } });
    fireEvent.change(viableSel, { target: { value: '' } });

    const existingSel = updatedSelects.find((s) =>
      within(s).queryByText(/No existing public guarantee/i)
    )!;
    fireEvent.change(existingSel, { target: { value: 'true' } });
    fireEvent.change(existingSel, { target: { value: 'false' } });
    fireEvent.change(existingSel, { target: { value: '' } });

    // Submit 1: Success with all 4 outcome buckets
    fireEvent.click(screen.getByRole('button', { name: /Evaluate Indicative Match/i }));
    await waitFor(() => {
      expect(screen.getByText('Canton ZH routes to BG Ost-Süd.')).toBeInTheDocument();
    });

    // Expand & collapse rule breakdown (shows PASS, FAIL, UNKNOWN)
    const whyButtons = screen.getAllByRole('button', { name: /Why this result/i });
    fireEvent.click(whyButtons[0]);
    expect(screen.getByText('Rule-by-Rule Evaluation Breakdown')).toBeInTheDocument();
    expect(screen.getByText('PASS')).toBeInTheDocument();
    expect(screen.getByText('FAIL')).toBeInTheDocument();
    expect(screen.getByText('UNKNOWN')).toBeInTheDocument();
    fireEvent.click(whyButtons[0]);

    // Compare button when at 4 -> triggers compareBanner; removing one clears banner
    const addCompBtns = screen.getAllByRole('button', { name: /\+ Compare/i });
    fireEvent.click(addCompBtns[0]);
    expect(screen.getByText(/Maximum of 4 programmes can be compared/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /In Compare/i }));
    expect(screen.queryByText(/Maximum of 4 programmes/i)).not.toBeInTheDocument();

    // Start Checklist: 1st click rejects (catch path), 2nd click succeeds with empty requestedCurrency (null branch)
    const startBtns = screen.getAllByRole('button', { name: /Start Checklist/i });
    fireEvent.click(startBtns[0]);
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledTimes(1);
    });

    // Submit 2: API 400 error with custom error message
    fireEvent.click(screen.getByRole('button', { name: /Evaluate Indicative Match/i }));
    await waitFor(() => {
      expect(wsCtx.toast).toHaveBeenCalledWith('Custom server error', 'error');
    });

    // Submit 3: API 500 error without error message -> fallback toast
    fireEvent.click(screen.getByRole('button', { name: /Evaluate Indicative Match/i }));
    await waitFor(() => {
      expect(wsCtx.toast).toHaveBeenCalledWith('Unable to run eligibility assessment.', 'error');
    });

    // Submit 4: fetch rejects -> catch toast
    fireEvent.click(screen.getByRole('button', { name: /Evaluate Indicative Match/i }));
    await waitFor(() => {
      expect(assessmentCallCount).toBe(4);
    });

    // Switch to Browse Mode -> filter by query (match name, summary, institution, and empty state), country, verifiedOnly, toggle compare
    fireEvent.click(screen.getByRole('button', { name: /Browse All Catalogue Programmes/i }));
    const searchInput = screen.getByPlaceholderText(/Search programme name or institution/i);
    fireEvent.change(searchInput, { target: { value: 'BG Ost-Süd' } });
    expect(screen.getByText('Swiss Federal SME Guarantee')).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'zzz-no-match' } });
    expect(screen.getByText(/No programmes match your current filters/i)).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: '' } });
    const browseCountrySelect = screen.getByRole('combobox');
    fireEvent.change(browseCountrySelect, { target: { value: 'CH' } });

    const verifiedCheckbox = screen.getByRole('checkbox', { name: /Verified active only/i });
    fireEvent.click(verifiedCheckbox);
    expect(screen.getByText('Swiss Federal SME Guarantee')).toBeInTheDocument();
    fireEvent.click(verifiedCheckbox);

    // Toggle compare from browse table
    const browseCompareBtns = screen.getAllByRole('button', { name: /\+ Compare/i });
    fireEvent.click(browseCompareBtns[0]);

    // Switch back to Guided mode and trigger successful Start Checklist with invalid requestedCurrency -> navigates
    fireEvent.click(screen.getByRole('button', { name: /16-Question Guided Eligibility Check/i }));
    fireEvent.change(screen.getByLabelText(/11\. Requested Facility Currency/i), {
      target: { value: '' },
    });
    const startBtns2 = screen.getAllByRole('button', { name: /Start Checklist/i });
    fireEvent.click(startBtns2[0]);
    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/guarantees/applications/gapp-from-finder');
    });
  });

  it('covers unauthenticated visitor (redirects to sign-in on Start Checklist), French labels, and company without incorporationYear/financials', async () => {
    installCatalogueFetch(makeMockCatalogue(), async (url) => {
      if (url === '/api/guarantees/assessments') {
        return makeJsonResponse({ assessment: SAMPLE_ASSESSMENT }, 200);
      }
      return null;
    });

    const unauthCtx = makeMockWorkspaceContext({ session: null, workspace: null });
    const { unmount } = renderGuaranteeRoute(<GuaranteeFinderPage />, {
      route: '/guarantees/finder?country=CH',
      pathPattern: '/guarantees/finder',
      lang: 'fr',
      workspaceCtx: unauthCtx,
    });

    await waitFor(() => {
      expect(screen.getByText(/Industrie & Mécanique de précision/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/Acquisition d’équipements/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Évaluer l’éligibilité indicative/i }));
    await waitFor(() => {
      expect(screen.getByText('Swiss Federal SME Guarantee')).toBeInTheDocument();
    });

    const startBtns = screen.getAllByRole('button', { name: /Créer un dossier/i });
    fireEvent.click(startBtns[0]);
    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/auth/sign-in');
    });
    unmount();

    // Company with no incorporationYear, no annualTurnover, no balanceSheetTotal, and negative/null EBITDA
    const sparseWs = makeMockWorkspace({
      companies: [
        makeMockCompany({
          incorporationYear: 0,
          employeeCount: undefined as unknown as number,
          annualTurnover: null,
          balanceSheetTotal: null,
          jurisdictionCode: '',
          sector: '',
        }),
      ],
      financialYears: [
        makeMockFinancialYear({
          id: 'fy-2024',
          fiscalYear: 2024,
          revenue: 100,
          productionOrOperatingRevenue: 100,
          purchases: 500,
          externalExpenses: 500,
          personnelCosts: 500,
          depreciationAndProvisions: 0,
        }),
        makeMockFinancialYear({
          id: 'fy-2025-newer',
          fiscalYear: 2025,
          revenue: 100,
          productionOrOperatingRevenue: 100,
          purchases: 500,
          externalExpenses: 500,
          personnelCosts: 500,
          depreciationAndProvisions: 0,
        }),
      ],
    });
    renderGuaranteeRoute(<GuaranteeFinderPage />, {
      route: '/guarantees/finder',
      pathPattern: '/guarantees/finder',
      workspaceCtx: makeMockWorkspaceContext({ workspace: sparseWs }),
    });
    await waitFor(() => {
      expect(screen.getAllByText(/16-Question Guided Eligibility Check/i).length).toBeGreaterThan(0);
    });
  });

  it('covers async workspace hydration branches, partial outcome groups, operations_admin checklist button, and null catalogue in browse mode', async () => {
    // Assessment with only 1 outcome bucket -> hits `if (items.length === 0) return null;` for the other 3 buckets
    const singleBucketAssessment: EligibilityAssessment = {
      ...SAMPLE_ASSESSMENT,
      results: [SAMPLE_ASSESSMENT.results[0]],
    };
    installCatalogueFetch(makeMockCatalogue(), async (url) => {
      if (url === '/api/guarantees/assessments') {
        return makeJsonResponse({ assessment: singleBucketAssessment }, 200);
      }
      return null;
    });

    // 1. Start with session present & workspace=null (covers `(workspace?.applications ?? []).length`), then hydrate company with all fields
    const unhydratedCtx = makeMockWorkspaceContext({
      workspace: null,
      session: { userId: 'usr-admin-1', orgId: 'org-platform-admin', role: 'operations_admin', token: 'tok' },
      activeUser: null,
      activeOrg: null,
    });
    const adminWs = makeMockWorkspace({
      actor: {
        userId: 'usr-admin-1',
        userName: 'Ops Admin',
        organizationId: 'org-platform-admin',
        accountType: 'partner',
        role: 'operations_admin',
      },
    });
    const hydratedAdminCtx = makeMockWorkspaceContext({ workspace: adminWs });

    let activeCtx = unhydratedCtx;
    vi.spyOn(WorkspaceContextModule, 'useWorkspace').mockImplementation(() => activeCtx);
    window.localStorage.setItem('gbfp_module_lang_v1', 'en');
    dismissWelcomeForUser('usr-admin-1');

    const { rerender, unmount: unmount1 } = render(
      <LanguageProvider>
        <WorkflowCurrencyProvider>
          <MemoryRouter initialEntries={['/guarantees/finder']}>
            <GuideProvider>
              <LocationProbe />
              <Routes>
                <Route path="/guarantees/finder" element={<GuaranteeFinderPage />} />
              </Routes>
            </GuideProvider>
          </MemoryRouter>
        </WorkflowCurrencyProvider>
      </LanguageProvider>
    );

    // Hydrate workspace -> triggers useEffect populating companyAgeYears, annualTurnover, balanceSheetTotal from company
    activeCtx = hydratedAdminCtx;
    rerender(
      <LanguageProvider>
        <WorkflowCurrencyProvider>
          <MemoryRouter initialEntries={['/guarantees/finder']}>
            <GuideProvider>
              <LocationProbe />
              <Routes>
                <Route path="/guarantees/finder" element={<GuaranteeFinderPage />} />
              </Routes>
            </GuideProvider>
          </MemoryRouter>
        </WorkflowCurrencyProvider>
      </LanguageProvider>
    );

    // Run assessment as operations_admin (accountType='partner') -> hits `workspace?.actor.role === 'operations_admin'` and `items.length === 0`
    fireEvent.click(screen.getByRole('button', { name: /Evaluate Indicative Match/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Start Checklist/i })).toBeInTheDocument();
    });
    unmount1();

    // 2. Hydrate from workspace=null to company with null annualTurnover/balanceSheetTotal -> falls back to latestFy.revenue & latestFySummary.totalAssets
    const fyFallbackWs = makeMockWorkspace({
      companies: [
        makeMockCompany({
          id: 'comp-fy-fallback',
          incorporationYear: 0,
          annualTurnover: null,
          balanceSheetTotal: null,
        }),
      ],
      financialYears: [makeMockFinancialYear({ id: 'fy-fallback', companyId: 'comp-fy-fallback' })],
    });
    activeCtx = unhydratedCtx;
    const { rerender: rerender2, unmount: unmount2 } = render(
      <LanguageProvider>
        <WorkflowCurrencyProvider>
          <MemoryRouter initialEntries={['/guarantees/finder']}>
            <GuideProvider>
              <LocationProbe />
              <Routes>
                <Route path="/guarantees/finder" element={<GuaranteeFinderPage />} />
              </Routes>
            </GuideProvider>
          </MemoryRouter>
        </WorkflowCurrencyProvider>
      </LanguageProvider>
    );
    activeCtx = makeMockWorkspaceContext({ workspace: fyFallbackWs });
    rerender2(
      <LanguageProvider>
        <WorkflowCurrencyProvider>
          <MemoryRouter initialEntries={['/guarantees/finder']}>
            <GuideProvider>
              <LocationProbe />
              <Routes>
                <Route path="/guarantees/finder" element={<GuaranteeFinderPage />} />
              </Routes>
            </GuideProvider>
          </MemoryRouter>
        </WorkflowCurrencyProvider>
      </LanguageProvider>
    );
    unmount2();

    // 3. Hydrate from workspace=null to company with null annualTurnover/balanceSheetTotal and NO financialYears -> falls back to null
    const noFyWs = makeMockWorkspace({
      companies: [
        makeMockCompany({
          id: 'comp-no-fy',
          incorporationYear: 0,
          annualTurnover: null,
          balanceSheetTotal: null,
        }),
      ],
      financialYears: [],
    });
    activeCtx = unhydratedCtx;
    const { rerender: rerender3, unmount: unmount3 } = render(
      <LanguageProvider>
        <WorkflowCurrencyProvider>
          <MemoryRouter initialEntries={['/guarantees/finder']}>
            <GuideProvider>
              <LocationProbe />
              <Routes>
                <Route path="/guarantees/finder" element={<GuaranteeFinderPage />} />
              </Routes>
            </GuideProvider>
          </MemoryRouter>
        </WorkflowCurrencyProvider>
      </LanguageProvider>
    );
    activeCtx = makeMockWorkspaceContext({ workspace: noFyWs });
    rerender3(
      <LanguageProvider>
        <WorkflowCurrencyProvider>
          <MemoryRouter initialEntries={['/guarantees/finder']}>
            <GuideProvider>
              <LocationProbe />
              <Routes>
                <Route path="/guarantees/finder" element={<GuaranteeFinderPage />} />
              </Routes>
            </GuideProvider>
          </MemoryRouter>
        </WorkflowCurrencyProvider>
      </LanguageProvider>
    );
    unmount3();

    // 4. Null catalogue in Browse Mode -> hits `(catalogue?.countries ?? []).map`
    vi.spyOn(GuaranteesCatalogueHookModule, 'useGuaranteesCatalogue').mockReturnValue({
      catalogue: null,
      loading: true,
      error: null,
      includeDemo: true,
      setIncludeDemo: vi.fn(),
      compareIds: [],
      setCompareIds: vi.fn(),
      toggleCompare: vi.fn().mockReturnValue({ ok: true }),
      clearCompare: vi.fn(),
      refreshCatalogue: vi.fn().mockResolvedValue(undefined),
    });
    renderGuaranteeRoute(<GuaranteeFinderPage />, {
      route: '/guarantees/finder',
      pathPattern: '/guarantees/finder',
    });
    fireEvent.click(screen.getByRole('button', { name: /Browse All Catalogue Programmes/i }));
    expect(screen.getByText(/No programmes match your current filters/i)).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// 9. TradeProtectionPage
// ---------------------------------------------------------------------------
describe('TradeProtectionPage', () => {
  it('supports URL query params, validation, matching API (populated & empty), insurer availability statuses, and French locale', async () => {
    let matchCount = 0;
    const products: InsuranceProduct[] = [
      {
        id: 'tci-prod-1',
        providerId: 'prov-tci-allianz',
        name: 'Whole Turnover Export Cover',
        productType: 'export_credit_insurance',
        categoryGroup: 'trade_credit',
        supportedCountries: ['CH', 'FR'],
        coversDomestic: true,
        coversExport: true,
        minTurnoverCurrency: 'CHF',
        minAnnualTurnover: 500000,
        summary: 'Covers domestic and cross-border B2B receivables.',
        officialSourceUrl: 'https://allianz-trade.com/export',
        lastVerifiedAt: '2026-03-01T00:00:00Z',
        status: 'active',
        isDemo: false,
      },
      {
        id: 'tci-prod-2',
        providerId: 'prov-demo-tci',
        name: 'Demo Single Buyer Cover',
        productType: 'single_buyer_tci',
        categoryGroup: 'trade_credit',
        supportedCountries: ['CH'],
        coversDomestic: false,
        coversExport: false,
        minTurnoverCurrency: null,
        minAnnualTurnover: null,
        summary: 'Illustrative single-buyer policy.',
        officialSourceUrl: null,
        lastVerifiedAt: null,
        status: 'active',
        isDemo: true,
      },
    ];

    installCatalogueFetch(makeMockCatalogue(), async (url) => {
      if (url === '/api/guarantees/trade-protection/match') {
        matchCount += 1;
        if (matchCount === 1) {
          return makeJsonResponse({
            products,
            providers: [],
            verifiedMatchCount: 1,
            message: 'Matched 2 trade credit protection options.',
          });
        }
        return makeJsonResponse({
          products: [],
          providers: [],
          verifiedMatchCount: 0,
          message: 'No verified products available for this selection.',
        });
      }
      return null;
    });

    const { unmount } = renderGuaranteeRoute(<TradeProtectionPage />, {
      route: '/guarantees/trade-protection?country=fr&need=domestic',
      pathPattern: '/guarantees/trade-protection',
      initialIncludeDemo: true,
    });

    await waitFor(() => {
      expect(screen.getByText(/Availability Status \(FR\)/i)).toBeInTheDocument();
    });
    // Allianz has FR: 'unavailable', Coface has {} -> 'requires_confirmation', Demo has only CH -> 'requires_confirmation'
    expect(screen.getByText('Unavailable')).toBeInTheDocument();
    expect(screen.getAllByText('Requires Confirmation').length).toBeGreaterThan(0);

    // Switch country to CH -> Allianz shows 'Verified'
    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: 'both' } });
    fireEvent.change(selects[1], { target: { value: 'CH' } });
    expect(screen.getAllByText('Verified').length).toBeGreaterThan(0);

    // Enter annual turnover without currency -> shows CurrencyRequiredBanner & disables button
    const turnoverInput = screen.getByRole('spinbutton');
    fireEvent.change(turnoverInput, { target: { value: '1500000' } });
    expect(screen.getByRole('status')).toBeInTheDocument();
    const submitBtn = screen.getByRole('button', { name: /Check Verified Coverage Options/i });
    expect(submitBtn).toBeDisabled();

    // Select turnover currency -> enables submit -> Match 1 (populated products)
    fireEvent.change(screen.getByLabelText(/Turnover Currency/i), { target: { value: 'CHF' } });
    expect(submitBtn).not.toBeDisabled();
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('Matched 2 trade credit protection options.')).toBeInTheDocument();
    });
    expect(screen.getByText('Whole Turnover Export Cover')).toBeInTheDocument();
    expect(screen.getByText('Demo Single Buyer Cover')).toBeInTheDocument();

    // Clear turnover -> Match 2 (empty products)
    fireEvent.change(turnoverInput, { target: { value: '' } });
    fireEvent.click(submitBtn);
    await waitFor(() => {
      expect(screen.getByText('No verified products available for this selection.')).toBeInTheDocument();
    });

    // Check 5-instrument table & ECA reference
    expect(screen.getByText('Trade Credit Insurance')).toBeInTheDocument();
    expect(screen.getByText(/SERV Swiss Export Risk Insurance/i)).toBeInTheDocument();
    unmount();

    // French locale with invalid need param and includeDemo=false
    renderGuaranteeRoute(<TradeProtectionPage />, {
      route: '/guarantees/trade-protection?need=invalid',
      pathPattern: '/guarantees/trade-protection',
      lang: 'fr',
      initialIncludeDemo: false,
    });
    await waitFor(() => {
      expect(screen.getByText(/Assurance-crédit et couverture export/i)).toBeInTheDocument();
    });
    expect(screen.queryByText('Demo Export Insurer')).not.toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// 10. GuaranteeApplicationsPage
// ---------------------------------------------------------------------------
describe('GuaranteeApplicationsPage', () => {
  it('renders list view, creates checklist (standalone & linked + error + empty guard), and handles empty state', async () => {
    installCatalogueFetch();
    const apiRequest = vi
      .fn()
      .mockResolvedValueOnce({ guaranteeApplication: { id: 'gapp-new-1' } })
      .mockRejectedValueOnce(new Error('Create failed'));
    const wsCtx = makeMockWorkspaceContext({ apiRequest });

    const { unmount } = renderGuaranteeRoute(<GuaranteeApplicationsPage />, {
      route: '/guarantees/applications',
      pathPattern: '/guarantees/applications',
      workspaceCtx: wsCtx,
    });

    await waitFor(() => {
      expect(screen.getByText(/Active & Draft Guarantee Checklists \(2\)/i)).toBeInTheDocument();
    });
    expect(screen.getByText('Standalone')).toBeInTheDocument();
    expect(screen.getByText('Shared with consent')).toBeInTheDocument();
    expect(screen.getByText('Private to company')).toBeInTheDocument();
    expect(screen.getByText('Partner-Confirmed')).toBeInTheDocument();
    expect(screen.getByText('custom unknown status')).toBeInTheDocument();

    // Submit form with empty programmeId -> hits early return guard
    const form = screen.getByRole('button', { name: /Create Checklist/i }).closest('form')!;
    fireEvent.submit(form);
    expect(apiRequest).not.toHaveBeenCalled();

    // Select programme, linked financing app, toggle consent, and submit -> navigates to new checklist
    const [progSelect, finSelect] = screen.getAllByRole('combobox');
    fireEvent.change(progSelect, { target: { value: 'prog-ch-verified' } });
    fireEvent.change(finSelect, { target: { value: 'FIN-2026-000145' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /Grant consent immediately/i }));
    fireEvent.click(screen.getByRole('button', { name: /Create Checklist/i }));

    await waitFor(() => {
      expect(screen.getByTestId('location-probe')).toHaveTextContent('/guarantees/applications/gapp-new-1');
    });
    unmount();

    // Second render: standalone create failure (covers catch & undefined linkedFin branches)
    renderGuaranteeRoute(<GuaranteeApplicationsPage />, {
      route: '/guarantees/applications',
      pathPattern: '/guarantees/applications',
      workspaceCtx: wsCtx,
    });
    await waitFor(() => {
      expect(screen.getAllByRole('combobox').length).toBeGreaterThan(0);
    });
    fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: 'prog-demo-1' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Checklist/i }));
    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledTimes(2);
    });
  });

  it('renders empty list view and not-found detail view (FR)', async () => {
    installCatalogueFetch();
    const emptyWs = makeMockWorkspace({ guaranteeApplications: [] });

    const { unmount } = renderGuaranteeRoute(<GuaranteeApplicationsPage />, {
      route: '/guarantees/applications',
      pathPattern: '/guarantees/applications',
      lang: 'fr',
      workspaceCtx: makeMockWorkspaceContext({ workspace: emptyWs }),
    });
    await waitFor(() => {
      expect(screen.getByText(/Aucune liste de contrôle pour le moment/i)).toBeInTheDocument();
    });
    unmount();

    renderGuaranteeRoute(<GuaranteeApplicationsPage />, {
      route: '/guarantees/applications/missing-id',
      pathPattern: '/guarantees/applications/:id',
      lang: 'fr',
      workspaceCtx: makeMockWorkspaceContext({ session: null, workspace: null }),
    });
    await waitFor(() => {
      expect(screen.getByText('Liste de contrôle introuvable')).toBeInTheDocument();
    });
  });

  it('renders detail view: patches status/financing/consent/notes, links vault file, uploads file to vault, handles errors & zero bank reviews', async () => {
    installCatalogueFetch();
    const apiRequest = vi
      .fn()
      .mockResolvedValueOnce({}) // status patch
      .mockResolvedValueOnce({}) // linked financing patch
      .mockResolvedValueOnce({}) // consent patch
      .mockResolvedValueOnce({}) // save note (before editing)
      .mockRejectedValueOnce(new Error('Patch failed')) // save note after editing -> catch
      .mockResolvedValueOnce({}) // link vault success
      .mockRejectedValueOnce(new Error('Link failed')) // link vault fail -> catch
      .mockResolvedValueOnce({}); // link-vault after upload

    const uploadDocument = vi
      .fn()
      .mockResolvedValueOnce({ document: { id: 'doc-up-1', filename: 'vendor-quote.pdf' } })
      .mockRejectedValueOnce(new Error('Upload fail'));

    const wsCtx = makeMockWorkspaceContext({ apiRequest, uploadDocument });

    const { unmount } = renderGuaranteeRoute(<GuaranteeApplicationsPage />, {
      route: '/guarantees/applications/gapp-1',
      pathPattern: '/guarantees/applications/:id',
      workspaceCtx: wsCtx,
    });

    await waitFor(() => {
      expect(screen.getByText(/Checklist readiness:/i)).toBeInTheDocument();
    });
    expect(screen.getByText('Helvetia Commercial Bank')).toBeInTheDocument();
    expect(screen.getByText('Atlantic Credit')).toBeInTheDocument();
    expect(screen.getByText(/Checklist initialized for Swiss Federal SME Guarantee/i)).toBeInTheDocument();

    // Patch manualStatus, linkedFinancingApplicationId, consentSharedWithBanks
    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: 'submitted_to_bank_partner' } });
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(1));

    fireEvent.change(selects[1], { target: { value: 'FIN-2026-MINIMAL' } });
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(2));

    fireEvent.click(screen.getByRole('checkbox', { name: /Consent to share with banks/i }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(3));

    // Save Note before typing (notesDraft is null -> uses selectedApp.notes)
    fireEvent.click(screen.getByRole('button', { name: /Save Note/i }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(4));

    // Type note and click Save Note -> hits patch catch
    const noteInput = screen.getByPlaceholderText(/Record submission dates/i);
    fireEvent.change(noteInput, { target: { value: 'Updated ref #42' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Note/i }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(5));

    // Click Link Vault File without choosing doc -> error toast
    const linkButtons = screen.getAllByRole('button', { name: /Link Vault File/i });
    fireEvent.click(linkButtons[0]);
    expect(wsCtx.toast).toHaveBeenCalledWith('Choose an existing Document Vault file first.', 'error');

    // Choose doc in slot-2 dropdown & link (success, then error)
    const slotSelects = selects.slice(2);
    fireEvent.change(slotSelects[1], { target: { value: 'doc-vault-1' } });
    fireEvent.click(linkButtons[1]);
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(6));

    fireEvent.click(linkButtons[1]);
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(7));

    // Direct upload to Vault & Link: empty file list -> early return, then valid file -> success, then fail -> catch
    const fileInputs = document.querySelectorAll<HTMLInputElement>('input[type="file"]');
    fireEvent.change(fileInputs[1], { target: { files: [] } });
    expect(uploadDocument).not.toHaveBeenCalled();

    const file = new File(['pdf-bytes'], 'vendor-quote.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInputs[1], { target: { files: [file] } });
    await waitFor(() => {
      expect(wsCtx.refreshWorkspace).toHaveBeenCalled();
    });

    fireEvent.change(fileInputs[0], { target: { files: [file] } });
    await waitFor(() => {
      expect(uploadDocument).toHaveBeenCalledTimes(2);
    });
    unmount();

    // Detail view for gapp-3 with requestedFinancingAmount set but estimated amounts null, no notes, and 0 bank reviews (FR)
    const wsNoReviews = makeMockWorkspace({
      guaranteeApplications: [
        makeMockGuaranteeApp({
          id: 'gapp-3',
          linkedFinancingApplicationId: undefined,
          financingCurrency: null,
          requestedFinancingAmount: 250000,
          estimatedCoveredAmount: null,
          estimatedUncoveredAmount: null,
          notes: undefined,
        }),
        makeMockGuaranteeApp({
          id: 'gapp-4',
          linkedFinancingApplicationId: undefined,
          financingCurrency: 'EUR',
          requestedFinancingAmount: 250000,
          estimatedCoveredAmount: null,
          estimatedUncoveredAmount: null,
          notes: undefined,
        }),
      ],
      guaranteeApplicationDocuments: [
        {
          id: 'slot-only',
          guaranteeApplicationId: 'gapp-3',
          documentName: 'Business Plan',
          category: '',
          isMandatory: true,
          status: 'missing',
          updatedAt: '2026-03-02T00:00:00Z',
        },
      ],
      bankGuaranteeReviews: [],
    });
    const wsCtx3 = makeMockWorkspaceContext({ workspace: wsNoReviews, apiRequest: vi.fn().mockResolvedValue({}) });
    const { unmount: unmount3 } = renderGuaranteeRoute(<GuaranteeApplicationsPage />, {
      route: '/guarantees/applications/gapp-3',
      pathPattern: '/guarantees/applications/:id',
      lang: 'fr',
      workspaceCtx: wsCtx3,
    });
    await waitFor(() => {
      expect(
        screen.getByText(/Aucun examen de garantie enregistré par un prêteur/i)
      ).toBeInTheDocument();
    });
    // Click Save Note when both notesDraft and selectedApp.notes are null/undefined -> sends ''
    fireEvent.click(screen.getByRole('button', { name: /Enregistrer/i }));
    await waitFor(() => {
      expect(wsCtx3.apiRequest).toHaveBeenCalled();
    });

    // Trigger upload on gapp-3 where linkedFinancingApplicationId is undefined AND financingCurrency is null -> sends GENERAL-VAULT & 'EUR'
    const fileInput3 = document.querySelector<HTMLInputElement>('input[type="file"]')!;
    fireEvent.change(fileInput3, { target: { files: [file] } });
    await waitFor(() => {
      expect(wsCtx3.uploadDocument).toHaveBeenCalled();
    });
    unmount3();

    // Render gapp-4 where financingCurrency='EUR' and requestedFinancingAmount=250000 but estimatedCovered/Uncovered are null -> renders rc
    renderGuaranteeRoute(<GuaranteeApplicationsPage />, {
      route: '/guarantees/applications/gapp-4',
      pathPattern: '/guarantees/applications/:id',
      lang: 'fr',
      workspaceCtx: wsCtx3,
    });
    await waitFor(() => {
      expect(screen.getByText(/Ligne de financement liée/i)).toBeInTheDocument();
    });
  });
});

// ---------------------------------------------------------------------------
// 11. GuaranteeCuratorAdminPage
// ---------------------------------------------------------------------------
describe('GuaranteeCuratorAdminPage', () => {
  it('blocks non-curator users with Access Restricted message', async () => {
    installCatalogueFetch();
    const nonCuratorCtx = makeMockWorkspaceContext(); // business_owner, canCurateGuarantees=false

    renderGuaranteeRoute(<GuaranteeCuratorAdminPage />, {
      route: '/admin/guarantees',
      pathPattern: '/admin/guarantees',
      workspaceCtx: nonCuratorCtx,
    });

    await waitFor(() => {
      expect(
        screen.getByText(/Unauthorized: your account does not hold Catalogue Curator permissions/i)
      ).toBeInTheDocument();
    });
  });

  it('allows designated non-admin curator without exposing Curator Permissions tab', async () => {
    // Also use catalogue with ONLY demo institutions so first non-demo institution is undefined
    const demoOnlyInstCat = makeMockCatalogue({
      institutions: [
        {
          id: 'inst-demo-only',
          countryCode: 'CH',
          name: 'Demo Inst Only',
          shortName: 'Demo',
          officialDomain: 'demo.invalid',
          officialUrl: 'https://example.invalid',
          institutionKind: 'demo_institution',
          verificationStatus: 'verified',
          lastVerifiedAt: null,
          verifiedBy: null,
          notes: '',
          isDemo: true,
        },
      ],
    });
    installCatalogueFetch(demoOnlyInstCat);
    const curatorWs = makeMockWorkspace();
    const curatorCtx = makeMockWorkspaceContext({
      workspace: curatorWs,
      activeUser: { ...curatorWs.users[1], canCurateGuarantees: true },
    });

    renderGuaranteeRoute(<GuaranteeCuratorAdminPage />, {
      route: '/admin/guarantees',
      pathPattern: '/admin/guarantees',
      workspaceCtx: curatorCtx,
    });

    await waitFor(() => {
      expect(screen.getByText('Guarantee Catalogue Curator Console')).toBeInTheDocument();
    });
    expect(screen.queryByRole('button', { name: /Curator Permissions/i })).not.toBeInTheDocument();
  });

  it('exercises full Operations Admin console: catalogue CRUD, edit/verify, config, CSV/JSON import, curator permissions, and DEMO clear modal (success & error)', async () => {
    installCatalogueFetch();

    const apiResponses: Array<() => Promise<unknown>> = [
      // 1. Create programme (with URL -> active)
      () => Promise.resolve({}),
      // 2. Create programme (without URL -> requires_confirmation)
      () => Promise.resolve({}),
      // 3. Create programme error
      () => Promise.reject(new Error('Create fail')),
      // 4. Save programme edit success
      () => Promise.resolve({}),
      // 5. Save programme edit error
      () => Promise.reject(new Error('Edit fail')),
      // 6. Record verification success
      () => Promise.resolve({}),
      // 7. Record verification error
      () => Promise.reject(new Error('Verify fail')),
      // 8. Save config success
      () => Promise.resolve({}),
      // 9. Save config error
      () => Promise.reject(new Error('Config fail')),
      // 10. Import preview success
      () =>
        Promise.resolve({
          rows: [
            {
              rowIndex: 1,
              valid: true,
              errors: [],
              programme: { name: 'Imported SME Line', countryCode: 'CH', status: 'active' },
            },
            {
              rowIndex: 2,
              valid: false,
              errors: ['Missing programme name'],
            },
          ],
        }),
      // 11. Import preview error
      () => Promise.reject(new Error('Preview fail')),
      // 12. Import commit success
      () => Promise.resolve({ importedCount: 1, skippedCount: 1 }),
      // 13. Import preview again before commit error
      () =>
        Promise.resolve({
          rows: [
            {
              rowIndex: 1,
              valid: true,
              errors: [],
              programme: { name: 'Imported SME Line', countryCode: 'CH', status: 'active' },
            },
          ],
        }),
      // 14. Import commit error
      () => Promise.reject(new Error('Commit fail')),
      // 15. Toggle curator user success
      () => Promise.resolve({}),
      // 16. Toggle curator user error
      () => Promise.reject(new Error('Toggle fail')),
      // 17. Clear DEMO data success
      () => Promise.resolve({ removedProgrammes: 3, removedApplications: 1 }),
      // 18. Clear DEMO data error
      () => Promise.reject(new Error('Clear fail')),
    ];

    const apiRequest = vi.fn(() => {
      const next = apiResponses.shift();
      return next ? next() : Promise.resolve({});
    }) as unknown as MockWorkspaceCtx['apiRequest'];

    const adminWs = makeMockWorkspace({
      actor: {
        userId: 'usr-admin-1',
        userName: 'Ops Admin',
        organizationId: 'org-platform-admin',
        accountType: 'partner',
        role: 'operations_admin',
      },
    });
    const adminCtx = makeMockWorkspaceContext({
      workspace: adminWs,
      activeUser: adminWs.users[0],
      apiRequest,
    });

    renderGuaranteeRoute(<GuaranteeCuratorAdminPage />, {
      route: '/admin/guarantees',
      pathPattern: '/admin/guarantees',
      workspaceCtx: adminCtx,
      initialIncludeDemo: true,
    });

    await waitFor(() => {
      expect(screen.getByText('Swiss Federal SME Guarantee')).toBeInTheDocument();
    });

    // --- Tab 1: Catalogue ---
    // Create form: empty name -> early return guard
    const createBtn = screen.getByRole('button', { name: /^Create$/i });
    const createForm = createBtn.closest('form')!;
    fireEvent.submit(createForm);
    expect(apiRequest).not.toHaveBeenCalled();

    // Fill create form with official URL -> active
    const nameInput = screen.getByPlaceholderText('Programme name');
    const urlInput = screen.getByPlaceholderText('Official URL (optional)');
    const createSelects = within(createForm).getAllByRole('combobox');
    fireEvent.change(nameInput, { target: { value: 'New Federal Scheme' } });
    fireEvent.change(createSelects[0], { target: { value: 'BE' } });
    fireEvent.change(createSelects[1], { target: { value: 'inst-be-pmv' } });
    fireEvent.change(urlInput, { target: { value: 'https://pmv.eu/new' } });
    fireEvent.submit(createForm);
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(1));

    // Create without URL -> requires_confirmation
    fireEvent.change(nameInput, { target: { value: 'Draft Unverified Scheme' } });
    fireEvent.change(urlInput, { target: { value: '' } });
    fireEvent.submit(createForm);
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(2));

    // Create error path
    fireEvent.change(nameInput, { target: { value: 'Failing Scheme' } });
    fireEvent.submit(createForm);
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(3));

    // Filter by text (name & countryCode) and staleOnly checkbox
    const searchInput = screen.getByPlaceholderText(/Filter by programme name or country/i);
    fireEvent.change(searchInput, { target: { value: 'be' } });
    expect(screen.getByText('PMV Closed Guarantee Line')).toBeInTheDocument();
    fireEvent.change(searchInput, { target: { value: '' } });

    const staleCheckbox = screen.getByRole('checkbox', { name: /Show unverified \/ stale only/i });
    fireEvent.click(staleCheckbox);
    expect(screen.getByText('Unverified Cantonal Pilot')).toBeInTheDocument();
    expect(screen.getAllByText('Needs verification').length).toBeGreaterThan(0);
    fireEvent.click(staleCheckbox);

    // Open Edit / Verify drawer for unverified programme (status === 'requires_confirmation' -> verifyStatus='active')
    const unverifiedRow = screen.getByText('Unverified Cantonal Pilot').closest('tr')!;
    fireEvent.click(within(unverifiedRow).getByRole('button', { name: /Edit \/ Verify/i }));
    expect(screen.getByText(/Edit & Verify: Unverified Cantonal Pilot/i)).toBeInTheDocument();

    // Edit every field in drawer (number & empty string -> null)
    const editForm = screen.getByRole('button', { name: /Save Parameters/i }).closest('form')!;
    const editStatusSel = within(editForm).getByRole('combobox');
    fireEvent.change(editStatusSel, { target: { value: 'active' } });
    const editNumInputs = within(editForm).getAllByRole('spinbutton');
    fireEvent.change(editNumInputs[0], { target: { value: '80' } });
    fireEvent.change(editNumInputs[0], { target: { value: '' } });
    fireEvent.change(editNumInputs[1], { target: { value: '500000' } });
    fireEvent.change(editNumInputs[1], { target: { value: '' } });
    const ccyInput = within(editForm).getByPlaceholderText('CCY');
    fireEvent.change(ccyInput, { target: { value: 'chf' } });
    fireEvent.change(ccyInput, { target: { value: '' } });
    const editUrlInput = editForm.querySelector<HTMLInputElement>('input[type="url"]')!;
    fireEvent.change(editUrlInput, { target: { value: 'https://official.ch' } });
    fireEvent.change(editUrlInput, { target: { value: '' } });

    // Save edit success (closes drawer)
    fireEvent.submit(editForm);
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(4));
    expect(screen.queryByText(/Edit & Verify:/i)).not.toBeInTheDocument();

    // Open Edit / Verify for paused programme (status !== 'requires_confirmation')
    const pausedRow = screen.getByText('Swiss Net Loss Protection').closest('tr')!;
    fireEvent.click(within(pausedRow).getByRole('button', { name: /Edit \/ Verify/i }));

    // Save edit error (drawer stays open)
    const editForm2 = screen.getByRole('button', { name: /Save Parameters/i }).closest('form')!;
    fireEvent.submit(editForm2);
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(5));

    // Record verification: edit verify URL & status select, then submit (success -> closes)
    const verifyUrlInput = screen.getByPlaceholderText('https://official-institution.example/programme');
    fireEvent.change(verifyUrlInput, { target: { value: 'https://cautionnementromand.ch/verified' } });
    const verifyStatusSel = verifyUrlInput.closest('.border-t')!.querySelector('select')!;
    fireEvent.change(verifyStatusSel, { target: { value: 'active' } });
    fireEvent.click(screen.getByRole('button', { name: /Record verification/i }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(6));

    // Re-open, test Record verification error, then Close button
    fireEvent.click(within(pausedRow).getByRole('button', { name: /Edit \/ Verify/i }));
    fireEvent.click(screen.getByRole('button', { name: /Record verification/i }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(7));
    fireEvent.click(screen.getByRole('button', { name: /^Close$/i }));
    expect(screen.queryByText(/Edit & Verify:/i)).not.toBeInTheDocument();

    // --- Tab 2: Config ---
    fireEvent.click(screen.getByRole('button', { name: /Rules, Stale Threshold & Cantons/i }));
    const cfgNumInputs = screen.getAllByRole('spinbutton');
    // Test valid number AND 0/empty fallback defaults (|| 90, || 5, || 249)
    fireEvent.change(cfgNumInputs[0], { target: { value: '0' } });
    fireEvent.change(cfgNumInputs[0], { target: { value: '120' } });
    fireEvent.change(cfgNumInputs[1], { target: { value: '0' } });
    fireEvent.change(cfgNumInputs[1], { target: { value: '6' } });
    fireEvent.change(cfgNumInputs[2], { target: { value: '0' } });
    fireEvent.change(cfgNumInputs[2], { target: { value: '250' } });

    // Change a Swiss canton routing select
    const cantonSelects = screen.getAllByRole('combobox');
    fireEvent.change(cantonSelects[0], { target: { value: 'inst-ch-saffa' } });

    // Save config success + error
    fireEvent.click(screen.getByRole('button', { name: /Save Configuration/i }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(8));
    fireEvent.click(screen.getByRole('button', { name: /Save Configuration/i }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(9));

    // --- Tab 3: Bulk Import ---
    fireEvent.click(screen.getByRole('button', { name: /Bulk CSV \/ JSON Import/i }));
    const formatSel = screen.getByRole('combobox');
    fireEvent.change(formatSel, { target: { value: 'json' } });
    fireEvent.change(formatSel, { target: { value: 'csv' } });
    const textarea = screen.getByRole('textbox');
    fireEvent.change(textarea, {
      target: { value: 'name,countryCode\nImported SME Line,CH\n,INVALID' },
    });

    // Preview success (shows valid + invalid rows)
    fireEvent.click(screen.getByRole('button', { name: /Preview & Validate/i }));
    await waitFor(() => {
      expect(screen.getByText('Imported SME Line (CH)')).toBeInTheDocument();
    });
    expect(screen.getByText('Missing programme name')).toBeInTheDocument();

    // Preview error
    fireEvent.click(screen.getByRole('button', { name: /Preview & Validate/i }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(11));

    // Commit valid rows success
    fireEvent.click(screen.getByRole('button', { name: /Commit Valid Rows/i }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(12));

    // Preview again then Commit error
    fireEvent.click(screen.getByRole('button', { name: /Preview & Validate/i }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(13));
    fireEvent.click(screen.getByRole('button', { name: /Commit Valid Rows/i }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(14));

    // --- Tab 4: Curator Permissions (isAdmin) ---
    fireEvent.click(screen.getByRole('button', { name: /Curator Permissions/i }));
    expect(screen.getByText('Always Curator (Admin)')).toBeInTheDocument();
    expect(screen.getByText('Independent Analyst')).toBeInTheDocument();

    const curatorCheckboxes = screen.getAllByRole('checkbox', { name: /Catalogue Curator/i });
    // Toggle success + toggle error
    fireEvent.click(curatorCheckboxes[0]);
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(15));
    fireEvent.click(curatorCheckboxes[0]);
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(16));

    // --- Delete All DEMO Guarantee Data ConfirmModal ---
    const clearHeaderBtn = screen.getByRole('button', { name: /Delete All DEMO Guarantee Data/i });
    fireEvent.click(clearHeaderBtn);
    const dialog = screen.getByRole('dialog');
    // Cancel modal first
    fireEvent.click(within(dialog).getByRole('button', { name: /Cancel/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Open & Confirm -> success
    fireEvent.click(clearHeaderBtn);
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: /Delete All DEMO Guarantee Data/i,
      })
    );
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(17));

    // Open & Confirm -> error
    fireEvent.click(clearHeaderBtn);
    fireEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: /Delete All DEMO Guarantee Data/i,
      })
    );
    await waitFor(() => expect(apiRequest).toHaveBeenCalledTimes(18));
  });

  it('handles Curator Permissions tab gracefully when workspace.users or workspace.memberships are undefined', async () => {
    installCatalogueFetch();
    const baseAdminWs = makeMockWorkspace({
      actor: {
        userId: 'usr-admin-1',
        userName: 'Ops Admin',
        organizationId: 'org-platform-admin',
        accountType: 'partner',
        role: 'operations_admin',
      },
    });

    // 1. users undefined -> hits `(workspace?.users ?? [])`
    const wsNoUsers = {
      ...baseAdminWs,
      users: undefined as unknown as WorkspacePayload['users'],
    };
    const { unmount } = renderGuaranteeRoute(<GuaranteeCuratorAdminPage />, {
      route: '/admin/guarantees',
      pathPattern: '/admin/guarantees',
      workspaceCtx: makeMockWorkspaceContext({
        workspace: wsNoUsers,
        activeUser: baseAdminWs.users[0],
      }),
    });
    await waitFor(() => {
      expect(screen.getByText('Swiss Federal SME Guarantee')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Curator Permissions/i }));
    expect(screen.getByText(/Assign Guarantee Catalogue Curator Permission/i)).toBeInTheDocument();
    unmount();

    // 2. memberships undefined -> hits `(workspace?.memberships ?? [])`
    const wsNoMemberships = {
      ...baseAdminWs,
      memberships: undefined as unknown as WorkspacePayload['memberships'],
    };
    renderGuaranteeRoute(<GuaranteeCuratorAdminPage />, {
      route: '/admin/guarantees',
      pathPattern: '/admin/guarantees',
      workspaceCtx: makeMockWorkspaceContext({
        workspace: wsNoMemberships,
        activeUser: baseAdminWs.users[0],
      }),
    });
    await waitFor(() => {
      expect(screen.getByText('Swiss Federal SME Guarantee')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Curator Permissions/i }));
    expect(screen.getByText('Lukas Meyer')).toBeInTheDocument();
  });
});
