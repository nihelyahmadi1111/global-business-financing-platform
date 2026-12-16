import type {
  CountryIndustryProfile,
  DestinationCountryCode,
  ExpansionCountry,
  ExpansionIndustry,
  ExpansionIndustryId,
  ExpansionRegion,
  InvestmentObjectiveId,
} from '../types/expansion.ts';

export const INVESTMENT_OBJECTIVES: {
  id: InvestmentObjectiveId;
  label: string;
  description: string;
  requiresPhysicalSite: boolean;
  typicalStructureHint: string;
}[] = [
  {
    id: 'new_company',
    label: 'Establish a new company',
    description: 'Incorporate a standalone domestic legal entity in the destination country.',
    requiresPhysicalSite: false,
    typicalStructureHint: 'Private limited company (e.g., BV, SAS, LLC, Ltd, GmbH, Sp. z o.o.)',
  },
  {
    id: 'subsidiary',
    label: 'Open a subsidiary',
    description: 'Create a locally incorporated entity owned by your existing parent company.',
    requiresPhysicalSite: false,
    typicalStructureHint: 'Wholly-owned subsidiary with ring-fenced local liability',
  },
  {
    id: 'branch',
    label: 'Establish a branch',
    description: 'Register an operational extension of the foreign parent entity without separate legal personality.',
    requiresPhysicalSite: false,
    typicalStructureHint: 'Registered foreign branch (parent assumes direct liability)',
  },
  {
    id: 'manufacturing_facility',
    label: 'Build a manufacturing facility',
    description: 'Acquire or lease industrial land/facilities, install equipment, and obtain environmental & industrial permits.',
    requiresPhysicalSite: true,
    typicalStructureHint: 'Local subsidiary + industrial zoning & environmental licensing',
  },
  {
    id: 'acquire_business',
    label: 'Acquire an existing business',
    description: 'Purchase shares or assets of an operating company; may trigger FDI screening in strategic sectors.',
    requiresPhysicalSite: true,
    typicalStructureHint: 'SPV / local acquisition vehicle + due diligence & FDI review',
  },
  {
    id: 'expand_operations',
    label: 'Expand existing operations',
    description: 'Scale headcount, capacity, R&D teams, or commercial footprint in an existing international market.',
    requiresPhysicalSite: false,
    typicalStructureHint: 'Capital increase, site lease, or additional operating licences',
  },
  {
    id: 'enter_market',
    label: 'Enter a new market',
    description: 'Establish commercial sales, local contracting, and regulatory market access in a new region.',
    requiresPhysicalSite: false,
    typicalStructureHint: 'Commercial subsidiary or distribution entity',
  },
  {
    id: 'distribution_centre',
    label: 'Establish a distribution centre',
    description: 'Set up warehousing, customs clearance, VAT registration, and regional logistics fulfillment.',
    requiresPhysicalSite: true,
    typicalStructureHint: 'Logistics subsidiary + EORI / VAT & customs registration',
  },
  {
    id: 'joint_venture',
    label: 'Develop a joint venture',
    description: 'Partner with a local operator, research institute, or industrial group via shared equity.',
    requiresPhysicalSite: false,
    typicalStructureHint: 'Shareholders’ agreement + incorporated JV entity',
  },
];

export const EXPANSION_INDUSTRIES: ExpansionIndustry[] = [
  {
    id: 'healthcare',
    name: 'Healthcare & Pharmaceuticals',
    description: 'Biotechnology, medical devices, pharmaceuticals, clinical research, diagnostics, and digital health.',
    subSectors: ['Medical technology & devices', 'Pharmaceuticals & biologics', 'Biotechnology & genomics', 'Clinical research (CRO)', 'Digital health & diagnostics'],
    typicalCapitalIntensity: 'High',
    commonlyRegulated: true,
  },
  {
    id: 'technology',
    name: 'Technology, AI & Software',
    description: 'Enterprise SaaS, applied AI, cybersecurity, cloud infrastructure, fintech engineering, and deep-tech R&D.',
    subSectors: ['Enterprise SaaS & cloud', 'Artificial intelligence & data', 'Cybersecurity', 'Semiconductors & photonics', 'Digital platforms'],
    typicalCapitalIntensity: 'Low–Moderate',
    commonlyRegulated: false,
  },
  {
    id: 'manufacturing',
    name: 'Manufacturing & Industry',
    description: 'Precision engineering, industrial automation, robotics, specialty chemicals, and advanced materials.',
    subSectors: ['Precision engineering & CNC', 'Industrial automation & robotics', 'Specialty materials & chemicals', 'Aerospace & defence supply chain', 'Packaging & industrial components'],
    typicalCapitalIntensity: 'High',
    commonlyRegulated: true,
  },
  {
    id: 'renewable_energy',
    name: 'Renewable Energy',
    description: 'Wind, solar, battery storage, green hydrogen, grid technology, and industrial decarbonisation.',
    subSectors: ['Offshore & onshore wind', 'Solar PV & storage', 'Grid & smart energy systems', 'Green hydrogen & bioenergy', 'Energy efficiency engineering'],
    typicalCapitalIntensity: 'High',
    commonlyRegulated: true,
  },
  {
    id: 'agri_food',
    name: 'Agriculture & Food Processing',
    description: 'Sustainable agri-tech, precision farming, food & beverage processing, cold chain, and nutrition.',
    subSectors: ['Food & beverage processing', 'Agri-tech & controlled-environment farming', 'Dairy & alternative proteins', 'Cold-chain & food packaging'],
    typicalCapitalIntensity: 'Moderate–High',
    commonlyRegulated: true,
  },
  {
    id: 'logistics',
    name: 'Logistics & Transportation',
    description: 'European & North American freight hubs, maritime ports, intermodal rail, cold-chain warehousing, and 3PL.',
    subSectors: ['Port & maritime logistics', 'European / regional distribution centres', 'Cold-chain & pharma logistics', 'Freight forwarding & customs'],
    typicalCapitalIntensity: 'Moderate–High',
    commonlyRegulated: true,
  },
  {
    id: 'financial_services',
    name: 'Financial Services',
    description: 'Banking, fund management, insurance, payment institutions, treasury centres, and regulated fintech.',
    subSectors: ['Fund & asset management', 'Payments & e-money (PSP/EMI)', 'Corporate treasury centres', 'Insurance & reinsurance', 'Regulated wealth & banking'],
    typicalCapitalIntensity: 'Moderate–High',
    commonlyRegulated: true,
  },
  {
    id: 'tourism',
    name: 'Tourism & Hospitality',
    description: 'Hospitality operations, sustainable tourism infrastructure, MICE venues, and travel technology.',
    subSectors: ['Hotels & serviced hospitality', 'Conference & business travel', 'Eco-tourism & leisure assets', 'Hospitality tech & booking platforms'],
    typicalCapitalIntensity: 'Moderate–High',
    commonlyRegulated: true,
  },
  {
    id: 'construction',
    name: 'Construction & Real Estate',
    description: 'Commercial & industrial real estate development, modular construction, and green building engineering.',
    subSectors: ['Industrial & logistics real estate', 'Commercial development', 'Modular & sustainable construction', 'Infrastructure civil engineering'],
    typicalCapitalIntensity: 'High',
    commonlyRegulated: true,
  },
  {
    id: 'automotive',
    name: 'Automotive & Mobility',
    description: 'Electric vehicle components, battery systems, Tier-1/Tier-2 suppliers, fleet electrification, and autonomous mobility.',
    subSectors: ['EV powertrain & battery systems', 'Tier-1/Tier-2 precision components', 'Connected & autonomous mobility', 'Charging infrastructure'],
    typicalCapitalIntensity: 'High',
    commonlyRegulated: true,
  },
];

