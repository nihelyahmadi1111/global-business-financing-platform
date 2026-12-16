import {
  EXPANSION_COUNTRIES,
  EXPANSION_INDUSTRIES,
  getCountryIndustryProfile,
} from '../data/expansionCountriesAndIndustries.ts';
import {
  INVESTMENT_INCENTIVES,
  REQUIRED_DOCUMENT_RULES,
  getFormationStepsForCountryAndStructure,
  getTaxRulesForCountry,
} from '../data/expansionRulesTaxesAndDirectories.ts';
import type {
  CostEstimatorSnapshot,
  DestinationCountryCode,
  DocumentRequirementLevel,
  ExpansionIndustryId,
  ExpansionScoringWeights,
  InvestmentAssessmentInput,
  InvestmentIncentive,
  RequiredDocumentRule,
  ScoredCountryResult,
} from '../types/expansion.ts';

export const DEFAULT_SCORING_WEIGHTS: ExpansionScoringWeights = {
  industryEcosystemPct: 25,
  marketPotentialPct: 20,
  taxationAndIncentivesPct: 15,
  operatingCostsPct: 15,
  regulatoryAccessibilityPct: 15,
  infrastructurePct: 10,
};

export function normalizeWeights(weights: ExpansionScoringWeights): ExpansionScoringWeights {
  const sum =
    Math.max(0, weights.industryEcosystemPct) +
    Math.max(0, weights.marketPotentialPct) +
    Math.max(0, weights.taxationAndIncentivesPct) +
    Math.max(0, weights.operatingCostsPct) +
    Math.max(0, weights.regulatoryAccessibilityPct) +
    Math.max(0, weights.infrastructurePct);
  if (sum <= 0) return { ...DEFAULT_SCORING_WEIGHTS };
  const scale = 100 / sum;
  return {
    industryEcosystemPct: Math.round(weights.industryEcosystemPct * scale * 10) / 10,
    marketPotentialPct: Math.round(weights.marketPotentialPct * scale * 10) / 10,
    taxationAndIncentivesPct: Math.round(weights.taxationAndIncentivesPct * scale * 10) / 10,
    operatingCostsPct: Math.round(weights.operatingCostsPct * scale * 10) / 10,
    regulatoryAccessibilityPct: Math.round(weights.regulatoryAccessibilityPct * scale * 10) / 10,
    infrastructurePct: Math.round(weights.infrastructurePct * scale * 10) / 10,
  };
}

