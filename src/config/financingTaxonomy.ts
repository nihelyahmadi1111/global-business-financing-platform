import { findWorldCountry } from '../data/worldCountries.ts';
import type { FinancingProduct, FinancingType } from '../types/domain.ts';

export type FinancingFamilyId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export type FinancingNature =
  | 'Debt'
  | 'Receivables'
  | 'Asset-backed'
  | 'Trade finance'
  | 'Hybrid'
  | 'Equity'
  | 'Debt / Equity';

export type FinancingPurposeId =
  | 'short_term_cash'
  | 'get_paid_earlier'
  | 'equipment_vehicles'
  | 'buildings_real_estate'
  | 'international_trade'
  | 'growth_rd_hiring'
  | 'buy_company'
  | 'equity_non_bank';

export type FinancingTimingChoice = 'urgent' | '1_3_months' | '3_plus_months';
export type FinancingAssetChoice =
  | 'b2b_invoices'
  | 'equipment_real_estate'
  | 'inventory_po'
  | 'none_growth';

export const PLATFORM_FINANCING_DISCLAIMER = {
  en: 'The platform helps you discover, prepare, apply and communicate. Financing decisions are made by institutions.',
  fr: 'La plateforme vous aide à découvrir, préparer, déposer et suivre votre demande. Les décisions de financement sont prises par les établissements.',
} as const;

export const MISSING_PROVIDER_INFO_TEXT = {
  en: 'Contact provider to confirm',
  fr: 'À confirmer auprès du prestataire',
} as const;

export interface FinancingFamilyMeta {
  id: FinancingFamilyId;
  code: string;
  name_en: string;
  name_fr: string;
  whenRight_en: string;
  whenRight_fr: string;
  summary_en: string;
  summary_fr: string;
}

export interface FinancingRelationRef {
  id: string;
  relation: 'often combined with' | 'do not confuse with';
  note_en: string;
  note_fr: string;
}

export interface FinancingTaxonomyItem {
  id: string;
  familyId: FinancingFamilyId;
  name_en: string;
  name_fr: string;
  nature: FinancingNature;
  nature_fr: string;
  purpose_en: string;
  purpose_fr: string;
  duration_en: string;
  duration_fr: string;
  mechanism_en: string;
  mechanism_fr: string;
  suitableNeeds: FinancingPurposeId[];
  plainExplanation_en: string;
  plainExplanation_fr: string;
  typicalConsiderations_en: string[];
  typicalConsiderations_fr: string[];
  relatedIds: FinancingRelationRef[];
  mappedFinancingType: FinancingType;
  requiresCollateralSection?: boolean;
  supportsGuaranteeComplement?: boolean;
  supportsCreditInsuranceComplement?: boolean;
  supportsBusinessPlanLink?: boolean;
  linksToTriangularFinancing?: boolean;
  linksToAcquisitionDueDiligence?: boolean;
  countryOverlay?: {
    countries: string[];
    onlyTheseCountries?: boolean;
    note_en: string;
    note_fr: string;
  };
  providers: string[];
}

export const FINANCING_FAMILIES: FinancingFamilyMeta[] = [
  {
    id: 'A',
    code: 'Family A',
    name_en: 'Short-term cash-flow credit',
    name_fr: 'Crédits de trésorerie',
    whenRight_en:
      'When your business faces temporary timing gaps between customer collections and supplier or payroll outflows.',
    whenRight_fr:
      'Lorsque votre entreprise traverse un décalage temporaire entre les encaissements clients et les décaissements fournisseurs ou salaires.',
    summary_en: 'Flexible operating facilities generally structured for short cycles under 12 to 18 months.',
    summary_fr: 'Concours bancaires souples généralement structurés sur des cycles courts (moins de 12 à 18 mois).',
  },
  {
    id: 'B',
    code: 'Family B',
    name_en: 'Receivables finance',
    name_fr: 'Financement des créances',
    whenRight_en:
      'When you deliver to creditworthy B2B or public clients on 30 to 90+ day payment terms and want liquidity upon invoicing.',
    whenRight_fr:
      'Lorsque vous facturez des clients professionnels ou publics avec des délais de paiement (30 à 90+ jours) et souhaitez encaisser plus tôt.',
    summary_en: 'Advance cash against verified unpaid invoices, often paired with collection or credit insurance.',
    summary_fr: 'Mobilisation immédiate de factures clients vérifiées, souvent complétée par la gestion du recouvrement ou l’assurance-crédit.',
  },
  {
    id: 'C',
    code: 'Family C',
    name_en: 'Medium and long-term loans',
    name_fr: 'Crédits d’investissement',
    whenRight_en:
      'When acquiring productive equipment, commercial premises, R&D capabilities, or another business over multiple years.',
    whenRight_fr:
      'Pour financer des machines, locaux professionnels, programmes R&D ou l’acquisition d’une entreprise sur plusieurs années.',
    summary_en: 'Amortizing debt facilities repaid over 2 to 15+ years from operating cash flows.',
    summary_fr: 'Prêts amortissables remboursés sur 2 à 15+ ans grâce aux flux d’exploitation générés.',
  },
  {
    id: 'D',
    code: 'Family D',
    name_en: 'Leasing',
    name_fr: 'Crédit-bail / location financière',
    whenRight_en:
      'When you want to use an asset or building immediately without paying the full purchase price upfront, preserving cash.',
    whenRight_fr:
      'Pour utiliser immédiatement un équipement ou un immeuble sans immobiliser la totalité de votre trésorerie au départ.',
    summary_en: 'Asset-backed arrangements where the lessor holds legal ownership during the lease term.',
    summary_fr: 'Financements adossés à l’actif où le bailleur conserve la propriété juridique pendant la durée du contrat.',
  },
  {
    id: 'E',
    code: 'Family E',
    name_en: 'Trade finance',
    name_fr: 'Financement du commerce international',
    whenRight_en:
      'When buying from foreign suppliers, fulfilling large export contracts, or bridging cross-border shipping cycles.',
    whenRight_fr:
      'Pour sécuriser des achats fournisseurs à l’étranger, exécuter des contrats export ou financer les cycles d’expédition.',
    summary_en: 'Documentary instruments and structured contract facilities reducing cross-border settlement risk.',
    summary_fr: 'Instruments documentaires et financements de cycle import/export réduisant le risque de règlement international.',
  },
  {
    id: 'F',
    code: 'Family F',
    name_en: 'Other mechanisms',
    name_fr: 'Autres financements',
    whenRight_en:
      'When traditional bank debt alone does not fit high growth, recurring-revenue models, or long-term capital needs.',
    whenRight_fr:
      'Lorsque l’endettement bancaire classique seul ne suffit pas pour une forte croissance, des revenus récurrents ou des besoins en fonds propres.',
    summary_en: 'Revenue-linked capital, participatory platforms, and equity or quasi-equity investors.',
    summary_fr: 'Financements indexés sur le chiffre d’affaires, plateformes participatives et investisseurs en capital ou quasi-fonds propres.',
  },
];

