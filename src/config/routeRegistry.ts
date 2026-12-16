import type { AccountType } from '../types/domain.ts';

export type RegistryRole = AccountType | 'admin';
export type RouteStatus = 'implemented' | 'prototype' | 'planned';

export const FEATURE_FLAGS = {
  /**
   * Controls whether destinations marked status: 'planned' appear in the technical sidebar.
   * Keep false so users never encounter empty or unfinished sidebar destinations.
   */
  showPlannedSidebarItems: false,
} as const;

export type RouteIconKey =
  | 'dashboard'
  | 'fileText'
  | 'globe'
  | 'activity'
  | 'bookOpen'
  | 'landmark'
  | 'folderSpreadsheet'
  | 'messageSquare'
  | 'shieldCheck'
  | 'compass'
  | 'shieldAlert'
  | 'building2'
  | 'folderKanban'
  | 'inbox'
  | 'sliders'
  | 'users'
  | 'handshake'
  | 'trendingUp'
  | 'calculator'
  | 'lineChart'
  | 'pieChart'
  | 'settings';

export interface RouteRegistryEntry {
  id: string;
  path: string;
  label_en: string;
  label_fr: string;
  rolesAllowed: RegistryRole[];
  status: RouteStatus;
  parentSection: string;
  sectionLabel_en: string;
  sectionLabel_fr: string;
  acceptedParams: string[];
  showInSidebar?: boolean;
  sidebarRoles?: RegistryRole[];
  defaultParams?: Record<string, string>;
  endMatch?: boolean;
  iconKey: RouteIconKey;
  plannedAlternativeId?: string;
  featureFlag?: keyof typeof FEATURE_FLAGS;
}

