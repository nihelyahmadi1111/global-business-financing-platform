import type {
  BusinessInsuranceCategory,
  GuaranteeConfig,
  GuaranteeCountry,
  GuaranteeInstitution,
  GuaranteeProgramme,
  GuaranteeRegion,
  InsuranceProvider,
} from '../types/guarantees.ts';

export const GUARANTEE_COUNTRIES: GuaranteeCountry[] = [
  {
    code: 'CH',
    name: 'Switzerland',
    regionCluster: 'DACH',
    defaultCurrency: 'CHF',
    isEuMember: false,
    hasRegionalRouting: true,
    regionalRoutingLabel: 'Canton-based Cautionnement / Bürgschaft cooperative',
    notes: 'Canton determines primary federal-recognized SME guarantee cooperative; SAFFA provides national women-entrepreneur cover; SERV covers export risks.',
  },
  {
    code: 'FR',
    name: 'France',
    regionCluster: 'Western Europe',
    defaultCurrency: 'EUR',
    isEuMember: true,
    hasRegionalRouting: false,
    notes: 'Public and mutual credit guarantees operated primarily via Bpifrance, SIAGI, SOCAMA, and France Active.',
  },
  {
    code: 'NL',
    name: 'Netherlands',
    regionCluster: 'Western Europe',
    defaultCurrency: 'EUR',
    isEuMember: true,
    hasRegionalRouting: false,
    notes: 'Ministry schemes (BMKB, GO) administered via RVO; export credit guarantees via Atradius Dutch State Business.',
  },
  {
    code: 'US',
    name: 'United States',
    regionCluster: 'North America',
    defaultCurrency: 'USD',
    isEuMember: false,
    hasRegionalRouting: false,
    notes: 'Federal loan guarantees administered via SBA (7(a), 504), EXIM Bank (export working capital/credit insurance), and USDA Rural Development.',
  },
  {
    code: 'BE',
    name: 'Belgium',
    regionCluster: 'Western Europe',
    defaultCurrency: 'EUR',
    isEuMember: true,
    hasRegionalRouting: true,
    regionalRoutingLabel: 'Regional guarantee fund (Flanders / Wallonia / Brussels-Capital)',
    notes: 'Domestic SME guarantees depend strictly on company region (PMV in Flanders, Wallonie Entreprendre in Wallonia, Finance&Invest.brussels in Brussels); Credendo covers export.',
  },
  {
    code: 'LU',
    name: 'Luxembourg',
    regionCluster: 'Western Europe',
    defaultCurrency: 'EUR',
    isEuMember: true,
    hasRegionalRouting: false,
    notes: 'Equipment/development financing via SNCI, mutual SME guarantees via Mutualité de Cautionnement, export guarantees via ODL.',
  },
  {
    code: 'MT',
    name: 'Malta',
    regionCluster: 'Southern Europe',
    defaultCurrency: 'EUR',
    isEuMember: true,
    hasRegionalRouting: false,
    notes: 'Guarantee and enterprise support administered via Malta Development Bank and Malta Enterprise.',
  },
  {
    code: 'CA',
    name: 'Canada',
    regionCluster: 'North America',
    defaultCurrency: 'CAD',
    isEuMember: false,
    hasRegionalRouting: false,
    notes: 'Federal small business financing guarantees under ISED CSBFP, plus BDC and EDC export support.',
  },
  {
    code: 'PL',
    name: 'Poland',
    regionCluster: 'Central Europe',
    defaultCurrency: 'PLN',
    isEuMember: true,
    hasRegionalRouting: false,
    notes: 'National guarantee programmes administered by BGK (de minimis, Investmax/Biznesmax); export insurance and guarantees by KUKE.',
  },
  {
    code: 'CZ',
    name: 'Czechia',
    regionCluster: 'Central Europe',
    defaultCurrency: 'CZK',
    isEuMember: true,
    hasRegionalRouting: false,
    notes: 'Domestic development guarantees via National Development Bank (NRB); export guarantees and insurance via EGAP.',
  },
  {
    code: 'IE',
    name: 'Ireland',
    regionCluster: 'Western Europe',
    defaultCurrency: 'EUR',
    isEuMember: true,
    hasRegionalRouting: false,
    notes: 'Credit Guarantee Schemes administered by SBCI; export/scaling support via Enterprise Ireland.',
  },
  {
    code: 'DK',
    name: 'Denmark',
    regionCluster: 'Nordics',
    defaultCurrency: 'DKK',
    isEuMember: true,
    hasRegionalRouting: false,
    notes: 'Growth, SME, and export guarantees unified under Export and Investment Fund of Denmark (EIFO, incorporating legacy Vækstfonden).',
  },
];

