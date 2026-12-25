import type {
  Company,
  FinancialYearRecord,
  FinancingApplication,
  Organization,
  PartnerSubcategory,
} from '../types/domain.ts';
import {
  buildRouteUrl,
  getRouteEntryById,
  validateDestinationForRole,
  type RegistryRole,
  type RouteRegistryEntry,
} from './routeRegistry.ts';

export type GuideRole = 'business' | 'lender' | 'partner' | 'investor';

export interface GuideDynamicContext {
  role: GuideRole;
  company?: Company;
  companyCountryCode?: string;
  latestFinancialYear?: FinancialYearRecord;
  draftApplication?: FinancingApplication;
  grantedApplications: FinancingApplication[];
  allCompanies: Company[];
  activeOrg?: Organization | null;
  partnerSubcategory?: PartnerSubcategory;
}

export interface GuideOption {
  id: string;
  label_en: string;
  label_fr: string;
  description_en?: string;
  description_fr?: string;
  nextNodeId?: string;
  destinationId?: string;
  prefill?: Record<string, string>;
  startsFinancingJourney?: boolean;
  isRecommended?: boolean;
  dynamicMeta?: string;
}

export type DynamicOptionsKind =
  | 'biz_finance_shortcuts'
  | 'biz_diagnostic_shortcuts'
  | 'bank_pick_app_summary'
  | 'bank_pick_app_analysis'
  | 'bank_pick_app_risk'
  | 'bank_pick_app_req_docs'
  | 'bank_pick_app_collateral'
  | 'bank_pick_app_decision';

export interface GuideNode {
  id: string;
  role: GuideRole;
  stepNumber: 1 | 2 | 3;
  question_en: string;
  question_fr: string;
  subtitle_en?: string;
  subtitle_fr?: string;
  options: GuideOption[];
  dynamicOptionsKind?: DynamicOptionsKind;
  skipIf?: (ctx: GuideDynamicContext) => {
    skip: boolean;
    nextNodeId?: string;
    destinationId?: string;
    prefill?: Record<string, string>;
  };
}

export const GUIDE_ROOT_NODE_ID: Record<GuideRole, string> = {
  business: 'biz_q0',
  lender: 'bank_q0',
  partner: 'expert_q0',
  investor: 'inv_q0',
};

export const PARTNER_SPECIALTY_CATEGORY: Record<PartnerSubcategory, string> = {
  chartered_accountant: 'Financial',
  financial_consultant: 'Due Diligence',
  business_consultant: 'Business and Legal',
  trainer_org: 'Company',
};