export const ROUTE_REGISTRY: RouteRegistryEntry[] = [
  // =========================================================================
  // COMPANY (business) — 7 GROUPED SECTIONS + 3 FOOTER LINKS
  // =========================================================================
  // 1. Home
  {
    id: 'biz_dashboard',
    path: '/business/dashboard',
    label_en: 'Home',
    label_fr: 'Accueil',
    rolesAllowed: ['business', 'admin'],
    sidebarRoles: ['business'],
    status: 'implemented',
    parentSection: 'home',
    sectionLabel_en: 'Home',
    sectionLabel_fr: 'Accueil',
    acceptedParams: [],
    endMatch: true,
    iconKey: 'dashboard',
  },

  // 2. Financing
  {
    id: 'biz_advisory',
    path: '/financing-advisory',
    label_en: 'Financing Advisory',
    label_fr: 'Conseil en financement',
    rolesAllowed: ['business', 'partner', 'admin'],
    sidebarRoles: ['business', 'partner'],
    status: 'implemented',
    parentSection: 'financing',
    sectionLabel_en: 'Financing',
    sectionLabel_fr: 'Financement',
    acceptedParams: ['view', 'step', 'caseId'],
    defaultParams: { view: 'workspace' },
    iconKey: 'compass',
  },
  {
    id: 'biz_financing_requests',
    path: '/business/financing-requests',
    label_en: 'My requests and offers',
    label_fr: 'Mes demandes et offres',
    rolesAllowed: ['business', 'admin'],
    sidebarRoles: ['business'],
    status: 'implemented',
    parentSection: 'financing',
    sectionLabel_en: 'Financing',
    sectionLabel_fr: 'Financement',
    acceptedParams: [
      'wizard',
      'product',
      'type',
      'taxonomyId',
      'amount',
      'currency',
      'timing',
      'useLatestDiagnostic',
      'edit',
      'targetOrg',
      'projectId',
      'advisoryId',
      'q',
    ],
    iconKey: 'fileText',
  },
  {
    id: 'biz_start_request',
    path: '/business/financing-requests',
    label_en: 'Start a request',
    label_fr: 'Démarrer une demande',
    rolesAllowed: ['business', 'admin'],
    sidebarRoles: ['business'],
    status: 'implemented',
    parentSection: 'financing',
    sectionLabel_en: 'Financing',
    sectionLabel_fr: 'Financement',
    acceptedParams: [
      'wizard',
      'product',
      'type',
      'taxonomyId',
      'amount',
      'currency',
      'timing',
      'useLatestDiagnostic',
    ],
    defaultParams: { wizard: 'open' },
    iconKey: 'compass',
  },
  {
    id: 'biz_financing_browse',
    path: '/business/financing/browse',
    label_en: 'Browse by type',
    label_fr: 'Parcourir par type',
    rolesAllowed: ['business', 'partner', 'lender', 'admin'],
    sidebarRoles: ['business', 'partner'],
    status: 'implemented',
    parentSection: 'financing',
    sectionLabel_en: 'Financing',
    sectionLabel_fr: 'Financement',
    acceptedParams: ['family'],
    iconKey: 'globe',
  },
  {
    id: 'biz_financing_compare',
    path: '/business/financing/compare',
    label_en: 'Compare',
    label_fr: 'Comparer',
    rolesAllowed: ['business', 'partner', 'lender', 'admin'],
    sidebarRoles: ['business'],
    status: 'implemented',
    parentSection: 'financing',
    sectionLabel_en: 'Financing',
    sectionLabel_fr: 'Financement',
    acceptedParams: ['ids'],
    iconKey: 'sliders',
  },
  {
    id: 'biz_financing_solution',
    path: '/business/financing/solutions/:solutionId',
    label_en: 'Financing solution detail',
    label_fr: 'Fiche solution de financement',
    rolesAllowed: ['business', 'partner', 'lender', 'admin'],
    status: 'implemented',
    parentSection: 'financing',
    sectionLabel_en: 'Financing',
    sectionLabel_fr: 'Financement',
    acceptedParams: ['country', 'amount', 'currency'],
    showInSidebar: false,
    iconKey: 'bookOpen',
  },
  {
    id: 'biz_financing_request_detail',
    path: '/business/financing-requests/:id',
    label_en: 'Financing Request Detail',
    label_fr: 'Détail de la demande de financement',
    rolesAllowed: ['business', 'admin'],
    status: 'implemented',
    parentSection: 'financing',
    sectionLabel_en: 'Financing',
    sectionLabel_fr: 'Financement',
    acceptedParams: ['tab'],
    showInSidebar: false,
    iconKey: 'fileText',
  },
  {
    id: 'biz_marketplace',
    path: '/business/marketplace',
    label_en: 'Configured Institutions & Products',
    label_fr: 'Établissements & produits configurés',
    rolesAllowed: ['business', 'admin'],
    status: 'implemented',
    parentSection: 'financing',
    sectionLabel_en: 'Financing',
    sectionLabel_fr: 'Financement',
    acceptedParams: ['country', 'type', 'currency', 'taxonomyId'],
    showInSidebar: false,
    iconKey: 'globe',
  },

  // 3. Financial Intelligence
  {
    id: 'biz_diagnostic',
    path: '/business/diagnostic',
    label_en: 'Diagnostic',
    label_fr: 'Diagnostic',
    rolesAllowed: ['business', 'partner', 'admin'],
    sidebarRoles: ['business', 'partner'],
    status: 'implemented',
    parentSection: 'financial_intelligence',
    sectionLabel_en: 'Financial Intelligence',
    sectionLabel_fr: 'Intelligence financière',
    acceptedParams: ['mode', 'statementId', 'step', 'year', 'companyId'],
    iconKey: 'activity',
  },
  {
    id: 'biz_statements',
    path: '/business/diagnostic',
    label_en: 'Statements',
    label_fr: 'États financiers',
    rolesAllowed: ['business', 'partner', 'admin'],
    sidebarRoles: ['business'],
    status: 'implemented',
    parentSection: 'financial_intelligence',
    sectionLabel_en: 'Financial Intelligence',
    sectionLabel_fr: 'Intelligence financière',
    acceptedParams: ['mode', 'statementId', 'step', 'year', 'companyId'],
    defaultParams: { step: 'bilan' },
    iconKey: 'lineChart',
  },
  {
    id: 'biz_business_plan',
    path: '/business/business-plan',
    label_en: 'Business plan',
    label_fr: 'Business plan',
    rolesAllowed: ['business', 'partner', 'admin'],
    sidebarRoles: ['business', 'partner'],
    status: 'implemented',
    parentSection: 'financial_intelligence',
    sectionLabel_en: 'Financial Intelligence',
    sectionLabel_fr: 'Intelligence financière',
    acceptedParams: ['tab', 'projectId'],
    iconKey: 'bookOpen',
  },
  {
    id: 'biz_calculators',
    path: '/resources',
    label_en: 'Calculators',
    label_fr: 'Calculateurs',
    rolesAllowed: ['business', 'lender', 'partner', 'investor', 'admin'],
    sidebarRoles: ['business'],
    status: 'implemented',
    parentSection: 'financial_intelligence',
    sectionLabel_en: 'Financial Intelligence',
    sectionLabel_fr: 'Intelligence financière',
    acceptedParams: ['tab'],
    defaultParams: { tab: 'tools' },
    iconKey: 'calculator',
  },

  // 4. Guarantees & Protection
  {
    id: 'guarantees_finder',
    path: '/guarantees/finder',
    label_en: 'Credit guarantees',
    label_fr: 'Garanties de crédit',
    rolesAllowed: ['business', 'lender', 'partner', 'admin'],
    sidebarRoles: ['business'],
    status: 'implemented',
    parentSection: 'guarantees_protection',
    sectionLabel_en: 'Guarantees & Protection',
    sectionLabel_fr: 'Garanties & Protection',
    acceptedParams: ['country', 'mode'],
    iconKey: 'shieldCheck',
  },
  {
    id: 'guarantees_trade_protection',
    path: '/guarantees/trade-protection',
    label_en: 'Credit insurance',
    label_fr: 'Assurance-crédit',
    rolesAllowed: ['business', 'lender', 'partner', 'admin'],
    sidebarRoles: ['business'],
    status: 'prototype',
    parentSection: 'guarantees_protection',
    sectionLabel_en: 'Guarantees & Protection',
    sectionLabel_fr: 'Garanties & Protection',
    acceptedParams: ['country', 'need'],
    iconKey: 'shieldAlert',
  },
  {
    id: 'biz_collateral',
    path: '/business/collateral',
    label_en: 'Collateral register',
    label_fr: 'Registre des sûretés',
    rolesAllowed: ['business', 'partner', 'admin'],
    sidebarRoles: ['business'],
    status: 'implemented',
    parentSection: 'guarantees_protection',
    sectionLabel_en: 'Guarantees & Protection',
    sectionLabel_fr: 'Garanties & Protection',
    acceptedParams: ['applicationId'],
    iconKey: 'landmark',
  },
  {
    id: 'solution_bank_guarantee',
    path: '/solutions/bank-guarantee',
    label_en: 'Bank guarantees and bonds',
    label_fr: 'Cautions et garanties bancaires',
    rolesAllowed: ['business', 'lender', 'partner', 'investor', 'admin'],
    sidebarRoles: ['business'],
    status: 'implemented',
    parentSection: 'guarantees_protection',
    sectionLabel_en: 'Guarantees & Protection',
    sectionLabel_fr: 'Garanties & Protection',
    acceptedParams: ['country', 'need'],
    iconKey: 'shieldCheck',
  },

  // 5. Business Development
  {
    id: 'collab_overview',
    path: '/collaboration',
    label_en: 'Subcontracting & Business Collaboration',
    label_fr: 'Sous-traitance & Collaboration commerciale',
    rolesAllowed: ['business', 'lender', 'partner', 'admin'],
    sidebarRoles: ['business'],
    status: 'implemented',
    parentSection: 'business_development',
    sectionLabel_en: 'Business Development',
    sectionLabel_fr: 'Développement commercial',
    acceptedParams: ['country', 'sector', 'type'],
    endMatch: true,
    iconKey: 'users',
  },
  {
    id: 'collab_partners',
    path: '/collaboration/partners',
    label_en: 'Partners',
    label_fr: 'Partenaires',
    rolesAllowed: ['business', 'lender', 'partner', 'admin'],
    sidebarRoles: ['business'],
    status: 'implemented',
    parentSection: 'business_development',
    sectionLabel_en: 'Business Development',
    sectionLabel_fr: 'Développement commercial',
    acceptedParams: ['country', 'sector'],
    iconKey: 'handshake',
  },
  {
    id: 'growth_hub',
    path: '/growth',
    label_en: 'International opportunities',
    label_fr: 'Opportunités internationales',
    rolesAllowed: ['business', 'lender', 'partner', 'investor', 'admin'],
    sidebarRoles: ['business'],
    status: 'implemented',
    parentSection: 'business_development',
    sectionLabel_en: 'Business Development',
    sectionLabel_fr: 'Développement commercial',
    acceptedParams: ['intent'],
    iconKey: 'globe',
  },

  // 6. Business Transactions
  {
    id: 'biz_buy_company',
    path: '/planned/buy-company',
    label_en: 'Buy',
    label_fr: 'Acheter',
    rolesAllowed: ['business', 'admin'],
    sidebarRoles: ['business'],
    status: 'planned',
    parentSection: 'business_transactions',
    sectionLabel_en: 'Business Transactions',
    sectionLabel_fr: 'Opérations sur entreprise',
    acceptedParams: [],
    plannedAlternativeId: 'growth_hub',
    featureFlag: 'showPlannedSidebarItems',
    iconKey: 'building2',
  },
  {
    id: 'biz_sell_company',
    path: '/planned/sell-company',
    label_en: 'Sell',
    label_fr: 'Céder',
    rolesAllowed: ['business', 'admin'],
    sidebarRoles: ['business'],
    status: 'planned',
    parentSection: 'business_transactions',
    sectionLabel_en: 'Business Transactions',
    sectionLabel_fr: 'Opérations sur entreprise',
    acceptedParams: [],
    plannedAlternativeId: 'growth_hub',
    featureFlag: 'showPlannedSidebarItems',
    iconKey: 'building2',
  },
  {
    id: 'biz_evaluate_company',
    path: '/planned/company-valuation',
    label_en: 'Valuation',
    label_fr: 'Valorisation',
    rolesAllowed: ['business', 'admin'],
    sidebarRoles: ['business'],
    status: 'planned',
    parentSection: 'business_transactions',
    sectionLabel_en: 'Business Transactions',
    sectionLabel_fr: 'Opérations sur entreprise',
    acceptedParams: [],
    plannedAlternativeId: 'biz_diagnostic',
    featureFlag: 'showPlannedSidebarItems',
    iconKey: 'trendingUp',
  },
  {
    id: 'biz_due_diligence',
    path: '/growth',
    label_en: 'Due diligence',
    label_fr: 'Due diligence',
    rolesAllowed: ['business', 'partner', 'investor', 'admin'],
    sidebarRoles: ['business', 'partner'],
    status: 'prototype',
    parentSection: 'business_transactions',
    sectionLabel_en: 'Business Transactions',
    sectionLabel_fr: 'Opérations sur entreprise',
    acceptedParams: ['intent'],
    defaultParams: { intent: 'due-diligence' },
    iconKey: 'folderKanban',
  },

  // 7. Document Centre
  {
    id: 'shared_documents',
    path: '/documents',
    label_en: 'Document Centre',
    label_fr: 'Centre documentaire',
    rolesAllowed: ['business', 'lender', 'partner', 'investor', 'admin'],
    sidebarRoles: ['business', 'lender', 'partner'],
    status: 'implemented',
    parentSection: 'document_centre',
    sectionLabel_en: 'Document Centre',
    sectionLabel_fr: 'Centre documentaire',
    acceptedParams: ['category', 'status', 'q'],
    iconKey: 'folderSpreadsheet',
  },

  // Company Sidebar Footer Links
  {
    id: 'footer_experts',
    path: '/resources',
    label_en: 'Experts directory',
    label_fr: 'Annuaire des experts',
    rolesAllowed: ['business', 'lender', 'partner', 'investor', 'admin'],
    sidebarRoles: ['business'],
    status: 'prototype',
    parentSection: 'sidebar_footer',
    sectionLabel_en: 'Resources & Account',
    sectionLabel_fr: 'Ressources & Compte',
    acceptedParams: ['tab'],
    defaultParams: { tab: 'experts' },
    iconKey: 'users',
  },
  {
    id: 'footer_guides',
    path: '/resources',
    label_en: 'Guides',
    label_fr: 'Guides',
    rolesAllowed: ['business', 'lender', 'partner', 'investor', 'admin'],
    sidebarRoles: ['business'],
    status: 'implemented',
    parentSection: 'sidebar_footer',
    sectionLabel_en: 'Resources & Account',
    sectionLabel_fr: 'Ressources & Compte',
    acceptedParams: ['tab'],
    defaultParams: { tab: 'education' },
    iconKey: 'bookOpen',
  },
  {
    id: 'shared_settings',
    path: '/settings',
    label_en: 'Settings',
    label_fr: 'Paramètres',
    rolesAllowed: ['business', 'lender', 'partner', 'investor', 'admin'],
    sidebarRoles: ['business'],
    status: 'implemented',
    parentSection: 'sidebar_footer',
    sectionLabel_en: 'Resources & Account',
    sectionLabel_fr: 'Ressources & Compte',
    acceptedParams: [],
    iconKey: 'settings',
  },
  {
    id: 'biz_profile',
    path: '/business/profile',
    label_en: 'Company Profile',
    label_fr: 'Profil entreprise',
    rolesAllowed: ['business', 'admin'],
    status: 'implemented',
    parentSection: 'sidebar_footer',
    sectionLabel_en: 'Resources & Account',
    sectionLabel_fr: 'Ressources & Compte',
    acceptedParams: [],
    showInSidebar: false,
    iconKey: 'building2',
  },

  // =========================================================================
  // BANK / LENDER (lender) — 8 TECHNICAL SIDEBAR ITEMS
  // =========================================================================
  {
    id: 'lender_dashboard',
    path: '/lender/dashboard',
    label_en: 'Dashboard',
    label_fr: 'Tableau de bord',
    rolesAllowed: ['lender', 'admin'],
    sidebarRoles: ['lender'],
    status: 'implemented',
    parentSection: 'overview',
    sectionLabel_en: 'Bank Workspace',
    sectionLabel_fr: 'Espace Établissement',
    acceptedParams: [],
    endMatch: true,
    iconKey: 'dashboard',
  },
  {
    id: 'lender_applications',
    path: '/lender/applications',
    label_en: 'Applications',
    label_fr: 'Dossiers',
    rolesAllowed: ['lender', 'admin'],
    sidebarRoles: ['lender', 'admin'],
    status: 'implemented',
    parentSection: 'underwriting',
    sectionLabel_en: 'Underwriting & Portfolio',
    sectionLabel_fr: 'Instruction & Portefeuille',
    acceptedParams: ['status', 'filter', 'q'],
    iconKey: 'inbox',
  },
  {
    id: 'lender_financial_analysis',
    path: '/lender/financial-analysis',
    label_en: 'Company analysis',
    label_fr: 'Analyse entreprise',
    rolesAllowed: ['lender', 'admin'],
    sidebarRoles: ['lender'],
    status: 'implemented',
    parentSection: 'underwriting',
    sectionLabel_en: 'Underwriting & Portfolio',
    sectionLabel_fr: 'Instruction & Portefeuille',
    acceptedParams: ['appId'],
    iconKey: 'lineChart',
  },
  {
    id: 'lender_guarantees',
    path: '/lender/guarantees',
    label_en: 'Collateral & guarantees',
    label_fr: 'Sûretés & garanties',
    rolesAllowed: ['lender', 'admin'],
    sidebarRoles: ['lender'],
    status: 'implemented',
    parentSection: 'underwriting',
    sectionLabel_en: 'Underwriting & Portfolio',
    sectionLabel_fr: 'Instruction & Portefeuille',
    acceptedParams: [],
    iconKey: 'shieldCheck',
  },
  {
    id: 'lender_portfolio',
    path: '/lender/portfolio',
    label_en: 'Offers & status',
    label_fr: 'Offres & statut',
    rolesAllowed: ['lender', 'admin'],
    sidebarRoles: ['lender'],
    status: 'implemented',
    parentSection: 'underwriting',
    sectionLabel_en: 'Underwriting & Portfolio',
    sectionLabel_fr: 'Instruction & Portefeuille',
    acceptedParams: ['status'],
    iconKey: 'pieChart',
  },
  {
    id: 'admin_methodology_docs',
    path: '/admin/methodology',
    label_en: 'My products & requirements',
    label_fr: 'Mes produits & exigences',
    rolesAllowed: ['lender', 'admin'],
    sidebarRoles: ['lender'],
    status: 'implemented',
    parentSection: 'rules_settings',
    sectionLabel_en: 'Configuration',
    sectionLabel_fr: 'Paramétrage',
    acceptedParams: ['tab'],
    defaultParams: { tab: 'products' },
    iconKey: 'sliders',
  },
  {
    id: 'lender_case_detail',
    path: '/lender/applications/:id',
    label_en: 'Application underwriting file',
    label_fr: 'Dossier d’instruction',
    rolesAllowed: ['lender', 'admin'],
    status: 'implemented',
    parentSection: 'underwriting',
    sectionLabel_en: 'Underwriting & Portfolio',
    sectionLabel_fr: 'Instruction & Portefeuille',
    acceptedParams: ['tab', 'action'],
    showInSidebar: false,
    iconKey: 'fileText',
  },
  {
    id: 'lender_opportunities',
    path: '/lender/opportunities',
    label_en: 'Marketplace & Opportunities',
    label_fr: 'Place de marché & Opportunités',
    rolesAllowed: ['lender', 'admin'],
    status: 'implemented',
    parentSection: 'underwriting',
    sectionLabel_en: 'Underwriting & Portfolio',
    sectionLabel_fr: 'Instruction & Portefeuille',
    acceptedParams: ['q'],
    showInSidebar: false,
    iconKey: 'globe',
  },
  {
    id: 'lender_risk',
    path: '/lender/risk',
    label_en: 'Institution Risk & Report',
    label_fr: 'Risque & Rapport crédit',
    rolesAllowed: ['lender', 'admin'],
    status: 'implemented',
    parentSection: 'underwriting',
    sectionLabel_en: 'Underwriting & Portfolio',
    sectionLabel_fr: 'Instruction & Portefeuille',
    acceptedParams: ['appId'],
    showInSidebar: false,
    iconKey: 'shieldAlert',
  },
  {
    id: 'admin_methodology',
    path: '/admin/methodology',
    label_en: 'Risk Methodologies & Rules',
    label_fr: 'Méthodologies de risque & Règles',
    rolesAllowed: ['lender', 'admin'],
    sidebarRoles: ['admin'],
    status: 'implemented',
    parentSection: 'rules_settings',
    sectionLabel_en: 'Configuration',
    sectionLabel_fr: 'Paramétrage',
    acceptedParams: ['tab'],
    iconKey: 'sliders',
  },
  {
    id: 'shared_documents_review',
    path: '/documents',
    label_en: 'Documents under review',
    label_fr: 'Documents en cours d’examen',
    rolesAllowed: ['lender', 'admin'],
    status: 'implemented',
    parentSection: 'document_centre',
    sectionLabel_en: 'Document Centre',
    sectionLabel_fr: 'Centre documentaire',
    acceptedParams: ['status', 'category', 'q'],
    defaultParams: { status: 'awaiting_review' },
    showInSidebar: false,
    iconKey: 'folderSpreadsheet',
  },

  // =========================================================================
  // EXPERT / PARTNER (partner) — 9 TECHNICAL SIDEBAR ITEMS
  // =========================================================================
  {
    id: 'partner_home',
    path: '/partner/dashboard',
    label_en: 'Advisor Hub',
    label_fr: 'Espace Conseil',
    rolesAllowed: ['partner', 'admin'],
    sidebarRoles: ['partner'],
    status: 'implemented',
    parentSection: 'overview',
    sectionLabel_en: 'Advisor Hub',
    sectionLabel_fr: 'Espace Conseil',
    acceptedParams: ['tab'],
    endMatch: true,
    iconKey: 'dashboard',
  },
  {
    id: 'partner_client_requests',
    path: '/planned/partner-client-requests',
    label_en: 'Client requests',
    label_fr: 'Demandes clients',
    rolesAllowed: ['partner', 'admin'],
    sidebarRoles: ['partner'],
    status: 'planned',
    parentSection: 'overview',
    sectionLabel_en: 'Advisory Workspace',
    sectionLabel_fr: 'Espace Conseil',
    acceptedParams: [],
    plannedAlternativeId: 'shared_messages',
    featureFlag: 'showPlannedSidebarItems',
    iconKey: 'inbox',
  },
  // Diagnostics & business plans -> uses biz_business_plan in sidebarRoles: ['business', 'partner']
  // Financing support -> uses biz_financing_browse in sidebarRoles: ['business', 'partner']
  // Valuation & due diligence -> uses biz_due_diligence in sidebarRoles: ['business', 'partner']
  {
    id: 'partner_valuation',
    path: '/planned/partner-valuation',
    label_en: 'Valuation workspaces',
    label_fr: 'Espaces de valorisation',
    rolesAllowed: ['partner', 'admin'],
    status: 'planned',
    parentSection: 'business_transactions',
    sectionLabel_en: 'Advisory Modules',
    sectionLabel_fr: 'Modules de conseil',
    acceptedParams: ['companyId'],
    showInSidebar: false,
    plannedAlternativeId: 'partner_home',
    iconKey: 'trendingUp',
  },
  {
    id: 'partner_due_diligence',
    path: '/planned/partner-due-diligence',
    label_en: 'Due diligence workspaces',
    label_fr: 'Espaces de due diligence',
    rolesAllowed: ['partner', 'admin'],
    status: 'planned',
    parentSection: 'business_transactions',
    sectionLabel_en: 'Advisory Modules',
    sectionLabel_fr: 'Modules de conseil',
    acceptedParams: ['area', 'companyId'],
    showInSidebar: false,
    plannedAlternativeId: 'shared_documents',
    iconKey: 'folderKanban',
  },
  {
    id: 'partner_reports',
    path: '/planned/partner-reports',
    label_en: 'Reports',
    label_fr: 'Rapports',
    rolesAllowed: ['partner', 'admin'],
    sidebarRoles: ['partner'],
    status: 'planned',
    parentSection: 'advisory_reports',
    sectionLabel_en: 'Reports & Profile',
    sectionLabel_fr: 'Rapports & Profil',
    acceptedParams: [],
    plannedAlternativeId: 'biz_business_plan',
    featureFlag: 'showPlannedSidebarItems',
    iconKey: 'fileText',
  },
  {
    id: 'partner_profile_services',
    path: '/planned/partner-profile',
    label_en: 'My services and profile',
    label_fr: 'Mes services et profil',
    rolesAllowed: ['partner', 'admin'],
    sidebarRoles: ['partner'],
    status: 'planned',
    parentSection: 'advisory_reports',
    sectionLabel_en: 'Reports & Profile',
    sectionLabel_fr: 'Rapports & Profil',
    acceptedParams: [],
    plannedAlternativeId: 'shared_settings',
    featureFlag: 'showPlannedSidebarItems',
    iconKey: 'building2',
  },

  // =========================================================================
  // MESSAGES (shown in Bank & Expert sidebars; accessible topbar for Company)
  // =========================================================================
  {
    id: 'shared_messages',
    path: '/messages',
    label_en: 'Messages',
    label_fr: 'Messages',
    rolesAllowed: ['business', 'lender', 'partner', 'investor', 'admin'],
    sidebarRoles: ['lender', 'partner'],
    status: 'implemented',
    parentSection: 'communication',
    sectionLabel_en: 'Communication',
    sectionLabel_fr: 'Communication',
    acceptedParams: ['subject', 'recipientOrgId'],
    iconKey: 'messageSquare',
  },

  // =========================================================================
  // INVESTOR & ADMIN
  // =========================================================================
  {
    id: 'investor_dashboard',
    path: '/investor/dashboard',
    label_en: 'Investor Overview',
    label_fr: 'Vue d’ensemble investisseur',
    rolesAllowed: ['investor', 'admin'],
    sidebarRoles: ['investor'],
    status: 'implemented',
    parentSection: 'overview',
    sectionLabel_en: 'Overview',
    sectionLabel_fr: 'Vue d’ensemble',
    acceptedParams: [],
    endMatch: true,
    iconKey: 'dashboard',
  },
  {
    id: 'investor_opportunities',
    path: '/investor/opportunities',
    label_en: 'Opportunities',
    label_fr: 'Opportunités',
    rolesAllowed: ['investor', 'admin'],
    sidebarRoles: ['investor'],
    status: 'implemented',
    parentSection: 'deal_flow',
    sectionLabel_en: 'Deal Flow',
    sectionLabel_fr: 'Flux d’opérations',
    acceptedParams: ['q'],
    iconKey: 'globe',
  },
  {
    id: 'investor_portfolio',
    path: '/investor/portfolio',
    label_en: 'Saved & EOI Pipeline',
    label_fr: 'Suivi & Intentions (EOI)',
    rolesAllowed: ['investor', 'admin'],
    sidebarRoles: ['investor'],
    status: 'implemented',
    parentSection: 'deal_flow',
    sectionLabel_en: 'Deal Flow',
    sectionLabel_fr: 'Flux d’opérations',
    acceptedParams: [],
    iconKey: 'pieChart',
  },
  {
    id: 'admin_dashboard',
    path: '/admin/dashboard',
    label_en: 'Operations Console',
    label_fr: 'Console des opérations',
    rolesAllowed: ['admin'],
    sidebarRoles: ['admin'],
    status: 'implemented',
    parentSection: 'overview',
    sectionLabel_en: 'Operations & Governance',
    sectionLabel_fr: 'Opérations & Gouvernance',
    acceptedParams: [],
    endMatch: true,
    iconKey: 'shieldCheck',
  },

  // =========================================================================
  // ADDITIONAL EXISTING ROUTES REFERENCED BY GUIDE / LINKS (NOT IN MAIN SIDEBAR)
  // =========================================================================
  {
    id: 'guarantees_overview',
    path: '/guarantees',
    label_en: 'Guarantees Overview',
    label_fr: 'Aperçu des garanties de crédit',
    rolesAllowed: ['business', 'lender', 'partner', 'investor', 'admin'],
    status: 'implemented',
    parentSection: 'guarantees_protection',
    sectionLabel_en: 'Guarantees & Protection',
    sectionLabel_fr: 'Garanties & Protection',
    acceptedParams: [],
    showInSidebar: false,
    endMatch: true,
    iconKey: 'shieldCheck',
  },
  {
    id: 'guarantees_countries',
    path: '/guarantees/countries',
    label_en: '12-Country Guarantee Explorer',
    label_fr: 'Explorateur garanties 12 pays',
    rolesAllowed: ['business', 'lender', 'partner', 'admin'],
    status: 'implemented',
    parentSection: 'guarantees_protection',
    sectionLabel_en: 'Guarantees & Protection',
    sectionLabel_fr: 'Garanties & Protection',
    acceptedParams: [],
    showInSidebar: false,
    iconKey: 'globe',
  },
  {
    id: 'guarantees_insurance_directory',
    path: '/guarantees/insurance-directory',
    label_en: 'Business insurance directory',
    label_fr: 'Annuaire assurances professionnelles',
    rolesAllowed: ['business', 'lender', 'partner', 'admin'],
    status: 'implemented',
    parentSection: 'guarantees_protection',
    sectionLabel_en: 'Guarantees & Protection',
    sectionLabel_fr: 'Garanties & Protection',
    acceptedParams: [],
    showInSidebar: false,
    iconKey: 'building2',
  },
  {
    id: 'guarantees_applications',
    path: '/guarantees/applications',
    label_en: 'My guarantee checklists',
    label_fr: 'Mes dossiers de garantie de crédit',
    rolesAllowed: ['business', 'partner', 'admin'],
    status: 'implemented',
    parentSection: 'guarantees_protection',
    sectionLabel_en: 'Guarantees & Protection',
    sectionLabel_fr: 'Garanties & Protection',
    acceptedParams: [],
    showInSidebar: false,
    iconKey: 'folderKanban',
  },
  {
    id: 'admin_guarantees',
    path: '/admin/guarantees',
    label_en: 'Guarantees Curator',
    label_fr: 'Curation des garanties',
    rolesAllowed: ['business', 'lender', 'partner', 'investor', 'admin'],
    sidebarRoles: [],
    status: 'implemented',
    parentSection: 'guarantees_protection',
    sectionLabel_en: 'Guarantees & Protection',
    sectionLabel_fr: 'Garanties & Protection',
    acceptedParams: [],
    iconKey: 'sliders',
  },
  {
    id: 'collab_subcontractors',
    path: '/collaboration/subcontractors',
    label_en: 'Find a subcontractor',
    label_fr: 'Trouver un sous-traitant',
    rolesAllowed: ['business', 'lender', 'partner', 'admin'],
    status: 'implemented',
    parentSection: 'business_development',
    sectionLabel_en: 'Business Development',
    sectionLabel_fr: 'Développement commercial',
    acceptedParams: ['country', 'sector'],
    showInSidebar: false,
    iconKey: 'users',
  },
  {
    id: 'collab_opportunities',
    path: '/collaboration/opportunities',
    label_en: 'Subcontracting opportunities',
    label_fr: 'Opportunités de sous-traitance',
    rolesAllowed: ['business', 'lender', 'partner', 'admin'],
    status: 'implemented',
    parentSection: 'business_development',
    sectionLabel_en: 'Business Development',
    sectionLabel_fr: 'Développement commercial',
    acceptedParams: ['country', 'sector'],
    showInSidebar: false,
    iconKey: 'users',
  },
  {
    id: 'collab_join_project',
    path: '/collaboration/join-project',
    label_en: 'Co-contracting / Consortium',
    label_fr: 'Cotraitance / Consortium',
    rolesAllowed: ['business', 'lender', 'partner', 'admin'],
    status: 'implemented',
    parentSection: 'business_development',
    sectionLabel_en: 'Business Development',
    sectionLabel_fr: 'Développement commercial',
    acceptedParams: ['country', 'sector'],
    showInSidebar: false,
    iconKey: 'handshake',
  },
  {
    id: 'collab_triangular',
    path: '/collaboration/triangular-financing',
    label_en: 'Triangular financing',
    label_fr: 'Financement triangulaire',
    rolesAllowed: ['business', 'lender', 'partner', 'admin'],
    status: 'implemented',
    parentSection: 'business_development',
    sectionLabel_en: 'Business Development',
    sectionLabel_fr: 'Développement commercial',
    acceptedParams: [],
    showInSidebar: false,
    iconKey: 'handshake',
  },
  {
    id: 'expansion_find',
    path: '/expansion/find-country',
    label_en: 'Explore countries for expansion',
    label_fr: 'Explorer les pays d’implantation',
    rolesAllowed: ['business', 'lender', 'partner', 'investor', 'admin'],
    status: 'implemented',
    parentSection: 'business_development',
    sectionLabel_en: 'Business Development',
    sectionLabel_fr: 'Développement commercial',
    acceptedParams: ['country'],
    showInSidebar: false,
    iconKey: 'compass',
  },
  {
    id: 'expansion_compare',
    path: '/expansion/compare',
    label_en: 'Compare countries',
    label_fr: 'Comparer les pays',
    rolesAllowed: ['business', 'lender', 'partner', 'investor', 'admin'],
    status: 'implemented',
    parentSection: 'business_development',
    sectionLabel_en: 'Business Development',
    sectionLabel_fr: 'Développement commercial',
    acceptedParams: [],
    showInSidebar: false,
    iconKey: 'globe',
  },
  {
    id: 'expansion_projects',
    path: '/expansion/projects',
    label_en: 'My Investment Projects',
    label_fr: 'Mes projets d’expansion',
    rolesAllowed: ['business', 'partner', 'admin'],
    status: 'implemented',
    parentSection: 'business_development',
    sectionLabel_en: 'Business Development',
    sectionLabel_fr: 'Développement commercial',
    acceptedParams: ['highlight'],
    showInSidebar: false,
    iconKey: 'folderKanban',
  },
  {
    id: 'resources_hub',
    path: '/resources',
    label_en: 'Resources & Calculators',
    label_fr: 'Ressources & Calculateurs',
    rolesAllowed: ['business', 'lender', 'partner', 'investor', 'admin'],
    status: 'implemented',
    parentSection: 'sidebar_footer',
    sectionLabel_en: 'Resources & Account',
    sectionLabel_fr: 'Ressources & Compte',
    acceptedParams: ['tab'],
    showInSidebar: false,
    iconKey: 'calculator',
  },
];

