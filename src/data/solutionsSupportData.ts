export type DestinationCountry =
  | 'FR'
  | 'NL'
  | 'US'
  | 'BE'
  | 'LU'
  | 'MT'
  | 'CA'
  | 'PL'
  | 'CZ'
  | 'IE'
  | 'DK'
  | 'CH';

export type CountrySelection = DestinationCountry | 'OTHER';

export interface CountryOption {
  code: DestinationCountry;
  name: string;
  nameFr: string;
}

export const SUPPORTED_12_COUNTRIES: CountryOption[] = [
  { code: 'FR', name: 'France', nameFr: 'France' },
  { code: 'NL', name: 'Netherlands', nameFr: 'Pays-Bas' },
  { code: 'US', name: 'United States', nameFr: 'États-Unis' },
  { code: 'BE', name: 'Belgium', nameFr: 'Belgique' },
  { code: 'LU', name: 'Luxembourg', nameFr: 'Luxembourg' },
  { code: 'MT', name: 'Malta', nameFr: 'Malte' },
  { code: 'CA', name: 'Canada', nameFr: 'Canada' },
  { code: 'PL', name: 'Poland', nameFr: 'Pologne' },
  { code: 'CZ', name: 'Czech Republic', nameFr: 'République tchèque' },
  { code: 'IE', name: 'Ireland', nameFr: 'Irlande' },
  { code: 'DK', name: 'Denmark', nameFr: 'Danemark' },
  { code: 'CH', name: 'Switzerland', nameFr: 'Suisse' },
];

export type CanonicalGoalId =
  | 'find-financing'
  | 'understand-financial-health'
  | 'protect-my-business'
  | 'expand-abroad'
  | 'find-partner-subcontractor'
  | 'buy-sell-value-company'
  | 'find-professional-support';

export type LegacyNeedId =
  | 'buy-import'
  | 'unpaid-invoices'
  | 'protect-from-nonpayment'
  | 'export-protect'
  | 'financing-guarantee'
  | 'find-partner'
  | 'join-project'
  | 'understand-finances'
  | 'evaluate-assets'
  | 'buy-sell-company';

export type NeedId = CanonicalGoalId | LegacyNeedId;

export interface PublicGoal {
  id: CanonicalGoalId;
  number: string;
  title: string;
  titleFr: string;
  summary: string;
  summaryFr: string;
  headline: string;
  headlineFr: string;
  reassurance: string;
  reassuranceFr: string;
  recommendedSolutionIds: SolutionId[];
  otherSolutionIds: SolutionId[];
  askCountry?: boolean;
  askCustomerLocation?: boolean;
  specialNote?: string;
  specialNoteFr?: string;
  publicActions: {
    label: string;
    labelFr: string;
    to: string;
  }[];
}

export const SUPPORTED_12_COUNTRY_VERIFIED_CODES = new Set<DestinationCountry>([
  'CH',
  'FR',
  'NL',
  'US',
  'BE',
  'CZ',
]);

export function getCountryVerificationBadge(code: DestinationCountry): 'verified' | 'requires_confirmation' {
  return SUPPORTED_12_COUNTRY_VERIFIED_CODES.has(code) ? 'verified' : 'requires_confirmation';
}

export type SolutionId =
  | 'trade-credit-insurance'
  | 'export-credit-insurance'
  | 'domestic-credit-insurance'
  | 'factoring'
  | 'invoice-financing'
  | 'invoice-discounting'
  | 'reverse-factoring'
  | 'supplier-credit'
  | 'purchase-financing'
  | 'short-term-financing'
  | 'credit-guarantee'
  | 'export-guarantee'
  | 'bank-guarantee'
  | 'surety-bond';

export type CustomerLocationScope = 'same-country' | 'abroad' | 'not-sure';

export interface Need {
  id: NeedId;
  title: string;
  titleFr: string;
  helpText: string;
  helpTextFr: string;
  reassurance: string;
  reassuranceFr: string;
  headline: string;
  headlineFr: string;
  solutionIds: SolutionId[];
  recommendedSolutionIds: SolutionId[];
  otherSolutionIds: SolutionId[];
  askCustomerLocation?: boolean;
  specialNote?: string;
  specialNoteFr?: string;
  solutionContextOverrides?: Partial<Record<SolutionId, { en: string; fr: string }>>;
  destination: 'insurance-financing' | 'collaboration' | 'workspace-route';
  targetRoute?: string;
}

export interface Solution {
  id: SolutionId;
  name: string;
  nameFr: string;
  category: 'insurance' | 'financing' | 'guarantee' | 'bond';
  topicBucket: 'protection' | 'cash' | 'guarantees';
  shortDefinition: string;
  shortDefinitionFr: string;
  youMayBeAbleTo: string;
  youMayBeAbleToFr: string;
  whyItMayHelp: string;
  whyItMayHelpFr: string;
  usuallyProvidedBy: string;
  usuallyProvidedByFr: string;
  isThisForMe: [string, string];
  isThisForMeFr: [string, string];
  example: string;
  exampleFr: string;
  steps: [string, string, string];
  stepsFr: [string, string, string];
  whatToKnow: string[];
  whatToKnowFr: string[];
}

export interface Product {
  name: string;
  categories: ('insurance' | 'financing' | 'guarantee' | 'bond')[];
  needIds: NeedId[];
  covers?: string;
  whoCanApply?: string;
  conditions?: string;
  url?: string;
}

export interface Provider {
  id: string;
  country: DestinationCountry | 'GLOBAL';
  name: string;
  type: 'Private credit insurer' | 'Government export agency' | 'Government export agency and private insurer' | string;
  website: string;
  products: Product[];
  lastVerified?: string;
  sourceUrls?: string[];
}

export type OpportunityType =
  | 'subcontractor-search'
  | 'subcontracting-opportunity'
  | 'business-partner'
  | 'consortium-joint-project'
  | 'inclusive-subcontracting';

export interface Opportunity {
  id: string;
  type: OpportunityType;
  title: string;
  description: string;
  country: string;
  sector: string;
  deadline?: string;
  contactPreference?: string;
  status: 'open' | 'closed';
  createdBy: string;
  createdAt?: string;
  isDemo?: boolean;
}

export interface GlossaryEntry {
  term: string;
  termFr: string;
  definition: string;
  definitionFr: string;
}

export const FINANCIAL_GLOSSARY: Record<string, GlossaryEntry> = {
  'trade-credit-insurance': {
    term: 'Trade credit insurance',
    termFr: 'Assurance-crédit commerciale',
    definition: 'An insurance policy that pays you part of a business invoice if your customer becomes insolvent or fails to pay after a long delay.',
    definitionFr: "Une police d'assurance qui vous indemnise une partie d'une facture commerciale si votre client devient insolvable ou tarde durablement à payer.",
  },
  'factoring': {
    term: 'Factoring',
    termFr: 'Affacturage',
    definition: 'Selling your unpaid customer invoices to a specialised financier in exchange for immediate cash, where the financier usually collects payment.',
    definitionFr: 'Cession de vos factures clients impayées à un financeur spécialisé contre une avance de trésorerie immédiate, le financeur gérant généralement le recouvrement.',
  },
  'invoice-discounting': {
    term: 'Invoice discounting',
    termFr: 'Escompte de factures',
    definition: 'Receiving a cash advance secured by your unpaid invoices while your company keeps managing customer relationships and collections.',
    definitionFr: "Avance de trésorerie garantie par vos factures impayées tout en conservant la gestion directe de vos clients et des encaissements.",
  },
  'reverse-factoring': {
    term: 'Reverse factoring',
    termFr: 'Affacturage inversé',
    definition: 'A financing programme arranged by a large buyer so its bank pays suppliers early on approved invoices.',
    definitionFr: "Programme de financement mis en place par un grand donneur d'ordre permettant à sa banque de payer ses fournisseurs plus tôt sur factures validées.",
  },
  'letter-of-credit': {
    term: 'Letter of credit',
    termFr: 'Lettre de crédit (crédit documentaire)',
    definition: 'A written commitment from a bank to pay a seller on behalf of a buyer once agreed shipping or trade documents are presented.',
    definitionFr: "Engagement écrit d'une banque de payer un vendeur pour le compte d'un acheteur sur présentation des documents d'expédition conformes.",
  },
  'working-capital': {
    term: 'Working capital',
    termFr: 'Fonds de roulement',
    definition: 'The day-to-day cash a business needs to pay suppliers, salaries, and stock before customers settle their invoices.',
    definitionFr: "La trésorerie courante nécessaire à une entreprise pour régler fournisseurs, salaires et stocks avant l'encaissement des clients.",
  },
  'credit-guarantee': {
    term: 'Credit guarantee',
    termFr: 'Garantie de crédit',
    definition: 'A promise from a guarantee institution to reimburse a bank for part of an unpaid loan, reducing the lender’s risk.',
    definitionFr: "Engagement d'un organisme de garantie à rembourser une partie d'un prêt impayé à la banque, réduisant ainsi le risque du prêteur.",
  },
  'bank-guarantee': {
    term: 'Bank guarantee',
    termFr: 'Garantie bancaire',
    definition: 'A formal promise by your bank to pay your customer or beneficiary up to an agreed sum if your business fails a contract duty.',
    definitionFr: "Engagement formel de votre banque de verser une somme convenue à votre client si votre entreprise ne respecte pas une obligation contractuelle.",
  },
  'surety-bond': {
    term: 'Surety or performance bond',
    termFr: 'Caution de bonne exécution',
    definition: 'A three-party contract where an insurer or surety promises your customer you will finish the agreed work, or compensates them if you default.',
    definitionFr: "Contrat tripartite par lequel un assureur ou une caution garantit à votre client que vous exécuterez le marché, ou l'indemnise en cas de défaillance.",
  },
  'political-risk': {
    term: 'Political risk',
    termFr: 'Risque politique',
    definition: 'The risk that war, sanctions, currency transfer blocks, or government decisions stop an international customer from paying.',
    definitionFr: "Risque que des guerres, sanctions, blocages de devises ou décisions publiques empêchent un client étranger de payer.",
  },
  'insolvency': {
    term: 'Insolvency',
    termFr: 'Insolvabilité',
    definition: 'When a company cannot pay its debts when due and enters formal bankruptcy or liquidation proceedings.',
    definitionFr: "Situation d'une entreprise incapable de payer ses dettes à l'échéance et faisant l'objet d'une procédure collective.",
  },
  'co-contracting': {
    term: 'Co-contracting',
    termFr: 'Cotraitance (groupement)',
    definition: 'Two or more independent businesses jointly sign a single project or tender contract and share delivery responsibilities.',
    definitionFr: "Deux entreprises indépendantes ou plus signent ensemble un même marché ou appel d'offres et se répartissent l'exécution.",
  },
  'subcontracting': {
    term: 'Subcontracting',
    termFr: 'Sous-traitance',
    definition: 'A main contractor delegates part of its signed contract to another specialised company under a separate agreement.',
    definitionFr: "Un titulaire principal confie une partie de son contrat à une autre entreprise spécialisée via un contrat distinct.",
  },
};

