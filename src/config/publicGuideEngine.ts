import {
  FINANCING_TAXONOMY_BY_ID,
  getConfiguredProvidersForSolution,
  getTaxonomyFamilyById,
  type FinancingTaxonomyItem,
} from './financingTaxonomy.ts';
import {
  BASELINE_DOCUMENT_RULES,
  resolveDocumentChecklist,
  type DocumentRequirementRule,
} from '../data/documentRequirementsConfig.ts';
import {
  PROVIDERS_SEED,
  SOLUTIONS_BY_ID,
  SUPPORTED_12_COUNTRIES,
  getCountryDisplayName,
  type SolutionId,
} from '../data/solutionsSupportData.ts';
import type { FinancingProduct } from '../types/domain.ts';

export type PublicObjectiveId =
  | 'find-financing'
  | 'understand-financial-health'
  | 'protect-my-business'
  | 'develop-business'
  | 'expand-abroad'
  | 'find-partner-subcontractor'
  | 'buy-sell-value-company'
  | 'find-professional-support';

export type FinancingUseId =
  | 'daily_operating'
  | 'equipment_machinery'
  | 'investment_expansion'
  | 'unpaid_invoices'
  | 'import_export'
  | 'acquire_company'
  | 'order_contract'
  | 'other_financing';

export type PublicGuideAnswers = {
  objective?: PublicObjectiveId;
  countryCode?: string;
  financingUse?: FinancingUseId;
  invoicesIssued?: 'yes_issued' | 'not_yet_order';
  invoicesDueStatus?: 'not_due' | 'overdue' | 'mixed';
  invoiceCollectionPref?: 'factor_collects' | 'in_house_confidential' | 'large_buyer_program';
  operatingDuration?: 'very_short_days' | 'seasonal_months' | 'ongoing_12_24m';
  amountBand?: 'under_50k' | '50k_250k' | '250k_1m' | 'over_1m';
  equipmentType?: 'machinery_new' | 'vehicles_it_new' | 'already_owned';
  equipmentOwnershipPref?: 'own_day_one' | 'preserve_cash_lease' | 'compare_both';
  investmentFocus?: 'real_estate' | 'rd_software_hiring' | 'recurring_growth_capital';
  investmentTimeline?: '1_3_months' | '3_plus_months';
  tradeDirection?: 'import_pay_supplier' | 'export_pre_shipment' | 'export_buyer_credit';
  tradeSecurityNeed?: 'letter_of_credit' | 'cash_advance' | 'compare_trade';
  acquisitionStructure?: 'senior_plus_equity' | 'bridge_valuation_gap';
  acquisitionReadiness?: 'pack_ready' | 'still_preparing';
  orderGapFocus?: 'pay_supplier_upfront' | 'contract_guarantee_bond' | 'multi_month_working_capital';
  otherMechanismFocus?: 'revenue_linked' | 'crowdlending' | 'equity_investors' | 'browse_all';
  healthFocus?: 'quick_calculators' | 'full_diagnostic' | 'business_plan_forecast';
  protectRiskType?: 'customer_nonpayment' | 'loan_guarantee_collateral' | 'contract_bond' | 'collateral_register';
  customerLocation?: 'same_country' | 'abroad' | 'both';
  developFocus?: 'consortium_subcontracting' | 'international_entry' | 'growth_funding_plan';
  expandStage?: 'select_compare_country' | 'export_cover_local_banks' | 'manage_project';
  partnerNeed?: 'find_subcontractor' | 'subcontracting_opps' | 'co_contracting' | 'commercial_partner';
  maIntent?: 'buy_company' | 'sell_company' | 'value_company';
  supportType?: 'accountant_advisor' | 'playbooks_templates' | 'institutions_agencies';
};

export interface PublicGuideUserProfile {
  isAuthenticated: boolean;
  accountType?: 'business' | 'lender' | 'investor' | 'partner' | 'admin';
  companyName?: string;
  companyCountryCode?: string;
  reportingCurrency?: string;
  hasExistingFinancials?: boolean;
  products: FinancingProduct[];
  documentRules: DocumentRequirementRule[];
}

export interface RootObjectiveMeta {
  id: PublicObjectiveId;
  number: string;
  title_en: string;
  title_fr: string;
  description_en: string;
  description_fr: string;
}

export const ROOT_8_OBJECTIVES: RootObjectiveMeta[] = [
  {
    id: 'find-financing',
    number: '01',
    title_en: 'Find financing for my business',
    title_fr: 'Trouver un financement pour mon entreprise',
    description_en: 'Working capital, unpaid invoices, equipment, investment, import/export, orders, or acquisition.',
    description_fr: 'Trésorerie, factures impayées, matériel, investissement, import/export, commandes ou acquisition.',
  },
  {
    id: 'understand-financial-health',
    number: '02',
    title_en: 'Understand and improve my financial situation',
    title_fr: 'Comprendre et améliorer ma situation financière',
    description_en: 'Analyze ratios, liquidity, working capital, break-even thresholds, and business plans.',
    description_fr: 'Analyser vos ratios, liquidités, BFR, seuil de rentabilité et plan d’affaires.',
  },
  {
    id: 'protect-my-business',
    number: '03',
    title_en: 'Protect my business and secure financing',
    title_fr: 'Protéger mon entreprise et sécuriser mes financements',
    description_en: 'Trade credit insurance, public loan guarantees, bank guarantees, and performance bonds.',
    description_fr: 'Assurance-crédit, garanties publiques de prêt, garanties bancaires et cautions.',
  },
  {
    id: 'develop-business',
    number: '04',
    title_en: 'Develop my business and find new opportunities',
    title_fr: 'Développer mon activité et trouver de nouvelles opportunités',
    description_en: 'Commercial growth, strategic expansion planning, consortium contracts, and new markets.',
    description_fr: 'Croissance commerciale, structuration de développement, groupements et nouveaux marchés.',
  },
  {
    id: 'expand-abroad',
    number: '05',
    title_en: 'Expand internationally',
    title_fr: 'Développer mon entreprise à l’international',
    description_en: 'Compare 12 countries on incorporation, tax, local banks, grants, and export agencies.',
    description_fr: 'Comparer 12 pays sur la création, la fiscalité, les banques locales, aides et agences export.',
  },
  {
    id: 'find-partner-subcontractor',
    number: '06',
    title_en: 'Find business partners or subcontractors',
    title_fr: 'Trouver des partenaires commerciaux ou des sous-traitants',
    description_en: 'Subcontracting capacity, co-contracting consortiums, industrial and commercial partners.',
    description_fr: 'Capacités de sous-traitance, groupements en cotraitance et partenaires commerciaux.',
  },
  {
    id: 'buy-sell-value-company',
    number: '07',
    title_en: 'Buy, sell or evaluate a company',
    title_fr: 'Acheter, céder ou évaluer une entreprise',
    description_en: 'Prepare due diligence, indicative valuation framing, acquisition financing, or advisor outreach.',
    description_fr: 'Préparer due diligence, cadrage de valorisation, financement d’acquisition ou conseil.',
  },
  {
    id: 'find-professional-support',
    number: '08',
    title_en: 'Find professional or institutional support',
    title_fr: 'Trouver un accompagnement professionnel ou institutionnel',
    description_en: 'Accountants, financial consultants, SME playbooks, or institutional & banking directories.',
    description_fr: 'Experts-comptables, conseillers financiers, guides pratiques PME ou annuaires institutionnels.',
  },
];

export interface QuestionOptionMeta {
  value: string;
  label_en: string;
  label_fr: string;
  hint_en?: string;
  hint_fr?: string;
}

export interface GuideQuestionStep {
  key: keyof PublicGuideAnswers;
  title_en: string;
  title_fr: string;
  subtitle_en?: string;
  subtitle_fr?: string;
  options: QuestionOptionMeta[];
}

export interface RecommendedSolutionCard {
  id: string;
  name_en: string;
  name_fr: string;
  categoryLabel_en: string;
  categoryLabel_fr: string;
  instrumentNature_en: string;
  instrumentNature_fr: string;
  isNonLoanInstrument?: boolean;
  simpleExplanation_en: string;
  simpleExplanation_fr: string;
  whyFits_en: string[];
  whyFits_fr: string[];
  conditionsToVerify_en: string[];
  conditionsToVerify_fr: string[];
  requiredDocuments_en: string[];
  requiredDocuments_fr: string[];
  typicalDuration_en?: string;
  typicalDuration_fr?: string;
  collateralSummary_en?: string;
  collateralSummary_fr?: string;
  configuredProviders: string[];
  primaryAction: {
    label_en: string;
    label_fr: string;
    to: string;
    status: 'available' | 'prototype' | 'planned';
  };
  secondaryAction?: {
    label_en: string;
    label_fr: string;
    to: string;
    status: 'available' | 'prototype' | 'planned';
  };
  taxonomyId?: string;
}

export interface GuidedAssessmentResult {
  summaryLine_en: string;
  summaryLine_fr: string;
  distinctionNotice_en?: string;
  distinctionNotice_fr?: string;
  solutions: RecommendedSolutionCard[];
  compareLink?: {
    label_en: string;
    label_fr: string;
    to: string;
  };
  compareRows: {
    id: string;
    name_en: string;
    name_fr: string;
    family_en: string;
    family_fr: string;
    duration_en: string;
    duration_fr: string;
    security_en: string;
    security_fr: string;
    keyNote_en: string;
    keyNote_fr: string;
  }[];
}

const COUNTRY_QUESTION_OPTIONS: QuestionOptionMeta[] = [
  ...SUPPORTED_12_COUNTRIES.map((c) => ({
    value: c.code,
    label_en: c.name,
    label_fr: c.nameFr,
  })),
  { value: 'OTHER', label_en: 'Other country / international', label_fr: 'Autre pays / international' },
];

const AMOUNT_OPTIONS: QuestionOptionMeta[] = [
  { value: 'under_50k', label_en: 'Under 50,000', label_fr: 'Moins de 50 000' },
  { value: '50k_250k', label_en: '50,000 to 250,000', label_fr: 'De 50 000 à 250 000' },
  { value: '250k_1m', label_en: '250,000 to 1,000,000', label_fr: 'De 250 000 à 1 000 000' },
  { value: 'over_1m', label_en: 'Over 1,000,000', label_fr: 'Plus de 1 000 000' },
];