export const FINANCING_TAXONOMY_ITEMS: FinancingTaxonomyItem[] = [
  // =========================================================================
  // FAMILY A — SHORT-TERM CASH-FLOW CREDIT
  // =========================================================================
  {
    id: 'authorized-overdraft',
    familyId: 'A',
    name_en: 'Authorized overdraft',
    name_fr: 'Découvert autorisé',
    nature: 'Debt',
    nature_fr: 'Dette',
    purpose_en: 'Cover minor, unpredictable day-to-day account dips.',
    purpose_fr: 'Couvrir de légers décalages ponctuels sur le compte courant.',
    duration_en: 'Days to a few weeks (annual review)',
    duration_fr: 'Quelques jours à quelques semaines (revue annuelle)',
    mechanism_en: 'Pre-agreed negative balance limit on your operating bank account; interest applies only to utilized days.',
    mechanism_fr: 'Plafond débiteur convenu sur le compte courant ; intérêts facturés uniquement sur les montants et jours utilisés.',
    suitableNeeds: ['short_term_cash'],
    plainExplanation_en:
      'An authorized overdraft gives your current account a negotiated buffer so routine timing differences do not trigger rejected payments.',
    plainExplanation_fr:
      'Le découvert autorisé offre une marge de souplesse négociée sur votre compte professionnel pour absorber les décalages courants de trésorerie.',
    typicalConsiderations_en: [
      'Limit, renewal fees, and interest rate vary by institution.',
      'Not designed to finance multi-year investments or structural losses.',
    ],
    typicalConsiderations_fr: [
      'Le plafond, les commissions et le taux d’intérêt varient selon l’établissement.',
      'Inadapté au financement d’investissements pluriannuels ou d’un déficit structurel.',
    ],
    relatedIds: [
      {
        id: 'short-term-cash-facility',
        relation: 'do not confuse with',
        note_en: 'Cash facilities cover very brief peak dips (days), whereas overdrafts sit permanently at a capped ceiling.',
        note_fr: 'La facilité de caisse vise des pointes de quelques jours, alors que le découvert autorisé couvre un besoin récurrent plafonné.',
      },
      {
        id: 'revolving-credit-line',
        relation: 'often combined with',
        note_en: 'Larger working-capital draws are often structured under a formal revolving credit line.',
        note_fr: 'Les tirages de fonds de roulement plus importants relèvent souvent d’une ligne de crédit confirmée.',
      },
    ],
    mappedFinancingType: 'credit_line',
    supportsGuaranteeComplement: true,
    providers: [],
  },
  {
    id: 'short-term-cash-facility',
    familyId: 'A',
    name_en: 'Short-term cash facility',
    name_fr: 'Facilité de caisse',
    nature: 'Debt',
    nature_fr: 'Dette',
    purpose_en: 'Bridge brief end-of-month payroll, VAT, or supplier peaks.',
    purpose_fr: 'Passer des pointes brèves de fin de mois (salaires, TVA, échéances fournisseurs).',
    duration_en: 'A few days per month (typically <= 15 days consecutively)',
    duration_fr: 'Quelques jours par mois (généralement <= 15 jours consécutifs)',
    mechanism_en: 'Temporary debit authorization expecting the operating account to return to credit rapidly once client receipts clear.',
    mechanism_fr: 'Autorisation ponctuelle permettant au compte de rester brièvement débiteur avant le retour rapide des encaissements.',
    suitableNeeds: ['short_term_cash'],
    plainExplanation_en:
      'Used when cash inflows and outflows are balanced overall over the month, but payroll or tax deadlines arrive days before customer payments.',
    plainExplanation_fr:
      'Utile lorsque votre trésorerie est équilibrée sur le mois mais que les salaires ou charges tombent quelques jours avant les règlements clients.',
    typicalConsiderations_en: [
      'Account must regularly return to positive territory; exact usage rules vary by institution.',
      'Pricing and utilization commissions vary by institution.',
    ],
    typicalConsiderations_fr: [
      'Le compte doit redevenir créditeur régulièrement ; les règles exactes varient selon l’établissement.',
      'Les conditions tarifaires et commissions varient selon l’établissement.',
    ],
    relatedIds: [
      {
        id: 'authorized-overdraft',
        relation: 'do not confuse with',
        note_en: 'Intended strictly for ultra-short timing mismatches rather than multi-week cash gaps.',
        note_fr: 'Destinée uniquement aux pointes de quelques jours et non aux besoins sur plusieurs semaines.',
      },
    ],
    mappedFinancingType: 'credit_line',
    providers: [],
  },
  {
    id: 'revolving-credit-line',
    familyId: 'A',
    name_en: 'Revolving credit line',
    name_fr: 'Ligne de crédit renouvelable',
    nature: 'Debt',
    nature_fr: 'Dette',
    purpose_en: 'Maintain committed working-capital liquidity you can draw and repay repeatedly.',
    purpose_fr: 'Disposer d’une réserve de fonds de roulement confirmée, utilisable et remboursable selon vos besoins.',
    duration_en: '6 to 24 months (renewable, varies by institution)',
    duration_fr: '6 à 24 mois (renouvelable, varie selon l’établissement)',
    mechanism_en: 'Committed credit envelope drawn in tranches and replenished as principal is repaid.',
    mechanism_fr: 'Enveloppe confirmée tirée par tranches et reconstituée au fil des remboursements en capital.',
    suitableNeeds: ['short_term_cash', 'growth_rd_hiring'],
    plainExplanation_en:
      'A committed revolving credit line gives predictable working-capital flexibility for inventory buildup, hiring ramps, or contract mobilization.',
    plainExplanation_fr:
      'Une ligne de crédit renouvelable offre une visibilité fiable sur votre fonds de roulement pour absorber la croissance ou la reconstitution de stocks.',
    typicalConsiderations_en: [
      'May include a commitment fee on undrawn amounts and financial covenants; terms vary by institution.',
      'Often paired with cash-flow forecasts and periodic reporting.',
    ],
    typicalConsiderations_fr: [
      'Peut comporter une commission d’engagement sur la part non tirée et des ratios à respecter ; conditions variables selon l’établissement.',
      'Requiert généralement un prévisionnel de trésorerie à 12 mois.',
    ],
    relatedIds: [
      {
        id: 'invoice-discounting',
        relation: 'often combined with',
        note_en: 'Businesses with B2B receivables often pair a credit line with invoice mobilization.',
        note_fr: 'Souvent combinée avec l’escompte ou la mobilisation de créances pour optimiser le BFR.',
      },
      {
        id: 'equipment-machinery-loan',
        relation: 'do not confuse with',
        note_en: 'Use amortizing term loans for multi-year fixed assets rather than a revolving working-capital line.',
        note_fr: 'Ne pas confondre avec un crédit d’investissement amortissable dédié aux immobilisations.',
      },
    ],
    mappedFinancingType: 'credit_line',
    supportsGuaranteeComplement: true,
    requiresCollateralSection: true,
    providers: [],
  },
  {
    id: 'seasonal-credit',
    familyId: 'A',
    name_en: 'Seasonal credit',
    name_fr: 'Crédit de campagne',
    nature: 'Debt',
    nature_fr: 'Dette',
    purpose_en: 'Finance peak inventory, production, or staffing ahead of a seasonal sales cycle.',
    purpose_fr: 'Financer la constitution de stocks ou la production avant une période de ventes saisonnière.',
    duration_en: '3 to 9 months aligned to the seasonal cycle',
    duration_fr: '3 à 9 mois calés sur le cycle saisonnier',
    mechanism_en: 'Short-term credit drawn during build-up months and repaid directly from peak-season sales receipts.',
    mechanism_fr: 'Concours tiré pendant la phase préparatoire et remboursé lors des encaissements de haute saison.',
    suitableNeeds: ['short_term_cash'],
    plainExplanation_en:
      'Built for businesses in tourism, agriculture, retail, or specialized manufacturing where expenses concentrate months before peak revenue.',
    plainExplanation_fr:
      'Adapté aux activités saisonnières (tourisme, agroalimentaire, distribution, industrie) où les dépenses précèdent de plusieurs mois les ventes.',
    typicalConsiderations_en: [
      'Requires monthly seasonality cash-flow projections; eligibility and collateral vary by institution.',
    ],
    typicalConsiderations_fr: [
      'Nécessite un plan de trésorerie mensuel montrant le cycle saisonnier ; conditions variables selon l’établissement.',
    ],
    relatedIds: [
      {
        id: 'revolving-credit-line',
        relation: 'do not confuse with',
        note_en: 'Seasonal credit specifically peaks and clears to zero at the end of the campaign.',
        note_fr: 'Le crédit de campagne est calé sur un cycle précis et doit se dénouer en fin de saison.',
      },
    ],
    mappedFinancingType: 'credit_line',
    supportsGuaranteeComplement: true,
    providers: [],
  },
  {
    id: 'bridge-loan',
    familyId: 'A',
    name_en: 'Bridge loan',
    name_fr: 'Crédit relais',
    nature: 'Debt',
    nature_fr: 'Dette',
    purpose_en: 'Bridge a confirmed upcoming cash inflow (asset sale, grant disbursement, or long-term closing).',
    purpose_fr: 'Relayer une rentrée de fonds certaine et attendue (cession d’actif, subvention, financement long terme).',
    duration_en: '3 to 18 months until the expected inflow settles',
    duration_fr: '3 à 18 mois jusqu’à l’encaissement attendu',
    mechanism_en: 'Short-term advance repaid in a bullet lump sum once the identified underlying transaction closes.',
    mechanism_fr: 'Avance court terme remboursée en une fois lors de la réalisation de l’opération sous-jacente.',
    suitableNeeds: ['short_term_cash', 'buildings_real_estate'],
    plainExplanation_en:
      'Allows you to proceed with a committed transaction while waiting for a documented sale, subsidy, or capital event to clear.',
    plainExplanation_fr:
      'Permet d’engager une opération sans attendre l’encaissement effectif d’une cession ou d’une aide déjà notifiée.',
    typicalConsiderations_en: [
      'Institutions typically ask for signed proof of the upcoming inflow; terms and guarantees vary by institution.',
    ],
    typicalConsiderations_fr: [
      'Les établissements demandent généralement des justificatifs probants de la rentrée attendue ; conditions variables selon l’établissement.',
    ],
    relatedIds: [
      {
        id: 'commercial-real-estate-loan',
        relation: 'often combined with',
        note_en: 'Frequently used ahead of long-term real-estate or equipment loan closing.',
        note_fr: 'Fréquemment utilisé en attente du déblocage d’un prêt immobilier ou de la vente d’un actif.',
      },
    ],
    mappedFinancingType: 'debt_loan',
    requiresCollateralSection: true,
    providers: [],
  },

  // =========================================================================
  // FAMILY B — RECEIVABLES FINANCE
  // =========================================================================
  {
    id: 'factoring',
    familyId: 'B',
    name_en: 'Factoring',
    name_fr: 'Affacturage',
    nature: 'Receivables',
    nature_fr: 'Créances',
    purpose_en: 'Convert B2B customer invoices into immediate cash while outsourcing collection.',
    purpose_fr: 'Transformer vos factures clients B2B en trésorerie immédiate tout en déléguant le recouvrement.',
    duration_en: 'Ongoing facility tied to invoice maturities (30–120 days)',
    duration_fr: 'Programme continu calé sur l’échéance des factures (30–120 jours)',
    mechanism_en: 'A factor purchases or advances against approved customer invoices (often 80%–90% upfront) and manages collection.',
    mechanism_fr: 'Un factor finance vos factures clients validées (souvent 80 % à 90 % sous 24–48 h) et assure le suivi du règlement.',
    suitableNeeds: ['get_paid_earlier', 'short_term_cash'],
    plainExplanation_en:
      'Ideal for fast-growing B2B companies waiting 30–90+ days for large customers to pay, turning sales directly into working capital.',
    plainExplanation_fr:
      'Idéal pour les entreprises B2B en croissance attendant 30 à 90+ jours le règlement de leurs clients, transformant le chiffre d’affaires en liquidités.',
    typicalConsiderations_en: [
      'Advance rate, non-recourse vs. recourse options, and debtor concentration caps vary by institution.',
      'Debtor notification is standard unless confidential factoring is agreed.',
    ],
    typicalConsiderations_fr: [
      'La quotité financée, le recours ou non-recours et les plafonds par débiteur varient selon l’établissement.',
      'La notification aux clients est usuelle sauf contrat d’affacturage confidentiel.',
    ],
    relatedIds: [
      {
        id: 'invoice-discounting',
        relation: 'do not confuse with',
        note_en: 'Factoring normally includes collection management and optional insolvency cover, whereas discounting leaves collection with you.',
        note_fr: 'L’affacturage inclut souvent gestion du poste clients et assurance contre l’impayé, contrairement à l’escompte simple.',
      },
      {
        id: 'reverse-factoring',
        relation: 'often combined with',
        note_en: 'Suppliers of large anchor buyers may benefit from buyer-led reverse factoring.',
        note_fr: 'Si votre donneur d’ordre porte un programme acheteur, vérifiez également l’affacturage inversé.',
      },
    ],
    mappedFinancingType: 'factoring',
    supportsCreditInsuranceComplement: true,
    providers: [],
  },
  {
    id: 'reverse-factoring',
    familyId: 'B',
    name_en: 'Reverse factoring (supply chain finance)',
    name_fr: 'Affacturage inversé',
    nature: 'Receivables',
    nature_fr: 'Créances',
    purpose_en: 'Enable suppliers to get paid early based on a large buyer’s credit standing.',
    purpose_fr: 'Permettre aux fournisseurs d’être payés plus tôt grâce à la solidité financière d’un grand acheteur.',
    duration_en: 'Aligned with approved supplier invoice terms (30–120 days)',
    duration_fr: 'Calé sur les échéances de factures validées (30–120 jours)',
    mechanism_en: 'Triangular programme initiated by an anchor buyer confirming approved invoices so the bank pays the supplier early.',
    mechanism_fr: 'Programme tripartite où l’acheteur confirme les factures approuvées afin que la banque règle le fournisseur de manière anticipée.',
    suitableNeeds: ['get_paid_earlier'],
    plainExplanation_en:
      'When your company supplies a large corporate or public buyer, reverse factoring lets you receive early settlement at terms linked to the buyer’s risk.',
    plainExplanation_fr:
      'Lorsque vous fournissez un grand donneur d’ordre, ce montage tripartite vous permet d’être réglé rapidement sur la base de la signature de l’acheteur.',
    typicalConsiderations_en: [
      'Requires the anchor buyer’s participation and invoice confirmation workflow; pricing varies by institution.',
    ],
    typicalConsiderations_fr: [
      'Requiert l’adhésion du donneur d’ordre et la validation des factures ; tarification variable selon l’établissement.',
    ],
    relatedIds: [
      {
        id: 'factoring',
        relation: 'do not confuse with',
        note_en: 'Standard factoring is initiated by the supplier on its own debtors; reverse factoring is anchored by a large buyer.',
        note_fr: 'L’affacturage classique est initié par le vendeur ; l’affacturage inversé est structuré autour d’un grand acheteur.',
      },
    ],
    mappedFinancingType: 'invoice_finance',
    linksToTriangularFinancing: true,
    supportsCreditInsuranceComplement: true,
    providers: [],
  },
  {
    id: 'invoice-discounting',
    familyId: 'B',
    name_en: 'Invoice discounting',
    name_fr: 'Escompte commercial / mobilisation de factures',
    nature: 'Receivables',
    nature_fr: 'Créances',
    purpose_en: 'Unlock cash on specific customer invoices while keeping client relationship & collection in-house.',
    purpose_fr: 'Mobiliser des factures précises tout en conservant directement la relation commerciale et le recouvrement.',
    duration_en: 'Short-term (30 to 90 days per bill or invoice batch)',
    duration_fr: 'Court terme (30 à 90 jours par effet ou bordereau)',
    mechanism_en: 'Bank advances the discounted value of selected commercial bills or invoices while you remain responsible if a debtor defaults.',
    mechanism_fr: 'La banque avance le montant de traites ou factures cédées sous déduction d’agios, avec recours sur votre entreprise en cas d’impayé.',
    suitableNeeds: ['get_paid_earlier', 'short_term_cash'],
    plainExplanation_en:
      'Useful when you have strong internal collections and want occasional or selective financing against verified receivables without outsourcing ledger administration.',
    plainExplanation_fr:
      'Adapté aux PME maîtrisant leur recouvrement qui souhaitent financer ponctuellement des créances précises sans externaliser la relance.',
    typicalConsiderations_en: [
      'Usually provided with recourse; eligible debtors and discount margins vary by institution.',
    ],
    typicalConsiderations_fr: [
      'Généralement consenti avec recours ; les critères d’éligibilité et taux varient selon l’établissement.',
    ],
    relatedIds: [
      {
        id: 'factoring',
        relation: 'do not confuse with',
        note_en: 'Invoice discounting keeps collection and credit risk primarily with your company.',
        note_fr: 'L’escompte laisse la relance client à votre charge contrairement à l’affacturage complet.',
      },
    ],
    mappedFinancingType: 'invoice_finance',
    supportsCreditInsuranceComplement: true,
    providers: [],
  },
  {
    id: 'dailly-assignment',
    familyId: 'B',
    name_en: 'Dailly assignment (France)',
    name_fr: 'Cession Dailly (France)',
    nature: 'Receivables',
    nature_fr: 'Créances',
    purpose_en: 'Assign professional or public-sector receivables in France quickly to secure bank advances.',
    purpose_fr: 'Céder rapidement des créances professionnelles ou publiques en France en échange d’une avance bancaire.',
    duration_en: 'Aligned with assigned invoice or public contract terms',
    duration_fr: 'Calée sur l’échéance des créances ou marchés publics cédés',
    mechanism_en: 'French statutory bordereau transferring ownership of listed professional receivables to a credit institution.',
    mechanism_fr: 'Bordereau légal français transférant la propriété de créances professionnelles listées au profit d’un établissement de crédit.',
    suitableNeeds: ['get_paid_earlier'],
    plainExplanation_en:
      'In France, the Dailly mechanism provides a fast legal way to mobilize B2B or public procurement receivables directly with your bank.',
    plainExplanation_fr:
      'Mécanisme spécifique au droit français permettant de mobiliser rapidement des factures sur entreprises ou marchés publics via un bordereau simplifié.',
    typicalConsiderations_en: [
      'Available only for French-law receivables with licensed credit institutions; notification to debtor optional or formal depending on bank.',
    ],
    typicalConsiderations_fr: [
      'Réservé aux créances régies par le droit français auprès d’établissements habilités ; modalités variables selon l’établissement.',
    ],
    relatedIds: [
      {
        id: 'factoring',
        relation: 'do not confuse with',
        note_en: 'Dailly assignment is a legal credit security/advance with your bank rather than a full collection service.',
        note_fr: 'La cession Dailly est une mobilisation bancaire et non une gestion complète du poste clients comme l’affacturage.',
      },
    ],
    mappedFinancingType: 'invoice_finance',
    supportsCreditInsuranceComplement: true,
    countryOverlay: {
      countries: ['FR'],
      onlyTheseCountries: true,
      note_en: 'France only (Loi Dailly — Code monétaire et financier). Not applicable outside France.',
      note_fr: 'France uniquement (Loi Dailly — Code monétaire et financier). Non applicable hors de France.',
    },
    providers: [],
  },

  // =========================================================================
  // FAMILY C — MEDIUM AND LONG-TERM LOANS
  // =========================================================================
  {
    id: 'equipment-machinery-loan',
    familyId: 'C',
    name_en: 'Equipment & machinery loan',
    name_fr: 'Prêt équipement et matériel',
    nature: 'Debt',
    nature_fr: 'Dette',
    purpose_en: 'Purchase production machinery, IT systems, or commercial vehicles that your company will own outright.',
    purpose_fr: 'Acquérir des machines industrielles, équipements techniques ou véhicules professionnels en pleine propriété.',
    duration_en: '2 to 7 years (aligned with asset useful life)',
    duration_fr: '2 à 7 ans (aligné sur la durée d’amortissement du bien)',
    mechanism_en: 'Amortizing loan paid directly toward equipment acquisition, often secured by a pledge on the financed asset.',
    mechanism_fr: 'Prêt amortissable finançant l’acquisition du matériel, souvent garanti par un nantissement sur l’équipement ou une garantie de crédit.',
    suitableNeeds: ['equipment_vehicles'],
    plainExplanation_en:
      'Suitable when you want immediate legal ownership of machinery or vehicles and prefer fixed or predictable multi-year repayments.',
    plainExplanation_fr:
      'Adapté lorsque vous souhaitez être propriétaire immédiat du matériel et rembourser sur la durée de vie économique de l’investissement.',
    typicalConsiderations_en: [
      'Own contribution (often 10%–30%), pledge terms, and interest rates vary by institution.',
    ],
    typicalConsiderations_fr: [
      'L’apport demandé (souvent 10 %–30 %), les sûretés et le taux varient selon l’établissement.',
    ],
    relatedIds: [
      {
        id: 'equipment-leasing',
        relation: 'do not confuse with',
        note_en: 'With an equipment loan you own the asset from day one; with leasing the lessor holds title during the contract.',
        note_fr: 'Avec un prêt équipement vous êtes propriétaire dès l’achat ; en crédit-bail le bailleur reste propriétaire pendant le contrat.',
      },
    ],
    mappedFinancingType: 'equipment_finance',
    requiresCollateralSection: true,
    supportsGuaranteeComplement: true,
    providers: [],
  },
  {
    id: 'commercial-real-estate-loan',
    familyId: 'C',
    name_en: 'Commercial real-estate loan',
    name_fr: 'Prêt immobilier professionnel',
    nature: 'Debt',
    nature_fr: 'Dette',
    purpose_en: 'Buy, build, or renovate offices, warehouses, workshops, or retail premises.',
    purpose_fr: 'Acheter, construire ou rénover des bureaux, entrepôts, ateliers ou locaux commerciaux.',
    duration_en: '7 to 20 years (varies by institution and asset)',
    duration_fr: '7 à 20 ans (varie selon l’établissement et l’actif)',
    mechanism_en: 'Long-term amortizing loan typically secured by a mortgage or real-estate charge plus Borrower contribution.',
    mechanism_fr: 'Crédit long terme amortissable généralement adossé à une hypothèque ou sûreté réelle et un apport initial.',
    suitableNeeds: ['buildings_real_estate'],
    plainExplanation_en:
      'Helps businesses lock in long-term premises ownership and stabilize occupancy costs instead of paying commercial rent.',
    plainExplanation_fr:
      'Permet à l’entreprise de devenir propriétaire de ses locaux professionnels et de stabiliser ses charges immobilières à long terme.',
    typicalConsiderations_en: [
      'Independent property appraisal, down payment, and mortgage registration rules vary by institution and country.',
    ],
    typicalConsiderations_fr: [
      'Expertise immobilière, quotité d’apport et garanties hypothécaires varient selon l’établissement et le pays.',
    ],
    relatedIds: [
      {
        id: 'real-estate-leasing',
        relation: 'do not confuse with',
        note_en: 'Real-estate leasing offers up to 100% financing with a purchase option, while a mortgage loan transfers ownership immediately.',
        note_fr: 'Le crédit-bail immobilier évite parfois l’apport initial mais laisse la propriété au bailleur jusqu’à la levée d’option.',
      },
    ],
    mappedFinancingType: 'real_estate',
    requiresCollateralSection: true,
    supportsGuaranteeComplement: true,
    supportsBusinessPlanLink: true,
    providers: [],
  },
  {
    id: 'business-acquisition-loan',
    familyId: 'C',
    name_en: 'Business acquisition loan',
    name_fr: 'Prêt d’acquisition / reprise d’entreprise',
    nature: 'Debt',
    nature_fr: 'Dette',
    purpose_en: 'Finance the purchase of shares or business assets of an existing company.',
    purpose_fr: 'Financer le rachat de titres ou du fonds de commerce d’une entreprise existante.',
    duration_en: '5 to 7 years (typical senior acquisition debt, varies by institution)',
    duration_fr: '5 à 7 ans (dette senior de reprise usuelle, varie selon l’établissement)',
    mechanism_en: 'Medium-term term loan serviced by the target business’s future cash flows, usually alongside buyer equity and vendor or guarantee support.',
    mechanism_fr: 'Prêt moyen terme remboursé par la capacité bénéficiaire de la cible, combiné à un apport en fonds propres et souvent une garantie publique.',
    suitableNeeds: ['buy_company'],
    plainExplanation_en:
      'Used by entrepreneurs or growing SMEs acquiring a competitor, supplier, or succession-ready company.',
    plainExplanation_fr:
      'Conçu pour financer une opération de croissance externe ou de reprise d’entreprise en s’appuyant sur les flux futurs de la cible.',
    typicalConsiderations_en: [
      'Institutions review target due diligence, valuation multiple, buyer equity contribution, and post-acquisition DSCR.',
    ],
    typicalConsiderations_fr: [
      'Les banques examinent la due diligence cible, le multiple de valorisation, l’apport personnel et le DSCR post-reprise.',
    ],
    relatedIds: [
      {
        id: 'participatory-subordinated-loan',
        relation: 'often combined with',
        note_en: 'Often layered with subordinated debt or equity to bridge valuation and bank debt limits.',
        note_fr: 'Souvent combiné avec un prêt participatif ou des fonds propres pour compléter la dette senior.',
      },
    ],
    mappedFinancingType: 'debt_loan',
    requiresCollateralSection: true,
    supportsGuaranteeComplement: true,
    supportsBusinessPlanLink: true,
    linksToAcquisitionDueDiligence: true,
    providers: [],
  },
  {
    id: 'intangible-rd-loan',
    familyId: 'C',
    name_en: 'Intangible & R&D investment loan',
    name_fr: 'Prêt immatériel et R&D',
    nature: 'Debt',
    nature_fr: 'Dette',
    purpose_en: 'Finance software, R&D engineering, patents, certifications, or commercial expansion with little physical collateral.',
    purpose_fr: 'Financer logiciels, R&D, brevets, certifications ou déploiement commercial sans actif corporel.',
    duration_en: '3 to 7 years, sometimes with an initial principal grace period',
    duration_fr: '3 à 7 ans, parfois assorti d’un différé d’amortissement initial',
    mechanism_en: 'Unsecured or guarantee-backed term loan focused on cash-flow projections and innovation milestones rather than physical assets.',
    mechanism_fr: 'Prêt amortissable dédié aux dépenses immatérielles, souvent adossé à des programmes de garantie publics faute d’actifs corporels.',
    suitableNeeds: ['growth_rd_hiring'],
    plainExplanation_en:
      'Supports R&D, digital transformation, recruitment, or export launch when investments do not produce repossessable machinery.',
    plainExplanation_fr:
      'Soutient l’innovation, le développement logiciel, le recrutement ou l’export lorsque les dépenses ne créent pas d’actifs nantissables.',
    typicalConsiderations_en: [
      'Frequently paired with public innovation guarantees or development-bank programmes; terms vary by institution.',
    ],
    typicalConsiderations_fr: [
      'Très souvent associé à une garantie publique ou une banque de développement ; conditions variables selon l’établissement.',
    ],
    relatedIds: [
      {
        id: 'participatory-subordinated-loan',
        relation: 'often combined with',
        note_en: 'Can complement equity or subordinated debt to reduce shareholder dilution.',
        note_fr: 'Complète utilement les fonds propres ou prêts participatifs en limitant la dilution.',
      },
    ],
    mappedFinancingType: 'debt_loan',
    supportsGuaranteeComplement: true,
    supportsBusinessPlanLink: true,
    providers: [],
  },
  {
    id: 'participatory-subordinated-loan',
    familyId: 'C',
    name_en: 'Participatory / subordinated loan',
    name_fr: 'Prêt participatif / subordonné',
    nature: 'Hybrid',
    nature_fr: 'Hybride',
    purpose_en: 'Strengthen quasi-equity balance sheet ratios to unlock senior bank loans without diluting ownership.',
    purpose_fr: 'Renforcer les quasi-fonds propres pour faciliter l’effet de levier bancaire sans diluer le capital.',
    duration_en: '5 to 10 years (often with extended grace periods)',
    duration_fr: '5 à 10 ans (souvent avec différé d’amortissement important)',
    mechanism_en: 'Debt subordinated behind senior banks in repayment priority; treated by many lenders as quasi-equity support.',
    mechanism_fr: 'Dette de dernier rang après les créanciers seniors, renforçant la structure financière pour faciliter les prêts bancaires principaux.',
    suitableNeeds: ['growth_rd_hiring', 'buy_company', 'equity_non_bank'],
    plainExplanation_en:
      'Bridges the gap between senior bank lending and pure equity when expanding, acquiring a business, or investing heavily.',
    plainExplanation_fr:
      'Joue un rôle de levier entre les prêts bancaires classiques et les fonds propres lors d’une phase de croissance ou de reprise.',
    typicalConsiderations_en: [
      'Higher interest or profit-participation clauses reflect subordinated risk; availability varies by institution and public programmes.',
    ],
    typicalConsiderations_fr: [
      'La rémunération tient compte du rang subordonné ; l’accès varie selon les établissements et dispositifs publics.',
    ],
    relatedIds: [
      {
        id: 'equity-quasi-equity',
        relation: 'do not confuse with',
        note_en: 'Subordinated loans must still be repaid under a contract schedule, unlike pure equity shares.',
        note_fr: 'Contrairement au capital pur, un prêt participatif reste une dette remboursable à échéance.',
      },
    ],
    mappedFinancingType: 'debt_loan',
    supportsGuaranteeComplement: true,
    supportsBusinessPlanLink: true,
    providers: [],
  },

  // =========================================================================
  // FAMILY D — LEASING
  // =========================================================================
  {
    id: 'equipment-leasing',
    familyId: 'D',
    name_en: 'Equipment leasing',
    name_fr: 'Crédit-bail mobilier',
    nature: 'Asset-backed',
    nature_fr: 'Adossé à un actif',
    purpose_en: 'Acquire machinery, IT, medical or industrial gear through rent-to-own instalments preserving cash.',
    purpose_fr: 'Financer à 100 % machines, équipements industriels ou informatiques par loyers avec option d’achat.',
    duration_en: '2 to 7 years (matches equipment life)',
    duration_fr: '2 à 7 ans (selon la durée d’usage du matériel)',
    mechanism_en: 'Lessor buys the equipment selected by your company and leases it to you with a final purchase option.',
    mechanism_fr: 'Le crédit-bailleur achète le matériel choisi et le met à votre disposition contre des loyers, avec option d’achat en fin de contrat.',
    suitableNeeds: ['equipment_vehicles'],
    plainExplanation_en:
      'Allows up to 100% financing of standard equipment without dipping into operating cash reserves, as the asset itself serves as primary security.',
    plainExplanation_fr:
      'Permet souvent un financement intégral sans immobiliser votre trésorerie, l’actif financé servant lui-même de support juridique principal.',
    typicalConsiderations_en: [
      'Initial security deposit, residual buyout price, and accounting treatment vary by institution and jurisdiction.',
    ],
    typicalConsiderations_fr: [
      'Le premier loyer majoré, la valeur résiduelle et le traitement comptable varient selon l’établissement et le pays.',
    ],
    relatedIds: [
      {
        id: 'long-term-operational-rental',
        relation: 'do not confuse with',
        note_en: 'Leasing includes an option to own the asset at the end, whereas operational rental focuses purely on usage & return.',
        note_fr: 'Le crédit-bail prévoit une option d’achat finale, alors que la LLD vise uniquement l’usage avec restitution.',
      },
    ],
    mappedFinancingType: 'leasing',
    requiresCollateralSection: true,
    providers: [],
  },
  {
    id: 'real-estate-leasing',
    familyId: 'D',
    name_en: 'Real-estate leasing',
    name_fr: 'Crédit-bail immobilier',
    nature: 'Asset-backed',
    nature_fr: 'Adossé à un actif',
    purpose_en: 'Finance commercial, industrial, or logistics buildings with up to 100% funding and a purchase option.',
    purpose_fr: 'Financer l’achat ou la construction de bâtiments professionnels (bureaux, usines, entrepôts) avec option d’achat.',
    duration_en: '7 to 20 years (France typical: 10–20 years; varies by institution)',
    duration_fr: '7 à 20 ans (France : généralement 10–20 ans ; varie selon l’établissement)',
    mechanism_en: 'Specialized lessor acquires or builds the property and leases it to your business until an agreed purchase option date.',
    mechanism_fr: 'Un crédit-bailleur acquiert ou fait construire l’immeuble et vous le loue avant cession à la valeur d’option convenue.',
    suitableNeeds: ['buildings_real_estate'],
    plainExplanation_en:
      'Helps growing SMEs finance major business premises with reduced upfront equity compared with traditional commercial mortgages.',
    plainExplanation_fr:
      'Solution adaptée aux projets immobiliers d’entreprise d’envergure souhaitant limiter l’apport initial en trésorerie.',
    typicalConsiderations_en: [
      'Minimum project tickets, tenant creditworthiness, and tax/notary treatment vary by institution and country.',
    ],
    typicalConsiderations_fr: [
      'Les montants minimums, frais notariés et règles fiscales varient selon l’établissement et la juridiction.',
    ],
    relatedIds: [
      {
        id: 'commercial-real-estate-loan',
        relation: 'do not confuse with',
        note_en: 'In real-estate leasing, the lessor holds legal title until the purchase option is exercised.',
        note_fr: 'En crédit-bail immobilier, la société financière demeure propriétaire jusqu’à la levée de l’option d’achat.',
      },
    ],
    mappedFinancingType: 'leasing',
    requiresCollateralSection: true,
    supportsBusinessPlanLink: true,
    countryOverlay: {
      countries: ['FR'],
      note_en: 'General market reference (France): typical real-estate leasing durations are generally 10–20 years (varies by institution).',
      note_fr: 'Repère marché général (France) : la durée du crédit-bail immobilier est généralement de 10 à 20 ans (varie selon l’établissement).',
    },
    providers: [],
  },
  {
    id: 'long-term-operational-rental',
    familyId: 'D',
    name_en: 'Long-term operational rental (LLD)',
    name_fr: 'Location longue durée (LLD)',
    nature: 'Asset-backed',
    nature_fr: 'Adossé à un actif',
    purpose_en: 'Use vehicle fleets, IT equipment, or forklifts with maintenance included and regular replacement.',
    purpose_fr: 'Disposer de flottes automobiles, parcs IT ou matériels avec entretien inclus et renouvellement régulier.',
    duration_en: '24 to 60 months',
    duration_fr: '24 à 60 mois',
    mechanism_en: 'Fixed monthly usage fee covering asset depreciation and optional services; asset is returned at contract end.',
    mechanism_fr: 'Loyer mensuel fixe couvrant l’usage et souvent la maintenance, avec restitution du bien à l’échéance sans rachat.',
    suitableNeeds: ['equipment_vehicles'],
    plainExplanation_en:
      'Best for assets that depreciate or become obsolete quickly (vehicles, IT hardware), keeping monthly budgets predictable.',
    plainExplanation_fr:
      'Pertinent pour les actifs à fort renouvellement (véhicules, informatique) afin d’externaliser la revente et maîtriser le coût mensuel.',
    typicalConsiderations_en: [
      'Mileage/usage caps, return condition charges, and service bundles vary by institution.',
    ],
    typicalConsiderations_fr: [
      'Les plafonds d’usage, frais de remise en état et services inclus varient selon l’établissement.',
    ],
    relatedIds: [
      {
        id: 'equipment-leasing',
        relation: 'do not confuse with',
        note_en: 'Operational rental does not normally aim for asset ownership at contract end.',
        note_fr: 'La LLD ne vise pas l’achat final du bien, contrairement au crédit-bail.',
      },
    ],
    mappedFinancingType: 'leasing',
    providers: [],
  },
  {
    id: 'sale-and-leaseback',
    familyId: 'D',
    name_en: 'Sale-and-leaseback',
    name_fr: 'Cession-bail (lease-back)',
    nature: 'Asset-backed',
    nature_fr: 'Adossé à un actif',
    purpose_en: 'Release cash tied up in existing machinery or premises while continuing to operate with them.',
    purpose_fr: 'Dégager de la trésorerie sur des machines ou immeubles déjà détenus tout en continuant à les exploiter.',
    duration_en: '3 to 15 years depending on asset class',
    duration_fr: '3 à 15 ans selon la nature de l’actif',
    mechanism_en: 'You sell an owned asset to a leasing partner at appraised value and immediately lease it back over an agreed term.',
    mechanism_fr: 'Vous cédez un actif existant à un bailleur à sa valeur expertisée puis le reprenez immédiatement en location financière.',
    suitableNeeds: ['short_term_cash', 'equipment_vehicles', 'buildings_real_estate'],
    plainExplanation_en:
      'Converts illiquid fixed assets on your balance sheet into fresh cash for expansion, restructuring, or working capital without disrupting operations.',
    plainExplanation_fr:
      'Permet de transformer un actif déjà payé en trésorerie disponible sans interrompre votre outil de production.',
    typicalConsiderations_en: [
      'Requires recent independent asset valuation and proof of clean title; terms vary by institution.',
    ],
    typicalConsiderations_fr: [
      'Exige une évaluation récente de l’actif et l’absence de nantissement préalable ; conditions variables selon l’établissement.',
    ],
    relatedIds: [
      {
        id: 'equipment-leasing',
        relation: 'often combined with',
        note_en: 'Uses the same asset-backed lease mechanics applied to existing rather than newly purchased assets.',
        note_fr: 'Reprend la mécanique du crédit-bail mais s’applique à un actif que votre entreprise possède déjà.',
      },
    ],
    mappedFinancingType: 'leasing',
    requiresCollateralSection: true,
    providers: [],
  },

  // =========================================================================
  // FAMILY E — TRADE FINANCE
  // =========================================================================
  {
    id: 'import-letter-of-credit',
    familyId: 'E',
    name_en: 'Import letter of credit',
    name_fr: 'Crédit documentaire import',
    nature: 'Trade finance',
    nature_fr: 'Commerce international',
    purpose_en: 'Assure foreign suppliers they will be paid once compliant shipping documents are presented.',
    purpose_fr: 'Rassurer vos fournisseurs étrangers en garantissant le paiement sur présentation des documents conformes.',
    duration_en: '30 to 180 days (shipment & usance cycle)',
    duration_fr: '30 à 180 jours (cycle d’expédition et usance)',
    mechanism_en: 'Your bank undertakes to pay the exporter’s bank only when strict commercial and transport documents match contract terms.',
    mechanism_fr: 'Votre banque s’engage à payer la banque du fournisseur étranger uniquement contre remise de documents conformes aux termes convenus.',
    suitableNeeds: ['international_trade'],
    plainExplanation_en:
      'Helps importers negotiate shipments with new international suppliers without wiring 100% cash upfront before goods ship.',
    plainExplanation_fr:
      'Évite d’avancer 100 % de la commande avant expédition tout en offrant au fournisseur international une sécurité bancaire.',
    typicalConsiderations_en: [
      'Note: An import letter of credit secures payment upon compliant documents; if paired with deferred payment credit, credit lines apply (varies by institution).',
    ],
    typicalConsiderations_fr: [
      'Remarque : sécurise le paiement documentaire et peut inclure un crédit fournisseur ou une ligne bancaire dédiée (varie selon l’établissement).',
    ],
    relatedIds: [
      {
        id: 'pre-export-import-financing',
        relation: 'often combined with',
        note_en: 'Often paired with short-term import financing to cover the post-arrival inventory conversion period.',
        note_fr: 'Souvent combiné avec un financement import pour couvrir le délai de transformation et vente.',
      },
    ],
    mappedFinancingType: 'credit_line',
    supportsCreditInsuranceComplement: true,
    providers: [],
  },
  {
    id: 'export-letter-of-credit',
    familyId: 'E',
    name_en: 'Export letter of credit',
    name_fr: 'Crédit documentaire export',
    nature: 'Trade finance',
    nature_fr: 'Commerce international',
    purpose_en: 'Protect export receivables against foreign buyer default and optionally discount compliant export drafts.',
    purpose_fr: 'Sécuriser vos ventes à l’exportation et, selon montage, mobiliser le paiement dès remise des documents conformes.',
    duration_en: '30 to 180 days',
    duration_fr: '30 à 180 jours',
    mechanism_en: 'Buyer’s bank issues an irrevocable L/C (optionally confirmed by your domestic bank), allowing discounting of accepted documents.',
    mechanism_fr: 'La banque de l’acheteur émet un crédit documentaire (confirmable par votre banque), permettant parfois un paiement anticipé sur documents.',
    suitableNeeds: ['international_trade', 'get_paid_earlier'],
    plainExplanation_en:
      'Reduces country and counterparty risk when exporting to unfamiliar markets and can speed up cash receipt once goods ship.',
    plainExplanation_fr:
      'Réduit le risque pays et client sur les marchés export et facilite l’encaissement dès l’expédition conforme.',
    typicalConsiderations_en: [
      'Confirmation fees depend on issuing bank & country risk; document discrepancy risk requires careful review (varies by institution).',
    ],
    typicalConsiderations_fr: [
      'Les frais de confirmation dépendent de la banque émettrice et du pays ; vigilance requise sur la conformité documentaire.',
    ],
    relatedIds: [
      {
        id: 'export-credit-buyer-supplier',
        relation: 'do not confuse with',
        note_en: 'Export L/Cs are short-term documentary trade instruments, whereas buyer/supplier export credits fund medium-term contracts.',
        note_fr: 'Le crédit documentaire couvre des cycles commerciaux courts, contrairement aux crédits export moyen terme.',
      },
    ],
    mappedFinancingType: 'invoice_finance',
    supportsCreditInsuranceComplement: true,
    providers: [],
  },
  {
    id: 'pre-export-import-financing',
    familyId: 'E',
    name_en: 'Pre-export / import financing',
    name_fr: 'Préfinancement export / import',
    nature: 'Trade finance',
    nature_fr: 'Commerce international',
    purpose_en: 'Fund raw materials, supplier payments, or customs/freight before export or import goods convert to cash.',
    purpose_fr: 'Financer l’achat de matières premières, paiements fournisseurs ou frais logistiques avant encaissement export/import.',
    duration_en: '60 to 180 days',
    duration_fr: '60 à 180 jours',
    mechanism_en: 'Short-term trade advance linked to confirmed export orders, letters of credit, or import sales cycles.',
    mechanism_fr: 'Avance de trésorerie adossée à une commande export confirmée, un crédit documentaire ou un cycle d’importation documenté.',
    suitableNeeds: ['international_trade', 'short_term_cash'],
    plainExplanation_en:
      'Bridges the working-capital gap from placing international orders or manufacturing export goods through customs clearance and final collection.',
    plainExplanation_fr:
      'Couvre le besoin de trésorerie entre la passation de commande internationale, la fabrication ou le dédouanement et le règlement final.',
    typicalConsiderations_en: [
      'Requires confirmed contracts, order documents, or trade credit cover; advance ratios vary by institution.',
    ],
    typicalConsiderations_fr: [
      'Exige commandes confirmées ou couverture crédit ; la quotité avancée varie selon l’établissement.',
    ],
    relatedIds: [
      {
        id: 'purchase-order-financing',
        relation: 'often combined with',
        note_en: 'Complements supplier purchase-order funding when fulfilling large export orders.',
        note_fr: 'Complète le financement de commandes fournisseurs lors de l’exécution de gros contrats export.',
      },
    ],
    mappedFinancingType: 'credit_line',
    supportsGuaranteeComplement: true,
    supportsCreditInsuranceComplement: true,
    providers: [],
  },
  {
    id: 'purchase-order-financing',
    familyId: 'E',
    name_en: 'Purchase-order financing',
    name_fr: 'Financement de commandes fournisseurs',
    nature: 'Trade finance',
    nature_fr: 'Commerce international',
    purpose_en: 'Pay suppliers upfront to fulfill a confirmed customer order when cash reserves are insufficient.',
    purpose_fr: 'Régler vos fournisseurs d’amont pour honorer une commande client ferme dépassant votre trésorerie.',
    duration_en: '30 to 120 days (order-to-invoice handover)',
    duration_fr: '30 à 120 jours (de la commande à l’émission de facture)',
    mechanism_en: 'Financier settles or guarantees supplier payment against verified buyer POs, then transitions into invoice collection/factoring on delivery.',
    mechanism_fr: 'L’établissement finance ou sécurise le règlement fournisseur sur commande client validée, avant relais éventuel sur la facture émise.',
    suitableNeeds: ['international_trade', 'short_term_cash'],
    plainExplanation_en:
      'Note: terminology varies across institutions and countries (sometimes structured as confirmed order finance, pre-shipment trade credit, or triangular procurement).',
    plainExplanation_fr:
      'Remarque : la terminologie varie selon les établissements et pays (financement sur bon de commande, crédit pré-expédition ou montage tripartite).',
    typicalConsiderations_en: [
      'Terminology varies across markets; lenders check end-buyer credit quality, supplier reliability, and gross margin buffer (varies by institution).',
    ],
    typicalConsiderations_fr: [
      'La terminologie varie selon les pays ; analyse portée sur la solvabilité du client final et la fiabilité fournisseur (varie selon l’établissement).',
    ],
    relatedIds: [
      {
        id: 'factoring',
        relation: 'often combined with',
        note_en: 'Often transitions into factoring or invoice discounting once goods are delivered and invoiced.',
        note_fr: 'Se dénoue fréquemment par un relais d’affacturage ou d’escompte dès l’émission de la facture client.',
      },
    ],
    mappedFinancingType: 'credit_line',
    supportsCreditInsuranceComplement: true,
    providers: [],
  },
  {
    id: 'export-credit-buyer-supplier',
    familyId: 'E',
    name_en: 'Export credit (buyer or supplier)',
    name_fr: 'Crédit export (acheteur ou fournisseur)',
    nature: 'Trade finance',
    nature_fr: 'Commerce international',
    purpose_en: 'Offer foreign buyers multi-year payment terms on capital goods or industrial contracts while getting paid on delivery.',
    purpose_fr: 'Permettre à vos acheteurs étrangers un paiement étalé sur plusieurs années tout en étant payé à la livraison.',
    duration_en: '2 to 10+ years for capital goods or projects',
    duration_fr: '2 à 10+ ans pour biens d’équipement ou grands projets',
    mechanism_en: 'Bank finances either the foreign buyer directly (buyer credit) or discounts the exporter’s deferred receivables (supplier credit), usually with ECA cover.',
    mechanism_fr: 'La banque finance l’acheteur étranger (crédit acheteur) ou rachète la créance différée de l’exportateur (crédit fournisseur), souvent avec un assureur-crédit public (ECA).',
    suitableNeeds: ['international_trade', 'equipment_vehicles'],
    plainExplanation_en:
      'Enables exporters of heavy equipment or engineering projects to win international tenders by offering deferred financing supported by export credit agencies.',
    plainExplanation_fr:
      'Permet aux exportateurs de biens d’équipement ou de grands projets de proposer des délais de paiement compétitifs avec l’appui d’assureurs publics export.',
    typicalConsiderations_en: [
      'Minimum contract sizes, down-payment rules (often >= 15%), and ECA cover requirements vary by institution and country.',
    ],
    typicalConsiderations_fr: [
      'Montants minimums, acomptes (souvent >= 15 %) et conditions ECA varient selon l’établissement et le pays.',
    ],
    relatedIds: [
      {
        id: 'export-letter-of-credit',
        relation: 'do not confuse with',
        note_en: 'Used for multi-year capital contracts rather than 30–180 day commercial shipments.',
        note_fr: 'Adapté aux contrats pluriannuels de biens d’équipement plutôt qu’aux expéditions courantes à court terme.',
      },
    ],
    mappedFinancingType: 'debt_loan',
    supportsGuaranteeComplement: true,
    supportsCreditInsuranceComplement: true,
    providers: [],
  },

  // =========================================================================
  // FAMILY F — OTHER MECHANISMS
  // =========================================================================
  {
    id: 'revenue-based-financing',
    familyId: 'F',
    name_en: 'Revenue-based financing',
    name_fr: 'Financement basé sur les revenus (RBF)',
    nature: 'Hybrid',
    nature_fr: 'Hybride',
    purpose_en: 'Fund recurring growth, marketing, or software scale-up with repayments Flexibly tied to monthly revenue.',
    purpose_fr: 'Financer croissance commerciale ou recrutement avec des remboursements indexés sur le chiffre d’affaires mensuel.',
    duration_en: '6 to 36 months until a capped total repayment is reached',
    duration_fr: '6 à 36 mois jusqu’à atteinte d’un plafond contractuel',
    mechanism_en: 'Non-dilutive capital advance repaid as an agreed percentage of monthly gross revenues up to a fixed return cap.',
    mechanism_fr: 'Avance non dilutive remboursée par un pourcentage convenu des revenus mensuels jusqu’à un multiple maximal prédéfini.',
    suitableNeeds: ['growth_rd_hiring', 'equity_non_bank'],
    plainExplanation_en:
      'Suited to digital, subscription, or e-commerce SMEs with predictable recurring sales that want non-dilutive growth funding without hard collateral.',
    plainExplanation_fr:
      'Adapté aux entreprises à revenus récurrents (SaaS, e-commerce, services) cherchant un financement sans dilution ni sûretés lourdes.',
    typicalConsiderations_en: [
      'Effective annualized cost varies depending on revenue speed and provider cap; terms vary by institution.',
    ],
    typicalConsiderations_fr: [
      'Le coût annualisé effectif dépend de la vitesse d’encaissement et du plafond contractuel ; conditions variables selon le prestataire.',
    ],
    relatedIds: [
      {
        id: 'equity-quasi-equity',
        relation: 'do not confuse with',
        note_en: 'RBF does not transfer shares or governance rights, unlike equity investment.',
        note_fr: 'Le RBF ne cède aucune part du capital ni droit de vote, contrairement à une levée en fonds propres.',
      },
    ],
    mappedFinancingType: 'revenue_based',
    supportsBusinessPlanLink: true,
    providers: [],
  },
  {
    id: 'crowdfunding-crowdlending',
    familyId: 'F',
    name_en: 'Crowdfunding / crowdlending',
    name_fr: 'Financement participatif (crowdlending / equity)',
    nature: 'Debt / Equity',
    nature_fr: 'Dette / Fonds propres',
    purpose_en: 'Raise loans or capital from a broad pool of retail or qualified investors alongside community visibility.',
    purpose_fr: 'Collecter des prêts ou capitaux auprès d’une communauté d’investisseurs via des plateformes agréées.',
    duration_en: '12 to 60 months for loans; long-term for equity',
    duration_fr: '12 à 60 mois en prêt ; long terme en capital',
    mechanism_en: 'Regulated online platforms syndicate small or medium tickets from multiple investors into a single business loan or equity vehicle.',
    mechanism_fr: 'Plateformes agréées regroupant les apports de multiples investisseurs sous forme de prêt amortissable, obligation ou titres de capital.',
    suitableNeeds: ['equity_non_bank', 'growth_rd_hiring'],
    plainExplanation_en:
      'Provides an alternative or complement to bank lending for tangible local projects, customer-facing brands, or transition initiatives.',
    plainExplanation_fr:
      'Offre une alternative ou un complément bancaire utile pour des projets locaux visibles, marques B2C/B2B ou projets de transition.',
    typicalConsiderations_en: [
      'Platform fees, public disclosure expectations, and regulatory caps vary by provider and jurisdiction.',
    ],
    typicalConsiderations_fr: [
      'Les frais de plateforme, la communication publique du projet et les plafonds légaux varient selon l’opérateur et le pays.',
    ],
    relatedIds: [
      {
        id: 'equipment-machinery-loan',
        relation: 'often combined with',
        note_en: 'Frequently co-finances projects alongside senior commercial bank debt.',
        note_fr: 'S’articule souvent en cofinancement avec un prêt bancaire traditionnel.',
      },
    ],
    mappedFinancingType: 'other',
    supportsBusinessPlanLink: true,
    providers: [],
  },
  {
    id: 'equity-quasi-equity',
    familyId: 'F',
    name_en: 'Equity & quasi-equity',
    name_fr: 'Fonds propres et quasi-fonds propres',
    nature: 'Equity',
    nature_fr: 'Fonds propres',
    purpose_en: 'Raise long-term risk capital for major expansion, international roll-out, R&D, or ownership transitions.',
    purpose_fr: 'Lever des capitaux propres long terme pour financer une forte croissance, l’international, la R&D ou une transmission.',
    duration_en: 'Long-term investment horizon (typically 4 to 8+ years)',
    duration_fr: 'Horizon long terme (généralement 4 à 8+ ans)',
    mechanism_en: 'Investors (venture, private equity, SICAR, family offices) inject capital in exchange for shares, convertible notes, or preferred instruments.',
    mechanism_fr: 'Des investisseurs (capital-risque, capital-développement, SICAR) entrent au capital ou via obligations convertibles pour partager la valeur et le risque.',
    suitableNeeds: ['equity_non_bank', 'growth_rd_hiring', 'buy_company'],
    plainExplanation_en:
      'Strengthens solvency permanently without fixed monthly debt service, enabling ambitious expansion while sharing future governance and upside.',
    plainExplanation_fr:
      'Renforce durablement le bilan sans échéance mensuelle de remboursement, en contrepartie d’un partage de la valeur et de la gouvernance.',
    typicalConsiderations_en: [
      'Valuation, shareholder governance rights, and exit terms are negotiated individually with investors.',
    ],
    typicalConsiderations_fr: [
      'La valorisation, le pacte d’associés et les modalités de sortie sont négociés au cas par cas avec les investisseurs.',
    ],
    relatedIds: [
      {
        id: 'participatory-subordinated-loan',
        relation: 'often combined with',
        note_en: 'Often paired with subordinated or senior debt to balance dilution and financing capacity.',
        note_fr: 'Souvent combiné avec un prêt participatif ou une dette bancaire pour limiter la dilution.',
      },
    ],
    mappedFinancingType: 'equity',
    supportsBusinessPlanLink: true,
    linksToAcquisitionDueDiligence: true,
    providers: [],
  },
];

