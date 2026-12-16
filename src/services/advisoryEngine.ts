import {
  FINANCING_TAXONOMY_ITEMS,
  doesCountryMatchEligibility,
  doesProductMatchTaxonomy,
  type FinancingTaxonomyItem,
} from '../config/financingTaxonomy.ts';
import type {
  AdvisoryFinancingPurpose,
  FinancingAdvisoryAssessment,
  FinancingAdvisoryNextStep,
  FinancingAdvisoryQuestionnaire,
  FinancingProduct,
  FinancialYearRecord,
} from '../types/domain.ts';
import { computeFinancialYearSummary } from './diagnosticEngine.ts';
import { computePeriodicAnnuityPayment } from './financialMath.ts';

export interface AdvisoryCategoryGroup {
  id:
    | 'business_loans'
    | 'equipment_financing'
    | 'working_capital'
    | 'invoice_factoring'
    | 'export_financing'
    | 'investment_financing'
    | 'guarantees_other';
  label_en: string;
  label_fr: string;
  summary_en: string;
  summary_fr: string;
  purposes: AdvisoryFinancingPurpose[];
  taxonomyIds: string[];
  routeTo: string;
}

export const ADVISORY_FINANCING_CATEGORIES: AdvisoryCategoryGroup[] = [
  {
    id: 'business_loans',
    label_en: 'Business loans',
    label_fr: 'Prêts professionnels',
    summary_en: 'Medium- and long-term amortizing loans for premises, acquisitions, or structured growth.',
    summary_fr: 'Prêts amortissables à moyen et long terme pour locaux, acquisitions ou projets structurés.',
    purposes: ['real_estate', 'investment', 'expansion'],
    taxonomyIds: ['commercial-real-estate-loan', 'business-acquisition-loan', 'intangible-rd-loan', 'bridge-loan'],
    routeTo: '/financing-solutions',
  },
  {
    id: 'equipment_financing',
    label_en: 'Equipment financing',
    label_fr: 'Financement d’équipements',
    summary_en: 'Machinery loans, equipment leasing, operational rental, and asset sale-and-leaseback.',
    summary_fr: 'Prêts matériel, crédit-bail mobilier, location longue durée et cession-bail.',
    purposes: ['equipment'],
    taxonomyIds: ['equipment-machinery-loan', 'equipment-leasing', 'long-term-operational-rental', 'sale-and-leaseback'],
    routeTo: '/financing-solutions',
  },
  {
    id: 'working_capital',
    label_en: 'Working capital financing',
    label_fr: 'Financement du besoin en fonds de roulement',
    summary_en: 'Revolving credit lines, authorized overdrafts, cash facilities, and seasonal credit.',
    summary_fr: 'Lignes de crédit renouvelables, découverts autorisés, facilités de caisse et crédits de campagne.',
    purposes: ['working_capital'],
    taxonomyIds: ['revolving-credit-line', 'authorized-overdraft', 'short-term-cash-facility', 'seasonal-credit'],
    routeTo: '/financing-solutions',
  },
  {
    id: 'invoice_factoring',
    label_en: 'Invoice financing & factoring',
    label_fr: 'Financement de factures & affacturage',
    summary_en: 'Convert B2B receivables into earlier cash via factoring, discounting, or supply chain finance.',
    summary_fr: 'Mobiliser les créances clients B2B par affacturage, escompte, cession Dailly ou affacturage inversé.',
    purposes: ['invoice_factoring', 'working_capital'],
    taxonomyIds: ['factoring', 'invoice-discounting', 'reverse-factoring', 'dailly-assignment'],
    routeTo: '/financing-solutions',
  },
  {
    id: 'export_financing',
    label_en: 'Export financing',
    label_fr: 'Financement à l’export',
    summary_en: 'Import/export letters of credit, pre-shipment advances, and buyer credit facilities.',
    summary_fr: 'Crédits documentaires, préfinancement export, commandes internationales et crédits acheteur.',
    purposes: ['export_trade'],
    taxonomyIds: ['letter-of-credit', 'export-pre-shipment-finance', 'buyer-supplier-credit', 'forfaiting'],
    routeTo: '/guarantees/trade-protection',
  },
  {
    id: 'investment_financing',
    label_en: 'Investment financing',
    label_fr: 'Financement d’investissement & capital',
    summary_en: 'Expansion capital, subordinated quasi-equity loans, R&D facilities, and equity partners.',
    summary_fr: 'Fonds de croissance, prêts participatifs subordonnés, financements R&D et partenaires en capital.',
    purposes: ['expansion', 'investment'],
    taxonomyIds: ['participatory-subordinated-loan', 'equity-quasi-equity', 'intangible-rd-loan', 'revenue-based-financing'],
    routeTo: '/growth',
  },
  {
    id: 'guarantees_other',
    label_en: 'Guarantees & other financing support',
    label_fr: 'Garanties & autres soutiens au financement',
    summary_en: 'Public SME credit guarantees, trade credit insurance, and complementary alternative mechanisms.',
    summary_fr: 'Garanties publiques PME, assurance-crédit commerciale et mécanismes complémentaires.',
    purposes: ['guarantees_support', 'working_capital', 'expansion', 'export_trade'],
    taxonomyIds: ['crowdfunding-crowdlending', 'revenue-based-financing', 'real-estate-leasing'],
    routeTo: '/guarantees',
  },
];

