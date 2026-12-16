import React, { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Banknote,
  ChevronDown,
  Info,
  Landmark,
  Receipt,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import {
  BUSINESS_NEEDS,
  PUBLIC_7_GOALS,
  SOLUTIONS_BY_ID,
  SUPPORTED_12_COUNTRIES,
  getCountryDisplayName,
  getCountryVerificationBadge,
  getRecommendedSolutionsForNeed,
  getSavedCustomerLocation,
  getSavedSessionCountry,
  saveSessionCountry,
  saveSessionCustomerLocation,
  type CountrySelection,
  type CustomerLocationScope,
  type DestinationCountry,
  type PublicGoal,
  type Solution,
  type SolutionId,
} from '../../data/solutionsSupportData.ts';
import { ROOT_8_OBJECTIVES } from '../../config/publicGuideEngine.ts';
import { MODULE_STRINGS, SolutionsShell, useModuleLang } from '../../components/solutions/SolutionsShell.tsx';

function getSolutionIcon(sol: Solution): React.FC<{ className?: string }> {
  switch (sol.category) {
    case 'insurance':
      return ShieldCheck;
    case 'financing':
      return sol.id.includes('invoice') || sol.id.includes('factoring') ? Receipt : Banknote;
    case 'guarantee':
      return Landmark;
    case 'bond':
    default:
      return Shield;
  }
}

function getGoalSolutions(goal: PublicGoal, customerLoc: CustomerLocationScope): { recommended: Solution[]; other: Solution[] } {
  let recIds: SolutionId[] = [...goal.recommendedSolutionIds];

  if (goal.id === 'protect-my-business') {
    if (customerLoc === 'same-country') {
      recIds = ['trade-credit-insurance', 'domestic-credit-insurance', 'credit-guarantee'];
    } else if (customerLoc === 'abroad') {
      recIds = ['trade-credit-insurance', 'export-credit-insurance', 'export-guarantee'];
    } else {
      recIds = ['trade-credit-insurance', 'export-credit-insurance', 'credit-guarantee'];
    }
  }

  const recommended = recIds.slice(0, 3).map((id) => SOLUTIONS_BY_ID[id]).filter(Boolean);
  const otherIds = goal.otherSolutionIds.filter((id) => !recIds.includes(id));
  const other = otherIds.map((id) => SOLUTIONS_BY_ID[id]).filter(Boolean);
  return { recommended, other };
}

export const NeedResultPage: React.FC = () => {
  const { needId } = useParams<{ needId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const [lang, setLang] = useModuleLang();
  const [otherOpen, setOtherOpen] = useState(false);

  const strings = MODULE_STRINGS[lang];
  const canonicalGoal = PUBLIC_7_GOALS.find((g) => g.id === needId);
  const legacyNeed = !canonicalGoal
    ? BUSINESS_NEEDS.find((n) => n.id === needId && n.destination === 'insurance-financing')
    : undefined;

  const activeCountry = searchParams.get('country') || getSavedSessionCountry() || '';
  const customerLoc = (searchParams.get('customer') || getSavedCustomerLocation() || 'not-sure') as CustomerLocationScope;

  const updateParam = (key: 'country' | 'customer', value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
    if (key === 'country') saveSessionCountry((value || '') as CountrySelection | '');
    if (key === 'customer') saveSessionCustomerLocation((value || '') as CustomerLocationScope | '');
  };

  if (!canonicalGoal && !legacyNeed) {
    const matchedRootObj = ROOT_8_OBJECTIVES.find((o) => o.id === needId);
    if (matchedRootObj) {
      return (
        <SolutionsShell
          kicker={lang === 'fr' ? `Parcours guidé · ${matchedRootObj.number}` : `Guided Discovery · ${matchedRootObj.number}`}
          title={lang === 'fr' ? matchedRootObj.title_fr : matchedRootObj.title_en}
          subtitle={lang === 'fr' ? matchedRootObj.description_fr : matchedRootObj.description_en}
          breadcrumbs={[
            { label: strings.home, to: '/' },
            { label: strings.wizardHeading, to: '/find-solution' },
            { label: lang === 'fr' ? matchedRootObj.title_fr : matchedRootObj.title_en },
          ]}
          backTo="/find-solution"
          lang={lang}
          onChangeLang={setLang}
        >
          <div className="bg-white border border-[#E4DED2] rounded-[3px] p-6 space-y-4 text-sm text-[#1F2933]/85">
            <p>
              {lang === 'fr'
                ? 'Répondez à une courte question ciblée pour afficher les parcours de développement, consortiums ou financements adaptés.'
                : 'Answer one focused follow-up question to narrow down matching growth pathways, consortiums, or expansion tools.'}
            </p>
            <Link
              to={`/find-solution?objective=${encodeURIComponent(matchedRootObj.id)}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#10233F] rounded-[2px] hover:bg-[#142C4B]"
            >
              <span>
                {lang === 'fr' ? 'Lancer le parcours guidé interactif' : 'Start Interactive Guided Questions'}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#D6B178]" />
            </Link>
          </div>
        </SolutionsShell>
      );
    }

    return (
      <SolutionsShell
        kicker={lang === 'fr' ? 'Orientation' : 'Solutions Orientation'}
        title={lang === 'fr' ? 'Objectif non trouvé' : 'Goal not found'}
        breadcrumbs={[
          { label: strings.home, to: '/' },
          { label: strings.wizardHeading, to: '/find-solution' },
          { label: lang === 'fr' ? 'Introuvable' : 'Not found' },
        ]}
        backTo="/find-solution"
        lang={lang}
        onChangeLang={setLang}
      >
        <div className="bg-white border border-[#E4DED2] rounded-[3px] p-6 space-y-4 text-sm text-[#1F2933]/80">
          <p>
            {lang === 'fr'
              ? 'Cet objectif ne correspond pas à une fiche existante. Choisissez l’un des objectifs dans le parcours guidé ci-dessous.'
              : 'Please select an objective from the guided solution finder.'}
          </p>
          <Link
            to="/find-solution"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-[3px]"
          >
            {strings.changeMyNeed}
          </Link>
        </div>
      </SolutionsShell>
    );
  }

  const resolvedTitle = canonicalGoal
    ? lang === 'fr'
      ? canonicalGoal.titleFr
      : canonicalGoal.title
    : lang === 'fr'
    ? legacyNeed!.titleFr
    : legacyNeed!.title;

  const resolvedHeadline = canonicalGoal
    ? lang === 'fr'
      ? canonicalGoal.headlineFr
      : canonicalGoal.headline
    : lang === 'fr'
    ? legacyNeed!.headlineFr
    : legacyNeed!.headline;

  const resolvedSubtitle = canonicalGoal
    ? lang === 'fr'
      ? canonicalGoal.reassuranceFr
      : canonicalGoal.reassurance
    : lang === 'fr'
    ? legacyNeed!.reassuranceFr
    : legacyNeed!.reassurance;

  const specialNote = canonicalGoal ? canonicalGoal.specialNote : legacyNeed!.specialNote;
  const specialNoteFr = canonicalGoal ? canonicalGoal.specialNoteFr : legacyNeed!.specialNoteFr;
  const askCustomerLocation = canonicalGoal ? Boolean(canonicalGoal.askCustomerLocation) : Boolean(legacyNeed!.askCustomerLocation);
  const askCountry = canonicalGoal ? Boolean(canonicalGoal.askCountry) : true;

  const { recommended, other } = canonicalGoal
    ? getGoalSolutions(canonicalGoal, customerLoc)
    : getRecommendedSolutionsForNeed(legacyNeed!, customerLoc);

  const activeGoalOrNeedId = canonicalGoal ? canonicalGoal.id : legacyNeed!.id;
  const providerQuery = `?${new URLSearchParams({
    ...(activeCountry ? { country: activeCountry } : {}),
    need: activeGoalOrNeedId,
  }).toString()}`;

  const renderCard = (sol: Solution) => {
    const Icon = getSolutionIcon(sol);
    const contextOverride = legacyNeed?.solutionContextOverrides?.[sol.id];
    const youMayLine = lang === 'fr' ? sol.youMayBeAbleToFr : sol.youMayBeAbleTo;
    const whyLine = contextOverride
      ? lang === 'fr'
        ? contextOverride.fr
        : contextOverride.en
      : lang === 'fr'
      ? sol.whyItMayHelpFr
      : sol.whyItMayHelp;

    return (
      <div
        key={sol.id}
        className="bg-white border border-[#E4DED2] rounded-[3px] p-5 flex flex-col justify-between gap-4"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="w-8 h-8 rounded-[3px] bg-[#FAF8F3] border border-[#E4DED2] flex items-center justify-center text-[#10233F]">
              <Icon className="w-4 h-4 text-[#A07F4F]" />
            </div>
            <span className="text-[11px] font-mono uppercase text-[#1F2933]/60">{sol.category}</span>
          </div>

          <h3 className="font-display text-lg font-semibold text-[#10233F]">
            {lang === 'fr' ? sol.nameFr : sol.name}
          </h3>

          <div className="space-y-2 text-xs leading-relaxed">
            <p className="text-[#1F2933] font-medium">{youMayLine}</p>
            <p className="text-[#1F2933]/75">
              <strong className="text-[#10233F]">{strings.whyItMayHelp}:</strong> {whyLine}
            </p>
            <p className="text-[#1F2933]/75">
              <strong className="text-[#10233F]">{strings.usuallyProvidedBy}:</strong>{' '}
              {lang === 'fr' ? sol.usuallyProvidedByFr : sol.usuallyProvidedBy}
            </p>
          </div>
        </div>

        <div className="pt-3 border-t border-[#E4DED2] flex flex-wrap items-center gap-2">
          <Link
            to={`/solutions/${sol.id}?need=${activeGoalOrNeedId}${activeCountry ? `&country=${activeCountry}` : ''}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-[3px] hover:bg-[#142C4B]"
          >
            <span>{strings.learnMore}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#A07F4F]" />
          </Link>
          <Link
            to={`/providers${providerQuery}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#10233F] bg-white border border-[#E4DED2] rounded-[3px] hover:border-[#10233F]"
          >
            <span>{strings.seeProviders}</span>
          </Link>
        </div>
      </div>
    );
  };

  const isSupportedCountryCode = SUPPORTED_12_COUNTRIES.some((c) => c.code === activeCountry);
  const countryVerification = isSupportedCountryCode
    ? getCountryVerificationBadge(activeCountry as DestinationCountry)
    : null;

  return (
    <SolutionsShell
      kicker={canonicalGoal ? `${lang === 'fr' ? 'Objectif' : 'Goal'} ${canonicalGoal.number} · ${resolvedTitle}` : resolvedTitle}
      title={resolvedHeadline}
      subtitle={resolvedSubtitle}
      breadcrumbs={[
        { label: strings.home, to: '/' },
        { label: strings.wizardHeading, to: '/find-solution' },
        { label: resolvedTitle },
      ]}
      backTo="/find-solution"
      lang={lang}
      onChangeLang={setLang}
      actions={
        <div className="flex flex-wrap items-center gap-3">
          {ROOT_8_OBJECTIVES.some((o) => o.id === activeGoalOrNeedId) && (
            <Link
              to={`/find-solution?objective=${encodeURIComponent(activeGoalOrNeedId)}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-[2px] hover:bg-[#142C4B]"
            >
              <span>{lang === 'fr' ? 'Affiner avec le questionnaire guidé' : 'Refine with guided questions'}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#D6B178]" />
            </Link>
          )}
          <Link
            to="/find-solution"
            className="text-xs font-semibold text-[#10233F] hover:underline"
          >
            {strings.changeMyNeed}
          </Link>
        </div>
      }
    >
      {/* Context strip with inline optional country / customer-location refinement */}
      {(askCountry || askCustomerLocation) && (
        <div className="bg-white border border-[#E4DED2] rounded-[3px] px-5 py-4 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            {askCountry && (
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="result-country-select" className="font-semibold text-[#10233F]">
                  {lang === 'fr' ? 'Pays :' : 'Country:'}
                </label>
                <select
                  id="result-country-select"
                  value={activeCountry}
                  onChange={(e) => updateParam('country', e.target.value)}
                  className="px-2.5 py-1.5 bg-[#FAF8F3] border border-[#E4DED2] rounded-[3px] text-[#10233F]"
                >
                  <option value="">{lang === 'fr' ? 'Tous les pays' : 'All countries'}</option>
                  {SUPPORTED_12_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {lang === 'fr' ? c.nameFr : c.name}
                    </option>
                  ))}
                  <option value="OTHER">{strings.otherCountry}</option>
                </select>
                {countryVerification && (
                  <span
                    className={`font-mono text-[11px] px-2 py-0.5 border rounded-[2px] ${
                      countryVerification === 'verified'
                        ? 'text-[#2F5D50] border-[#2F5D50]/30 bg-[#2F5D50]/5'
                        : 'text-[#A07F4F] border-[#A07F4F]/35 bg-[#A07F4F]/5'
                    }`}
                  >
                    {countryVerification === 'verified'
                      ? lang === 'fr'
                        ? 'Contenu vérifié'
                        : 'Verified content'
                      : lang === 'fr'
                      ? 'À confirmer'
                      : 'Requires confirmation'}
                  </span>
                )}
              </div>
            )}

            {askCustomerLocation && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-[#10233F]">
                  {lang === 'fr' ? 'Client :' : 'Customer location:'}
                </span>
                {(
                  [
                    { value: 'same-country', label: strings.sameCountry },
                    { value: 'abroad', label: strings.abroad },
                    { value: 'not-sure', label: strings.notSure },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateParam('customer', opt.value)}
                    aria-pressed={customerLoc === opt.value}
                    className={`px-2.5 py-1 rounded-[3px] border text-xs font-medium transition-colors ${
                      customerLoc === opt.value
                        ? 'bg-[#10233F] text-white border-[#10233F]'
                        : 'bg-[#FAF8F3] text-[#1F2933] border-[#E4DED2] hover:border-[#10233F]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <Link to="/find-solution" className="font-semibold text-[#A07F4F] hover:underline">
            {strings.changeMyNeed}
          </Link>
        </div>
      )}

      {/* Special Note if present */}
      {specialNote && (
        <div className="rounded-[3px] border border-[#A07F4F]/45 bg-[#FAF8F3] p-4 flex items-start gap-3 text-xs text-[#10233F]">
          <Info className="w-4 h-4 text-[#A07F4F] shrink-0 mt-0.5" />
          <span className="font-medium leading-relaxed">
            {lang === 'fr' ? specialNoteFr : specialNote}
          </span>
        </div>
      )}

      {/* Public Goal Destinations & Guided Resources */}
      {canonicalGoal && canonicalGoal.publicActions.length > 0 && (
        <section className="bg-white border border-[#E4DED2] rounded-[3px] p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#10233F]">
            {lang === 'fr' ? 'Guides, répertoires et outils publics associés' : 'Public guides, directories & tools for this goal'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {canonicalGoal.publicActions.map((act) => {
              const targetTo =
                isSupportedCountryCode && act.to === '/expansion/guides'
                  ? `/expansion/guides?country=${encodeURIComponent(activeCountry)}`
                  : isSupportedCountryCode && act.to === '/guarantees/countries'
                  ? `/guarantees/countries/${encodeURIComponent(activeCountry)}`
                  : act.to;
              return (
                <Link
                  key={act.to}
                  to={targetTo}
                  className="group p-4 border border-[#E4DED2] rounded-[3px] bg-[#FAF8F3] hover:border-[#10233F] flex items-center justify-between gap-3 transition-colors"
                >
                  <span className="text-xs sm:text-sm font-semibold text-[#10233F] group-hover:underline">
                    {lang === 'fr' ? act.labelFr : act.label}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#A07F4F] shrink-0" />
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Recommended instruments (up to 3 cards) */}
      {recommended.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#10233F]">{strings.recommendedForYou}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {recommended.map((sol) => renderCard(sol))}
          </div>
        </section>
      )}

      {/* Collapsed "Other options" accordion */}
      {other.length > 0 && (
        <section className="bg-white border border-[#E4DED2] rounded-[3px] overflow-hidden">
          <button
            type="button"
            aria-expanded={otherOpen}
            onClick={() => setOtherOpen((prev) => !prev)}
            className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#FAF8F3] transition-colors focus-visible:outline-2 focus-visible:outline-[#10233F]"
          >
            <div>
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {strings.otherOptions} ({other.length})
              </h2>
              <p className="text-xs text-[#1F2933]/75 mt-0.5">
                {lang === 'fr'
                  ? 'Solutions complémentaires pouvant appuyer votre situation.'
                  : 'Additional instruments that may complement your situation.'}
              </p>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-[#1F2933]/70 shrink-0 transition-transform ${otherOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {otherOpen && (
            <div className="p-5 border-t border-[#E4DED2] bg-[#FAF8F3] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {other.map((sol) => renderCard(sol))}
            </div>
          )}
        </section>
      )}
    </SolutionsShell>
  );
};