export const ROUTE_REGISTRY_BY_ID: Record<string, RouteRegistryEntry> = Object.fromEntries(
  ROUTE_REGISTRY.map((entry) => [entry.id, entry])
);

export function getRouteEntryById(id: string): RouteRegistryEntry | undefined {
  return ROUTE_REGISTRY_BY_ID[id];
}

export function isFeatureFlagEnabled(flag?: keyof typeof FEATURE_FLAGS): boolean {
  if (!flag) return true;
  return Boolean(FEATURE_FLAGS[flag]);
}

/**
 * Validates that a destination ID exists in the registry and is permitted for the given role.
 * Logs a development warning if invalid or forbidden.
 */
export function validateDestinationForRole(
  destinationId: string,
  role: RegistryRole
): { valid: boolean; entry?: RouteRegistryEntry; reason?: string } {
  const entry = ROUTE_REGISTRY_BY_ID[destinationId];
  if (!entry) {
    if (import.meta.env.DEV) {
      console.warn(`[RouteRegistry] Unknown destinationId "${destinationId}" referenced for role "${role}".`);
    }
    return { valid: false, reason: 'unknown_destination' };
  }
  if (!entry.rolesAllowed.includes(role)) {
    if (import.meta.env.DEV) {
      console.warn(
        `[RouteRegistry] Destination "${destinationId}" (${entry.path}) is not permitted for role "${role}".`
      );
    }
    return { valid: false, reason: 'role_not_allowed' };
  }
  return { valid: true, entry };
}