export function scoreCountriesForAssessment(
  input: InvestmentAssessmentInput,
  customWeights?: ExpansionScoringWeights
): ScoredCountryResult[] {
  const weights = normalizeWeights(customWeights ?? DEFAULT_SCORING_WEIGHTS);

  const results: ScoredCountryResult[] = EXPANSION_COUNTRIES.map((country) => {
    const ci = getCountryIndustryProfile(country.code, input.industryId);
    const incentivesCount = INVESTMENT_INCENTIVES.filter(
      (inc) =>
        inc.countryCode === country.code &&
        (inc.eligibleIndustries === 'all' || inc.eligibleIndustries.includes(input.industryId))
    ).length;

    // 1. Industry ecosystem (base from Country x Industry profile + workforce importance adjustment)
    const workforceAdj = input.workforceImportance === 'High' ? 2 : input.workforceImportance === 'Low' ? 0 : 1;
    const ecoScore = Math.min(98, ci.ecosystemStrengthScore + workforceAdj);

    // 2. Market potential (adjusted if user has preferred region or EU/NA export target)
    let marketScore = country.dimensionProfiles.marketPotential.indexScore;
    if (input.preferredRegion !== 'Any' && country.regionGroup === input.preferredRegion) {
      marketScore = Math.min(98, marketScore + 5);
    }
    if (input.targetMarket === 'Regional bloc (EU / North America)') {
      marketScore = Math.min(98, marketScore + 2);
    }

    // 3. Taxation & incentives (boosted slightly when tax incentives rated High & candidate incentives exist)
    const taxBonus = input.taxIncentiveImportance === 'High' && incentivesCount >= 1 ? 3 : 0;
    const taxScore = Math.min(96, country.dimensionProfiles.taxAndIncentives.indexScore + taxBonus);

    // 4. Operating costs (if operating cost sensitivity is High, penalise higher-cost hubs and reward lower/moderate hubs)
    let costScore = country.dimensionProfiles.operatingCosts.indexScore;
    if (input.operatingCostImportance === 'High') {
      costScore =
        country.dimensionProfiles.operatingCosts.costTier === 'Lower'
          ? Math.min(95, costScore + 8)
          : country.dimensionProfiles.operatingCosts.costTier === 'Moderate'
          ? Math.min(90, costScore + 3)
          : Math.max(42, costScore - 8);
    }

    // 5. Regulatory accessibility (adjusted slightly if manufacturing / acquiring business triggers FDI/permits)
    let regScore = country.dimensionProfiles.regulatoryAccessibility.indexScore;
    if (input.objectiveId === 'acquire_business' || input.objectiveId === 'manufacturing_facility') {
      regScore = Math.max(55, regScore - 3);
    }

    // 6. Infrastructure (adjusted for industrial/port/R&D infrastructure demand)
    let infraScore = country.dimensionProfiles.infrastructure.indexScore;
    if (
      input.requiredInfrastructure === 'Port & logistics hub' &&
      ['NL', 'BE', 'FR', 'US', 'DK', 'PL'].includes(country.code)
    ) {
      infraScore = Math.min(97, infraScore + 3);
    }

    const breakdown: ScoredCountryResult['criteriaBreakdown'] = [
      {
        key: 'industryEcosystemPct',
        label: 'Industry Ecosystem',
        weightPct: weights.industryEcosystemPct,
        score0to100: ecoScore,
        weightedContribution: Math.round(((ecoScore * weights.industryEcosystemPct) / 100) * 10) / 10,
        rationale: ci.ecosystemRationale,
        status: ci.verificationStatus,
      },
      {
        key: 'marketPotentialPct',
        label: 'Market Potential & Access',
        weightPct: weights.marketPotentialPct,
        score0to100: marketScore,
        weightedContribution: Math.round(((marketScore * weights.marketPotentialPct) / 100) * 10) / 10,
        rationale: country.dimensionProfiles.marketPotential.rationale,
        status: country.verificationStatus,
      },
      {
        key: 'taxationAndIncentivesPct',
        label: 'Taxation & Incentives',
        weightPct: weights.taxationAndIncentivesPct,
        score0to100: taxScore,
        weightedContribution: Math.round(((taxScore * weights.taxationAndIncentivesPct) / 100) * 10) / 10,
        rationale: `${country.dimensionProfiles.taxAndIncentives.rationale} (${incentivesCount} mapped candidate programmes).`,
        status: country.verificationStatus,
      },
      {
        key: 'operatingCostsPct',
        label: 'Operating Cost Competitiveness',
        weightPct: weights.operatingCostsPct,
        score0to100: costScore,
        weightedContribution: Math.round(((costScore * weights.operatingCostsPct) / 100) * 10) / 10,
        rationale: country.dimensionProfiles.operatingCosts.rationale,
        status: country.verificationStatus,
      },
      {
        key: 'regulatoryAccessibilityPct',
        label: 'Regulatory Accessibility',
        weightPct: weights.regulatoryAccessibilityPct,
        score0to100: regScore,
        weightedContribution: Math.round(((regScore * weights.regulatoryAccessibilityPct) / 100) * 10) / 10,
        rationale: country.dimensionProfiles.regulatoryAccessibility.rationale,
        status: country.verificationStatus,
      },
      {
        key: 'infrastructurePct',
        label: 'Infrastructure',
        weightPct: weights.infrastructurePct,
        score0to100: infraScore,
        weightedContribution: Math.round(((infraScore * weights.infrastructurePct) / 100) * 10) / 10,
        rationale: country.dimensionProfiles.infrastructure.rationale,
        status: country.verificationStatus,
      },
    ];

    const total = Math.round(breakdown.reduce((acc, item) => acc + item.weightedContribution, 0) * 10) / 10;
    const topTwo = [...breakdown].sort((a, b) => b.weightedContribution - a.weightedContribution).slice(0, 2);

    return {
      countryCode: country.code,
      countryName: country.name,
      suitabilityScore: total,
      rank: 0,
      explanationSummary: `Weighted score ${total}/100 led by ${topTwo[0].label} (${topTwo[0].score0to100}/100 · ${topTwo[0].weightPct}% wt) and ${topTwo[1].label} (${topTwo[1].score0to100}/100 · ${topTwo[1].weightPct}% wt). Operating cost tier: ${country.dimensionProfiles.operatingCosts.costTier}.`,
      dataAvailabilityNote:
        'Scores combine indicative baseline structural indices with your configurable criteria weights; verify live macro GDP figures and statutory regulations via official portals before site commitment.',
      criteriaBreakdown: breakdown,
      matchedIncentiveCount: incentivesCount,
      keyAdvantages: country.keyAdvantages,
      regulatoryConsiderations: country.regulatoryConsiderations,
    };
  });

  results.sort((a, b) => b.suitabilityScore - a.suitabilityScore);
  results.forEach((r, idx) => {
    r.rank = idx + 1;
  });

  return results;
}