export const DEFAULT_SWISS_CANTON_MAP: Record<string, string> = {
  AG: 'inst-ch-bg-mitte',
  AI: 'inst-ch-bg-ost-sued',
  AR: 'inst-ch-bg-ost-sued',
  BE: 'inst-ch-bg-mitte',
  BL: 'inst-ch-bg-mitte',
  BS: 'inst-ch-bg-mitte',
  FR: 'inst-ch-cautionnement-romand',
  GE: 'inst-ch-cautionnement-romand',
  GL: 'inst-ch-bg-ost-sued',
  GR: 'inst-ch-bg-ost-sued',
  JU: 'inst-ch-cautionnement-romand',
  LU: 'inst-ch-bg-mitte',
  NE: 'inst-ch-cautionnement-romand',
  NW: 'inst-ch-bg-mitte',
  OW: 'inst-ch-bg-mitte',
  SG: 'inst-ch-bg-ost-sued',
  SH: 'inst-ch-bg-ost-sued',
  SO: 'inst-ch-bg-mitte',
  SZ: 'inst-ch-bg-ost-sued',
  TG: 'inst-ch-bg-ost-sued',
  TI: 'inst-ch-bg-ost-sued',
  UR: 'inst-ch-bg-mitte',
  VD: 'inst-ch-cautionnement-romand',
  VS: 'inst-ch-cautionnement-romand',
  ZG: 'inst-ch-bg-mitte',
  ZH: 'inst-ch-bg-ost-sued',
};

const SWISS_CANTON_NAMES: [string, string][] = [
  ['AG', 'Aargau'],
  ['AI', 'Appenzell Innerrhoden'],
  ['AR', 'Appenzell Ausserrhoden'],
  ['BE', 'Bern'],
  ['BL', 'Basel-Landschaft'],
  ['BS', 'Basel-Stadt'],
  ['FR', 'Fribourg'],
  ['GE', 'Geneva'],
  ['GL', 'Glarus'],
  ['GR', 'Graubünden'],
  ['JU', 'Jura'],
  ['LU', 'Lucerne'],
  ['NE', 'Neuchâtel'],
  ['NW', 'Nidwalden'],
  ['OW', 'Obwalden'],
  ['SG', 'St. Gallen'],
  ['SH', 'Schaffhausen'],
  ['SO', 'Solothurn'],
  ['SZ', 'Schwyz'],
  ['TG', 'Thurgau'],
  ['TI', 'Ticino'],
  ['UR', 'Uri'],
  ['VD', 'Vaud'],
  ['VS', 'Valais'],
  ['ZG', 'Zug'],
  ['ZH', 'Zurich'],
];

export const GUARANTEE_REGIONS: GuaranteeRegion[] = [
  ...SWISS_CANTON_NAMES.map(([code, name]) => ({
    id: `reg-ch-${code.toLowerCase()}`,
    countryCode: 'CH' as const,
    code,
    name: `${name} (${code})`,
    regionType: 'canton' as const,
    defaultRoutingInstitutionId: DEFAULT_SWISS_CANTON_MAP[code],
    routingNote: 'Cantonal routing (confirm exact bilingual/sectoral desk with cooperative).',
  })),
  {
    id: 'reg-be-flanders',
    countryCode: 'BE',
    code: 'VLA',
    name: 'Flanders (Vlaanderen)',
    regionType: 'region',
    defaultRoutingInstitutionId: 'inst-be-pmv',
    routingNote: 'Flemish regional SME guarantee jurisdiction (PMV).',
  },
  {
    id: 'reg-be-wallonia',
    countryCode: 'BE',
    code: 'WAL',
    name: 'Wallonia (Wallonie)',
    regionType: 'region',
    defaultRoutingInstitutionId: 'inst-be-wallonie-entreprendre',
    routingNote: 'Walloon regional SME guarantee jurisdiction (Wallonie Entreprendre).',
  },
  {
    id: 'reg-be-brussels',
    countryCode: 'BE',
    code: 'BRU',
    name: 'Brussels-Capital Region',
    regionType: 'region',
    defaultRoutingInstitutionId: 'inst-be-finance-brussels',
    routingNote: 'Brussels regional guarantee jurisdiction (Finance&Invest.brussels).',
  },
];

export const DEFAULT_GUARANTEE_CONFIG: GuaranteeConfig = {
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
  swissCantonToInstitution: { ...DEFAULT_SWISS_CANTON_MAP },
};

