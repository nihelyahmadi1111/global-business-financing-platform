import { isValidCurrencyCode } from '../utils/currencies.ts';
import type {
  CountryAvailabilityStatus,
  EligibilityAssessment,
  EligibilityOutcome,
  GuaranteeCalculatorInput,
  GuaranteeCalculatorOutput,
  GuaranteeConfig,
  GuaranteeCountry,
  GuaranteeCountryCode,
  GuaranteeInstitution,
  GuaranteeProgramme,
  GuidedCheckAnswers,
  InsuranceProduct,
  InsuranceProvider,
  ProgrammeEligibilityResult,
  ProgrammeRule,
  ProgrammeStatus,
  RuleCheckDetail,
  RuleEvaluationStatus,
} from '../types/guarantees.ts';

export const GUARANTEE_DISCLAIMER_TEXT =
  'Indicative result based on catalogue data last verified on [date]. Final eligibility is decided by the institution/lender.';

export function formatGuaranteeDisclaimer(lastVerifiedAt: string | null): string {
  const dateLabel = lastVerifiedAt ? lastVerifiedAt.slice(0, 10) : 'Unverified (Requires Confirmation)';
  return `Indicative result based on catalogue data last verified on ${dateLabel}. Final eligibility is decided by the institution/lender.`;
}

export function isProgrammeVerified(programme: GuaranteeProgramme): boolean {
  return (
    !programme.isDemo &&
    programme.status === 'active' &&
    Boolean(programme.lastVerifiedAt) &&
    Boolean(programme.officialSourceUrl)
  );
}

export function isProgrammeStale(programme: GuaranteeProgramme, staleThresholdDays: number): boolean {
  if (programme.isDemo) return false;
  if (!programme.lastVerifiedAt) return true;
  const verifiedMs = new Date(programme.lastVerifiedAt).getTime();
  if (Number.isNaN(verifiedMs)) return true;
  const ageDays = (Date.now() - verifiedMs) / (1000 * 60 * 60 * 24);
  return ageDays > Math.max(1, staleThresholdDays);
}

export function isUnavailableStatus(status: ProgrammeStatus): boolean {
  return status === 'closed' || status === 'expired' || status === 'paused' || status === 'suspended';
}

export function deriveCompanySizeFromAnswers(
  answers: GuidedCheckAnswers,
  config: GuaranteeConfig
): 'micro' | 'small' | 'medium' | 'large' | 'unknown' {
  if (answers.employees === null || answers.employees === undefined) return 'unknown';
  const emp = answers.employees;
  const rules = config.euSmeRules;

  // Monetary comparison only if turnover or balance sheet is provided in EUR (no silent FX assumptions!)
  const isEur = answers.turnoverCurrency.toUpperCase() === 'EUR';
  const turn = isEur && answers.annualTurnover !== null ? answers.annualTurnover : null;
  const bal = isEur && answers.balanceSheetTotal !== null ? answers.balanceSheetTotal : null;

  const fitsMicroFin = (turn !== null && turn <= rules.microMaxTurnoverEur) || (bal !== null && bal <= rules.microMaxBalanceEur);
  const fitsSmallFin = (turn !== null && turn <= rules.smallMaxTurnoverEur) || (bal !== null && bal <= rules.smallMaxBalanceEur);
  const fitsMedFin = (turn !== null && turn <= rules.mediumMaxTurnoverEur) || (bal !== null && bal <= rules.mediumMaxBalanceEur);

  if (emp <= rules.microMaxEmployees && (turn === null && bal === null ? true : fitsMicroFin)) {
    return 'micro';
  }
  if (emp <= rules.smallMaxEmployees && (turn === null && bal === null ? true : fitsSmallFin)) {
    return 'small';
  }
  if (emp <= rules.mediumMaxEmployees && (turn === null && bal === null ? true : fitsMedFin)) {
    return 'medium';
  }
  return 'large';
}

function normalizeText(input: string | null | undefined): string {
  return (input || '').trim().toLowerCase();
}