export interface GeneratedDocumentChecklistItem extends RequiredDocumentRule {
  computedRequirementLevel: DocumentRequirementLevel;
  tailoredNote: string;
}

export function generateCountryDocumentChecklist(params: {
  countryCode: DestinationCountryCode;
  legalStructureId: string;
  industryId: ExpansionIndustryId;
  ownershipOrigin: 'domestic' | 'foreign_parent';
  isRegulatedActivity: boolean;
}): GeneratedDocumentChecklistItem[] {
  const country = EXPANSION_COUNTRIES.find((c) => c.code === params.countryCode) || EXPANSION_COUNTRIES[0];
  const industry = EXPANSION_INDUSTRIES.find((i) => i.id === params.industryId) || EXPANSION_INDUSTRIES[0];
  const isForeign = params.ownershipOrigin === 'foreign_parent';
  const isNotarialJurisdiction = ['CH', 'NL', 'BE', 'LU', 'CZ'].includes(params.countryCode);
  const isCapitalDepositCountry = ['CH', 'FR', 'LU', 'MT', 'DK', 'PL'].includes(params.countryCode);

  const items: GeneratedDocumentChecklistItem[] = [];

  for (const rule of REQUIRED_DOCUMENT_RULES) {
    // Filter country-exclusive rules (e.g., Belgian Statutory Financial Plan)
    if (rule.id === 'docrule-fin-plan' && params.countryCode !== 'BE') {
      continue;
    }

    let level: DocumentRequirementLevel = rule.defaultRequirementLevel;
    let tailoredNote = rule.conditionalExplanation;

    if (rule.appliesWhenForeignOwnedOnly) {
      if (!isForeign) {
        continue; // Foreign parent docs not required for domestic shareholder
      }
      if (rule.id === 'docrule-parent-extract' || rule.id === 'docrule-board-res') {
        level = 'mandatory';
      }
      if (rule.id === 'docrule-poa-trans') {
        level = isNotarialJurisdiction || ['FR', 'PL'].includes(params.countryCode) ? 'mandatory' : 'conditional';
        tailoredNote = `${country.name} filings in ${country.officialLanguages[0]} typically require apostilled parent extracts and certified translations.`;
      }
    }

    if (rule.id === 'docrule-sector-lic') {
      if (params.isRegulatedActivity || industry.commonlyRegulated) {
        level = 'mandatory';
        tailoredNote = `Mandatory before commencing operations in ${industry.name} in ${country.name}. Registration with ${country.registryAuthorityName} alone does not authorise operation.`;
      } else {
        level = 'optional';
        tailoredNote = 'Applicable only if specific regulated sub-activities or municipal permits apply.';
      }
    }

    if (rule.id === 'docrule-cap-cert') {
      level = isCapitalDepositCountry && !params.legalStructureId.includes('branch') ? 'mandatory' : 'optional';
      tailoredNote =
        level === 'mandatory'
          ? `Required to complete ${country.name} incorporation for selected structure.`
          : `Generally not required upfront for incorporation in ${country.name}.`;
    }

    items.push({
      ...rule,
      countryCode: params.countryCode,
      computedRequirementLevel: level,
      tailoredNote,
    });
  }

  if (params.countryCode === 'IE') {
    items.push({
      id: 'docrule-ie-bond',
      countryCode: 'IE',
      category: 'Company Documents',
      documentName: 'EEA-Resident Director Confirmation or Section 137 Bond',
      description: 'Proof that at least one director resides in the EEA, or executed Section 137 insurance bond (€25,000 policy).',
      defaultRequirementLevel: 'conditional',
      computedRequirementLevel: isForeign ? 'mandatory' : 'conditional',
      conditionalExplanation: 'Statutory Companies Act 2014 requirement for Irish companies.',
      tailoredNote: 'Mandatory at CRO incorporation if none of the appointed directors reside in the EEA.',
      officialSourceUrl: 'https://www.cro.ie/',
      lastVerificationDate: country.lastVerificationDate,
      verificationStatus: 'Requires Review',
    });
  }

  if (params.countryCode === 'LU') {
    items.push({
      id: 'docrule-lu-permit',
      countryCode: 'LU',
      category: 'Business Documents',
      documentName: 'Luxembourg Business Permit Dossier (Autorisation d’établissement)',
      description: 'Qualification certificates, non-bankruptcy/clean criminal record extracts, and Luxembourg physical premises evidence.',
      defaultRequirementLevel: 'mandatory',
      computedRequirementLevel: 'mandatory',
      conditionalExplanation: 'Required prior to commercial operations in Luxembourg.',
      tailoredNote: 'Mandatory Ministry of Economy authorisation for commercial, industrial, and craft entities.',
      officialSourceUrl: 'https://guichet.public.lu/',
      lastVerificationDate: country.lastVerificationDate,
      verificationStatus: 'Requires Review',
    });
  }

  if (params.countryCode === 'CH') {
    items.push({
      id: 'docrule-ch-signatory-lex',
      countryCode: 'CH',
      category: 'Company Documents',
      documentName: 'Swiss-Resident Signatory Confirmation, Stampa & Lex Friedrich/Koller Declarations',
      description: 'Proof of Swiss domicile for authorised signatory (sole or two joint), plus standard Stampa (asset-contribution) and Lex Koller declarations for the cantonal Commercial Register.',
      defaultRequirementLevel: 'mandatory',
      computedRequirementLevel: 'mandatory',
      conditionalExplanation: 'Statutory Swiss Code of Obligations (Art. 718 para. 4 / 814 para. 3) & Commercial Register filing requirements.',
      tailoredNote: 'Mandatory for Swiss AG/SA, GmbH/Sàrl, and foreign branch registrations at the Cantonal Commercial Register.',
      officialSourceUrl: 'https://www.zefix.ch/',
      lastVerificationDate: country.lastVerificationDate,
      verificationStatus: 'Requires Review',
    });
  }

  return items;
}

