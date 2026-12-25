import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Info,
  Layers,
  RotateCcw,
  Scale,
  Sparkles,
  X,
} from 'lucide-react';
import { CurrencySelector } from '../CurrencySelector.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import {
  FINANCING_FAMILIES,
  FINANCING_PURPOSE_OPTIONS,
  MISSING_PROVIDER_INFO_TEXT,
  PLATFORM_FINANCING_DISCLAIMER,
  getConfiguredProvidersForSolution,
  type FinancingAssetChoice,
  type FinancingTimingChoice,
} from '../../config/financingTaxonomy.ts';
import { ALL_PLATFORM_CURRENCIES } from '../../utils/currencies.ts';
import { useGuide, type FinancingAmountBand } from './GuideContext.tsx';

const AMOUNT_BAND_OPTIONS: Array<{
  id: FinancingAmountBand;
  label_en: string;
  label_fr: string;
}> = [
  { id: 'under_50k', label_en: 'Under 50k', label_fr: 'Moins de 50 k' },
  { id: '50k_250k', label_en: '50k – 250k', label_fr: '50 k – 250 k' },
  { id: '250k_1m', label_en: '250k – 1M', label_fr: '250 k – 1 M' },
  { id: 'over_1m', label_en: 'Over 1M', label_fr: 'Plus de 1 M' },
];

const TIMING_OPTIONS: Array<{
  id: FinancingTimingChoice;
  label_en: string;
  label_fr: string;
}> = [
  { id: 'urgent', label_en: 'Urgent (within weeks)', label_fr: 'Urgent (sous quelques semaines)' },
  { id: '1_3_months', label_en: '1 to 3 months', label_fr: '1 à 3 mois' },
  { id: '3_plus_months', label_en: '3+ months (structured project)', label_fr: '3 mois ou plus (projet structuré)' },
];

const ASSET_OPTIONS: Array<{
  id: FinancingAssetChoice;
  label_en: string;
  label_fr: string;
  desc_en: string;
  desc_fr: string;
}> = [
  {
    id: 'b2b_invoices',
    label_en: 'Unpaid B2B customer invoices',
    label_fr: 'Factures clients B2B à encaisser',
    desc_en: 'Receivables from corporate or public-sector buyers.',
    desc_fr: 'Créances sur des clients professionnels ou publics.',
  },
  {
    id: 'equipment_real_estate',
    label_en: 'Equipment, vehicles, or commercial property',
    label_fr: 'Équipements, véhicules ou immobilier professionnel',
    desc_en: 'Tangible assets already owned or being financed.',
    desc_fr: 'Actifs corporels existants ou en cours d’acquisition.',
  },
  {
    id: 'inventory_po',
    label_en: 'Confirmed purchase orders or inventory',
    label_fr: 'Commandes confirmées ou stocks',
    desc_en: 'Export/import contracts, supplier orders, or goods.',
    desc_fr: 'Contrats import/export, commandes fermes ou marchandises.',
  },
  {
    id: 'none_growth',
    label_en: 'Intangible growth / no physical collateral',
    label_fr: 'Croissance immatérielle / sans actif corporel dédié',
    desc_en: 'R&D, software, hiring, or cash-flow backed expansion.',
    desc_fr: 'R&D, logiciel, recrutement ou développement sur flux futurs.',
  },
];