function evaluateSingleRule(
  rule: ProgrammeRule,
  answers: GuidedCheckAnswers,
  derivedSize: 'micro' | 'small' | 'medium' | 'large' | 'unknown',
  config: GuaranteeConfig
): RuleCheckDetail {
  const mk = (status: RuleEvaluationStatus, detail: string): RuleCheckDetail => ({
    ruleId: rule.id,
    label: rule.label,
    status,
    detail,
  });

  switch (rule.fieldKey) {
    case 'country': {
      if (!answers.countryCode) return mk('UNKNOWN', 'Company country not yet entered.');
      const c = answers.countryCode.toUpperCase();
      if (rule.operator === 'eq') {
        const match = c === String(rule.value).toUpperCase();
        return mk(match ? 'PASS' : 'FAIL', match ? `Country ${c} matches.` : `Country ${c} does not match required ${String(rule.value)}.`);
      }
      if (rule.operator === 'in' && Array.isArray(rule.value)) {
        const allowed = rule.value.map((v) => String(v).toUpperCase());
        const match = allowed.includes(c);
        return mk(match ? 'PASS' : 'FAIL', match ? `Country ${c} is within scope.` : `Country ${c} is outside (${allowed.join(', ')}).`);
      }
      return mk('UNKNOWN', 'Country rule requires confirmation.');
    }

    case 'region': {
      if (!answers.regionCode) return mk('UNKNOWN', 'Sub-national canton/region not selected.');
      const r = normalizeText(answers.regionCode);
      if (rule.operator === 'eq') {
        const match = r === normalizeText(String(rule.value));
        return mk(match ? 'PASS' : 'FAIL', match ? 'Region matches.' : 'Company region does not match this regional scheme.');
      }
      if (rule.operator === 'in' && Array.isArray(rule.value)) {
        const match = rule.value.some((v) => normalizeText(String(v)) === r);
        return mk(match ? 'PASS' : 'FAIL', match ? 'Region matches.' : 'Company region is outside this regional scheme.');
      }
      return mk('UNKNOWN', 'Region check requires confirmation.');
    }

    case 'company_size': {
      if (derivedSize === 'unknown') return mk('UNKNOWN', 'Employee count / financial size parameters not entered.');
      if (rule.operator === 'in' && Array.isArray(rule.value)) {
        const match = rule.value.map((v) => String(v).toLowerCase()).includes(derivedSize);
        return mk(
          match ? 'PASS' : 'FAIL',
          match ? `Derived size (${derivedSize}) is eligible.` : `Derived size (${derivedSize}) is outside allowed (${rule.value.join(', ')}).`
        );
      }
      return mk('UNKNOWN', 'Company size check requires confirmation.');
    }

    case 'company_age_years': {
      if (answers.companyAgeYears === null || answers.companyAgeYears === undefined) {
        return mk('UNKNOWN', 'Company age in years not provided.');
      }
      const maxAllowed =
        typeof rule.value === 'number' ? Math.min(rule.value, config.startupMaxAgeYears) : config.startupMaxAgeYears;
      if (rule.operator === 'lte') {
        const threshold = typeof rule.value === 'number' ? rule.value : maxAllowed;
        const match = answers.companyAgeYears <= threshold;
        return mk(
          match ? 'PASS' : 'FAIL',
          match
            ? `Company age (${answers.companyAgeYears} yrs) <= ${threshold} yrs.`
            : `Company age (${answers.companyAgeYears} yrs) exceeds ${threshold} yrs limit.`
        );
      }
      if (rule.operator === 'gte' && typeof rule.value === 'number') {
        const match = answers.companyAgeYears >= rule.value;
        return mk(
          match ? 'PASS' : 'FAIL',
          match
            ? `Company age (${answers.companyAgeYears} yrs) >= ${rule.value} yrs.`
            : `Company age (${answers.companyAgeYears} yrs) below minimum ${rule.value} yrs.`
        );
      }
      return mk('UNKNOWN', 'Company age rule requires confirmation.');
    }

    case 'employees': {
      if (answers.employees === null || answers.employees === undefined) return mk('UNKNOWN', 'Employee headcount not provided.');
      if (rule.operator === 'lte' && typeof rule.value === 'number') {
        const match = answers.employees <= rule.value;
        return mk(match ? 'PASS' : 'FAIL', match ? `${answers.employees} employees <= ${rule.value}.` : `${answers.employees} exceeds ${rule.value} cap.`);
      }
      if (rule.operator === 'gte' && typeof rule.value === 'number') {
        const match = answers.employees >= rule.value;
        return mk(match ? 'PASS' : 'FAIL', match ? `${answers.employees} employees >= ${rule.value}.` : `${answers.employees} below ${rule.value}.`);
      }
      return mk('UNKNOWN', 'Headcount rule requires confirmation.');
    }

    case 'financing_purpose': {
      if (!answers.financingPurpose) return mk('UNKNOWN', 'Financing purpose not selected.');
      const p = normalizeText(answers.financingPurpose);
      if (rule.operator === 'in' && Array.isArray(rule.value)) {
        const allowed = rule.value.map((v) => normalizeText(String(v)));
        const match = allowed.some((a) => p.includes(a) || a.includes(p));
        return mk(
          match ? 'PASS' : 'FAIL',
          match ? `Purpose (${answers.financingPurpose}) aligns with programme scope.` : `Purpose (${answers.financingPurpose}) is outside (${allowed.join(', ')}).`
        );
      }
      return mk('UNKNOWN', 'Financing purpose requires confirmation.');
    }

    case 'requested_amount': {
      if (answers.requestedAmount === null || answers.requestedAmount <= 0) {
        return mk('UNKNOWN', 'Requested financing amount not provided.');
      }
      if (!answers.requestedCurrency || !isValidCurrencyCode(answers.requestedCurrency)) {
        return mk('UNKNOWN', 'Financing currency not selected.');
      }
      if (rule.currency && rule.currency.toUpperCase() !== answers.requestedCurrency.toUpperCase()) {
        return mk(
          'UNKNOWN',
          `Programme thresholds are in ${rule.currency}, while request is in ${answers.requestedCurrency}. No automatic FX conversion applied.`
        );
      }
      if (rule.operator === 'between' && Array.isArray(rule.value) && rule.value.length === 2) {
        const [minAmt, maxAmt] = rule.value as [number, number];
        const match = answers.requestedAmount >= minAmt && answers.requestedAmount <= maxAmt;
        return mk(
          match ? 'PASS' : 'FAIL',
          match
            ? `${answers.requestedCurrency} ${answers.requestedAmount.toLocaleString()} is within ${minAmt.toLocaleString()}–${maxAmt.toLocaleString()}.`
            : `${answers.requestedCurrency} ${answers.requestedAmount.toLocaleString()} falls outside ${minAmt.toLocaleString()}–${maxAmt.toLocaleString()}.`
        );
      }
      return mk('UNKNOWN', 'Amount threshold requires confirmation.');
    }

    case 'term_months': {
      if (answers.termMonths === null || answers.termMonths <= 0) return mk('UNKNOWN', 'Loan duration not provided.');
      if (rule.operator === 'lte' && typeof rule.value === 'number') {
        const match = answers.termMonths <= rule.value;
        return mk(
          match ? 'PASS' : 'FAIL',
          match ? `Term (${answers.termMonths} mo) <= ${rule.value} mo.` : `Term (${answers.termMonths} mo) exceeds maximum ${rule.value} mo.`
        );
      }
      return mk('UNKNOWN', 'Term rule requires confirmation.');
    }

    case 'export_share_pct': {
      if (answers.exportSharePct === null || answers.exportSharePct === undefined) {
        return mk('UNKNOWN', 'Export revenue percentage not provided.');
      }
      if (rule.operator === 'gte' && typeof rule.value === 'number') {
        const match = answers.exportSharePct >= rule.value;
        return mk(
          match ? 'PASS' : 'FAIL',
          match ? `Export share (${answers.exportSharePct}%) >= ${rule.value}%.` : `Export share (${answers.exportSharePct}%) below ${rule.value}%.`
        );
      }
      return mk('UNKNOWN', 'Export share requires confirmation.');
    }

    case 'women_led': {
      if (answers.isWomanLed === null) return mk('UNKNOWN', 'Women-owned/led indicator not provided.');
      const match = answers.isWomanLed === Boolean(rule.value);
      return mk(match ? 'PASS' : 'FAIL', match ? 'Matches women-led criteria.' : 'Does not match women-led criteria.');
    }

    case 'profitable_or_viable': {
      if (answers.isViableOrPositiveCashflow === null) {
        return mk('UNKNOWN', 'Profitability / positive cash-flow viability not answered.');
      }
      const match = answers.isViableOrPositiveCashflow === true;
      return mk(match ? 'PASS' : 'FAIL', match ? 'Viability / cash flow confirmed.' : 'Viability / positive cash-flow requirement not met.');
    }

    case 'sector': {
      if (!answers.sector) return mk('UNKNOWN', 'Industry sector not entered.');
      const sec = normalizeText(answers.sector);
      if (rule.operator === 'not_in' && Array.isArray(rule.value)) {
        const excluded = rule.value.some((v) => sec.includes(normalizeText(String(v))));
        return mk(excluded ? 'FAIL' : 'PASS', excluded ? 'Sector is excluded under programme policy.' : 'Sector is not excluded.');
      }
      if (rule.operator === 'in' && Array.isArray(rule.value)) {
        const matched = rule.value.some((v) => sec.includes(normalizeText(String(v))) || normalizeText(String(v)).includes(sec));
        return mk(matched ? 'PASS' : 'FAIL', matched ? 'Sector included.' : 'Sector not in listed eligible sectors.');
      }
      return mk('UNKNOWN', 'Sector check requires confirmation.');
    }

    default:
      return mk('UNKNOWN', 'Criterion requires manual confirmation.');
  }
}