export interface TaxEstimationResult {
  countryCode: DestinationCountryCode;
  currency: string;
  taxableProfit: number;
  headlineRatePct: number;
  estimatedCorporateTax: number;
  effectiveTaxRatePct: number;
  illustrativeEmployerSocialNote: string;
  assumptions: string[];
  disclaimer: string;
}

export function estimateCorporateTaxes(params: {
  countryCode: DestinationCountryCode;
  legalStructureId: string;
  annualRevenue: number;
  annualOperatingExpenses: number;
  estimatedProfitOverride?: number | null;
  employeeCount: number;
  locationNote: string;
  currency: string;
}): TaxEstimationResult {
  const rules = getTaxRulesForCountry(params.countryCode);
  const citRule = rules.find((r) => r.taxCategory === 'corporate_income_tax');
  const employerRule = rules.find((r) => r.taxCategory === 'employer_social_contributions');
  const localRule = rules.find((r) => r.taxCategory === 'local_business_taxes');

  const computedProfit =
    params.estimatedProfitOverride !== undefined && params.estimatedProfitOverride !== null
      ? params.estimatedProfitOverride
      : params.annualRevenue - params.annualOperatingExpenses;
  const taxableProfit = Math.max(0, computedProfit);

  const headlinePct = citRule?.illustrativeBenchmarkRatePct ?? 25;
  const estimatedCorporateTax = Math.round(taxableProfit * (headlinePct / 100) * 100) / 100;
  const effectiveTaxRatePct =
    taxableProfit > 0 ? Math.round((estimatedCorporateTax / taxableProfit) * 10000) / 100 : 0;

  return {
    countryCode: params.countryCode,
    currency: params.currency,
    taxableProfit,
    headlineRatePct: headlinePct,
    estimatedCorporateTax,
    effectiveTaxRatePct,
    illustrativeEmployerSocialNote: employerRule?.applicableRateLabel || 'Verify statutory employer contributions',
    assumptions: [
      `Legal structure selected: ${params.legalStructureId || 'Standard corporate entity'} in ${params.locationNote || params.countryCode}.`,
      `Applies illustrative statutory headline CIT rate (${headlinePct}% — ${citRule?.applicableRateLabel ?? 'verify brackets'}) directly to positive taxable profit without assuming unverified loss carryforwards, group consolidation, or R&D tax credits.`,
      `Workforce count entered: ${params.employeeCount} employees (payroll withholding & employer social contributions depend on actual salary levels and are noted separately: ${employerRule?.applicableRateLabel}).`,
      `Local & indirect obligations excluded from CIT total: ${localRule?.applicableRateLabel ?? 'Local municipal taxes'} and VAT/sales tax.`,
    ],
    disclaimer:
      'Illustrative Estimate Only: Calculations are high-level educational estimates based on published statutory reference rates and are NOT professional tax advice or confirmed tax liabilities. Always consult a licensed local tax adviser.',
  };
}

