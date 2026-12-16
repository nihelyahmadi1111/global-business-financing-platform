import React from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, FileText } from 'lucide-react';
import {
  SOLUTIONS_BY_ID,
  getSavedSessionCountry,
  type SolutionId,
} from '../../data/solutionsSupportData.ts';
import {
  GlossaryTerm,
  MODULE_STRINGS,
  SolutionsShell,
  useModuleLang,
} from '../../components/solutions/SolutionsShell.tsx';

export const SolutionExplainerPage: React.FC = () => {
  const { solutionId } = useParams<{ solutionId: string }>();
  const [searchParams] = useSearchParams();
  const [lang, setLang] = useModuleLang();
  const strings = MODULE_STRINGS[lang];

  const sol = solutionId ? SOLUTIONS_BY_ID[solutionId as SolutionId] : undefined;
  const needParam = searchParams.get('need') || '';
  const countryParam = searchParams.get('country') || getSavedSessionCountry() || '';

  if (!sol) {
    return (
      <SolutionsShell
        kicker={lang === 'fr' ? 'Fiche solution' : 'Solution Guide'}
        title={lang === 'fr' ? 'Solution introuvable' : 'Solution not found'}
        breadcrumbs={[
          { label: strings.home, to: '/' },
          { label: strings.wizardHeading, to: '/find-solution' },
          { label: lang === 'fr' ? 'Introuvable' : 'Not found' },
        ]}
        backTo="/find-solution"
        lang={lang}
        onChangeLang={setLang}
      >
        <div className="bg-white border border-[#E4DED2] rounded-[3px] p-6 space-y-3 text-sm text-[#1F2933]/80">
          <p>{lang === 'fr' ? 'Cette fiche solution n’existe pas.' : 'The requested solution guide could not be found.'}</p>
          <Link to="/find-solution" className="text-xs font-semibold text-[#10233F] underline">
            {strings.wizardHeading}
          </Link>
        </div>
      </SolutionsShell>
    );
  }

  const providerParams = new URLSearchParams();
  if (countryParam) providerParams.set('country', countryParam);
  if (needParam) providerParams.set('need', needParam);
  const providersUrl = `/providers${providerParams.toString() ? `?${providerParams.toString()}` : ''}`;

  const glossaryKeysForSolution: Array<'trade-credit-insurance' | 'factoring' | 'invoice-discounting' | 'reverse-factoring' | 'letter-of-credit' | 'working-capital' | 'credit-guarantee' | 'bank-guarantee' | 'surety-bond' | 'political-risk' | 'insolvency'> =
    sol.id === 'trade-credit-insurance' || sol.id === 'domestic-credit-insurance'
      ? ['trade-credit-insurance', 'insolvency', 'working-capital']
      : sol.id === 'export-credit-insurance'
      ? ['trade-credit-insurance', 'political-risk', 'insolvency']
      : sol.id === 'factoring'
      ? ['factoring', 'working-capital']
      : sol.id === 'invoice-discounting' || sol.id === 'invoice-financing'
      ? ['invoice-discounting', 'factoring', 'working-capital']
      : sol.id === 'reverse-factoring'
      ? ['reverse-factoring', 'working-capital']
      : sol.id === 'purchase-financing'
      ? ['letter-of-credit', 'working-capital']
      : sol.id === 'supplier-credit' || sol.id === 'short-term-financing'
      ? ['working-capital', 'trade-credit-insurance']
      : sol.id === 'credit-guarantee' || sol.id === 'export-guarantee'
      ? ['credit-guarantee', 'working-capital']
      : sol.id === 'bank-guarantee'
      ? ['bank-guarantee', 'surety-bond']
      : ['surety-bond', 'bank-guarantee'];

  const isForMeList = lang === 'fr' ? sol.isThisForMeFr : sol.isThisForMe;
  const steps = lang === 'fr' ? sol.stepsFr : sol.steps;
  const whatToKnow = lang === 'fr' ? sol.whatToKnowFr : sol.whatToKnow;

  return (
    <SolutionsShell
      kicker={`${lang === 'fr' ? 'Fiche solution' : 'Solution Guide'} · ${sol.category.toUpperCase()}`}
      title={lang === 'fr' ? sol.nameFr : sol.name}
      subtitle={lang === 'fr' ? sol.shortDefinitionFr : sol.shortDefinition}
      breadcrumbs={[
        { label: strings.home, to: '/' },
        { label: strings.wizardHeading, to: '/find-solution' },
        ...(needParam ? [{ label: strings.recommendedForYou, to: `/find-solution/${needParam}` }] : []),
        { label: lang === 'fr' ? sol.nameFr : sol.name },
      ]}
      backTo={needParam ? `/find-solution/${needParam}` : '/find-solution'}
      lang={lang}
      onChangeLang={setLang}
      actions={
        <Link
          to={providersUrl}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-[3px] hover:bg-[#142C4B]"
        >
          <span>{strings.seeProviders}</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#A07F4F]" />
        </Link>
      }
    >
      {/* Glossary terms in plain language */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
        <span className="font-semibold text-[#102440]">
          {lang === 'fr' ? 'Termes clés :' : 'Key terms explained:'}
        </span>
        {glossaryKeysForSolution.map((gk) => (
          <GlossaryTerm key={gk} termKey={gk} lang={lang} />
        ))}
      </div>

      {/* Is this for me? + Real-life example */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#102440]">{strings.isThisForMe}</h2>
          <ul className="space-y-3 text-sm text-[#263445]">
            {isForMeList.map((pt) => (
              <li key={pt} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#A48449] shrink-0 mt-0.5" />
                <span className="leading-relaxed">{pt}</span>
              </li>
            ))}
          </ul>
          <div className="pt-3 border-t border-slate-100 text-xs text-slate-600">
            <strong className="text-[#102440]">{strings.usuallyProvidedBy}:</strong>{' '}
            {lang === 'fr' ? sol.usuallyProvidedByFr : sol.usuallyProvidedBy}
          </div>
        </div>

        <div className="lg:col-span-6 bg-[#F6EFE2]/60 border border-[#C6A66A]/40 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A48449]">
            <FileText className="w-4 h-4" />
            <span>{strings.realLifeExample}</span>
          </div>
          <p className="text-sm text-[#102440] leading-relaxed font-medium">
            {lang === 'fr' ? sol.exampleFr : sol.example}
          </p>
        </div>
      </div>

      {/* How it works in 3 steps */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-[#102440]">{strings.howItWorks}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {steps.map((step, i) => (
            <div key={step} className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-2">
              <div className="w-7 h-7 rounded-lg bg-[#102440] text-[#C6A66A] font-mono text-xs font-bold flex items-center justify-center">
                0{i + 1}
              </div>
              <p className="text-xs sm:text-sm text-[#263445] leading-relaxed">{step}</p>
            </div>
          ))}
        </div>
      </div>

      {/* What to know */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-[#A48449]" />
          <h2 className="font-display text-lg font-bold text-[#102440]">{strings.whatToKnow}</h2>
        </div>
        <ul className="space-y-2 text-xs sm:text-sm text-slate-600 list-disc list-inside">
          {whatToKnow.map((item) => (
            <li key={item} className="leading-relaxed">
              {item}
            </li>
          ))}
        </ul>

        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-3">
          <Link
            to={providersUrl}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B]"
          >
            <span>{strings.seeProviders}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#C6A66A]" />
          </Link>
          {sol.topicBucket === 'guarantees' && (
            <Link
              to="/guarantees/finder"
              className="px-4 py-2.5 text-xs font-semibold text-[#102440] border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              {lang === 'fr' ? 'Vérifier les programmes publics de garantie' : 'Explore Public Guarantee Programmes'}
            </Link>
          )}
          {sol.category === 'financing' && (
            <Link
              to="/business/financing-requests?wizard=open"
              className="px-4 py-2.5 text-xs font-semibold text-[#102440] border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              {lang === 'fr' ? 'Préparer une demande de financement' : 'Open Financing Request Workspace'}
            </Link>
          )}
        </div>
      </div>
    </SolutionsShell>
  );
};