export function createCatalogueInstitutions(): GuaranteeInstitution[] {
  const mk = (
    id: string,
    countryCode: GuaranteeCountry['code'],
    name: string,
    shortName: string,
    officialDomain: string,
    institutionKind: GuaranteeInstitution['institutionKind'],
    notes: string
  ): GuaranteeInstitution => ({
    id,
    countryCode,
    name,
    shortName,
    officialDomain,
    officialUrl: `https://${officialDomain}`,
    institutionKind,
    verificationStatus: 'requires_confirmation',
    lastVerifiedAt: null,
    verifiedBy: null,
    notes,
    isDemo: false,
  });

  return [
    // CH
    mk('inst-ch-bg-mitte', 'CH', 'Bürgschaftsgenossenschaft Mitte (BG Mitte)', 'BG Mitte', 'bgmitte.ch', 'mutual_guarantee', 'Swiss federal-recognized SME guarantee cooperative for Central/Northwestern Switzerland.'),
    mk('inst-ch-bg-ost-sued', 'CH', 'Bürgschaftsgenossenschaft Ost-Süd (BG Ost-Süd)', 'BG Ost-Süd', 'bgost.ch', 'mutual_guarantee', 'Swiss federal-recognized SME guarantee cooperative for Eastern/Southern Switzerland.'),
    mk('inst-ch-cautionnement-romand', 'CH', 'Cautionnement Romand', 'Cautionnement Romand', 'cautionnementromand.ch', 'mutual_guarantee', 'Swiss federal-recognized SME guarantee cooperative for Western Switzerland.'),
    mk('inst-ch-saffa', 'CH', 'BG SAFFA Bürgschaftsgenossenschaft für Frauen', 'SAFFA', 'saffa.ch', 'mutual_guarantee', 'National Swiss guarantee cooperative supporting women-owned/led businesses.'),
    mk('inst-ch-serv', 'CH', 'Swiss Export Risk Insurance (SERV)', 'SERV', 'serv-ch.com', 'export_credit', 'Official Swiss export risk insurance and guarantee agency.'),
    mk('inst-ch-techfund', 'CH', 'Swiss Technology Fund', 'Technology Fund', 'technologyfund.ch', 'public_guarantee', 'Federal climate innovation loan guarantee instrument administered under FOEN mandate.'),

    // FR
    mk('inst-fr-bpifrance', 'FR', 'Bpifrance', 'Bpifrance', 'bpifrance.fr', 'public_guarantee', 'French public investment bank providing SME bank loan guarantees.'),
    mk('inst-fr-siagi', 'FR', 'SIAGI (Société de Caution Mutuelle)', 'SIAGI', 'siagi.com', 'mutual_guarantee', 'Mutual guarantee institution supporting artisans and local SMEs in France.'),
    mk('inst-fr-socama', 'FR', 'SOCAMA', 'SOCAMA', 'socama.com', 'mutual_guarantee', 'Mutual guarantee society partnering with Banques Populaires.'),
    mk('inst-fr-france-active', 'FR', 'France Active', 'France Active', 'franceactive.org', 'public_guarantee', 'French associative finance & guarantee network for entrepreneurs and impact enterprises.'),

    // NL
    mk('inst-nl-rvo', 'NL', 'Netherlands Enterprise Agency (RVO)', 'RVO', 'rvo.nl', 'public_guarantee', 'Executive agency administering BMKB and GO guarantee schemes.'),
    mk('inst-nl-atradius-dsb', 'NL', 'Atradius Dutch State Business', 'Atradius DSB', 'atradiusdutchstatebusiness.nl', 'export_credit', 'Official export credit insurer and guarantor for the Dutch state.'),

    // US
    mk('inst-us-sba', 'US', 'U.S. Small Business Administration (SBA)', 'SBA', 'sba.gov', 'public_guarantee', 'Federal agency backing 7(a) and 504 small business loan guarantees.'),
    mk('inst-us-exim', 'US', 'Export-Import Bank of the United States (EXIM)', 'EXIM', 'exim.gov', 'export_credit', 'Official U.S. export credit agency offering working capital guarantees and export insurance.'),
    mk('inst-us-usda', 'US', 'USDA Rural Development', 'USDA', 'rd.usda.gov', 'public_guarantee', 'Federal agency administering Business & Industry (B&I) Loan Guarantees.'),

    // BE
    mk('inst-be-pmv', 'BE', 'PMV (Participatiemaatschappij Vlaanderen)', 'PMV', 'pmv.eu', 'regional_fund', 'Flemish regional investment and guarantee institution.'),
    mk('inst-be-wallonie-entreprendre', 'BE', 'Wallonie Entreprendre', 'Wallonie Entreprendre', 'wallonie-entreprendre.be', 'regional_fund', 'Walloon regional public financing and guarantee body.'),
    mk('inst-be-finance-brussels', 'BE', 'Finance&Invest.brussels (Fonds Bruxellois de Garantie)', 'Finance&Invest.brussels', 'finance.brussels', 'regional_fund', 'Brussels-Capital regional financing and guarantee institution.'),
    mk('inst-be-credendo', 'BE', 'Credendo', 'Credendo', 'credendo.com', 'export_credit', 'Official Belgian export credit agency.'),

    // LU
    mk('inst-lu-snci', 'LU', 'SNCI (Société Nationale de Crédit et d\'Investissement)', 'SNCI', 'snci.lu', 'development_bank', 'Luxembourg public banking institution for SME investment and equipment.'),
    mk('inst-lu-mutualite', 'LU', 'Mutualité de Cautionnement', 'Mutualité de Cautionnement', 'cautionnement.lu', 'mutual_guarantee', 'Luxembourg mutual guarantee scheme supporting SME bank credit access.'),
    mk('inst-lu-odl', 'LU', 'Office du Ducroire Luxembourg (ODL)', 'ODL', 'odl.lu', 'export_credit', 'Official Luxembourg export credit agency.'),

    // MT
    mk('inst-mt-mdb', 'MT', 'Malta Development Bank (MDB)', 'MDB', 'mdb.org.mt', 'development_bank', 'National promotional bank providing guarantee schemes in Malta.'),
    mk('inst-mt-malta-enterprise', 'MT', 'Malta Enterprise', 'Malta Enterprise', 'maltaenterprise.com', 'public_guarantee', 'National economic development agency supporting enterprise incentives and loan subsidies.'),

    // CA
    mk('inst-ca-ised', 'CA', 'Innovation, Science and Economic Development Canada (ISED)', 'ISED / CSBFP', 'ised-isde.canada.ca', 'public_guarantee', 'Federal ministry overseeing the Canada Small Business Financing Program.'),
    mk('inst-ca-bdc', 'CA', 'Business Development Bank of Canada (BDC)', 'BDC', 'bdc.ca', 'development_bank', 'Canadian Crown corporation focused exclusively on entrepreneurs.'),
    mk('inst-ca-edc', 'CA', 'Export Development Canada (EDC)', 'EDC', 'edc.ca', 'export_credit', 'Canadian Crown export credit agency providing export guarantees and credit insurance.'),

    // PL
    mk('inst-pl-bgk', 'PL', 'Bank Gospodarstwa Krajowego (BGK)', 'BGK', 'bgk.pl', 'development_bank', 'Polish national development bank operating de minimis and Investmax/Biznesmax guarantees.'),
    mk('inst-pl-kuke', 'PL', 'KUKE S.A.', 'KUKE', 'kuke.com.pl', 'export_credit', 'Official Polish export credit agency offering export insurance and guarantees.'),

    // CZ
    mk('inst-cz-nrb', 'CZ', 'National Development Bank (NRB / Národní rozvojová banka)', 'NRB', 'nrb.cz', 'development_bank', 'Czech national promotional bank administering Záruka SME guarantees.'),
    mk('inst-cz-egap', 'CZ', 'EGAP (Export Guarantee and Insurance Corporation)', 'EGAP', 'egap.cz', 'export_credit', 'Official Czech state export credit insurer and guarantor.'),

    // IE
    mk('inst-ie-sbci', 'IE', 'Strategic Banking Corporation of Ireland (SBCI)', 'SBCI', 'sbci.gov.ie', 'development_bank', 'Irish national promotional institution operating SME Credit Guarantee Schemes.'),
    mk('inst-ie-enterprise-ireland', 'IE', 'Enterprise Ireland', 'Enterprise Ireland', 'enterprise-ireland.com', 'public_guarantee', 'Irish government organization supporting scaling and exporting Irish businesses.'),

    // DK
    mk('inst-dk-eifo', 'DK', 'Export and Investment Fund of Denmark (EIFO · incl. legacy Vækstfonden)', 'EIFO', 'eifo.dk', 'public_guarantee', 'Single national promotional and export credit fund (incorporating Vækstfonden, EKF, and Green Investment Fund).'),
  ];
}