export function estimateInvestmentCosts(params: {
  countryCode: DestinationCountryCode;
  regionName: string;
  industryId: ExpansionIndustryId;
  legalStructureId: string;
  currency: string;
  budgetAmount: number;
  employeeCount: number;
  premisesType: CostEstimatorSnapshot['premisesType'];
  premisesSqm: number;
  equipmentBudget: number;
  monthlyOperatingExpense: number;
}): CostEstimatorSnapshot {
  const country = EXPANSION_COUNTRIES.find((c) => c.code === params.countryCode) || EXPANSION_COUNTRIES[0];
  const steps = getFormationStepsForCountryAndStructure(params.countryCode, params.legalStructureId);

  // Sum statutory official fees converted softly or kept transparent in chosen working currency note
  const statutoryLocalFees = steps.reduce((acc, s) => acc + (s.feeIsOfficialStatutory && s.estimatedFeeAmountLocal ? s.estimatedFeeAmountLocal : 0), 0);
  // Keep explicit nominal statutory estimate aligned clearly in assumptions
  const isLowerCostTier = country.dimensionProfiles.operatingCosts.costTier === 'Lower';
  const isModerateCostTier = country.dimensionProfiles.operatingCosts.costTier === 'Moderate';

  const costFactor = isLowerCostTier ? 0.55 : isModerateCostTier ? 0.78 : 1.0;

  const estimatedAdvisoryAndLegalFees = Math.round((countryCodeNeedsNotary(params.countryCode) ? 4500 : 2800) * costFactor);
  const estimatedAccountingAnnual = Math.round(4800 * costFactor);

  const sqmRateMonthly =
    params.premisesType === 'Industrial / Warehouse'
      ? 14 * costFactor
      : params.premisesType === 'Commercial Office'
      ? 28 * costFactor
      : 8 * costFactor;
  const estimatedPremisesAnnual =
    params.premisesType === 'Virtual / Serviced Office'
      ? Math.round(3600 * costFactor)
      : Math.round(Math.max(20, params.premisesSqm) * sqmRateMonthly * 12);

  const avgAnnualGrossPlusSocialPerEmployee = Math.round(62000 * costFactor);
  const estimatedEmployeeCostAnnual = Math.max(0, params.employeeCount) * avgAnnualGrossPlusSocialPerEmployee;
  const estimatedInitialOpex6m = Math.max(0, params.monthlyOperatingExpense) * 6;
  const estimatedTaxesAndContributions = Math.round(estimatedEmployeeCostAnnual * 0.14 + estimatedPremisesAnnual * 0.05);

  const subtotalBeforeWorkingCap =
    statutoryLocalFees +
    estimatedAdvisoryAndLegalFees +
    estimatedAccountingAnnual +
    estimatedPremisesAnnual +
    estimatedEmployeeCostAnnual +
    params.equipmentBudget +
    estimatedInitialOpex6m +
    estimatedTaxesAndContributions;

  const estimatedWorkingCapitalBuffer = Math.round(
    (estimatedInitialOpex6m + estimatedEmployeeCostAnnual * 0.25 + estimatedPremisesAnnual * 0.25) * 0.5
  );

  return {
    countryCode: params.countryCode,
    regionName: params.regionName || country.capital,
    industryId: params.industryId,
    legalStructureId: params.legalStructureId,
    currency: params.currency,
    budgetAmount: params.budgetAmount,
    employeeCount: params.employeeCount,
    premisesType: params.premisesType,
    premisesSqm: params.premisesSqm,
    equipmentBudget: params.equipmentBudget,
    monthlyOperatingExpense: params.monthlyOperatingExpense,
    officialRegistryFeesTotal: Math.round(statutoryLocalFees),
    estimatedAdvisoryAndLegalFees,
    estimatedAccountingAnnual,
    estimatedPremisesAnnual,
    estimatedEmployeeCostAnnual,
    estimatedInitialOpex6m,
    estimatedTaxesAndContributions,
    estimatedWorkingCapitalBuffer,
    estimatedTotalEstablishmentNeed: Math.round(subtotalBeforeWorkingCap + estimatedWorkingCapitalBuffer),
    assumptions: [
      `Official statutory fees (${Math.round(statutoryLocalFees)} nominal units in ${country.localCurrencyCode} registry tariffs; verify current portal schedule) are separated strictly from illustrative advisory, premises, and payroll estimates.`,
      `Working currency displayed: ${params.currency}. Illustrative benchmarks scale by country operating-cost tier (${country.dimensionProfiles.operatingCosts.costTier}: multiplier ${costFactor}×) and are NOT live real-estate or vendor quotes.`,
      `Employee cost assumes illustrative annual fully-loaded benchmark of ${avgAnnualGrossPlusSocialPerEmployee.toLocaleString()} ${params.currency}/FTE × ${params.employeeCount} employees.`,
      `Working capital buffer reflects ~3 months of recurring initial operating, payroll, and premises commitments.`,
    ],
    updatedAt: new Date().toISOString(),
  };
}