export const ADVISORY_PURPOSE_LABELS: Record<
  AdvisoryFinancingPurpose,
  { en: string; fr: string; desc_en: string; desc_fr: string }
> = {
  working_capital: {
    en: 'Working capital financing',
    fr: 'Besoin en fonds de roulement / trésorerie',
    desc_en: 'Stabilize cash flow, supplier payments, payroll cycles, or seasonal inventory.',
    desc_fr: 'Stabiliser la trésorerie, les paiements fournisseurs, les salaires ou les pics saisonniers.',
  },
  equipment: {
    en: 'Equipment or vehicle financing',
    fr: 'Équipements, machines ou véhicules',
    desc_en: 'Acquire industrial machinery, commercial fleets, or productive hardware.',
    desc_fr: 'Acquérir des machines industrielles, véhicules utilitaires ou équipements techniques.',
  },
  expansion: {
    en: 'Business growth & expansion',
    fr: 'Développement & expansion d’activité',
    desc_en: 'Open new markets, expand commercial capacity, or launch new product lines.',
    desc_fr: 'Ouvrir de nouveaux marchés, accroître la capacité ou lancer de nouvelles offres.',
  },
  export_trade: {
    en: 'International trade & export financing',
    fr: 'Commerce international & exportation',
    desc_en: 'Fulfill cross-border contracts, letters of credit, and supplier/buyer terms.',
    desc_fr: 'Exécuter des contrats export, crédits documentaires et cycles internationaux.',
  },
  invoice_factoring: {
    en: 'Invoice financing & factoring',
    fr: 'Financement de factures & affacturage',
    desc_en: 'Unlock liquidity tied up in 30–90+ day B2B customer receivables.',
    desc_fr: 'Transformer plus vite vos factures clients B2B à 30–90+ jours en trésorerie.',
  },
  real_estate: {
    en: 'Commercial buildings & premises',
    fr: 'Locaux & immobilier professionnel',
    desc_en: 'Purchase, construct, or fit out offices, warehouses, or workshops.',
    desc_fr: 'Acheter, construire ou aménager des bureaux, entrepôts ou ateliers.',
  },
  investment: {
    en: 'Strategic investment, acquisition or equity',
    fr: 'Investissement stratégique, reprise ou capital',
    desc_en: 'Finance an acquisition, R&D programme, or long-term capital strengthening.',
    desc_fr: 'Financer une acquisition, un programme R&D ou un renforcement des fonds propres.',
  },
  guarantees_support: {
    en: 'Guarantees & risk protection support',
    fr: 'Garanties publiques & couverture de risque',
    desc_en: 'Explore SME loan guarantees or trade credit insurance alongside bank credit.',
    desc_fr: 'Identifier une garantie publique PME ou assurance-crédit en appui d’un dossier.',
  },
};

