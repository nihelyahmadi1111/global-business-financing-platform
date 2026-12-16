import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Building2,
  Car,
  Check,
  CheckCircle2,
  Cpu,
  ExternalLink,
  Factory,
  FolderPlus,
  HardHat,
  Landmark,
  Layers,
  Leaf,
  Plane,
  SlidersHorizontal,
  Truck,
  Wheat,
} from 'lucide-react';
import {
  CurrencyRequiredBanner,
  CurrencySelector,
} from '../../components/CurrencySelector.tsx';
import { CountryFlag } from '../../components/expansion/CountryFlag.tsx';
import {
  ExpansionShell,
  VerificationLabel,
  useExpansionCatalog,
} from '../../components/expansion/ExpansionShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import {
  DEFAULT_SCORING_WEIGHTS,
  normalizeWeights,
  scoreCountriesForAssessment,
} from '../../services/expansionEngine.ts';
import type {
  DestinationCountryCode,
  ExpansionIndustryId,
  ExpansionScoringWeights,
  InvestmentAssessmentInput,
  InvestmentObjectiveId,
} from '../../types/expansion.ts';
import { isValidCurrencyCode } from '../../utils/currencies.ts';

const INDUSTRY_ICONS: Record<ExpansionIndustryId, React.FC<{ className?: string }>> = {
  healthcare: Activity,
  technology: Cpu,
  manufacturing: Factory,
  renewable_energy: Leaf,
  agri_food: Wheat,
  logistics: Truck,
  financial_services: Landmark,
  tourism: Plane,
  construction: HardHat,
  automotive: Car,
};