export function buildQuestionSequence(
  answers: PublicGuideAnswers,
  profile: PublicGuideUserProfile
): GuideQuestionStep[] {
  const obj = answers.objective;
  if (!obj) return [];

  const needsCountryInBranch = (val?: string) => !profile.companyCountryCode || Boolean(val);
  const steps: GuideQuestionStep[] = [];

  if (obj === 'find-financing') {
    steps.push({
      key: 'financingUse',
      title_en: 'What do you need financing for?',
      title_fr: 'Pour quel besoin recherchez-vous un financement ?',
      subtitle_en: 'Select the operational use so we ask only relevant follow-up questions.',
      subtitle_fr: 'Sélectionnez l’usage concret afin de n’afficher que les questions utiles.',
      options: [
        {
          value: 'daily_operating',
          label_en: 'Cover daily operating expenses',
          label_fr: 'Couvrir des dépenses courantes d’exploitation',
          hint_en: 'Payroll, routine supplier cycles, seasonal inventory, or short cash gaps.',
          hint_fr: 'Salaires, cycles fournisseurs, stocks saisonniers ou décalages de trésorerie.',
        },
        {
          value: 'equipment_machinery',
          label_en: 'Purchase equipment or machinery',
          label_fr: 'Acheter du matériel, des machines ou des véhicules',
          hint_en: 'Industrial machinery, vehicles, IT systems, or releasing cash from owned gear.',
          hint_fr: 'Machines industrielles, véhicules, informatique ou mobilisation d’actifs déjà acquis.',
        },
        {
          value: 'investment_expansion',
          label_en: 'Finance an investment or expansion',
          label_fr: 'Financer un investissement ou une expansion',
          hint_en: 'Buildings, R&D, software, hiring, or scaling recurring commercial operations.',
          hint_fr: 'Locaux, R&D, logiciels, recrutement ou accélération commerciale.',
        },
        {
          value: 'unpaid_invoices',
          label_en: 'Get liquidity from unpaid customer invoices',
          label_fr: 'Obtenir de la trésorerie sur des factures clients impayées',
          hint_en: 'Turn B2B payment terms (30–90+ days) into immediate cash.',
          hint_fr: 'Transformer des délais clients B2B (30 à 90+ jours) en liquidités immédiates.',
        },
        {
          value: 'import_export',
          label_en: 'Finance an import/export operation',
          label_fr: 'Financer une opération d’importation ou d’exportation',
          hint_en: 'Foreign supplier payments, letters of credit, pre-shipment or buyer credit.',
          hint_fr: 'Règlements fournisseurs étrangers, crédits documentaires, préfinancement export.',
        },
        {
          value: 'acquire_company',
          label_en: 'Acquire a company',
          label_fr: 'Acquérir / reprendre une entreprise',
          hint_en: 'Share or business-asset purchase combined with buyer equity.',
          hint_fr: 'Rachat de titres ou fonds de commerce avec apport en fonds propres.',
        },
        {
          value: 'order_contract',
          label_en: 'Finance an order or contract',
          label_fr: 'Financer une commande ou un contrat spécifique',
          hint_en: 'Upfront supplier costs on confirmed orders or contract guarantees.',
          hint_fr: 'Achats fournisseurs sur commande ferme ou cautions exigées par un donneur d’ordre.',
        },
        {
          value: 'other_financing',
          label_en: 'Other financing need',
          label_fr: 'Autre besoin de financement',
          hint_en: 'Revenue-based financing, crowdlending, equity investors, or full 26-mechanism catalogue.',
          hint_fr: 'Financement basé sur les revenus, participatif, fonds propres ou catalogue complet.',
        },
      ],
    });

    const use = answers.financingUse;
    if (use === 'unpaid_invoices') {
      steps.push({
        key: 'invoicesIssued',
        title_en: 'Have you already issued the customer invoices?',
        title_fr: 'Avez-vous déjà émis les factures clients correspondantes ?',
        subtitle_en: 'Invoice financing and factoring require completed delivery or service milestones.',
        subtitle_fr: 'L’affacturage et l’escompte supposent des factures émises sur prestations réalisées.',
        options: [
          {
            value: 'yes_issued',
            label_en: 'Yes, invoices are already issued to B2B or public buyers',
            label_fr: 'Oui, les factures sont déjà émises envers des clients B2B ou publics',
          },
          {
            value: 'not_yet_order',
            label_en: 'Not yet — I have a confirmed order or contract to fulfill first',
            label_fr: 'Pas encore — j’ai d’abord une commande ferme ou un marché à exécuter',
          },
        ],
      });

      if (answers.invoicesIssued === 'yes_issued') {
        steps.push({
          key: 'invoicesDueStatus',
          title_en: 'Are these invoices not yet due or already past due?',
          title_fr: 'Ces factures sont-elles à échéance (non échues) ou déjà échues ?',
          options: [
            {
              value: 'not_due',
              label_en: 'Not yet due (standard 30 to 90+ day payment terms)',
              label_fr: 'Non échues (délai contractuel de 30 à 90+ jours)',
            },
            {
              value: 'overdue',
              label_en: 'Already past due / late customer payment',
              label_fr: 'Déjà échues / retard de paiement client',
            },
            {
              value: 'mixed',
              label_en: 'Mixed — mostly active invoices with some delays',
              label_fr: 'Mixte — majoritairement non échues avec quelques retards',
            },
          ],
        });

        if (answers.invoicesDueStatus === 'not_due' || answers.invoicesDueStatus === 'mixed') {
          steps.push({
            key: 'invoiceCollectionPref',
            title_en: 'Do you want to outsource customer collection or keep it in-house?',
            title_fr: 'Souhaitez-vous déléguer le recouvrement ou le conserver en interne ?',
            options: [
              {
                value: 'factor_collects',
                label_en: 'Get cash early and let the financier manage collection (Factoring)',
                label_fr: 'Obtenir la trésorerie et confier le recouvrement au financeur (Affacturage)',
              },
              {
                value: 'in_house_confidential',
                label_en: 'Keep customer relationship & collection confidential in-house',
                label_fr: 'Garder la relation client et la relance en interne (confidentiel)',
              },
              {
                value: 'large_buyer_program',
                label_en: 'I supply a large corporate/public buyer with an early-payment programme',
                label_fr: 'Je fournis un grand donneur d’ordre doté d’un programme de paiement anticipé',
              },
            ],
          });
        }
      }
    } else if (use === 'daily_operating') {
      steps.push({
        key: 'operatingDuration',
        title_en: 'How long is this working capital need expected to last?',
        title_fr: 'Quelle est la durée estimée de ce besoin de trésorerie ?',
        options: [
          {
            value: 'very_short_days',
            label_en: 'A few days to a couple of weeks (payroll / VAT timing)',
            label_fr: 'Quelques jours à deux semaines (salaires, TVA, fins de mois)',
          },
          {
            value: 'seasonal_months',
            label_en: '3 to 9 months ahead of a seasonal sales peak',
            label_fr: '3 à 9 mois avant un pic d’activité saisonnier',
          },
          {
            value: 'ongoing_12_24m',
            label_en: 'Ongoing 6 to 24 months revolving working capital buffer',
            label_fr: 'Besoin récurrent sur 6 à 24 mois (ligne de fonds de roulement)',
          },
        ],
      });
      steps.push({
        key: 'amountBand',
        title_en: 'What approximate financing amount are you considering?',
        title_fr: 'Quel montant approximatif envisagez-vous ?',
        options: AMOUNT_OPTIONS,
      });
    } else if (use === 'equipment_machinery') {
      steps.push({
        key: 'equipmentType',
        title_en: 'What equipment are you financing, and is it a new purchase or existing asset?',
        title_fr: 'Quel actif financez-vous et s’agit-il d’un nouvel achat ou d’un bien existant ?',
        options: [
          {
            value: 'machinery_new',
            label_en: 'New or used production machinery / specialized equipment purchase',
            label_fr: 'Achat de machines industrielles ou équipements spécialisés',
          },
          {
            value: 'vehicles_it_new',
            label_en: 'Commercial vehicles, transport, or IT equipment fleet',
            label_fr: 'Véhicules utilitaires, transport ou parc informatique',
          },
          {
            value: 'already_owned',
            label_en: 'Release cash from machinery we already own (Sale-and-leaseback)',
            label_fr: 'Dégager de la trésorerie sur des machines déjà détenues (Cession-bail)',
          },
        ],
      });

      if (answers.equipmentType && answers.equipmentType !== 'already_owned') {
        steps.push({
          key: 'equipmentOwnershipPref',
          title_en: 'Do you prefer owning the asset immediately or preserving cash via leasing?',
          title_fr: 'Préférez-vous la propriété immédiate ou préserver votre trésorerie par crédit-bail ?',
          options: [
            {
              value: 'own_day_one',
              label_en: 'Own the equipment from day one (Equipment loan)',
              label_fr: 'Être propriétaire dès le premier jour (Prêt équipement)',
            },
            {
              value: 'preserve_cash_lease',
              label_en: 'Preserve cash / up to 100% financing (Leasing or long-term rental)',
              label_fr: 'Préserver la trésorerie / financement intégral (Crédit-bail ou LLD)',
            },
            {
              value: 'compare_both',
              label_en: 'Not sure — show both loan and leasing side-by-side',
              label_fr: 'Comparer prêt d’équipement et crédit-bail côte à côte',
            },
          ],
        });
      }
      steps.push({
        key: 'amountBand',
        title_en: 'What is the approximate equipment budget?',
        title_fr: 'Quel est le budget approximatif de l’équipement ?',
        options: AMOUNT_OPTIONS,
      });
    } else if (use === 'investment_expansion') {
      steps.push({
        key: 'investmentFocus',
        title_en: 'What is the main component of your investment or expansion project?',
        title_fr: 'Quel est l’objet principal de votre projet d’investissement ou d’expansion ?',
        options: [
          {
            value: 'real_estate',
            label_en: 'Commercial real estate, workshops, warehouses, or offices',
            label_fr: 'Immobilier professionnel, entrepôts, ateliers ou bureaux',
          },
          {
            value: 'rd_software_hiring',
            label_en: 'R&D, software, intellectual property, or commercial team expansion',
            label_fr: 'R&D, logiciels, brevets, ou recrutement et déploiement commercial',
          },
          {
            value: 'recurring_growth_capital',
            label_en: 'Rapid scale-up with recurring revenues or equity/non-bank capital',
            label_fr: 'Forte croissance sur revenus récurrents ou recherche de capitaux propres / non bancaires',
          },
        ],
      });
      steps.push({
        key: 'investmentTimeline',
        title_en: 'When do you need the funds in place?',
        title_fr: 'Dans quel délai souhaitez-vous mobiliser les fonds ?',
        options: [
          { value: '1_3_months', label_en: 'Within 1 to 3 months', label_fr: 'Sous 1 à 3 mois' },
          { value: '3_plus_months', label_en: '3 months or more (structured project)', label_fr: '3 mois et plus (projet structuré)' },
        ],
      });
      steps.push({
        key: 'amountBand',
        title_en: 'What approximate project size are you planning?',
        title_fr: 'Quel ordre de grandeur envisagez-vous ?',
        options: AMOUNT_OPTIONS,
      });
    } else if (use === 'import_export') {
      steps.push({
        key: 'tradeDirection',
        title_en: 'Which cross-border trade operation are you financing?',
        title_fr: 'Quelle opération commerciale internationale souhaitez-vous financer ?',
        options: [
          {
            value: 'import_pay_supplier',
            label_en: 'Paying a foreign supplier to import goods or raw materials',
            label_fr: 'Régler un fournisseur étranger pour importer biens ou matières premières',
          },
          {
            value: 'export_pre_shipment',
            label_en: 'Funding production & working capital for a confirmed export order',
            label_fr: 'Préfinancer la fabrication et les coûts d’une commande export',
          },
          {
            value: 'export_buyer_credit',
            label_en: 'Offering multi-year deferred payment on capital equipment exports',
            label_fr: 'Accorder un crédit long terme à un acheteur étranger (biens d’équipement)',
          },
        ],
      });
      steps.push({
        key: 'tradeSecurityNeed',
        title_en: 'Do your trade partners require documentary bank commitments (Letter of Credit)?',
        title_fr: 'Vos partenaires exigent-ils un crédit documentaire (Lettre de crédit) ?',
        options: [
          {
            value: 'letter_of_credit',
            label_en: 'Yes, documentary security / Letter of Credit is needed',
            label_fr: 'Oui, une sécurisation par lettre de crédit est demandée',
          },
          {
            value: 'cash_advance',
            label_en: 'No, I primarily need working cash before settlement',
            label_fr: 'Non, j’ai avant tout besoin d’une avance de trésorerie',
          },
          {
            value: 'compare_trade',
            label_en: 'Not sure — show both cash and documentary trade tools',
            label_fr: 'Voir à la fois financement de trésorerie et crédit documentaire',
          },
        ],
      });
    } else if (use === 'acquire_company') {
      steps.push({
        key: 'acquisitionStructure',
        title_en: 'How are you approaching the acquisition financing structure?',
        title_fr: 'Comment envisagez-vous la structure financière de la reprise ?',
        options: [
          {
            value: 'senior_plus_equity',
            label_en: 'Senior bank acquisition loan alongside buyer equity',
            label_fr: 'Dette senior bancaire de reprise complétée par un apport',
          },
          {
            value: 'bridge_valuation_gap',
            label_en: 'Need subordinated / quasi-equity or investor capital to bridge gap',
            label_fr: 'Besoin de prêt subordonné ou investisseurs en capital pour boucler le tour',
          },
        ],
      });
      steps.push({
        key: 'acquisitionReadiness',
        title_en: 'Where are you in preparing target financials & due diligence?',
        title_fr: 'Où en êtes-vous dans l’analyse financière et la due diligence de la cible ?',
        options: [
          {
            value: 'pack_ready',
            label_en: 'Target accounts & valuation memorandum are ready',
            label_fr: 'Les états financiers cible et éléments d’évaluation sont prêts',
          },
          {
            value: 'still_preparing',
            label_en: 'Still organizing due diligence checklists and financial framing',
            label_fr: 'Je prépare encore les vérifications et le cadrage financier',
          },
        ],
      });
    } else if (use === 'order_contract') {
      steps.push({
        key: 'orderGapFocus',
        title_en: 'Where is the main bottleneck on this customer order or contract?',
        title_fr: 'Où se situe le besoin principal pour ce contrat ou cette commande ?',
        options: [
          {
            value: 'pay_supplier_upfront',
            label_en: 'Paying suppliers upfront before we deliver & invoice the end buyer',
            label_fr: 'Payer mes fournisseurs avant de pouvoir facturer le client final',
          },
          {
            value: 'contract_guarantee_bond',
            label_en: 'Buyer demands a bid, advance-payment, or performance bond',
            label_fr: 'Le donneur d’ordre exige une caution de soumission ou de bonne exécution',
          },
          {
            value: 'multi_month_working_capital',
            label_en: 'Funding salaries, stock, and subcontractors over contract execution',
            label_fr: 'Financer salaires, stocks et sous-traitants pendant le chantier/contrat',
          },
        ],
      });
    } else if (use === 'other_financing') {
      steps.push({
        key: 'otherMechanismFocus',
        title_en: 'Which alternative or equity-linked option interests you most?',
        title_fr: 'Quelle piste alternative ou en fonds propres souhaitez-vous explorer ?',
        options: [
          {
            value: 'revenue_linked',
            label_en: 'Non-dilutive advance repaid as a percentage of monthly revenue',
            label_fr: 'Avance non dilutive remboursée en part du chiffre d’affaires mensuel',
          },
          {
            value: 'crowdlending',
            label_en: 'Participatory crowdfunding or crowdlending platforms',
            label_fr: 'Financement participatif (crowdlending ou capital participatif)',
          },
          {
            value: 'equity_investors',
            label_en: 'Equity or quasi-equity capital partners',
            label_fr: 'Ouverture du capital ou quasi-fonds propres',
          },
          {
            value: 'browse_all',
            label_en: 'Browse all 26 mechanisms across 6 financing families',
            label_fr: 'Parcourir l’ensemble des 26 mécanismes en 6 familles',
          },
        ],
      });
    }

    if (use && use !== 'other_financing' && needsCountryInBranch(answers.countryCode)) {
      steps.push({
        key: 'countryCode',
        title_en: 'In which country is your company registered?',
        title_fr: 'Dans quel pays votre entreprise est-elle immatriculée ?',
        subtitle_en: 'Country helps filter local mechanisms (such as French Dailly) and document requirements.',
        subtitle_fr: 'Le pays permet d’adapter les mécanismes locaux et les pièces justificatives.',
        options: COUNTRY_QUESTION_OPTIONS,
      });
    }
  } else if (obj === 'understand-financial-health') {
    steps.push({
      key: 'healthFocus',
      title_en: 'What aspect of your financial situation would you like to review?',
      title_fr: 'Quel volet de votre situation financière souhaitez-vous examiner ?',
      options: [
        {
          value: 'quick_calculators',
          label_en: 'Run quick calculations (Working capital, loan capacity, break-even, ROI)',
          label_fr: 'Calculs rapides (BFR, capacité d’emprunt, seuil de rentabilité, ROI)',
        },
        {
          value: 'full_diagnostic',
          label_en: 'Analyze multi-year Balance Sheet, Income Statement & bank readiness',
          label_fr: 'Analyser mes bilans pluriannuels et ma capacité d’endettement',
        },
        {
          value: 'business_plan_forecast',
          label_en: 'Structure a 10-part Business Plan & 5-year financial forecast',
          label_fr: 'Structurer un Business Plan et un prévisionnel financier à 5 ans',
        },
      ],
    });
  } else if (obj === 'protect-my-business') {
    steps.push({
      key: 'protectRiskType',
      title_en: 'Which risk or guarantee requirement are you addressing?',
      title_fr: 'Quel risque ou quelle exigence de garantie souhaitez-vous couvrir ?',
      subtitle_en: 'Insurance, credit guarantees, and contract bonds each play a distinct role.',
      subtitle_fr: 'Assurance-crédit, garantie de crédit et caution répondent à des usages distincts.',
      options: [
        {
          value: 'customer_nonpayment',
          label_en: 'Protect against B2B customers not paying their invoices',
          label_fr: 'Protéger l’entreprise contre le non-paiement de clients professionnels',
        },
        {
          value: 'loan_guarantee_collateral',
          label_en: 'Back a bank loan request where collateral is insufficient',
          label_fr: 'Renforcer un dossier de prêt bancaire manquant de garanties matérielles',
        },
        {
          value: 'contract_bond',
          label_en: 'Provide a bid, advance-payment, or performance bond for a client contract',
          label_fr: 'Fournir une caution de soumission ou de bonne exécution pour un marché',
        },
        {
          value: 'collateral_register',
          label_en: 'Inventory & organize business assets pledged as loan collateral',
          label_fr: 'Inventorier et organiser les sûretés (collatéral) de l’entreprise',
        },
      ],
    });

    if (answers.protectRiskType === 'customer_nonpayment') {
      steps.push({
        key: 'customerLocation',
        title_en: 'Where are the customers you want to protect located?',
        title_fr: 'Où sont situés les clients que vous souhaitez couvrir ?',
        options: [
          { value: 'same_country', label_en: 'In my home country only', label_fr: 'Dans mon pays uniquement' },
          { value: 'abroad', label_en: 'Abroad (export customers)', label_fr: 'À l’étranger (clients export)' },
          { value: 'both', label_en: 'Both domestic and export', label_fr: 'Domestiques et export' },
        ],
      });
    }

    if (answers.protectRiskType && needsCountryInBranch(answers.countryCode)) {
      steps.push({
        key: 'countryCode',
        title_en: 'Which country applies to your company or guarantee programme?',
        title_fr: 'Quel pays concerne votre entreprise ou dispositif ?',
        options: COUNTRY_QUESTION_OPTIONS,
      });
    }
  } else if (obj === 'develop-business') {
    steps.push({
      key: 'developFocus',
      title_en: 'Which growth lever is your main priority right now?',
      title_fr: 'Quel levier de développement est prioritaire pour vous aujourd’hui ?',
      options: [
        {
          value: 'consortium_subcontracting',
          label_en: 'Win larger contracts through consortiums or subcontracting',
          label_fr: 'Remporter des marchés plus importants via la cotraitance ou sous-traitance',
        },
        {
          value: 'international_entry',
          label_en: 'Enter new international markets and compare jurisdictions',
          label_fr: 'Ouvrir de nouveaux marchés à l’international',
        },
        {
          value: 'growth_funding_plan',
          label_en: 'Structure a growth roadmap & fund commercial expansion or R&D',
          label_fr: 'Structurer un plan de croissance et financer le développement commercial',
        },
      ],
    });
  } else if (obj === 'expand-abroad') {
    steps.push({
      key: 'expandStage',
      title_en: 'What stage of international expansion are you focusing on?',
      title_fr: 'À quelle étape de votre développement international vous situez-vous ?',
      options: [
        {
          value: 'select_compare_country',
          label_en: 'Compare target countries (taxation, company law, industries, grants)',
          label_fr: 'Comparer les pays cibles (fiscalité, droit des sociétés, filières, aides)',
        },
        {
          value: 'export_cover_local_banks',
          label_en: 'Identify local banks, export credit agencies, and public support',
          label_fr: 'Identifier banques locales, agences export et garanties publiques',
        },
        {
          value: 'manage_project',
          label_en: 'Organize an active cross-border investment project',
          label_fr: 'Organiser un projet d’implantation ou d’investissement concret',
        },
      ],
    });
  } else if (obj === 'find-partner-subcontractor') {
    steps.push({
      key: 'partnerNeed',
      title_en: 'What type of operational collaboration are you looking for?',
      title_fr: 'Quel type de coopération opérationnelle recherchez-vous ?',
      options: [
        {
          value: 'find_subcontractor',
          label_en: 'Find a specialized subcontractor to deliver part of a contract',
          label_fr: 'Trouver un sous-traitant spécialisé pour exécuter une partie d’un marché',
        },
        {
          value: 'subcontracting_opps',
          label_en: 'Offer my company’s capacity on open subcontracting projects',
          label_fr: 'Proposer les capacités de mon entreprise en sous-traitance',
        },
        {
          value: 'co_contracting',
          label_en: 'Join or form a co-contracting consortium for joint tenders',
          label_fr: 'Rejoindre ou former un groupement de cotraitance pour répondre ensemble',
        },
        {
          value: 'commercial_partner',
          label_en: 'Find a commercial, distribution, or industrial partner',
          label_fr: 'Trouver un partenaire commercial, de distribution ou industriel',
        },
      ],
    });
  } else if (obj === 'buy-sell-value-company') {
    steps.push({
      key: 'maIntent',
      title_en: 'Which transaction objective applies to you?',
      title_fr: 'Quel est votre objectif sur cette opération d’entreprise ?',
      options: [
        {
          value: 'buy_company',
          label_en: 'Buy an existing company or business unit',
          label_fr: 'Acheter / reprendre une entreprise ou branche d’activité',
        },
        {
          value: 'sell_company',
          label_en: 'Prepare to sell or transfer my company',
          label_fr: 'Préparer la cession ou transmission de mon entreprise',
        },
        {
          value: 'value_company',
          label_en: 'Frame an indicative company valuation & due diligence pack',
          label_fr: 'Cadrer une estimation de valorisation et préparer la due diligence',
        },
      ],
    });
  } else if (obj === 'find-professional-support') {
    steps.push({
      key: 'supportType',
      title_en: 'What type of support would help you most?',
      title_fr: 'Quel type d’accompagnement correspond le mieux à votre besoin ?',
      options: [
        {
          value: 'accountant_advisor',
          label_en: 'Accountants, financial advisors, or strategy consultants',
          label_fr: 'Experts-comptables, conseillers financiers ou consultants stratégie',
        },
        {
          value: 'playbooks_templates',
          label_en: 'Free SME guides, financial education & Business Plan blueprint',
          label_fr: 'Guides pratiques gratuits, éducation financière & trame Business Plan',
        },
        {
          value: 'institutions_agencies',
          label_en: 'Participating banks, guarantee funds & export credit agencies',
          label_fr: 'Banques partenaires, organismes de garantie et agences export',
        },
      ],
    });
  }

  return steps;
}