const PURPOSE_TO_TAXONOMY: Record<AdvisoryFinancingPurpose, string[]> = {
  working_capital: ['revolving-credit-line', 'authorized-overdraft', 'short-term-cash-facility', 'seasonal-credit'],
  equipment: ['equipment-machinery-loan', 'equipment-leasing', 'long-term-operational-rental', 'sale-and-leaseback'],
  expansion: ['intangible-rd-loan', 'participatory-subordinated-loan', 'revolving-credit-line', 'equity-quasi-equity'],
  export_trade: ['export-pre-shipment-finance', 'letter-of-credit', 'buyer-supplier-credit', 'forfaiting'],
  invoice_factoring: ['factoring', 'invoice-discounting', 'reverse-factoring', 'dailly-assignment'],
  real_estate: ['commercial-real-estate-loan', 'real-estate-leasing', 'bridge-loan'],
  investment: ['business-acquisition-loan', 'participatory-subordinated-loan', 'equity-quasi-equity', 'revenue-based-financing'],
  guarantees_support: ['equipment-machinery-loan', 'revolving-credit-line', 'intangible-rd-loan'],
};

export function createDefaultQuestionnaire(defaults?: Partial<FinancingAdvisoryQuestionnaire>): FinancingAdvisoryQuestionnaire {
  return {
    companyName: defaults?.companyName ?? '',
    country: defaults?.country ?? 'Switzerland',
    jurisdictionCode: defaults?.jurisdictionCode ?? 'CH',
    industry: defaults?.industry ?? 'Manufacturing',
    businessActivity: defaults?.businessActivity ?? '',
    companySize: defaults?.companySize ?? 'small',
    financingPurpose: defaults?.financingPurpose ?? 'working_capital',
    requiredAmount: defaults?.requiredAmount ?? 250000,
    currency: defaults?.currency ?? 'CHF',
    desiredDurationMonths: defaults?.desiredDurationMonths ?? 36,
    financialSituation: defaults?.financialSituation ?? 'profitable_stable',
    annualRevenueApprox: defaults?.annualRevenueApprox ?? null,
    hasExistingCommitments: defaults?.hasExistingCommitments ?? false,
    existingLoansSummary: defaults?.existingLoansSummary ?? '',
    existingAnnualDebtService: defaults?.existingAnnualDebtService ?? null,
    availableGuarantees: defaults?.availableGuarantees ?? '',
    collateralTypes: defaults?.collateralTypes ?? [],
    projectSummary: defaults?.projectSummary ?? '',
  };
}

function estimateAnnualIllustrativePayment(principal: number, months: number): number | null {
  if (!principal || principal <= 0 || !months || months <= 0) return null;
  // Purely illustrative reference sizing at a neutral 5.5% annualized benchmark (never a quoted rate)
  const monthlyPayment = computePeriodicAnnuityPayment(principal, 5.5, months, 12);
  return monthlyPayment > 0 ? Math.round(monthlyPayment * 12) : null;
}

