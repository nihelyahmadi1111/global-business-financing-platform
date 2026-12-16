import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  FileText,
  Info,
  RotateCcw,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import {
  ROOT_8_OBJECTIVES,
  buildQuestionSequence,
  evaluateGuidedAssessment,
  type GuideQuestionStep,
  type PublicGuideAnswers,
  type PublicGuideUserProfile,
  type PublicObjectiveId,
  type RecommendedSolutionCard,
} from '../../config/publicGuideEngine.ts';
import { BASELINE_DOCUMENT_RULES } from '../../data/documentRequirementsConfig.ts';
import { getCountryDisplayName } from '../../data/solutionsSupportData.ts';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import type { ModuleLang } from './SolutionsShell.tsx';

type ViewPhase =
  | { type: 'root' }
  | { type: 'question'; index: number }
  | { type: 'results' };

const COPY = {
  en: {
    rootPrompt: 'What would you like to achieve for your business?',
    rootSubtitle:
      'Choose the objective closest to your immediate need. You will then answer two to three focused questions to narrow down relevant instruments, documents, and next steps.',
    resultsHeading: 'Based on your answers, here are the solutions you may want to explore.',
    resultsEyebrow: 'Guided Orientation Summary',
    backTraditional: 'Explore All Solutions',
    previousStep: 'Previous question',
    restart: 'Start new assessment',
    editAnswers: 'Change an answer',
    stepPrefix: 'Question',
    ofLabel: 'of',
    profileContextLabel: 'Profile context applied:',
    profileFinancialsReady: 'Existing financial statements available',
    overrideCountry: 'Assess another country',
    useProfileCountry: 'Use company country',
    whyFits: 'Why it fits your situation',
    conditionsVerify: 'Main conditions & points to verify',
    docsRequired: 'Documents potentially required',
    providersLabel: 'Institutions & providers for reference',
    comparisonHeading: 'Side-by-side comparison of suggested options',
    colSolution: 'Solution',
    colCategory: 'Nature & family',
    colDuration: 'Typical horizon',
    colSecurity: 'Collateral / risk role',
    colVerify: 'Key check',
    statusTag: {
      available: 'Live workflow',
      prototype: 'Prototype demonstration',
      planned: 'Planned roadmap feature',
    },
    notLoanBadge: 'Separate from a loan',
    exitHint: 'Prefer browsing categories directly?',
    continueToResults: 'See recommended solutions',
  },
  fr: {
    rootPrompt: 'Quel est votre objectif pour votre entreprise ?',
    rootSubtitle:
      'Sélectionnez l’objectif le plus proche de votre besoin actuel. Quelques questions ciblées permettront d’identifier les mécanismes, justificatifs et démarches adaptés.',
    resultsHeading: 'Selon vos réponses, voici les solutions que vous pouvez explorer.',
    resultsEyebrow: 'Synthèse de votre parcours guidé',
    backTraditional: 'Explorer toutes les solutions',
    previousStep: 'Question précédente',
    restart: 'Recommencer le parcours',
    editAnswers: 'Modifier une réponse',
    stepPrefix: 'Question',
    ofLabel: 'sur',
    profileContextLabel: 'Contexte de votre profil appliqué :',
    profileFinancialsReady: 'États financiers déjà renseignés',
    overrideCountry: 'Tester un autre pays',
    useProfileCountry: 'Utiliser le pays de l’entreprise',
    whyFits: 'Pourquoi cela correspond à votre situation',
    conditionsVerify: 'Conditions principales et points à vérifier',
    docsRequired: 'Documents potentiellement demandés',
    providersLabel: 'Établissements et prestataires de référence',
    comparisonHeading: 'Comparaison côte à côte des options suggérées',
    colSolution: 'Solution',
    colCategory: 'Nature & famille',
    colDuration: 'Horizon typique',
    colSecurity: 'Sûretés / rôle du risque',
    colVerify: 'Point clé à vérifier',
    statusTag: {
      available: 'Parcours actif',
      prototype: 'Prototype de démonstration',
      planned: 'Fonctionnalité prévue',
    },
    notLoanBadge: 'Distinct d’un prêt bancaire',
    exitHint: 'Vous préférez parcourir les catégories directement ?',
    continueToResults: 'Voir les solutions adaptées',
  },
} as const;