export const FINANCING_TAXONOMY_BY_ID: Record<string, FinancingTaxonomyItem> = Object.fromEntries(
  FINANCING_TAXONOMY_ITEMS.map((item) => [item.id, item])
);

export function getTaxonomyItemById(id?: string | null): FinancingTaxonomyItem | undefined {
  if (!id) return undefined;
  return FINANCING_TAXONOMY_BY_ID[id];
}

export function getTaxonomyFamilyById(id: FinancingFamilyId): FinancingFamilyMeta {
  return FINANCING_FAMILIES.find((f) => f.id === id) ?? FINANCING_FAMILIES[0];
}

/**
 * Normalizes ISO-2 codes (e.g. 'CH', 'US') and English country names (e.g. 'Switzerland', 'United States')
 * as well as 'ALL' so institution country eligibility matches regardless of stored format.
 */
export function doesCountryMatchEligibility(
  eligibleCountries: string[] | undefined,
  queryCountry?: string | null
): boolean {
  if (!queryCountry || queryCountry === 'All' || queryCountry === 'ALL') return true;
  if (!eligibleCountries || eligibleCountries.length === 0) return false;
  if (eligibleCountries.some((c) => c.trim().toUpperCase() === 'ALL')) return true;

  const targetWorld = findWorldCountry(queryCountry);
  const qLower = queryCountry.trim().toLowerCase();
  const targetCode = targetWorld?.code.toLowerCase() ?? qLower;
  const targetName = targetWorld?.name.toLowerCase() ?? qLower;

  return eligibleCountries.some((entry) => {
    const eLower = entry.trim().toLowerCase();
    if (eLower === qLower || eLower === targetCode || eLower === targetName) return true;
    const entryWorld = findWorldCountry(entry);
    if (!entryWorld) return false;
    return (
      entryWorld.code.toLowerCase() === targetCode ||
      entryWorld.name.toLowerCase() === targetName
    );
  });
}