export function buildAdvisoryRequiredDocs(
  q: FinancingAdvisoryQuestionnaire
): FinancingAdvisoryAssessment['requiredDocuments'] {
  const base: FinancingAdvisoryAssessment['requiredDocuments'] = [
    {
      key: 'financial_statements',
      label_en: 'Latest annual financial statements (Balance Sheet & Income Statement, 2–3 years if available)',
      label_fr: 'Derniers états financiers annuels (bilan et compte de résultat, 2 à 3 exercices si disponibles)',
      category: 'Financial Statements',
      required: true,
    },
    {
      key: 'incorporation_registry',
      label_en: 'Commercial register extract & company identification',
      label_fr: 'Extrait du registre du commerce et identification légale de l’entreprise',
      category: 'Legal & Governance',
      required: true,
    },
    {
      key: 'project_cashflow',
      label_en: '12–24 month cash-flow forecast & project use of funds summary',
      label_fr: 'Prévisionnel de trésorerie à 12–24 mois et détail de l’utilisation des fonds',
      category: 'Business Plan',
      required: true,
    },
  ];

  if (q.financingPurpose === 'equipment') {
    base.push({
      key: 'equipment_quotes',
      label_en: 'Supplier pro-forma invoices or asset specifications for financed equipment',
      label_fr: 'Devis fournisseurs pro forma ou fiches techniques des équipements visés',
      category: 'Financing Application',
      required: true,
    });
  } else if (q.financingPurpose === 'invoice_factoring') {
    base.push({
      key: 'receivables_aging',
      label_en: 'Aged accounts receivable ledger & top customer concentration overview',
      label_fr: 'Balance âgée clients et répartition des principaux débiteurs B2B',
      category: 'Financial Statements',
      required: true,
    });
  } else if (q.financingPurpose === 'export_trade') {
    base.push({
      key: 'trade_contracts',
      label_en: 'Signed export/import contracts, purchase orders, or shipping milestones',
      label_fr: 'Contrats export/import signés, bons de commande ou justificatifs d’expédition',
      category: 'Financing Application',
      required: true,
    });
  } else if (q.financingPurpose === 'real_estate') {
    base.push({
      key: 'property_dossier',
      label_en: 'Purchase agreement / architectural estimate & independent property appraisal (if available)',
      label_fr: 'Compromis ou devis de travaux et estimation immobilière indépendante (si disponible)',
      category: 'Collateral',
      required: true,
    });
  } else if (q.financingPurpose === 'investment' || q.financingPurpose === 'expansion') {
    base.push({
      key: 'business_plan_full',
      label_en: 'Structured Business Plan & management team overview',
      label_fr: 'Business plan structuré et présentation de l’équipe dirigeante',
      category: 'Business Plan',
      required: false,
    });
  }

  if (q.hasExistingCommitments) {
    base.push({
      key: 'debt_schedule',
      label_en: 'Current loan & leasing repayment schedule',
      label_fr: 'Tableau des emprunts et crédits-bails en cours',
      category: 'Financial Statements',
      required: false,
    });
  }

  if (q.collateralTypes.length > 0 || q.availableGuarantees.trim()) {
    base.push({
      key: 'collateral_evidence',
      label_en: 'Collateral ownership proof or public guarantee eligibility overview',
      label_fr: 'Justificatifs de sûretés disponibles ou cadrage d’éligibilité garantie',
      category: 'Collateral',
      required: false,
    });
  }

  return base;
}