export const SOLUTIONS_LIST: Solution[] = [
  {
    id: 'trade-credit-insurance',
    name: 'Trade Credit Insurance',
    nameFr: 'Assurance-crédit commerciale',
    category: 'insurance',
    topicBucket: 'protection',
    shortDefinition:
      'Insurance that pays if your business customer does not pay a covered invoice (for example insolvency or a long delay). It does not lend you money, but it may make a bank or financier more comfortable financing you.',
    shortDefinitionFr:
      "Assurance qui indemnise si votre client professionnel ne règle pas une facture couverte (par exemple insolvabilité ou retard prolongé). Elle ne vous prête pas d'argent, mais peut rassurer une banque ou un financeur.",
    youMayBeAbleTo: 'You may be able to insure B2B invoices against customer insolvency or prolonged non-payment.',
    youMayBeAbleToFr: 'Vous pouvez assurer vos factures B2B contre l’insolvabilité ou le non-paiement prolongé d’un client.',
    whyItMayHelp: 'Protects your cash flow from bad debts and may help a bank or financier advance funds against covered sales.',
    whyItMayHelpFr: 'Protège votre trésorerie contre les impayés et peut faciliter un financement adossé aux créances assurées.',
    usuallyProvidedBy: 'Private credit insurers or government export agencies',
    usuallyProvidedByFr: 'Assureurs-crédit privés ou agences publiques à l’exportation',
    isThisForMe: [
      'You sell products or services on credit terms (such as 30–90 days) to other businesses.',
      'A single unpaid customer invoice would put pressure on your working capital or borrowing limits.',
    ],
    isThisForMeFr: [
      'Vous vendez à terme (par ex. 30 à 90 jours) à d’autres entreprises.',
      'L’impayé d’un client pèserait fortement sur votre trésorerie ou vos lignes de crédit.',
    ],
    example:
      'A company sold EUR 100,000 of products to a customer who pays after 90 days and wants protection and financing confidence while waiting for payment.',
    exampleFr:
      'Une entreprise a vendu 100 000 EUR de produits à un client qui paie à 90 jours et souhaite sécuriser ce paiement tout en rassurant son financeur.',
    steps: [
      'You share the customers and sales volumes you want to cover, and the insurer checks buyer credit limits.',
      'You deliver goods or services and report sales or overdue invoices under the policy.',
      'If a covered buyer becomes insolvent or misses payment beyond the waiting period, the insurer compensates the covered share.',
    ],
    stepsFr: [
      'Vous indiquez les clients et montants à couvrir, et l’assureur fixe des limites de crédit par acheteur.',
      'Vous livrez et déclarez les ventes ou retards de paiement selon les conditions de la police.',
      'En cas d’insolvabilité ou de retard prolongé couvert, l’assureur verse l’indemnité prévue.',
    ],
    whatToKnow: [
      'Does not lend you money directly and does not guarantee financing approval.',
      'Coverage depends on credit limits approved by the insurer for each buyer and typically includes a deductible or co-insurance share.',
      'Disputed invoices are usually paused until the commercial dispute is resolved.',
    ],
    whatToKnowFr: [
      'Ne verse pas d’avance de trésorerie directe et ne garantit pas l’accord d’un financement.',
      'La couverture dépend des limites accordées sur chaque acheteur et comporte généralement une franchise ou quotité non garantie.',
      'Les factures faisant l’objet d’un litige commercial sont généralement suspendues jusqu’à résolution du différend.',
    ],
  },
  {
    id: 'export-credit-insurance',
    name: 'Export Credit Insurance',
    nameFr: 'Assurance-crédit export',
    category: 'insurance',
    topicBucket: 'protection',
    shortDefinition: 'Trade credit insurance for sales to customers abroad. Some policies can also cover political events.',
    shortDefinitionFr:
      'Assurance-crédit commerciale dédiée aux ventes à des clients étrangers. Certaines polices couvrent aussi les risques politiques.',
    youMayBeAbleTo: 'You may be able to protect international invoices against foreign buyer default or country risks.',
    youMayBeAbleToFr: 'Vous pouvez protéger vos factures export contre le défaut d’acheteurs étrangers ou certains risques pays.',
    whyItMayHelp: 'Reduces the risk of selling into unfamiliar export markets and helps banks evaluate export receivables.',
    whyItMayHelpFr: 'Réduit le risque sur de nouveaux marchés et aide les banques à financer vos créances export.',
    usuallyProvidedBy: 'Government export agencies and private credit insurers',
    usuallyProvidedByFr: 'Agences publiques de crédit export et assureurs-crédit privés',
    isThisForMe: [
      'You export goods or services to business buyers located in another country.',
      'You want protection against foreign buyer insolvency, long payment delays, or political disruption.',
    ],
    isThisForMeFr: [
      'Vous exportez des biens ou services vers des entreprises situées à l’étranger.',
      'Vous recherchez une couverture contre le défaut d’acheteurs étrangers ou des perturbations politiques.',
    ],
    example:
      'A company sold EUR 100,000 of products to an overseas customer who pays after 90 days and wants protection against non-payment across borders.',
    exampleFr:
      'Une entreprise a vendu 100 000 EUR de produits à un client étranger payant à 90 jours et souhaite couvrir le risque d’impayé transfrontalier.',
    steps: [
      'Identify your destination country, buyer details, and contract payment terms.',
      'Check private insurer availability or national export credit agency support before shipping.',
      'Maintain shipping and contract documents so any overdue claim can be assessed.',
    ],
    stepsFr: [
      'Précisez le pays de destination, l’acheteur et les conditions de paiement du contrat.',
      'Vérifiez la disponibilité auprès d’un assureur privé ou de l’agence publique export avant expédition.',
      'Conservez les justificatifs d’expédition et contrats pour tout suivi de sinistre éventuel.',
    ],
    whatToKnow: [
      'Public export agencies often require domestic value-added or national-exporter eligibility rules.',
      'Policy terms, country eligibility, and premium pricing must be confirmed directly with the provider.',
    ],
    whatToKnowFr: [
      'Les agences publiques imposent souvent des règles d’éligibilité (part de valeur ajoutée locale, siège social).',
      'Les pays ouverts, conditions et tarifs doivent être confirmés directement auprès du fournisseur.',
    ],
  },
  {
    id: 'domestic-credit-insurance',
    name: 'Domestic Credit Insurance',
    nameFr: 'Assurance-crédit domestique',
    category: 'insurance',
    topicBucket: 'protection',
    shortDefinition: 'Trade credit insurance for customers in your own country.',
    shortDefinitionFr: 'Assurance-crédit commerciale couvrant les ventes auprès de clients situés dans votre propre pays.',
    youMayBeAbleTo: 'You may be able to protect invoices issued to domestic B2B customers against non-payment.',
    youMayBeAbleToFr: 'Vous pouvez couvrir vos factures émises envers des clients professionnels nationaux contre les impayés.',
    whyItMayHelp: 'Keeps local payment delays or customer bankruptcies from eroding your working capital.',
    whyItMayHelpFr: 'Évite que des retards locaux ou faillites de clients n’affectent votre fonds de roulement.',
    usuallyProvidedBy: 'Private credit insurers',
    usuallyProvidedByFr: 'Assureurs-crédit privés',
    isThisForMe: [
      'Your customers are businesses based in the same country as your company.',
      'You grant 30 to 90 day invoice terms and want continuous buyer credit monitoring.',
    ],
    isThisForMeFr: [
      'Vos clients sont des entreprises établies dans le même pays que le vôtre.',
      'Vous accordez des délais de paiement de 30 à 90 jours et souhaitez un suivi continu de solvabilité.',
    ],
    example:
      'A company sold EUR 100,000 of products to a domestic customer who pays after 90 days and wants protection if the buyer defaults.',
    exampleFr:
      'Une entreprise a vendu 100 000 EUR de produits à un client national qui paie à 90 jours et souhaite se protéger en cas de défaut.',
    steps: [
      'Submit your domestic buyer list or key accounts for insurer credit assessment.',
      'Trade within approved buyer limits as you issue invoices.',
      'Report overdue accounts promptly if a customer misses due dates so collections or compensation start.',
    ],
    stepsFr: [
      'Soumettez vos acheteurs nationaux à l’évaluation de l’assureur.',
      'Facturez dans la limite des encours approuvés pour chaque client.',
      'Déclarez rapidement tout retard pour déclencher le recouvrement ou l’indemnisation.',
    ],
    whatToKnow: [
      'Does not guarantee approval for every buyer; high-risk customers may receive partial or zero limits.',
      'You still manage normal billing unless collections support is included in the policy.',
    ],
    whatToKnowFr: [
      'Chaque acheteur reste évalué individuellement ; certaines limites peuvent être réduites ou refusées.',
      'Vous restez responsable de la facturation courante sauf inclusion d’un service de recouvrement.',
    ],
  },
  {
    id: 'factoring',
    name: 'Factoring',
    nameFr: 'Affacturage',
    category: 'financing',
    topicBucket: 'cash',
    shortDefinition: 'You sell your unpaid invoices to a financing company. It advances money now and usually also collects payment from your customer.',
    shortDefinitionFr: 'Vous cédez vos factures impayées à une société d’affacturage. Elle vous avance les fonds rapidement et assure généralement le recouvrement auprès du client.',
    youMayBeAbleTo: 'You may be able to turn issued B2B invoices into cash now while outsourcing invoice collection.',
    youMayBeAbleToFr: 'Vous pouvez transformer des factures B2B émises en trésorerie immédiate tout en déléguant le recouvrement.',
    whyItMayHelp: 'Bridges long customer payment terms without taking on a fixed multi-year bank loan.',
    whyItMayHelpFr: 'Compense les longs délais de paiement clients sans contracter un prêt bancaire amortissable à long terme.',
    usuallyProvidedBy: 'Banks, specialised factoring companies, and commercial finance providers',
    usuallyProvidedByFr: 'Banques, sociétés d’affacturage spécialisées et financeurs commerciaux',
    isThisForMe: [
      'You have already delivered goods or services and hold valid unpaid B2B invoices.',
      'You are comfortable letting the factoring provider communicate with your customers to collect payment.',
    ],
    isThisForMeFr: [
      'Vous avez déjà livré vos biens ou services et détenez des factures B2B valides en attente de règlement.',
      'Vous acceptez que le factor intervienne auprès de vos clients pour encaisser les factures.',
    ],
    example:
      'A company sold EUR 100,000 of products to a customer who pays after 90 days and wants money now to pay staff and suppliers.',
    exampleFr:
      'Une entreprise a vendu 100 000 EUR de produits à un client payant à 90 jours et a besoin de trésorerie immédiate pour payer salaires et fournisseurs.',
    steps: [
      'You issue an invoice to an approved business customer and assign it to the factoring company.',
      'The factor advances an agreed percentage quickly and holds the remaining balance as a reserve.',
      'When your customer pays the factor, the reserve is released minus service and financing fees.',
    ],
    stepsFr: [
      'Vous émettez une facture envers un client professionnel éligible et la cédez à la société d’affacturage.',
      'Le factor vous verse rapidement une avance convenue et conserve une retenue de garantie.',
      'À l’encaissement de la facture par le factor, le solde vous est versé déduction faite des frais.',
    ],
    whatToKnow: [
      'Advance rates, fees, and recourse rules (who bears loss if a customer fails to pay) vary by contract.',
      'Credit insurance is sometimes combined with factoring for non-recourse protection.',
    ],
    whatToKnowFr: [
      'Le taux d’avance, les commissions et le recours en cas d’impayé varient selon le contrat.',
      'L’affacturage est parfois combiné à une assurance-crédit pour une couverture sans recours.',
    ],
  },
  {
    id: 'invoice-financing',
    name: 'Invoice Financing',
    nameFr: 'Financement sur factures',
    category: 'financing',
    topicBucket: 'cash',
    shortDefinition: 'You receive an advance based on your unpaid invoices instead of waiting the customer to pay.',
    shortDefinitionFr: 'Vous obtenez une avance de trésorerie basée sur vos factures impayées au lieu d’attendre le règlement du client.',
    youMayBeAbleTo: 'You may be able to unlock working capital tied up in unpaid business invoices.',
    youMayBeAbleToFr: 'Vous pouvez débloquer la trésorerie immobilisée dans vos factures clients en attente de paiement.',
    whyItMayHelp: 'Releases cash faster as sales grow, matching your funding capacity to actual invoiced turnover.',
    whyItMayHelpFr: 'Libère des liquidités au rythme de vos ventes facturées, sans attendre 60 ou 90 jours.',
    usuallyProvidedBy: 'Commercial banks, factoring houses, and receivables financiers',
    usuallyProvidedByFr: 'Banques commerciales, factors et spécialistes du financement de créances',
    isThisForMe: [
      'You sell to creditworthy business buyers on 30 to 90+ day payment terms.',
      'You want cash now without waiting until invoice maturity.',
    ],
    isThisForMeFr: [
      'Vous vendez à des clients professionnels solvables avec des délais de 30 à 90 jours ou plus.',
      'Vous avez besoin de liquidités immédiatement avant l’échéance des factures.',
    ],
    example:
      'A company sold EUR 100,000 of products to a customer who pays after 90 days and wants money now to fund new orders.',
    exampleFr:
      'Une entreprise a vendu 100 000 EUR de produits à un client qui règle à 90 jours et souhaite obtenir des fonds dès maintenant.',
    steps: [
      'Submit eligible customer invoices and delivery confirmation to the financing institution.',
      'Receive an agreed cash advance once the financier verifies the invoice and customer.',
      'Settle the facility or receive the remaining balance when your customer pays.',
    ],
    stepsFr: [
      'Transmettez les factures éligibles et preuves de livraison à l’établissement financier.',
      'Recevez une avance convenue après vérification de la facture et de l’acheteur.',
      'Remboursez l’avance ou recevez le solde dès que le client règle la facture.',
    ],
    whatToKnow: [
      'Umbrella term covering both factoring (financier collects) and invoice discounting (you collect).',
      'Does not guarantee funding approval; disputed or overdue invoices are usually ineligible.',
    ],
    whatToKnowFr: [
      'Terme générique regroupant notamment l’affacturage (recouvrement délégué) et l’escompte de factures (vous gérez le recouvrement).',
      'Ne garantit pas l’acceptation ; les factures litigieuses ou déjà échues sont généralement exclues.',
    ],
  },
  {
    id: 'invoice-discounting',
    name: 'Invoice Discounting',
    nameFr: 'Escompte de factures',
    category: 'financing',
    topicBucket: 'cash',
    shortDefinition: 'An advance against your invoices while you keep managing your customers and collections.',
    shortDefinitionFr: 'Une avance garantie par vos factures tout en conservant la gestion directe de vos clients et des recouvrements.',
    youMayBeAbleTo: 'You may be able to borrow against unpaid invoices confidentially without changing how you bill or collect.',
    youMayBeAbleToFr: 'Vous pouvez mobiliser vos factures de façon confidentielle tout en continuant à gérer directement vos encaissements.',
    whyItMayHelp: 'Keeps your customer relationship intact while turning receivables into immediate cash.',
    whyItMayHelpFr: 'Préserve votre relation commerciale directe tout en transformant vos créances en liquidités.',
    usuallyProvidedBy: 'Banks and specialist receivables financiers',
    usuallyProvidedByFr: 'Banques et sociétés de financement de créances',
    isThisForMe: [
      'You have strong internal billing and credit-control processes.',
      'You want an advance on receivables without a third party contacting your customers.',
    ],
    isThisForMeFr: [
      'Vous disposez déjà d’un suivi comptable et d’une relance clients structurés.',
      'Vous souhaitez avancer vos factures sans qu’un tiers contacte vos clients.',
    ],
    example:
      'A company sold EUR 100,000 of products to a customer who pays after 90 days and wants money now while keeping its own collections team.',
    exampleFr:
      'Une entreprise a vendu 100 000 EUR de produits à un client payant à 90 jours et souhaite obtenir une avance tout en gardant la main sur le recouvrement.',
    steps: [
      'Agree a revolving invoice-backed facility limit with your bank or financier.',
      'Report eligible invoices and draw funds up to the agreed advance ratio.',
      'Collect customer payments into the designated account to pay down the advance.',
    ],
    stepsFr: [
      'Mettez en place une ligne de financement adossée au poste clients avec votre banque ou financeur.',
      'Déclarez vos factures éligibles et tirez les fonds dans la limite convenue.',
      'Encaissez les paiements clients sur le compte dédié pour apurer l’avance.',
    ],
    whatToKnow: [
      'Often requires established financial reporting, aged-debtor audits, and minimum turnover thresholds.',
      'Your company remains responsible for chasing late payments and bearing customer default unless insured separately.',
    ],
    whatToKnowFr: [
      'Exige souvent une comptabilité suivie, des états de balance âgée et un niveau minimal de chiffre d’affaires.',
      'Votre entreprise reste responsable de la relance et du risque d’impayé sauf assurance-crédit associée.',
    ],
  },
  {
    id: 'reverse-factoring',
    name: 'Reverse Factoring',
    nameFr: 'Affacturage inversé (Supply Chain Finance)',
    category: 'financing',
    topicBucket: 'cash',
    shortDefinition: 'A large buyer’s financing partner pays its suppliers’ approved invoices early. Also called supply chain finance.',
    shortDefinitionFr: 'Le partenaire financier d’un grand acheteur paie par anticipation les factures validées de ses fournisseurs. Aussi appelé financement de la chaîne d’approvisionnement.',
    youMayBeAbleTo: 'You may be able to get paid early by a large buyer’s bank once the buyer approves your invoice.',
    youMayBeAbleToFr: 'Vous pouvez être payé plus tôt par la banque d’un grand client dès que celui-ci approuve votre facture.',
    whyItMayHelp: 'Financing terms rely primarily on the large buyer’s credit profile rather than only your own balance sheet.',
    whyItMayHelpFr: 'Les conditions s’appuient principalement sur la qualité de signature du grand donneur d’ordre.',
    usuallyProvidedBy: 'Corporate banks and supply-chain finance platforms arranged by large buyers',
    usuallyProvidedByFr: 'Banques corporate et plateformes de financement mises en place par les grands acheteurs',
    isThisForMe: [
      'You supply a large enterprise, multinational, or public contractor that already operates a supplier finance programme.',
      'Your buyer approves your invoices early, even if scheduled payment is 60 to 90 days later.',
    ],
    isThisForMeFr: [
      'Vous êtes fournisseur d’un grand groupe ou d’un donneur d’ordre disposant d’un programme de paiement anticipé.',
      'Votre client valide rapidement vos factures mais règle habituellement à 60 ou 90 jours.',
    ],
    example:
      'A company sold EUR 100,000 of products to a large buyer who pays after 90 days and accepts early settlement via the buyer’s bank after invoice approval.',
    exampleFr:
      'Une entreprise a livré pour 100 000 EUR de produits à un grand acheteur réglant à 90 jours et obtient un paiement anticipé via la banque du client après validation.',
    steps: [
      'You deliver the order and send your invoice to the large buyer.',
      'The buyer confirms invoice approval on its supply-chain finance programme.',
      'You choose early payment from the buyer’s financing partner at the agreed programme fee.',
    ],
    stepsFr: [
      'Vous livrez la commande et transmettez votre facture au grand donneur d’ordre.',
      'L’acheteur valide la facture sur la plateforme de financement.',
      'Vous choisissez d’être payé par anticipation par le partenaire financier moyennant une décote convenue.',
    ],
    whatToKnow: [
      'Requires the buyer to set up and approve the programme; an SME usually cannot initiate reverse factoring alone.',
      'Check fees and legal terms with the buyer’s financing partner before opting into early payment.',
    ],
    whatToKnowFr: [
      'Dépend de l’initiative et du programme de l’acheteur ; une PME ne peut généralement pas le mettre en place seule.',
      'Vérifiez les frais appliqués et conditions contractuelles auprès du financeur avant d’opter pour le paiement anticipé.',
    ],
  },
  {
    id: 'supplier-credit',
    name: 'Supplier Credit',
    nameFr: 'Crédit fournisseur',
    category: 'financing',
    topicBucket: 'cash',
    shortDefinition: 'Your supplier lets you pay later, for example after 30 to 90 days.',
    shortDefinitionFr: 'Votre fournisseur accepte un paiement différé, par exemple 30 à 90 jours après livraison.',
    youMayBeAbleTo: 'You may be able to delay paying your vendor until you receive, manufacture, or resell the goods.',
    youMayBeAbleToFr: 'Vous pouvez différer le règlement de votre fournisseur le temps de transformer ou revendre la marchandise.',
    whyItMayHelp: 'Reduces immediate cash outlay when purchasing stock or raw materials without taking a new bank loan.',
    whyItMayHelpFr: 'Réduit le besoin immédiat en trésorerie lors de l’achat de matières premières ou de marchandises sans nouvel emprunt bancaire.',
    usuallyProvidedBy: 'Commercial suppliers and manufacturers (sometimes backed by the supplier’s own credit insurer)',
    usuallyProvidedByFr: 'Fournisseurs et fabricants commerciaux (parfois appuyés par leur propre assureur-crédit)',
    isThisForMe: [
      'You need to buy raw materials or inventory now and generate revenue from selling them weeks later.',
      'Your supplier is open to deferred payment terms once your company profile is verified.',
    ],
    isThisForMeFr: [
      'Vous devez acheter des matières premières ou stocks aujourd’hui et encaissez vos ventes quelques semaines plus tard.',
      'Votre fournisseur est ouvert à accorder un délai de paiement après vérification de votre entreprise.',
    ],
    example:
      'A small company wants to import EUR 50,000 of raw materials and lacks cash today, so it negotiates 60-day payment terms with its supplier.',
    exampleFr:
      'Une petite entreprise souhaite importer 50 000 EUR de matières premières sans trésorerie immédiate et négocie un délai de paiement de 60 jours avec son fournisseur.',
    steps: [
      'Request open-account or deferred payment terms (such as 30–90 days) when negotiating your supply order.',
      'Provide basic company and financial references if the supplier or its credit insurer asks for checks.',
      'Receive the goods now and settle the supplier invoice on the agreed future due date.',
    ],
    stepsFr: [
      'Négociez un délai de paiement (30 à 90 jours) lors de la commande auprès du fournisseur.',
      'Fournissez les références comptables si le fournisseur ou son assureur-crédit le demande.',
      'Recevez la marchandise et réglez la facture à l’échéance convenue.',
    ],
    whatToKnow: [
      'Your supplier decides whether to grant credit terms; their trade credit insurer may influence the limit.',
      'You do not buy the supplier’s insurance policy yourself.',
    ],
    whatToKnowFr: [
      'La décision revient au fournisseur (souvent influencée par la limite accordée par son propre assureur-crédit).',
      'Vous n’achetez pas vous-même l’assurance du fournisseur.',
    ],
  },
  {
    id: 'purchase-financing',
    name: 'Purchase Financing',
    nameFr: 'Financement des achats & importations',
    category: 'financing',
    topicBucket: 'cash',
    shortDefinition:
      'Short-term financing to pay for goods or raw materials before you resell or use them. For imports this can include bank tools such as letters of credit.',
    shortDefinitionFr:
      'Financement à court terme pour régler des marchandises ou matières premières avant leur utilisation ou revente. Pour les importations, il peut inclure des outils bancaires comme la lettre de crédit.',
    youMayBeAbleTo: 'You may be able to finance supplier orders, inventory purchases, or cross-border imports.',
    youMayBeAbleToFr: 'Vous pouvez financer vos commandes fournisseurs, achats de stocks ou importations internationales.',
    whyItMayHelp: 'Allows you to complete supplier payments or issue a bank letter of credit without draining working cash.',
    whyItMayHelpFr: 'Permet de régler vos fournisseurs ou d’émettre un crédit documentaire sans épuiser votre trésorerie courante.',
    usuallyProvidedBy: 'Commercial banks and trade finance institutions',
    usuallyProvidedByFr: 'Banques commerciales et institutions de financement du commerce',
    isThisForMe: [
      'You need to pay a domestic or foreign supplier up front for raw materials or merchandise.',
      'You already have firm orders or predictable sales turnover once goods arrive.',
    ],
    isThisForMeFr: [
      'Vous devez régler comptant ou sécuriser le paiement d’un fournisseur national ou étranger pour des matières premières.',
      'Vous disposez de commandes fermes ou d’un écoulement prévisible dès réception des biens.',
    ],
    example:
      'A small company wants to import EUR 50,000 of raw materials and lacks cash upfront to pay the overseas manufacturer.',
    exampleFr:
      'Une petite entreprise veut importer 50 000 EUR de matières premières et ne dispose pas de la trésorerie pour payer le fournisseur à la commande.',
    steps: [
      'Present the supplier pro-forma invoice, import contract, and expected sales cycle to your bank or financier.',
      'The institution arranges an import loan, trade credit facility, or letter of credit in favour of the supplier.',
      'You receive and process or sell the goods, then repay the short-term facility from sale proceeds.',
    ],
    stepsFr: [
      'Présentez la facture pro-forma, le contrat d’achat et votre cycle de vente à la banque ou au financeur.',
      'L’établissement met en place un financement d’importation ou une lettre de crédit en faveur du fournisseur.',
      'Vous réceptionnez, transformez ou vendez les biens puis remboursez l’avance sur les encaissements.',
    ],
    whatToKnow: [
      'Banks often require proven buyer orders, collateral, or a credit guarantee for newer businesses.',
      'Foreign-exchange and customs timing costs must be factored into your cash plan.',
    ],
    whatToKnowFr: [
      'Les banques exigent souvent des commandes justifiées, des sûretés ou une garantie de crédit.',
      'Tenez compte du risque de change et des délais douaniers dans votre plan de trésorerie.',
    ],
  },
  {
    id: 'short-term-financing',
    name: 'Short-Term Financing',
    nameFr: 'Financement à court terme',
    category: 'financing',
    topicBucket: 'cash',
    shortDefinition: 'A short-term loan or credit line from a bank or financial institution to cover working capital.',
    shortDefinitionFr: 'Un prêt à court terme ou une ligne de crédit accordée par une banque ou institution financière pour couvrir le besoin en fonds de roulement.',
    youMayBeAbleTo: 'You may be able to arrange a revolving credit line or short-term facility for stock and supplier bills.',
    youMayBeAbleToFr: 'Vous pouvez solliciter une ligne de crédit renouvelable ou un crédit de trésorerie à court terme.',
    whyItMayHelp: 'Gives flexible liquidity to absorb timing mismatches between supplier payments and customer receipts.',
    whyItMayHelpFr: 'Offre une souplesse de trésorerie pour couvrir le décalage entre décaissements fournisseurs et encaissements clients.',
    usuallyProvidedBy: 'Commercial banks and non-bank business lenders',
    usuallyProvidedByFr: 'Banques commerciales et prêteurs professionnels',
    isThisForMe: [
      'Your business experiences seasonal peaks or working-capital gaps lasting a few months.',
      'You prefer a single revolving line or short-term loan rather than selling individual invoices.',
    ],
    isThisForMeFr: [
      'Votre activité connaît des pics saisonniers ou des besoins ponctuels de trésorerie sur quelques mois.',
      'Vous préférez une facilité globale plutôt que de céder chaque facture individuellement.',
    ],
    example:
      'A small company wants to import EUR 50,000 of raw materials and lacks cash, so it draws on a short-term working capital line until finished goods are sold.',
    exampleFr:
      'Une petite entreprise souhaite importer 50 000 EUR de matières premières et manque de liquidités ; elle utilise une ligne court terme en attendant la vente des produits.',
    steps: [
      'Prepare recent financial statements and a short cash-flow forecast showing repayment capacity.',
      'Apply to a participating bank or lender for a credit line or short-term working-capital loan.',
      'Draw funds when needed for stock or expenses and repay as customer cash flows in.',
    ],
    stepsFr: [
      'Préparez vos derniers états financiers et un prévisionnel de trésorerie montrant la capacité de remboursement.',
      'Déposez une demande de ligne de trésorerie ou de prêt court terme auprès d’une banque partenaire.',
      'Utilisez les fonds selon vos besoins d’exploitation et remboursez à mesure des encaissements.',
    ],
    whatToKnow: [
      'Lenders assess creditworthiness, historical profitability, and existing debt before setting limits.',
      'If collateral is insufficient, a public credit guarantee may help support the loan request.',
    ],
    whatToKnowFr: [
      'Les prêteurs analysent la solvabilité, la rentabilité passée et l’endettement existant avant d’accorder un plafond.',
      'En cas de garanties insuffisantes, une garantie publique de crédit peut parfois compléter le dossier.',
    ],
  },
  {
    id: 'credit-guarantee',
    name: 'Credit Guarantee',
    nameFr: 'Garantie de crédit',
    category: 'guarantee',
    topicBucket: 'guarantees',
    shortDefinition: 'A guarantee institution promises to cover part of a loan if you cannot repay, which can help you qualify.',
    shortDefinitionFr: 'Un organisme de garantie s’engage à couvrir une partie d’un prêt en cas de défaut de remboursement, ce qui peut faciliter l’accès au crédit.',
    youMayBeAbleTo: 'You may be able to strengthen a bank loan request when your company lacks full collateral.',
    youMayBeAbleToFr: 'Vous pouvez renforcer un dossier de prêt bancaire lorsque votre entreprise manque de garanties matérielles.',
    whyItMayHelp: 'Shares the lending risk with your bank, making lenders more open to financing SMEs.',
    whyItMayHelpFr: 'Partage le risque de crédit avec la banque, facilitant le financement des PME.',
    usuallyProvidedBy: 'Public guarantee agencies, mutual guarantee cooperatives, and development banks',
    usuallyProvidedByFr: 'Organismes publics de garantie, sociétés de caution mutuelle et banques de développement',
    isThisForMe: [
      'A bank views your business project positively but asks for additional security or collateral.',
      'You run an eligible SME operating in a country with public or mutual guarantee schemes.',
    ],
    isThisForMeFr: [
      'Votre banque juge votre projet viable mais demande davantage de garanties ou de sûretés.',
      'Vous dirigez une PME éligible dans un pays disposant de programmes de garantie publics ou mutuels.',
    ],
    example:
      'A small company wants to import EUR 50,000 of raw materials or invest in equipment, lacks physical collateral, and uses a guarantee scheme alongside its bank loan.',
    exampleFr:
      'Une petite entreprise souhaite importer 50 000 EUR de matières premières ou s’équiper sans actif à nantir et s’appuie sur un mécanisme de garantie avec sa banque.',
    steps: [
      'Discuss your financing need with a bank or explore eligible national guarantee programmes.',
      'Submit financial statements and business plans; either you or the bank requests the guarantee.',
      'If both the lender and guarantee institution approve, the bank issues the loan backed by the guarantee share.',
    ],
    stepsFr: [
      'Échangez avec votre banque ou identifiez un programme national de garantie adapté.',
      'Soumettez vos états financiers et votre business plan ; selon le dispositif, la banque ou l’entreprise dépose la demande.',
      'En cas d’accord des deux institutions, la banque accorde le financement adossé à la garantie.',
    ],
    whatToKnow: [
      'A credit guarantee does not give you cash by itself and does not guarantee loan approval.',
      'You are still responsible for repaying 100% of the loan to the bank; guarantees usually carry an annual fee.',
    ],
    whatToKnowFr: [
      'Une garantie ne verse pas de fonds seule et ne garantit pas l’accord du prêt.',
      'Vous restez tenu de rembourser l’intégralité du prêt à la banque ; une commission de garantie s’applique généralement.',
    ],
  },
  {
    id: 'export-guarantee',
    name: 'Export Guarantee',
    nameFr: 'Garantie à l’exportation',
    category: 'guarantee',
    topicBucket: 'guarantees',
    shortDefinition: 'A government-backed guarantee that helps banks lend to exporters, for example to finance costs of export orders.',
    shortDefinitionFr: 'Une garantie publique permettant aux banques de prêter plus facilement aux exportateurs, par exemple pour financer les coûts d’une commande export.',
    youMayBeAbleTo: 'You may be able to help your bank finance production, working capital, or foreign buyer credit for exports.',
    youMayBeAbleToFr: 'Vous pouvez aider votre banque à financer la fabrication, le fonds de roulement ou des commandes export.',
    whyItMayHelp: 'Reduces export lending risk for commercial banks through state-backed support.',
    whyItMayHelpFr: 'Réduit le risque supporté par les banques commerciales sur les opérations export grâce au soutien public.',
    usuallyProvidedBy: 'Government export credit agencies (ECAs)',
    usuallyProvidedByFr: 'Agences publiques de crédit à l’exportation (ECA)',
    isThisForMe: [
      'You have export contracts or orders and need working capital or pre-shipment financing from your bank.',
      'Your business meets national export agency residency or domestic-content criteria.',
    ],
    isThisForMeFr: [
      'Vous disposez de commandes export et avez besoin d’un préfinancement bancaire ou de trésorerie.',
      'Votre entreprise répond aux critères nationaux de l’agence publique export (valeur ajoutée, implantation).',
    ],
    example:
      'A small company needs EUR 50,000 of raw materials to fulfil a confirmed export order and works with its bank and the national export agency to back the loan.',
    exampleFr:
      'Une petite entreprise a besoin de 50 000 EUR de matières premières pour honorer une commande export et associe sa banque à la garantie de l’agence nationale.',
    steps: [
      'Check the eligibility rules of your country’s official export credit agency.',
      'Work with your commercial bank to structure the export working capital or order loan.',
      'The bank or exporter submits the guarantee request to the export agency before facility drawdown.',
    ],
    stepsFr: [
      'Vérifiez les critères d’éligibilité de l’agence publique à l’exportation de votre pays.',
      'Structurez le besoin de financement export avec votre banque commerciale.',
      'La banque ou l’exportateur soumet la demande de garantie à l’agence avant le déblocage des fonds.',
    ],
    whatToKnow: [
      'Final eligibility, domestic value-added requirements, and guarantee limits are decided by the export agency and bank.',
      'Does not replace commercial underwriting or guarantee approval.',
    ],
    whatToKnowFr: [
      'L’éligibilité finale, la part de valeur locale et les plafonds sont décidés par l’agence et la banque.',
      'Ne remplace pas l’analyse de risque bancaire et ne garantit pas l’octroi du financement.',
    ],
  },
  {
    id: 'bank-guarantee',
    name: 'Bank Guarantee',
    nameFr: 'Garantie bancaire',
    category: 'guarantee',
    topicBucket: 'guarantees',
    shortDefinition: 'Your bank promises to pay your customer if you fail to meet a contract obligation.',
    shortDefinitionFr: 'Votre banque s’engage à indemniser votre client ou cocontractant si vous ne respectez pas une obligation contractuelle.',
    youMayBeAbleTo: 'You may be able to reassure a buyer, landlord, or tender authority without tying up cash deposits.',
    youMayBeAbleToFr: 'Vous pouvez rassurer un client, bailleur ou maître d’ouvrage sans immobiliser un dépôt en espèces.',
    whyItMayHelp: 'Often required to bid on larger contracts, receive advance payments, or guarantee commercial leases.',
    whyItMayHelpFr: 'Souvent exigée pour répondre à des appels d’offres, recevoir des acomptes ou garantir un bail commercial.',
    usuallyProvidedBy: 'Commercial banks',
    usuallyProvidedByFr: 'Banques commerciales',
    isThisForMe: [
      'A tender, landlord, or supplier asks for a bank guarantee (bid bond, advance-payment, or performance guarantee).',
      'You want to meet contract security requirements while keeping your working cash available.',
    ],
    isThisForMeFr: [
      'Un appel d’offres, un bailleur ou un fournisseur exige une garantie bancaire (soumission, restitution d’acompte ou bonne exécution).',
      'Vous souhaitez satisfaire à cette exigence contractuelle tout en préservant votre trésorerie.',
    ],
    example:
      'A company wants to bid on a major supply contract or import EUR 50,000 of materials where the counterparty requests a payment or performance bank guarantee.',
    exampleFr:
      'Une entreprise souhaite soumissionner à un marché ou importer 50 000 EUR de matières et le partenaire exige une garantie bancaire de paiement ou de bonne fin.',
    steps: [
      'Share the required guarantee wording and contract details with your bank.',
      'The bank assesses your credit line and issues the guarantee commitment to the beneficiary.',
      'If you complete the contract as agreed, the guarantee expires cleanly without payout.',
    ],
    stepsFr: [
      'Transmettez le modèle de garantie exigé et le contrat à votre banque.',
      'La banque analyse votre capacité de crédit et émet l’engagement en faveur du bénéficiaire.',
      'Si vous exécutez le contrat conformément aux engagements, la garantie prend fin sans décaissement.',
    ],
    whatToKnow: [
      'A bank guarantee is not a cash loan; it counts against your bank credit limits and charges a fee.',
      'If the beneficiary makes a valid claim, your bank pays them and requires immediate reimbursement from you.',
    ],
    whatToKnowFr: [
      'Une garantie bancaire n’est pas un prêt en trésorerie ; elle consomme vos lignes bancaires et entraîne une commission.',
      'Si le bénéficiaire appelle légitimement la garantie, la banque paie puis vous en demande le remboursement immédiat.',
    ],
  },
  {
    id: 'surety-bond',
    name: 'Surety / Performance Bond',
    nameFr: 'Cautionnement / Caution de bonne exécution',
    category: 'bond',
    topicBucket: 'guarantees',
    shortDefinition:
      'An insurer or surety guarantees to your customer that you will complete a contract; if you fail, the surety compensates the customer.',
    shortDefinitionFr:
      'Un assureur ou organisme de caution garantit à votre client que vous exécuterez le contrat ; en cas de défaillance, la caution indemnise le client.',
    youMayBeAbleTo: 'You may be able to provide required bid or performance guarantees via a surety insurer rather than using bank credit lines.',
    youMayBeAbleToFr: 'Vous pouvez fournir des cautions de soumission ou de bonne exécution via un assureur-caution sans consommer vos lignes bancaires.',
    whyItMayHelp: 'Keeps your bank borrowing capacity free for working capital and investment loans.',
    whyItMayHelpFr: 'Préserve vos lignes de crédit bancaires pour vos besoins de fonds de roulement et d’investissement.',
    usuallyProvidedBy: 'Specialty surety insurers and credit insurers',
    usuallyProvidedByFr: 'Assureurs-caution spécialisés et assureurs-crédit',
    isThisForMe: [
      'You sign construction, engineering, or public-sector contracts requiring bid, performance, or retention bonds.',
      'You want an alternative to locking up cash or bank credit limits for contract guarantees.',
    ],
    isThisForMeFr: [
      'Vous signez des contrats de construction, d’ingénierie ou publics exigeant des cautions de soumission ou d’exécution.',
      'Vous souhaitez éviter d’immobiliser du cash ou des lignes bancaires pour ces cautions.',
    ],
    example:
      'A company wins a contract worth EUR 100,000 where the client demands a performance guarantee before project mobilisation.',
    exampleFr:
      'Une entreprise remporte un marché de 100 000 EUR dont le client exige une caution de bonne exécution avant le démarrage.',
    steps: [
      'Apply for a surety bond facility by sharing your company financials and project track record.',
      'Once a bond line is set, request individual bonds for each tender or contract.',
      'The surety issues the bond to your customer; you remain obligated to perform the contract.',
    ],
    stepsFr: [
      'Constituez une ligne de cautionnement en présentant vos états financiers et références techniques.',
      'Une fois la ligne ouverte, demandez l’émission des cautions adaptées à chaque appel d’offres ou marché.',
      'L’assureur émet la caution au profit du client ; vous restez pleinement responsable de l’exécution du contrat.',
    ],
    whatToKnow: [
      'A surety or performance bond guarantees you will complete a contract. It is not a loan.',
      'If a claim is paid to the customer because of your non-performance, the surety has the right to recover that amount from your company.',
    ],
    whatToKnowFr: [
      'Une caution ou garantie de bonne exécution garantit l’exécution d’un contrat. Ce n’est pas un prêt.',
      'Si la caution indemnise le client à la suite d’une défaillance, elle dispose d’un recours pour récupérer les sommes auprès de votre entreprise.',
    ],
  },
];