export function evaluateProgrammeEligibility(params: {
  programme: GuaranteeProgramme;
  institution?: GuaranteeInstitution;
  rules: ProgrammeRule[];
  answers: GuidedCheckAnswers;
  config: GuaranteeConfig;
}): ProgrammeEligibilityResult {
  const { programme, institution, rules, answers, config } = params;
  const derivedSize = deriveCompanySizeFromAnswers(answers, config);

  let routingNote: string | undefined;
  const country = answers.countryCode.toUpperCase();

  // Swiss canton-to-cooperative routing
  if (programme.countryCode === 'CH' && country === 'CH') {
    if (answers.regionCode) {
      const mappedInstId = config.swissCantonToInstitution[answers.regionCode.toUpperCase()];
      const coopName =
        mappedInstId === 'inst-ch-bg-mitte'
          ? 'BG Mitte'
          : mappedInstId === 'inst-ch-bg-ost-sued'
          ? 'BG Ost-Süd'
          : mappedInstId === 'inst-ch-cautionnement-romand'
          ? 'Cautionnement Romand'
          : mappedInstId;
      if (programme.id === 'prog-ch-canton-sme' && coopName) {
        routingNote = `Canton ${answers.regionCode.toUpperCase()} routes to ${coopName}${answers.isWomanLed ? ' (plus SAFFA nationwide option for women-led SMEs)' : ''}.`;
      } else if (programme.id === 'prog-ch-saffa') {
        routingNote =
          answers.isWomanLed === true
            ? 'Women-led business selected: SAFFA provides nationwide Swiss coverage.'
            : 'SAFFA applies specifically to women-owned/led enterprises in Switzerland.';
      }
    } else if (programme.regionIds.length > 0) {
      routingNote = 'Select your Swiss canton to identify the responsible regional cooperative (BG Mitte, BG Ost-Süd, or Cautionnement Romand).';
    }
  }

  // Belgian regional routing
  if (programme.countryCode === 'BE' && country === 'BE' && programme.regionIds.length > 0) {
    if (!answers.regionCode) {
      routingNote = 'Select Belgian region (Flanders, Wallonia, or Brussels-Capital) to route to PMV, Wallonie Entreprendre, or Finance&Invest.brussels.';
    } else {
      const regionMatch = programme.regionIds.some(
        (rid) => rid.toLowerCase().includes(answers.regionCode.toLowerCase()) ||
          (answers.regionCode.toUpperCase() === 'VLA' && rid === 'reg-be-flanders') ||
          (answers.regionCode.toUpperCase() === 'WAL' && rid === 'reg-be-wallonia') ||
          (answers.regionCode.toUpperCase() === 'BRU' && rid === 'reg-be-brussels')
      );
      routingNote = regionMatch
        ? `Matches regional jurisdiction (${answers.regionCode.toUpperCase()}).`
        : `This programme serves a different Belgian region than ${answers.regionCode.toUpperCase()}.`;
    }
  }

  if (isUnavailableStatus(programme.status)) {
    return {
      programmeId: programme.id,
      programmeName: programme.name,
      institutionId: programme.institutionId,
      institutionName: institution?.name || programme.institutionId,
      countryCode: programme.countryCode,
      status: programme.status,
      isDemo: programme.isDemo,
      outcome: 'Not Currently Available',
      ruleBreakdown: [
        {
          ruleId: 'status-check',
          label: 'Programme availability status',
          status: 'FAIL',
          detail: `Programme status is "${programme.status.replace(/_/g, ' ')}" and is not currently accepting applications.`,
        },
      ],
      routingNote,
      lastVerifiedAt: programme.lastVerifiedAt,
      officialSourceUrl: programme.officialSourceUrl,
    };
  }

  const ruleBreakdown: RuleCheckDetail[] = [];

  // Country match check
  if (answers.countryCode) {
    const sameCountry = answers.countryCode.toUpperCase() === programme.countryCode;
    ruleBreakdown.push({
      ruleId: 'country-match',
      label: `Jurisdiction (${programme.countryCode})`,
      status: sameCountry ? 'PASS' : 'FAIL',
      detail: sameCountry
        ? `Matches selected country (${programme.countryCode}).`
        : `Programme operates in ${programme.countryCode}, while selected country is ${answers.countryCode.toUpperCase()}.`,
    });
  } else {
    ruleBreakdown.push({
      ruleId: 'country-match',
      label: `Jurisdiction (${programme.countryCode})`,
      status: 'UNKNOWN',
      detail: 'Operating country not specified.',
    });
  }

  // Regional constraint check (e.g. Belgium or Swiss canton)
  if (programme.regionIds.length > 0 && answers.countryCode.toUpperCase() === programme.countryCode) {
    if (!answers.regionCode) {
      ruleBreakdown.push({
        ruleId: 'region-routing',
        label: 'Sub-national region / canton',
        status: 'UNKNOWN',
        detail: 'Region / canton required to confirm regional routing.',
      });
    } else {
      const regUpper = answers.regionCode.toUpperCase();
      const matched =
        programme.regionIds.some((rid) => rid.toUpperCase().endsWith(`-${regUpper}`)) ||
        (regUpper === 'VLA' && programme.regionIds.includes('reg-be-flanders')) ||
        (regUpper === 'WAL' && programme.regionIds.includes('reg-be-wallonia')) ||
        (regUpper === 'BRU' && programme.regionIds.includes('reg-be-brussels'));
      ruleBreakdown.push({
        ruleId: 'region-routing',
        label: 'Sub-national region / canton',
        status: matched ? 'PASS' : 'FAIL',
        detail: matched
          ? `Region ${regUpper} is covered by this programme.`
          : `Region ${regUpper} is outside this regional programme's territory.`,
      });
    }
  }

  // Excluded sector check
  if (programme.excludedSectors.length > 0) {
    if (!answers.sector) {
      ruleBreakdown.push({
        ruleId: 'excluded-sectors',
        label: 'Sector exclusions',
        status: 'UNKNOWN',
        detail: 'Sector not provided to screen excluded industries.',
      });
    } else {
      const isExcluded = programme.excludedSectors.some((ex) =>
        normalizeText(answers.sector).includes(normalizeText(ex))
      );
      ruleBreakdown.push({
        ruleId: 'excluded-sectors',
        label: 'Sector exclusions',
        status: isExcluded ? 'FAIL' : 'PASS',
        detail: isExcluded ? `Sector "${answers.sector}" is excluded.` : 'Sector is not on the exclusion list.',
      });
    }
  }

  // Explicit programme rules
  for (const r of rules) {
    if (r.fieldKey === 'country') continue; // already checked above
    ruleBreakdown.push(evaluateSingleRule(r, answers, derivedSize, config));
  }

  // If real unverified programme has no confirmed rules or status = requires_confirmation
  if (programme.status === 'requires_confirmation' || rules.length === 0) {
    ruleBreakdown.push({
      ruleId: 'curator-verification',
      label: 'Catalogue verification & eligibility rules',
      status: 'UNKNOWN',
      detail:
        'Official percentages, caps, and eligibility rules require curator confirmation against the institution’s primary source.',
    });
  }

  const hasFail = ruleBreakdown.some((b) => b.status === 'FAIL');
  const hasUnknown = ruleBreakdown.some((b) => b.status === 'UNKNOWN');

  let outcome: EligibilityOutcome;
  if (hasFail) {
    outcome = 'Not Matching Current Criteria';
  } else if (hasUnknown || programme.status === 'requires_confirmation') {
    outcome = 'Further Information Required';
  } else {
    outcome = 'Potential Match';
  }

  return {
    programmeId: programme.id,
    programmeName: programme.name,
    institutionId: programme.institutionId,
    institutionName: institution?.name || programme.institutionId,
    countryCode: programme.countryCode,
    status: programme.status,
    isDemo: programme.isDemo,
    outcome,
    ruleBreakdown,
    routingNote,
    lastVerifiedAt: programme.lastVerifiedAt,
    officialSourceUrl: programme.officialSourceUrl,
  };
}