function translateChecklistLabelFr(label: string): string {
  const map: Record<string, string> = {
    'Commercial registry extract & beneficial ownership / KYC':
      'Extrait du registre du commerce & bénéficiaires effectifs (KYC)',
    'Last 2–3 years Financial Statements (Balance Sheet, P&L, Cash Flow)':
      'États financiers des 2 à 3 derniers exercices (Bilan, Compte de résultat)',
    'Existing Debt & Commitments Schedule': 'État de l’endettement et engagements en cours',
    'Recent 6-month Corporate Bank Statements': 'Relevés bancaires professionnels des 6 derniers mois',
    'Sources & Uses schedule and repayment plan': 'Plan de financement (emplois / ressources) et échéancier',
    'Collateral ownership & valuation evidence (if secured)': 'Justificatifs de propriété ou évaluation des sûretés',
    'Vendor pro-forma invoice / asset technical specification': 'Facture pro-forma fournisseur / fiche technique du matériel',
    'Asset appraisal or residual value confirmation': 'Évaluation ou valeur résiduelle de l’actif',
    'Equipment property / all-risk insurance binder': 'Attestation d’assurance bris de machine / tous risques',
    'Supplier equipment quote & delivery timeline': 'Devis fournisseur et délai de livraison',
    'Asset insurance quote': 'Devis d’assurance du matériel',
    'Receivables aging ledger & top customer concentration schedule':
      'Balance âgée clients et répartition des principaux débiteurs',
    'Sample customer contracts / disputed invoice log': 'Exemples de contrats clients et suivi des litiges éventuels',
    'Trade credit insurance policy (if receivables insured)': 'Police d’assurance-crédit (si créances assurées)',
    'Open B2B customer invoices & debtor list': 'Factures B2B ouvertes et liste des acheteurs',
    'Standard commercial terms & delivery confirmations': 'Conditions générales de vente et bons de livraison signés',
    '12-month cash flow forecast & working capital schedule': 'Prévisionnel de trésorerie à 12 mois et calcul du BFR',
    'Multi-year Business Plan & 5-year projections': 'Business Plan pluriannuel et prévisions à 5 ans',
    'Shareholder agreement, cap table & IP ownership pack': 'Pacte d’associés, table de capitalisation et droits PI',
    'Independent valuation memo (if completed)': 'Note d’évaluation indépendante (si réalisée)',
    'Property purchase deed / preliminary sale agreement or building plans':
      'Compromis de vente, titre de propriété ou plans de construction',
    'Independent real estate appraisal / market valuation report': 'Expertise immobilière / valeur vénale indépendante',
    'Multi-year Business Plan & debt service coverage projection': 'Business plan et capacité de remboursement prévisionnelle',
    'Building property insurance quote': 'Devis d’assurance multirisque immeuble',
    'Monthly recurring / contracted revenue schedule (12–24 months)':
      'Tableau des revenus récurrents ou contractualisés (12–24 mois)',
  };
  return map[label] ?? label;
}

function buildTaxonomyCard(
  taxonomyId: string,
  profile: PublicGuideUserProfile,
  countryCode: string | undefined,
  why_en: string[],
  why_fr: string[],
  extraConditions_en: string[] = [],
  extraConditions_fr: string[] = [],
  overrideAction?: RecommendedSolutionCard['primaryAction']
): RecommendedSolutionCard | null {
  const item: FinancingTaxonomyItem | undefined = FINANCING_TAXONOMY_BY_ID[taxonomyId];
  if (!item) return null;
  const family = getTaxonomyFamilyById(item.familyId);
  const effectiveCountry = countryCode || profile.companyCountryCode || 'ALL';

  const checklist = resolveDocumentChecklist({
    rules: profile.documentRules.length > 0 ? profile.documentRules : BASELINE_DOCUMENT_RULES,
    documents: [],
    financingType: item.mappedFinancingType,
    countryCode: effectiveCountry === 'OTHER' ? 'ALL' : effectiveCountry,
  });

  const configured = getConfiguredProvidersForSolution(
    item.id,
    profile.products,
    effectiveCountry === 'OTHER' || effectiveCountry === 'ALL' ? undefined : effectiveCountry
  );

  const docsEn = checklist.rows.slice(0, 5).map((r) =>
    r.item.required ? `${r.item.label} (Required)` : `${r.item.label} (Optional)`
  );
  const docsFr = checklist.rows.slice(0, 5).map((r) => {
    const label = translateChecklistLabelFr(r.item.label);
    return r.item.required ? `${label} (Requis)` : `${label} (Optionnel)`;
  });

  const defaultPrimaryAction: RecommendedSolutionCard['primaryAction'] = profile.isAuthenticated
    ? {
        label_en: 'Prepare a request for this solution',
        label_fr: 'Préparer une demande pour cette solution',
        to: `/business/financing-requests?wizard=open&taxonomyId=${encodeURIComponent(item.id)}${
          effectiveCountry && effectiveCountry !== 'ALL' && effectiveCountry !== 'OTHER'
            ? `&country=${encodeURIComponent(effectiveCountry)}`
            : ''
        }`,
        status: 'available',
      }
    : {
        label_en: 'Explore financing products & prepare dossier',
        label_fr: 'Voir le détail & préparer votre dossier',
        to: `/financing-solutions?mechanism=${encodeURIComponent(item.id)}`,
        status: 'available',
      };

  const secondaryAction: RecommendedSolutionCard['secondaryAction'] = profile.isAuthenticated
    ? {
        label_en: 'View mechanism sheet & institutions',
        label_fr: 'Voir la fiche détaillée & établissements',
        to: `/business/financing/solutions/${encodeURIComponent(item.id)}`,
        status: 'available',
      }
    : {
        label_en: 'Create account to apply to banks',
        label_fr: 'Créer un compte pour solliciter les banques',
        to: `/auth/sign-up?type=business&taxonomyId=${encodeURIComponent(item.id)}`,
        status: 'available',
      };

  return {
    id: item.id,
    taxonomyId: item.id,
    name_en: item.name_en,
    name_fr: item.name_fr,
    categoryLabel_en: `${family.code} · ${family.name_en}`,
    categoryLabel_fr: `${family.code.replace('Family', 'Famille')} · ${family.name_fr}`,
    instrumentNature_en: item.nature,
    instrumentNature_fr: item.nature_fr,
    simpleExplanation_en: item.plainExplanation_en,
    simpleExplanation_fr: item.plainExplanation_fr,
    whyFits_en: why_en,
    whyFits_fr: why_fr,
    conditionsToVerify_en: [...extraConditions_en, ...item.typicalConsiderations_en],
    conditionsToVerify_fr: [...extraConditions_fr, ...item.typicalConsiderations_fr],
    requiredDocuments_en: docsEn,
    requiredDocuments_fr: docsFr,
    typicalDuration_en: item.duration_en,
    typicalDuration_fr: item.duration_fr,
    collateralSummary_en: item.requiresCollateralSection
      ? 'Asset pledge, security, or guarantee may be requested by the institution'
      : 'Often unsecured or backed by assigned invoices / contract cash flows',
    collateralSummary_fr: item.requiresCollateralSection
      ? 'Sûreté réelle, nantissement ou garantie souvent demandée par l’établissement'
      : 'Généralement adossé aux créances / flux du contrat ou sans sûreté immobilière',
    configuredProviders: configured.map((p) => `${p.lenderName} — ${p.name}`),
    primaryAction: overrideAction ?? defaultPrimaryAction,
    secondaryAction,
  };
}