export const SOLUTIONS_BY_ID: Record<SolutionId, Solution> = SOLUTIONS_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<SolutionId, Solution>
);

export const PUBLIC_7_GOALS: PublicGoal[] = [
  {
    id: 'find-financing',
    number: '01',
    title: 'Find financing',
    titleFr: 'Trouver un financement',
    summary: 'Compare bank credit lines, equipment leasing, factoring, purchase finance, and guaranteed loans.',
    summaryFr: 'Comparez crédits bancaires, crédit-bail, affacturage, financement des achats et prêts garantis.',
    headline: 'Financing structures and lender-ready options',
    headlineFr: 'Solutions de financement et préparation de dossier bancaire',
    reassurance:
      'Review how short-term working capital, invoice advances, and backed credit lines operate before submitting to institutions.',
    reassuranceFr:
      'Découvrez les mécanismes de trésorerie, d’avance sur factures et de financement garanti avant de solliciter un établissement.',
    recommendedSolutionIds: ['purchase-financing', 'invoice-financing', 'short-term-financing'],
    otherSolutionIds: ['factoring', 'supplier-credit', 'credit-guarantee', 'bank-guarantee'],
    askCountry: true,
    publicActions: [
      { label: 'Explore Financing Solutions Guide', labelFr: 'Voir les guides de financement', to: '/financing-solutions' },
      { label: 'Browse Guarantee Schemes', labelFr: 'Explorer les garanties publiques', to: '/guarantees' },
      { label: 'Create Free Business Account', labelFr: 'Créer un compte entreprise', to: '/auth/sign-up?type=business' },
    ],
  },
  {
    id: 'understand-financial-health',
    number: '02',
    title: 'Understand financial health',
    titleFr: 'Comprendre ma santé financière',
    summary: 'Assess liquidity, working capital (WCR), profitability, break-even thresholds, and debt capacity.',
    summaryFr: 'Évaluez votre liquidité, BFR, rentabilité, seuil de rentabilité et capacité d’endettement.',
    headline: 'Clarity on balance sheet, working capital, and cash flow',
    headlineFr: 'Lire votre bilan, votre BFR et votre capacité de remboursement',
    reassurance:
      'Use free calculators and plain-language financial briefings to diagnose ratios before meeting a bank or advisor.',
    reassuranceFr:
      'Utilisez nos calculateurs gratuits et guides pédagogiques pour analyser vos indicateurs avant tout rendez-vous bancaire.',
    recommendedSolutionIds: [],
    otherSolutionIds: [],
    publicActions: [
      { label: 'Open Free Financial Calculators', labelFr: 'Ouvrir les calculateurs gratuits', to: '/resources?tab=tools' },
      { label: 'Read Financial Education Guides', labelFr: 'Lire les guides financiers', to: '/resources?tab=education' },
      { label: '10-Part Business Plan Blueprint', labelFr: 'Modèle de Business Plan (10 parties)', to: '/resources?tab=blueprint' },
    ],
  },
  {
    id: 'protect-my-business',
    number: '03',
    title: 'Protect my business',
    titleFr: 'Protéger mon entreprise',
    summary: 'Safeguard B2B invoices, domestic and export trade credit, performance bonds, and loan guarantees.',
    summaryFr: 'Protégez vos créances clients, ventes export, cautions de marché et garanties de crédit.',
    headline: 'Trade credit insurance, guarantees, and business protection',
    headlineFr: 'Assurance-crédit, garanties publiques et protection des contrats',
    reassurance:
      'Keep credit guarantees, invoice insurance, and operational insurance distinct so you approach the right specialist.',
    reassuranceFr:
      'Distinguez clairement garantie de prêt, assurance-crédit et assurance d’exploitation pour contacter le bon organisme.',
    recommendedSolutionIds: ['trade-credit-insurance', 'export-credit-insurance', 'credit-guarantee'],
    otherSolutionIds: ['domestic-credit-insurance', 'bank-guarantee', 'surety-bond', 'export-guarantee'],
    askCountry: true,
    askCustomerLocation: true,
    specialNote: 'A surety or performance bond guarantees contract execution. It is not a cash loan.',
    specialNoteFr: "Une caution ou garantie de bonne exécution garantit l'exécution d'un contrat. Ce n'est pas un prêt.",
    publicActions: [
      { label: 'Guarantees & Country Explorer', labelFr: 'Explorateur des garanties (12 pays)', to: '/guarantees/countries' },
      { label: 'Business Insurance Directory', labelFr: 'Répertoire assurances professionnelles', to: '/guarantees/insurance-directory' },
      { label: 'Trade Protection & Export Cover', labelFr: 'Protection commerciale & export', to: '/guarantees/trade-protection' },
    ],
  },
  {
    id: 'expand-abroad',
    number: '04',
    title: 'Expand abroad',
    titleFr: 'Se développer à l’international',
    summary: 'Evaluate 12 priority jurisdictions across company formation, taxation, grants, and local banks.',
    summaryFr: 'Comparez 12 juridictions prioritaires : création de société, fiscalité, aides et banques locales.',
    headline: 'Cross-border market entry across 12 target countries',
    headlineFr: 'Implantation internationale sur nos 12 pays cibles',
    reassurance:
      'Every country entry indicates whether records are verified content or require direct confirmation before committing capital.',
    reassuranceFr:
      'Chaque fiche pays précise si le contenu est vérifié ou nécessite une confirmation officielle avant tout engagement.',
    recommendedSolutionIds: ['export-credit-insurance', 'export-guarantee'],
    otherSolutionIds: ['bank-guarantee', 'purchase-financing'],
    askCountry: true,
    publicActions: [
      { label: 'Find & Score Best Country', labelFr: 'Identifier le pays adapté', to: '/expansion/find-country' },
      { label: 'Compare Countries Side-by-Side', labelFr: 'Comparer les pays côte à côte', to: '/expansion/compare' },
      { label: 'Browse Country & Tax Guides', labelFr: 'Consulter les guides pays & fiscalité', to: '/expansion/guides' },
      { label: 'Local Bank & Agency Directory', labelFr: 'Annuaire des banques et agences', to: '/expansion/banks' },
    ],
  },
  {
    id: 'find-partner-subcontractor',
    number: '05',
    title: 'Find a partner or subcontractor',
    titleFr: 'Trouver un partenaire ou sous-traitant',
    summary: 'Connect for subcontracting work packages, co-contracting consortiums, and supply-chain partnerships.',
    summaryFr: 'Trouvez des sous-traitants, formez des groupements en cotraitance ou rejoignez des chaînes d’approvisionnement.',
    headline: 'Subcontracting, business partners, and consortium bidding',
    headlineFr: 'Sous-traitance, partenaires commerciaux et cotraitance',
    reassurance:
      'Publish or browse collaboration notices cleanly separated from debt financing applications.',
    reassuranceFr:
      'Publiez ou consultez des besoins de collaboration, distincts de vos demandes de crédit bancaire.',
    recommendedSolutionIds: ['bank-guarantee', 'surety-bond'],
    otherSolutionIds: ['reverse-factoring'],
    publicActions: [
      { label: 'Find a Subcontractor', labelFr: 'Trouver un sous-traitant', to: '/collaboration/subcontractors' },
      { label: 'Join a Consortium (Co-contracting)', labelFr: 'Rejoindre un consortium (cotraitance)', to: '/collaboration/join-project' },
      { label: 'Browse Business Partners', labelFr: 'Trouver un partenaire commercial', to: '/collaboration/partners' },
    ],
  },
  {
    id: 'buy-sell-value-company',
    number: '06',
    title: 'Buy, sell or value a company',
    titleFr: 'Acheter, céder ou valoriser une entreprise',
    summary: 'Prepare financial history, asset documentation, and strategic positioning for M&A or valuation.',
    summaryFr: 'Préparez vos comptes historiques, justificatifs d’actifs et positionnement pour une cession ou acquisition.',
    headline: 'Transaction readiness, asset documentation, and valuation framing',
    headlineFr: 'Préparation aux transactions, évaluation et due diligence',
    reassurance:
      'Start by organizing multi-year accounts and governance evidence cleanly; dedicated valuation and diligence workbooks arrive in Phase 2.',
    reassuranceFr:
      'Commencez par structurer vos états financiers et votre documentation ; les modules interactifs complets d’évaluation arrivent en Phase 2.',
    recommendedSolutionIds: [],
    otherSolutionIds: [],
    publicActions: [
      { label: 'Open Growth & Transactions Hub', labelFr: 'Ouvrir Croissance & Transactions', to: '/growth' },
      { label: 'Business Support & Succession Playbooks', labelFr: 'Guides cession & croissance', to: '/resources?tab=support' },
      { label: 'Find M&A & Valuation Advisors', labelFr: 'Trouver un conseil en transmission', to: '/resources?tab=experts' },
    ],
  },
  {
    id: 'find-professional-support',
    number: '07',
    title: 'Find professional support',
    titleFr: 'Trouver un accompagnement professionnel',
    summary: 'Explore chartered accountants, CFO advisors, finance trainers, and free structured SME playbooks.',
    summaryFr: 'Découvrez des experts-comptables, directeurs financiers, formateurs et guides pratiques gratuits.',
    headline: 'Advisory specialists, training resources, and SME playbooks',
    headlineFr: 'Experts-comptables, conseillers financiers et accompagnement',
    reassurance:
      'Learn the fundamentals with free educational guides or connect with third-party accounting and financial consultants.',
    reassuranceFr:
      'Accédez aux ressources pédagogiques gratuites ou identifiez un professionnel indépendant pour votre projet.',
    recommendedSolutionIds: [],
    otherSolutionIds: [],
    publicActions: [
      { label: 'Browse Expert & Advisor Directory', labelFr: 'Consulter l’annuaire des experts', to: '/resources?tab=experts' },
      { label: 'Business Support Centre', labelFr: 'Centre d’appui aux entreprises', to: '/resources?tab=support' },
      { label: 'Register as a Professional Partner', labelFr: 'S’inscrire comme partenaire conseil', to: '/auth/sign-up?type=partner' },
    ],
  },
];