export const GUIDE_NODES: Record<string, GuideNode> = {
  // =========================================================================
  // INVESTOR ROOT (US-45)
  // =========================================================================
  inv_q0: {
    id: 'inv_q0',
    role: 'investor',
    stepNumber: 1,
    question_en: 'What investment workflow would you like to open?',
    question_fr: 'Quel flux d’investissement souhaitez-vous ouvrir ?',
    subtitle_en: 'Screen anonymized teasers, inspect unlocked diligence rooms, or update your non-binding pipeline.',
    subtitle_fr: 'Filtrez les aperçus anonymisés, consultez les data rooms autorisées ou suivez votre pipeline non engageant.',
    options: [
      {
        id: 'inv_goal_opps',
        label_en: 'Screen investment opportunities by instrument & currency',
        label_fr: 'Filtrer les opportunités par instrument et devise',
        destinationId: 'investor_opportunities',
        isRecommended: true,
      },
      {
        id: 'inv_goal_pipeline',
        label_en: 'Review saved shortlist & non-binding EOI pipeline',
        label_fr: 'Suivre ma sélection et mes marques d’intérêt non engageantes',
        destinationId: 'investor_portfolio',
      },
      {
        id: 'inv_goal_overview',
        label_en: 'Open Investor Dashboard & mandate overview',
        label_fr: 'Ouvrir le tableau de bord investisseur et mon mandat',
        destinationId: 'investor_dashboard',
      },
      {
        id: 'inv_goal_tools',
        label_en: 'Open financial & valuation calculators',
        label_fr: 'Ouvrir les calculateurs financiers et de rentabilité',
        destinationId: 'resources_hub',
        prefill: { tab: 'tools' },
      },
    ],
  },

  // =========================================================================
  // COMPANY (business) ROOT — EXACT 7 GOALS
  // =========================================================================
  biz_q0: {
    id: 'biz_q0',
    role: 'business',
    stepNumber: 1,
    question_en: 'What would you like to achieve today?',
    question_fr: 'Que souhaitez-vous accomplir aujourd’hui ?',
    subtitle_en: 'Select an objective to start the Financing Journey or jump to the right module.',
    subtitle_fr: 'Sélectionnez un objectif pour démarrer le parcours financement ou ouvrir le bon module.',
    options: [
      {
        id: 'biz_goal_finance',
        label_en: 'Find financing',
        label_fr: 'Trouver un financement',
        description_en: '3-step Financing Journey across 26 mechanisms, tailored documents & request preparation.',
        description_fr: 'Parcours en 3 étapes sur 26 mécanismes, pièces adaptées et préparation de demande.',
        startsFinancingJourney: true,
        isRecommended: true,
      },
      {
        id: 'biz_goal_health',
        label_en: 'Understand my financial health',
        label_fr: 'Comprendre ma santé financière',
        description_en: 'Financial diagnostic, statements, Business Plan & free calculators.',
        description_fr: 'Diagnostic financier, états financiers, Business Plan et calculateurs gratuits.',
        nextNodeId: 'biz_q1_health',
      },
      {
        id: 'biz_goal_protect',
        label_en: 'Protect my business (guarantees, insurance)',
        label_fr: 'Protéger mon activité (garanties, assurance)',
        description_en: 'Credit guarantees, trade credit insurance, collateral register & bank bonds.',
        description_fr: 'Garanties de crédit, assurance-crédit, registre des sûretés et cautions bancaires.',
        nextNodeId: 'biz_q1_protect',
      },
      {
        id: 'biz_goal_collab',
        label_en: 'Find partners or subcontractors',
        label_fr: 'Trouver des partenaires ou sous-traitants',
        description_en: 'Subcontracting, co-contracting consortiums, commercial partners & triangular finance.',
        description_fr: 'Sous-traitance, cotraitance en consortium, partenaires commerciaux et financement triangulaire.',
        nextNodeId: 'biz_q1_collab',
      },
      {
        id: 'biz_goal_expand',
        label_en: 'Expand internationally',
        label_fr: 'Me développer à l’international',
        description_en: 'Compare 12 target countries and organize international expansion projects.',
        description_fr: 'Comparer nos 12 pays prioritaires et piloter vos projets d’implantation.',
        nextNodeId: 'biz_q1_expand',
      },
      {
        id: 'biz_goal_ma',
        label_en: 'Buy, sell or value a company',
        label_fr: 'Acheter, céder ou valoriser une entreprise',
        description_en: 'M&A preparation, valuation readiness & due diligence data room.',
        description_fr: 'Préparation cession-reprise, valorisation et salle de données due diligence.',
        nextNodeId: 'biz_q1_ma',
      },
      {
        id: 'biz_goal_docs',
        label_en: 'Manage my documents',
        label_fr: 'Gérer mes documents',
        description_en: 'Upload financial statements, inspect missing items or manage bank consent.',
        description_fr: 'Déposer vos justificatifs, suivre les pièces manquantes et gérer les partages.',
        nextNodeId: 'biz_q1_docs',
      },
    ],
  },

  biz_q1_health: {
    id: 'biz_q1_health',
    role: 'business',
    stepNumber: 2,
    question_en: 'Which financial intelligence task do you need?',
    question_fr: 'Quel outil d’intelligence financière souhaitez-vous ouvrir ?',
    dynamicOptionsKind: 'biz_diagnostic_shortcuts',
    options: [
      {
        id: 'biz_health_upload',
        label_en: 'Upload financial statements for diagnostic extraction',
        label_fr: 'Importer des états financiers pour le diagnostic',
        destinationId: 'biz_diagnostic',
        prefill: { mode: 'upload' },
      },
      {
        id: 'biz_health_manual',
        label_en: 'Enter Balance Sheet & Income Statement manually',
        label_fr: 'Saisir manuellement le Bilan et le Compte de résultat',
        destinationId: 'biz_statements',
        prefill: { mode: 'manual', step: 'bilan' },
      },
      {
        id: 'biz_health_plan',
        label_en: 'Build or update my Business Plan & SWOT',
        label_fr: 'Rédiger ou mettre à jour mon Business Plan & SWOT',
        destinationId: 'biz_business_plan',
        prefill: { tab: 'sections' },
      },
      {
        id: 'biz_health_calculators',
        label_en: 'Use free financial calculators (DSCR, cash flow, ratios)',
        label_fr: 'Utiliser les calculateurs financiers gratuits',
        destinationId: 'biz_calculators',
        prefill: { tab: 'tools' },
      },
    ],
  },

  biz_q1_protect: {
    id: 'biz_q1_protect',
    role: 'business',
    stepNumber: 2,
    question_en: 'What type of protection or guarantee are you looking for?',
    question_fr: 'Quel type de protection ou de garantie recherchez-vous ?',
    options: [
      {
        id: 'biz_prot_guarantees',
        label_en: 'Check eligibility for public credit guarantees',
        label_fr: 'Vérifier mon éligibilité aux garanties de crédit',
        isRecommended: true,
        destinationId: 'guarantees_finder',
      },
      {
        id: 'biz_prot_trade',
        label_en: 'Protect domestic or export invoices (credit insurance)',
        label_fr: 'Protéger mes factures domestiques ou export (assurance-crédit)',
        destinationId: 'guarantees_trade_protection',
        prefill: { need: 'export' },
      },
      {
        id: 'biz_prot_collateral',
        label_en: 'Register or manage pledged collateral assets',
        label_fr: 'Enregistrer ou gérer mes sûretés (collatéral)',
        destinationId: 'biz_collateral',
      },
      {
        id: 'biz_prot_bonds',
        label_en: 'Understand bank guarantees & performance bonds',
        label_fr: 'Comprendre les cautions et garanties bancaires',
        destinationId: 'solution_bank_guarantee',
      },
      {
        id: 'biz_prot_apps',
        label_en: 'Track my saved credit guarantee checklists',
        label_fr: 'Suivre mes dossiers de garantie de crédit',
        destinationId: 'guarantees_applications',
      },
    ],
  },

  biz_q1_docs: {
    id: 'biz_q1_docs',
    role: 'business',
    stepNumber: 2,
    question_en: 'Which documents would you like to view or upload?',
    question_fr: 'Quels documents souhaitez-vous consulter ou déposer ?',
    options: [
      {
        id: 'biz_docs_missing',
        label_en: 'View missing or requested documents',
        label_fr: 'Voir les documents manquants ou demandés',
        isRecommended: true,
        destinationId: 'shared_documents',
        prefill: { status: 'missing' },
      },
      {
        id: 'biz_docs_financial',
        label_en: 'Financial statements & tax filings',
        label_fr: 'États financiers & liasses fiscales',
        destinationId: 'shared_documents',
        prefill: { category: 'Financial' },
      },
      {
        id: 'biz_docs_guarantee',
        label_en: 'Guarantee & insurance files',
        label_fr: 'Pièces de garantie de crédit & assurance',
        destinationId: 'shared_documents',
        prefill: { category: 'Guarantee' },
      },
      {
        id: 'biz_docs_all',
        label_en: 'Open full Document Centre',
        label_fr: 'Ouvrir tout le Centre documentaire',
        destinationId: 'shared_documents',
      },
    ],
  },

  biz_q1_collab: {
    id: 'biz_q1_collab',
    role: 'business',
    stepNumber: 2,
    question_en: 'What kind of business collaboration do you need?',
    question_fr: 'Quel type de collaboration commerciale recherchez-vous ?',
    options: [
      {
        id: 'biz_col_sub',
        label_en: 'Find a specialized subcontractor',
        label_fr: 'Trouver un sous-traitant spécialisé',
        destinationId: 'collab_subcontractors',
      },
      {
        id: 'biz_col_opp',
        label_en: 'Browse subcontracting opportunities',
        label_fr: 'Parcourir les opportunités de sous-traitance',
        destinationId: 'collab_opportunities',
      },
      {
        id: 'biz_col_partner',
        label_en: 'Find a commercial or industrial partner',
        label_fr: 'Trouver un partenaire commercial ou industriel',
        destinationId: 'collab_partners',
      },
      {
        id: 'biz_col_consortium',
        label_en: 'Join or form a co-contracting consortium',
        label_fr: 'Rejoindre ou former un groupement de cotraitance',
        destinationId: 'collab_join_project',
      },
      {
        id: 'biz_col_tri',
        label_en: 'Explore triangular supply-chain financing',
        label_fr: 'Découvrir le financement triangulaire',
        destinationId: 'collab_triangular',
      },
    ],
  },

  biz_q1_expand: {
    id: 'biz_q1_expand',
    role: 'business',
    stepNumber: 2,
    question_en: 'Where are you in your international expansion project?',
    question_fr: 'Où en êtes-vous dans votre projet d’implantation internationale ?',
    options: [
      {
        id: 'biz_exp_find',
        label_en: 'Identify the best target country',
        label_fr: 'Identifier le pays le plus adapté',
        isRecommended: true,
        destinationId: 'expansion_find',
      },
      {
        id: 'biz_exp_compare',
        label_en: 'Compare 12 priority countries side-by-side',
        label_fr: 'Comparer nos 12 pays cibles côte à côte',
        destinationId: 'expansion_compare',
      },
      {
        id: 'biz_exp_projects',
        label_en: 'Manage my saved expansion projects',
        label_fr: 'Gérer mes projets d’expansion enregistrés',
        destinationId: 'expansion_projects',
      },
    ],
  },

  biz_q1_ma: {
    id: 'biz_q1_ma',
    role: 'business',
    stepNumber: 2,
    question_en: 'Which transaction or valuation objective applies to your company?',
    question_fr: 'Quel objectif d’opération ou de valorisation vous concerne ?',
    options: [
      {
        id: 'biz_ma_buy',
        label_en: 'Buy a company (M&A deal flow)',
        label_fr: 'Acheter une entreprise (marché cession-reprise)',
        destinationId: 'biz_buy_company',
      },
      {
        id: 'biz_ma_sell',
        label_en: 'Sell my company (Transfer & Deal Room)',
        label_fr: 'Céder mon entreprise (espace de transmission)',
        destinationId: 'biz_sell_company',
      },
      {
        id: 'biz_ma_value',
        label_en: 'Estimate my company valuation',
        label_fr: 'Évaluer la valeur de mon entreprise',
        destinationId: 'biz_evaluate_company',
      },
      {
        id: 'biz_ma_prep',
        label_en: 'Prepare my strategic dossier & due diligence pack now',
        label_fr: 'Préparer dès maintenant mon dossier stratégique et due diligence',
        isRecommended: true,
        destinationId: 'biz_due_diligence',
        prefill: { intent: 'due-diligence' },
      },
    ],
  },

  // =========================================================================
  // BANK / LENDER (lender) FLOW — EXACT 6 ROOT CHOICES, MAX 3 STEPS
  // =========================================================================
  bank_q0: {
    id: 'bank_q0',
    role: 'lender',
    stepNumber: 1,
    question_en: 'What would you like to work on?',
    question_fr: 'Sur quel domaine souhaitez-vous intervenir ?',
    subtitle_en: 'Select an underwriting, risk, document, offer, or product-configuration task.',
    subtitle_fr: 'Sélectionnez une tâche d’instruction, d’analyse, de pièces, d’offre ou de paramétrage.',
    options: [
      {
        id: 'bank_goal_inbox',
        label_en: 'Review incoming applications',
        label_fr: 'Examiner les dossiers reçus',
        description_en: 'Filter pending cases or open a specific company dossier directly.',
        description_fr: 'Filtrer les demandes en attente ou ouvrir directement un dossier précis.',
        nextNodeId: 'bank_q1_inbox',
      },
      {
        id: 'bank_goal_analyze',
        label_en: 'Analyze a company’s finances',
        label_fr: 'Analyser la situation financière d’une entreprise',
        description_en: 'Inspect spreads, ratios, DSCR and institution risk scores.',
        description_fr: 'Consulter les ratios financiers, le DSCR et la notation de risque.',
        nextNodeId: 'bank_q1_analysis_mode',
      },
      {
        id: 'bank_goal_docs',
        label_en: 'Request missing documents',
        label_fr: 'Demander des documents manquants',
        description_en: 'Trigger an evidence request on a file or verify uploaded documents.',
        description_fr: 'Demander une pièce justificative ou contrôler les documents déposés.',
        nextNodeId: 'bank_q1_docs',
      },
      {
        id: 'bank_goal_col_gua',
        label_en: 'Review collateral or guarantee coverage',
        label_fr: 'Vérifier les sûretés ou garanties',
        description_en: 'Inspect pledged assets, haircuts and public credit guarantees.',
        description_fr: 'Vérifier les sûretés (collatéral), décotes et garanties de crédit.',
        nextNodeId: 'bank_q1_col_gua',
      },
      {
        id: 'bank_goal_decision',
        label_en: 'Submit or manage an offer',
        label_fr: 'Soumettre ou suivre une offre',
        description_en: 'Open the decision tab on an active file or manage active offers & loans.',
        description_fr: 'Accéder à la décision d’un dossier ou suivre vos offres et encours.',
        nextNodeId: 'bank_pick_app_decision',
      },
      {
        id: 'bank_goal_rules',
        label_en: 'Set up my institution’s products and document rules',
        label_fr: 'Configurer les produits et exigences de mon établissement',
        description_en: 'Edit required document checklists, scoring weights & marketplace rules.',
        description_fr: 'Modifier les listes de justificatifs et règles d’analyse de risque.',
        nextNodeId: 'bank_q1_rules',
      },
    ],
  },

  bank_q1_inbox: {
    id: 'bank_q1_inbox',
    role: 'lender',
    stepNumber: 2,
    question_en: 'Which applications would you like to view?',
    question_fr: 'Quels dossiers souhaitez-vous afficher ?',
    options: [
      {
        id: 'bank_inbox_waiting_review',
        label_en: 'Applications waiting for bank review',
        label_fr: 'Dossiers en attente d’examen bancaire',
        isRecommended: true,
        destinationId: 'lender_applications',
        prefill: { filter: 'waiting-for-review' },
      },
      {
        id: 'bank_inbox_waiting_company',
        label_en: 'Applications waiting for company documents or response',
        label_fr: 'Dossiers en attente de réponse de l’entreprise',
        destinationId: 'lender_applications',
        prefill: { filter: 'waiting-for-company' },
      },
      {
        id: 'bank_inbox_all',
        label_en: 'Open all incoming applications',
        label_fr: 'Voir tous les dossiers reçus',
        destinationId: 'lender_applications',
      },
      {
        id: 'bank_inbox_opps',
        label_en: 'Browse open marketplace opportunities',
        label_fr: 'Parcourir les opportunités sur la place de marché',
        destinationId: 'lender_opportunities',
      },
      {
        id: 'bank_inbox_pick_one',
        label_en: 'Jump straight to a specific application file',
        label_fr: 'Ouvrir directement un dossier spécifique',
        nextNodeId: 'bank_pick_app_summary',
      },
    ],
  },

  bank_pick_app_summary: {
    id: 'bank_pick_app_summary',
    role: 'lender',
    stepNumber: 3,
    question_en: 'Select the application dossier to open',
    question_fr: 'Sélectionnez le dossier à ouvrir',
    dynamicOptionsKind: 'bank_pick_app_summary',
    options: [
      {
        id: 'bank_pick_fallback_inbox',
        label_en: 'Open all incoming applications',
        label_fr: 'Voir tous les dossiers reçus',
        destinationId: 'lender_applications',
      },
    ],
  },

  bank_q1_analysis_mode: {
    id: 'bank_q1_analysis_mode',
    role: 'lender',
    stepNumber: 2,
    question_en: 'Which analytical view do you want to open?',
    question_fr: 'Quelle vue d’analyse souhaitez-vous ouvrir ?',
    options: [
      {
        id: 'bank_an_fin_pick',
        label_en: 'Company financial diagnostics & ratio spreads',
        label_fr: 'Diagnostics financiers des entreprises & ratios',
        isRecommended: true,
        nextNodeId: 'bank_pick_app_analysis',
      },
      {
        id: 'bank_an_risk_pick',
        label_en: 'Institution risk model & credit report',
        label_fr: 'Modèle de risque établissement & rapport crédit',
        nextNodeId: 'bank_pick_app_risk',
      },
    ],
  },

  bank_pick_app_analysis: {
    id: 'bank_pick_app_analysis',
    role: 'lender',
    stepNumber: 3,
    question_en: 'Select the company dossier for financial analysis',
    question_fr: 'Sélectionnez le dossier pour l’analyse financière',
    dynamicOptionsKind: 'bank_pick_app_analysis',
    options: [
      {
        id: 'bank_an_all',
        label_en: 'Open Company Analysis workbench',
        label_fr: 'Ouvrir l’espace Analyse entreprise',
        destinationId: 'lender_financial_analysis',
      },
    ],
  },

  bank_pick_app_risk: {
    id: 'bank_pick_app_risk',
    role: 'lender',
    stepNumber: 3,
    question_en: 'Select the company dossier for risk evaluation',
    question_fr: 'Sélectionnez le dossier pour l’évaluation de risque',
    dynamicOptionsKind: 'bank_pick_app_risk',
    options: [
      {
        id: 'bank_risk_all',
        label_en: 'Open Institution Risk & Report workbench',
        label_fr: 'Ouvrir l’espace Risque & Rapport crédit',
        destinationId: 'lender_risk',
      },
    ],
  },

  bank_q1_docs: {
    id: 'bank_q1_docs',
    role: 'lender',
    stepNumber: 2,
    question_en: 'What document action do you need?',
    question_fr: 'Quelle action documentaire souhaitez-vous effectuer ?',
    options: [
      {
        id: 'bank_docs_req_evidence',
        label_en: 'Request missing evidence from a company',
        label_fr: 'Demander une pièce justificative à une entreprise',
        isRecommended: true,
        nextNodeId: 'bank_pick_app_req_docs',
      },
      {
        id: 'bank_docs_awaiting',
        label_en: 'Review documents awaiting verification',
        label_fr: 'Examiner les documents en attente de validation',
        destinationId: 'shared_documents_review',
        prefill: { status: 'awaiting_review' },
      },
      {
        id: 'bank_docs_all',
        label_en: 'Open full Document Centre',
        label_fr: 'Ouvrir tout le Centre documentaire',
        destinationId: 'shared_documents',
      },
    ],
  },

  bank_pick_app_req_docs: {
    id: 'bank_pick_app_req_docs',
    role: 'lender',
    stepNumber: 3,
    question_en: 'Select the application to request documents on',
    question_fr: 'Sélectionnez le dossier pour demander des justificatifs',
    dynamicOptionsKind: 'bank_pick_app_req_docs',
    options: [
      {
        id: 'bank_req_docs_fallback',
        label_en: 'Browse all incoming applications',
        label_fr: 'Voir tous les dossiers reçus',
        destinationId: 'lender_applications',
      },
    ],
  },

  bank_q1_col_gua: {
    id: 'bank_q1_col_gua',
    role: 'lender',
    stepNumber: 2,
    question_en: 'Which collateral or guarantee workflow do you need?',
    question_fr: 'Quel suivi des sûretés ou garanties souhaitez-vous ?',
    options: [
      {
        id: 'bank_col_gua_pipeline',
        label_en: 'Open Collateral & guarantees pipeline',
        label_fr: 'Ouvrir le suivi Sûretés & garanties',
        isRecommended: true,
        destinationId: 'lender_guarantees',
      },
      {
        id: 'bank_col_case',
        label_en: 'Inspect pledged collateral on a specific case',
        label_fr: 'Examiner les sûretés (collatéral) d’un dossier précis',
        nextNodeId: 'bank_pick_app_collateral',
      },
      {
        id: 'bank_col_finder',
        label_en: 'Verify eligible public credit guarantee programmes',
        label_fr: 'Vérifier les programmes de garantie de crédit éligibles',
        destinationId: 'guarantees_finder',
      },
    ],
  },

  bank_pick_app_collateral: {
    id: 'bank_pick_app_collateral',
    role: 'lender',
    stepNumber: 3,
    question_en: 'Select the application to review collateral assets',
    question_fr: 'Sélectionnez le dossier pour vérifier les sûretés',
    dynamicOptionsKind: 'bank_pick_app_collateral',
    options: [
      {
        id: 'bank_col_fallback',
        label_en: 'Open Collateral & guarantees pipeline',
        label_fr: 'Ouvrir Sûretés & garanties',
        destinationId: 'lender_guarantees',
      },
    ],
  },

  bank_pick_app_decision: {
    id: 'bank_pick_app_decision',
    role: 'lender',
    stepNumber: 2,
    question_en: 'Select the application to record a decision or submit an offer',
    question_fr: 'Sélectionnez le dossier pour saisir une décision ou une offre',
    dynamicOptionsKind: 'bank_pick_app_decision',
    options: [
      {
        id: 'bank_dec_portfolio',
        label_en: 'View all offers, loans & portfolio status',
        label_fr: 'Voir les offres, prêts et statuts',
        destinationId: 'lender_portfolio',
      },
    ],
  },

  bank_q1_rules: {
    id: 'bank_q1_rules',
    role: 'lender',
    stepNumber: 2,
    question_en: 'Which institution settings do you want to configure?',
    question_fr: 'Quels paramètres de votre établissement souhaitez-vous configurer ?',
    options: [
      {
        id: 'bank_rule_products',
        label_en: 'Manage my financing products & eligible countries',
        label_fr: 'Gérer mes produits de financement & pays éligibles',
        isRecommended: true,
        destinationId: 'admin_methodology_docs',
        prefill: { tab: 'products' },
      },
      {
        id: 'bank_rule_docs',
        label_en: 'Configure document requirements by financing type',
        label_fr: 'Configurer les exigences documentaires par produit',
        destinationId: 'admin_methodology_docs',
        prefill: { tab: 'documents' },
      },
      {
        id: 'bank_rule_method',
        label_en: 'Configure risk scoring methodologies & weights',
        label_fr: 'Configurer les méthodologies de risque et pondérations',
        destinationId: 'admin_methodology',
        prefill: { tab: 'methodologies' },
      },
      {
        id: 'bank_rule_class',
        label_en: 'Review SME classification thresholds',
        label_fr: 'Consulter les seuils de classification PME',
        destinationId: 'admin_methodology',
        prefill: { tab: 'classification' },
      },
    ],
  },

  // =========================================================================
  // EXPERT / PARTNER (partner) FLOW — EXACT 6 ROOT CHOICES, MAX 3 STEPS
  // =========================================================================
  expert_q0: {
    id: 'expert_q0',
    role: 'partner',
    stepNumber: 1,
    question_en: 'How can we route your advisory session?',
    question_fr: 'Quel espace conseil souhaitez-vous ouvrir ?',
    subtitle_en: 'Choose a client task or advisory module below.',
    subtitle_fr: 'Choisissez la mission client ou le module d’accompagnement souhaité.',
    options: [
      {
        id: 'exp_goal_shared',
        label_en: 'Review a client’s financial information',
        label_fr: 'Consulter les informations financières d’un client',
        description_en: 'Review shared financials, collateral register & supporting documents.',
        description_fr: 'Consulter les états partagés, sûretés et documents justificatifs.',
        nextNodeId: 'expert_shared_review',
      },
      {
        id: 'exp_goal_diag_plan',
        label_en: 'Prepare a diagnostic or business plan',
        label_fr: 'Préparer un diagnostic ou un business plan',
        description_en: 'Build ratios, 5-year forecasts, SWOT & bank-ready narrative.',
        description_fr: 'Établir les ratios, prévisions à 5 ans, SWOT et dossier bancaire.',
        nextNodeId: 'expert_diag_plan',
      },
      {
        id: 'exp_goal_financing',
        label_en: 'Advise a client on financing',
        label_fr: 'Conseiller un client sur le financement',
        description_en: 'Browse all 26 financing mechanisms, compare options or check guarantees.',
        description_fr: 'Explorer les 26 mécanismes, comparer les solutions ou vérifier les garanties.',
        nextNodeId: 'expert_financing_advisory',
      },
      {
        id: 'exp_goal_val_dd',
        label_en: 'Work on a valuation or due diligence',
        label_fr: 'Réaliser une valorisation ou une due diligence',
        description_en: 'Access valuation / DD preparation tools or planned dedicated workspaces.',
        description_fr: 'Accéder aux outils de préparation valorisation / due diligence ou espaces dédiés.',
        nextNodeId: 'expert_dd_scope',
      },
      {
        id: 'exp_goal_requests',
        label_en: 'Check client requests or messages',
        label_fr: 'Consulter les demandes clients ou messages',
        description_en: 'Client mandate requests, encrypted messages & shared documents.',
        description_fr: 'Mandats clients, messagerie directe sécurisée et pièces partagées.',
        nextNodeId: 'expert_client_comms',
      },
      {
        id: 'exp_goal_reports',
        label_en: 'Generate reports or manage my profile',
        label_fr: 'Générer des rapports ou gérer mon profil',
        description_en: 'Export packs, advisory report builder & account settings.',
        description_fr: 'Exports Business Plan, rapports conseil et paramètres du compte.',
        nextNodeId: 'expert_reports_profile',
      },
    ],
  },

  expert_shared_review: {
    id: 'expert_shared_review',
    role: 'partner',
    stepNumber: 2,
    question_en: 'Which shared client workspace would you like to open?',
    question_fr: 'Quel espace client partagé souhaitez-vous ouvrir ?',
    options: [
      {
        id: 'exp_sr_analysis',
        label_en: 'Review financial diagnostic & key ratios',
        label_fr: 'Consulter le diagnostic financier et les ratios clés',
        isRecommended: true,
        destinationId: 'biz_diagnostic',
        prefill: { step: 'analysis' },
      },
      {
        id: 'exp_sr_statements',
        label_en: 'Review Balance Sheet & Income Statement',
        label_fr: 'Consulter le Bilan et le Compte de résultat',
        destinationId: 'biz_statements',
        prefill: { step: 'bilan' },
      },
      {
        id: 'exp_sr_collateral',
        label_en: 'Review client collateral assets',
        label_fr: 'Examiner les sûretés (collatéral) du client',
        destinationId: 'biz_collateral',
      },
      {
        id: 'exp_sr_docs',
        label_en: 'Open shared client documents',
        label_fr: 'Ouvrir les documents clients partagés',
        destinationId: 'shared_documents',
      },
    ],
  },

  expert_diag_plan: {
    id: 'expert_diag_plan',
    role: 'partner',
    stepNumber: 2,
    question_en: 'What would you like to prepare with your client?',
    question_fr: 'Que souhaitez-vous préparer avec votre client ?',
    options: [
      {
        id: 'exp_dp_diag',
        label_en: 'Open Financial Diagnostic & statements editor',
        label_fr: 'Ouvrir le Diagnostic financier & saisie comptable',
        isRecommended: true,
        destinationId: 'biz_diagnostic',
      },
      {
        id: 'exp_dp_plan',
        label_en: 'Build or edit Business Plan & 5-year projections',
        label_fr: 'Rédiger ou modifier le Business Plan & prévisionnel 5 ans',
        destinationId: 'biz_business_plan',
        prefill: { tab: 'sections' },
      },
      {
        id: 'exp_dp_swot',
        label_en: 'Prepare SWOT & strategic analysis',
        label_fr: 'Préparer le SWOT et l’analyse stratégique',
        destinationId: 'biz_business_plan',
        prefill: { tab: 'swot' },
      },
    ],
  },

  expert_financing_advisory: {
    id: 'expert_financing_advisory',
    role: 'partner',
    stepNumber: 2,
    question_en: 'How would you like to advise your client on financing?',
    question_fr: 'Comment souhaitez-vous conseiller votre client sur le financement ?',
    options: [
      {
        id: 'exp_fin_browse',
        label_en: 'Browse all 26 financing mechanisms by family',
        label_fr: 'Parcourir les 26 mécanismes de financement par famille',
        isRecommended: true,
        destinationId: 'biz_financing_browse',
      },
      {
        id: 'exp_fin_compare',
        label_en: 'Compare up to 3 financing solutions side-by-side',
        label_fr: 'Comparer jusqu’à 3 solutions de financement',
        destinationId: 'biz_financing_compare',
      },
      {
        id: 'exp_fin_guarantees',
        label_en: 'Check client credit guarantee eligibility',
        label_fr: 'Vérifier l’éligibilité aux garanties de crédit',
        destinationId: 'guarantees_finder',
      },
      {
        id: 'exp_fin_trade',
        label_en: 'Evaluate credit insurance & export protection',
        label_fr: 'Évaluer l’assurance-crédit et la protection export',
        destinationId: 'guarantees_trade_protection',
      },
    ],
  },

  expert_dd_scope: {
    id: 'expert_dd_scope',
    role: 'partner',
    stepNumber: 2,
    question_en: 'Which valuation or due diligence workspace do you want to open?',
    question_fr: 'Quel volet valorisation ou due diligence souhaitez-vous traiter ?',
    skipIf: (ctx) => {
      if (!ctx.partnerSubcategory) return { skip: false };
      return {
        skip: true,
        nextNodeId: 'expert_dd_pick',
      };
    },
    options: [
      {
        id: 'exp_dd_valuation_ws',
        label_en: 'Open dedicated Valuation workspace (Planned)',
        label_fr: 'Ouvrir l’espace dédié de valorisation (Prévu)',
        destinationId: 'partner_valuation',
      },
      {
        id: 'exp_dd_workspace',
        label_en: 'Open dedicated Due Diligence workspace (Planned)',
        label_fr: 'Ouvrir l’espace dédié de due diligence (Prévu)',
        destinationId: 'partner_due_diligence',
      },
      {
        id: 'exp_dd_prep',
        label_en: 'Open Valuation & Due Diligence preparation hub',
        label_fr: 'Ouvrir l’espace préparation Valorisation & Due Diligence',
        isRecommended: true,
        destinationId: 'biz_due_diligence',
        prefill: { intent: 'due-diligence' },
      },
      {
        id: 'exp_dd_financial',
        label_en: 'Open Due Diligence files in Document Centre',
        label_fr: 'Ouvrir le dossier Due Diligence du Centre documentaire',
        destinationId: 'shared_documents',
        prefill: { category: 'Due Diligence' },
      },
    ],
  },

  expert_dd_pick: {
    id: 'expert_dd_pick',
    role: 'partner',
    stepNumber: 3,
    question_en: 'Open your specialty files, preparation hub, or planned workspace',
    question_fr: 'Ouvrez les pièces de votre spécialité, l’espace préparation ou le module dédié',
    options: [
      {
        id: 'exp_dd_pick_docs',
        label_en: 'Open matched client documents in Document Centre',
        label_fr: 'Ouvrir les documents clients correspondants',
        isRecommended: true,
        destinationId: 'shared_documents',
        prefill: { category: 'Due Diligence' },
      },
      {
        id: 'exp_dd_pick_hub',
        label_en: 'Open Valuation & Due Diligence preparation hub',
        label_fr: 'Ouvrir l’espace préparation Valorisation & Due Diligence',
        destinationId: 'biz_due_diligence',
        prefill: { intent: 'due-diligence' },
      },
      {
        id: 'exp_dd_pick_ws',
        label_en: 'Open dedicated Due Diligence workspace',
        label_fr: 'Ouvrir l’espace dédié de due diligence',
        destinationId: 'partner_due_diligence',
      },
      {
        id: 'exp_dd_pick_val',
        label_en: 'Open dedicated Valuation workspace',
        label_fr: 'Ouvrir l’espace dédié de valorisation',
        destinationId: 'partner_valuation',
      },
    ],
  },

  expert_client_comms: {
    id: 'expert_client_comms',
    role: 'partner',
    stepNumber: 2,
    question_en: 'Where would you like to follow up with clients?',
    question_fr: 'Comment souhaitez-vous assurer le suivi client ?',
    options: [
      {
        id: 'exp_comm_requests',
        label_en: 'Open Client Requests inbox',
        label_fr: 'Ouvrir les demandes clients',
        destinationId: 'partner_client_requests',
      },
      {
        id: 'exp_comm_msg',
        label_en: 'Open encrypted client & bank messages',
        label_fr: 'Ouvrir la messagerie sécurisée',
        isRecommended: true,
        destinationId: 'shared_messages',
      },
      {
        id: 'exp_comm_docs',
        label_en: 'Open shared Document Centre',
        label_fr: 'Ouvrir le Centre documentaire partagé',
        destinationId: 'shared_documents',
      },
    ],
  },

  expert_reports_profile: {
    id: 'expert_reports_profile',
    role: 'partner',
    stepNumber: 2,
    question_en: 'What would you like to open?',
    question_fr: 'Que souhaitez-vous ouvrir ?',
    options: [
      {
        id: 'exp_rep_builder',
        label_en: 'Open Advisory Reports builder',
        label_fr: 'Ouvrir le générateur de rapports conseil',
        destinationId: 'partner_reports',
      },
      {
        id: 'exp_rep_export',
        label_en: 'Export client Business Plan & financial summary',
        label_fr: 'Exporter le Business Plan et la synthèse financière',
        isRecommended: true,
        destinationId: 'biz_business_plan',
        prefill: { tab: 'export' },
      },
      {
        id: 'exp_prof_services',
        label_en: 'Manage my advisor profile & services',
        label_fr: 'Gérer mon profil et mes services de conseil',
        destinationId: 'partner_profile_services',
      },
      {
        id: 'exp_prof_settings',
        label_en: 'Open account & notification settings',
        label_fr: 'Ouvrir les paramètres du compte',
        destinationId: 'shared_settings',
      },
    ],
  },
};