export function doesProductMatchTaxonomy(prod: FinancingProduct, solutionId: string): boolean {
  const item = FINANCING_TAXONOMY_BY_ID[solutionId];
  if (!item) return false;
  if (prod.eligibleTaxonomyIds && prod.eligibleTaxonomyIds.length > 0) {
    return prod.eligibleTaxonomyIds.includes(solutionId);
  }
  return prod.financingType === item.mappedFinancingType;
}

/**
 * Only returns active institutions/products that actually exist in `workspace.products`
 * matching the taxonomy mechanism. Never fabricates banks or terms.
 */
export function getConfiguredProvidersForSolution(
  solutionId: string,
  workspaceProducts: FinancingProduct[] = [],
  countryCode?: string,
  options?: { amount?: number; currency?: string }
): FinancingProduct[] {
  const item = FINANCING_TAXONOMY_BY_ID[solutionId];
  if (!item || workspaceProducts.length === 0) return [];

  return workspaceProducts.filter((prod) => {
    if (prod.active === false) return false;
    if (!doesProductMatchTaxonomy(prod, solutionId)) return false;

    if (
      countryCode &&
      prod.eligibleCountries.length > 0 &&
      !doesCountryMatchEligibility(prod.eligibleCountries, countryCode)
    ) {
      return false;
    }

    if (options?.currency && prod.currencies.length > 0) {
      const targetCur = options.currency.trim().toUpperCase();
      if (!prod.currencies.some((c) => c.trim().toUpperCase() === targetCur)) return false;
    }

    if (typeof options?.amount === 'number' && !Number.isNaN(options.amount) && options.amount > 0) {
      if (prod.maxAmount > 0 && options.amount > prod.maxAmount) return false;
      if (prod.minAmount > 0 && options.amount < prod.minAmount) return false;
    }

    return true;
  });
}