export function runGuidedEligibilityAssessment(params: {
  programmes: GuaranteeProgramme[];
  institutions: GuaranteeInstitution[];
  rules: ProgrammeRule[];
  answers: GuidedCheckAnswers;
  config: GuaranteeConfig;
  includeDemo: boolean;
}): ProgrammeEligibilityResult[] {
  const { programmes, institutions, rules, answers, config, includeDemo } = params;
  const instMap = new Map(institutions.map((i) => [i.id, i]));

  return programmes
    .filter((p) => (includeDemo ? true : !p.isDemo))
    .map((programme) =>
      evaluateProgrammeEligibility({
        programme,
        institution: instMap.get(programme.institutionId),
        rules: rules.filter((r) => r.programmeId === programme.id),
        answers,
        config,
      })
    );
}

/**
 * Guarantee Calculator (Mode A Principal-based & Mode B Loss-based).
 * Rejects invalid/negative inputs, never emits NaN or Infinity, and blocks silent FX mixing.
 */
export function calculateGuaranteeExposure(input: GuaranteeCalculatorInput): GuaranteeCalculatorOutput {
  const errors: string[] = [];
  const currency = (input.currency || '').trim().toUpperCase();

  if (!isValidCurrencyCode(currency)) {
    errors.push('Please select a currency to run guarantee calculations.');
  }
  if (!Number.isFinite(input.requestedLoanAmount) || input.requestedLoanAmount < 0) {
    errors.push('Requested loan amount must be a finite number >= 0.');
  }
  if (!Number.isFinite(input.guaranteePct) || input.guaranteePct < 0 || input.guaranteePct > 100) {
    errors.push('Guarantee percentage must be between 0% and 100%.');
  }
  if (input.capAmount !== null && (!Number.isFinite(input.capAmount) || input.capAmount < 0)) {
    errors.push('Guarantee cap amount must be empty or >= 0.');
  }
  const recoveryAmount = input.mode === 'loss_based' ? input.recoveryAmount ?? 0 : 0;
  if (input.mode === 'loss_based') {
    if (!Number.isFinite(recoveryAmount) || recoveryAmount < 0) {
      errors.push('Collateral / recovery amount must be >= 0.');
    } else if (Number.isFinite(input.requestedLoanAmount) && recoveryAmount > input.requestedLoanAmount) {
      errors.push('Collateral / recovery amount cannot exceed the requested loan amount.');
    }
  }

  let currencyMismatchWarning: string | undefined;
  let effectiveCapInLoanCurrency: number | null = input.capAmount;

  const capCurrency = input.capCurrency ? input.capCurrency.trim().toUpperCase() : currency;
  if (input.capAmount !== null && isValidCurrencyCode(currency) && isValidCurrencyCode(capCurrency) && capCurrency !== currency) {
    if (input.explicitFxRate && Number.isFinite(input.explicitFxRate) && input.explicitFxRate > 0) {
      effectiveCapInLoanCurrency = input.capAmount * input.explicitFxRate;
    } else {
      errors.push(
        `Currency mismatch: Guarantee cap is denominated in ${capCurrency} while loan is in ${currency}. Enter an explicit FX conversion rate (1 ${capCurrency} = ? ${currency}) before combining.`
      );
      currencyMismatchWarning = `Cap (${capCurrency}) and loan (${currency}) differ; no automatic FX conversion applied.`;
      effectiveCapInLoanCurrency = null;
    }
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      currencyMismatchWarning,
      currency,
      mode: input.mode,
      requestedLoanAmount: Number.isFinite(input.requestedLoanAmount) ? input.requestedLoanAmount : 0,
      effectiveCapInLoanCurrency,
      rawGuaranteeAmount: 0,
      effectiveCoveredAmount: 0,
      uncoveredExposure: 0,
      effectiveCoveragePct: 0,
      capApplied: false,
      recoveryAmount: Number.isFinite(recoveryAmount) ? recoveryAmount : 0,
      netLossBeforeGuarantee: 0,
      lenderResidualLoss: 0,
    };
  }

  const loan = input.requestedLoanAmount;
  const pct = input.guaranteePct / 100;

  if (input.mode === 'principal_based') {
    const rawGuaranteeAmount = round2(loan * pct);
    const capApplied = effectiveCapInLoanCurrency !== null && rawGuaranteeAmount > effectiveCapInLoanCurrency;
    const effectiveCoveredAmount = round2(
      effectiveCapInLoanCurrency !== null ? Math.min(rawGuaranteeAmount, effectiveCapInLoanCurrency) : rawGuaranteeAmount
    );
    const uncoveredExposure = round2(Math.max(0, loan - effectiveCoveredAmount));
    const effectiveCoveragePct = loan > 0 ? round2((effectiveCoveredAmount / loan) * 100) : 0;

    return {
      valid: true,
      errors: [],
      currency,
      mode: input.mode,
      requestedLoanAmount: loan,
      effectiveCapInLoanCurrency,
      rawGuaranteeAmount,
      effectiveCoveredAmount,
      uncoveredExposure,
      effectiveCoveragePct,
      capApplied,
      recoveryAmount: 0,
      netLossBeforeGuarantee: loan,
      lenderResidualLoss: uncoveredExposure,
    };
  }

  // Mode B: Loss-based (`loss_percent`)
  const netLossBeforeGuarantee = round2(Math.max(0, loan - recoveryAmount));
  const rawGuaranteeAmount = round2(netLossBeforeGuarantee * pct);
  const capApplied = effectiveCapInLoanCurrency !== null && rawGuaranteeAmount > effectiveCapInLoanCurrency;
  const effectiveCoveredAmount = round2(
    effectiveCapInLoanCurrency !== null ? Math.min(rawGuaranteeAmount, effectiveCapInLoanCurrency) : rawGuaranteeAmount
  );
  const lenderResidualLoss = round2(Math.max(0, netLossBeforeGuarantee - effectiveCoveredAmount));
  const uncoveredExposure = round2(Math.max(0, loan - effectiveCoveredAmount));
  const effectiveCoveragePct = loan > 0 ? round2((effectiveCoveredAmount / loan) * 100) : 0;

  return {
    valid: true,
    errors: [],
    currency,
    mode: input.mode,
    requestedLoanAmount: loan,
    effectiveCapInLoanCurrency,
    rawGuaranteeAmount,
    effectiveCoveredAmount,
    uncoveredExposure,
    effectiveCoveragePct,
    capApplied,
    recoveryAmount: round2(recoveryAmount),
    netLossBeforeGuarantee,
    lenderResidualLoss,
  };
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function matchTradeProtectionProducts(params: {
  products: InsuranceProduct[];
  providers: InsuranceProvider[];
  protectionNeed: 'domestic' | 'export' | 'both';
  countryCode: string;
  annualTurnover: number | null;
  turnoverCurrency: string;
  includeDemo: boolean;
}): {
  matchedProducts: (InsuranceProduct & { providerName: string; providerAvailability: CountryAvailabilityStatus })[];
  unverifiedProviders: InsuranceProvider[];
} {
  const { products, providers, protectionNeed, countryCode, annualTurnover, turnoverCurrency, includeDemo } = params;
  const providerMap = new Map(providers.map((p) => [p.id, p]));
  const c = countryCode.toUpperCase();

  const matchedProducts = products
    .filter((prod) => {
      if (prod.categoryGroup !== 'trade_credit') return false;
      if (!includeDemo && prod.isDemo) return false;
      if (prod.status !== 'active') return false;
      if (!prod.isDemo && (!prod.lastVerifiedAt || !prod.officialSourceUrl)) return false;
      if (c && prod.supportedCountries.length > 0 && !prod.supportedCountries.includes(c as GuaranteeCountryCode)) {
        return false;
      }
      if (protectionNeed === 'domestic' && !prod.coversDomestic) return false;
      if (protectionNeed === 'export' && !prod.coversExport) return false;
      if (protectionNeed === 'both' && !(prod.coversDomestic || prod.coversExport)) return false;
      if (
        prod.minAnnualTurnover !== null &&
        prod.minTurnoverCurrency &&
        annualTurnover !== null &&
        turnoverCurrency &&
        prod.minTurnoverCurrency.toUpperCase() === turnoverCurrency.toUpperCase() &&
        annualTurnover < prod.minAnnualTurnover
      ) {
        return false;
      }
      return true;
    })
    .map((prod) => {
      const prov = providerMap.get(prod.providerId);
      const avail: CountryAvailabilityStatus =
        c && prov?.countryAvailability[c] ? prov.countryAvailability[c] : 'requires_confirmation';
      return {
        ...prod,
        providerName: prov?.name || prod.providerId,
        providerAvailability: avail,
      };
    });

  const unverifiedProviders = providers.filter((p) => p.providerKind === 'trade_credit_insurer' && !p.isDemo);

  return { matchedProducts, unverifiedProviders };
}