export interface ResolvedGuideOption extends GuideOption {
  registryEntry?: RouteRegistryEntry;
  isPlanned: boolean;
}

export function resolveGuideNode(
  nodeId: string,
  ctx: GuideDynamicContext,
  depth = 0
): GuideNode | undefined {
  const node = GUIDE_NODES[nodeId];
  if (!node) return undefined;
  if (depth < 2 && node.skipIf) {
    const decision = node.skipIf(ctx);
    if (decision.skip && decision.nextNodeId && GUIDE_NODES[decision.nextNodeId]) {
      return resolveGuideNode(decision.nextNodeId, ctx, depth + 1);
    }
  }
  return node;
}

export function resolveGuideOptions(
  node: GuideNode,
  ctx: GuideDynamicContext
): ResolvedGuideOption[] {
  const dynamicOptions: GuideOption[] = [];

  if (node.dynamicOptionsKind === 'biz_diagnostic_shortcuts') {
    if (ctx.latestFinancialYear) {
      dynamicOptions.push({
        id: 'biz_dyn_latest_diag',
        label_en: `Run diagnostic on your latest statements (${ctx.latestFinancialYear.label})`,
        label_fr: `Lancer le diagnostic sur vos derniers états (${ctx.latestFinancialYear.label})`,
        description_en: 'Jump straight to calculated ratios, debt capacity & bank readiness.',
        description_fr: 'Accédez directement aux ratios calculés et à la capacité d’endettement.',
        isRecommended: true,
        destinationId: 'biz_diagnostic',
        prefill: {
          step: 'analysis',
          statementId: ctx.latestFinancialYear.id,
        },
      });
    }
  } else if (
    node.dynamicOptionsKind === 'bank_pick_app_summary' ||
    node.dynamicOptionsKind === 'bank_pick_app_analysis' ||
    node.dynamicOptionsKind === 'bank_pick_app_risk' ||
    node.dynamicOptionsKind === 'bank_pick_app_req_docs' ||
    node.dynamicOptionsKind === 'bank_pick_app_collateral' ||
    node.dynamicOptionsKind === 'bank_pick_app_decision'
  ) {
    ctx.grantedApplications.slice(0, 4).forEach((app, idx) => {
      const comp = ctx.allCompanies.find((c) => c.id === app.companyId);
      const compName = comp?.legalName ?? app.publicTeaser.anonymizedLabel;
      const labelBase = `${compName} (${app.id})`;

      if (node.dynamicOptionsKind === 'bank_pick_app_summary') {
        dynamicOptions.push({
          id: `bank_app_sum_${app.id}`,
          label_en: `Open ${labelBase}`,
          label_fr: `Ouvrir ${labelBase}`,
          description_en: `${app.amount.toLocaleString()} ${app.currency} · ${app.purpose}`,
          description_fr: `${app.amount.toLocaleString()} ${app.currency} · ${app.purpose}`,
          isRecommended: idx === 0,
          destinationId: 'lender_case_detail',
          prefill: { id: app.id, tab: 'summary' },
        });
      } else if (node.dynamicOptionsKind === 'bank_pick_app_analysis') {
        dynamicOptions.push({
          id: `bank_app_fin_${app.id}`,
          label_en: `Financial analysis: ${labelBase}`,
          label_fr: `Analyse financière : ${labelBase}`,
          isRecommended: idx === 0,
          destinationId: 'lender_financial_analysis',
          prefill: { appId: app.id },
        });
      } else if (node.dynamicOptionsKind === 'bank_pick_app_risk') {
        dynamicOptions.push({
          id: `bank_app_risk_${app.id}`,
          label_en: `Risk evaluation: ${labelBase}`,
          label_fr: `Évaluation du risque : ${labelBase}`,
          isRecommended: idx === 0,
          destinationId: 'lender_risk',
          prefill: { appId: app.id },
        });
      } else if (node.dynamicOptionsKind === 'bank_pick_app_req_docs') {
        dynamicOptions.push({
          id: `bank_app_req_${app.id}`,
          label_en: `Request documents for ${labelBase}`,
          label_fr: `Demander des justificatifs pour ${labelBase}`,
          isRecommended: idx === 0,
          destinationId: 'lender_case_detail',
          prefill: { id: app.id, tab: 'documents', action: 'request-evidence' },
        });
      } else if (node.dynamicOptionsKind === 'bank_pick_app_collateral') {
        dynamicOptions.push({
          id: `bank_app_col_${app.id}`,
          label_en: `Inspect collateral: ${labelBase}`,
          label_fr: `Examiner les sûretés (collatéral) : ${labelBase}`,
          isRecommended: idx === 0,
          destinationId: 'lender_case_detail',
          prefill: { id: app.id, tab: 'collateral' },
        });
      } else if (node.dynamicOptionsKind === 'bank_pick_app_decision') {
        dynamicOptions.push({
          id: `bank_app_dec_${app.id}`,
          label_en: `Decision & offer: ${labelBase}`,
          label_fr: `Décision & offre : ${labelBase}`,
          isRecommended: idx === 0,
          destinationId: 'lender_case_detail',
          prefill: { id: app.id, tab: 'decision' },
        });
      }
    });
  }

  const combined = [...dynamicOptions, ...node.options];
  const resolved: ResolvedGuideOption[] = [];

  for (const rawOpt of combined) {
    let opt = rawOpt;
    if (
      ctx.companyCountryCode &&
      (opt.destinationId === 'guarantees_finder' || opt.destinationId === 'guarantees_trade_protection') &&
      !opt.prefill?.country
    ) {
      opt = {
        ...opt,
        prefill: { ...(opt.prefill ?? {}), country: ctx.companyCountryCode },
      };
    }
    if (
      node.id === 'expert_dd_pick' &&
      opt.id === 'exp_dd_pick_docs' &&
      ctx.partnerSubcategory
    ) {
      opt = {
        ...opt,
        prefill: {
          ...(opt.prefill ?? {}),
          category: PARTNER_SPECIALTY_CATEGORY[ctx.partnerSubcategory],
        },
      };
    }

    if (opt.startsFinancingJourney) {
      resolved.push({
        ...opt,
        isPlanned: false,
      });
      continue;
    }

    if (opt.destinationId) {
      const check = validateDestinationForRole(opt.destinationId, ctx.role as RegistryRole);
      if (!check.valid || !check.entry) {
        continue;
      }
      resolved.push({
        ...opt,
        registryEntry: check.entry,
        isPlanned: check.entry.status === 'planned',
      });
    } else if (opt.nextNodeId && GUIDE_NODES[opt.nextNodeId]) {
      resolved.push({
        ...opt,
        isPlanned: false,
      });
    }
  }

  return resolved;
}