function countryCodeNeedsNotary(code: DestinationCountryCode): boolean {
  return ['CH', 'NL', 'BE', 'LU', 'CZ'].includes(code);
}

export interface EligibilityMatchResult {
  incentive: InvestmentIncentive;
  matchScore: number;
  matchReasons: string[];
  caveat: string;
}

export function evaluateIncentiveEligibility(params: {
  countryCode: DestinationCountryCode;
  industryId: ExpansionIndustryId;
  companySize: 'micro' | 'small' | 'medium' | 'large';
  conductsRnd: boolean;
  plansHiring: boolean;
  greenInvestment: boolean;
}): EligibilityMatchResult[] {
  const candidates = INVESTMENT_INCENTIVES.filter((inc) => inc.countryCode === params.countryCode);

  const scored: EligibilityMatchResult[] = candidates
    .map((inc) => {
      const reasons: string[] = [];
      let score = 50;

      const industryMatch =
        inc.eligibleIndustries === 'all' || inc.eligibleIndustries.includes(params.industryId);
      if (!industryMatch) return null;
      reasons.push(
        inc.eligibleIndustries === 'all'
          ? 'Open across all eligible commercial/industrial sectors'
          : `Supports ${params.industryId.replace(/_/g, ' ')}`
      );
      score += 15;

      if (inc.eligibleCompanySizes.includes(params.companySize)) {
        reasons.push(`Accepts ${params.companySize} enterprises`);
        score += 10;
      }

      if (inc.requiresRnd) {
        if (params.conductsRnd) {
          reasons.push('Matches your planned R&D / technical innovation activity');
          score += 20;
        } else {
          return null;
        }
      }

      if (inc.requiresGreenTransition) {
        if (params.greenInvestment) {
          reasons.push('Matches energy-efficiency / clean-tech capex objective');
          score += 15;
        } else {
          score -= 10;
        }
      }

      if (inc.requiresHiring && params.plansHiring) {
        reasons.push('Matches local job creation plan');
        score += 15;
      }

      return {
        incentive: inc,
        matchScore: Math.min(98, Math.max(35, score)),
        matchReasons: reasons,
        caveat: 'Candidate programme only — formal eligibility and funding awards are determined exclusively by the administering authority prior to commitment.',
      };
    })
    .filter((item): item is EligibilityMatchResult => item !== null)
    .sort((a, b) => b.matchScore - a.matchScore);

  return scored;
}