export interface FinancingJourneyInputs {
  purpose: FinancingPurposeId;
  amountBand?: 'under_50k' | '50k_250k' | '250k_1m' | 'over_1m';
  exactAmount?: string;
  currency?: string;
  timing?: FinancingTimingChoice;
  assetsAvailable?: FinancingAssetChoice;
  countryCode?: string;
  hasExistingFinancials?: boolean;
}

export interface RecommendedSolutionMatch {
  item: FinancingTaxonomyItem;
  reasons_en: string[];
  reasons_fr: string[];
}

export const FINANCING_PURPOSE_OPTIONS: Array<{
  id: FinancingPurposeId;
  label_en: string;
  label_fr: string;
  desc_en: string;
  desc_fr: string;
}> = [
  {
    id: 'short_term_cash',
    label_en: 'Cover short-term cash needs',
    label_fr: 'Couvrir un besoin de trésorerie court terme',
    desc_en: 'Bridge payroll, supplier cycles, seasonality or operating timing gaps.',
    desc_fr: 'Absorber salaires, cycles fournisseurs, saisonnalité ou décalages de trésorerie.',
  },
  {
    id: 'get_paid_earlier',
    label_en: 'Get paid earlier on invoices',
    label_fr: 'Être payé plus tôt sur mes factures',
    desc_en: 'Convert B2B receivables or confirmed buyer invoices into cash.',
    desc_fr: 'Mobiliser vos créances clients B2B ou factures validées.',
  },
  {
    id: 'equipment_vehicles',
    label_en: 'Finance equipment or vehicles',
    label_fr: 'Financer du matériel ou des véhicules',
    desc_en: 'Machinery, tools, IT hardware or commercial vehicle fleets.',
    desc_fr: 'Machines, outillage, parc informatique ou flottes de véhicules.',
  },
  {
    id: 'buildings_real_estate',
    label_en: 'Finance buildings or real estate',
    label_fr: 'Financer des locaux ou de l’immobilier',
    desc_en: 'Offices, warehouses, workshops or industrial premises.',
    desc_fr: 'Bureaux, entrepôts, ateliers ou locaux d’activité.',
  },
  {
    id: 'international_trade',
    label_en: 'Finance international trade (import/export)',
    label_fr: 'Financer le commerce international (import/export)',
    desc_en: 'Letters of credit, pre-shipment finance, POs or export credits.',
    desc_fr: 'Crédits documentaires, préfinancement, commandes ou crédits export.',
  },
  {
    id: 'growth_rd_hiring',
    label_en: 'Finance growth, R&D or hiring',
    label_fr: 'Financer la croissance, la R&D ou le recrutement',
    desc_en: 'Expansion, software, R&D or new commercial teams.',
    desc_fr: 'Déploiement, R&D, logiciels ou recrutement commercial.',
  },
  {
    id: 'buy_company',
    label_en: 'Buy a company',
    label_fr: 'Racheter / reprendre une entreprise',
    desc_en: 'Acquisition of shares or business assets with structured debt & equity.',
    desc_fr: 'Reprise de titres ou de fonds de commerce avec montage structuré.',
  },
  {
    id: 'equity_non_bank',
    label_en: 'Explore equity or non-bank options',
    label_fr: 'Explorer les fonds propres ou solutions non bancaires',
    desc_en: 'Share capital, quasi-equity, RBF or participatory funding.',
    desc_fr: 'Fonds propres, quasi-fonds propres, RBF ou financement participatif.',
  },
];