export interface ParsedProgrammeImportRow {
  rowIndex: number;
  valid: boolean;
  errors: string[];
  programme?: Omit<GuaranteeProgramme, 'version'>;
}

const VALID_COUNTRY_CODES = new Set<string>([
  'CH', 'FR', 'NL', 'US', 'BE', 'LU', 'MT', 'CA', 'PL', 'CZ', 'IE', 'DK',
]);

const VALID_STATUSES = new Set<ProgrammeStatus>([
  'active', 'paused', 'closed', 'expired', 'suspended', 'requires_confirmation',
]);

export function parseProgrammeImportBatch(params: {
  rawText: string;
  format: 'csv' | 'json';
  validInstitutionIds: Set<string>;
  countries: GuaranteeCountry[];
}): ParsedProgrammeImportRow[] {
  const { rawText, format, validInstitutionIds } = params;
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  let rawObjects: Record<string, unknown>[] = [];
  if (format === 'json') {
    try {
      const parsed = JSON.parse(trimmed);
      if (!Array.isArray(parsed)) {
        return [{ rowIndex: 1, valid: false, errors: ['JSON root must be an array of programme objects.'] }];
      }
      rawObjects = parsed;
    } catch (err) {
      return [{ rowIndex: 1, valid: false, errors: [`Invalid JSON syntax: ${err instanceof Error ? err.message : 'parse error'}`] }];
    }
  } else {
    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      return [{ rowIndex: 1, valid: false, errors: ['CSV requires a header row and at least one data row.'] }];
    }
    const headers = splitCsvLine(lines[0]).map((h) => h.trim());
    for (let i = 1; i < lines.length; i++) {
      const cells = splitCsvLine(lines[i]);
      const obj: Record<string, unknown> = {};
      headers.forEach((h, idx) => {
        obj[h] = (cells[idx] ?? '').trim();
      });
      rawObjects.push(obj);
    }
  }

  return rawObjects.map((row, idx) => {
    const errors: string[] = [];
    const name = String(row.name ?? '').trim();
    const countryCode = String(row.countryCode ?? '').trim().toUpperCase();
    const institutionId = String(row.institutionId ?? '').trim();
    const statusRaw = String(row.status || 'requires_confirmation').trim() as ProgrammeStatus;
    const coverageBasisRaw = String(row.coverageBasis || 'requires_confirmation').trim();
    const currencyRaw = row.currency ? String(row.currency).trim().toUpperCase() : '';
    const officialSourceUrl = row.officialSourceUrl ? String(row.officialSourceUrl).trim() : null;

    if (!name) errors.push('Missing programme name.');
    if (!VALID_COUNTRY_CODES.has(countryCode)) errors.push(`Invalid countryCode "${countryCode}".`);
    if (!institutionId || !validInstitutionIds.has(institutionId)) {
      errors.push(`Unknown institutionId "${institutionId}".`);
    }
    if (!VALID_STATUSES.has(statusRaw)) errors.push(`Invalid status "${statusRaw}".`);
    if (!['principal_based', 'loss_percent', 'requires_confirmation'].includes(coverageBasisRaw)) {
      errors.push(`Invalid coverageBasis "${coverageBasisRaw}".`);
    }
    if (currencyRaw && !isValidCurrencyCode(currencyRaw)) {
      errors.push(`Invalid ISO currency "${currencyRaw}".`);
    }

    const toNullableNum = (val: unknown, field: string): number | null => {
      if (val === undefined || val === null || String(val).trim() === '') return null;
      const num = Number(val);
      if (!Number.isFinite(num) || num < 0) {
        errors.push(`${field} must be blank or a non-negative number.`);
        return null;
      }
      return num;
    };

    const coveragePctMin = toNullableNum(row.coveragePctMin, 'coveragePctMin');
    const coveragePctMax = toNullableNum(row.coveragePctMax, 'coveragePctMax');
    if (coveragePctMin !== null && coveragePctMin > 100) errors.push('coveragePctMin cannot exceed 100.');
    if (coveragePctMax !== null && coveragePctMax > 100) errors.push('coveragePctMax cannot exceed 100.');
    if (coveragePctMin !== null && coveragePctMax !== null && coveragePctMin > coveragePctMax) {
      errors.push('coveragePctMin cannot exceed coveragePctMax.');
    }

    const capAmount = toNullableNum(row.capAmount, 'capAmount');
    const minLoanAmount = toNullableNum(row.minLoanAmount, 'minLoanAmount');
    const maxLoanAmount = toNullableNum(row.maxLoanAmount, 'maxLoanAmount');
    const maxTermMonths = toNullableNum(row.maxTermMonths, 'maxTermMonths');
    const feeRatePct = toNullableNum(row.feeRatePct, 'feeRatePct');

    if (statusRaw === 'active' && !officialSourceUrl) {
      errors.push('Active programmes require an officialSourceUrl.');
    }

    const id = String(row.id || `prog-imp-${countryCode.toLowerCase()}-${Date.now()}-${idx}`).trim();

    if (errors.length > 0) {
      return { rowIndex: idx + 1, valid: false, errors };
    }

    return {
      rowIndex: idx + 1,
      valid: true,
      errors: [],
      programme: {
        id,
        institutionId,
        countryCode: countryCode as GuaranteeCountryCode,
        regionIds: Array.isArray(row.regionIds)
          ? row.regionIds.map(String)
          : typeof row.regionIds === 'string' && row.regionIds.trim()
          ? row.regionIds.split('|').map((s) => s.trim())
          : [],
        name,
        summary: String(row.summary || 'Imported guarantee programme record.').trim(),
        instrumentType: (String(row.instrumentType || 'loan_guarantee').trim() as GuaranteeProgramme['instrumentType']),
        status: statusRaw,
        coveragePctMin,
        coveragePctMax,
        coverageBasis: coverageBasisRaw as GuaranteeProgramme['coverageBasis'],
        capAmount,
        minLoanAmount,
        maxLoanAmount,
        currency: currencyRaw || null,
        feeDescription: row.feeDescription ? String(row.feeDescription).trim() : null,
        feeRatePct,
        maxTermMonths,
        deadlineDate: row.deadlineDate ? String(row.deadlineDate).trim() : null,
        eligibleCompanySizes: null,
        eligibleSectors: null,
        excludedSectors: [],
        officialSourceUrl,
        lastVerifiedAt: row.lastVerifiedAt ? String(row.lastVerifiedAt).trim() : null,
        verifiedBy: row.verifiedBy ? String(row.verifiedBy).trim() : null,
        curatorNotes: row.curatorNotes ? String(row.curatorNotes).trim() : 'Imported via Curator Admin bulk tool.',
        isDemo: false,
      },
    };
  });
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}