export const BUSINESS_NEEDS: Need[] = [
  {
    id: 'buy-import',
    title: 'I need money to purchase or import goods',
    titleFr: 'J’ai besoin de financement pour acheter ou importer des marchandises',
    helpText: 'Compare short-term purchase finance, supplier payment terms, and trade guarantees.',
    helpTextFr: 'Comparez le financement des achats, les délais fournisseurs et les garanties commerciales.',
    headline: 'Ways to pay for stock, raw materials, or imports',
    headlineFr: 'Pistes pour financer vos stocks, matières premières ou importations',
    reassurance:
      'Several everyday banking and supplier options exist before you need to tie up all your working cash.',
    reassuranceFr:
      'Plusieurs solutions bancaires et commerciales permettent d’éviter d’immobiliser toute votre trésorerie.',
    recommendedSolutionIds: ['purchase-financing', 'supplier-credit', 'short-term-financing'],
    otherSolutionIds: ['credit-guarantee', 'bank-guarantee', 'trade-credit-insurance'],
    solutionIds: [
      'purchase-financing',
      'supplier-credit',
      'short-term-financing',
      'credit-guarantee',
      'bank-guarantee',
      'trade-credit-insurance',
    ],
    solutionContextOverrides: {
      'trade-credit-insurance': {
        en: "Your supplier's insurance may help your supplier offer you payment terms; you do not buy it yourself.",
        fr: "L'assurance-crédit de votre fournisseur peut l'aider à vous accorder des délais de paiement ; vous ne la souscrivez pas vous-même.",
      },
    },
    destination: 'insurance-financing',
  },
  {
    id: 'unpaid-invoices',
    title: 'I have sold products but my customer has not paid me yet',
    titleFr: 'J’ai vendu des produits mais mon client ne m’a pas encore payé',
    helpText: 'Explore invoice advances, factoring, and ways to bridge 30–90 day payment terms.',
    helpTextFr: 'Découvrez les avances sur factures, l’affacturage et les solutions pour couvrir vos délais clients.',
    headline: 'Ways to get cash earlier from your unpaid invoices',
    headlineFr: 'Pistes pour obtenir de la trésorerie sur vos factures en attente',
    reassurance:
      'Waiting 30 to 90 days for business customers to pay is common, and invoice-backed options can bridge the gap.',
    reassuranceFr:
      'Attendre 30 à 90 jours le règlement de clients professionnels est courant ; plusieurs mécanismes permettent d’anticiper ces encaissements.',
    recommendedSolutionIds: ['invoice-financing', 'factoring', 'invoice-discounting'],
    otherSolutionIds: ['trade-credit-insurance', 'reverse-factoring'],
    solutionIds: [
      'invoice-financing',
      'factoring',
      'invoice-discounting',
      'trade-credit-insurance',
      'reverse-factoring',
    ],
    askCustomerLocation: true,
    solutionContextOverrides: {
      'trade-credit-insurance': {
        en: 'May help financiers say yes when you request an advance on insured invoices.',
        fr: 'Peut faciliter l’accord des financeurs lorsque vous demandez une avance sur vos factures assurées.',
      },
    },
    destination: 'insurance-financing',
  },
  {
    id: 'protect-from-nonpayment',
    title: 'I want protection if my customers do not pay',
    titleFr: 'Je souhaite être protégé si mes clients ne paient pas',
    helpText: 'Understand domestic and export trade credit insurance and receivables protection.',
    helpTextFr: 'Comprenez l’assurance-crédit domestique ou export et la protection de vos créances.',
    headline: 'Options to protect your business against customer non-payment',
    headlineFr: 'Options pour protéger votre entreprise contre le non-paiement de vos clients',
    reassurance:
      'Trade credit insurance is built specifically to shield your cash flow if a business buyer becomes insolvent or defaults.',
    reassuranceFr:
      'L’assurance-crédit commerciale est conçue pour protéger votre trésorerie si un client professionnel devient insolvable ou fait défaut.',
    recommendedSolutionIds: ['trade-credit-insurance', 'domestic-credit-insurance', 'export-credit-insurance'],
    otherSolutionIds: ['factoring'],
    solutionIds: [
      'trade-credit-insurance',
      'domestic-credit-insurance',
      'export-credit-insurance',
      'factoring',
    ],
    askCustomerLocation: true,
    destination: 'insurance-financing',
  },
  {
    id: 'export-protect',
    title: 'I want to export and protect my international sales',
    titleFr: 'Je veux exporter et sécuriser mes ventes internationales',
    helpText: 'See export credit insurance, government export guarantees, and invoice financing.',
    helpTextFr: 'Découvrez l’assurance-crédit export, les garanties publiques et le financement de factures.',
    headline: 'Protection and financing options for international sales',
    headlineFr: 'Solutions de protection et de financement pour vos ventes à l’export',
    reassurance:
      'Both private insurers and national export credit agencies support SMEs selling across borders.',
    reassuranceFr:
      'Des assureurs privés et des agences publiques nationales accompagnent les PME dans leurs opérations à l’international.',
    recommendedSolutionIds: ['export-credit-insurance', 'export-guarantee', 'invoice-financing'],
    otherSolutionIds: ['trade-credit-insurance', 'factoring'],
    solutionIds: [
      'export-credit-insurance',
      'export-guarantee',
      'invoice-financing',
      'trade-credit-insurance',
      'factoring',
    ],
    askCustomerLocation: true,
    destination: 'insurance-financing',
  },
  {
    id: 'financing-guarantee',
    title: 'I need a guarantee to obtain financing',
    titleFr: 'J’ai besoin d’une garantie pour obtenir un financement',
    helpText: 'Distinguish credit guarantees, bank guarantees, and surety / performance bonds.',
    helpTextFr: 'Distinguez les garanties de crédit, garanties bancaires et cautions de bonne exécution.',
    headline: 'Guarantees and bonds that support bank financing or contracts',
    headlineFr: 'Garanties et cautions pour appuyer un financement ou un contrat',
    reassurance:
      'Public guarantee schemes and commercial guarantees help address collateral gaps when speaking with lenders or clients.',
    reassuranceFr:
      'Les dispositifs publics de garantie et les cautions permettent de répondre aux exigences de sûretés des prêteurs ou donneurs d’ordre.',
    recommendedSolutionIds: ['credit-guarantee', 'bank-guarantee', 'surety-bond'],
    otherSolutionIds: ['export-guarantee'],
    solutionIds: ['credit-guarantee', 'bank-guarantee', 'surety-bond', 'export-guarantee'],
    specialNote: 'A surety or performance bond guarantees you will complete a contract. It is not a loan.',
    specialNoteFr: "Une caution ou garantie de bonne exécution garantit l'exécution d'un contrat. Ce n'est pas un prêt.",
    destination: 'insurance-financing',
  },
];