/**
 * Resolves a route path + query parameters safely, preserving only acceptedParams
 * (plus guide breadcrumb context parameters).
 */
export function buildRouteUrl(
  entry: RouteRegistryEntry,
  params?: Record<string, string | undefined>,
  extraGuideParams?: { fromGuide?: boolean; guideChoice?: string }
): string {
  let resolvedPath = entry.path;
  const mergedParams: Record<string, string> = { ...(entry.defaultParams ?? {}) };

  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v === undefined || v === '') continue;
      if (resolvedPath.includes(`:${k}`)) {
        resolvedPath = resolvedPath.replace(`:${k}`, encodeURIComponent(v));
      } else if (entry.acceptedParams.includes(k)) {
        mergedParams[k] = v;
      } else if (import.meta.env.DEV && k !== 'id') {
        console.warn(
          `[RouteRegistry] Query param "${k}" is not listed in acceptedParams for "${entry.id}".`
        );
      }
    }
  }

  if (resolvedPath.includes(':id') && params?.id) {
    resolvedPath = resolvedPath.replace(':id', encodeURIComponent(params.id));
  }

  if (extraGuideParams?.fromGuide) {
    mergedParams.fromGuide = '1';
    if (extraGuideParams.guideChoice) {
      mergedParams.guideChoice = extraGuideParams.guideChoice;
    }
  }

  const search = new URLSearchParams(mergedParams).toString();
  return search ? `${resolvedPath}?${search}` : resolvedPath;
}