export function createCatalogueProgrammes(): GuaranteeProgramme[] {
  const mk = (
    id: string,
    institutionId: string,
    countryCode: GuaranteeCountry['code'],
    name: string,
    instrumentType: GuaranteeProgramme['instrumentType'],
    summary: string,
    regionIds: string[] = []
  ): GuaranteeProgramme => ({
    id,
    institutionId,
    countryCode,
    regionIds,
    name,
    summary,
    instrumentType,
    status: 'requires_confirmation',
    coveragePctMin: null,
    coveragePctMax: null,
    coverageBasis: 'requires_confirmation',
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
    excludedSectors: [],
    officialSourceUrl: null,
    lastVerifiedAt: null,
    verifiedBy: null,
    version: 1,
    curatorNotes: 'Catalogue entry awaiting curator verification against official programme guidelines.',
    isDemo: false,
  });

  return [
    // CH
    mk('prog-ch-canton-sme', 'inst-ch-bg-mitte', 'CH', 'Swiss Federal SME Loan Guarantee (Cantonal Cooperatives)', 'loan_guarantee', 'Canton-routed SME bank loan guarantee via BG Mitte, BG Ost-Süd, or Cautionnement Romand. Quantitative cap and fee terms require curator verification.', [
      ...GUARANTEE_REGIONS.filter((r) => r.countryCode === 'CH').map((r) => r.id),
    ]),
    mk('prog-ch-saffa', 'inst-ch-saffa', 'CH', 'SAFFA Women Entrepreneurs Guarantee', 'loan_guarantee', 'National Swiss guarantee programme supporting female founders and women-led enterprises.', []),
    mk('prog-ch-serv', 'inst-ch-serv', 'CH', 'SERV Export Credit Guarantees & Insurance', 'export_guarantee', 'Official Swiss export risk insurance and bank working capital / bond guarantee lines.', []),
    mk('prog-ch-techfund', 'inst-ch-techfund', 'CH', 'Swiss Technology Fund Climate Loan Guarantee', 'loan_guarantee', 'Loan guarantee supporting Swiss companies developing climate-impact greenhouse gas reduction technologies.', []),

    // FR
    mk('prog-fr-bpi', 'inst-fr-bpifrance', 'FR', 'Bpifrance Garantie (Création / Développement / Trésorerie)', 'loan_guarantee', 'Flagship French public loan guarantee backing bank loans for creation, expansion, or working capital.', []),
    mk('prog-fr-siagi', 'inst-fr-siagi', 'FR', 'SIAGI Artisan & SME Bank Loan Guarantee', 'loan_guarantee', 'Mutual guarantee supporting French craft, retail, and small enterprise investments.', []),
    mk('prog-fr-socama', 'inst-fr-socama', 'FR', 'SOCAMA Mutual SME Guarantee', 'loan_guarantee', 'Mutual counter-guarantee supporting SME equipment and business transfer loans.', []),
    mk('prog-fr-france-active', 'inst-fr-france-active', 'FR', 'France Active Solidarity & Startup Guarantee', 'startup_guarantee', 'Guarantees designed for founders, job creators, and social economy enterprises in France.', []),

    // NL
    mk('prog-nl-bmkb', 'inst-nl-rvo', 'NL', 'BMKB (Borgstelling MKB-kredieten)', 'loan_guarantee', 'Dutch Ministry SME guarantee scheme administered by RVO for bank facilities where collateral is insufficient.', []),
    mk('prog-nl-go', 'inst-nl-rvo', 'NL', 'GO (Garantie Ondernemingsfinanciering)', 'loan_guarantee', 'Dutch state guarantee supporting medium and larger enterprise bank loans and bank guarantees.', []),
    mk('prog-nl-atradius', 'inst-nl-atradius-dsb', 'NL', 'Atradius Dutch State Business Export Cover', 'export_guarantee', 'Official Dutch export credit insurance and exporter loan guarantees.', []),

    // US
    mk('prog-us-sba-7a', 'inst-us-sba', 'US', 'SBA 7(a) Loan Guarantee', 'loan_guarantee', 'Primary U.S. Small Business Administration guarantee programme for working capital, equipment, and expansion loans.', []),
    mk('prog-us-sba-504', 'inst-us-sba', 'US', 'SBA 504 Certified Development Financing', 'loan_guarantee', 'Long-term fixed-rate financing structure for major fixed assets such as real estate and heavy equipment.', []),
    mk('prog-us-exim', 'inst-us-exim', 'US', 'EXIM Working Capital & Export Credit Insurance', 'export_guarantee', 'U.S. export credit agency guarantees for export-related working capital and foreign buyer credit risk.', []),
    mk('prog-us-usda-bi', 'inst-us-usda', 'US', 'USDA Business & Industry (B&I) Loan Guarantee', 'loan_guarantee', 'Federal loan guarantee supporting businesses in eligible U.S. rural communities.', []),

    // BE
    mk('prog-be-pmv', 'inst-be-pmv', 'BE', 'PMV Waarborgregeling / Gigarant (Flanders)', 'loan_guarantee', 'Flemish regional credit guarantee programme backing bank financing for Flemish enterprises.', ['reg-be-flanders']),
    mk('prog-be-we', 'inst-be-wallonie-entreprendre', 'BE', 'Wallonie Entreprendre Guarantee (Wallonia)', 'loan_guarantee', 'Walloon regional guarantee supporting bank loans for Wallonia-based SMEs.', ['reg-be-wallonia']),
    mk('prog-be-brussels', 'inst-be-finance-brussels', 'BE', 'Brussels Regional Guarantee Fund (Brussels-Capital)', 'loan_guarantee', 'Brussels-Capital regional guarantee facilitating SME and self-employed bank credit.', ['reg-be-brussels']),
    mk('prog-be-credendo', 'inst-be-credendo', 'BE', 'Credendo Export Credit Insurance & Guarantees', 'export_guarantee', 'Belgian official export credit and international contract guarantee solutions.', []),

    // LU
    mk('prog-lu-snci', 'inst-lu-snci', 'LU', 'SNCI Equipment & Development Loan Support', 'loan_guarantee', 'Luxembourg public medium/long-term financing and co-financing schemes for SMEs.', []),
    mk('prog-lu-mutualite', 'inst-lu-mutualite', 'LU', 'Mutualité de Cautionnement SME Guarantee', 'loan_guarantee', 'Luxembourg mutual guarantee supporting bank loan access for SMEs and startups.', []),
    mk('prog-lu-odl', 'inst-lu-odl', 'LU', 'ODL Export Credit Guarantees', 'export_guarantee', 'Luxembourg export credit insurance and bank guarantee support.', []),

    // MT
    mk('prog-mt-mdb', 'inst-mt-mdb', 'MT', 'Malta Development Bank SME Guarantee Schemes', 'loan_guarantee', 'National promotional guarantee facilities facilitating bank lending to Maltese SMEs.', []),
    mk('prog-mt-me', 'inst-mt-malta-enterprise', 'MT', 'Malta Enterprise Loan & Guarantee Support', 'loan_guarantee', 'Enterprise financing support and interest/guarantee measures administered via Malta Enterprise.', []),

    // CA
    mk('prog-ca-csbfp', 'inst-ca-ised', 'CA', 'CSBFP (Canada Small Business Financing Program)', 'loan_guarantee', 'Federal statutory loan-loss sharing programme with participating Canadian financial institutions.', []),
    mk('prog-ca-bdc', 'inst-ca-bdc', 'CA', 'BDC Growth & Working Capital Support', 'working_capital_guarantee', 'Crown development bank support complementing commercial bank facilities for Canadian entrepreneurs.', []),
    mk('prog-ca-edc', 'inst-ca-edc', 'CA', 'EDC Export Guarantee Program', 'export_guarantee', 'Export Development Canada risk-sharing guarantees supporting exporter working capital and foreign contracts.', []),

    // PL
    mk('prog-pl-bgk-deminimis', 'inst-pl-bgk', 'PL', 'BGK de minimis Guarantee', 'loan_guarantee', 'National SME working capital and investment loan guarantee under EU de minimis rules.', []),
    mk('prog-pl-bgk-invest', 'inst-pl-bgk', 'PL', 'BGK Investmax / Biznesmax Guarantee', 'loan_guarantee', 'BGK guarantee lines supporting innovative, green, and investment-oriented Polish enterprises.', []),
    mk('prog-pl-kuke', 'inst-pl-kuke', 'PL', 'KUKE Export Credit Insurance & Guarantees', 'export_guarantee', 'Official Polish export insurance and bank guarantee schemes.', []),

    // CZ
    mk('prog-cz-nrb', 'inst-cz-nrb', 'CZ', 'NRB Záruka / Expansion Guarantee', 'loan_guarantee', 'Czech National Development Bank SME portfolio and individual credit guarantees.', []),
    mk('prog-cz-egap', 'inst-cz-egap', 'CZ', 'EGAP Export Credit Insurance & Guarantees', 'export_guarantee', 'Official Czech state export credit agency insurance and pre-export financing guarantees.', []),

    // IE
    mk('prog-ie-sbci', 'inst-ie-sbci', 'IE', 'SBCI Credit Guarantee Scheme (CGS / Growth & Sustainability)', 'loan_guarantee', 'Irish state-backed guarantee schemes sharing risk on participating bank loans.', []),
    mk('prog-ie-ei', 'inst-ie-enterprise-ireland', 'IE', 'Enterprise Ireland Export & Scaling Support', 'export_guarantee', 'Scaling and international market growth support instruments for Irish businesses.', []),

    // DK
    mk('prog-dk-eifo', 'inst-dk-eifo', 'DK', 'EIFO Growth & Export Guarantees (incl. legacy Vækstfonden)', 'loan_guarantee', 'Danish state risk-sharing loans and guarantees for startups, SMEs, and exporters.', []),
  ];
}