export const GuidedQuestionnaire: React.FC = () => {
  const { lang, tr } = useLanguage();
  const { workspace } = useWorkspace();
  const {
    isOpen,
    role,
    currentNode,
    currentOptions,
    history,
    summaryMode,
    plannedNotice,
    financingJourney,
    financingMatches,
    knownCompanySummary,
    closeGuide,
    selectOption,
    goBack,
    toggleSummaryMode,
    jumpToHistoryIndex,
    resetGuide,
    openPlannedAlternative,
    dismissPlannedNotice,
    triggerFullMenu,
    setFinancingPurpose,
    updateFinancingContext,
    goToFinancingStep,
    toggleCompareSolution,
    openSolutionFromGuide,
    openCompareFromGuide,
    launchFinancingRequestFromGuide,
    saveFinancingMatchForLater,
  } = useGuide();

  const [savedIds, setSavedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeGuide();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeGuide]);

  if (!isOpen) return null;

  const roleBadge =
    role === 'lender'
      ? tr('Bank / Institution Space', 'Espace Établissement / Banque')
      : role === 'partner'
      ? tr('Advisor / Expert Space', 'Espace Conseil / Expert')
      : role === 'investor'
      ? tr('Private Capital / Investor Space', 'Espace Capital & Investisseur')
      : tr('Company Space', 'Espace Entreprise');

  const stepNum = financingJourney.active
    ? financingJourney.step
    : currentNode?.stepNumber ?? Math.min(3, history.length + 1);
  const stepLabel = lang === 'fr' ? `Étape ${stepNum} sur 3` : `Step ${stepNum} of 3`;

  const workspaceProducts = workspace?.products ?? [];
  const canShowFooterBack =
    financingJourney.active || history.length > 0 || Boolean(plannedNotice) || summaryMode;

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch sm:items-center justify-center bg-[#10233F]/60 backdrop-blur-[2px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guided-questionnaire-title"
    >
      <div className="relative w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-3xl bg-white sm:rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Header Bar */}
        <div className="px-5 sm:px-6 py-4 bg-[#10233F] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Compass className="w-4 h-4 text-[#B89555] shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-[#D6B178] truncate">
                {financingJourney.active
                  ? tr('Company Space · Financing Journey', 'Espace Entreprise · Parcours financement')
                  : roleBadge}
              </div>
              <div className="text-xs font-semibold text-white/90">{stepLabel}</div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Step Progress Dots */}
            <div className="hidden sm:flex items-center gap-1.5 mr-2" aria-hidden="true">
              {[1, 2, 3].map((n) => (
                <span
                  key={n}
                  className={`h-1.5 rounded-full transition-all ${
                    n === stepNum
                      ? 'w-5 bg-[#B89555]'
                      : n < stepNum
                      ? 'w-2.5 bg-white/80'
                      : 'w-2.5 bg-white/25'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={closeGuide}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
              aria-label={tr('Close guide', 'Fermer le guide')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-6 space-y-5 bg-[#FAF8F3]/60">
          {/* History Breadcrumb Pills */}
          {!financingJourney.active && history.length > 0 && !summaryMode && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
              {history.map((h, i) => (
                <button
                  key={`${h.nodeId}-${i}`}
                  type="button"
                  onClick={() => jumpToHistoryIndex(i)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:border-[#10233F] text-[#10233F] transition-colors"
                >
                  <span className="font-mono text-[10px] text-[#9C7A3E]">0{i + 1}</span>
                  <span className="truncate max-w-[220px]">
                    {lang === 'fr' ? h.chosenLabel_fr : h.chosenLabel_en}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Planned Feature Notice View */}
          {plannedNotice ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9C7A3E]">
                <Clock className="w-4 h-4" />
                <span>{tr('Planned', 'Prévu')}</span>
              </div>

              <h2
                id="guided-questionnaire-title"
                className="font-display text-xl font-bold text-[#10233F]"
              >
                {tr('This module is planned', 'Ce module est prévu prochainement')}
              </h2>

              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'fr'
                  ? `Le module « ${plannedNotice.entry.label_fr} » est indiqué comme prévu dans votre espace. Vous pouvez utiliser dès maintenant l’alternative la plus proche ci-dessous.`
                  : `"${plannedNotice.entry.label_en}" is marked as planned in your workspace. You can open the closest available alternative below right now.`}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                {plannedNotice.alternative && (
                  <button
                    type="button"
                    onClick={openPlannedAlternative}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256] transition-colors"
                  >
                    <span>
                      {tr('Open closest available tool:', 'Ouvrir l’alternative disponible :')}{' '}
                      {lang === 'fr'
                        ? plannedNotice.alternative.entry.label_fr
                        : plannedNotice.alternative.entry.label_en}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#D6B178]" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={dismissPlannedNotice}
                  className="px-4 py-2.5 text-xs font-medium text-[#10233F] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  {tr('Choose another option', 'Choisir une autre option')}
                </button>
              </div>
            </div>
          ) : summaryMode ? (
            /* Change My Answers / Summary View */
            <div className="space-y-4">
              <div>
                <h2
                  id="guided-questionnaire-title"
                  className="font-display text-xl font-bold text-[#10233F]"
                >
                  {tr('Change my answers', 'Modifier mes réponses')}
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  {tr(
                    'Select any previous step below to revise your choice, or restart from the beginning.',
                    'Sélectionnez une étape précédente ci-dessous pour modifier votre choix, ou recommencez depuis le début.'
                  )}
                </p>
              </div>

              {financingJourney.active ? (
                <div className="space-y-2.5">
                  <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] text-slate-500">
                        {tr('Step 1 · Financing need', 'Étape 1 · Besoin de financement')}
                      </div>
                      <div className="text-sm font-semibold text-[#10233F]">
                        {(() => {
                          const p = FINANCING_PURPOSE_OPTIONS.find((x) => x.id === financingJourney.purpose);
                          return p ? (lang === 'fr' ? p.label_fr : p.label_en) : tr('Not selected', 'Non sélectionné');
                        })()}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => goToFinancingStep(1)}
                      className="px-3 py-1.5 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50"
                    >
                      {tr('Change', 'Modifier')}
                    </button>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] text-slate-500">
                        {tr('Step 2 · Context (amount, timing, assets)', 'Étape 2 · Contexte (montant, délai, actifs)')}
                      </div>
                      <div className="text-sm font-semibold text-[#10233F]">
                        {financingJourney.currency || '—'} ·{' '}
                        {financingJourney.exactAmount
                          ? financingJourney.exactAmount
                          : financingJourney.amountBand
                          ? lang === 'fr'
                            ? AMOUNT_BAND_OPTIONS.find((b) => b.id === financingJourney.amountBand)?.label_fr
                            : AMOUNT_BAND_OPTIONS.find((b) => b.id === financingJourney.amountBand)?.label_en
                          : tr('Any amount', 'Tout montant')}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => goToFinancingStep(2)}
                      className="px-3 py-1.5 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50"
                    >
                      {tr('Change', 'Modifier')}
                    </button>
                  </div>
                </div>
              ) : history.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-5 text-sm text-slate-600">
                  {tr(
                    'You are currently on the first question.',
                    'Vous êtes actuellement à la première question.'
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {history.map((h, idx) => (
                    <div
                      key={`${h.nodeId}-${idx}`}
                      className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-slate-500">
                          {lang === 'fr' ? h.question_fr : h.question_en}
                        </div>
                        <div className="mt-0.5 text-sm font-semibold text-[#10233F] truncate">
                          {lang === 'fr' ? h.chosenLabel_fr : h.chosenLabel_en}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => jumpToHistoryIndex(idx)}
                        className="px-3 py-1.5 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50 shrink-0"
                      >
                        {tr('Change', 'Modifier')}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={resetGuide}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#10233F] bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{tr('Start over', 'Recommencer')}</span>
                </button>
                <button
                  type="button"
                  onClick={toggleSummaryMode}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                >
                  {tr('Continue current step', 'Poursuivre l’étape en cours')}
                </button>
              </div>
            </div>
          ) : financingJourney.active ? (
            /* =============================================================
               FINANCING JOURNEY (3-STEP DETERMINISTIC ENGINE)
               ============================================================= */
            <div className="space-y-5">
              {financingJourney.step === 1 && (
                <div className="space-y-4">
                  <div>
                    <h2
                      id="guided-questionnaire-title"
                      className="font-display text-xl sm:text-2xl font-bold text-[#10233F] leading-snug"
                    >
                      {tr('What do you need financing for?', 'Pour quel besoin recherchez-vous un financement ?')}
                    </h2>
                    <p className="mt-1.5 text-xs sm:text-sm text-slate-600">
                      {tr(
                        'Select your primary purpose. Our deterministic matching engine evaluates 26 financing mechanisms across 6 families.',
                        'Sélectionnez votre objectif principal. Notre moteur déterministe analyse 26 mécanismes répartis en 6 familles.'
                      )}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {FINANCING_PURPOSE_OPTIONS.map((p) => {
                      const active = financingJourney.purpose === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setFinancingPurpose(p.id)}
                          className={`group text-left bg-white border rounded-xl p-4 transition-all flex items-start justify-between gap-3 ${
                            active
                              ? 'border-[#10233F] ring-1 ring-[#10233F]'
                              : 'border-slate-200 hover:border-[#10233F]'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="text-sm font-semibold text-[#10233F] group-hover:underline">
                              {lang === 'fr' ? p.label_fr : p.label_en}
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {lang === 'fr' ? p.desc_fr : p.desc_en}
                            </p>
                          </div>
                          <ArrowRight className="w-4 h-4 text-[#9C7A3E] shrink-0 mt-0.5" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {financingJourney.step === 2 && (
                <div className="space-y-5">
                  <div>
                    <h2
                      id="guided-questionnaire-title"
                      className="font-display text-xl sm:text-2xl font-bold text-[#10233F] leading-snug"
                    >
                      {tr('Specify your financing context', 'Précisez votre contexte de financement')}
                    </h2>
                    <p className="mt-1.5 text-xs sm:text-sm text-slate-600">
                      {tr(
                        'Refine timing, assets, and amount so recommendations match your exact situation.',
                        'Précisez l’échéance, les actifs mobilisables et le montant pour affiner les solutions proposées.'
                      )}
                    </p>
                  </div>

                  {/* Auto-detected company profile & existing statements notice */}
                  {(knownCompanySummary.countryCode || knownCompanySummary.hasExistingFinancials) && (
                    <div className="rounded-xl border border-[#E4DED2] bg-white p-3.5 flex items-start gap-2.5 text-xs text-[#10233F]">
                      <Info className="w-4 h-4 text-[#9C7A3E] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold">
                          {tr('Known workspace details applied automatically:', 'Données déjà connues appliquées automatiquement :')}
                        </span>{' '}
                        {knownCompanySummary.countryCode && (
                          <span>
                            {tr(`Country (${knownCompanySummary.countryCode})`, `Pays (${knownCompanySummary.countryCode})`)}{' '}
                          </span>
                        )}
                        {knownCompanySummary.hasExistingFinancials && (
                          <span>
                            {knownCompanySummary.countryCode ? '· ' : ''}
                            {tr(
                              `Existing financial statements (${knownCompanySummary.latestFyLabel ?? 'FY'})`,
                              `États financiers enregistrés (${knownCompanySummary.latestFyLabel ?? 'Exercice'})`
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Currency & Amount */}
                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <CurrencySelector
                        id="guide-financing-currency"
                        label={tr('Currency *', 'Devise *')}
                        value={financingJourney.currency}
                        currencies={ALL_PLATFORM_CURRENCIES}
                        onChange={(val) => updateFinancingContext({ currency: val })}
                      />
                      <div>
                        <label
                          htmlFor="guide-exact-amount"
                          className="block text-xs font-semibold text-[#102440] mb-1.5"
                        >
                          {tr('Exact amount (optional)', 'Montant précis (optionnel)')}{' '}
                          {financingJourney.currency ? `(${financingJourney.currency})` : ''}
                        </label>
                        <input
                          id="guide-exact-amount"
                          type="number"
                          min={0}
                          value={financingJourney.exactAmount}
                          onChange={(e) => updateFinancingContext({ exactAmount: e.target.value })}
                          placeholder={tr('e.g. 150000', 'ex. 150000')}
                          className="w-full px-3.5 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#10233F]"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-[#10233F] mb-2">
                        {tr('Or select an approximate range', 'Ou sélectionnez une fourchette approximative')}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {AMOUNT_BAND_OPTIONS.map((b) => {
                          const selected = financingJourney.amountBand === b.id;
                          return (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => updateFinancingContext({ amountBand: b.id })}
                              className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                                selected
                                  ? 'bg-[#10233F] text-white border-[#10233F]'
                                  : 'bg-[#F6F8FB] text-[#10233F] border-slate-200 hover:border-[#10233F]'
                              }`}
                            >
                              {lang === 'fr' ? b.label_fr : b.label_en}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Timing */}
                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
                    <div className="text-xs font-semibold text-[#10233F]">
                      {tr('When do you need the funds?', 'Dans quel délai avez-vous besoin des fonds ?')}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {TIMING_OPTIONS.map((tOpt) => {
                        const selected = financingJourney.timing === tOpt.id;
                        return (
                          <button
                            key={tOpt.id}
                            type="button"
                            onClick={() => updateFinancingContext({ timing: tOpt.id })}
                            className={`px-3 py-2.5 text-xs font-medium text-left rounded-lg border transition-colors ${
                              selected
                                ? 'bg-[#10233F] text-white border-[#10233F]'
                                : 'bg-[#F6F8FB] text-[#10233F] border-slate-200 hover:border-[#10233F]'
                            }`}
                          >
                            {lang === 'fr' ? tOpt.label_fr : tOpt.label_en}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Available Assets */}
                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
                    <div className="text-xs font-semibold text-[#10233F]">
                      {tr(
                        'What assets or contracts are involved?',
                        'Quels actifs ou contrats pouvez-vous mobiliser ?'
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {ASSET_OPTIONS.map((aOpt) => {
                        const selected = financingJourney.assetsAvailable === aOpt.id;
                        return (
                          <button
                            key={aOpt.id}
                            type="button"
                            onClick={() => updateFinancingContext({ assetsAvailable: aOpt.id })}
                            className={`p-3 text-left rounded-lg border transition-colors ${
                              selected
                                ? 'bg-[#10233F] text-white border-[#10233F]'
                                : 'bg-[#F6F8FB] text-[#10233F] border-slate-200 hover:border-[#10233F]'
                            }`}
                          >
                            <div className="text-xs font-semibold">
                              {lang === 'fr' ? aOpt.label_fr : aOpt.label_en}
                            </div>
                            <div
                              className={`mt-0.5 text-[11px] ${
                                selected ? 'text-slate-200' : 'text-slate-600'
                              }`}
                            >
                              {lang === 'fr' ? aOpt.desc_fr : aOpt.desc_en}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={!financingJourney.currency}
                      onClick={() => goToFinancingStep(3)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
                    >
                      <span>{tr('See recommended mechanisms', 'Voir les mécanismes adaptés')}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#D6B178]" />
                    </button>
                  </div>
                </div>
              )}

              {financingJourney.step === 3 && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2
                        id="guided-questionnaire-title"
                        className="font-display text-xl sm:text-2xl font-bold text-[#10233F] leading-snug"
                      >
                        {tr('Top matching financing options', 'Solutions de financement recommandées')}
                      </h2>
                      <p className="mt-1 text-xs text-slate-600">
                        {tr(
                          'Up to 3 deterministic matches based strictly on your answers. Select up to 3 to compare side by side.',
                          'Jusqu’à 3 solutions déterministes correspondant strictement à vos réponses. Comparez-les ou démarrez une demande.'
                        )}
                      </p>
                    </div>

                    {financingMatches.length > 1 && (
                      <button
                        type="button"
                        onClick={() => openCompareFromGuide()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#10233F] bg-white border border-[#10233F] rounded-lg hover:bg-[#F6F8FB]"
                      >
                        <Scale className="w-3.5 h-3.5 text-[#9C7A3E]" />
                        <span>
                          {financingJourney.selectedCompareIds.length > 0
                            ? tr(
                                `Compare selected (${financingJourney.selectedCompareIds.length})`,
                                `Comparer la sélection (${financingJourney.selectedCompareIds.length})`
                              )
                            : tr('Compare all 3', 'Comparer les 3')}
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-3">
                    {financingMatches.map((match) => {
                      const fam = FINANCING_FAMILIES.find((f) => f.id === match.item.familyId);
                      const providers = getConfiguredProvidersForSolution(
                        match.item.id,
                        workspaceProducts,
                        knownCompanySummary.countryCode,
                        {
                          amount:
                            financingJourney.exactAmount &&
                            Number.isFinite(Number(financingJourney.exactAmount))
                              ? Number(financingJourney.exactAmount)
                              : undefined,
                          currency: financingJourney.currency || undefined,
                        }
                      );
                      const isChecked = financingJourney.selectedCompareIds.includes(match.item.id);
                      const isSaved = savedIds.includes(match.item.id);

                      return (
                        <div
                          key={match.item.id}
                          className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                <span className="font-mono font-semibold text-[#9C7A3E]">
                                  {fam?.code} ·{' '}
                                  {lang === 'fr' ? fam?.name_fr : fam?.name_en}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-[#F6F8FB] border border-slate-200 text-[#10233F] font-medium">
                                  {lang === 'fr' ? match.item.nature_fr : match.item.nature}
                                </span>
                              </div>
                              <h3 className="font-display text-lg font-bold text-[#10233F]">
                                {lang === 'fr' ? match.item.name_fr : match.item.name_en}
                              </h3>
                              <p className="text-xs text-slate-600 leading-relaxed">
                                {lang === 'fr'
                                  ? match.item.plainExplanation_fr
                                  : match.item.plainExplanation_en}
                              </p>
                            </div>

                            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#10233F] cursor-pointer shrink-0">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleCompareSolution(match.item.id)}
                                className="rounded border-slate-300 text-[#10233F]"
                              />
                              <span>{tr('Compare', 'Comparer')}</span>
                            </label>
                          </div>

                          <div className="rounded-lg bg-[#FAF8F3] border border-[#E4DED2] p-3 space-y-1.5">
                            <div className="text-[11px] font-semibold text-[#10233F]">
                              {tr('Why this fits your answers:', 'Pourquoi cette solution correspond :')}
                            </div>
                            <ul className="space-y-1 text-xs text-slate-700">
                              {(lang === 'fr' ? match.reasons_fr : match.reasons_en).map((reason) => (
                                <li key={reason} className="flex items-start gap-1.5">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#2F5D50] shrink-0 mt-0.5" />
                                  <span>{reason}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-4 gap-y-1">
                            <span>
                              <strong className="text-[#10233F]">
                                {tr('Configured providers:', 'Établissements configurés :')}
                              </strong>{' '}
                              {providers.length > 0
                                ? providers.map((p) => p.lenderName).join(', ')
                                : MISSING_PROVIDER_INFO_TEXT[lang]}
                            </span>
                            <span>
                              <strong className="text-[#10233F]">{tr('Duration:', 'Durée :')}</strong>{' '}
                              {lang === 'fr' ? match.item.duration_fr : match.item.duration_en}
                            </span>
                          </div>

                          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => launchFinancingRequestFromGuide(match.item.id)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                            >
                              <span>{tr('Start a financing request', 'Démarrer une demande')}</span>
                              <ArrowRight className="w-3.5 h-3.5 text-[#D6B178]" />
                            </button>

                            <button
                              type="button"
                              onClick={() => openSolutionFromGuide(match.item.id)}
                              className="px-3.5 py-2 text-xs font-medium text-[#10233F] bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                            >
                              {tr('View details & checklist', 'Voir fiche & pièces requises')}
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                saveFinancingMatchForLater(match.item.id);
                                setSavedIds((prev) =>
                                  prev.includes(match.item.id) ? prev : [...prev, match.item.id]
                                );
                              }}
                              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-600 hover:text-[#10233F]"
                            >
                              {isSaved ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-[#2F5D50]" />
                                  <span>{tr('Saved', 'Enregistré')}</span>
                                </>
                              ) : (
                                <>
                                  <Bookmark className="w-3.5 h-3.5 text-[#9C7A3E]" />
                                  <span>{tr('Save for later', 'Enregistrer pour plus tard')}</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Mandatory Exact Disclaimer */}
                  <div className="rounded-xl border border-[#E4DED2] bg-white p-4 text-xs text-slate-700 leading-relaxed flex items-start gap-2.5">
                    <Info className="w-4 h-4 text-[#9C7A3E] shrink-0 mt-0.5" />
                    <span>{PLATFORM_FINANCING_DISCLAIMER[lang]}</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* =============================================================
               STANDARD ROLE ROOT & BRANCH FLOWS
               ============================================================= */
            <div className="space-y-4">
              <div>
                <h2
                  id="guided-questionnaire-title"
                  className="font-display text-xl sm:text-2xl font-bold text-[#10233F] leading-snug"
                >
                  {currentNode
                    ? lang === 'fr'
                      ? currentNode.question_fr
                      : currentNode.question_en
                    : ''}
                </h2>
                {currentNode && (currentNode.subtitle_en || currentNode.subtitle_fr) && (
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-600">
                    {lang === 'fr' ? currentNode.subtitle_fr : currentNode.subtitle_en}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {currentOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => selectOption(option)}
                    className={`group w-full text-left bg-white border rounded-xl p-4 transition-all flex items-start justify-between gap-3 ${
                      option.isRecommended
                        ? 'border-[#B89555] ring-1 ring-[#B89555]/25 hover:border-[#10233F]'
                        : 'border-slate-200 hover:border-[#10233F] hover:shadow-sm'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#10233F] group-hover:underline">
                          {lang === 'fr' ? option.label_fr : option.label_en}
                        </span>
                        {option.isRecommended && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9C7A3E]">
                            <Sparkles className="w-3 h-3" />
                            <span>{tr('Recommended', 'Recommandé')}</span>
                          </span>
                        )}
                        {option.isPlanned && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                            <Clock className="w-3 h-3" />
                            <span>{tr('Planned', 'Prévu')}</span>
                          </span>
                        )}
                      </div>
                      {(option.description_en || option.description_fr) && (
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {lang === 'fr' ? option.description_fr : option.description_en}
                        </p>
                      )}
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#9C7A3E] shrink-0 mt-0.5 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-5 sm:px-6 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            {canShowFooterBack && (
              <button
                type="button"
                onClick={goBack}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{tr('Back', 'Retour')}</span>
              </button>
            )}

            {(history.length > 0 || financingJourney.active) && !summaryMode && (
              <button
                type="button"
                onClick={toggleSummaryMode}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#10233F] underline-offset-2 hover:underline"
              >
                {tr('Change my answers', 'Modifier mes réponses')}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={triggerFullMenu}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#10233F] hover:text-[#9C7A3E] transition-colors"
          >
            <Layers className="w-3.5 h-3.5 text-[#9C7A3E]" />
            <span>{tr('Show me the full menu', 'Menu complet')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