export interface SidebarSectionGroup {
  sectionKey: string;
  title_en: string;
  title_fr: string;
  items: RouteRegistryEntry[];
}

export function getSidebarSectionsForRole(
  role: RegistryRole,
  options?: { isCurator?: boolean; showPlanned?: boolean }
): SidebarSectionGroup[] {
  const showPlanned = options?.showPlanned ?? FEATURE_FLAGS.showPlannedSidebarItems;
  const isCurator = Boolean(options?.isCurator);

  const visibleEntries = ROUTE_REGISTRY.filter((entry) => {
    if (entry.showInSidebar === false) return false;
    if (entry.status === 'planned' && !showPlanned) return false;
    if (entry.featureFlag && !isFeatureFlagEnabled(entry.featureFlag) && !showPlanned) return false;

    if (entry.id === 'admin_guarantees') {
      return isCurator || role === 'admin';
    }

    const roleScope = entry.sidebarRoles ?? entry.rolesAllowed;
    return roleScope.includes(role);
  });

  // Override role-specific section labels where a shared entry (e.g. partner) has its own label
  const sectionsMap = new Map<string, SidebarSectionGroup>();
  for (const entry of visibleEntries) {
    let labelEntry = entry;
    if (role === 'partner') {
      if (entry.id === 'biz_diagnostic') {
        labelEntry = {
          ...entry,
          parentSection: 'advisory_modules',
          label_en: 'Client diagnostics',
          label_fr: 'Diagnostics clients',
          sectionLabel_en: 'Financial Intelligence & Planning',
          sectionLabel_fr: 'Intelligence & Planification',
        };
      } else if (entry.id === 'biz_business_plan') {
        labelEntry = {
          ...entry,
          parentSection: 'advisory_modules',
          label_en: 'Business plans & SWOT',
          label_fr: 'Business plans & SWOT',
          sectionLabel_en: 'Financial Intelligence & Planning',
          sectionLabel_fr: 'Intelligence & Planification',
        };
      } else if (entry.id === 'biz_financing_browse') {
        labelEntry = {
          ...entry,
          parentSection: 'financing',
          label_en: 'Financing solutions',
          label_fr: 'Solutions de financement',
          sectionLabel_en: 'Financing & Advisory',
          sectionLabel_fr: 'Financement & Conseil',
        };
      } else if (entry.id === 'biz_advisory') {
        labelEntry = {
          ...entry,
          parentSection: 'financing',
          sectionLabel_en: 'Financing & Advisory',
          sectionLabel_fr: 'Financement & Conseil',
        };
      } else if (entry.id === 'biz_due_diligence') {
        labelEntry = {
          ...entry,
          parentSection: 'advisory_modules',
          label_en: 'Valuation & due diligence',
          label_fr: 'Valorisation & due diligence',
          sectionLabel_en: 'Financial Intelligence & Planning',
          sectionLabel_fr: 'Intelligence & Planification',
        };
      } else if (entry.id === 'shared_documents') {
        labelEntry = {
          ...entry,
          parentSection: 'communication',
          sectionLabel_en: 'Workspace & Exchange',
          sectionLabel_fr: 'Espace & Échanges',
        };
      }
    } else if (role === 'lender' && entry.id === 'shared_documents') {
      labelEntry = {
        ...entry,
        parentSection: 'communication',
        sectionLabel_en: 'Documents & Exchange',
        sectionLabel_fr: 'Documents & Échanges',
      };
    }

    let group = sectionsMap.get(labelEntry.parentSection);
    if (!group) {
      group = {
        sectionKey: labelEntry.parentSection,
        title_en: labelEntry.sectionLabel_en,
        title_fr: labelEntry.sectionLabel_fr,
        items: [],
      };
      sectionsMap.set(labelEntry.parentSection, group);
    }
    group.items.push(labelEntry);
  }

  const orderByRole: Record<string, string[]> = {
    business: [
      'home',
      'financing',
      'financial_intelligence',
      'guarantees_protection',
      'business_development',
      'business_transactions',
      'document_centre',
      'sidebar_footer',
    ],
    lender: ['overview', 'underwriting', 'rules_settings', 'communication'],
    partner: ['overview', 'financing', 'advisory_modules', 'communication'],
  };

  const order = orderByRole[role] ?? [];
  return Array.from(sectionsMap.values()).sort((a, b) => {
    const ia = order.indexOf(a.sectionKey);
    const ib = order.indexOf(b.sectionKey);
    if (ia === -1 && ib === -1) return 0;
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
}