const ALL_12_UNCONFIRMED: Record<string, 'requires_confirmation'> = {
  CH: 'requires_confirmation',
  FR: 'requires_confirmation',
  NL: 'requires_confirmation',
  US: 'requires_confirmation',
  BE: 'requires_confirmation',
  LU: 'requires_confirmation',
  MT: 'requires_confirmation',
  CA: 'requires_confirmation',
  PL: 'requires_confirmation',
  CZ: 'requires_confirmation',
  IE: 'requires_confirmation',
  DK: 'requires_confirmation',
};

export function createCatalogueInsuranceProviders(): InsuranceProvider[] {
  return [
    {
      id: 'ins-allianz-trade',
      name: 'Allianz Trade',
      providerKind: 'trade_credit_insurer',
      officialDomain: 'allianz-trade.com',
      officialUrl: 'https://www.allianz-trade.com',
      countryAvailability: { ...ALL_12_UNCONFIRMED },
      verificationStatus: 'requires_confirmation',
      lastVerifiedAt: null,
      notes: 'Global trade credit insurer. Country product terms and underwriting availability require curator confirmation.',
      isDemo: false,
    },
    {
      id: 'ins-coface',
      name: 'Coface',
      providerKind: 'trade_credit_insurer',
      officialDomain: 'coface.com',
      officialUrl: 'https://www.coface.com',
      countryAvailability: { ...ALL_12_UNCONFIRMED },
      verificationStatus: 'requires_confirmation',
      lastVerifiedAt: null,
      notes: 'International trade credit insurer. Country availability and product thresholds require curator confirmation.',
      isDemo: false,
    },
    {
      id: 'ins-atradius',
      name: 'Atradius',
      providerKind: 'trade_credit_insurer',
      officialDomain: 'group.atradius.com',
      officialUrl: 'https://group.atradius.com',
      countryAvailability: { ...ALL_12_UNCONFIRMED },
      verificationStatus: 'requires_confirmation',
      lastVerifiedAt: null,
      notes: 'International trade credit insurer. Country underwriting scope requires curator confirmation.',
      isDemo: false,
    },
  ];
}