export const PROVIDERS_SEED: Provider[] = [
  {
    id: 'allianz-trade-ch',
    country: 'CH',
    name: 'Allianz Trade in Switzerland',
    type: 'Private credit insurer',
    website: 'https://www.allianz-trade.com/en_CH.html',
    lastVerified: '2026-12',
    products: [
      {
        name: 'SIMPLICITY',
        categories: ['insurance'],
        needIds: ['protect-from-nonpayment', 'export-protect'],
        covers:
          'Protection against losses when business customers do not pay; available in Switzerland and 25 other countries per the provider page.',
        whoCanApply: 'Small companies per the provider page.',
        conditions: 'Contact provider to confirm',
        url: 'https://www.allianz-trade.com/en_CH/warenkreditversicherung/simplicity.html',
      },
      {
        name: 'Surety bonds and guarantees',
        categories: ['bond', 'guarantee'],
        needIds: ['financing-guarantee'],
        covers: 'Listed by the provider among its solutions.',
        url: 'https://www.allianz-trade.com/en_CH.html',
      },
    ],
  },
  {
    id: 'allianz-trade-nl',
    country: 'NL',
    name: 'Allianz Trade in the Netherlands',
    type: 'Private credit insurer',
    website: 'https://www.allianz-trade.com/nl_NL/english.html',
    lastVerified: '2026-12',
    products: [
      {
        name: 'Trade credit insurance, fraud insurance and surety',
        categories: ['insurance', 'bond'],
        needIds: ['protect-from-nonpayment', 'export-protect'],
        covers: 'Protects B2B trade credit per the provider page.',
        url: 'https://www.allianz-trade.com/nl_NL/english.html',
      },
    ],
  },
  {
    id: 'allianz-trade-global',
    country: 'GLOBAL',
    name: 'Allianz Trade (group)',
    type: 'Private credit insurer',
    website: 'https://www.allianz-trade.com/en_global/our-solutions/trade-credit-insurance.html',
    lastVerified: '2026-12',
    products: [
      {
        name: 'Trade Credit Insurance',
        categories: ['insurance'],
        needIds: ['protect-from-nonpayment', 'export-protect', 'unpaid-invoices'],
        covers:
          'Insures trade receivables due within 12 months against customer insolvency, protracted default and, where applicable, certain political events; also surety, fraud insurance and debt collection per the provider page.',
        conditions: 'Contact provider to confirm availability in your country',
      },
    ],
  },
  {
    id: 'coface-ch',
    country: 'CH',
    name: 'Coface in Switzerland',
    type: 'Private credit insurer',
    website: 'https://www.coface.ch/trade-credit-insurance',
    lastVerified: '2026-12',
    products: [
      {
        name: 'Trade credit insurance',
        categories: ['insurance'],
        needIds: ['protect-from-nonpayment', 'export-protect', 'unpaid-invoices'],
        covers:
          'Protection when customers fail to pay invoices; the provider lists facilitating financing as one of four key advantages.',
        url: 'https://www.coface.ch/trade-credit-insurance',
      },
    ],
  },
  {
    id: 'coface-global',
    country: 'GLOBAL',
    name: 'Coface (group)',
    type: 'Private credit insurer',
    website: 'https://www.coface.com/news-economy-and-insights/trade-credit-insurance-in-a-nutshell',
    lastVerified: '2026-12',
    products: [
      {
        name: 'EasyLiner',
        categories: ['insurance'],
        needIds: ['protect-from-nonpayment'],
        covers: 'Online credit insurance for SMEs and very small companies per the provider page.',
        conditions: 'Contact provider to confirm availability in your country',
      },
      {
        name: 'TradeLiner',
        categories: ['insurance'],
        needIds: ['protect-from-nonpayment', 'export-protect'],
        covers: 'Credit insurance for SMEs and mid-sized companies per the provider page.',
        conditions: 'Contact provider to confirm availability in your country',
      },
    ],
  },
  {
    id: 'atradius-global',
    country: 'GLOBAL',
    name: 'Atradius (group)',
    type: 'Private credit insurer',
    website: 'https://group.atradius.com/oneteam',
    lastVerified: '2026-12',
    products: [
      {
        name: 'Trade credit insurance, surety and collections',
        categories: ['insurance', 'bond'],
        needIds: ['protect-from-nonpayment', 'export-protect'],
        covers: 'Trade credit insurance, surety and debt collection; headquartered in Amsterdam.',
        conditions: 'Contact provider to confirm availability in your country',
      },
    ],
  },
  {
    id: 'atradius-dsb-nl',
    country: 'NL',
    name: 'Atradius Dutch State Business',
    type: 'Government export agency',
    website: 'https://business.gov.nl/subsidies-and-schemes/export-insurance-policy/',
    lastVerified: '2026-12',
    products: [
      {
        name: 'Dutch State export credit insurance and guarantees',
        categories: ['insurance', 'guarantee'],
        needIds: ['export-protect', 'financing-guarantee'],
        covers:
          'Insures export transactions on behalf of the Dutch State, including export credit guarantees that help banks increase export finance.',
        whoCanApply: 'Exporters of capital goods or services from the Netherlands; banks can also apply.',
        conditions: 'Contact provider to confirm',
        url: 'https://www.government.nl/themes/economy/enterprise-and-innovation/excport-credit-insurances-eci',
      },
    ],
  },
  {
    id: 'serv-ch',
    country: 'CH',
    name: 'SERV Swiss Export Risk Insurance',
    type: 'Government export agency',
    website: 'https://www.seco.admin.ch/en/swiss-export-risk-insurance',
    lastVerified: '2026-12',
    products: [
      {
        name: 'Export insurance and guarantees',
        categories: ['insurance', 'guarantee'],
        needIds: ['export-protect', 'financing-guarantee'],
        covers: 'Supplier credit insurance, pre-shipment risk insurance, buyer credit insurance and working capital insurance.',
        whoCanApply: 'Exporters based in Switzerland whose exports contain a reasonable share of Swiss value added.',
        conditions: 'Contact provider to confirm',
        url: 'https://www.kmu.admin.ch/en/services-of-swiss-export-risk-insurance-serv',
      },
    ],
  },
  {
    id: 'exim-us',
    country: 'US',
    name: 'EXIM (Export-Import Bank of the United States)',
    type: 'Government export agency',
    website: 'https://www.exim.gov/government-exim-export-support',
    lastVerified: '2026-12',
    products: [
      {
        name: 'Export Credit Insurance (Small Business Multi-Buyer and Single-Buyer)',
        categories: ['insurance'],
        needIds: ['export-protect', 'protect-from-nonpayment', 'unpaid-invoices'],
        covers:
          'Payment coverage for commercial and political risks on export sales; lenders may be more willing to advance money against insured receivables.',
        url: 'https://exim.gov/community/small-businesses-exporters',
      },
      {
        name: 'Working Capital Loan Guarantee',
        categories: ['guarantee', 'financing'],
        needIds: ['export-protect', 'financing-guarantee'],
        covers:
          "EXIM guarantees a lender's working capital loan to an exporter; the guarantee can be up to 90% of eligible loans.",
        whoCanApply: 'Contact provider to confirm (the lender applies)',
        url: 'https://exim.gov/products/workingcapital',
      },
    ],
  },
  {
    id: 'credendo-be',
    country: 'BE',
    name: 'Credendo',
    type: 'Government export agency and private insurer',
    website: 'https://credendo.com/en/node/1178',
    lastVerified: '2026-12',
    products: [
      {
        name: 'Credendo Export Finance Solutions',
        categories: ['financing', 'guarantee'],
        needIds: ['export-protect', 'financing-guarantee'],
        covers:
          'Advice on credit structuring and tailor-made financing solutions for exporting SMEs with a Belgian interest.',
        conditions: 'Contact provider to confirm',
      },
      {
        name: 'Credendo Trade Credit Insurance',
        categories: ['insurance'],
        needIds: ['protect-from-nonpayment', 'export-protect'],
        covers: 'Short-term trade credit insurance.',
        url: 'https://finance.belgium.be/en/iefa/topics/bilateral/export_credit_insurance',
      },
    ],
  },
  {
    id: 'bpifrance-fr',
    country: 'FR',
    name: 'Bpifrance Assurance Export',
    type: 'Government export agency',
    website: 'https://www.bpifrance.fr/',
    lastVerified: '2026-12',
    products: [
      {
        name: 'State export guarantees and insurance',
        categories: ['insurance', 'guarantee'],
        needIds: ['export-protect', 'financing-guarantee'],
        covers: 'Manages State export guarantees on behalf of the French State.',
        conditions: 'Contact provider to confirm',
      },
    ],
  },
  {
    id: 'egap-cz',
    country: 'CZ',
    name: 'EGAP',
    type: 'Government export agency',
    website: 'https://www.egap.cz/en',
    lastVerified: '2026-12',
    products: [
      {
        name: 'Export credit insurance',
        categories: ['insurance'],
        needIds: ['export-protect'],
        covers: 'State-owned export credit insurance company.',
        conditions: 'Contact provider to confirm',
      },
    ],
  },
];