const FINANCING_PURPOSE_BY_ID = Object.fromEntries(
  FINANCING_PURPOSE_OPTIONS.map((p) => [p.id, p])
) as Record<FinancingPurposeId, (typeof FINANCING_PURPOSE_OPTIONS)[number]>;

/**
 * Deterministic rule-based matcher returning up to 3 financing mechanisms
 * with explicit rationale tied strictly to the user's answers.
 */
export function recommendFinancingSolutions(
  inputs: FinancingJourneyInputs
): RecommendedSolutionMatch[] {
  const candidates = FINANCING_TAXONOMY_ITEMS.filter((item) => {
    if (
      item.countryOverlay?.onlyTheseCountries &&
      inputs.countryCode &&
      !item.countryOverlay.countries.includes(inputs.countryCode.toUpperCase())
    ) {
      return false;
    }
    return item.suitableNeeds.includes(inputs.purpose);
  });

  const scored = candidates.map((item) => {
    let score = 10;
    const reasons_en: string[] = [];
    const reasons_fr: string[] = [];

    const purposeObj = FINANCING_PURPOSE_BY_ID[inputs.purpose];
    reasons_en.push(`Matches your selected goal: "${purposeObj.label_en}".`);
    reasons_fr.push(`Correspond à votre objectif : « ${purposeObj.label_fr} ».`);

    if (inputs.timing === 'urgent') {
      if (item.familyId === 'A' || item.familyId === 'B') {
        score += 6;
        reasons_en.push('Structured for rapid deployment on urgent short-term timing.');
        reasons_fr.push('Adapté à un besoin urgent grâce à une mise en place rapide.');
      }
      if (item.id === 'equipment-leasing' || item.id === 'sale-and-leaseback') {
        score += 4;
      }
    } else if (inputs.timing === '3_plus_months') {
      if (item.familyId === 'C' || item.id === 'equity-quasi-equity' || item.id === 'real-estate-leasing') {
        score += 4;
        reasons_en.push('Suited to your 3+ month planning horizon for structured underwriting.');
        reasons_fr.push('Compatible avec votre horizon de préparation de 3 mois ou plus.');
      }
    }

    if (inputs.assetsAvailable === 'b2b_invoices' && item.familyId === 'B') {
      score += 8;
      reasons_en.push('Leverages your available B2B customer invoices directly.');
      reasons_fr.push('Mobilise directement vos factures clients B2B disponibles.');
    }
    if (inputs.assetsAvailable === 'equipment_real_estate' && (item.familyId === 'D' || item.requiresCollateralSection)) {
      score += 6;
      reasons_en.push('Can be backed by your equipment or property assets.');
      reasons_fr.push('Peut s’appuyer sur vos équipements ou actifs immobiliers.');
    }
    if (inputs.assetsAvailable === 'inventory_po' && item.familyId === 'E') {
      score += 7;
      reasons_en.push('Designed around confirmed purchase orders, shipments, or inventory.');
      reasons_fr.push('Conçu autour de commandes confirmées, expéditions ou stocks.');
    }
    if (inputs.assetsAvailable === 'none_growth' && (item.id === 'intangible-rd-loan' || item.id === 'revenue-based-financing' || item.id === 'equity-quasi-equity' || item.id === 'participatory-subordinated-loan')) {
      score += 7;
      reasons_en.push('Fits projects without physical collateral to pledge.');
      reasons_fr.push('Adapté aux projets sans actifs corporels lourds à donner en garantie.');
    }

    if (inputs.amountBand === 'under_50k' && (item.id === 'authorized-overdraft' || item.id === 'short-term-cash-facility' || item.id === 'long-term-operational-rental' || item.id === 'crowdfunding-crowdlending')) {
      score += 3;
      reasons_en.push('Often used for smaller financing tickets under 50k.');
      reasons_fr.push('Fréquemment utilisé pour des montants inférieurs à 50 k.');
    }
    if ((inputs.amountBand === '250k_1m' || inputs.amountBand === 'over_1m') && (item.familyId === 'C' || item.id === 'real-estate-leasing' || item.id === 'equity-quasi-equity')) {
      score += 4;
      reasons_en.push('Scaled for larger multi-year investment or capital amounts.');
      reasons_fr.push('Dimensionné pour des montants d’investissement ou de capital plus élevés.');
    }

    if (inputs.countryCode?.toUpperCase() === 'FR' && item.countryOverlay?.countries.includes('FR')) {
      score += 5;
      reasons_en.push(item.countryOverlay.note_en);
      reasons_fr.push(item.countryOverlay.note_fr);
    }

    if (inputs.hasExistingFinancials && (item.familyId === 'C' || item.id === 'revolving-credit-line')) {
      score += 2;
      reasons_en.push('Can reuse your existing financial diagnostic statements directly.');
      reasons_fr.push('Peut réutiliser directement votre diagnostic financier existant.');
    }

    return { item, score, reasons_en, reasons_fr };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 3).map(({ item, reasons_en, reasons_fr }) => ({
    item,
    reasons_en,
    reasons_fr,
  }));
}