export const OFFICIAL_EXPORT_RISK_REFERENCES: {
  countryCode: GuaranteeCountry['code'];
  agencyName: string;
  officialUrl: string;
  scope: string;
}[] = [
  { countryCode: 'CH', agencyName: 'SERV (Swiss Export Risk Insurance)', officialUrl: 'https://www.serv-ch.com', scope: 'Country risk categories & official export cover links' },
  { countryCode: 'NL', agencyName: 'Atradius Dutch State Business', officialUrl: 'https://www.atradiusdutchstatebusiness.nl', scope: 'Dutch official export country cover status' },
  { countryCode: 'BE', agencyName: 'Credendo', officialUrl: 'https://www.credendo.com', scope: 'Published country risk classifications (commercial & political)' },
  { countryCode: 'US', agencyName: 'EXIM Bank Country Limitation Schedule', officialUrl: 'https://www.exim.gov', scope: 'Official U.S. country cover availability schedule' },
  { countryCode: 'CA', agencyName: 'Export Development Canada (EDC)', officialUrl: 'https://www.edc.ca', scope: 'Market risk & export credit availability guidance' },
  { countryCode: 'LU', agencyName: 'Office du Ducroire Luxembourg (ODL)', officialUrl: 'https://www.odl.lu', scope: 'Official Luxembourg export risk cover reference' },
  { countryCode: 'PL', agencyName: 'KUKE S.A.', officialUrl: 'https://www.kuke.com.pl', scope: 'Official Polish export credit & country cover reference' },
  { countryCode: 'CZ', agencyName: 'EGAP', officialUrl: 'https://www.egap.cz', scope: 'Official Czech export risk country classification' },
  { countryCode: 'DK', agencyName: 'EIFO', officialUrl: 'https://www.eifo.dk', scope: 'Official Danish export finance & country risk cover' },
];