export const FindCountryPage: React.FC = () => {
  const { tr } = useLanguage();
  const { workspace, session, apiRequest, toast } = useWorkspace();
  const { catalog } = useExpansionCatalog();
  const navigate = useNavigate();

  const company = workspace?.companies?.[0];
  const latestFy = (workspace?.financialYears ?? [])
    .filter((f) => f.companyId === company?.id)
    .sort((a, b) => b.fiscalYear - a.fiscalYear)[0];

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [showWeightsEditor, setShowWeightsEditor] = useState(false);
  const [weights, setWeights] = useState<ExpansionScoringWeights>(DEFAULT_SCORING_WEIGHTS);
  const [selectedCompareCodes, setSelectedCompareCodes] = useState<DestinationCountryCode[]>(['CH', 'NL', 'FR']);
  const [savingProjectCode, setSavingProjectCode] = useState<DestinationCountryCode | null>(null);

  const [input, setInput] = useState<InvestmentAssessmentInput>({
    companyName: company?.legalName || '',
    currentCountry: company?.country || '',
    companySize: company?.companySize || 'small',
    mainActivity: company?.sector || '',
    employeeCount: company?.employeeCount || 15,
    annualRevenue: company?.annualTurnover ?? latestFy?.revenue ?? null,
    existingInternationalPresence: 'Exporting regionally; evaluating first direct local presence',
    industryId: 'healthcare',
    subSector: 'Medical technology & devices',
    objectiveId: 'subsidiary',
    estimatedBudget: null,
    preferredCurrency: '', // Strictly never pre-selected CHF or profile currency
    expectedEmployees: 12,
    targetMarket: 'Regional bloc (EU / North America)',
    requiredInfrastructure: 'Standard office & digital',
    timeline: 'Medium-term (6–18 months)',
    preferredRegion: 'Any',
    operatingCostImportance: 'Medium',
    taxIncentiveImportance: 'High',
    workforceImportance: 'High',
  });

  useEffect(() => {
    if (!company) return;
    setInput((prev) => ({
      ...prev,
      companyName: prev.companyName || company.legalName,
      currentCountry: prev.currentCountry || company.country,
      companySize: prev.companySize || company.companySize,
      mainActivity: prev.mainActivity || company.sector,
      employeeCount: prev.employeeCount || company.employeeCount,
      annualRevenue: prev.annualRevenue ?? company.annualTurnover ?? latestFy?.revenue ?? null,
    }));
  }, [company, latestFy]);

  const selectedIndustry = useMemo(
    () => catalog.industries.find((i) => i.id === input.industryId) ?? catalog.industries[0],
    [catalog.industries, input.industryId]
  );

  const normalizedWeights = useMemo(() => normalizeWeights(weights), [weights]);

  const scoredCountries = useMemo(
    () => scoreCountriesForAssessment(input, normalizedWeights),
    [input, normalizedWeights]
  );

  const hasCurrency = isValidCurrencyCode(input.preferredCurrency);

  const toggleCompareCode = (code: DestinationCountryCode) => {
    setSelectedCompareCodes((prev) => {
      if (prev.includes(code)) return prev.filter((c) => c !== code);
      if (prev.length >= 4) {
        toast(tr('You can compare up to four countries side by side.', 'Vous pouvez comparer jusqu’à quatre pays côte à côte.'), 'info');
        return prev;
      }
      return [...prev, code];
    });
  };

  const handleSaveAsProject = async (countryCode: DestinationCountryCode) => {
    if (!session) {
      toast(
        tr(
          'Sign in with a Business account to save this destination as an Investment Project.',
          'Connectez-vous avec un compte Entreprise pour enregistrer cette destination comme projet d’implantation.'
        ),
        'info'
      );
      navigate('/auth/sign-in');
      return;
    }
    setSavingProjectCode(countryCode);
    try {
      const country = catalog.countries.find((c) => c.code === countryCode);
      const res = await apiRequest<{ project: { id: string } }>('/api/expansion/projects', {
        method: 'POST',
        body: JSON.stringify({
          companyId: company?.id,
          title: `${country?.name ?? countryCode} — ${selectedIndustry.name} Expansion`,
          destinationCountryCode: countryCode,
          industryId: input.industryId,
          subSector: input.subSector,
          objectiveId: input.objectiveId,
          legalStructureId: country?.legalStructures[0]?.id,
          currency: input.preferredCurrency,
          budgetAmount: input.estimatedBudget,
          status: 'Researching destinations',
          notes: `Created from Find the Best Country assessment (${input.targetMarket}; ${input.timeline}).`,
          comparedCountries: selectedCompareCodes.length >= 2 ? selectedCompareCodes : [countryCode],
          assessmentSnapshot: input,
        }),
      });
      toast(
        tr(
          `Saved ${country?.name ?? countryCode} to My Investment Projects.`,
          `${country?.name ?? countryCode} enregistré dans Mes projets d’implantation.`
        ),
        'success'
      );
      navigate(`/expansion/projects?highlight=${res.project.id}`);
    } finally {
      setSavingProjectCode(null);
    }
  };

  const stepLabels = [
    tr('1. Your Company', '1. Votre entreprise'),
    tr('2. Industry & Sub-sector', '2. Secteur & Sous-secteur'),
    tr('3. Investment Objective', '3. Objectif d’implantation'),
    tr('4. Preferences & Budget', '4. Préférences & Budget'),
    tr('5. Country Recommendations', '5. Pays recommandés'),
  ];

  return (
    <ExpansionShell
      title={tr('Find the Best Country for Your Business', 'Trouver le meilleur pays pour votre entreprise')}
      subtitle={tr(
        'Guided international expansion assessment combining your existing company profile with configurable country suitability criteria across 12 target markets, including Switzerland.',
        'Évaluation guidée d’implantation internationale combinant le profil de votre entreprise avec des critères configurables sur 12 marchés cibles, dont la Suisse.'
      )}
      countryCode={selectedCompareCodes[0] || 'CH'}
      industryId={input.industryId}
      actions={
        <Link
          to={`/expansion/compare?countries=${selectedCompareCodes.join(',')}&industry=${input.industryId}`}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#102440] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <Layers className="w-3.5 h-3.5 text-[#A48449]" />
          <span>{tr(`Compare Selected (${selectedCompareCodes.length}/4)`, `Comparer la sélection (${selectedCompareCodes.length}/4)`)}</span>
        </Link>
      }
    >
      {/* Step Progress Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {stepLabels.map((label, idx) => {
            const num = (idx + 1) as 1 | 2 | 3 | 4 | 5;
            const active = step === num;
            const done = step > num;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setStep(num)}
                className={`px-3 py-2 rounded-lg text-left text-xs font-medium transition-colors border ${
                  active
                    ? 'bg-[#102440] text-white border-[#102440]'
                    : done
                    ? 'bg-[#F6F8FB] text-[#102440] border-slate-300'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate">{label}</span>
                  {done && <Check className="w-3.5 h-3.5 text-[#A48449] shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 1 — COMPANY PROFILE PRE-FILL */}
      {step === 1 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#102440]">
                {tr('Step 1 — Understand Your Company', 'Étape 1 — Comprendre votre entreprise')}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {company
                  ? tr(
                      `Pre-filled automatically from ${company.legalName}'s existing profile. Correct or enrich any details below.`,
                      `Pré-rempli automatiquement depuis le profil de ${company.legalName}. Modifiez ou complétez les informations ci-dessous.`
                    )
                  : tr(
                      'Complete your company baseline below (or sign in to auto-load your existing Company Profile).',
                      'Renseignez la situation de votre entreprise ci-dessous (ou connectez-vous pour charger votre profil).'
                    )}
              </p>
            </div>
            {company && (
              <span className="text-xs text-emerald-700 font-medium">
                {tr(`Connected to Company Profile (${company.jurisdictionCode})`, `Connecté au profil entreprise (${company.jurisdictionCode})`)}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <label className="space-y-1.5">
              <span className="font-semibold text-[#102440]">{tr('Company Name', 'Raison sociale')}</span>
              <input
                type="text"
                value={input.companyName}
                onChange={(e) => setInput((p) => ({ ...p, companyName: e.target.value }))}
                placeholder={tr('e.g., Alpine Manufacturing AG', 'ex. Alpine Manufacturing AG')}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-[#102440]"
              />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold text-[#102440]">{tr('Current Country of Operation', 'Pays d’activité actuel')}</span>
              <input
                type="text"
                value={input.currentCountry}
                onChange={(e) => setInput((p) => ({ ...p, currentCountry: e.target.value }))}
                placeholder={tr('e.g., Switzerland', 'ex. Suisse')}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-[#102440]"
              />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold text-[#102440]">{tr('Company Size Tier', 'Taille de l’entreprise')}</span>
              <select
                value={input.companySize}
                onChange={(e) => setInput((p) => ({ ...p, companySize: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-[#102440] bg-white"
              >
                <option value="micro">{tr('Micro enterprise (< 10 staff)', 'Microentreprise (< 10 salariés)')}</option>
                <option value="small">{tr('Small enterprise (10–49 staff)', 'Petite entreprise (10–49 salariés)')}</option>
                <option value="medium">{tr('Medium enterprise (50–249 staff)', 'Moyenne entreprise (50–249 salariés)')}</option>
                <option value="large">{tr('Large enterprise (250+ staff)', 'Grande entreprise (250+ salariés)')}</option>
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold text-[#102440]">{tr('Main Business Activity', 'Activité principale')}</span>
              <input
                type="text"
                value={input.mainActivity}
                onChange={(e) => setInput((p) => ({ ...p, mainActivity: e.target.value }))}
                placeholder={tr('e.g., Precision medical instrumentation', 'ex. Instrumentation médicale de précision')}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-[#102440]"
              />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold text-[#102440]">{tr('Current Employees', 'Effectif actuel')}</span>
              <input
                type="number"
                min={1}
                value={input.employeeCount}
                onChange={(e) => setInput((p) => ({ ...p, employeeCount: Math.max(0, Number(e.target.value) || 0) }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono tabular-nums text-[#102440]"
              />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold text-[#102440]">
                {tr('Annual Revenue', 'Chiffre d’affaires annuel')}{' '}
                {company?.preferredCurrency ? tr(`(Profile ref: ${company.preferredCurrency})`, `(Réf. profil : ${company.preferredCurrency})`) : tr('(Optional)', '(Optionnel)')}
              </span>
              <input
                type="number"
                min={0}
                value={input.annualRevenue ?? ''}
                onChange={(e) =>
                  setInput((p) => ({
                    ...p,
                    annualRevenue: e.target.value === '' ? null : Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                placeholder={tr('Leave blank if pre-revenue', 'Laisser vide si pré-revenu')}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono tabular-nums text-[#102440]"
              />
            </label>
            <label className="md:col-span-2 lg:col-span-3 space-y-1.5">
              <span className="font-semibold text-[#102440]">{tr('Existing International Presence', 'Présence internationale actuelle')}</span>
              <input
                type="text"
                value={input.existingInternationalPresence}
                onChange={(e) => setInput((p) => ({ ...p, existingInternationalPresence: e.target.value }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-[#102440]"
              />
            </label>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B]"
            >
              <span>{tr('Continue to Industry Selection', 'Continuer vers le choix du secteur')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2 — INDUSTRY CARDS & SUB-SECTORS */}
      {step === 2 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#102440]">
              {tr('Step 2 — Select Target Industry & Sub-Sector', 'Étape 2 — Choisir le secteur cible & sous-secteur')}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {tr(
                'Choose the primary sector for your international project and refine the sub-sector to tailor ecosystem scores and regulations.',
                'Sélectionnez le secteur principal de votre projet international et affinez le sous-secteur pour adapter les scores d’écosystème et la réglementation.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
            {catalog.industries.map((ind) => {
              const Icon = INDUSTRY_ICONS[ind.id] || Building2;
              const selected = input.industryId === ind.id;
              return (
                <button
                  key={ind.id}
                  type="button"
                  onClick={() =>
                    setInput((p) => ({
                      ...p,
                      industryId: ind.id,
                      subSector: ind.subSectors[0] || '',
                    }))
                  }
                  className={`text-left p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                    selected
                      ? 'border-[#102440] bg-[#F6F8FB] ring-1 ring-[#102440]'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                        selected ? 'bg-[#102440] text-white' : 'bg-slate-100 text-[#102440]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    {selected && <CheckCircle2 className="w-4 h-4 text-[#A48449] shrink-0" />}
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#102440] leading-snug">{ind.name}</div>
                    <p className="mt-1 text-[11px] text-slate-500 leading-relaxed line-clamp-3">{ind.description}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Sub-sector selector */}
          <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-2">
            <div className="text-xs font-semibold text-[#102440]">
              {tr(`Specific Sub-Sector within ${selectedIndustry.name}`, `Sous-secteur spécifique dans ${selectedIndustry.name}`)}
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedIndustry.subSectors.map((sub) => {
                const active = input.subSector === sub;
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setInput((p) => ({ ...p, subSector: sub }))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-[#102440] text-white border-[#102440]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {sub}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{tr('Back', 'Retour')}</span>
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B]"
            >
              <span>{tr('Continue to Investment Objective', 'Continuer vers l’objectif d’implantation')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3 — INVESTMENT OBJECTIVE */}
      {step === 3 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#102440]">
              {tr('Step 3 — Define Your Investment Objective', 'Étape 3 — Définir votre objectif d’implantation')}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {tr(
                'Your entry structure influences regulatory screening, entity formation complexity, and local substance needs.',
                'Votre structure d’entrée influence le filtrage réglementaire, la complexité de création et les exigences de substance locale.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {catalog.objectives.map((obj) => {
              const selected = input.objectiveId === obj.id;
              return (
                <button
                  key={obj.id}
                  type="button"
                  onClick={() => setInput((p) => ({ ...p, objectiveId: obj.id as InvestmentObjectiveId }))}
                  className={`text-left p-4 rounded-xl border transition-colors ${
                    selected
                      ? 'border-[#102440] bg-[#F6F8FB] ring-1 ring-[#102440]'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#102440]">{obj.label}</span>
                    {selected && <CheckCircle2 className="w-4 h-4 text-[#A48449] shrink-0" />}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{obj.description}</p>
                  <div className="mt-2 text-[11px] text-slate-500">
                    {tr('Typical vehicle:', 'Véhicule type :')} {obj.typicalStructureHint}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{tr('Back', 'Retour')}</span>
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B]"
            >
              <span>{tr('Continue to Investment Preferences', 'Continuer vers les préférences')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4 — PREFERENCES & BUDGET (EXPLICIT USER-SELECTABLE CURRENCY) */}
      {step === 4 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#102440]">
              {tr('Step 4 — Investment Preferences & Budget', 'Étape 4 — Préférences d’investissement & Budget')}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {tr(
                'Select your working currency explicitly before entering your investment budget. Weights and cost sensitivity refine country recommendations.',
                'Sélectionnez explicitement votre devise de travail avant de saisir votre budget. Les pondérations et la sensibilité aux coûts affinent les recommandations.'
              )}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
              <CurrencySelector
                id="find-country-currency"
                label={tr('Select your currency', 'Sélectionnez votre devise')}
                value={input.preferredCurrency}
                onChange={(next) => setInput((p) => ({ ...p, preferredCurrency: next }))}
              />
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-[#102440]">
                  {tr('Estimated Investment Budget', 'Budget d’investissement estimé')}{' '}
                  {hasCurrency ? `(${input.preferredCurrency})` : tr('(Select currency first)', '(Choisir une devise d’abord)')}
                </span>
                <input
                  type="number"
                  min={0}
                  disabled={!hasCurrency}
                  value={input.estimatedBudget ?? ''}
                  onChange={(e) =>
                    setInput((p) => ({
                      ...p,
                      estimatedBudget: e.target.value === '' ? null : Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  placeholder={
                    hasCurrency
                      ? tr(`Enter budget in ${input.preferredCurrency}`, `Saisir le budget en ${input.preferredCurrency}`)
                      : tr('Select currency to enable budget entry', 'Sélectionnez une devise pour activer la saisie')
                  }
                  className="px-3.5 py-2 text-xs font-mono tabular-nums border border-slate-300 rounded-lg bg-white text-[#102440] disabled:bg-slate-100"
                />
              </label>
            </div>
            {!hasCurrency && (
              <CurrencyRequiredBanner
                message={tr(
                  'Please select a currency to enter your investment budget and enable currency-tagged project exports.',
                  'Veuillez sélectionner une devise pour saisir votre budget et activer l’export de projets étiquetés par devise.'
                )}
              />
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <label className="space-y-1.5">
              <span className="font-semibold text-[#102440]">{tr('Expected Local Employees (Year 1–2)', 'Effectif local prévu (An 1–2)')}</span>
              <input
                type="number"
                min={0}
                value={input.expectedEmployees}
                onChange={(e) => setInput((p) => ({ ...p, expectedEmployees: Math.max(0, Number(e.target.value) || 0) }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono tabular-nums text-[#102440]"
              />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold text-[#102440]">{tr('Target Market Scope', 'Portée du marché cible')}</span>
              <select
                value={input.targetMarket}
                onChange={(e) =>
                  setInput((p) => ({ ...p, targetMarket: e.target.value as InvestmentAssessmentInput['targetMarket'] }))
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-[#102440]"
              >
                <option value="Domestic destination market">{tr('Domestic destination market', 'Marché domestique de destination')}</option>
                <option value="Regional bloc (EU / North America)">{tr('Regional bloc (EU / North America)', 'Bloc régional (UE / Amérique du Nord)')}</option>
                <option value="Global export hub">{tr('Global export hub', 'Plateforme d’exportation mondiale')}</option>
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold text-[#102440]">{tr('Required Infrastructure', 'Infrastructure requise')}</span>
              <select
                value={input.requiredInfrastructure}
                onChange={(e) =>
                  setInput((p) => ({
                    ...p,
                    requiredInfrastructure: e.target.value as InvestmentAssessmentInput['requiredInfrastructure'],
                  }))
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-[#102440]"
              >
                <option value="Standard office & digital">{tr('Standard office & digital', 'Bureaux standard & numérique')}</option>
                <option value="Industrial / manufacturing site">{tr('Industrial / manufacturing site', 'Site industriel / de production')}</option>
                <option value="R&D / laboratory facility">{tr('R&D / laboratory facility', 'Centre R&D / laboratoire')}</option>
                <option value="Port & logistics hub">{tr('Port & logistics hub', 'Hub portuaire & logistique')}</option>
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold text-[#102440]">{tr('Desired Timeline', 'Horizon souhaité')}</span>
              <select
                value={input.timeline}
                onChange={(e) => setInput((p) => ({ ...p, timeline: e.target.value as InvestmentAssessmentInput['timeline'] }))}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-[#102440]"
              >
                <option value="Immediate (0–6 months)">{tr('Immediate (0–6 months)', 'Immédiat (0–6 mois)')}</option>
                <option value="Medium-term (6–18 months)">{tr('Medium-term (6–18 months)', 'Moyen terme (6–18 mois)')}</option>
                <option value="Long-term (18+ months)">{tr('Long-term (18+ months)', 'Long terme (18+ mois)')}</option>
              </select>
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold text-[#102440]">{tr('Preferred Geographical Region', 'Zone géographique préférée')}</span>
              <select
                value={input.preferredRegion}
                onChange={(e) =>
                  setInput((p) => ({ ...p, preferredRegion: e.target.value as InvestmentAssessmentInput['preferredRegion'] }))
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-[#102440]"
              >
                <option value="Any">{tr('Any (evaluate all 12 countries equally)', 'Toutes (évaluer les 12 pays à égalité)')}</option>
                <option value="Western Europe">{tr('Western Europe (CH, FR, NL, BE, LU)', 'Europe de l’Ouest (CH, FR, NL, BE, LU)')}</option>
                <option value="Northern Europe">{tr('Northern Europe (IE, DK)', 'Europe du Nord (IE, DK)')}</option>
                <option value="Central Europe">{tr('Central Europe (PL, CZ)', 'Europe centrale (PL, CZ)')}</option>
                <option value="Southern Europe">{tr('Southern Europe (MT)', 'Europe du Sud (MT)')}</option>
                <option value="North America">{tr('North America (US, CA)', 'Amérique du Nord (US, CA)')}</option>
              </select>
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1.5">
                <span className="font-semibold text-[#102440] block truncate">{tr('Cost Focus', 'Coûts')}</span>
                <select
                  value={input.operatingCostImportance}
                  onChange={(e) => setInput((p) => ({ ...p, operatingCostImportance: e.target.value as 'Low' | 'Medium' | 'High' }))}
                  className="w-full px-2 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                >
                  <option value="Low">{tr('Low', 'Faible')}</option>
                  <option value="Medium">{tr('Medium', 'Moyen')}</option>
                  <option value="High">{tr('High', 'Élevé')}</option>
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="font-semibold text-[#102440] block truncate">{tr('Incentives', 'Incitations')}</span>
                <select
                  value={input.taxIncentiveImportance}
                  onChange={(e) => setInput((p) => ({ ...p, taxIncentiveImportance: e.target.value as 'Low' | 'Medium' | 'High' }))}
                  className="w-full px-2 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                >
                  <option value="Low">{tr('Low', 'Faible')}</option>
                  <option value="Medium">{tr('Medium', 'Moyen')}</option>
                  <option value="High">{tr('High', 'Élevé')}</option>
                </select>
              </label>
              <label className="space-y-1.5">
                <span className="font-semibold text-[#102440] block truncate">{tr('Workforce', 'Talents')}</span>
                <select
                  value={input.workforceImportance}
                  onChange={(e) => setInput((p) => ({ ...p, workforceImportance: e.target.value as 'Low' | 'Medium' | 'High' }))}
                  className="w-full px-2 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                >
                  <option value="Low">{tr('Low', 'Faible')}</option>
                  <option value="Medium">{tr('Medium', 'Moyen')}</option>
                  <option value="High">{tr('High', 'Élevé')}</option>
                </select>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{tr('Back', 'Retour')}</span>
            </button>
            <button
              type="button"
              onClick={() => setStep(5)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B]"
            >
              <span>{tr('View Country Recommendations (12 Countries)', 'Voir les recommandations (12 pays)')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 5 — RANKED COUNTRY CARDS WITH CONFIGURABLE WEIGHTS & EXPLANATIONS */}
      {step === 5 && (
        <div className="space-y-5">
          {/* Summary + Configurable Scoring Weights Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#102440]">
                  {tr(
                    `Step 5 — Destination Suitability Results (${selectedIndustry.name})`,
                    `Étape 5 — Pertinence des destinations (${selectedIndustry.name})`
                  )}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {tr(
                    'Transparently scored across all 12 destination countries using your configurable criteria weights. Select up to 4 countries to compare side by side.',
                    'Évaluation transparente des 12 pays selon vos pondérations configurables. Sélectionnez jusqu’à 4 pays à comparer côte à côte.'
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowWeightsEditor((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#102440] border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#A48449]" />
                  <span>{showWeightsEditor ? tr('Hide Scoring Weights', 'Masquer les pondérations') : tr('Configure Scoring Weights', 'Configurer les pondérations')}</span>
                </button>
                <Link
                  to={`/expansion/compare?countries=${selectedCompareCodes.join(',')}&industry=${input.industryId}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B]"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>{tr(`Compare Selected (${selectedCompareCodes.length})`, `Comparer (${selectedCompareCodes.length})`)}</span>
                </Link>
              </div>
            </div>

            {/* Active Weights Summary Line */}
            <div className="text-[11px] text-slate-600 border-t border-slate-100 pt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono tabular-nums">
              <span>{tr('Industry Ecosystem:', 'Écosystème sectoriel :')} <strong>{normalizedWeights.industryEcosystemPct}%</strong></span>
              <span>{tr('Market Potential:', 'Potentiel marché :')} <strong>{normalizedWeights.marketPotentialPct}%</strong></span>
              <span>{tr('Tax & Incentives:', 'Fiscalité & Incitations :')} <strong>{normalizedWeights.taxationAndIncentivesPct}%</strong></span>
              <span>{tr('Operating Costs:', 'Coûts opérationnels :')} <strong>{normalizedWeights.operatingCostsPct}%</strong></span>
              <span>{tr('Regulatory Access:', 'Accès réglementaire :')} <strong>{normalizedWeights.regulatoryAccessibilityPct}%</strong></span>
              <span>{tr('Infrastructure:', 'Infrastructure :')} <strong>{normalizedWeights.infrastructurePct}%</strong></span>
            </div>

            {showWeightsEditor && (
              <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold text-[#102440]">
                    {tr('Custom Criteria Weights (automatically normalised to 100%)', 'Pondérations personnalisées (normalisées automatiquement à 100 %)')}
                  </div>
                  <button
                    type="button"
                    onClick={() => setWeights(DEFAULT_SCORING_WEIGHTS)}
                    className="text-xs font-medium text-[#A48449] hover:underline"
                  >
                    {tr('Reset to default (25/20/15/15/15/10)', 'Réinitialiser (25/20/15/15/15/10)')}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  {(
                    [
                      ['industryEcosystemPct', tr('Industry Ecosystem', 'Écosystème sectoriel')],
                      ['marketPotentialPct', tr('Market Potential', 'Potentiel de marché')],
                      ['taxationAndIncentivesPct', tr('Taxation & Incentives', 'Fiscalité & Incitations')],
                      ['operatingCostsPct', tr('Operating Costs', 'Coûts opérationnels')],
                      ['regulatoryAccessibilityPct', tr('Regulatory Accessibility', 'Accès réglementaire')],
                      ['infrastructurePct', tr('Infrastructure', 'Infrastructure')],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="space-y-1 bg-white p-3 rounded-lg border border-slate-200">
                      <div className="flex justify-between font-medium text-[#102440]">
                        <span>{label}</span>
                        <span className="font-mono tabular-nums">
                          {weights[key]} ({tr('norm:', 'norm. :')} {normalizedWeights[key]}%)
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={50}
                        value={weights[key]}
                        onChange={(e) => setWeights((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
                        className="w-full accent-[#102440]"
                      />
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Country Cards Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {scoredCountries.map((res) => {
              const country = catalog.countries.find((c) => c.code === res.countryCode)!;
              const isSelectedCompare = selectedCompareCodes.includes(res.countryCode);
              const matchedIncentives = catalog.incentives.filter(
                (i) =>
                  i.countryCode === res.countryCode &&
                  (i.eligibleIndustries === 'all' || i.eligibleIndustries.includes(input.industryId))
              );

              return (
                <div
                  key={res.countryCode}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-4">
                    {/* Header row */}
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <CountryFlag code={country.code} className="w-10 h-7 rounded border border-slate-200 shrink-0" />
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-[#A48449]">#{res.rank}</span>
                            <h3 className="font-display text-lg font-bold text-[#102440]">{country.name}</h3>
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {country.regionGroup} · {tr('Capital:', 'Capitale :')} {country.capital} · {tr('Local currency:', 'Devise locale :')} {country.localCurrencyCode}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[11px] text-slate-500">{tr('Illustrative Suitability', 'Adéquation indicative')}</div>
                        <div className="font-mono tabular-nums text-2xl font-bold text-[#102440]">
                          {res.suitabilityScore}
                          <span className="text-xs font-normal text-slate-400">/100</span>
                        </div>
                      </div>
                    </div>

                    {/* Economic overview & Score explanation */}
                    <p className="text-xs text-slate-700 leading-relaxed">{country.economicOverview}</p>

                    <div className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200 space-y-2">
                      <div className="text-[11px] font-semibold text-[#102440]">{tr('Why this score', 'Explication du score')}</div>
                      <p className="text-xs text-slate-600 leading-relaxed">{res.explanationSummary}</p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums pt-1 border-t border-slate-200/70">
                        {res.criteriaBreakdown.map((c) => (
                          <div key={c.key} className="text-slate-600 truncate" title={c.rationale}>
                            {c.label.split(' ')[0]}: <strong className="text-[#102440]">{c.score0to100 ?? tr('N/A', 'N/D')}</strong> ({c.weightPct}%)
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Advantages, Regulations & Incentives */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <div className="font-semibold text-[#102440] mb-1">{tr('Key Advantages', 'Atouts clés')}</div>
                        <ul className="space-y-1 text-slate-600 list-disc pl-4">
                          {country.keyAdvantages.slice(0, 2).map((adv, i) => (
                            <li key={i}>{adv}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="font-semibold text-[#102440] mb-1">{tr('Regulatory & Incentives', 'Réglementation & Incitations')}</div>
                        <p className="text-slate-600 leading-relaxed">{country.regulatoryConsiderations[0]}</p>
                        <p className="mt-1 text-[11px] text-slate-500">
                          {tr(`Candidate programmes (${matchedIncentives.length}):`, `Programmes identifiés (${matchedIncentives.length}) :`)}{' '}
                          <strong className="text-[#102440]">
                            {matchedIncentives[0]?.programmeName || tr('See Incentives Guide', 'Voir le guide des aides')}
                          </strong>
                        </p>
                      </div>
                    </div>

                    {/* Official Source & Verification */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px]">
                      <VerificationLabel status={country.verificationStatus} date={country.lastVerificationDate} />
                      <a
                        href={country.officialInvestmentPortalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#102440] font-medium hover:underline"
                      >
                        <span>{country.officialInvestmentPortalName}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
                    <label className="inline-flex items-center gap-2 text-xs font-medium text-[#102440] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isSelectedCompare}
                        onChange={() => toggleCompareCode(res.countryCode)}
                        className="rounded border-slate-300 text-[#102440]"
                      />
                      <span>{tr('Select to compare', 'Sélectionner pour comparer')}</span>
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/expansion/guides?country=${country.code}&industry=${input.industryId}`}
                        className="px-3 py-1.5 text-xs font-medium text-[#102440] border border-slate-300 rounded-lg hover:bg-slate-50"
                      >
                        {tr('Open Country Guide', 'Ouvrir le guide pays')}
                      </Link>
                      <button
                        type="button"
                        disabled={savingProjectCode === country.code}
                        onClick={() => handleSaveAsProject(country.code)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] disabled:opacity-60"
                      >
                        <FolderPlus className="w-3.5 h-3.5" />
                        <span>{savingProjectCode === country.code ? tr('Saving...', 'Enregistrement...') : tr('Save as Project', 'Enregistrer le projet')}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </ExpansionShell>
  );
};