export function buildAdvisoryAssessment(
  questionnaire: FinancingAdvisoryQuestionnaire,
  latestFiscalYear?: FinancialYearRecord | null
): FinancingAdvisoryAssessment {
  const summary = latestFiscalYear ? computeFinancialYearSummary(latestFiscalYear) : null;
  const estAnnualPayment = estimateAnnualIllustrativePayment(
    questionnaire.requiredAmount,
    questionnaire.desiredDurationMonths
  );

  const dscrIndicator = summary?.indicators.find((i) => i.key === 'dscr');
  const equityToAssetsIndicator = summary?.indicators.find(
    (i) => i.key === 'financialAutonomy' || i.key === 'equity_to_assets'
  );

  const rawCfads =
    latestFiscalYear?.cfads ??
    summary?.operatingCashFlowComputed ??
    summary?.caf ??
    summary?.ebitda ??
    null;
  const existingDebtService = questionnaire.existingAnnualDebtService ?? latestFiscalYear?.annualDebtService ?? 0;

  let repaymentCapacitySummary_en =
    'Complete your historical financial diagnostic or cash-flow projection to quantify annual repayment headroom before institutional submission.';
  let repaymentCapacitySummary_fr =
    'Complétez votre diagnostic financier historique ou votre prévisionnel de trésorerie pour quantifier votre capacité annuelle de remboursement avant transmission aux établissements.';

  if (rawCfads !== null && estAnnualPayment !== null) {
    const projectedTotalDebtService = existingDebtService + estAnnualPayment;
    const indicativeRatio = projectedTotalDebtService > 0 ? Number((rawCfads / projectedTotalDebtService).toFixed(2)) : null;
    repaymentCapacitySummary_en = `Based on latest stored diagnostic (${summary?.label ?? ''} ${summary?.currency ?? questionnaire.currency}), operating cash generation (CFADS/EBITDA: ${rawCfads.toLocaleString()}) compared against existing debt service plus an illustrative new annual schedule (~${questionnaire.currency} ${estAnnualPayment.toLocaleString()}/yr) indicates ${indicativeRatio !== null ? `${indicativeRatio}x indicative coverage` : 'reviewable capacity'}. Final underwriting criteria remain strictly determined by each institution.`;
    repaymentCapacitySummary_fr = `Sur la base de votre dernier diagnostic enregistré (${summary?.label ?? ''} ${summary?.currency ?? questionnaire.currency}), la capacité d’autofinancement (CFADS/EBITDA : ${rawCfads.toLocaleString()}) rapprochée du service de dette existant et d’une charge annuelle indicative (~${questionnaire.currency} ${estAnnualPayment.toLocaleString()}/an) suggère ${indicativeRatio !== null ? `une couverture indicative de ${indicativeRatio}x` : 'une capacité à confirmer'}. L’analyse finale relève exclusivement de chaque établissement.`;
  } else if (questionnaire.annualRevenueApprox && estAnnualPayment !== null) {
    const burdenPct = Number(((estAnnualPayment / questionnaire.annualRevenueApprox) * 100).toFixed(1));
    repaymentCapacitySummary_en = `Relative to stated approximate revenue (${questionnaire.currency} ${questionnaire.annualRevenueApprox.toLocaleString()}), an illustrative annual repayment sizing (~${questionnaire.currency} ${estAnnualPayment.toLocaleString()}/yr over ${questionnaire.desiredDurationMonths} months) represents ${burdenPct}% of annual turnover. Adding verified financial statements in Financial Diagnostic will refine this view.`;
    repaymentCapacitySummary_fr = `Par rapport au chiffre d’affaires approximatif déclaré (${questionnaire.currency} ${questionnaire.annualRevenueApprox.toLocaleString()}), une échéance annuelle indicative (~${questionnaire.currency} ${estAnnualPayment.toLocaleString()}/an sur ${questionnaire.desiredDurationMonths} mois) représente ${burdenPct} % du chiffre d’affaires. L’ajout des comptes dans le Diagnostic financier affinera ce repère.`;
  }

  let suggestedTaxonomyIds = [...(PURPOSE_TO_TAXONOMY[questionnaire.financingPurpose] ?? ['revolving-credit-line'])];
  // Filter country-specific items cleanly (e.g., Dailly only for FR)
  suggestedTaxonomyIds = suggestedTaxonomyIds.filter((id) => {
    const item = FINANCING_TAXONOMY_ITEMS.find((t) => t.id === id);
    if (!item) return false;
    if (
      item.countryOverlay?.onlyTheseCountries &&
      !item.countryOverlay.countries.includes(questionnaire.jurisdictionCode.toUpperCase())
    ) {
      return false;
    }
    return true;
  });

  if (questionnaire.collateralTypes.length === 0 && questionnaire.financingPurpose === 'expansion') {
    suggestedTaxonomyIds = ['intangible-rd-loan', 'participatory-subordinated-loan', 'revenue-based-financing', 'equity-quasi-equity'];
  }

  return {
    generatedAt: new Date().toISOString(),
    usedDiagnosticFiscalYear: summary?.fiscalYear,
    diagnosticLabel: summary?.label,
    diagnosticBalanced: summary?.balanceSheetBalanced ?? null,
    diagnosticRevenue: latestFiscalYear?.revenue ?? latestFiscalYear?.productionOrOperatingRevenue ?? null,
    diagnosticEbitda: summary?.ebitda ?? null,
    diagnosticCfads: rawCfads,
    diagnosticDscr: dscrIndicator?.value ?? null,
    diagnosticEquityToAssetsPct: equityToAssetsIndicator?.value ?? null,
    estimatedAnnualPayment: estAnnualPayment,
    repaymentCapacitySummary_en,
    repaymentCapacitySummary_fr,
    suggestedTaxonomyIds,
    requiredDocuments: buildAdvisoryRequiredDocs(questionnaire),
    preliminaryNotice_en:
      'Preliminary Advisory Guidance Only: This structured assessment organizes your financing needs and preparation checklist. It is not a formal credit decision, loan approval, or binding term sheet.',
    preliminaryNotice_fr:
      'Orientation préliminaire uniquement : cette analyse structure vos besoins de financement et votre liste de préparation. Elle ne constitue ni une décision de crédit formelle, ni un accord de financement.',
  };
}