export const BUSINESS_INSURANCE_CATEGORIES: BusinessInsuranceCategory[] = [
  {
    id: 'bic-general-liability',
    name: 'Commercial General / Public Liability',
    summary: 'Covers third-party bodily injury, property damage, and legal defense costs arising from operations or premises.',
    typicalUseCase: 'Required by commercial leases, manufacturing contracts, and municipal vendors.',
    distinctFromGuaranteesNote: 'Operational liability insurance protects the business against claims; it does NOT guarantee bank loans.',
  },
  {
    id: 'bic-professional-indemnity',
    name: 'Professional Indemnity / Errors & Omissions',
    summary: 'Protects advisory, engineering, software, and service firms against client claims for negligence or service errors.',
    typicalUseCase: 'Frequently mandated in B2B service agreements, SaaS contracts, and consulting tenders.',
    distinctFromGuaranteesNote: 'Covers professional negligence claims rather than borrower loan default or buyer invoice non-payment.',
  },
  {
    id: 'bic-cyber',
    name: 'Cyber & Data Breach Insurance',
    summary: 'Covers incident response, forensic investigation, ransomware extortion response, and regulatory notification costs.',
    typicalUseCase: 'Critical for digital platforms, financial service firms, and automated manufacturers.',
    distinctFromGuaranteesNote: 'Addresses operational cyber incidents rather than credit risk.',
  },
  {
    id: 'bic-property-machinery',
    name: 'Property, Equipment & Machinery Breakdown',
    summary: 'Protects physical plant, inventory, and financed CNC/industrial machinery against fire, theft, or mechanical failure.',
    typicalUseCase: 'Commonly required as a condition precedent by banks and leasing companies when financing equipment.',
    distinctFromGuaranteesNote: 'Insures physical collateral value; banks still evaluate creditworthiness and may request a separate loan guarantee.',
  },
  {
    id: 'bic-do',
    name: 'Directors & Officers (D&O) Liability',
    summary: 'Protects board members and executives against governance, fiduciary, and regulatory claims.',
    typicalUseCase: 'Standard when raising institutional equity or expanding across jurisdictions.',
    distinctFromGuaranteesNote: 'Personal leadership protection; unrelated to debt guarantees or invoice cover.',
  },
  {
    id: 'bic-cargo-transit',
    name: 'Cargo, Freight & Marine Transit Insurance',
    summary: 'Covers physical loss or damage to goods shipped domestically or internationally across Incoterms.',
    typicalUseCase: 'Used alongside export working capital or letters of credit for physical goods shipments.',
    distinctFromGuaranteesNote: 'Covers physical shipment damage/loss, whereas trade credit insurance covers buyer non-payment.',
  },
  {
    id: 'bic-key-person-bi',
    name: 'Key Person & Business Interruption',
    summary: 'Replaces lost gross margin during covered operational shutdowns or protects against loss of a critical founder/executive.',
    typicalUseCase: 'Strengthens cash-flow resilience for single-site manufacturers or founder-led SMEs.',
    distinctFromGuaranteesNote: 'Covers insured operational interruptions rather than credit facility repayment guarantees.',
  },
];