export const BROWSE_TOPIC_BUCKETS: {
  id: 'protection' | 'cash' | 'guarantees';
  title: string;
  titleFr: string;
  subtitle: string;
  subtitleFr: string;
  solutionIds: SolutionId[];
}[] = [
  {
    id: 'protection',
    title: 'Protection if customers do not pay',
    titleFr: 'Protection si vos clients ne paient pas',
    subtitle: 'Trade credit insurance options for domestic and export sales.',
    subtitleFr: 'Solutions d’assurance-crédit pour ventes nationales et export.',
    solutionIds: ['trade-credit-insurance', 'domestic-credit-insurance', 'export-credit-insurance'],
  },
  {
    id: 'cash',
    title: 'Cash now',
    titleFr: 'Trésorerie immédiate',
    subtitle: 'Financing solutions for unpaid invoices, supplier terms, and stock purchases.',
    subtitleFr: 'Solutions de financement sur factures, délais fournisseurs et achats de stocks.',
    solutionIds: [
      'invoice-financing',
      'factoring',
      'invoice-discounting',
      'reverse-factoring',
      'purchase-financing',
      'supplier-credit',
      'short-term-financing',
    ],
  },
  {
    id: 'guarantees',
    title: 'Guarantees and bonds',
    titleFr: 'Garanties et cautions',
    subtitle: 'Public loan guarantees, export guarantees, bank guarantees, and performance bonds.',
    subtitleFr: 'Garanties publiques de prêt, garanties export, garanties bancaires et cautions.',
    solutionIds: ['credit-guarantee', 'export-guarantee', 'bank-guarantee', 'surety-bond'],
  },
];