function buildPublicSolutionCard(
  solutionId: SolutionId,
  why_en: string[],
  why_fr: string[],
  countryCode: string | undefined,
  extraDocs?: { en: string[]; fr: string[] },
  primaryTo?: string
): RecommendedSolutionCard {
  const sol = SOLUTIONS_BY_ID[solutionId];
  const isInsurance = sol.category === 'insurance';
  const isGuaranteeOrBond = sol.category === 'guarantee' || sol.category === 'bond';

  const matchingProviders = PROVIDERS_SEED.filter((p) => {
    const matchCountry =
      !countryCode ||
      countryCode === 'OTHER' ||
      countryCode === 'ALL' ||
      p.country === countryCode.toUpperCase() ||
      p.country === 'GLOBAL';
    if (!matchCountry) return false;
    return p.products.some((prod) => prod.categories.includes(sol.category));
  })
    .slice(0, 4)
    .map((p) => `${p.name} (${getCountryDisplayName(p.country, 'en')})`);

  const docsEn = extraDocs?.en ??
    (isInsurance
      ? [
          'List of key B2B buyers & annual credit turnover',
          'Standard customer payment terms (30–90+ days)',
          'Historical bad-debt / overdue receivables summary',
        ]
      : [
          'Latest financial statements & business plan summary',
          'Underlying loan purpose or tender/contract specification',
          'Company registration extract',
        ]);

  const docsFr = extraDocs?.fr ??
    (isInsurance
      ? [
          'Liste des principaux acheteurs B2B et chiffre d’affaires à terme',
          'Conditions de paiement habituelles (30 à 90+ jours)',
          'Historique des impayés ou retards clients',
        ]
      : [
          'Derniers états financiers et synthèse du projet',
          'Objet du prêt ou cahier des charges du marché à garantir',
          'Extrait d’immatriculation (Kbis / Registre du commerce)',
        ]);

  return {
    id: sol.id,
    name_en: sol.name,
    name_fr: sol.nameFr,
    categoryLabel_en: isInsurance
      ? 'Credit Protection · Insurance (Not financing)'
      : 'Risk Mitigation · Guarantee / Bond (Not a loan)',
    categoryLabel_fr: isInsurance
      ? 'Protection · Assurance (Pas un prêt)'
      : 'Couverture de risque · Garantie / Caution (Pas un prêt)',
    instrumentNature_en: isInsurance ? 'Insurance policy' : 'Guarantee / Bond',
    instrumentNature_fr: isInsurance ? 'Police d’assurance' : 'Garantie / Caution',
    isNonLoanInstrument: isInsurance || isGuaranteeOrBond,
    simpleExplanation_en: sol.shortDefinition,
    simpleExplanation_fr: sol.shortDefinitionFr,
    whyFits_en: why_en,
    whyFits_fr: why_fr,
    conditionsToVerify_en: sol.whatToKnow,
    conditionsToVerify_fr: sol.whatToKnowFr,
    requiredDocuments_en: docsEn,
    requiredDocuments_fr: docsFr,
    typicalDuration_en: isInsurance ? 'Annual policy / rolling buyer credit limits' : 'Aligned with underlying loan or contract',
    typicalDuration_fr: isInsurance ? 'Police annuelle avec limites par acheteur' : 'Calée sur la durée du prêt ou du marché',
    collateralSummary_en: isInsurance
      ? 'Indemnifies covered customer default; does not disburse upfront working cash'
      : 'Shares risk with the lender or beneficiary; borrower remains legally obligated',
    collateralSummary_fr: isInsurance
      ? 'Indemnise en cas d’impayé couvert ; ne verse pas d’avance de trésorerie'
      : 'Partage le risque avec la banque ou le client ; l’entreprise reste engagée',
    configuredProviders: matchingProviders,
    primaryAction: {
      label_en: isInsurance ? 'Explore insurer & ECA directory' : 'Explore guarantee programmes',
      label_fr: isInsurance ? 'Voir l’annuaire assureurs & ECA' : 'Voir les programmes de garantie',
      to:
        primaryTo ??
        (isInsurance
          ? `/providers${countryCode && countryCode !== 'OTHER' ? `?country=${countryCode}` : ''}`
          : sol.id === 'credit-guarantee' || sol.id === 'export-guarantee'
          ? `/guarantees/countries${countryCode && countryCode !== 'OTHER' ? `/${countryCode}` : ''}`
          : `/solutions/${sol.id}`),
      status: 'available',
    },
    secondaryAction: {
      label_en: 'Read plain-language guide',
      label_fr: 'Lire la fiche explicative',
      to: `/solutions/${sol.id}`,
      status: 'available',
    },
  };
}