export const TRADE_INSTRUMENT_EXPLAINER: {
  instrument: string;
  whoPays: string;
  whatItProtects: string;
  whenUsed: string;
  distinctRole: string;
}[] = [
  {
    instrument: 'Bank / Public Loan Guarantee',
    whoPays: 'Borrower/Bank (guarantee fee) backed by public or mutual fund',
    whatItProtects: 'Protects the LENDER against borrower default on a loan or credit line',
    whenUsed: 'When the company has viable cash flow but insufficient collateral for a bank loan',
    distinctRole: 'Unlocks bank credit capacity; does not insure customer invoices',
  },
  {
    instrument: 'Trade Credit Insurance (TCI)',
    whoPays: 'Selling company pays policy premium to commercial credit insurer',
    whatItProtects: 'Protects the SUPPLIER against B2B buyer insolvency or protracted non-payment',
    whenUsed: 'Selling on 30–120 day open-account credit terms domestically or abroad',
    distinctRole: 'Protects accounts receivable; often strengthens factoring/working capital borrowing base',
  },
  {
    instrument: 'Factoring / Invoice Finance',
    whoPays: 'Selling company pays discount fee + financing interest to a factor',
    whatItProtects: 'Converts unpaid B2B invoices into immediate working capital liquidity (non-recourse adds buyer default cover)',
    whenUsed: 'Rapidly growing receivables creating a working capital (WCR) cash gap',
    distinctRole: 'Liquidity + optional credit cover; distinct from bank term loan guarantees',
  },
  {
    instrument: 'Export Credit Guarantee (ECA)',
    whoPays: 'Exporter or financing bank pays ECA premium',
    whatItProtects: 'Covers cross-border commercial & political non-payment or pre-shipment bank working capital',
    whenUsed: 'Export contracts, capital goods sales, or emerging-market buyer exposure',
    distinctRole: 'Public/state-mandated cross-border cover beyond private insurer limits',
  },
  {
    instrument: 'Confirmed Letter of Credit (LC)',
    whoPays: 'Importer & exporter banking issuance/confirmation fees',
    whatItProtects: 'Issuing bank undertakes payment upon compliant trade documents; confirming bank adds local bank assurance',
    whenUsed: 'Single high-value cross-border transactions with new trading counterparties',
    distinctRole: 'Transaction-level bank payment instrument rather than a portfolio insurance policy',
  },
];