export function getRecommendedSolutionsForNeed(
  need: Need,
  customerLocation?: CustomerLocationScope | null
): { recommended: Solution[]; other: Solution[] } {
  let recIds: SolutionId[] = [...need.recommendedSolutionIds];

  if (need.id === 'protect-from-nonpayment') {
    if (customerLocation === 'same-country') {
      recIds = ['trade-credit-insurance', 'domestic-credit-insurance'];
    } else if (customerLocation === 'abroad') {
      recIds = ['trade-credit-insurance', 'export-credit-insurance'];
    } else {
      recIds = ['trade-credit-insurance', 'domestic-credit-insurance', 'export-credit-insurance'];
    }
  }

  const recommended = recIds.slice(0, 3).map((id) => SOLUTIONS_BY_ID[id]).filter(Boolean);
  const otherIds = need.otherSolutionIds.filter((id) => !recIds.includes(id));
  const other = otherIds.map((id) => SOLUTIONS_BY_ID[id]).filter(Boolean);

  return { recommended, other };
}

export function getProviderTypeCategory(
  type: string
): 'Private insurer' | 'Government export agency' | 'Other' {
  const lower = type.toLowerCase();
  if (lower.includes('government export agency') && lower.includes('private')) {
    return 'Government export agency';
  }
  if (lower.includes('government export agency')) return 'Government export agency';
  if (lower.includes('private')) return 'Private insurer';
  return 'Other';
}