function sanitizeAnswersForBranch(
  candidate: PublicGuideAnswers,
  changedKey: keyof PublicGuideAnswers,
  profile: PublicGuideUserProfile
): PublicGuideAnswers {
  if (changedKey === 'objective') {
    return { objective: candidate.objective };
  }

  const next: PublicGuideAnswers = { objective: candidate.objective };
  const validSteps = buildQuestionSequence(candidate, profile);
  let reachedChanged = false;

  for (const step of validSteps) {
    if (!reachedChanged) {
      if (candidate[step.key] !== undefined) {
        (next as Record<string, unknown>)[step.key] = candidate[step.key];
      }
      if (step.key === changedKey) {
        reachedChanged = true;
      }
    } else if (step.key === 'countryCode' && candidate.countryCode) {
      next.countryCode = candidate.countryCode;
    }
  }

  return next;
}

export const GuidedNeedsAssessment: React.FC<{ lang: ModuleLang }> = ({ lang }) => {
  const t = COPY[lang];
  const [searchParams] = useSearchParams();
  const { session, workspace } = useWorkspace();

  const currentCompany = useMemo(() => {
    if (!workspace) return undefined;
    return (
      workspace.companies.find((c) => c.organizationId === workspace.actor.organizationId) ??
      (workspace.actor.accountType === 'business' ? workspace.companies[0] : undefined)
    );
  }, [workspace]);

  const initialObjectiveParam = searchParams.get('objective') as PublicObjectiveId | null;
  const validInitialObjective = ROOT_8_OBJECTIVES.some((o) => o.id === initialObjectiveParam)
    ? initialObjectiveParam!
    : undefined;

  const [answers, setAnswers] = useState<PublicGuideAnswers>(() =>
    validInitialObjective ? { objective: validInitialObjective } : {}
  );
  const [overrideProfileCountry, setOverrideProfileCountry] = useState(false);

  const profile: PublicGuideUserProfile = useMemo(() => {
    const isAuthenticated = Boolean(session && workspace);
    const rawAccount = workspace?.actor.accountType;
    const accountType: PublicGuideUserProfile['accountType'] =
      workspace?.actor.role === 'operations_admin'
        ? 'admin'
        : rawAccount === 'lender' || rawAccount === 'investor' || rawAccount === 'partner'
        ? rawAccount
        : rawAccount === 'business'
        ? 'business'
        : undefined;

    const hasExistingFinancials = Boolean(
      currentCompany &&
        (workspace?.financialYears?.some((fy) => fy.companyId === currentCompany.id) ||
          workspace?.financialStatements?.some((fs) => fs.companyId === currentCompany.id))
    );

    return {
      isAuthenticated,
      accountType,
      companyName: currentCompany?.legalName,
      companyCountryCode: overrideProfileCountry ? undefined : currentCompany?.jurisdictionCode,
      reportingCurrency: currentCompany?.preferredCurrency,
      hasExistingFinancials,
      products: workspace?.products ?? [],
      documentRules:
        workspace?.documentRequirementRules && workspace.documentRequirementRules.length > 0
          ? workspace.documentRequirementRules
          : BASELINE_DOCUMENT_RULES,
    };
  }, [session, workspace, currentCompany, overrideProfileCountry]);

  const initialSteps = useMemo(
    () => (validInitialObjective ? buildQuestionSequence({ objective: validInitialObjective }, profile) : []),
    [validInitialObjective, profile]
  );

  const [phase, setPhase] = useState<ViewPhase>(() => {
    if (validInitialObjective) {
      return initialSteps.length > 0 ? { type: 'question', index: 0 } : { type: 'results' };
    }
    return { type: 'root' };
  });

  const steps = useMemo(() => buildQuestionSequence(answers, profile), [answers, profile]);

  const activeObjectiveMeta = useMemo(
    () => ROOT_8_OBJECTIVES.find((o) => o.id === answers.objective),
    [answers.objective]
  );

  const result = useMemo(
    () => (phase.type === 'results' && answers.objective ? evaluateGuidedAssessment(answers, profile) : null),
    [phase.type, answers, profile]
  );

  const handleSelectObjective = (objectiveId: PublicObjectiveId) => {
    const nextAnswers: PublicGuideAnswers = { objective: objectiveId };
    const nextSteps = buildQuestionSequence(nextAnswers, profile);
    setAnswers(nextAnswers);
    if (nextSteps.length > 0) {
      setPhase({ type: 'question', index: 0 });
    } else {
      setPhase({ type: 'results' });
    }
  };

  const handleSelectAnswer = (step: GuideQuestionStep, value: string, currentIndex: number) => {
    const rawCandidate: PublicGuideAnswers = {
      ...answers,
      [step.key]: value,
    };
    const cleaned = sanitizeAnswersForBranch(rawCandidate, step.key, profile);
    const nextSteps = buildQuestionSequence(cleaned, profile);
    setAnswers(cleaned);

    if (currentIndex + 1 < nextSteps.length) {
      setPhase({ type: 'question', index: currentIndex + 1 });
    } else {
      setPhase({ type: 'results' });
    }
  };

  const handleBack = () => {
    if (phase.type === 'question') {
      if (phase.index > 0) {
        setPhase({ type: 'question', index: phase.index - 1 });
      } else {
        setPhase({ type: 'root' });
      }
    } else if (phase.type === 'results') {
      if (steps.length > 0) {
        setPhase({ type: 'question', index: steps.length - 1 });
      } else {
        setPhase({ type: 'root' });
      }
    }
  };

  const handleReset = () => {
    setAnswers({});
    setPhase({ type: 'root' });
  };

  const answeredTrail = useMemo(() => {
    const items: {
      key: keyof PublicGuideAnswers;
      label: string;
      stepIndex: number;
    }[] = [];

    steps.forEach((st, idx) => {
      const val = answers[st.key];
      if (!val) return;
      const opt = st.options.find((o) => o.value === val);
      if (opt) {
        items.push({
          key: st.key,
          label: lang === 'fr' ? opt.label_fr : opt.label_en,
          stepIndex: idx,
        });
      }
    });
    return items;
  }, [steps, answers, lang]);

  const currentQuestion: GuideQuestionStep | undefined =
    phase.type === 'question' ? steps[phase.index] : undefined;

  const progressRatio = useMemo(() => {
    if (phase.type === 'root') return 0.12;
    if (phase.type === 'results') return 1;
    const total = Math.max(steps.length, 1);
    return Math.min(0.92, (phase.index + 1) / (total + 1));
  }, [phase, steps.length]);

  return (
    <div className="space-y-6">
      {/* Top Status, Progress & Exit Bar */}
      <div className="bg-white border border-[#E4DED2] rounded-[3px] px-5 py-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            {phase.type !== 'root' && (
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-1.5 font-semibold text-[#10233F] hover:text-[#A07F4F] focus-visible:outline-2 focus-visible:outline-[#10233F]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t.previousStep}</span>
              </button>
            )}
            {phase.type === 'question' && (
              <span className="font-mono text-[#1F2933]/75 tabular-nums">
                {t.stepPrefix} {phase.index + 1} {t.ofLabel} {steps.length}
              </span>
            )}
            {phase.type === 'results' && (
              <span className="text-[#2F5D50] font-semibold">
                {t.resultsEyebrow}
              </span>
            )}
            {phase.type === 'root' && (
              <span className="font-mono text-[#A07F4F] uppercase tracking-wider text-[11px]">
                01 · {lang === 'fr' ? 'Choix de l’objectif' : 'Objective selection'}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {phase.type !== 'root' && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 text-[#1F2933]/75 hover:text-[#10233F] font-medium"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.restart}</span>
              </button>
            )}
            <Link
              to="/financing-solutions"
              className="text-[#10233F] font-semibold hover:text-[#A07F4F] underline underline-offset-4 decoration-[#E4DED2]"
            >
              {t.backTraditional}
            </Link>
          </div>
        </div>

        {/* Hairline Progress Track */}
        <div
          className="h-1 w-full bg-[#E4DED2] overflow-hidden rounded-[1px]"
          role="progressbar"
          aria-valuenow={Math.round(progressRatio * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full bg-[#10233F] motion-safe:transition-all motion-safe:duration-200"
            style={{ width: `${Math.round(progressRatio * 100)}%` }}
          />
        </div>

        {/* Authenticated Company Profile Context Strip (avoids redundant country re-asking) */}
        {profile.isAuthenticated && currentCompany && (
          <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-[#1F2933]/80 border-t border-[#E4DED2]/60">
            <div className="flex flex-wrap items-center gap-2">
              <Building2 className="w-3.5 h-3.5 text-[#A07F4F] shrink-0" />
              <span>
                {t.profileContextLabel}{' '}
                <strong className="text-[#10233F]">{currentCompany.legalName}</strong>
                {!overrideProfileCountry && currentCompany.jurisdictionCode && (
                  <> · {getCountryDisplayName(currentCompany.jurisdictionCode, lang)}</>
                )}
                {profile.hasExistingFinancials && <> · {t.profileFinancialsReady}</>}
              </span>
            </div>
            {currentCompany.jurisdictionCode && (
              <button
                type="button"
                onClick={() => {
                  const nextOverride = !overrideProfileCountry;
                  setOverrideProfileCountry(nextOverride);
                  if (!nextOverride) {
                    setAnswers((prev) => {
                      const copy = { ...prev };
                      delete copy.countryCode;
                      return copy;
                    });
                  }
                }}
                className="text-[#A07F4F] font-semibold hover:underline"
              >
                {overrideProfileCountry ? t.useProfileCountry : t.overrideCountry}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Clickable Trail of Selected Objective & Previous Answers */}
      {phase.type !== 'root' && activeObjectiveMeta && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setPhase({ type: 'root' })}
            className="px-3 py-1.5 bg-white border border-[#E4DED2] rounded-[2px] text-[#10233F] hover:border-[#10233F] transition-colors"
          >
            <span className="font-mono text-[#A07F4F] mr-1.5">{activeObjectiveMeta.number}</span>
            <span className="font-medium">
              {lang === 'fr' ? activeObjectiveMeta.title_fr : activeObjectiveMeta.title_en}
            </span>
          </button>

          {answeredTrail.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setPhase({ type: 'question', index: item.stepIndex })}
              className={`px-3 py-1.5 border rounded-[2px] text-left transition-colors ${
                phase.type === 'question' && phase.index === item.stepIndex
                  ? 'bg-[#10233F] text-white border-[#10233F]'
                  : 'bg-white text-[#1F2933] border-[#E4DED2] hover:border-[#10233F]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {/* PHASE 1: ROOT QUESTION — 8 BUSINESS OBJECTIVES */}
      {phase.type === 'root' && (
        <div className="bg-white border border-[#E4DED2] rounded-[3px] p-6 sm:p-8 space-y-6">
          <div className="space-y-2 max-w-3xl">
            <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#10233F] tracking-[-0.015em]">
              {t.rootPrompt}
            </h2>
            <p className="text-sm text-[#1F2933]/80 leading-relaxed">{t.rootSubtitle}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ROOT_8_OBJECTIVES.map((obj) => {
              const selected = answers.objective === obj.id;
              return (
                <button
                  key={obj.id}
                  type="button"
                  onClick={() => handleSelectObjective(obj.id)}
                  className={`group text-left p-5 sm:p-6 border rounded-[3px] flex flex-col justify-between gap-4 motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-[#10233F] ${
                    selected
                      ? 'bg-[#10233F] text-white border-[#10233F]'
                      : 'bg-[#FAF8F3]/60 border-[#E4DED2] hover:bg-white hover:border-[#10233F]'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-xs font-medium tabular-nums ${
                          selected ? 'text-[#D6B178]' : 'text-[#A07F4F]'
                        }`}
                      >
                        {obj.number}
                      </span>
                      <ArrowRight
                        className={`w-4 h-4 motion-safe:transition-transform group-hover:translate-x-0.5 ${
                          selected ? 'text-[#D6B178]' : 'text-[#10233F]/45 group-hover:text-[#10233F]'
                        }`}
                      />
                    </div>
                    <h3
                      className={`font-display text-lg sm:text-xl font-medium ${
                        selected ? 'text-white' : 'text-[#10233F]'
                      }`}
                    >
                      {lang === 'fr' ? obj.title_fr : obj.title_en}
                    </h3>
                    <p
                      className={`text-xs sm:text-sm leading-relaxed ${
                        selected ? 'text-slate-200' : 'text-[#1F2933]/80'
                      }`}
                    >
                      {lang === 'fr' ? obj.description_fr : obj.description_en}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* PHASE 2: CONDITIONAL STEP QUESTION */}
      {phase.type === 'question' && currentQuestion && (
        <div className="bg-white border border-[#E4DED2] rounded-[3px] p-6 sm:p-8 space-y-6">
          <div className="space-y-2 max-w-3xl">
            <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#10233F] tracking-[-0.015em]">
              {lang === 'fr' ? currentQuestion.title_fr : currentQuestion.title_en}
            </h2>
            {(currentQuestion.subtitle_en || currentQuestion.subtitle_fr) && (
              <p className="text-sm text-[#1F2933]/80 leading-relaxed">
                {lang === 'fr' ? currentQuestion.subtitle_fr : currentQuestion.subtitle_en}
              </p>
            )}
          </div>

          <div
            className={`grid gap-3.5 ${
              currentQuestion.key === 'countryCode'
                ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                : 'grid-cols-1 md:grid-cols-2'
            }`}
          >
            {currentQuestion.options.map((opt) => {
              const currentValue = answers[currentQuestion.key];
              const isSelected = currentValue === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleSelectAnswer(currentQuestion, opt.value, phase.index)}
                  aria-pressed={isSelected}
                  className={`group text-left p-4 sm:p-5 border rounded-[3px] flex items-start justify-between gap-3 motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-[#10233F] ${
                    isSelected
                      ? 'bg-[#10233F] text-white border-[#10233F]'
                      : 'bg-[#FAF8F3]/60 border-[#E4DED2] hover:bg-white hover:border-[#10233F]'
                  }`}
                >
                  <div className="space-y-1">
                    <div
                      className={`text-sm font-semibold leading-snug ${
                        isSelected ? 'text-white' : 'text-[#10233F]'
                      }`}
                    >
                      {lang === 'fr' ? opt.label_fr : opt.label_en}
                    </div>
                    {(opt.hint_en || opt.hint_fr) && (
                      <div
                        className={`text-xs leading-relaxed ${
                          isSelected ? 'text-slate-200' : 'text-[#1F2933]/75'
                        }`}
                      >
                        {lang === 'fr' ? opt.hint_fr : opt.hint_en}
                      </div>
                    )}
                  </div>
                  {isSelected ? (
                    <Check className="w-4 h-4 text-[#D6B178] shrink-0 mt-0.5" />
                  ) : (
                    <ArrowRight className="w-4 h-4 text-[#10233F]/35 group-hover:text-[#A07F4F] shrink-0 mt-0.5 motion-safe:transition-transform group-hover:translate-x-0.5" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* PHASE 3: RESULTS SCREEN */}
      {phase.type === 'results' && result && (
        <div className="space-y-8">
          {/* Header Summary Card */}
          <div className="bg-white border border-[#E4DED2] rounded-[3px] p-6 sm:p-8 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="space-y-2 max-w-3xl">
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#A07F4F]">
                  {t.resultsEyebrow}
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#10233F] tracking-[-0.015em]">
                  {t.resultsHeading}
                </h2>
                <p className="text-sm sm:text-base text-[#1F2933]/85 leading-relaxed">
                  {lang === 'fr' ? result.summaryLine_fr : result.summaryLine_en}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {steps.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setPhase({ type: 'question', index: 0 })}
                    className="px-4 py-2.5 text-xs font-semibold text-[#10233F] bg-[#FAF8F3] border border-[#E4DED2] rounded-[2px] hover:border-[#10233F] transition-colors"
                  >
                    {t.editAnswers}
                  </button>
                )}
                <Link
                  to="/financing-solutions"
                  className="px-4 py-2.5 text-xs font-semibold text-[#10233F] border border-[#E4DED2] rounded-[2px] hover:border-[#10233F] transition-colors"
                >
                  {t.backTraditional}
                </Link>
              </div>
            </div>

            {(result.distinctionNotice_en || result.distinctionNotice_fr) && (
              <div className="border border-[#E4DED2] border-t-2 border-t-[#A07F4F] bg-[#FAF8F3] rounded-[3px] p-4 flex items-start gap-3 text-xs sm:text-sm text-[#10233F]">
                <ShieldAlert className="w-4 h-4 text-[#A07F4F] shrink-0 mt-0.5" />
                <span className="leading-relaxed font-medium">
                  {lang === 'fr' ? result.distinctionNotice_fr : result.distinctionNotice_en}
                </span>
              </div>
            )}
          </div>

          {/* Solution Cards Grid */}
          <div
            className={`grid gap-6 ${
              result.solutions.length === 1
                ? 'grid-cols-1 max-w-3xl'
                : result.solutions.length === 2 || result.solutions.length === 4
                ? 'grid-cols-1 lg:grid-cols-2'
                : 'grid-cols-1 lg:grid-cols-3'
            }`}
          >
            {result.solutions.map((card: RecommendedSolutionCard) => (
              <article
                key={card.id}
                className="bg-white border border-[#E4DED2] rounded-[3px] p-6 flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  {/* Unboxed editorial metadata line */}
                  <div className="text-[11px] font-medium text-[#A07F4F] tracking-wide flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                    <span>{lang === 'fr' ? card.categoryLabel_fr : card.categoryLabel_en}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#1F2933]/75">
                      {lang === 'fr' ? card.instrumentNature_fr : card.instrumentNature_en}
                    </span>
                    {card.isNonLoanInstrument && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#2F5D50] font-semibold">{t.notLoanBadge}</span>
                      </>
                    )}
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-display text-xl sm:text-2xl font-medium text-[#10233F] leading-snug">
                      {lang === 'fr' ? card.name_fr : card.name_en}
                    </h3>
                    <p className="text-sm text-[#1F2933]/85 leading-relaxed">
                      {lang === 'fr' ? card.simpleExplanation_fr : card.simpleExplanation_en}
                    </p>
                  </div>

                  {/* Why it fits */}
                  <div className="pt-3 border-t border-[#E4DED2] space-y-1.5">
                    <div className="text-xs font-semibold text-[#10233F]">{t.whyFits}</div>
                    <ul className="space-y-1 text-xs text-[#1F2933]/85 leading-relaxed">
                      {(lang === 'fr' ? card.whyFits_fr : card.whyFits_en).map((line) => (
                        <li key={line} className="flex items-start gap-2">
                          <span className="text-[#A07F4F] mt-0.5" aria-hidden="true">
                            ·
                          </span>
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Conditions & checks */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#10233F] flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-[#A07F4F] shrink-0" />
                      <span>{t.conditionsVerify}</span>
                    </div>
                    <ul className="space-y-1 text-xs text-[#1F2933]/80 leading-relaxed">
                      {(lang === 'fr' ? card.conditionsToVerify_fr : card.conditionsToVerify_en)
                        .slice(0, 3)
                        .map((cond) => (
                          <li key={cond} className="flex items-start gap-2">
                            <span className="text-[#10233F]/45 mt-0.5" aria-hidden="true">
                              ·
                            </span>
                            <span>{cond}</span>
                          </li>
                        ))}
                    </ul>
                  </div>

                  {/* Required documents */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#10233F] flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-[#A07F4F] shrink-0" />
                      <span>{t.docsRequired}</span>
                    </div>
                    <ul className="space-y-1 text-xs text-[#1F2933]/80 leading-relaxed">
                      {(lang === 'fr' ? card.requiredDocuments_fr : card.requiredDocuments_en)
                        .slice(0, 4)
                        .map((doc) => (
                          <li key={doc} className="flex items-start gap-2">
                            <span className="text-[#10233F]/45 mt-0.5" aria-hidden="true">
                              ·
                            </span>
                            <span>{doc}</span>
                          </li>
                        ))}
                    </ul>
                  </div>

                  {/* Providers if configured */}
                  {card.configuredProviders.length > 0 && (
                    <div className="bg-[#FAF8F3] border border-[#E4DED2] rounded-[2px] p-3 space-y-1">
                      <div className="text-[11px] font-semibold text-[#10233F]">{t.providersLabel}</div>
                      <div className="text-xs text-[#1F2933]/80">
                        {card.configuredProviders.join(' · ')}
                      </div>
                    </div>
                  )}
                </div>

                {/* Action Footer */}
                <div className="pt-4 border-t border-[#E4DED2] space-y-2.5">
                  <div className="text-[11px] font-mono text-[#1F2933]/60">
                    {t.statusTag[card.primaryAction.status]}
                  </div>
                  <div className="flex flex-col gap-2">
                    <Link
                      to={card.primaryAction.to}
                      className="inline-flex items-center justify-between gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#10233F] rounded-[2px] hover:bg-[#142C4B] transition-colors"
                    >
                      <span>
                        {lang === 'fr' ? card.primaryAction.label_fr : card.primaryAction.label_en}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#D6B178] shrink-0" />
                    </Link>

                    {card.secondaryAction && (
                      <Link
                        to={card.secondaryAction.to}
                        className="inline-flex items-center justify-between gap-2 px-4 py-2 text-xs font-medium text-[#10233F] bg-white border border-[#E4DED2] rounded-[2px] hover:border-[#10233F] transition-colors"
                      >
                        <span>
                          {lang === 'fr'
                            ? card.secondaryAction.label_fr
                            : card.secondaryAction.label_en}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#A07F4F] shrink-0" />
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Side-by-Side Comparison Matrix */}
          {result.compareRows.length >= 2 && (
            <section className="bg-white border border-[#E4DED2] rounded-[3px] p-6 sm:p-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <Scale className="w-4 h-4 text-[#A07F4F]" />
                  <h3 className="font-display text-xl font-medium text-[#10233F]">
                    {t.comparisonHeading}
                  </h3>
                </div>
                {result.compareLink && (
                  <Link
                    to={result.compareLink.to}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10233F] hover:text-[#A07F4F]"
                  >
                    <span>
                      {lang === 'fr' ? result.compareLink.label_fr : result.compareLink.label_en}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#FAF8F3] border-y border-[#E4DED2] text-[#10233F]">
                      <th className="py-3 px-3 font-semibold">{t.colSolution}</th>
                      <th className="py-3 px-3 font-semibold">{t.colCategory}</th>
                      <th className="py-3 px-3 font-semibold">{t.colDuration}</th>
                      <th className="py-3 px-3 font-semibold">{t.colSecurity}</th>
                      <th className="py-3 px-3 font-semibold">{t.colVerify}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4DED2]">
                    {result.compareRows.map((row) => (
                      <tr key={row.id} className="align-top">
                        <td className="py-3.5 px-3 font-semibold text-[#10233F] min-w-[180px]">
                          {lang === 'fr' ? row.name_fr : row.name_en}
                        </td>
                        <td className="py-3.5 px-3 text-[#1F2933]/80 min-w-[160px]">
                          {lang === 'fr' ? row.family_fr : row.family_en}
                        </td>
                        <td className="py-3.5 px-3 text-[#1F2933]/80 min-w-[150px] tabular-nums">
                          {lang === 'fr' ? row.duration_fr : row.duration_en}
                        </td>
                        <td className="py-3.5 px-3 text-[#1F2933]/80 min-w-[180px]">
                          {lang === 'fr' ? row.security_fr : row.security_en}
                        </td>
                        <td className="py-3.5 px-3 text-[#1F2933]/80 min-w-[200px]">
                          {lang === 'fr' ? row.keyNote_fr : row.keyNote_en}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}

      {/* Calm footer link back to traditional navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-[#1F2933]/70">
        <span>{t.exitHint}</span>
        <div className="flex flex-wrap items-center gap-4">
          <Link to="/" className="font-semibold text-[#10233F] hover:text-[#A07F4F]">
            {lang === 'fr' ? 'Retour à l’accueil' : 'Return to Home'}
          </Link>
          <Link to="/financing-solutions" className="font-semibold text-[#10233F] hover:text-[#A07F4F]">
            {t.backTraditional}
          </Link>
        </div>
      </div>
    </div>
  );
};