export const EXPANSION_COUNTRIES: ExpansionCountry[] = [
  {
    code: 'CH',
    name: 'Switzerland',
    regionGroup: 'Western Europe',
    capital: 'Bern',
    localCurrencyCode: 'CHF',
    officialLanguages: ['German', 'French', 'Italian', 'Romansh'],
    populationMetric: {
      label: 'Population',
      value: '~8.96 million (Federal Statistical Office FSO reference)',
      sourceName: 'Swiss Federal Statistical Office (FSO / BFS)',
      sourceUrl: 'https://www.bfs.admin.ch/',
      referenceDate: '2024',
      verificationStatus: 'Requires Review',
    },
    gdpMetric: {
      label: 'Nominal GDP',
      value: 'Information not yet available (pending live FSO / SECO release sync)',
      sourceName: 'Swiss Federal Statistical Office (BFS) / SECO',
      sourceUrl: 'https://www.bfs.admin.ch/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    gdpGrowthMetric: {
      label: 'Real GDP Growth',
      value: 'Information not yet available (pending live SECO release sync)',
      sourceName: 'State Secretariat for Economic Affairs (SECO)',
      sourceUrl: 'https://www.seco.admin.ch/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    economicOverview:
      'Priority European R&D, life-sciences, precision manufacturing, and wealth/fintech hub combining federal political stability, multilingual skilled talent, competitive cantonal corporate taxation, and deep domestic banking capital.',
    internationalTradeSummary:
      'EFTA and Schengen member linked to the EU Single Market via bilateral treaties, plus an extensive global network of free trade agreements (FTAs) and double-taxation treaties.',
    infrastructureSummary:
      'Dense SBB rail network, Zurich and Geneva international airports, Basel Rhine river port corridor, dual-education vocational system, and ETH Zurich / EPFL Lausanne research campuses.',
    marketAccessSummary:
      'High-purchasing-power domestic market anchored at the centre of Western Europe with bilateral EU market access and Swiss-EFTA global trade coverage.',
    businessEnvironmentSummary:
      'Cantonal economic promotion offices coordinate directly with EasyGov.swiss digital filing, Zefix commercial register transparency, and Innosuisse innovation grants.',
    keyAdvantages: [
      'Global-leading pharmaceutical, MedTech (Basel/Lake Geneva), precision machinery, and fintech/AI (Zurich/Zug) innovation clusters.',
      'Competitive effective combined corporate tax rates (~11.9%–21.0% depending on canton) with STAF R&D and patent box relief.',
      'Deep domestic financing ecosystem across universal banks, cantonal banks, export risk insurance (SERV), and institutional investors.',
    ],
    regulatoryConsiderations: [
      'At least one director or authorised signatory with sole (or two with joint) signatory power must be resident in Switzerland (Art. 718 para. 4 / Art. 814 para. 3 Swiss Code of Obligations).',
      'Lex Koller restricts acquisition of non-commercial/residential Swiss real estate by foreign-controlled entities.',
      'Strict FINMA licensing for banking/fintech and Swissmedic authorisation for pharmaceuticals and medical devices.',
    ],
    legalStructures: [
      { id: 'ch_ag', name: 'Corporation / Stock Company', localLabel: 'AG / SA', minShareCapitalNote: 'CHF 100,000 minimum share capital (at least CHF 50,000 paid in at incorporation)', typicalUseCase: 'Established subsidiaries, industrial investments, and institutional financing vehicles' },
      { id: 'ch_gmbh', name: 'Limited Liability Company', localLabel: 'GmbH / Sàrl', minShareCapitalNote: 'CHF 20,000 minimum capital (100% paid in at incorporation)', typicalUseCase: 'SMEs, regional commercial/engineering subsidiaries, and mid-size ventures' },
      { id: 'ch_branch', name: 'Registered Foreign Branch', localLabel: 'Zweigniederlassung / Succursale', minShareCapitalNote: 'No separate share capital required', typicalUseCase: 'Direct Swiss extension of a foreign corporate parent' },
    ],
    dimensionProfiles: {
      marketPotential: { indexScore: 84, rationale: 'High-value domestic B2B/R&D market and central European hub with EFTA/EU treaty links.' },
      taxAndIncentives: { indexScore: 86, rationale: 'Competitive cantonal CIT rates (~11.9%–21% combined) + STAF R&D super-deduction & patent box; 8.1% standard VAT.' },
      operatingCosts: { indexScore: 54, costTier: 'Higher', rationale: 'High Swiss wages and commercial rents partially offset by lower statutory employer payroll levies (~6.4%–10%+) and low corporate tax.' },
      regulatoryAccessibility: { indexScore: 83, rationale: 'Predictable Zefix & EasyGov processes; requires public notary deed, Swiss-resident signatory, and blocked capital account.' },
      infrastructure: { indexScore: 95, rationale: 'Top-ranked rail, Rhine port access (Basel), airports, low-carbon electricity, and ETH/EPFL research infrastructure.' },
      workforceSummary: 'Highly productive multilingual workforce blending ETH/EPFL university talent with Switzerland’s dual vocational apprenticeship system.',
      formationCostSummary: 'CHF 600–900 official cantonal Commercial Register fee (plus notary deed charges and CHF 20k GmbH / CHF 100k AG capital escrow).',
      corporateTaxSummary: 'Combined effective federal, cantonal & communal CIT typically ~11.9%–21.0% depending on canton (verify municipal tax multiplier).',
      vatSummary: '8.1% standard VAT (MWST / TVA / IVA) — 3.8% accommodation, 2.6% reduced rate (effective Jan 2024).',
      payrollCostSummary: 'Moderate statutory employer AHV/IV/EO/ALV social contributions (~6.4%) plus mandatory occupational pension (BVG/LPP) & accident insurance.',
    },
    officialInvestmentPortalName: 'Switzerland Global Enterprise (S-GE) & SME Portal (KMU Admin)',
    officialInvestmentPortalUrl: 'https://www.s-ge.com/en/invest-switzerland',
    registryAuthorityName: 'Zefix / Cantonal Commercial Registers (EasyGov.swiss)',
    registryAuthorityUrl: 'https://www.zefix.ch/',
    taxAuthorityName: 'Swiss Federal Tax Administration (FTA / ESTV) & Cantonal Tax Offices',
    taxAuthorityUrl: 'https://www.estv.admin.ch/',
    lastVerificationDate: '2025-02-01',
    verificationStatus: 'Requires Review',
  },
  {
    code: 'FR',
    name: 'France',
    regionGroup: 'Western Europe',
    capital: 'Paris',
    localCurrencyCode: 'EUR',
    officialLanguages: ['French'],
    populationMetric: {
      label: 'Population',
      value: '~68.4 million (reference period: Jan 2024)',
      sourceName: 'INSEE (National Institute of Statistics and Economic Studies)',
      sourceUrl: 'https://www.insee.fr/',
      referenceDate: '2024-01',
      verificationStatus: 'Requires Review',
    },
    gdpMetric: {
      label: 'Nominal GDP',
      value: 'Eurostat / INSEE reference required before publishing live figure',
      sourceName: 'INSEE / Eurostat',
      sourceUrl: 'https://www.insee.fr/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    gdpGrowthMetric: {
      label: 'Real GDP Growth',
      value: 'Information not yet available (pending live INSEE/Eurostat sync)',
      sourceName: 'INSEE / Eurostat',
      sourceUrl: 'https://ec.europa.eu/eurostat',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    economicOverview:
      'Major EU single-market economy with strong industrial, aerospace, life sciences, energy, and AI research ecosystems supported by national reindustrialisation initiatives.',
    internationalTradeSummary:
      'Full EU Single Market and Customs Union member with deep Atlantic, Mediterranean (Marseille-Fos), and Channel port connectivity.',
    infrastructureSummary:
      'Extensive high-speed rail (TGV), low-carbon nuclear/renewable electricity grid, major international airports (CDG, Lyon, Nice), and nationwide fibre networks.',
    marketAccessSummary:
      'Direct tariff-free access to the EU Single Market (~450M consumers) plus Eurozone monetary stability.',
    businessEnvironmentSummary:
      'Unified digital incorporation portal (Guichet Unique / INPI), mature R&D tax credit (CIR), and proactive investment support via Business France.',
    keyAdvantages: [
      'Deep engineering, AI, and life-sciences talent pool across Paris-Saclay, Lyon, Toulouse, and Sophia Antipolis.',
      'Mature R&D tax incentives (Crédit d’Impôt Recherche) and France 2030 industrial co-investment grants.',
      'Competitive low-carbon industrial electricity supply compared with regional peers.',
    ],
    regulatoryConsiderations: [
      'Foreign Direct Investment (FDI) prior authorisation applies to sensitive/strategic sectors (Code monétaire et financier Art. L.151-3).',
      'Mandatory French labour law compliance and works council rules as headcount scales.',
      'Localised regulated activity permits (e.g., ANSM for health, ACPR/AMF for financial services).',
    ],
    legalStructures: [
      { id: 'fr_sas', name: 'Simplified Joint-Stock Company', localLabel: 'SAS / SASU', minShareCapitalNote: 'EUR 1 statutory minimum (flexible governance)', typicalUseCase: 'Most common vehicle for foreign subsidiaries and growth ventures' },
      { id: 'fr_sarl', name: 'Limited Liability Company', localLabel: 'SARL / EURL', minShareCapitalNote: 'EUR 1 statutory minimum (codified governance)', typicalUseCase: 'Traditional SMEs and family-owned operations' },
      { id: 'fr_branch', name: 'Registered Foreign Branch', localLabel: 'Succursale', minShareCapitalNote: 'No separate share capital', typicalUseCase: 'Direct parent operations with full parent liability' },
    ],
    dimensionProfiles: {
      marketPotential: { indexScore: 86, rationale: 'Second-largest Eurozone domestic market with direct EU Single Market access.' },
      taxAndIncentives: { indexScore: 76, rationale: 'Statutory 25% CIT balanced by strong R&D (CIR) and France 2030 incentives; requires review of local CET/CVAE.' },
      operatingCosts: { indexScore: 58, costTier: 'Higher', rationale: 'Higher employer social contributions in metro hubs, moderated in regional industrial parks.' },
      regulatoryAccessibility: { indexScore: 72, rationale: 'Unified INPI Guichet Unique portal, subject to strategic FDI screening in sensitive industries.' },
      infrastructure: { indexScore: 89, rationale: 'High-capacity rail, ports, airports, and low-carbon industrial power grid.' },
      workforceSummary: 'Large STEM, engineering, and life-sciences workforce; statutory 35-hour reference workweek framework.',
      formationCostSummary: 'Low statutory registry fees (~EUR 37–200 official INPI/greffe fees); notary generally not mandatory for SAS/SARL unless contributing real estate.',
      corporateTaxSummary: '25% standard statutory rate (15% reduced SME rate up to EUR 42,500 profit subject to conditions).',
      vatSummary: '20% standard VAT rate (reduced 10%, 5.5%, 2.1% rates on specific categories).',
      payrollCostSummary: 'Employer social contributions typically substantial (~40–45% illustrative bracket depending on salary & exemptions; verify URSSAF thresholds).',
    },
    officialInvestmentPortalName: 'Business France (Welcome to France)',
    officialInvestmentPortalUrl: 'https://www.businessfrance.fr/',
    registryAuthorityName: 'INPI Guichet Unique / Infogreffe',
    registryAuthorityUrl: 'https://procedures.inpi.fr/',
    taxAuthorityName: 'Direction Générale des Finances Publiques (DGFiP)',
    taxAuthorityUrl: 'https://www.impots.gouv.fr/',
    lastVerificationDate: '2025-02-01',
    verificationStatus: 'Requires Review',
  },
  {
    code: 'NL',
    name: 'Netherlands',
    regionGroup: 'Western Europe',
    capital: 'Amsterdam',
    localCurrencyCode: 'EUR',
    officialLanguages: ['Dutch', 'English (widely used in business)'],
    populationMetric: {
      label: 'Population',
      value: '~17.9 million (reference period: 2024)',
      sourceName: 'CBS (Statistics Netherlands)',
      sourceUrl: 'https://www.cbs.nl/',
      referenceDate: '2024',
      verificationStatus: 'Requires Review',
    },
    gdpMetric: {
      label: 'Nominal GDP',
      value: 'Information not yet available (pending CBS/Eurostat feed)',
      sourceName: 'CBS / Eurostat',
      sourceUrl: 'https://www.cbs.nl/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    gdpGrowthMetric: {
      label: 'Real GDP Growth',
      value: 'Information not yet available',
      sourceName: 'CBS',
      sourceUrl: 'https://www.cbs.nl/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    economicOverview:
      'Open, trade-driven European gateway combining Europe’s largest maritime port (Rotterdam), Schiphol aviation logistics, MedTech/Biotech clusters, and high-efficiency agri-food technology.',
    internationalTradeSummary:
      'Premier European logistics and customs gateway connecting ocean freight, Rhine barge corridors, rail, and Schiphol air cargo.',
    infrastructureSummary:
      'Top-tier digital connectivity (AMS-IX), world-class port/rail intermodal corridors, and specialised science parks (Leiden, Eindhoven, Wageningen).',
    marketAccessSummary:
      'Central EU Single Market & Eurozone hub reaching major Western European industrial zones within 500 km.',
    businessEnvironmentSummary:
      'English-friendly commercial courts and agencies, civil-law notary + KVK incorporation, R&D payroll relief (WBSO), and extensive tax treaty network.',
    keyAdvantages: [
      'Strategic logistics gateway (Port of Rotterdam & Amsterdam Airport Schiphol) with streamlined customs.',
      'High English proficiency and globally connected life-sciences, high-tech systems, and agri-food clusters.',
      'Strong innovation incentives (WBSO R&D wage credit, Innovation Box, EIA/MIA energy & environmental allowances).',
    ],
    regulatoryConsiderations: [
      'Civil-law notary deed required to incorporate a Dutch BV.',
      'Vifo Act (Wet veiligheidstoets investeringen, fusies en overnames) screens acquisitions in vital processes & sensitive technologies.',
      'Grid congestion in certain provinces requires early utility capacity checks for energy-intensive manufacturing.',
    ],
    legalStructures: [
      { id: 'nl_bv', name: 'Private Limited Company', localLabel: 'Besloten Vennootschap (BV)', minShareCapitalNote: 'EUR 0.01 statutory minimum (flexible shares)', typicalUseCase: 'Standard vehicle for international subsidiaries & holding/operating entities' },
      { id: 'nl_nv', name: 'Public Limited Company', localLabel: 'Naamloze Vennootschap (NV)', minShareCapitalNote: 'EUR 45,000 minimum share capital', typicalUseCase: 'Large capitalised or listed structures' },
      { id: 'nl_branch', name: 'Branch Office', localLabel: 'Nevenvestiging', minShareCapitalNote: 'No separate share capital', typicalUseCase: 'Direct commercial extension registered at KVK' },
    ],
    dimensionProfiles: {
      marketPotential: { indexScore: 84, rationale: 'Compact domestic market offset by unmatched EU logistics & export hub reach.' },
      taxAndIncentives: { indexScore: 79, rationale: 'Competitive two-bracket CIT, WBSO R&D wage reduction, and Innovation Box; verify Belastingdienst rules.' },
      operatingCosts: { indexScore: 60, costTier: 'Higher', rationale: 'Skilled Western European wage levels and prime Randstad industrial/office rents.' },
      regulatoryAccessibility: { indexScore: 83, rationale: 'Transparent KVK & English-accessible procedures; requires civil-law notary deed for BV and Vifo check where relevant.' },
      infrastructure: { indexScore: 93, rationale: 'Port of Rotterdam, Schiphol, rail corridors, and AMS-IX digital backbone.' },
      workforceSummary: 'Highly multilingual, educated STEM and logistics workforce; tight technical labour market in key clusters.',
      formationCostSummary: 'KVK registration fee (~EUR 80.10 statutory ref; verify current KVK tariff) plus mandatory civil-law notary deed fees.',
      corporateTaxSummary: 'Two-bracket CIT framework (19% lower bracket up to threshold / 25.8% standard headline rate — verify current Belastingdienst brackets).',
      vatSummary: '21% standard BTW (VAT), 9% reduced rate.',
      payrollCostSummary: 'Mandatory employer social/pension contributions; WBSO can offset qualifying R&D wage costs.',
    },
    officialInvestmentPortalName: 'Netherlands Foreign Investment Agency (NFIA)',
    officialInvestmentPortalUrl: 'https://investinholland.com/',
    registryAuthorityName: 'KVK (Netherlands Chamber of Commerce)',
    registryAuthorityUrl: 'https://www.kvk.nl/',
    taxAuthorityName: 'Belastingdienst',
    taxAuthorityUrl: 'https://www.belastingdienst.nl/',
    lastVerificationDate: '2025-02-01',
    verificationStatus: 'Requires Review',
  },
  {
    code: 'US',
    name: 'United States',
    regionGroup: 'North America',
    capital: 'Washington, D.C.',
    localCurrencyCode: 'USD',
    officialLanguages: ['English'],
    populationMetric: {
      label: 'Population',
      value: '~335+ million (US Census reference)',
      sourceName: 'U.S. Census Bureau',
      sourceUrl: 'https://www.census.gov/',
      referenceDate: '2024',
      verificationStatus: 'Requires Review',
    },
    gdpMetric: {
      label: 'Nominal GDP',
      value: 'Information not yet available (pending BEA sync)',
      sourceName: 'Bureau of Economic Analysis (BEA)',
      sourceUrl: 'https://www.bea.gov/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    gdpGrowthMetric: {
      label: 'Real GDP Growth',
      value: 'Information not yet available',
      sourceName: 'BEA',
      sourceUrl: 'https://www.bea.gov/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    economicOverview:
      'World’s largest consumer and enterprise capital market, with state-by-state business formation, diverse regional manufacturing and tech hubs, and deep private & public financing.',
    internationalTradeSummary:
      'USMCA trade bloc (US-Mexico-Canada) plus major Pacific, Atlantic, and Gulf port gateways.',
    infrastructureSummary:
      'Extensive interstate freight network, air cargo hubs, regional power grids, and world-leading university research clusters.',
    marketAccessSummary:
      'Immediate access to the US domestic market and USMCA North American supply chain.',
    businessEnvironmentSummary:
      'Fast state-level entity formation (Delaware, Texas, New York, Massachusetts, etc.), paired with federal IRS EIN, state tax nexus, and sector/CFIUS compliance.',
    keyAdvantages: [
      'Unmatched domestic market scale, venture/growth capital depth, and enterprise customer spending.',
      'Rapid state-level incorporation (often 24–72 hours online) with flexible corporate governance.',
      'Federal clean energy/manufacturing tax credits (IRA/CHIPS) combined with competitive state-level incentive packages.',
    ],
    regulatoryConsiderations: [
      'Dual federal + state legal, tax (state CIT/franchise/sales tax), and employment compliance.',
      'CFIUS national security review may apply to foreign acquisitions/investments in critical technologies, infrastructure, or data.',
      'Visa sponsorship (L-1, E-2, H-1B) and strict product/FDA/SEC/state licensing rules in regulated sectors.',
    ],
    legalStructures: [
      { id: 'us_c_corp', name: 'C-Corporation (State)', localLabel: 'Inc. / Corp. (e.g., Delaware C-Corp)', minShareCapitalNote: 'No federal statutory minimum capital', typicalUseCase: 'Preferred for venture-backed firms, international subsidiaries, and multi-investor structures' },
      { id: 'us_llc', name: 'Limited Liability Company', localLabel: 'LLC', minShareCapitalNote: 'No statutory minimum capital', typicalUseCase: 'Flexible operational subsidiaries (review cross-border tax classification carefully)' },
    ],
    dimensionProfiles: {
      marketPotential: { indexScore: 95, rationale: 'Largest single consumer & B2B market globally with USMCA trade access.' },
      taxAndIncentives: { indexScore: 74, rationale: '21% federal CIT plus state CIT/franchise taxes; substantial federal & state R&D/industrial incentives.' },
      operatingCosts: { indexScore: 62, costTier: 'Higher', rationale: 'High coastal tech/legal/healthcare-benefit costs; more moderate in Midwest/Southeast industrial corridors.' },
      regulatoryAccessibility: { indexScore: 76, rationale: 'Fast entity formation, offset by multi-state tax nexus complexity, CFIUS screening, and visa rules.' },
      infrastructure: { indexScore: 87, rationale: 'Nationwide interstate, freight rail, energy, and hyperscale digital infrastructure.' },
      workforceSummary: 'Deep specialised talent across tech, biotech, and advanced manufacturing; state-varying labour regulations.',
      formationCostSummary: 'State filing fees vary by state (typically USD 50–300+ official state filing; Delaware franchise tax & registered agent extra).',
      corporateTaxSummary: '21% federal corporate income tax plus applicable state corporate income/gross receipts tax (0% to ~11.5% depending on state).',
      vatSummary: 'No federal VAT; state and local sales & use taxes apply at state/municipal rates.',
      payrollCostSummary: 'Federal FICA (Social Security/Medicare), FUTA, state unemployment (SUTA), and employer-sponsored benefits.',
    },
    officialInvestmentPortalName: 'SelectUSA (U.S. Department of Commerce)',
    officialInvestmentPortalUrl: 'https://www.trade.gov/selectusa-home',
    registryAuthorityName: 'State Secretaries of State & IRS (EIN)',
    registryAuthorityUrl: 'https://www.irs.gov/',
    taxAuthorityName: 'Internal Revenue Service (IRS) & State Tax Agencies',
    taxAuthorityUrl: 'https://www.irs.gov/',
    lastVerificationDate: '2025-02-01',
    verificationStatus: 'Requires Review',
  },
  {
    code: 'BE',
    name: 'Belgium',
    regionGroup: 'Western Europe',
    capital: 'Brussels',
    localCurrencyCode: 'EUR',
    officialLanguages: ['Dutch', 'French', 'German'],
    populationMetric: {
      label: 'Population',
      value: '~11.8 million (Statbel reference)',
      sourceName: 'Statbel',
      sourceUrl: 'https://statbel.fgov.be/',
      referenceDate: '2024',
      verificationStatus: 'Requires Review',
    },
    gdpMetric: {
      label: 'Nominal GDP',
      value: 'Information not yet available',
      sourceName: 'Statbel / NBB',
      sourceUrl: 'https://www.nbb.be/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    gdpGrowthMetric: {
      label: 'Real GDP Growth',
      value: 'Information not yet available',
      sourceName: 'NBB',
      sourceUrl: 'https://www.nbb.be/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    economicOverview:
      'Heart of EU institutional governance and European distribution, anchored by the Port of Antwerp-Bruges, leading biopharma/vaccine manufacturing, and chemical clusters.',
    internationalTradeSummary:
      'Port of Antwerp-Bruges is Europe’s premier chemical and breakbulk maritime hub with dense Benelux/EU intermodal connections.',
    infrastructureSummary:
      'Dense highway, rail, inland waterway, and airport infrastructure connecting Brussels, Antwerp, Ghent, Leuven, and Liège.',
    marketAccessSummary:
      'Direct Eurozone & EU Single Market access in a trilingual crossroads between France, Netherlands, and Germany.',
    businessEnvironmentSummary:
      'Notary incorporation + Crossroads Bank for Enterprises (KBO/BCE), regional IPAs (FIT, hub.brussels, AWEX), and strong pharma/R&D payroll exemptions.',
    keyAdvantages: [
      'Global biopharma, clinical trials, and specialty chemical cluster (Antwerp, Leuven, Wallonia BioWin).',
      '80% R&D withholding tax exemption for qualifying scientific personnel and Innovation Income Deduction.',
      'Direct proximity to EU regulatory institutions in Brussels.',
    ],
    regulatoryConsiderations: [
      'Three regional governments (Flanders, Brussels-Capital, Wallonia) administer separate environmental permits and investment grants.',
      'Automatic wage indexation framework affects multi-year payroll forecasting.',
      'Interfederal FDI screening mechanism active since 2023 for non-EU strategic investments.',
    ],
    legalStructures: [
      { id: 'be_bv_srl', name: 'Private Limited Company', localLabel: 'BV / SRL', minShareCapitalNote: 'No fixed statutory minimum (sufficient initial equity plan required)', typicalUseCase: 'Standard flexible corporate vehicle under modern Belgian Companies Code' },
      { id: 'be_nv_sa', name: 'Public Limited Company', localLabel: 'NV / SA', minShareCapitalNote: 'EUR 61,500 statutory minimum capital', typicalUseCase: 'Large industrial groups and regulated financial entities' },
    ],
    dimensionProfiles: {
      marketPotential: { indexScore: 79, rationale: 'Strategic EU headquarters and distribution hub despite compact domestic population.' },
      taxAndIncentives: { indexScore: 77, rationale: '25% standard CIT (20% SME reduced bracket on first EUR 100k) plus strong R&D payroll & IP deductions.' },
      operatingCosts: { indexScore: 61, costTier: 'Higher', rationale: 'High employer social contributions & wage indexation offset by targeted R&D wage exemptions.' },
      regulatoryAccessibility: { indexScore: 74, rationale: 'Modernised Companies Code, though multi-regional language/permit rules require regional guidance.' },
      infrastructure: { indexScore: 88, rationale: 'Port of Antwerp-Bruges, Brussels Airport, Liège cargo hub, and dense rail/road grid.' },
      workforceSummary: 'Highly productive multilingual workforce; strong life-sciences, logistics, and EU regulatory specialists.',
      formationCostSummary: 'Notary deed + Crossroads Bank (KBO/BCE) & Belgian Official Gazette publication fees.',
      corporateTaxSummary: '25% standard CIT (20% SME bracket on first EUR 100,000 subject to conditions).',
      vatSummary: '21% standard VAT (12%, 6% reduced rates).',
      payrollCostSummary: 'Higher statutory social charges + wage indexation; R&D wage withholding exemptions improve net R&D cost.',
    },
    officialInvestmentPortalName: 'Invest in Belgium (FIT / hub.brussels / AWEX)',
    officialInvestmentPortalUrl: 'https://www.belgium.be/',
    registryAuthorityName: 'Crossroads Bank for Enterprises (KBO / BCE)',
    registryAuthorityUrl: 'https://economie.fgov.be/',
    taxAuthorityName: 'FPS Finance (SPF Finances / FOD Financiën)',
    taxAuthorityUrl: 'https://finance.belgium.be/',
    lastVerificationDate: '2025-02-01',
    verificationStatus: 'Requires Review',
  },
  {
    code: 'LU',
    name: 'Luxembourg',
    regionGroup: 'Western Europe',
    capital: 'Luxembourg City',
    localCurrencyCode: 'EUR',
    officialLanguages: ['Luxembourgish', 'French', 'German', 'English (widely used in finance)'],
    populationMetric: {
      label: 'Population',
      value: '~672,000 (STATEC reference)',
      sourceName: 'STATEC',
      sourceUrl: 'https://statistiques.public.lu/',
      referenceDate: '2024',
      verificationStatus: 'Requires Review',
    },
    gdpMetric: {
      label: 'Nominal GDP',
      value: 'Information not yet available',
      sourceName: 'STATEC',
      sourceUrl: 'https://statistiques.public.lu/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    gdpGrowthMetric: {
      label: 'Real GDP Growth',
      value: 'Information not yet available',
      sourceName: 'STATEC',
      sourceUrl: 'https://statistiques.public.lu/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    economicOverview:
      'AAA-rated European financial, fund-structuring, and cross-border corporate treasury centre expanding actively into space tech, cybersecurity, health-tech, and green finance.',
    internationalTradeSummary:
      'EU Single Market & Eurozone member with specialised air-freight hub (Cargolux / Findel) and deep cross-border commuter integration.',
    infrastructureSummary:
      'Tier-IV data centres, MeluXina supercomputer, air-cargo logistics, and modern business districts (Kirchberg, Belval).',
    marketAccessSummary:
      'Cross-border EU passporting hub for regulated investment funds, banks, insurers, and European corporate holdings.',
    businessEnvironmentSummary:
      'Notary incorporation + Luxembourg Business Registers (LBR / RCS), Luxinnovation R&D support, and CSSF regulatory oversight for financial entities.',
    keyAdvantages: [
      'Europe’s premier cross-border fund management, private equity/SICAR, and corporate holding jurisdiction.',
      'Political and AAA fiscal stability with multilingual international workforce.',
      'Targeted R&D, digitalisation, and clean-tech co-funding managed via Ministry of Economy & Luxinnovation.',
    ],
    regulatoryConsiderations: [
      'Business permit (autorisation d’établissement) is mandatory before starting commercial/industrial/craft operations.',
      'Strict CSSF licensing and substance requirements for financial and fund vehicles.',
      'High commercial real estate costs and tight local housing supply.',
    ],
    legalStructures: [
      { id: 'lu_sarl', name: 'Private Limited Company', localLabel: 'SARL', minShareCapitalNote: 'EUR 12,000 statutory minimum share capital', typicalUseCase: 'Most common corporate subsidiary & holding vehicle' },
      { id: 'lu_sa', name: 'Public Limited Company', localLabel: 'SA', minShareCapitalNote: 'EUR 30,000 statutory minimum share capital', typicalUseCase: 'Larger operating groups and regulated financial entities' },
    ],
    dimensionProfiles: {
      marketPotential: { indexScore: 76, rationale: 'Small domestic market, premier pan-European financial & corporate hub reach.' },
      taxAndIncentives: { indexScore: 78, rationale: 'Combined corporate & municipal business tax framework; IP box & investment tax credits available.' },
      operatingCosts: { indexScore: 54, costTier: 'Higher', rationale: 'High office rents and financial/legal specialist compensation.' },
      regulatoryAccessibility: { indexScore: 81, rationale: 'Predictable legal framework; mandatory business permit & CSSF authorisation for financial firms.' },
      infrastructure: { indexScore: 89, rationale: 'Tier-IV data centres, air cargo hub, and modern business campuses.' },
      workforceSummary: 'Highly multilingual talent augmented by 200k+ daily cross-border commuters from FR, BE, and DE.',
      formationCostSummary: 'Notary deed + LBR RCS filing + minimum share capital deposit (EUR 12k SARL / EUR 30k SA).',
      corporateTaxSummary: 'Combined corporate income tax + solidarity surcharge + municipal business tax (~24.94% headline Luxembourg City ref; verify 2025 rate updates).',
      vatSummary: '17% standard VAT rate (lowest standard VAT rate in the EU).',
      payrollCostSummary: 'Lower statutory employer social rate (~12–15% bracket) paired with automatic wage indexation.',
    },
    officialInvestmentPortalName: 'Luxembourg Trade & Invest / Luxinnovation',
    officialInvestmentPortalUrl: 'https://www.tradeandinvest.lu/',
    registryAuthorityName: 'Luxembourg Business Registers (LBR / RCS)',
    registryAuthorityUrl: 'https://www.lbr.lu/',
    taxAuthorityName: 'Administration des Contributions Directes (ACD)',
    taxAuthorityUrl: 'https://impotsdirects.public.lu/',
    lastVerificationDate: '2025-02-01',
    verificationStatus: 'Requires Review',
  },
  {
    code: 'MT',
    name: 'Malta',
    regionGroup: 'Southern Europe',
    capital: 'Valletta',
    localCurrencyCode: 'EUR',
    officialLanguages: ['Maltese', 'English'],
    populationMetric: {
      label: 'Population',
      value: '~550,000+ (NSO Malta reference)',
      sourceName: 'National Statistics Office (NSO Malta)',
      sourceUrl: 'https://nso.gov.mt/',
      referenceDate: '2024',
      verificationStatus: 'Requires Review',
    },
    gdpMetric: {
      label: 'Nominal GDP',
      value: 'Information not yet available',
      sourceName: 'NSO Malta',
      sourceUrl: 'https://nso.gov.mt/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    gdpGrowthMetric: {
      label: 'Real GDP Growth',
      value: 'Information not yet available',
      sourceName: 'NSO Malta',
      sourceUrl: 'https://nso.gov.mt/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    economicOverview:
      'English-speaking EU & Eurozone Mediterranean island economy specialised in software, financial services, maritime/aviation services, pharmaceuticals manufacturing, and tourism.',
    internationalTradeSummary:
      'EU Single Market member with strategic Mediterranean transshipment hub (Malta Freeport) and English-law commercial tradition.',
    infrastructureSummary:
      'Malta Freeport maritime hub, international airport, industrial parks managed by INDIS Malta, and submarine fibre connectivity.',
    marketAccessSummary:
      'EU Single Market & Eurozone passporting combined with Mediterranean/North Africa proximity.',
    businessEnvironmentSummary:
      'Fast digital incorporation via Malta Business Registry (MBR), Malta Enterprise grants/tax credits, and English as an official business language.',
    keyAdvantages: [
      'English as an official language with hybrid civil/common-law corporate framework.',
      'Malta Enterprise R&D, investment aid, and industrial space allocation support.',
      'EU & Eurozone membership with competitive operating cost base vs Northern/Western European capitals.',
    ],
    regulatoryConsiderations: [
      'Small domestic market requires export-oriented business model.',
      'Strict AML/KYC and MFSA regulatory standards for financial services and corporate banking onboarding.',
      'Limited industrial land supply — allocation through INDIS Malta should be confirmed early.',
    ],
    legalStructures: [
      { id: 'mt_ltd', name: 'Private Limited Liability Company', localLabel: 'Private Ltd', minShareCapitalNote: 'EUR 1,164.69 statutory minimum (20% paid up)', typicalUseCase: 'Standard trading, tech, and holding subsidiary' },
      { id: 'mt_plc', name: 'Public Limited Company', localLabel: 'PLC', minShareCapitalNote: 'EUR 46,587.47 statutory minimum (25% paid up)', typicalUseCase: 'Larger capital-raising or regulated entities' },
    ],
    dimensionProfiles: {
      marketPotential: { indexScore: 67, rationale: 'Small domestic market, strong EU/Mediterranean niche service & export positioning.' },
      taxAndIncentives: { indexScore: 80, rationale: '35% headline CIT subject to full imputation / shareholder refund mechanics and Malta Enterprise tax credits (verify professional advice).' },
      operatingCosts: { indexScore: 73, costTier: 'Moderate', rationale: 'Moderate salaries and office costs relative to mainland Western Europe.' },
      regulatoryAccessibility: { indexScore: 74, rationale: 'MBR online registry in English; enhanced bank KYC onboarding and MFSA scrutiny in regulated sectors.' },
      infrastructure: { indexScore: 73, rationale: 'Freeport maritime logistics & fibre links; island physical scale constraints.' },
      workforceSummary: 'English-speaking workforce supplemented by EU/non-EU skilled talent; tight competition for senior tech & compliance staff.',
      formationCostSummary: 'MBR registration fee scales with authorised share capital (starting ~EUR 245 official tariff; verify MBR schedule).',
      corporateTaxSummary: '35% statutory corporate income tax rate (shareholder tax refund / imputation rules may apply on qualifying distributions).',
      vatSummary: '18% standard VAT rate (reduced 7%, 5% rates).',
      payrollCostSummary: 'Capped weekly Class 1 employer social security contributions (~10% up to statutory cap).',
    },
    officialInvestmentPortalName: 'Malta Enterprise',
    officialInvestmentPortalUrl: 'https://www.maltaenterprise.com/',
    registryAuthorityName: 'Malta Business Registry (MBR)',
    registryAuthorityUrl: 'https://mbr.mt/',
    taxAuthorityName: 'Malta Tax and Customs Administration (MTCA)',
    taxAuthorityUrl: 'https://cfr.gov.mt/',
    lastVerificationDate: '2025-02-01',
    verificationStatus: 'Requires Review',
  },
  {
    code: 'CA',
    name: 'Canada',
    regionGroup: 'North America',
    capital: 'Ottawa',
    localCurrencyCode: 'CAD',
    officialLanguages: ['English', 'French'],
    populationMetric: {
      label: 'Population',
      value: '~41+ million (Statistics Canada reference)',
      sourceName: 'Statistics Canada',
      sourceUrl: 'https://www.statcan.gc.ca/',
      referenceDate: '2024',
      verificationStatus: 'Requires Review',
    },
    gdpMetric: {
      label: 'Nominal GDP',
      value: 'Information not yet available',
      sourceName: 'Statistics Canada',
      sourceUrl: 'https://www.statcan.gc.ca/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    gdpGrowthMetric: {
      label: 'Real GDP Growth',
      value: 'Information not yet available',
      sourceName: 'Statistics Canada',
      sourceUrl: 'https://www.statcan.gc.ca/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    economicOverview:
      'G7 economy offering dual USMCA (North America) and CETA (EU) trade access, globally recognised AI/clean-tech ecosystems, and generous SR&ED research tax credits.',
    internationalTradeSummary:
      'Unique dual preferential trade access to both North America (USMCA) and the European Union (CETA), plus CPTPP Asia-Pacific.',
    infrastructureSummary:
      'Low-cost hydro/renewable electricity in Quebec/BC/Ontario, major Pacific and Atlantic ports (Vancouver, Montreal, Halifax), and AI research corridors.',
    marketAccessSummary:
      'Direct North American and EU trade treaty platform with stable banking and rule of law.',
    businessEnvironmentSummary:
      'Federal (Corporations Canada) or provincial incorporation, Global Talent Stream work permits, and coordinated Invest in Canada concierge support.',
    keyAdvantages: [
      'Generous SR&ED (Scientific Research & Experimental Development) refundable/non-refundable tax credits.',
      'Dual trade access to the US (USMCA) and European Union (CETA).',
      'Clean hydro electricity and competitive AI/engineering talent costs relative to US coastal hubs.',
    ],
    regulatoryConsiderations: [
      'Investment Canada Act net-benefit & national security reviews on acquisitions above statutory thresholds.',
      'Federal + provincial corporate/sales tax registration (GST/HST/PST) and extra-provincial registration rules.',
      'Certain corporate structures require Canadian resident directors depending on federal vs provincial jurisdiction (e.g., BC/ON vs CBCA).',
    ],
    legalStructures: [
      { id: 'ca_corp', name: 'Federal or Provincial Corporation', localLabel: 'Inc. / Corp. / Ltée (CBCA or Provincial)', minShareCapitalNote: 'No statutory minimum share capital', typicalUseCase: 'Standard subsidiary (provincial incorporation in ON/BC often removes resident director requirement)' },
      { id: 'ca_branch', name: 'Extra-Provincial Branch', localLabel: 'Foreign Branch Registration', minShareCapitalNote: 'No separate share capital', typicalUseCase: 'Direct foreign entity operations (requires extra-provincial licensing)' },
    ],
    dimensionProfiles: {
      marketPotential: { indexScore: 85, rationale: 'G7 economy with USMCA + CETA + CPTPP trade access.' },
      taxAndIncentives: { indexScore: 82, rationale: 'Combined federal (15% general) + provincial CIT (~26.5% combined ref), boosted by generous SR&ED credits.' },
      operatingCosts: { indexScore: 70, costTier: 'Moderate', rationale: 'Competitive engineering salaries and low hydro industrial power relative to major US metros.' },
      regulatoryAccessibility: { indexScore: 80, rationale: 'Fast online incorporation; Investment Canada Act screening applies to larger acquisitions.' },
      infrastructure: { indexScore: 84, rationale: 'Clean electricity, transcontinental rail/ports, and strong AI/university hubs.' },
      workforceSummary: 'Highly educated bilingual/multicultural STEM talent supported by Global Talent Stream immigration.',
      formationCostSummary: 'CAD 200 federal Corporations Canada online fee (or provincial fees CAD 300–350+) + NUANS name report.',
      corporateTaxSummary: 'Combined federal + provincial general CIT typically ~23%–31% depending on province; small-business deductions available for CCPCs.',
      vatSummary: '5% federal GST plus provincial PST or combined HST (13%–15% in participating provinces).',
      payrollCostSummary: 'Employer CPP/QPP, EI, and provincial health/workers’ compensation contributions.',
    },
    officialInvestmentPortalName: 'Invest in Canada',
    officialInvestmentPortalUrl: 'https://www.investcanada.ca/',
    registryAuthorityName: 'Corporations Canada (ISED)',
    registryAuthorityUrl: 'https://ised-isde.canada.ca/',
    taxAuthorityName: 'Canada Revenue Agency (CRA)',
    taxAuthorityUrl: 'https://www.canada.ca/en/revenue-agency.html',
    lastVerificationDate: '2025-02-01',
    verificationStatus: 'Requires Review',
  },
  {
    code: 'PL',
    name: 'Poland',
    regionGroup: 'Central Europe',
    capital: 'Warsaw',
    localCurrencyCode: 'PLN',
    officialLanguages: ['Polish'],
    populationMetric: {
      label: 'Population',
      value: '~37.6 million (GUS reference)',
      sourceName: 'Statistics Poland (GUS)',
      sourceUrl: 'https://stat.gov.pl/',
      referenceDate: '2024',
      verificationStatus: 'Requires Review',
    },
    gdpMetric: {
      label: 'Nominal GDP',
      value: 'Information not yet available',
      sourceName: 'GUS / Eurostat',
      sourceUrl: 'https://stat.gov.pl/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    gdpGrowthMetric: {
      label: 'Real GDP Growth',
      value: 'Information not yet available',
      sourceName: 'GUS / Eurostat',
      sourceUrl: 'https://stat.gov.pl/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    economicOverview:
      'Central Europe’s largest economy and a major European nearshoring hub for advanced manufacturing, EV batteries/automotive, shared services, and software engineering.',
    internationalTradeSummary:
      'Full EU Single Market member strategically bridging Western Europe, the Baltic Sea (Port of Gdańsk), and Central/Eastern corridors.',
    infrastructureSummary:
      'Rapidly expanded expressway network, Baltic deepwater container terminal (Gdańsk), industrial parks, and modern logistics parks.',
    marketAccessSummary:
      'Large domestic consumer market (~37.6M) plus duty-free EU Single Market access.',
    businessEnvironmentSummary:
      'Online S24 incorporation for Sp. z o.o., Polish Investment Zone (PSI) regional CIT exemptions, and strong engineering universities.',
    keyAdvantages: [
      'Competitive skilled manufacturing and IT operating costs inside the EU Single Market.',
      'Polish Investment Zone (PSI) provides 10–15 year CIT exemptions nationwide depending on regional aid intensity.',
      'Large STEM graduate pool across Warsaw, Kraków, Wrocław, Gdańsk, and Katowice.',
    ],
    regulatoryConsiderations: [
      'Outside Eurozone (local currency PLN — FX exposure if revenues are in EUR/USD).',
      'Mandatory JPK_VAT SAF-T digital tax reporting and KSeF e-invoicing rollout schedule.',
      'Strict tax-residency & transfer pricing documentation requirements for cross-border groups.',
    ],
    legalStructures: [
      { id: 'pl_sp_zoo', name: 'Limited Liability Company', localLabel: 'Sp. z o.o.', minShareCapitalNote: 'PLN 5,000 statutory minimum share capital', typicalUseCase: 'Primary corporate subsidiary vehicle; eligible for online S24 filing' },
      { id: 'pl_psa', name: 'Simple Joint-Stock Company', localLabel: 'PSA', minShareCapitalNote: 'PLN 1 statutory minimum share capital', typicalUseCase: 'Innovative tech & venture startups' },
    ],
    dimensionProfiles: {
      marketPotential: { indexScore: 83, rationale: 'Largest Central European EU domestic market & fast-growing nearshoring industrial base.' },
      taxAndIncentives: { indexScore: 81, rationale: '19% CIT (9% small-taxpayer bracket) plus Polish Investment Zone (PSI) exemptions & 200% R&D super-deduction.' },
      operatingCosts: { indexScore: 82, costTier: 'Lower', rationale: 'Meaningfully lower industrial labour, construction, and engineering costs vs Western Europe.' },
      regulatoryAccessibility: { indexScore: 73, rationale: 'Online S24 registration speeds setup, though tax/e-invoicing compliance is formalised and Polish-language.' },
      infrastructure: { indexScore: 79, rationale: 'Modern expressways, Baltic Port of Gdańsk, and top-tier logistics warehousing.' },
      workforceSummary: 'Strong engineering, manufacturing, automotive, and software talent; wage growth trending up in tech hubs.',
      formationCostSummary: 'PLN 350 online S24 KRS court+monitor fee (higher if notarised traditional deed used).',
      corporateTaxSummary: '19% standard CIT (9% reduced rate for qualifying small taxpayers under EUR 2M revenue threshold).',
      vatSummary: '23% standard VAT rate (8%, 5% reduced rates).',
      payrollCostSummary: 'Employer ZUS social security contributions (~19.5%–22.1% illustrative range).',
    },
    officialInvestmentPortalName: 'Polish Investment and Trade Agency (PAIH)',
    officialInvestmentPortalUrl: 'https://www.paih.gov.pl/',
    registryAuthorityName: 'National Court Register (KRS / PRS S24)',
    registryAuthorityUrl: 'https://prs.ms.gov.pl/',
    taxAuthorityName: 'Ministry of Finance / Krajowa Administracja Skarbowa (KAS)',
    taxAuthorityUrl: 'https://www.podatki.gov.pl/',
    lastVerificationDate: '2025-02-01',
    verificationStatus: 'Requires Review',
  },
  {
    code: 'CZ',
    name: 'Czechia',
    regionGroup: 'Central Europe',
    capital: 'Prague',
    localCurrencyCode: 'CZK',
    officialLanguages: ['Czech'],
    populationMetric: {
      label: 'Population',
      value: '~10.9 million (CZSO reference)',
      sourceName: 'Czech Statistical Office (CZSO)',
      sourceUrl: 'https://www.czso.cz/',
      referenceDate: '2024',
      verificationStatus: 'Requires Review',
    },
    gdpMetric: {
      label: 'Nominal GDP',
      value: 'Information not yet available',
      sourceName: 'CZSO / Eurostat',
      sourceUrl: 'https://www.czso.cz/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    gdpGrowthMetric: {
      label: 'Real GDP Growth',
      value: 'Information not yet available',
      sourceName: 'CZSO',
      sourceUrl: 'https://www.czso.cz/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    economicOverview:
      'Highly industrialised EU member in the heart of Europe with deep automotive, precision machinery, electron microscopy, cybersecurity, and R&D roots.',
    internationalTradeSummary:
      'Deeply integrated into German and pan-European manufacturing supply chains within the EU Single Market.',
    infrastructureSummary:
      'Central European rail/road corridor connecting Prague, Brno, and Ostrava to Munich, Vienna, Berlin, and Warsaw.',
    marketAccessSummary:
      'Direct EU Single Market access bordering Germany, Austria, Poland, and Slovakia.',
    businessEnvironmentSummary:
      'Notarial incorporation of s.r.o. with CZK 1 statutory capital, CzechInvest advisory, and national R&D tax deductions.',
    keyAdvantages: [
      'One of Europe’s highest shares of manufacturing & precision engineering output in GDP.',
      'Strong technical universities (CTU Prague, Brno University of Technology) and competitive R&D cost base.',
      'CzechInvest incentives for high-tech manufacturing, technology centres, and strategic projects.',
    ],
    regulatoryConsiderations: [
      'Very low structural unemployment makes recruiting specialised factory/technical labour competitive.',
      'Local currency CZK (outside Eurozone) and Czech-language official corporate/tax filings.',
      'Foreign Investment Screening Act applies to critical infrastructure, dual-use, and strategic sectors.',
    ],
    legalStructures: [
      { id: 'cz_sro', name: 'Limited Liability Company', localLabel: 's.r.o.', minShareCapitalNote: 'CZK 1 statutory minimum per shareholder (higher advised)', typicalUseCase: 'Primary corporate subsidiary vehicle' },
      { id: 'cz_as', name: 'Joint-Stock Company', localLabel: 'a.s.', minShareCapitalNote: 'CZK 2,000,000 (or EUR 80,000) statutory minimum', typicalUseCase: 'Large industrial operations and capital markets' },
    ],
    dimensionProfiles: {
      marketPotential: { indexScore: 76, rationale: 'Compact domestic market integrated tightly into DACH/EU industrial supply chains.' },
      taxAndIncentives: { indexScore: 77, rationale: '21% CIT (updated 2024 statutory rate) offset by 100%–110% R&D deduction & CzechInvest strategic grants.' },
      operatingCosts: { indexScore: 77, costTier: 'Moderate', rationale: 'Lower engineering/industrial costs than Western Europe, though rising due to tight labour market.' },
      regulatoryAccessibility: { indexScore: 75, rationale: 'Clear Commercial Register + trade licensing; foreign investment screening in critical sectors.' },
      infrastructure: { indexScore: 80, rationale: 'Dense Central European road/rail grid and established industrial zones.' },
      workforceSummary: 'Strong mechanical engineering, automotive, and cybersecurity talent; low unemployment requires proactive hiring.',
      formationCostSummary: 'Notarial deed + Commercial Register court fee (CZK 6,000 standard / lower via direct notary entry) + trade licence CZK 1,000.',
      corporateTaxSummary: '21% standard corporate income tax rate.',
      vatSummary: '21% standard VAT rate (12% consolidated reduced rate).',
      payrollCostSummary: 'Employer social security & health insurance contributions (~33.8% combined statutory employer rate; verify caps).',
    },
    officialInvestmentPortalName: 'CzechInvest',
    officialInvestmentPortalUrl: 'https://www.czechinvest.org/',
    registryAuthorityName: 'Public Register (Veřejný rejstřík — Ministry of Justice)',
    registryAuthorityUrl: 'https://or.justice.cz/',
    taxAuthorityName: 'Financial Administration of the Czech Republic (Finanční správa)',
    taxAuthorityUrl: 'https://www.financnisprava.cz/',
    lastVerificationDate: '2025-02-01',
    verificationStatus: 'Requires Review',
  },
  {
    code: 'IE',
    name: 'Ireland',
    regionGroup: 'Northern Europe',
    capital: 'Dublin',
    localCurrencyCode: 'EUR',
    officialLanguages: ['English', 'Irish'],
    populationMetric: {
      label: 'Population',
      value: '~5.38 million (CSO Ireland reference)',
      sourceName: 'Central Statistics Office (CSO)',
      sourceUrl: 'https://www.cso.ie/',
      referenceDate: '2024',
      verificationStatus: 'Requires Review',
    },
    gdpMetric: {
      label: 'Nominal GDP',
      value: 'Information not yet available',
      sourceName: 'CSO Ireland',
      sourceUrl: 'https://www.cso.ie/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    gdpGrowthMetric: {
      label: 'Real GDP Growth',
      value: 'Information not yet available',
      sourceName: 'CSO Ireland',
      sourceUrl: 'https://www.cso.ie/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    economicOverview:
      'Only native English-speaking Eurozone & EU Single Market hub, globally renowned for biopharmaceutical manufacturing, MedTech (Galway), cloud/software EMEA headquarters, and international aviation finance.',
    internationalTradeSummary:
      'Full EU Single Market & Eurozone access plus Common Travel Area links with the UK.',
    infrastructureSummary:
      'Strong transatlantic & European subsea cable connectivity, major biopharma manufacturing parks, and international air routes (Dublin, Shannon, Cork).',
    marketAccessSummary:
      'Tariff-free EU Single Market & Eurozone hub with common-law English commercial environment.',
    businessEnvironmentSummary:
      'Fast digital incorporation via Companies Registration Office (CRO), IDA Ireland & Enterprise Ireland grants, and 30% refundable R&D tax credit.',
    keyAdvantages: [
      'Native English-speaking common-law EU & Eurozone member.',
      '12.5% trading CIT for SMEs (15% Pillar Two rate for EUR 750M+ groups) plus 30% R&D tax credit.',
      'World-leading biopharma, MedTech, and software EMEA HQ clusters supported by IDA Ireland.',
    ],
    regulatoryConsiderations: [
      'At least one EEA-resident director required for an Irish Ltd (or statutory Section 137 bond).',
      'Dublin commercial housing/office pressure and energy/water infrastructure constraints for data centres.',
      'Screening of Third Country Transactions Act applies to non-EEA investments in critical sectors.',
    ],
    legalStructures: [
      { id: 'ie_ltd', name: 'Private Company Limited by Shares', localLabel: 'LTD (Companies Act 2014)', minShareCapitalNote: 'No statutory minimum authorised share capital', typicalUseCase: 'Standard Irish subsidiary for international businesses' },
      { id: 'ie_dac', name: 'Designated Activity Company', localLabel: 'DAC', minShareCapitalNote: 'Defined objects clause; no general statutory minimum', typicalUseCase: 'Regulated financial, SPV, or JV structures' },
    ],
    dimensionProfiles: {
      marketPotential: { indexScore: 81, rationale: 'Small domestic market, premier EMEA export & headquarters base for EU Single Market.' },
      taxAndIncentives: { indexScore: 88, rationale: '12.5% trading CIT (15% for EUR 750M+ MNE groups), 30% R&D tax credit, Knowledge Development Box, IDA grants.' },
      operatingCosts: { indexScore: 59, costTier: 'Higher', rationale: 'Higher Dublin office/housing and senior tech/pharma pay; more competitive in Cork, Galway, Limerick.' },
      regulatoryAccessibility: { indexScore: 84, rationale: 'English-language common law & fast CRO registration (note EEA director or bond rule).' },
      infrastructure: { indexScore: 82, rationale: 'Strong digital subsea links & Dublin/Cork/Shannon air cargo; grid/housing bottlenecks in Dublin.' },
      workforceSummary: 'Young, highly educated English-speaking STEM, pharma, and financial services talent pool.',
      formationCostSummary: 'EUR 50 standard online CRO filing fee (plus optional Section 137 bond if no EEA-resident director).',
      corporateTaxSummary: '12.5% standard trading income rate (15% minimum effective rate for MNE groups ≥ EUR 750M revenue; 25% passive income).',
      vatSummary: '23% standard VAT rate (reduced 13.5%, 9% rates).',
      payrollCostSummary: 'Employer PRSI (~11.05% headline rate above weekly threshold; verify Revenue schedules).',
    },
    officialInvestmentPortalName: 'IDA Ireland / Enterprise Ireland',
    officialInvestmentPortalUrl: 'https://www.idaireland.com/',
    registryAuthorityName: 'Companies Registration Office (CRO)',
    registryAuthorityUrl: 'https://www.cro.ie/',
    taxAuthorityName: 'Revenue Commissioners',
    taxAuthorityUrl: 'https://www.revenue.ie/',
    lastVerificationDate: '2025-02-01',
    verificationStatus: 'Requires Review',
  },
  {
    code: 'DK',
    name: 'Denmark',
    regionGroup: 'Northern Europe',
    capital: 'Copenhagen',
    localCurrencyCode: 'DKK',
    officialLanguages: ['Danish', 'English (widely spoken in business)'],
    populationMetric: {
      label: 'Population',
      value: '~5.97 million (Statistics Denmark reference)',
      sourceName: 'Statistics Denmark',
      sourceUrl: 'https://www.dst.dk/',
      referenceDate: '2024',
      verificationStatus: 'Requires Review',
    },
    gdpMetric: {
      label: 'Nominal GDP',
      value: 'Information not yet available',
      sourceName: 'Statistics Denmark',
      sourceUrl: 'https://www.dst.dk/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    gdpGrowthMetric: {
      label: 'Real GDP Growth',
      value: 'Information not yet available',
      sourceName: 'Statistics Denmark',
      sourceUrl: 'https://www.dst.dk/',
      referenceDate: '2024',
      verificationStatus: 'Information Unavailable',
    },
    economicOverview:
      'Nordic innovation leader recognised globally for life sciences/pharmaceuticals (Medicon Valley), offshore wind & green transition technology, maritime shipping, and digital government.',
    internationalTradeSummary:
      'EU Single Market gateway bridging Continental Europe and the Nordic region via the Øresund link and major maritime ports.',
    infrastructureSummary:
      'World-leading renewable wind grid integration, Port of Aarhus & Copenhagen-Malmö Port, and fully digitalised public administration.',
    marketAccessSummary:
      'EU Single Market access combined with close Nordic integration (Sweden, Norway, Finland).',
    businessEnvironmentSummary:
      'Fast digital Virk/Danish Business Authority setup, flexible "flexicurity" labour model, low employer social charges, and Innovation Fund Denmark R&D programmes.',
    keyAdvantages: [
      'World-class life sciences (Medicon Valley) and offshore wind / green-tech clusters.',
      'Digital-first incorporation via Virk.dk and low direct employer social security add-ons vs mainland peers.',
      'Flexible labour market ("flexicurity") and top-ranked institutional transparency.',
    ],
    regulatoryConsiderations: [
      'NemKonto / MitID digital business onboarding often takes extra time for non-resident directors without Danish CPR/CVR.',
      'High base gross wages and strict environmental/permitting standards in green-tech & pharma.',
      'Danish Investment Screening Act covers sensitive technologies and critical infrastructure.',
    ],
    legalStructures: [
      { id: 'dk_aps', name: 'Private Limited Company', localLabel: 'Anpartsselskab (ApS)', minShareCapitalNote: 'DKK 40,000 minimum (note legislative reforms reducing to DKK 20,000 — verify current Erhvervsstyrelsen rule)', typicalUseCase: 'Standard subsidiary & SME operating entity' },
      { id: 'dk_as', name: 'Public Limited Company', localLabel: 'Aktieselskab (A/S)', minShareCapitalNote: 'DKK 400,000 statutory minimum capital', typicalUseCase: 'Larger subsidiaries and institutional structures' },
    ],
    dimensionProfiles: {
      marketPotential: { indexScore: 78, rationale: 'High-income Nordic & EU gateway (Medicon Valley cross-border reach with Southern Sweden).' },
      taxAndIncentives: { indexScore: 76, rationale: '22% CIT + 130% R&D super-deduction / R&D tax credit scheme and green innovation grants.' },
      operatingCosts: { indexScore: 63, costTier: 'Higher', rationale: 'High gross salaries partially balanced by very low statutory employer social contributions.' },
      regulatoryAccessibility: { indexScore: 86, rationale: 'Highly digital Virk.dk & Danish Business Authority; non-resident MitID & bank KYC require planning.' },
      infrastructure: { indexScore: 90, rationale: 'Øresund bridge, maritime hubs, renewable power grid, and digital public services.' },
      workforceSummary: 'Highly skilled English-fluent STEM, biotech, maritime, and renewable engineering workforce.',
      formationCostSummary: 'DKK 670 online Virk.dk registration fee for ApS/A/S (verify current Erhvervsstyrelsen tariff) + share capital deposit.',
      corporateTaxSummary: '22% standard corporate income tax rate.',
      vatSummary: '25% standard VAT (moms) rate.',
      payrollCostSummary: 'Low statutory employer social contributions (ATP/holiday/labour market fees), with higher gross base pay.',
    },
    officialInvestmentPortalName: 'Invest in Denmark (Ministry of Foreign Affairs)',
    officialInvestmentPortalUrl: 'https://investindk.com/',
    registryAuthorityName: 'Danish Business Authority (Erhvervsstyrelsen / Virk.dk)',
    registryAuthorityUrl: 'https://datacvr.virk.dk/',
    taxAuthorityName: 'Danish Tax Agency (Skattestyrelsen)',
    taxAuthorityUrl: 'https://skat.dk/',
    lastVerificationDate: '2025-02-01',
    verificationStatus: 'Requires Review',
  },
];

export const EXPANSION_REGIONS: ExpansionRegion[] = [
  { id: 'reg-ch-zh', countryCode: 'CH', name: 'Zurich & Greater Zurich Area', regionType: 'Financial Hub', keyFocusSectors: ['financial_services', 'technology', 'healthcare', 'manufacturing'], summary: 'Switzerland’s primary banking, insurtech, AI/robotics (ETH Zurich), and international corporate headquarters hub.' },
  { id: 'reg-ch-ge', countryCode: 'CH', name: 'Geneva · Vaud (Lake Geneva / Health Valley)', regionType: 'Innovation & R&D Cluster', keyFocusSectors: ['healthcare', 'technology', 'financial_services', 'manufacturing'], summary: 'EPFL Lausanne, MedTech, biotech, precision watchmaking/micro-engineering, and international trade/commodity finance.' },
  { id: 'reg-ch-bs', countryCode: 'CH', name: 'Basel & Northwestern Switzerland', regionType: 'Innovation & R&D Cluster', keyFocusSectors: ['healthcare', 'logistics', 'manufacturing'], summary: 'Europe’s premier biopharma and life-sciences cluster paired with Swiss Rhine ports and tri-border France/Germany logistics.' },
  { id: 'reg-ch-zg', countryCode: 'CH', name: 'Zug & Central Switzerland', regionType: 'Financial Hub', keyFocusSectors: ['financial_services', 'technology', 'healthcare'], summary: 'Low-tax cantonal corporate hub noted for fintech, digital assets regulation, MedTech, and regional HQ operations.' },
  { id: 'reg-ch-be', countryCode: 'CH', name: 'Bern · Biel/Bienne · Mittelland', regionType: 'Industrial & Logistics Hub', keyFocusSectors: ['manufacturing', 'automotive', 'renewable_energy', 'healthcare'], summary: 'Precision CNC manufacturing, med-tech assembly, cleantech engineering, and federal administrative centre.' },
  { id: 'reg-fr-idf', countryCode: 'FR', name: 'Paris-Saclay & Île-de-France', regionType: 'Innovation & R&D Cluster', keyFocusSectors: ['technology', 'healthcare', 'financial_services', 'renewable_energy'], summary: 'Leading European AI, deep-tech, financial headquarters, and life-sciences R&D cluster.' },
  { id: 'reg-fr-ara', countryCode: 'FR', name: 'Lyon & Auvergne-Rhône-Alpes', regionType: 'Industrial & Logistics Hub', keyFocusSectors: ['healthcare', 'manufacturing', 'renewable_energy', 'automotive'], summary: 'Biotech/vaccines, precision industry, hydrogen/clean energy, and north-south European logistics.' },
  { id: 'reg-fr-occ', countryCode: 'FR', name: 'Toulouse & Occitanie', regionType: 'Innovation & R&D Cluster', keyFocusSectors: ['manufacturing', 'automotive', 'technology', 'renewable_energy'], summary: 'Aerospace engineering, embedded software, robotics, and sustainable mobility.' },
  { id: 'reg-nl-zh', countryCode: 'NL', name: 'Randstad (Amsterdam · Rotterdam · Leiden)', regionType: 'Financial Hub', keyFocusSectors: ['logistics', 'healthcare', 'financial_services', 'technology'], summary: 'Port of Rotterdam logistics, Schiphol trade, Leiden Bio Science Park, and Amsterdam fintech/AI.' },
  { id: 'reg-nl-br', countryCode: 'NL', name: 'Brainport Eindhoven & Brabant', regionType: 'Innovation & R&D Cluster', keyFocusSectors: ['manufacturing', 'healthcare', 'technology', 'automotive'], summary: 'High-tech systems, MedTech equipment engineering, robotics, and semiconductor supply chain.' },
  { id: 'reg-nl-ge', countryCode: 'NL', name: 'Wageningen Food Valley', regionType: 'Innovation & R&D Cluster', keyFocusSectors: ['agri_food', 'renewable_energy'], summary: 'Globally recognised agri-food, precision nutrition, and circular bioeconomy R&D hub.' },
  { id: 'reg-us-ne', countryCode: 'US', name: 'Boston / Northeast Corridor', regionType: 'Innovation & R&D Cluster', keyFocusSectors: ['healthcare', 'technology', 'financial_services'], summary: 'Biopharma, medical devices, robotics, and institutional capital markets.' },
  { id: 'reg-us-tx', countryCode: 'US', name: 'Texas (Austin · Dallas · Houston)', regionType: 'Industrial & Logistics Hub', keyFocusSectors: ['renewable_energy', 'manufacturing', 'technology', 'logistics'], summary: 'Energy transition, semiconductor/industrial manufacturing, and central North American logistics.' },
  { id: 'reg-us-mw', countryCode: 'US', name: 'Midwest & Southeast Industrial Belt', regionType: 'Industrial & Logistics Hub', keyFocusSectors: ['automotive', 'manufacturing', 'agri_food', 'logistics'], summary: 'EV battery plants, automotive suppliers, industrial automation, and food processing.' },
  { id: 'reg-be-fl', countryCode: 'BE', name: 'Antwerp · Leuven · Ghent (Flanders)', regionType: 'Industrial & Logistics Hub', keyFocusSectors: ['logistics', 'healthcare', 'manufacturing', 'agri_food'], summary: 'Port of Antwerp-Bruges maritime/chemical hub and imec/VIB biotech & nanoelectronics.' },
  { id: 'reg-be-wa', countryCode: 'BE', name: 'Brussels · Wavre · Liège', regionType: 'Capital & Metro', keyFocusSectors: ['financial_services', 'healthcare', 'logistics'], summary: 'EU regulatory/corporate HQs, Wallonia biopharma manufacturing, and Liège air-cargo hub.' },
  { id: 'reg-lu-lux', countryCode: 'LU', name: 'Luxembourg City & Belval', regionType: 'Financial Hub', keyFocusSectors: ['financial_services', 'technology', 'healthcare', 'logistics'], summary: 'Kirchberg cross-border financial centre and Belval research/health-tech innovation campus.' },
  { id: 'reg-mt-val', countryCode: 'MT', name: 'Valletta · SmartCity · Industrial Parks', regionType: 'Capital & Metro', keyFocusSectors: ['technology', 'financial_services', 'healthcare', 'tourism', 'logistics'], summary: 'Digital tech, regulated financial services, pharmaceuticals, and Mediterranean maritime hub.' },
  { id: 'reg-ca-on', countryCode: 'CA', name: 'Toronto–Waterloo & Southern Ontario', regionType: 'Innovation & R&D Cluster', keyFocusSectors: ['technology', 'automotive', 'financial_services', 'healthcare'], summary: 'AI & fintech corridor, EV/automotive supply chain, and life sciences.' },
  { id: 'reg-ca-qc', countryCode: 'CA', name: 'Montréal & Québec Corridor', regionType: 'Innovation & R&D Cluster', keyFocusSectors: ['technology', 'renewable_energy', 'manufacturing', 'healthcare'], summary: 'Low-cost clean hydro power, AI research (Mila), aerospace, and biopharma.' },
  { id: 'reg-pl-wa', countryCode: 'PL', name: 'Warsaw · Wrocław · Kraków · Gdańsk', regionType: 'Industrial & Logistics Hub', keyFocusSectors: ['technology', 'manufacturing', 'automotive', 'logistics', 'renewable_energy'], summary: 'Central European manufacturing, IT/shared services, Baltic offshore wind & port logistics.' },
  { id: 'reg-cz-pr', countryCode: 'CZ', name: 'Prague · Brno · Ostrava', regionType: 'Industrial & Logistics Hub', keyFocusSectors: ['automotive', 'manufacturing', 'technology', 'logistics'], summary: 'Precision engineering, EV components, cybersecurity/AI (Brno), and Central European freight.' },
  { id: 'reg-ie-dub', countryCode: 'IE', name: 'Dublin · Cork · Galway', regionType: 'Innovation & R&D Cluster', keyFocusSectors: ['healthcare', 'technology', 'financial_services', 'renewable_energy'], summary: 'Dublin EMEA software/finance, Cork biopharma manufacturing, and Galway MedTech cluster.' },
  { id: 'reg-dk-cph', countryCode: 'DK', name: 'Copenhagen (Medicon Valley) & Jutland', regionType: 'Innovation & R&D Cluster', keyFocusSectors: ['healthcare', 'renewable_energy', 'logistics', 'agri_food'], summary: 'Global biopharma/MedTech hub, Esbjerg/Aarhus offshore wind & maritime, and sustainable agri-food.' },
];

// Specific detailed Country x Industry intelligence overrides + structured generator for any of the 120 combinations
const COUNTRY_INDUSTRY_OVERRIDES: Partial<Record<`${DestinationCountryCode}:${ExpansionIndustryId}`, Partial<CountryIndustryProfile>>> = {
  'CH:healthcare': {
    industryOverview:
      'Switzerland is one of the world’s premier life-sciences, pharmaceutical, and MedTech hubs, anchored by the Basel Pharma Cluster and the Lake Geneva "Health Valley" (EPFL, Geneva, Vaud) with strong IP protection and Swissmedic alignment.',
    activeSubSectors: ['Pharmaceuticals & biologics', 'Medical technology & precision surgical devices', 'Biotechnology & diagnostics', 'Clinical & regulatory EMEA headquarters'],
    ecosystemStrengthScore: 95,
    ecosystemRationale: 'Basel global biopharma ecosystem, Lake Geneva MedTech/EPFL corridor, Innosuisse R&D funding, and competitive STAF patent box taxation.',
    majorClusters: ['Basel Life Sciences Cluster', 'Health Valley (Vaud / Geneva / Valais)', 'Greater Zurich MedTech & Bio-Technopark Schlieren', 'Bern / Solothurn Medical Devices'],
    relevantBusinessLocations: ['Basel', 'Zurich / Schlieren', 'Lausanne', 'Geneva', 'Zug', 'Bern'],
    workforceAvailability: 'Deep international pool of regulatory affairs, pharma R&D, bioengineering (ETH/EPFL), and precision MedTech specialists.',
    majorOrganisations: [
      { name: 'Swissmedic (Swiss Agency for Therapeutic Products)', url: 'https://www.swissmedic.ch/' },
      { name: 'Innosuisse — Swiss Innovation Agency', url: 'https://www.innosuisse.ch/' },
      { name: 'Switzerland Global Enterprise (S-GE)', url: 'https://www.s-ge.com/en/invest-switzerland' },
    ],
    trends: ['Precision surgical robotics & micro-implants', 'Biologics & sterile CDMOs', 'EU MDR & Swiss MedDO dual-market regulatory compliance'],
    marketOpportunities: ['Establish high-IP R&D or regional EMEA life-sciences HQ with STAF patent box / R&D relief', 'Co-develop with ETH Zurich, EPFL, and University Hospital Basel via Innosuisse'],
    industryChallenges: ['Separate Swiss MedDO / Authorised Representative (CH-REP) requirements post-EU MRA lapse', 'High specialist salaries and GMP cleanroom facility costs'],
  },
  'CH:technology': {
    industryOverview:
      'Switzerland combines world-leading robotics, AI, quantum, and cybersecurity research (ETH Zurich, EPFL) with Zug’s Crypto/Fintech Valley and strong industrial software commercialisation.',
    activeSubSectors: ['Enterprise AI & robotics software', 'Fintech & institutional digital infrastructure', 'Cybersecurity & privacy tech', 'Semiconductors & photonics'],
    ecosystemStrengthScore: 93,
    ecosystemRationale: 'ETH Zurich & EPFL deep-tech spinout pipelines, Zug/Zurich fintech regulation clarity, and cantonal R&D tax incentives.',
    majorClusters: ['ETH Zurich AI & Robotics Ecosystem', 'EPFL Innovation Park (Lausanne)', 'Zug Fintech & DLT Cluster', 'Technopark Zurich'],
    relevantBusinessLocations: ['Zurich', 'Zug', 'Lausanne', 'Geneva', 'Basel'],
    workforceAvailability: 'Top-tier computer science, cryptography, and robotics graduates complemented by EU/EFTA mobility.',
    majorOrganisations: [
      { name: 'Innosuisse', url: 'https://www.innosuisse.ch/' },
      { name: 'Greater Zurich Area', url: 'https://www.greaterzuricharea.com/' },
      { name: 'FINMA (for regulated fintech)', url: 'https://www.finma.ch/' },
    ],
    trends: ['Industrial & spatial AI for precision engineering', 'Swiss-hosted sovereign enterprise cloud & cybersecurity', 'DLT/tokenised institutional finance'],
    marketOpportunities: ['Leverage ETH/EPFL applied research partnerships funded via Innosuisse', 'Low cantonal corporate taxes in Central/Western Swiss tech cantons'],
    industryChallenges: ['Third-country (non-EU/EFTA) work permit quotas require early cantonal planning', 'High engineering payroll costs'],
  },
  'CH:financial_services': {
    industryOverview:
      'Zurich and Geneva form one of the world’s largest cross-border wealth management, institutional asset management, reinsurance, and regulated fintech centres under FINMA supervision.',
    activeSubSectors: ['Institutional asset & fund management', 'Corporate & trade finance', 'Reinsurance & insurtech', 'FINMA-regulated fintech & DLT'],
    ecosystemStrengthScore: 94,
    ecosystemRationale: 'Deep institutional liquidity across universal and 24 cantonal banks, SIX financial infrastructure, and FINMA legal certainty.',
    majorClusters: ['Zurich Financial Centre (Paradeplatz)', 'Geneva Private & Commodity Trade Finance', 'Zug Digital Finance & Treasury Hub'],
    relevantBusinessLocations: ['Zurich', 'Geneva', 'Zug', 'Lugano', 'Basel'],
    workforceAvailability: 'Multilingual banking, risk, compliance, actuarial, and quantitative finance professionals.',
    majorOrganisations: [
      { name: 'FINMA — Swiss Financial Market Supervisory Authority', url: 'https://www.finma.ch/' },
      { name: 'Swiss National Bank (SNB)', url: 'https://www.snb.ch/' },
    ],
    trends: ['Sustainable & green corporate finance mandates', 'Instant CHF payments & DLT institutional settlement', 'Strict AML/KYC and cross-border governance'],
    marketOpportunities: ['Corporate treasury hubs and commodity/trade finance desks', 'FinTech licence tier (up to CHF 100M public deposits) under Swiss Banking Act'],
    industryChallenges: ['Rigorous FINMA licensing, local substance, and Swiss AML Act compliance', 'Strict capital adequacy and audit requirements'],
  },
  'CH:manufacturing': {
    industryOverview:
      'Swiss MEM (Mechanical, Electrical & Metal) engineering is globally renowned for high-precision CNC machinery, watchmaking micro-technology, automation robotics, and industrial decarbonisation equipment.',
    activeSubSectors: ['Precision CNC & micro-machining', 'Industrial robotics & photonics', 'Electrical & power grid equipment', 'Specialty chemicals'],
    ecosystemStrengthScore: 91,
    ecosystemRationale: 'Dual vocational apprenticeship talent, high export reliability, and Swiss Export Risk Insurance (SERV) backing.',
    majorClusters: ['Bern / Biel / Jura Watch & Micro-Precision Arc', 'Zurich / Winterthur Industrial Engineering', 'Aargau / Basel Specialty Industry & Power'],
    relevantBusinessLocations: ['Winterthur', 'Biel/Bienne', 'Baden / Aarau', 'St. Gallen', 'Yverdon-les-Bains'],
    workforceAvailability: 'Exceptional precision technicians trained through Switzerland’s dual vocational education (EFZ/HF) and universities of applied sciences (FH).',
    majorOrganisations: [
      { name: 'Swiss Export Risk Insurance (SERV)', url: 'https://www.serv-ch.com/' },
      { name: 'Switzerland Global Enterprise (S-GE)', url: 'https://www.s-ge.com/en/invest-switzerland' },
    ],
    trends: ['Industry 4.0 lights-out precision automation', 'Energy-efficient industrial heat & power electronics', 'Strong CHF margin management via high IP value-add'],
    marketOpportunities: ['High-margin specialised precision manufacturing with low effective tax burden', 'Export financing & political/commercial risk cover via SERV'],
    industryChallenges: ['Strong CHF exchange-rate sensitivity for cost-competing exporters', 'High domestic labour and industrial land costs'],
  },
  'NL:healthcare': {
    industryOverview:
      'The Netherlands hosts one of Europe’s most concentrated life-sciences and medical technology ecosystems, anchored by the European Medicines Agency (EMA) in Amsterdam, Leiden Bio Science Park, and Brainport Eindhoven MedTech engineering.',
    activeSubSectors: ['Medical technology & equipment manufacturing', 'Pharmaceuticals & biologics', 'Biotechnology & regenerative medicine', 'Healthcare R&D & clinical trials'],
    ecosystemStrengthScore: 92,
    ecosystemRationale: 'Presence of EMA headquarters, Leiden Bio Science Park, Eindhoven MedTech OEM ecosystem, and WBSO R&D support.',
    majorClusters: ['Leiden Bio Science Park', 'Brainport Eindhoven (MedTech)', 'Utrecht Science Park', 'Pivot Park (Oss)'],
    relevantBusinessLocations: ['Leiden', 'Eindhoven', 'Amsterdam', 'Utrecht', 'Oss'],
    workforceAvailability: 'High density of biomedical engineers, regulatory affairs specialists, and clinical researchers trained at TU Eindhoven, Leiden, and Utrecht.',
    majorOrganisations: [
      { name: 'Health~Holland (Top Sector Life Sciences & Health)', url: 'https://www.health-holland.com/' },
      { name: 'European Medicines Agency (EMA — Amsterdam)', url: 'https://www.ema.europa.eu/' },
      { name: 'NFIA Life Sciences & Health', url: 'https://investinholland.com/' },
    ],
    trends: ['Precision medical devices & imaging systems', 'ATMP / cell & gene therapy manufacturing', 'Hospital-to-home remote diagnostics'],
    marketOpportunities: ['EU MDR compliant device assembly & EMEA distribution via Rotterdam/Schiphol', 'Public-private R&D consortia with Dutch university medical centres'],
    industryChallenges: ['Strict EU MDR / IVDR notified-body certification lead times', 'Competition for cleanroom technicians and regulatory QA specialists'],
  },
  'FR:technology': {
    industryOverview:
      'France combines Europe’s largest pool of foundational AI and mathematics researchers with strong venture-capital co-investment (Bpifrance) and R&D tax relief (CIR) across Paris-Saclay, Station F, Lyon, and Sophia Antipolis.',
    activeSubSectors: ['Applied AI & foundation models', 'Enterprise SaaS & cloud', 'Cybersecurity', 'Quantum & deep-tech'],
    ecosystemStrengthScore: 90,
    ecosystemRationale: 'Paris-Saclay research density, Bpifrance French Tech ecosystem, and 30% R&D tax credit (CIR).',
    majorClusters: ['Paris-Saclay Deep-Tech Cluster', 'Station F (Paris)', 'Sophia Antipolis (Nice)', 'Minalogic (Grenoble — microelectronics)'],
    relevantBusinessLocations: ['Paris', 'Saclay', 'Lyon', 'Grenoble', 'Nice / Sophia Antipolis'],
    workforceAvailability: 'Large pipeline of engineering, applied mathematics, and computer-science graduates from Grandes Écoles and universities.',
    majorOrganisations: [
      { name: 'La French Tech', url: 'https://lafrenchtech.gouv.fr/' },
      { name: 'Bpifrance', url: 'https://www.bpifrance.fr/' },
      { name: 'Business France', url: 'https://www.businessfrance.fr/' },
    ],
    trends: ['Sovereign European cloud & enterprise AI', 'Industrial digital twins & robotics software', 'Green computing & cybersecurity compliance (NIS2)'],
    marketOpportunities: ['France 2030 deep-tech grants and public procurement pilots', '30% R&D Tax Credit (CIR) offsetting engineering payroll'],
    industryChallenges: ['GDPR / CNIL and EU AI Act compliance architecture', 'Higher employer social charges partially mitigated by JEI/CIR schemes'],
  },
  'IE:healthcare': {
    industryOverview:
      'Ireland is a global hub for biopharmaceutical manufacturing and medical technology exports, hosting major sterile-fill, biologics, and cardiovascular/orthopaedic device plants across Cork, Galway, Dublin, and Limerick.',
    activeSubSectors: ['Biologics & sterile manufacturing', 'Medical devices (MedTech)', 'Pharmaceutical active ingredients', 'Clinical & regulatory EMEA operations'],
    ecosystemStrengthScore: 93,
    ecosystemRationale: 'Galway MedTech cluster, Cork/Dublin biopharma base, NIBRT bioprocessing training institute, and IDA Ireland R&D/capital grants.',
    majorClusters: ['Galway MedTech Cluster', 'Cork Harbour Biopharma Cluster', 'Dublin / Grange Castle Life Sciences', 'NIBRT (Bioprocessing Training)'],
    relevantBusinessLocations: ['Galway', 'Cork', 'Dublin', 'Limerick', 'Athlone'],
    workforceAvailability: 'Deep bioprocessing, QA/validation, and MedTech manufacturing engineering workforce.',
    majorOrganisations: [
      { name: 'IDA Ireland — Life Sciences', url: 'https://www.idaireland.com/' },
      { name: 'NIBRT (National Institute for Bioprocessing Research)', url: 'https://www.nibrt.ie/' },
      { name: 'HPRA (Health Products Regulatory Authority)', url: 'https://www.hpra.ie/' },
    ],
    trends: ['Continuous biomanufacturing & single-use systems', 'Connected drug-delivery & surgical MedTech devices', '30% R&D tax credit utilisation'],
    marketOpportunities: ['Supply-chain localisation for EU/US sterile and MedTech OEMs', 'IDA Ireland training and capital support in regional hubs'],
    industryChallenges: ['HPRA/EMA GMP licensing & EU MDR conformity', 'High housing costs in Dublin/Galway'],
  },
  'DK:renewable_energy': {
    industryOverview:
      'Denmark leads global offshore wind engineering, district energy systems, green hydrogen/Power-to-X, and grid balancing technology with major maritime test centres and clusters.',
    activeSubSectors: ['Offshore wind engineering & O&M', 'Power-to-X & green hydrogen', 'Energy storage & smart grid software', 'Industrial heat decarbonisation'],
    ecosystemStrengthScore: 94,
    ecosystemRationale: 'World-leading offshore wind cluster (Esbjerg/Aarhus), Energy Cluster Denmark, and strong public-private R&D support.',
    majorClusters: ['Esbjerg Offshore Wind Port', 'Aarhus / Jutland Wind Corridor', 'Fredericia Triangle (Power-to-X)', 'Copenhagen Clean-Tech Hub'],
    relevantBusinessLocations: ['Esbjerg', 'Aarhus', 'Copenhagen', 'Aalborg', 'Fredericia'],
    workforceAvailability: 'Specialised marine, electrical, wind turbine, and energy-systems engineers.',
    majorOrganisations: [
      { name: 'Invest in Denmark — Cleantech', url: 'https://investindk.com/' },
      { name: 'Energy Cluster Denmark', url: 'https://www.energycluster.dk/' },
      { name: 'Danish Energy Agency (Energistyrelsen)', url: 'https://ens.dk/' },
    ],
    trends: ['North Sea offshore wind buildout & energy islands', 'Power-to-X e-fuels for maritime & aviation', 'AI-driven grid balancing'],
    marketOpportunities: ['Component manufacturing & offshore O&M staging at Esbjerg', 'EUDP & Innovation Fund Denmark green R&D grants'],
    industryChallenges: ['Grid connection timelines and strict marine environmental impact assessments', 'Supply-chain component cost inflation'],
  },
  'PL:automotive': {
    industryOverview:
      'Poland is one of Europe’s largest automotive components, commercial vehicle, and EV battery/e-mobility supply-chain manufacturing centres with strong Polish Investment Zone (PSI) incentives.',
    activeSubSectors: ['EV battery cells & thermal systems', 'Tier-1/Tier-2 precision components', 'E-buses & commercial vehicles', 'Automotive embedded software'],
    ecosystemStrengthScore: 88,
    ecosystemRationale: 'Established Silesia/Lower Silesia/Greater Poland OEM ecosystem, PSI corporate tax relief, and EU Single Market logistics.',
    majorClusters: ['Katowice / Silesia Automotive Cluster', 'Wrocław / Lower Silesia EV Hub', 'Poznań / Greater Poland', 'Kraków Automotive Software Hub'],
    relevantBusinessLocations: ['Katowice', 'Wrocław', 'Gliwice', 'Poznań', 'Kraków'],
    workforceAvailability: 'Broad technical secondary and engineering university pipeline skilled in automated assembly and QA.',
    majorOrganisations: [
      { name: 'PAIH — Automotive & Electromobility', url: 'https://www.paih.gov.pl/' },
      { name: 'Katowice Special Economic Zone', url: 'https://www.ksse.com.pl/' },
    ],
    trends: ['Shift from ICE components to EV battery packs & power electronics', 'Factory robotics and automated welding/moulding'],
    marketOpportunities: ['PSI 10–15 year CIT exemptions for new greenfield manufacturing lines', 'Nearshoring for German and Western European OEMs'],
    industryChallenges: ['Industrial electricity decarbonisation costs', 'Rising wages for specialised automation technicians'],
  },
};

export function getCountryIndustryProfile(
  countryCode: DestinationCountryCode,
  industryId: ExpansionIndustryId
): CountryIndustryProfile {
  const country = EXPANSION_COUNTRIES.find((c) => c.code === countryCode) || EXPANSION_COUNTRIES[0];
  const industry = EXPANSION_INDUSTRIES.find((i) => i.id === industryId) || EXPANSION_INDUSTRIES[0];
  const regions = EXPANSION_REGIONS.filter((r) => r.countryCode === countryCode);
  const matchingRegions = regions.filter((r) => r.keyFocusSectors.includes(industryId));
  const useRegions = matchingRegions.length > 0 ? matchingRegions : regions;

  const override = COUNTRY_INDUSTRY_OVERRIDES[`${countryCode}:${industryId}`];

  // Deterministic ecosystem score derived from regional focus alignment & country infrastructure/market profile
  const hasStrongCluster = matchingRegions.length > 0;
  const computedEcosystemScore =
    override?.ecosystemStrengthScore ??
    Math.min(
      92,
      Math.max(
        64,
        Math.round(
          (hasStrongCluster ? 82 : 70) +
            (country.dimensionProfiles.infrastructure.indexScore - 80) * 0.25 +
            (industry.commonlyRegulated ? 2 : 4)
        )
      )
    );

  const defaultClusters = useRegions.map((r) => `${r.name} (${r.regionType})`);
  const defaultLocations = useRegions.map((r) => r.name.split('(')[0].trim());

  const defaultOverview = `${country.name} offers ${
    hasStrongCluster ? 'established regional clusters' : 'selective entry opportunities'
  } for ${industry.name}, combining ${country.marketAccessSummary.toLowerCase()} ${
    industry.commonlyRegulated
      ? 'Operating in this sector requires dedicated sectoral regulatory licences in addition to general company incorporation.'
      : 'Standard corporate registration and local tax/employment compliance govern commercial launch.'
  }`;

  return {
    id: `ci-${countryCode.toLowerCase()}-${industryId}`,
    countryCode,
    industryId,
    industryOverview: override?.industryOverview ?? defaultOverview,
    activeSubSectors: override?.activeSubSectors ?? industry.subSectors,
    ecosystemStrengthScore: computedEcosystemScore,
    ecosystemRationale:
      override?.ecosystemRationale ??
      (hasStrongCluster
        ? `${country.name} hosts dedicated ${industry.name.toLowerCase()} hub activity in ${defaultLocations.join(', ')}.`
        : `${country.name} provides supportive general business infrastructure for ${industry.name.toLowerCase()}, though specialised clusters are more concentrated in peer hubs.`),
    marketSizeLabel: override?.marketSizeLabel ?? 'Information not yet available (verified sector-level market sizing requires attached statistical release)',
    marketSizeSource: override?.marketSizeSource,
    marketSizeStatus: override?.marketSizeStatus ?? 'Information Unavailable',
    marketGrowthLabel: override?.marketGrowthLabel ?? 'Information not yet available',
    marketGrowthSource: override?.marketGrowthSource,
    marketGrowthStatus: override?.marketGrowthStatus ?? 'Information Unavailable',
    trends:
      override?.trends ?? [
        `Digitalisation and supply-chain resilience across ${industry.name.toLowerCase()} in ${country.name}`,
        `Decarbonisation and ESG reporting alignment across ${country.regionGroup} value chains`,
        `Cross-border talent & R&D collaboration linked to ${country.officialInvestmentPortalName}`,
      ],
    majorClusters: override?.majorClusters ?? defaultClusters,
    relevantBusinessLocations: override?.relevantBusinessLocations ?? defaultLocations,
    workforceAvailability: override?.workforceAvailability ?? country.dimensionProfiles.workforceSummary,
    majorOrganisations: override?.majorOrganisations ?? [
      { name: country.officialInvestmentPortalName, url: country.officialInvestmentPortalUrl },
      { name: country.registryAuthorityName, url: country.registryAuthorityUrl },
    ],
    marketOpportunities:
      override?.marketOpportunities ?? [
        `Serve ${country.name} and ${country.regionGroup} customers from an established local entity`,
        `Leverage national R&D, employment, or green-transition support programmes where eligible`,
      ],
    industryChallenges:
      override?.industryChallenges ?? [
        `Ensure full sector-specific compliance and ${country.localCurrencyCode} budgeting accuracy`,
        ...country.regulatoryConsiderations.slice(0, 1),
      ],
    officialSourceUrl: country.officialInvestmentPortalUrl,
    lastVerificationDate: country.lastVerificationDate,
    verificationStatus: override ? 'Requires Review' : 'Requires Review',
  };
}