export function evaluateGuidedAssessment(
  answers: PublicGuideAnswers,
  profile: PublicGuideUserProfile
): GuidedAssessmentResult {
  const effectiveCountry = answers.countryCode || profile.companyCountryCode;
  const obj = answers.objective;
  const cards: RecommendedSolutionCard[] = [];
  let distinctionNotice_en: string | undefined;
  let distinctionNotice_fr: string | undefined;
  let summaryLine_en = 'Recommendations calibrated from your selected objective and constraints.';
  let summaryLine_fr = 'Recommandations calibrées selon votre objectif et vos réponses combinées.';

  if (obj === 'find-financing') {
    const use = answers.financingUse;

    if (use === 'unpaid_invoices') {
      if (answers.invoicesIssued === 'not_yet_order') {
        summaryLine_en =
          'Because invoices have not yet been issued, traditional factoring does not apply yet — focus on pre-delivery order financing first.';
        summaryLine_fr =
          'Comme les factures ne sont pas encore émises, l’affacturage ne s’applique pas encore : privilégiez un financement sur commande.';
        [
          buildTaxonomyCard(
            'purchase-order-financing',
            profile,
            effectiveCountry,
            [
              'You have a confirmed customer order but have not issued final invoices yet.',
              'Bridges supplier & production outflows until delivery enables invoicing.',
            ],
            [
              'Vous disposez d’une commande ferme mais n’avez pas encore facturé le client.',
              'Finance l’exécution et les fournisseurs jusqu’à l’émission de la facture.',
            ]
          ),
          buildTaxonomyCard(
            'revolving-credit-line',
            profile,
            effectiveCountry,
            ['Provides flexible working capital during order fulfillment before invoicing.'],
            ['Apporte une trésorerie souple pendant la fabrication avant facturation.']
          ),
          buildTaxonomyCard(
            'factoring',
            profile,
            effectiveCountry,
            ['Once you deliver and issue the invoice, factoring can repay the order advance.'],
            ['Une fois la livraison effectuée et facturée, l’affacturage peut prendre le relais.']
          ),
        ].forEach((c) => c && cards.push(c));
      } else if (answers.invoicesDueStatus === 'overdue') {
        summaryLine_en =
          'Factoring and invoice discounting normally advance only against non-overdue, undisputed invoices. Explore working-capital lines now and credit insurance for upcoming sales.';
        summaryLine_fr =
          'L’affacturage et l’escompte excluent généralement les factures déjà échues ou en retard. Privilégiez une ligne de trésorerie pour absorber ce décalage et protégez vos ventes futures.';
        distinctionNotice_en =
          'Important distinction: Trade credit insurance is an insurance policy protecting future invoices — it does not lend cash for already overdue debts.';
        distinctionNotice_fr =
          'Distinction importante : l’assurance-crédit est une assurance préventive sur vos ventes futures — elle ne finance pas une créance déjà échue.';

        const lineCard = buildTaxonomyCard(
          'revolving-credit-line',
          profile,
          effectiveCountry,
          [
            'Invoices are already past due, making standard receivables advances difficult.',
            'A revolving bank line or overdraft absorbs immediate cash pressure while you recover receivables.',
          ],
          [
            'Vos factures sont déjà échues, ce qui limite la cession de créances classique.',
            'Une ligne de crédit ou un découvert absorbe le besoin de trésorerie pendant le recouvrement.',
          ]
        );
        const overdraftCard = buildTaxonomyCard(
          'authorized-overdraft',
          profile,
          effectiveCountry,
          ['Rapid short-term buffer for urgent payroll or supplier payments while awaiting collection.'],
          ['Souplesse immédiate de compte courant en attendant les encaissements en retard.']
        );
        const tciCard = buildPublicSolutionCard(
          'trade-credit-insurance',
          ['Protects upcoming B2B sales against future late payment or customer insolvency.'],
          ['Protège vos prochaines ventes B2B contre de nouveaux retards ou défaillances clients.'],
          effectiveCountry
        );
        if (lineCard) cards.push(lineCard);
        if (overdraftCard) cards.push(overdraftCard);
        cards.push(tciCard);
      } else {
        const pref = answers.invoiceCollectionPref;
        if (pref === 'in_house_confidential') {
          summaryLine_en =
            'You hold issued B2B invoices not yet due and want to keep customer relationships and collections confidential in-house.';
          summaryLine_fr =
            'Vous détenez des factures B2B émises non échues et souhaitez préserver la confidentialité du recouvrement en interne.';
          const discCard = buildTaxonomyCard(
            'invoice-discounting',
            profile,
            effectiveCountry,
            [
              'Invoices are issued and not yet due, qualifying for receivables mobilization.',
              'Keeps customer billing and collection directly inside your company.',
            ],
            [
              'Factures émises non échues éligibles à la mobilisation bancaire.',
              'Vous conservez la relation commerciale et le recouvrement en interne.',
            ]
          );
          if (discCard) cards.push(discCard);

          if (effectiveCountry?.toUpperCase() === 'FR') {
            const daillyCard = buildTaxonomyCard(
              'dailly-assignment',
              profile,
              effectiveCountry,
              ['Your company is in France: Loi Dailly allows fast bank mobilization of B2B and public receivables.'],
              ['Votre entreprise est en France : la cession Dailly permet une mobilisation rapide auprès de votre banque.']
            );
            if (daillyCard) cards.push(daillyCard);
          }

          const facCard = buildTaxonomyCard(
            'factoring',
            profile,
            effectiveCountry,
            ['Alternative if you later decide to outsource collections or bundle insolvency protection.'],
            ['Alternative à comparer si vous souhaitez finalement déléguer le recouvrement ou couvrir le risque d’impayé.']
          );
          if (facCard) cards.push(facCard);
        } else if (pref === 'large_buyer_program') {
          summaryLine_en =
            'Supplying large corporate or public buyers allows buyer-anchored supply chain finance alongside standard factoring.';
          summaryLine_fr =
            'Fournir de grands donneurs d’ordre permet d’accéder à l’affacturage inversé en complément de l’affacturage classique.';
          const revFacCard = buildTaxonomyCard(
            'reverse-factoring',
            profile,
            effectiveCountry,
            ['Invoices are issued to a major buyer: early payment pricing leverages the buyer’s credit rating.'],
            ['Vos factures portent sur un grand acheteur : le paiement anticipé s’appuie sur la signature du client.']
          );
          const facCard = buildTaxonomyCard(
            'factoring',
            profile,
            effectiveCountry,
            ['Available independently whenever your buyer does not operate an anchor finance programme.'],
            ['Mobilisable directement si votre client n’a pas encore mis en place un programme d’affacturage inversé.']
          );
          if (revFacCard) cards.push(revFacCard);
          if (facCard) cards.push(facCard);
        } else {
          summaryLine_en =
            'You hold issued B2B invoices awaiting payment and are open to delegating collections to unlock cash rapidly.';
          summaryLine_fr =
            'Vous détenez des factures B2B émises en attente de règlement et souhaitez obtenir des liquidités rapidement en déléguant la gestion.';
          distinctionNotice_en =
            'Distinction: Factoring and invoice discounting belong to Receivables Finance (Family B), not traditional term loans. Trade credit insurance is separate risk protection that can be bundled.';
          distinctionNotice_fr =
            'Distinction : l’affacturage et l’escompte relèvent du financement de créances (Famille B), distinct des prêts bancaires classiques. L’assurance-crédit est une protection complémentaire.';
          const facCard = buildTaxonomyCard(
            'factoring',
            profile,
            effectiveCountry,
            [
              'Issued non-overdue B2B invoices allow 80%–90% cash advance within 24–48 hours.',
              'Matches your preference to outsource debtor collection and add optional insolvency protection.',
            ],
            [
              'Vos factures B2B émises et non échues permettent une avance rapide (souvent 80 % à 90 %).',
              'Correspond à votre choix de déléguer la relance clients au financeur.',
            ]
          );
          const discCard = buildTaxonomyCard(
            'invoice-discounting',
            profile,
            effectiveCountry,
            ['Compare with invoice discounting if you prefer keeping collection contact with customers yourself.'],
            ['À comparer avec l’escompte commercial si vous préférez garder la main sur les relances clients.']
          );
          const tciCard = buildPublicSolutionCard(
            'trade-credit-insurance',
            ['Often combined with receivables finance to cover non-payment risk and expand buyer limits.'],
            ['Souvent associée à l’affacturage pour couvrir le risque d’insolvabilité acheteur.'],
            effectiveCountry
          );
          if (facCard) cards.push(facCard);
          if (discCard) cards.push(discCard);
          cards.push(tciCard);
        }
      }
    } else if (use === 'daily_operating') {
      const dur = answers.operatingDuration ?? 'ongoing_12_24m';
      summaryLine_en =
        'Short-term working capital facilities match operating cash gaps without locking into long-term fixed asset debt.';
      summaryLine_fr =
        'Les financements de trésorerie court terme (Famille A) absorbent vos décalages d’exploitation sans immobiliser un prêt long terme.';
      if (dur === 'very_short_days') {
        const cashFac = buildTaxonomyCard(
          'short-term-cash-facility',
          profile,
          effectiveCountry,
          ['Tailored specifically to brief end-of-month payroll, VAT, or supplier dips lasting a few days.'],
          ['Calibrée pour des décalages très brefs de fin de mois (salaires, TVA, échéances fournisseurs).']
        );
        const odCard = buildTaxonomyCard(
          'authorized-overdraft',
          profile,
          effectiveCountry,
          ['Provides a permanent negotiated buffer ceiling on your main operating account.'],
          ['Offre un plafond autorisé permanent sur votre compte courant professionnel.']
        );
        if (cashFac) cards.push(cashFac);
        if (odCard) cards.push(odCard);
      } else if (dur === 'seasonal_months') {
        const seaCard = buildTaxonomyCard(
          'seasonal-credit',
          profile,
          effectiveCountry,
          ['Aligned with a 3 to 9 month seasonal build-up before peak customer sales.'],
          ['Adapté à une montée de stocks ou production de 3 à 9 mois avant la haute saison.']
        );
        const revCard = buildTaxonomyCard(
          'revolving-credit-line',
          profile,
          effectiveCountry,
          ['Alternative flexible line if seasonal peaks repeat across several quarters.'],
          ['Alternative souple si les pics d’activité se répartissent sur l’année.']
        );
        if (seaCard) cards.push(seaCard);
        if (revCard) cards.push(revCard);
      } else {
        const bandNoteEn =
          answers.amountBand === 'under_50k'
            ? 'For tickets under 50,000, commercial banks often review simplified 12-month cash flow tables.'
            : answers.amountBand === 'over_1m'
            ? 'For facilities above 1,000,000, institutions typically expect full multi-year accounts and multi-bank allocation.'
            : 'Sized for recurring operational cash flow buffers across 6–24 months.';
        const bandNoteFr =
          answers.amountBand === 'under_50k'
            ? 'Pour un montant inférieur à 50 000, les banques s’appuient souvent sur un plan de trésorerie simplifié à 12 mois.'
            : answers.amountBand === 'over_1m'
            ? 'Au-delà de 1 000 000, les établissements demandent généralement des états financiers complets et parfois un pool bancaire.'
            : 'Calibrée pour des besoins récurrents d’exploitation sur 6 à 24 mois.';

        const revCard = buildTaxonomyCard(
          'revolving-credit-line',
          profile,
          effectiveCountry,
          [
            'Provides a committed 6–24 month working capital line drawn and repaid flexibly.',
            bandNoteEn,
            effectiveCountry
              ? `Evaluated against requirements applicable in ${getCountryDisplayName(effectiveCountry, 'en')}.`
              : 'Adaptable across participating commercial banks.',
          ],
          [
            'Apporte une réserve de trésorerie confirmée sur 6 à 24 mois, utilisable selon vos besoins.',
            bandNoteFr,
            effectiveCountry
              ? `Préparé selon les pièces attendues en ${getCountryDisplayName(effectiveCountry, 'fr')}.`
              : 'Adaptable auprès des banques participantes.',
          ]
        );
        const facCard = buildTaxonomyCard(
          'factoring',
          profile,
          effectiveCountry,
          ['If your operating cash gap stems from 30–90 day B2B customer invoices, factoring scales alongside turnover.'],
          ['Si le besoin vient des délais de paiement clients B2B, l’affacturage suit la croissance de vos ventes.']
        );
        const guaCard = buildPublicSolutionCard(
          'credit-guarantee',
          ['If your bank requests extra security on a working-capital line, a public credit guarantee shares the risk (guarantee only, not a loan).'],
          ['Si votre banque demande davantage de sûretés pour ouvrir la ligne, une garantie de crédit facilite l’accord (garantie distincte du prêt).'],
          effectiveCountry
        );
        if (revCard) cards.push(revCard);
        if (facCard) cards.push(facCard);
        cards.push(guaCard);
        distinctionNotice_en = 'A credit guarantee is not a loan: it backs a bank’s credit line when collateral is limited.';
        distinctionNotice_fr = 'Une garantie de crédit n’est pas un prêt : elle complète la ligne bancaire lorsque les sûretés sont limitées.';
      }
    } else if (use === 'equipment_machinery') {
      const eqType = answers.equipmentType ?? 'machinery_new';
      const pref = answers.equipmentOwnershipPref ?? 'compare_both';
      summaryLine_en =
        'Equipment financing separates immediate ownership (investment loans) from usage-based cash preservation (leasing & LLD).';
      summaryLine_fr =
        'Le financement d’équipement distingue propriété immédiate (prêt équipement) et préservation de trésorerie (crédit-bail / LLD).';

      if (eqType === 'already_owned') {
        const slb = buildTaxonomyCard(
          'sale-and-leaseback',
          profile,
          effectiveCountry,
          ['Unlocks fresh liquidity from unencumbered machinery your business already owns while continuing production.'],
          ['Libère de la trésorerie sur des machines déjà détenues et libres de nantissement tout en les conservant en exploitation.']
        );
        const eqLoan = buildTaxonomyCard(
          'equipment-machinery-loan',
          profile,
          effectiveCountry,
          ['Alternative if purchasing additional replacement units alongside existing assets.'],
          ['Alternative si vous financez en parallèle de nouveaux équipements complémentaires.']
        );
        if (slb) cards.push(slb);
        if (eqLoan) cards.push(eqLoan);
      } else {
        const leaseFirst = pref === 'preserve_cash_lease' || pref === 'compare_both';
        const loanFirst = pref === 'own_day_one' || pref === 'compare_both';

        if (eqType === 'vehicles_it_new' && leaseFirst) {
          const lld = buildTaxonomyCard(
            'long-term-operational-rental',
            profile,
            effectiveCountry,
            ['Designed for fast-depreciating fleets and IT assets with maintenance & regular replacement.'],
            ['Adaptée aux flottes de véhicules ou parcs IT avec entretien inclus et renouvellement régulier.']
          );
          if (lld) cards.push(lld);
        }
        if (leaseFirst) {
          const eqLease = buildTaxonomyCard(
            'equipment-leasing',
            profile,
            effectiveCountry,
            ['Covers up to 100% of equipment cost without drawing down working cash, with a final buyout option.'],
            ['Finance souvent jusqu’à 100 % du bien sans consommer votre trésorerie, avec option d’achat finale.']
          );
          if (eqLease) cards.push(eqLease);
        }
        if (loanFirst) {
          const eqLoan = buildTaxonomyCard(
            'equipment-machinery-loan',
            profile,
            effectiveCountry,
            ['Gives immediate legal ownership on day one with fixed or predictable 2–7 year amortization.'],
            ['Confère la pleine propriété immédiate du matériel avec amortissement sur 2 à 7 ans.']
          );
          if (eqLoan) cards.push(eqLoan);
        }
      }
    } else if (use === 'investment_expansion') {
      const focus = answers.investmentFocus ?? 'rd_software_hiring';
      summaryLine_en =
        'Longer-term investment structures align repayment horizon with real estate, R&D, or expansion milestones.';
      summaryLine_fr =
        'Les financements d’investissement ou de croissance alignent la durée de remboursement sur vos actifs immobiliers, R&D ou déploiements.';

      if (focus === 'real_estate') {
        [
          buildTaxonomyCard(
            'commercial-real-estate-loan',
            profile,
            effectiveCountry,
            ['Long-term 7–20 year amortizing mortgage loan for direct ownership of business premises.'],
            ['Crédit immobilier amortissable sur 7 à 20 ans pour devenir propriétaire de vos locaux.']
          ),
          buildTaxonomyCard(
            'real-estate-leasing',
            profile,
            effectiveCountry,
            ['Enables up to 100% premises financing with reduced upfront equity and a purchase option.'],
            ['Permet un financement immobilier complet en limitant l’apport initial en trésorerie.']
          ),
          buildTaxonomyCard(
            'bridge-loan',
            profile,
            effectiveCountry,
            ['Useful if you are selling existing premises and need short-term bridge funding ahead of closing.'],
            ['Utile en relais si vous attendez le produit d’une cession immobilière ou d’une subvention.']
          ),
        ].forEach((c) => c && cards.push(c));
      } else if (focus === 'rd_software_hiring') {
        [
          buildTaxonomyCard(
            'intangible-rd-loan',
            profile,
            effectiveCountry,
            ['Specifically structured for intangible spend (software, R&D, patents, hiring) lacking physical collateral.'],
            ['Conçu pour les dépenses immatérielles (R&D, logiciels, brevets, recrutement) sans actif corporel.']
          ),
          buildTaxonomyCard(
            'participatory-subordinated-loan',
            profile,
            effectiveCountry,
            ['Strengthens quasi-equity ratios to leverage senior bank loans without shareholder dilution.'],
            ['Renforce vos quasi-fonds propres pour faciliter l’effet de levier bancaire sans diluer le capital.']
          ),
          buildTaxonomyCard(
            'revenue-based-financing',
            profile,
            effectiveCountry,
            ['Non-dilutive alternative if your business already generates predictable recurring monthly revenue.'],
            ['Alternative non dilutive si vous disposez déjà de revenus mensuels récurrents prévisibles.']
          ),
        ].forEach((c) => c && cards.push(c));
      } else {
        [
          buildTaxonomyCard(
            'revenue-based-financing',
            profile,
            effectiveCountry,
            ['Ties repayments directly to monthly revenues with no share dilution.'],
            ['Indexe les remboursements sur votre chiffre d’affaires mensuel sans ouvrir le capital.']
          ),
          buildTaxonomyCard(
            'equity-quasi-equity',
            profile,
            effectiveCountry,
            ['Long-term risk capital without monthly principal burden for ambitious market expansion.'],
            ['Capitaux propres long terme sans charge d’annuité fixe pour les projets d’envergure.']
          ),
          buildTaxonomyCard(
            'participatory-subordinated-loan',
            profile,
            effectiveCountry,
            ['Blends subordinated debt alongside equity or bank credit.'],
            ['S’articule en complément de fonds propres et de dette bancaire senior.']
          ),
        ].forEach((c) => c && cards.push(c));
      }
    } else if (use === 'import_export') {
      const dir = answers.tradeDirection ?? 'export_pre_shipment';
      const sec = answers.tradeSecurityNeed ?? 'compare_trade';
      summaryLine_en =
        'International trade finance pairs documentary bank instruments with pre-shipment cash or export credit agency protection.';
      summaryLine_fr =
        'Le financement du commerce international associe instruments documentaires bancaires, préfinancement et couverture d’agence export.';
      distinctionNotice_en =
        'Note: Export credit insurance and export guarantees protect against default or support lender risk — they are separate from the cash loan or letter of credit itself.';
      distinctionNotice_fr =
        'Note : l’assurance-crédit export et les garanties publiques couvrent le risque — elles sont distinctes du financement ou du crédit documentaire lui-même.';

      if (dir === 'import_pay_supplier') {
        if (sec === 'letter_of_credit' || sec === 'compare_trade') {
          const impLc = buildTaxonomyCard(
            'import-letter-of-credit',
            profile,
            effectiveCountry,
            ['Assures your foreign supplier they will be paid upon compliant shipping documents without 100% cash upfront.'],
            ['Sécurise votre fournisseur étranger sur le paiement contre documents d’expédition conformes.']
          );
          if (impLc) cards.push(impLc);
        }
        const preExp = buildTaxonomyCard(
          'pre-export-import-financing',
          profile,
          effectiveCountry,
          ['Bridges import purchase, customs clearance, and local resale cycle.'],
          ['Finance le cycle entre achat import, dédouanement et revente locale.']
        );
        if (preExp) cards.push(preExp);
      } else if (dir === 'export_buyer_credit') {
        const expCredit = buildTaxonomyCard(
          'export-credit-buyer-supplier',
          profile,
          effectiveCountry,
          ['Allows foreign buyers multi-year payment terms on capital goods while paying you on delivery.'],
          ['Permet à l’acheteur étranger un paiement étalé sur plusieurs années tout en vous réglant à la livraison.']
        );
        if (expCredit) cards.push(expCredit);
        cards.push(
          buildPublicSolutionCard(
            'export-credit-insurance',
            ['Protects export contracts and buyer credits against commercial and political risk.'],
            ['Couvre les contrats export contre le risque commercial et politique étranger.'],
            effectiveCountry
          )
        );
      } else {
        const preExp = buildTaxonomyCard(
          'pre-export-import-financing',
          profile,
          effectiveCountry,
          ['Covers raw materials, manufacturing, and shipping ahead of export settlement.'],
          ['Finance matières premières, fabrication et expédition avant l’encaissement export.']
        );
        const expLc = buildTaxonomyCard(
          'export-letter-of-credit',
          profile,
          effectiveCountry,
          ['Protects export payment via issuing-bank undertaking (and optional discounting).'],
          ['Sécurise le règlement export par engagement bancaire et escompte éventuel.']
        );
        if (preExp) cards.push(preExp);
        if (expLc) cards.push(expLc);
        cards.push(
          buildPublicSolutionCard(
            'export-guarantee',
            ['National export agencies help your bank finance pre-shipment export orders.'],
            ['Les agences publiques export aident votre banque à financer le préfinancement de commandes export.'],
            effectiveCountry
          )
        );
      }
    } else if (use === 'acquire_company') {
      const struct = answers.acquisitionStructure ?? 'senior_plus_equity';
      const ready = answers.acquisitionReadiness ?? 'still_preparing';
      summaryLine_en =
        struct === 'bridge_valuation_gap'
          ? 'Combining subordinated debt or equity partners alongside senior acquisition debt helps close valuation or equity gaps.'
          : 'Company acquisitions typically combine senior acquisition debt, subordinated quasi-equity, and buyer equity supported by target due diligence.';
      summaryLine_fr =
        struct === 'bridge_valuation_gap'
          ? 'Associer dette subordonnée ou co-investisseurs en capital permet de compléter l’apport face au prix d’acquisition.'
          : 'Les opérations d’acquisition combinent généralement dette senior de reprise, prêt subordonné et apport en fonds propres appuyés par la due diligence.';

      const acqLoan = buildTaxonomyCard(
        'business-acquisition-loan',
        profile,
        effectiveCountry,
        ['Primary medium-term senior debt facility serviced by the target company’s cash flows.'],
        ['Prêt moyen terme principal remboursé sur la capacité bénéficiaire de l’entreprise cible.']
      );
      const subLoan = buildTaxonomyCard(
        'participatory-subordinated-loan',
        profile,
        effectiveCountry,
        ['Bridges the gap between buyer equity contribution and senior bank leverage limits.'],
        ['Complète l’apport personnel pour atteindre le niveau d’endettement bancaire senior.']
      );
      const eqCard = buildTaxonomyCard(
        'equity-quasi-equity',
        profile,
        effectiveCountry,
        ['Brings co-investors or quasi-equity funds for larger M&A transactions.'],
        ['Apporte des co-investisseurs en capital ou quasi-fonds propres pour les reprises d’envergure.']
      );

      const ordered =
        struct === 'bridge_valuation_gap' ? [subLoan, eqCard, acqLoan] : [acqLoan, subLoan, eqCard];
      ordered.forEach((c) => c && cards.push(c));

      if (ready === 'still_preparing') {
        cards.push({
          id: 'acq-due-diligence-prep',
          name_en: 'Acquisition Due Diligence & Dossier Preparation',
          name_fr: 'Préparation Due Diligence & dossier de reprise',
          categoryLabel_en: 'Transaction Preparation · Growth Hub (Prototype)',
          categoryLabel_fr: 'Préparation d’opération · Espace Croissance (Prototype)',
          instrumentNature_en: 'Due diligence readiness',
          instrumentNature_fr: 'Préparation préalable',
          simpleExplanation_en:
            'Because target financials and due diligence are still in preparation, structure target checklists before approaching acquisition lenders.',
          simpleExplanation_fr:
            'Vos éléments de reprise étant en cours de préparation, structurez votre dossier de due diligence avant de solliciter les banques.',
          whyFits_en: ['Directly aligned with your current preparation stage prior to credit submission.'],
          whyFits_fr: ['Correspond directement à votre étape actuelle de préparation avant dépôt bancaire.'],
          conditionsToVerify_en: ['Indicative preparation checklist; formal legal and audit verification remains essential.'],
          conditionsToVerify_fr: ['Cadre préparatoire indicatif ; un audit comptable et juridique indépendant reste indispensable.'],
          requiredDocuments_en: ['Target 3-year statements', 'Draft LOI / valuation memo', 'Buyer equity proof'],
          requiredDocuments_fr: ['Bilans cible sur 3 ans', 'Lettre d’intention / note de valorisation', 'Justificatif d’apport personnel'],
          configuredProviders: [],
          primaryAction: {
            label_en: 'Open Due Diligence Framing Hub',
            label_fr: 'Ouvrir l’espace Due Diligence',
            to: '/growth?intent=due-diligence',
            status: 'prototype',
          },
        });
      }
    } else if (use === 'order_contract') {
      const focus = answers.orderGapFocus ?? 'pay_supplier_upfront';
      summaryLine_en =
        'Contract execution relies on matching the exact constraint — upfront supplier funding, customer guarantee bonds, or ongoing working capital.';
      summaryLine_fr =
        'Le financement d’une commande distingue le règlement fournisseur préalable, les cautions exigées par le client et le besoin en fonds de roulement.';
      if (focus === 'contract_guarantee_bond') {
        distinctionNotice_en =
          'A bank guarantee or surety/performance bond is NOT a cash loan — it reassures your customer that you will deliver the contract.';
        distinctionNotice_fr =
          'Une garantie bancaire ou caution de bonne exécution n’est PAS un prêt de trésorerie : elle sécurise votre client sur la bonne exécution du marché.';
        cards.push(
          buildPublicSolutionCard(
            'surety-bond',
            ['Issues required bid or performance bonds through a surety insurer, keeping bank credit lines free.'],
            ['Émet les cautions de soumission ou de bonne fin via un assureur-caution sans consommer vos lignes bancaires.'],
            effectiveCountry
          ),
          buildPublicSolutionCard(
            'bank-guarantee',
            ['Standard commercial bank commitment when tender rules specifically request a bank guarantee.'],
            ['Engagement bancaire classique lorsque le donneur d’ordre exige expressément une garantie de banque.'],
            effectiveCountry
          )
        );
        const revLine = buildTaxonomyCard(
          'revolving-credit-line',
          profile,
          effectiveCountry,
          ['Provides actual cash working capital alongside the contract guarantee.'],
          ['Apporte les liquidités opérationnelles en complément de la caution de marché.']
        );
        if (revLine) cards.push(revLine);
      } else {
        [
          buildTaxonomyCard(
            'purchase-order-financing',
            profile,
            effectiveCountry,
            ['Pays suppliers directly against confirmed customer purchase orders before final invoicing.'],
            ['Permet de régler les fournisseurs amont sur bon de commande client ferme avant facturation.']
          ),
          buildTaxonomyCard(
            'revolving-credit-line',
            profile,
            effectiveCountry,
            ['Covers payroll, subcontractors, and inventory across multi-month execution.'],
            ['Couvre salaires, sous-traitants et stocks tout au long de l’exécution du contrat.']
          ),
          buildTaxonomyCard(
            'factoring',
            profile,
            effectiveCountry,
            ['Refinances the issued invoice as soon as contract milestones are delivered.'],
            ['Prend le relais sur la facture dès la livraison ou l’atteinte des jalons du contrat.']
          ),
        ].forEach((c) => c && cards.push(c));
      }
    } else {
      const focus = answers.otherMechanismFocus ?? 'browse_all';
      summaryLine_en =
        'Non-bank, participatory, and equity-linked financing options complement traditional bank debt.';
      summaryLine_fr =
        'Les financements non bancaires, participatifs ou en fonds propres complètent le crédit bancaire classique.';
      const targetIds =
        focus === 'revenue_linked'
          ? ['revenue-based-financing']
          : focus === 'crowdlending'
          ? ['crowdfunding-crowdlending']
          : focus === 'equity_investors'
          ? ['equity-quasi-equity']
          : ['revolving-credit-line', 'factoring', 'equipment-leasing'];
      targetIds.forEach((id) => {
        const card = buildTaxonomyCard(
          id,
          profile,
          effectiveCountry,
          ['Selected mechanism aligned with your non-bank or alternative financing interest.'],
          ['Mécanisme sélectionné selon votre orientation alternative ou en fonds propres.']
        );
        if (card) cards.push(card);
      });
    }
  } else if (obj === 'understand-financial-health') {
    const focus = answers.healthFocus ?? 'quick_calculators';
    summaryLine_en =
      'Start with instant free ratio tools or move straight into structured multi-year financial diagnostics and 5-year projections.';
    summaryLine_fr =
      'Commencez par les calculateurs financiers gratuits ou accédez au diagnostic comptable pluriannuel et au prévisionnel à 5 ans.';

    cards.push(
      {
        id: 'calc-suite',
        name_en: 'Interactive Financial Calculators (Free & Immediate)',
        name_fr: 'Calculateurs financiers interactifs (Gratuits et immédiats)',
        categoryLabel_en: 'Financial Intelligence · Free Public Tool',
        categoryLabel_fr: 'Intelligence financière · Outil public gratuit',
        instrumentNature_en: 'Deterministic calculation tool',
        instrumentNature_fr: 'Outil de calcul déterministe',
        simpleExplanation_en:
          'Compute loan amortization, Working Capital Requirement (WCR), break-even threshold, financial health indicators, and project ROI/NPV/IRR in your selected currency.',
        simpleExplanation_fr:
          'Calculez vos tableaux d’amortissement, BFR, seuil de rentabilité, ratios de santé financière et ROI/VAN/TRI dans la devise de votre choix.',
        whyFits_en: [
          focus === 'quick_calculators'
            ? 'Matches your immediate priority to run clear ratio and cash-flow checks without setup.'
            : 'Provides fast baseline checks before building a full multi-year dossier.',
        ],
        whyFits_fr: [
          focus === 'quick_calculators'
            ? 'Répond directement à votre souhait de vérifier vos ratios et votre trésorerie sans inscription.'
            : 'Fournit un premier chiffrage rapide avant de monter un dossier complet.',
        ],
        conditionsToVerify_en: ['All outputs are deterministic calculations for orientation; lenders verify historical accounts separately.'],
        conditionsToVerify_fr: ['Calculs déterministes fournis à titre indicatif ; les établissements analysent vos comptes officiels.'],
        requiredDocuments_en: ['Recent revenue, margin, working-capital days, or loan assumptions'],
        requiredDocuments_fr: ['Chiffre d’affaires récent, marges, délais BFR ou hypothèses d’emprunt'],
        configuredProviders: [],
        primaryAction: {
          label_en: 'Open Free Financial Calculators',
          label_fr: 'Ouvrir les calculateurs gratuits',
          to: '/resources?tab=tools',
          status: 'available',
        },
      },
      {
        id: 'fin-diagnostic',
        name_en: 'Multi-Year Financial Diagnostic & Bank Readiness',
        name_fr: 'Diagnostic financier pluriannuel & préparation bancaire',
        categoryLabel_en: 'Financial Intelligence · Company Workspace',
        categoryLabel_fr: 'Intelligence financière · Espace entreprise',
        instrumentNature_en: 'Analytical workspace',
        instrumentNature_fr: 'Espace d’analyse financière',
        simpleExplanation_en:
          'Structure Balance Sheet & Income Statement years, compute solvency, liquidity, DSCR, and debt capacity, and reuse verified figures in financing requests.',
        simpleExplanation_fr:
          'Structurez vos bilans et comptes de résultat pluriannuels, calculez solvabilité, liquidité, DSCR et capacité d’endettement.',
        whyFits_en: [
          profile.hasExistingFinancials
            ? 'Your profile already has historical financial records ready to inspect in the Diagnostic workspace.'
            : 'Turns raw accounting tables into clear bank-ready ratios and actionable diagnostics.',
        ],
        whyFits_fr: [
          profile.hasExistingFinancials
            ? 'Votre espace dispose déjà d’états financiers enregistrés exploitables immédiatement.'
            : 'Transforme vos liasses comptables en ratios lisibles et exploitables auprès des banques.',
        ],
        conditionsToVerify_en: ['Requires signing into a free company workspace to save multi-year statements.'],
        conditionsToVerify_fr: ['Nécessite de vous connecter ou créer un compte gratuit pour sauvegarder vos bilans.'],
        requiredDocuments_en: ['Last 2–3 years Balance Sheet and Income Statement', 'Existing loans and repayment schedule'],
        requiredDocuments_fr: ['Bilans et comptes de résultat des 2 à 3 derniers exercices', 'Tableau des emprunts et engagements en cours'],
        configuredProviders: [],
        primaryAction: profile.isAuthenticated
          ? { label_en: 'Open Financial Diagnostic', label_fr: 'Ouvrir le diagnostic financier', to: '/business/diagnostic', status: 'available' }
          : { label_en: 'Create free workspace to run diagnostic', label_fr: 'Créer un compte gratuit pour le diagnostic', to: '/auth/sign-up?type=business', status: 'available' },
        secondaryAction: {
          label_en: 'Read Financial Education Guides',
          label_fr: 'Lire les guides d’éducation financière',
          to: '/resources?tab=education',
          status: 'available',
        },
      },
      {
        id: 'bp-blueprint',
        name_en: '10-Part Business Plan Blueprint & 5-Year Forecast',
        name_fr: 'Trame de Business Plan (10 parties) & prévisionnel 5 ans',
        categoryLabel_en: 'Planning & Strategy · Public + Workspace',
        categoryLabel_fr: 'Stratégie & Planification · Public + Espace',
        instrumentNature_en: 'Planning framework',
        instrumentNature_fr: 'Cadre de planification',
        simpleExplanation_en:
          'Organize executive summary, market model, SWOT, investment budget, and 5-year financial projections cleanly.',
        simpleExplanation_fr:
          'Structurez synthèse dirigeante, modèle économique, SWOT, budget d’investissement et prévisions sur 5 ans.',
        whyFits_en: ['Helps turn financial health findings into a forward-looking bankable plan.'],
        whyFits_fr: ['Traduit votre diagnostic financier en feuille de route structurée et bancable.'],
        conditionsToVerify_en: ['Public blueprint is open immediately; full 5-year interactive export lives in the company workspace.'],
        conditionsToVerify_fr: ['La trame publique est accessible librement ; le générateur complet à 5 ans se trouve dans votre espace entreprise.'],
        requiredDocuments_en: ['Revenue & cost assumptions', 'Capital investment budget'],
        requiredDocuments_fr: ['Hypothèses de chiffre d’affaires et charges', 'Budget d’investissement'],
        configuredProviders: [],
        primaryAction: {
          label_en: profile.isAuthenticated ? 'Open Business Plan Workspace' : 'Open 10-Part Blueprint',
          label_fr: profile.isAuthenticated ? 'Ouvrir l’espace Business Plan' : 'Ouvrir la trame Business Plan',
          to: profile.isAuthenticated ? '/business/business-plan' : '/resources?tab=blueprint',
          status: 'available',
        },
      }
    );
  } else if (obj === 'protect-my-business') {
    const risk = answers.protectRiskType ?? 'customer_nonpayment';
    distinctionNotice_en =
      'Important distinction: A guarantee is not a loan, collateral is not insurance, and trade credit insurance is not financing. Each serves a separate protective function.';
    distinctionNotice_fr =
      'Distinction essentielle : une garantie n’est pas un prêt, une sûreté n’est pas une assurance et l’assurance-crédit ne constitue pas un financement.';

    if (risk === 'customer_nonpayment') {
      const loc = answers.customerLocation ?? 'both';
      summaryLine_en =
        'Trade credit insurance safeguards cash flow against customer insolvency or protracted default across domestic and export buyers.';
      summaryLine_fr =
        'L’assurance-crédit commerciale protège votre trésorerie contre l’insolvabilité ou le retard prolongé de paiement de vos clients.';
      if (loc === 'same_country' || loc === 'both') {
        cards.push(
          buildPublicSolutionCard(
            'domestic-credit-insurance',
            ['Covers domestic B2B invoices issued on 30–90+ day payment terms.'],
            ['Couvre vos factures B2B domestiques émises à 30–90+ jours.'],
            effectiveCountry
          )
        );
      }
      if (loc === 'abroad' || loc === 'both') {
        cards.push(
          buildPublicSolutionCard(
            'export-credit-insurance',
            ['Protects cross-border export receivables against foreign buyer default and political risks.'],
            ['Protège vos créances export contre le défaut d’acheteurs étrangers et risques politiques.'],
            effectiveCountry
          )
        );
      }
      cards.push(
        buildPublicSolutionCard(
          'trade-credit-insurance',
          ['Comprehensive B2B receivables cover that can also reassure commercial banks or factors.'],
          ['Couverture globale des créances B2B pouvant également faciliter le financement bancaire ou d’affacturage.'],
          effectiveCountry,
          undefined,
          '/guarantees/trade-protection'
        )
      );
    } else if (risk === 'loan_guarantee_collateral') {
      summaryLine_en =
        'Public and mutual credit guarantee schemes share credit risk with your bank when physical collateral is limited.';
      summaryLine_fr =
        'Les dispositifs publics et mutuels de garantie de crédit partagent le risque avec votre banque lorsque les sûretés matérielles sont insuffisantes.';
      cards.push(
        buildPublicSolutionCard(
          'credit-guarantee',
          ['Specifically helps bridge collateral gaps so banks can evaluate SME loan requests.'],
          ['Aide à compenser un manque de garanties matérielles lors d’une demande de prêt bancaire.'],
          effectiveCountry,
          undefined,
          '/guarantees/finder'
        ),
        buildPublicSolutionCard(
          'export-guarantee',
          ['Applicable if the loan supports export contracts or foreign buyer operations.'],
          ['Pertinent si le financement soutient des commandes ou investissements à l’exportation.'],
          effectiveCountry,
          undefined,
          `/guarantees/countries${effectiveCountry && effectiveCountry !== 'OTHER' ? `/${effectiveCountry}` : ''}`
        )
      );
    } else if (risk === 'contract_bond') {
      summaryLine_en =
        'Contract guarantees and surety bonds reassure tender authorities and clients without locking up cash deposits.';
      summaryLine_fr =
        'Les garanties bancaires et cautions de bonne exécution rassurent donneurs d’ordre et maîtres d’ouvrage sans bloquer votre trésorerie.';
      cards.push(
        buildPublicSolutionCard(
          'surety-bond',
          ['Provides bid, advance-payment, or performance bonds through specialty insurers, preserving bank credit lines.'],
          ['Fournit cautions de soumission ou d’exécution via un assureur spécialisé sans consommer vos lignes bancaires.'],
          effectiveCountry
        ),
        buildPublicSolutionCard(
          'bank-guarantee',
          ['Commercial bank commitment when a tender or lease requires a direct bank guarantee wording.'],
          ['Engagement bancaire direct lorsque le contrat exige expressément une garantie émise par une banque.'],
          effectiveCountry
        )
      );
    } else {
      summaryLine_en =
        'Organize pledged collateral assets cleanly and check guarantee coverage eligibility across priority jurisdictions.';
      summaryLine_fr =
        'Inventoriez clairement vos sûretés (collatéral) et vérifiez les programmes de garantie éligibles par pays.';
      cards.push({
        id: 'collateral-register',
        name_en: 'Company Collateral Register & Guarantee Explorer',
        name_fr: 'Registre des sûretés & explorateur des garanties',
        categoryLabel_en: 'Risk & Protection · Workspace & Country Explorer',
        categoryLabel_fr: 'Risques & Protection · Espace & Explorateur pays',
        instrumentNature_en: 'Collateral management & eligibility',
        instrumentNature_fr: 'Suivi des sûretés et éligibilité',
        isNonLoanInstrument: true,
        simpleExplanation_en:
          'Document equipment, real estate, receivables, or cash pledges consistently alongside national guarantee programmes.',
        simpleExplanation_fr:
          'Recensez équipements, biens immobiliers, créances ou nantissements en lien avec les programmes publics de garantie.',
        whyFits_en: ['Directly structures collateral information expected during credit underwriting.'],
        whyFits_fr: ['Structure les informations de sûretés attendues lors de l’instruction bancaire.'],
        conditionsToVerify_en: ['Haircuts and acceptable asset pledges are determined independently by each bank.'],
        conditionsToVerify_fr: ['Les décotes et sûretés acceptées sont décidées individuellement par chaque banque.'],
        requiredDocuments_en: ['Asset ownership title or invoice', 'Recent asset valuation', 'Insurance proof'],
        requiredDocuments_fr: ['Titre de propriété ou facture d’acquisition', 'Évaluation récente', 'Attestation d’assurance'],
        configuredProviders: [],
        primaryAction: profile.isAuthenticated
          ? { label_en: 'Open Collateral Register', label_fr: 'Ouvrir le registre des sûretés', to: '/business/collateral', status: 'available' }
          : { label_en: 'Explore Guarantees & Protection', label_fr: 'Explorer Garanties & Protection', to: '/guarantees', status: 'available' },
      });
    }
  } else if (obj === 'develop-business') {
    const focus = answers.developFocus ?? 'growth_funding_plan';
    summaryLine_en =
      'Combine commercial partnerships, market expansion tools, and growth funding pathways matched to your current stage.';
    summaryLine_fr =
      'Associez coopération commerciale, implantation internationale et structuration du plan de croissance.';

    if (focus === 'consortium_subcontracting') {
      cards.push({
        id: 'collab-hub',
        name_en: 'Subcontracting & Co-Contracting Consortium Hub',
        name_fr: 'Espace Sous-traitance & Cotraitance en consortium',
        categoryLabel_en: 'Business Development · Collaboration Module',
        categoryLabel_fr: 'Développement commercial · Module Collaboration',
        instrumentNature_en: 'Operational partnership',
        instrumentNature_fr: 'Coopération opérationnelle',
        simpleExplanation_en:
          'Identify subcontracting mandates or join forces with complementary SMEs to bid jointly on larger contracts.',
        simpleExplanation_fr:
          'Identifiez des opportunités de sous-traitance ou regroupez-vous en cotraitance pour accéder à de plus grands marchés.',
        whyFits_en: ['Matches your focus on winning larger contracts through operational partners.'],
        whyFits_fr: ['Répond directement à votre objectif de remporter des contrats via des partenaires.'],
        conditionsToVerify_en: ['Current opportunity listings include illustrative demonstration profiles.'],
        conditionsToVerify_fr: ['Les annonces publiées incluent des profils illustratifs de démonstration.'],
        requiredDocuments_en: ['Company capability summary', 'Relevant technical certifications & references'],
        requiredDocuments_fr: ['Présentation des capacités techniques', 'Certifications et références projets'],
        configuredProviders: [],
        primaryAction: {
          label_en: 'Open Collaboration & Consortium Hub',
          label_fr: 'Ouvrir l’espace Collaboration',
          to: '/collaboration',
          status: 'prototype',
        },
      });
    } else if (focus === 'international_entry') {
      cards.push({
        id: 'expansion-finder',
        name_en: '12-Country Expansion Guides & Comparison Engine',
        name_fr: 'Guides d’implantation (12 pays) & comparateur',
        categoryLabel_en: 'International Development · Public Reference',
        categoryLabel_fr: 'Développement international · Référentiel public',
        instrumentNature_en: 'Country intelligence',
        instrumentNature_fr: 'Intelligence marchés',
        simpleExplanation_en:
          'Compare incorporation, corporate taxation, priority sectors, and local institutions across Switzerland and 11 partner countries.',
        simpleExplanation_fr:
          'Comparez formes juridiques, fiscalité, filières sectorielles et banques locales sur la Suisse et 11 marchés partenaires.',
        whyFits_en: ['Provides structured jurisdictional comparisons before committing expansion resources.'],
        whyFits_fr: ['Permet de comparer les juridictions avant d’engager des moyens à l’étranger.'],
        conditionsToVerify_en: ['Each country card transparently flags Verified content vs. Requires local confirmation.'],
        conditionsToVerify_fr: ['Chaque fiche précise si les informations sont vérifiées ou à confirmer localement.'],
        requiredDocuments_en: ['Target sector profile', 'Estimated export / subsidiary budget'],
        requiredDocuments_fr: ['Secteur ciblé', 'Budget estimatif d’implantation ou d’export'],
        configuredProviders: [],
        primaryAction: {
          label_en: 'Find & Compare Target Countries',
          label_fr: 'Comparer et choisir un pays cible',
          to: '/expansion/find-country',
          status: 'available',
        },
      });
    }
    cards.push({
      id: 'growth-hub',
      name_en: 'Growth & Expansion Framing Hub',
      name_fr: 'Espace Croissance & Développement',
      categoryLabel_en: 'Business Development · Strategic Module',
      categoryLabel_fr: 'Développement commercial · Module Stratégique',
      instrumentNature_en: 'Growth planning',
      instrumentNature_fr: 'Planification de croissance',
      simpleExplanation_en: 'Organize expansion roadmaps, due diligence readiness, and financing mixes for commercial growth.',
      simpleExplanation_fr: 'Structurez votre feuille de route de croissance, vérifications préalables et besoins de financement.',
      whyFits_en: ['Centralizes planning, international directories, and capital preparation.'],
      whyFits_fr: ['Centralise planification, réseaux internationaux et préparation financière.'],
      conditionsToVerify_en: ['Strategic framing tools; regulated advisory must be confirmed with licensed professionals.'],
      conditionsToVerify_fr: ['Outils de cadrage ; les conseils réglementés doivent être validés par des professionnels agréés.'],
      requiredDocuments_en: ['Business plan summary', '3-year financial history'],
      requiredDocuments_fr: ['Synthèse du plan de développement', 'Historique comptable sur 3 ans'],
      configuredProviders: [],
      primaryAction: {
        label_en: 'Open Growth & Transactions Hub',
        label_fr: 'Ouvrir Croissance & Transactions',
        to: '/growth',
        status: 'prototype',
      },
    });
  } else if (obj === 'expand-abroad') {
    const stage = answers.expandStage ?? 'select_compare_country';
    summaryLine_en =
      'Evaluate legal, fiscal, banking, and export-protection conditions across 12 priority jurisdictions before entering a market.';
    summaryLine_fr =
      'Évaluez les conditions juridiques, fiscales, bancaires et de couverture export sur 12 juridictions prioritaires avant toute implantation.';

    cards.push(
      {
        id: 'exp-country-engine',
        name_en:
          stage === 'manage_project'
            ? 'Cross-Border Expansion Project Workspace & Country Guides'
            : 'Best Country Finder & Side-by-Side Comparison',
        name_fr:
          stage === 'manage_project'
            ? 'Suivi de projet d’implantation & guides pays'
            : 'Sélection & comparaison de 12 pays prioritaires',
        categoryLabel_en: 'International Expansion · Public Reference',
        categoryLabel_fr: 'Expansion internationale · Référentiel public',
        instrumentNature_en: 'Market intelligence',
        instrumentNature_fr: 'Comparateur marchés',
        simpleExplanation_en:
          'Score and compare Switzerland, France, Netherlands, US, Belgium, Luxembourg, Canada, Poland, Czech Republic, Ireland, Denmark, and Malta.',
        simpleExplanation_fr:
          'Comparez Suisse, France, Pays-Bas, États-Unis, Belgique, Luxembourg, Canada, Pologne, République tchèque, Irlande, Danemark et Malte.',
        whyFits_en: [
          stage === 'select_compare_country'
            ? 'Directly supports your goal to compare company creation rules, tax rates, and sector clusters.'
            : stage === 'manage_project'
            ? 'Helps coordinate your active international expansion milestones alongside market benchmarks.'
            : 'Establishes the regulatory and tax baseline for your chosen destination market.',
        ],
        whyFits_fr: [
          stage === 'select_compare_country'
            ? 'Répond directement à votre besoin de comparer création, fiscalité et écosystèmes.'
            : stage === 'manage_project'
            ? 'Centralise le pilotage de votre projet d’implantation et les repères juridiques locaux.'
            : 'Pose le cadre réglementaire et fiscal du marché ciblé.',
        ],
        conditionsToVerify_en: ['Countries mark Verified content vs. Requires local confirmation clearly.'],
        conditionsToVerify_fr: ['Chaque pays indique clairement Contenu vérifié ou À confirmer localement.'],
        requiredDocuments_en: ['Target activities & legal entity preference (branch vs. subsidiary)'],
        requiredDocuments_fr: ['Activité visée et choix juridique (succursale ou filiale)'],
        configuredProviders: [],
        primaryAction:
          stage === 'manage_project' && profile.isAuthenticated
            ? { label_en: 'Open My Expansion Projects', label_fr: 'Ouvrir mes projets d’implantation', to: '/expansion/projects', status: 'available' }
            : { label_en: 'Open Best Country Finder', label_fr: 'Trouver le pays le plus adapté', to: '/expansion/find-country', status: 'available' },
        secondaryAction: { label_en: 'Compare Countries Side-by-Side', label_fr: 'Comparer les pays côte à côte', to: '/expansion/compare', status: 'available' },
      },
      {
        id: 'exp-banks-agencies',
        name_en: 'Local Banks, Export Agencies & Guarantee Explorer',
        name_fr: 'Banques locales, agences export & garanties par pays',
        categoryLabel_en: 'International Banking & Protection · Reference Directory',
        categoryLabel_fr: 'Banques & Protection export · Annuaire de référence',
        instrumentNature_en: 'Institutional directory',
        instrumentNature_fr: 'Répertoire institutionnel',
        simpleExplanation_en:
          'Locate national export credit agencies (such as SERV, Bpifrance, EXIM, Credendo, EGAP) and local expansion contacts.',
        simpleExplanation_fr:
          'Identifiez agences publiques export (SERV, Bpifrance, EXIM, Credendo, EGAP) et interlocuteurs bancaires locaux.',
        whyFits_en: ['Clarifies financing and risk-mitigation institutions active in your destination country.'],
        whyFits_fr: ['Identifie les organismes de financement et de garantie actifs dans le pays ciblé.'],
        conditionsToVerify_en: ['Residency, local substance, and domestic-content rules must be confirmed with each agency.'],
        conditionsToVerify_fr: ['Les critères d’implantation et de valeur ajoutée locale sont à confirmer auprès de chaque organisme.'],
        requiredDocuments_en: ['Export contract / investment memorandum', 'Parent company financials'],
        requiredDocuments_fr: ['Contrat export ou note d’implantation', 'États financiers de la maison mère'],
        configuredProviders: [],
        primaryAction: { label_en: 'Open Local Bank & Agency Directory', label_fr: 'Ouvrir l’annuaire banques & agences', to: '/expansion/banks', status: 'available' },
        secondaryAction: { label_en: 'Open Guarantee Country Explorer', label_fr: 'Explorateur garanties par pays', to: '/guarantees/countries', status: 'available' },
      }
    );
  } else if (obj === 'find-partner-subcontractor') {
    const need = answers.partnerNeed ?? 'co_contracting';
    summaryLine_en =
      'Connect for operational subcontracting, co-contracting consortiums, or commercial partnerships — clearly separated from debt applications.';
    summaryLine_fr =
      'Identifiez sous-traitants, groupements de cotraitance ou partenaires commerciaux, séparément des demandes de crédit.';

    const routeMap: Record<string, { to: string; title_en: string; title_fr: string }> = {
      find_subcontractor: { to: '/collaboration/subcontractors', title_en: 'Find a Specialized Subcontractor', title_fr: 'Rechercher un sous-traitant spécialisé' },
      subcontracting_opps: { to: '/collaboration/opportunities', title_en: 'Subcontracting Opportunities Board', title_fr: 'Bourse aux opportunités de sous-traitance' },
      co_contracting: { to: '/collaboration/join-project', title_en: 'Co-Contracting & Consortium Projects', title_fr: 'Cotraitance & Groupements d’entreprises' },
      commercial_partner: { to: '/collaboration/partners', title_en: 'Business & Industrial Partner Directory', title_fr: 'Annuaire partenaires commerciaux et industriels' },
    };
    const picked = routeMap[need];

    cards.push({
      id: `collab-${need}`,
      name_en: picked.title_en,
      name_fr: picked.title_fr,
      categoryLabel_en: 'Collaboration · Operational Partnerships',
      categoryLabel_fr: 'Collaboration · Partenariats opérationnels',
      instrumentNature_en: 'Collaboration workspace',
      instrumentNature_fr: 'Espace de collaboration',
      simpleExplanation_en: 'Browse or structure subcontracting packages, co-contracting consortiums, and operational business cooperation.',
      simpleExplanation_fr: 'Consultez ou publiez des besoins de sous-traitance, cotraitance en consortium et coopération industrielle.',
      whyFits_en: ['Directly opens the collaboration workflow corresponding to your partner search.'],
      whyFits_fr: ['Ouvre directement le module de collaboration correspondant à votre recherche.'],
      conditionsToVerify_en: ['Entries include prototype demonstration examples; verify counterparty credentials independently.'],
      conditionsToVerify_fr: ['Contient des exemples de démonstration ; vérifiez toujours les références du partenaire.'],
      requiredDocuments_en: ['Technical scope & delivery timeline', 'Required certifications or insurance'],
      requiredDocuments_fr: ['Cahier des charges technique et planning', 'Certifications et assurances requises'],
      configuredProviders: [],
      primaryAction: { label_en: 'Open Collaboration Module', label_fr: 'Ouvrir le module Collaboration', to: picked.to, status: 'prototype' },
      secondaryAction: { label_en: 'Explore Triangular Financing Explainer', label_fr: 'Découvrir le financement triangulaire', to: '/collaboration/triangular-financing', status: 'available' },
    });

    if (need === 'co_contracting' || need === 'find_subcontractor') {
      cards.push(
        buildPublicSolutionCard(
          'surety-bond',
          ['Consortium tenders frequently require bid or performance guarantees alongside technical agreements.'],
          ['Les appels d’offres en groupement exigent souvent des cautions de soumission ou de bonne exécution.'],
          effectiveCountry
        )
      );
    }
  } else if (obj === 'buy-sell-value-company') {
    const intent = answers.maIntent ?? 'buy_company';
    summaryLine_en =
      'Dedicated end-to-end M&A deal rooms and certified valuations remain marked Planned; use our existing Due Diligence, Acquisition Financing, and Advisor modules today.';
    summaryLine_fr =
      'Les salles de marché M&A et modules dédiés de valorisation restent marqués Prévu ; utilisez dès aujourd’hui nos espaces de Due Diligence, financement d’acquisition et annuaire de conseils.';

    cards.push({
      id: 'ma-growth-dd',
      name_en: 'Growth & Transactions — Due Diligence Framing',
      name_fr: 'Croissance & Transactions — Préparation Due Diligence',
      categoryLabel_en: 'Business Transactions · Preparation Hub (Prototype)',
      categoryLabel_fr: 'Opérations sur entreprise · Préparation (Prototype)',
      instrumentNature_en: 'Transaction preparation',
      instrumentNature_fr: 'Préparation de transaction',
      simpleExplanation_en:
        'Organize financial history, governance documents, and indicative transaction checklists ahead of buyer, seller, or advisor discussions.',
      simpleExplanation_fr:
        'Structurez historique comptable, documentation juridique et listes de contrôle avant tout échange avec acheteurs, cédants ou conseils.',
      whyFits_en: ['Available now to organize your transaction file without waiting for future M&A modules.'],
      whyFits_fr: ['Utilisable dès maintenant pour structurer votre dossier en amont d’une cession ou reprise.'],
      conditionsToVerify_en: ['Indicative framing only — does not constitute a certified appraisal or regulated M&A brokerage.'],
      conditionsToVerify_fr: ['Cadrage indicatif uniquement — ne remplace pas une expertise comptable ou évaluation certifiée.'],
      requiredDocuments_en: ['3–5 years audited financial statements', 'Cap table, corporate bylaws & key customer contracts', 'Asset & debt schedule'],
      requiredDocuments_fr: ['3 à 5 derniers exercices comptables complets', 'Statuts, répartition du capital et contrats clés', 'État des actifs et de l’endettement'],
      configuredProviders: [],
      primaryAction: { label_en: 'Open Due Diligence Framing Hub', label_fr: 'Ouvrir l’espace Due Diligence', to: '/growth?intent=due-diligence', status: 'prototype' },
      secondaryAction: { label_en: 'Browse M&A & Accounting Advisors', label_fr: 'Consulter les conseils en transmission', to: '/resources?tab=experts', status: 'prototype' },
    });

    if (intent === 'buy_company') {
      const acqCard = buildTaxonomyCard(
        'business-acquisition-loan',
        profile,
        effectiveCountry,
        ['If you are acquiring a target company, structure senior acquisition debt alongside equity.'],
        ['Pour financer une reprise, associez prêt d’acquisition senior et apport en fonds propres.']
      );
      if (acqCard) cards.push(acqCard);
    }

    cards.push({
      id: 'ma-planned-notice',
      name_en:
        intent === 'buy_company'
          ? 'Dedicated M&A Acquisition Deal Flow (Planned)'
          : intent === 'sell_company'
          ? 'Dedicated Business Transfer Deal Room (Planned)'
          : 'Dedicated Automated Valuation Workspace (Planned)',
      name_fr:
        intent === 'buy_company'
          ? 'Espace dédié Reprise & Deal Flow M&A (Prévu)'
          : intent === 'sell_company'
          ? 'Espace dédié Cession & Transmission (Prévu)'
          : 'Module dédié d’Évaluation d’entreprise (Prévu)',
      categoryLabel_en: 'Roadmap · Planned Module',
      categoryLabel_fr: 'Feuille de route · Module Prévu',
      instrumentNature_en: 'Planned platform workflow',
      instrumentNature_fr: 'Module prévu sur la feuille de route',
      simpleExplanation_en:
        'Full deal-matching rooms and structured valuation calculators are on the platform roadmap; use Financial Diagnostic and Experts Directory in the meantime.',
      simpleExplanation_fr:
        'Les espaces dédiés de mise en relation M&A et d’évaluation automatisée sont prévus ; utilisez le Diagnostic financier et l’Annuaire d’experts en attendant.',
      whyFits_en: ['Shown transparently so you know what is live today vs. planned for a later release.'],
      whyFits_fr: ['Affiché en toute transparence pour distinguer les modules actifs des évolutions prévues.'],
      conditionsToVerify_en: ['Regulated M&A execution and legal escrow remain handled by licensed intermediaries.'],
      conditionsToVerify_fr: ['L’exécution réglementée et le séquestre restent assurés par des intermédiaires agréés.'],
      requiredDocuments_en: ['Multi-year Financial Diagnostic statements'],
      requiredDocuments_fr: ['États financiers pluriannuels du Diagnostic'],
      configuredProviders: [],
      primaryAction: {
        label_en: profile.isAuthenticated ? 'Open Financial Diagnostic instead' : 'Explore Free Financial Tools',
        label_fr: profile.isAuthenticated ? 'Ouvrir le Diagnostic financier' : 'Ouvrir les outils financiers',
        to: profile.isAuthenticated ? '/business/diagnostic' : '/resources?tab=tools',
        status: 'planned',
      },
    });
  } else if (obj === 'find-professional-support') {
    const sup = answers.supportType ?? 'accountant_advisor';
    summaryLine_en =
      'Combine independent accounting & finance specialists, open SME playbooks, or verified institutional directories.';
    summaryLine_fr =
      'Accédez à l’annuaire de professionnels du chiffre, aux guides pratiques PME ou aux répertoires d’institutions financières.';

    cards.push(
      {
        id: 'expert-directory',
        name_en: 'Accountants, Financial Advisors & Consultants Directory',
        name_fr: 'Annuaire Experts-comptables, Conseillers & Consultants',
        categoryLabel_en: 'Advisory · Reference Directory',
        categoryLabel_fr: 'Conseil · Annuaire de référence',
        instrumentNature_en: 'External advisory',
        instrumentNature_fr: 'Accompagnement indépendant',
        simpleExplanation_en: 'Browse representative accounting, corporate finance, tax, and strategy specialist profiles.',
        simpleExplanation_fr: 'Parcourez les profils d’experts-comptables, directeurs financiers, fiscalistes et consultants stratégiques.',
        whyFits_en: [
          sup === 'accountant_advisor'
            ? 'Matches your request for independent financial or legal preparation support.'
            : 'Useful when you need external sign-off or structured dossier preparation.',
        ],
        whyFits_fr: [
          sup === 'accountant_advisor'
            ? 'Correspond à votre recherche d’un professionnel indépendant.'
            : 'Utile pour valider vos comptes ou préparer un dossier bancaire complet.',
        ],
        conditionsToVerify_en: ['Directory entries are illustrative reference profiles; engagement terms are set independently.'],
        conditionsToVerify_fr: ['Les fiches sont fournies à titre indicatif ; les mandats sont conclus librement avec chaque cabinet.'],
        requiredDocuments_en: ['Brief project summary & preferred jurisdiction'],
        requiredDocuments_fr: ['Synthèse du besoin et pays concerné'],
        configuredProviders: [],
        primaryAction: { label_en: 'Open Advisor & Expert Directory', label_fr: 'Consulter l’annuaire des experts', to: '/resources?tab=experts', status: 'prototype' },
      },
      {
        id: 'sme-playbooks',
        name_en: 'Business Support Playbooks & Financial Education',
        name_fr: 'Guides d’appui PME & Éducation financière',
        categoryLabel_en: 'Resources · Free Knowledge Centre',
        categoryLabel_fr: 'Ressources · Centre de connaissances gratuit',
        instrumentNature_en: 'Educational guides',
        instrumentNature_fr: 'Guides pratiques',
        simpleExplanation_en: 'Access practical guidance on business formation, cash management, banking negotiations, and the 10-part Business Plan blueprint.',
        simpleExplanation_fr: 'Consultez nos guides sur la création, la trésorerie, la relation bancaire et la trame de Business Plan en 10 parties.',
        whyFits_en: ['Available immediately with zero login required.'],
        whyFits_fr: ['Accessible immédiatement sans inscription.'],
        conditionsToVerify_en: ['General educational guidance only; confirm local tax or legal specifics locally.'],
        conditionsToVerify_fr: ['Contenus pédagogiques généraux ; confirmez les aspects fiscaux ou juridiques localement.'],
        requiredDocuments_en: ['No documents required to read guides'],
        requiredDocuments_fr: ['Aucun document requis pour consulter les guides'],
        configuredProviders: [],
        primaryAction: { label_en: 'Open Business Support Centre', label_fr: 'Ouvrir le Centre d’appui PME', to: '/resources?tab=support', status: 'available' },
        secondaryAction: { label_en: 'Open Financial Education Library', label_fr: 'Ouvrir l’éducation financière', to: '/resources?tab=education', status: 'available' },
      },
      {
        id: 'institutional-directories',
        name_en: 'Banks, Guarantee Funds & Export Agency Directories',
        name_fr: 'Établissements financiers, fonds de garantie & agences export',
        categoryLabel_en: 'Institutions · Public & Lender Ecosystem',
        categoryLabel_fr: 'Établissements · Écosystème financier',
        instrumentNature_en: 'Institutional reference',
        instrumentNature_fr: 'Référentiel institutionnel',
        simpleExplanation_en: 'Inspect how banks, guarantee funds, and credit insurers participate in the ecosystem and browse verified ECA/insurer directories.',
        simpleExplanation_fr: 'Découvrez le rôle des banques, fonds de garantie et assureurs-crédit, et consultez l’annuaire des agences export.',
        whyFits_en: ['Connects you directly to institutional directories across 12 priority countries.'],
        whyFits_fr: ['Donne accès aux annuaires institutionnels sur nos 12 marchés prioritaires.'],
        conditionsToVerify_en: ['Eligibility and underwriting terms are decided independently by each institution.'],
        conditionsToVerify_fr: ['Les critères d’éligibilité et décisions d’octroi relèvent de chaque établissement.'],
        requiredDocuments_en: ['Company registration country & financing objective'],
        requiredDocuments_fr: ['Pays d’immatriculation et objectif'],
        configuredProviders: [],
        primaryAction: { label_en: 'Browse Insurance & ECA Directory', label_fr: 'Voir l’annuaire assureurs & ECA', to: '/providers', status: 'available' },
        secondaryAction: { label_en: 'For Institutions Portal', label_fr: 'Espace Établissements', to: '/institutions', status: 'available' },
      }
    );
  }

  const taxonomyIds = cards.map((c) => c.taxonomyId).filter((x): x is string => Boolean(x));
  const compareLink =
    taxonomyIds.length >= 2 && profile.isAuthenticated
      ? {
          label_en: `Open full workspace comparison (${taxonomyIds.slice(0, 3).length} mechanisms)`,
          label_fr: `Ouvrir le comparateur complet (${taxonomyIds.slice(0, 3).length} mécanismes)`,
          to: `/business/financing/compare?ids=${encodeURIComponent(taxonomyIds.slice(0, 3).join(','))}`,
        }
      : cards.some((c) => c.id.includes('guarantee') || c.id.includes('insurance'))
      ? {
          label_en: 'Open Guarantees & Protection comparison',
          label_fr: 'Ouvrir le comparateur Garanties & Protection',
          to: '/guarantees/compare',
        }
      : undefined;

  const compareRows = cards.slice(0, 3).map((c) => ({
    id: c.id,
    name_en: c.name_en,
    name_fr: c.name_fr,
    family_en: c.categoryLabel_en,
    family_fr: c.categoryLabel_fr,
    duration_en: c.typicalDuration_en ?? 'Depends on project scope',
    duration_fr: c.typicalDuration_fr ?? 'Selon le périmètre du projet',
    security_en: c.collateralSummary_en ?? 'Varies by institution',
    security_fr: c.collateralSummary_fr ?? 'Varie selon l’établissement',
    keyNote_en: c.conditionsToVerify_en[0] ?? 'Confirm eligibility directly.',
    keyNote_fr: c.conditionsToVerify_fr[0] ?? 'Éligibilité à confirmer auprès de l’établissement.',
  }));

  return {
    summaryLine_en,
    summaryLine_fr,
    distinctionNotice_en,
    distinctionNotice_fr,
    solutions: cards,
    compareLink,
    compareRows,
  };
}