export function resolveFirstChoiceLabel(
  firstChoiceId: string | undefined,
  lang: 'en' | 'fr'
): string | undefined {
  if (!firstChoiceId) return undefined;
  if (firstChoiceId === 'financing_journey') {
    return lang === 'fr' ? 'Parcours financement' : 'Financing Journey';
  }
  for (const node of Object.values(GUIDE_NODES)) {
    const match = node.options.find((o) => o.id === firstChoiceId);
    if (match) {
      return lang === 'fr' ? match.label_fr : match.label_en;
    }
  }
  return undefined;
}

export function buildGuideDestinationUrl(
  option: ResolvedGuideOption,
  firstChoiceOptionId: string
): string | null {
  if (!option.registryEntry) return null;
  return buildRouteUrl(option.registryEntry, option.prefill, {
    fromGuide: true,
    guideChoice: firstChoiceOptionId,
  });
}

export function getPlannedAlternativeUrl(
  entry: RouteRegistryEntry,
  role: GuideRole,
  firstChoiceOptionId: string
): { url: string; entry: RouteRegistryEntry } | null {
  if (!entry.plannedAlternativeId) return null;
  const check = validateDestinationForRole(entry.plannedAlternativeId, role as RegistryRole);
  if (!check.valid || !check.entry) {
    const fallback = getRouteEntryById(
      role === 'business'
        ? 'biz_dashboard'
        : role === 'lender'
        ? 'lender_dashboard'
        : role === 'investor'
        ? 'investor_dashboard'
        : 'partner_home'
    );
    if (!fallback) return null;
    return {
      url: buildRouteUrl(fallback, undefined, { fromGuide: true, guideChoice: firstChoiceOptionId }),
      entry: fallback,
    };
  }
  return {
    url: buildRouteUrl(check.entry, undefined, { fromGuide: true, guideChoice: firstChoiceOptionId }),
    entry: check.entry,
  };
}