export function getCountryDisplayName(code: string, lang: 'en' | 'fr' = 'en'): string {
  if (code === 'GLOBAL') return lang === 'fr' ? 'International (GLOBAL)' : 'International (GLOBAL)';
  if (code === 'OTHER') return lang === 'fr' ? 'Autre pays' : 'Other country';
  const match = SUPPORTED_12_COUNTRIES.find((c) => c.code === code.toUpperCase());
  if (!match) return code;
  return lang === 'fr' ? match.nameFr : match.name;
}

const SESSION_COUNTRY_KEY = 'gbfp_wizard_country_v1';
const SESSION_CUSTOMER_LOC_KEY = 'gbfp_wizard_customer_loc_v1';

export function getSavedSessionCountry(): CountrySelection | '' {
  try {
    const val = sessionStorage.getItem(SESSION_COUNTRY_KEY) || '';
    return val as CountrySelection | '';
  } catch {
    return '';
  }
}

export function saveSessionCountry(country: CountrySelection | ''): void {
  try {
    if (country) sessionStorage.setItem(SESSION_COUNTRY_KEY, country);
    else sessionStorage.removeItem(SESSION_COUNTRY_KEY);
  } catch {
    // ignore
  }
}

export function getSavedCustomerLocation(): CustomerLocationScope | '' {
  try {
    return (sessionStorage.getItem(SESSION_CUSTOMER_LOC_KEY) || '') as CustomerLocationScope | '';
  } catch {
    return '';
  }
}

export function saveSessionCustomerLocation(loc: CustomerLocationScope | ''): void {
  try {
    if (loc) sessionStorage.setItem(SESSION_CUSTOMER_LOC_KEY, loc);
    else sessionStorage.removeItem(SESSION_CUSTOMER_LOC_KEY);
  } catch {
    // ignore
  }
}