export function buildDefaultAdvisoryNextSteps(hasDiagnostic: boolean): FinancingAdvisoryNextStep[] {
  return [
    {
      id: 'step-need',
      label_en: 'Complete structured Financing Needs Questionnaire',
      label_fr: 'Compléter le questionnaire structuré de besoins de financement',
      completed: true,
    },
    {
      id: 'step-diag',
      label_en: 'Verify or update multi-year Financial Diagnostic statements',
      label_fr: 'Vérifier ou mettre à jour votre diagnostic financier pluriannuel',
      completed: hasDiagnostic,
      linkTo: '/business/diagnostic',
    },
    {
      id: 'step-docs',
      label_en: 'Upload core supporting documents in the Document Centre',
      label_fr: 'Déposer les pièces justificatives principales dans le Centre documentaire',
      completed: false,
      linkTo: '/documents',
    },
    {
      id: 'step-advisor',
      label_en: 'Request advisor review or confirm preparation readiness',
      label_fr: 'Demander l’appui d’un conseiller ou valider la préparation du dossier',
      completed: false,
    },
    {
      id: 'step-submit',
      label_en: 'Submit structured request to selected institutions via Financing Marketplace',
      label_fr: 'Transmettre la demande structurée aux établissements via la Marketplace',
      completed: false,
      linkTo: '/business/financing-requests?wizard=open',
    },
  ];
}

export interface AdvisorySolutionMatchResult {
  taxonomyItem: FinancingTaxonomyItem;
  categoryGroup: AdvisoryCategoryGroup;
  configuredProducts: FinancingProduct[];
  fitNote_en: string;
  fitNote_fr: string;
}

export function matchAdvisorySolutions(
  questionnaire: FinancingAdvisoryQuestionnaire,
  assessment: FinancingAdvisoryAssessment,
  products: FinancingProduct[] = []
): AdvisorySolutionMatchResult[] {
  const results: AdvisorySolutionMatchResult[] = [];

  for (const taxId of assessment.suggestedTaxonomyIds) {
    const taxonomyItem = FINANCING_TAXONOMY_ITEMS.find((t) => t.id === taxId);
    if (!taxonomyItem) continue;

    const categoryGroup =
      ADVISORY_FINANCING_CATEGORIES.find((cat) => cat.taxonomyIds.includes(taxId)) ??
      ADVISORY_FINANCING_CATEGORIES[0];

    const configuredProducts = products.filter((prod) => {
      if (prod.active === false) return false;
      if (!doesProductMatchTaxonomy(prod, taxId)) return false;
      if (
        questionnaire.jurisdictionCode &&
        prod.eligibleCountries.length > 0 &&
        !doesCountryMatchEligibility(prod.eligibleCountries, questionnaire.jurisdictionCode)
      ) {
        return false;
      }
      if (
        questionnaire.currency &&
        prod.currencies.length > 0 &&
        !prod.currencies.some((c) => c.trim().toUpperCase() === questionnaire.currency.trim().toUpperCase())
      ) {
        return false;
      }
      if (questionnaire.requiredAmount > 0) {
        if (prod.maxAmount > 0 && questionnaire.requiredAmount > prod.maxAmount) return false;
        if (prod.minAmount > 0 && questionnaire.requiredAmount < prod.minAmount) return false;
      }
      return true;
    });

    const fitNote_en =
      configuredProducts.length > 0
        ? `${configuredProducts.length} configured institutional product(s) match your country, currency, and ticket criteria for exploratory comparison.`
        : 'No pre-configured institutional product currently matches all parameters in the directory; can still be submitted selectively or discussed during advisory preparation.';
    const fitNote_fr =
      configuredProducts.length > 0
        ? `${configuredProducts.length} produit(s) d’établissements configurés correspondent à votre pays, devise et montant pour comparaison exploratoire.`
        : 'Aucun produit préconfiguré ne correspond exactement à tous vos paramètres actuellement ; le dossier reste transmissible de manière ciblée ou préparé avec un conseiller.';

    results.push({
      taxonomyItem,
      categoryGroup,
      configuredProducts,
      fitNote_en,
      fitNote_fr,
    });
  }

  return results;
}
