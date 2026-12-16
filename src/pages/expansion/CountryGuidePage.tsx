import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  CheckSquare,
  ExternalLink,
  FileCheck2,
  Globe,
  Landmark,
  MapPin,
  Scale,
  Square,
  Users,
} from 'lucide-react';
import { CountryFlag } from '../../components/expansion/CountryFlag.tsx';
import {
  ExpansionShell,
  VerificationLabel,
  useExpansionCatalog,
} from '../../components/expansion/ExpansionShell.tsx';
import {
  IncentivesAndEligibilitySection,
  InvestmentCostEstimatorWidget,
  TaxEstimatorWidget,
} from '../../components/expansion/TaxAndCostCalculators.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { getCountryIndustryProfile } from '../../data/expansionCountriesAndIndustries.ts';
import {
  TAX_CATEGORY_META,
  getFormationStepsForCountryAndStructure,
  getSectorRegulationsFor,
  getTaxRulesForCountry,
} from '../../data/expansionRulesTaxesAndDirectories.ts';
import { generateCountryDocumentChecklist } from '../../services/expansionEngine.ts';
import type {
  CostEstimatorSnapshot,
  DestinationCountryCode,
  ExpansionIndustryId,
} from '../../types/expansion.ts';

export type GuideSectionId =
  | 'overview'
  | 'industry'
  | 'laws'
  | 'formation'
  | 'documents'
  | 'taxation'
  | 'incentives'
  | 'banks'
  | 'contacts';

const DOC_CATEGORY_LABELS_FR: Record<string, string> = {
  'Company Documents': 'Documents de l’entreprise',
  'Identity Documents': 'Pièces d’identité',
  'Business Documents': 'Documents d’activité',
  'Foreign Company Documents': 'Documents de la société mère étrangère',
};

const DOC_LEVEL_LABELS_FR: Record<string, string> = {
  mandatory: 'Obligatoire',
  conditional: 'Conditionnel',
  optional: 'Optionnel',
};

export const CountryGuidePage: React.FC<{ defaultSection?: GuideSectionId }> = ({
  defaultSection = 'overview',
}) => {
  const { lang, tr } = useLanguage();
  const { workspace, apiRequest, toast } = useWorkspace();
  const { catalog } = useExpansionCatalog();
  const [searchParams, setSearchParams] = useSearchParams();

  const sectionTabs: { id: GuideSectionId; label: string }[] = [
    { id: 'overview', label: tr('A. Country Overview', 'A. Aperçu du pays') },
    { id: 'industry', label: tr('B. Industry Intelligence', 'B. Intelligence sectorielle') },
    { id: 'laws', label: tr('C. Investment Laws', 'C. Lois d’investissement') },
    { id: 'formation', label: tr('D. Company Formation', 'D. Création d’entreprise') },
    { id: 'documents', label: tr('E. Document Checklist', 'E. Liste des documents') },
    { id: 'taxation', label: tr('F. Taxation & Estimator', 'F. Fiscalité & Simulateur') },
    { id: 'incentives', label: tr('G. Incentives & Costs', 'G. Aides & Coûts') },
    { id: 'banks', label: tr('H. Banks', 'H. Banques') },
    { id: 'contacts', label: tr('I. Contacts & Agencies', 'I. Contacts & Agences') },
  ];

  const paramCountry = (searchParams.get('country') || 'CH').toUpperCase() as DestinationCountryCode;
  const paramIndustry = (searchParams.get('industry') || 'healthcare') as ExpansionIndustryId;
  const paramSection = (searchParams.get('section') as GuideSectionId) || defaultSection;

  const [countryCode, setCountryCode] = useState<DestinationCountryCode>(
    catalog.countries.some((c) => c.code === paramCountry) ? paramCountry : 'CH'
  );
  const [industryId, setIndustryId] = useState<ExpansionIndustryId>(
    catalog.industries.some((i) => i.id === paramIndustry) ? paramIndustry : 'healthcare'
  );
  const [activeSection, setActiveSection] = useState<GuideSectionId>(paramSection);

  useEffect(() => {
    setActiveSection(paramSection);
  }, [paramSection]);

  const country = useMemo(
    () => catalog.countries.find((c) => c.code === countryCode) || catalog.countries[0],
    [catalog.countries, countryCode]
  );
  const industry = useMemo(
    () => catalog.industries.find((i) => i.id === industryId) || catalog.industries[0],
    [catalog.industries, industryId]
  );

  const [legalStructureId, setLegalStructureId] = useState<string>(country.legalStructures[0]?.id || '');
  useEffect(() => {
    if (!country.legalStructures.some((s) => s.id === legalStructureId)) {
      setLegalStructureId(country.legalStructures[0]?.id || '');
    }
  }, [country, legalStructureId]);

  const [ownershipOrigin, setOwnershipOrigin] = useState<'domestic' | 'foreign_parent'>('foreign_parent');
  const [isRegulatedActivity, setIsRegulatedActivity] = useState<boolean>(industry.commonlyRegulated);
  useEffect(() => {
    setIsRegulatedActivity(industry.commonlyRegulated);
  }, [industry]);

  // Project link for persisting interactive checklist progress
  const projects = workspace?.investmentProjects ?? [];
  const matchingProject = projects.find((p) => p.destinationCountryCode === countryCode) || projects[0];
  const [localCompletedSteps, setLocalCompletedSteps] = useState<string[]>([]);
  const [localCheckedDocs, setLocalCheckedDocs] = useState<string[]>([]);

  const completedStepsSet = useMemo(
    () => new Set(matchingProject ? matchingProject.completedFormationStepIds : localCompletedSteps),
    [localCompletedSteps, matchingProject]
  );
  const checkedDocsSet = useMemo(
    () => new Set(matchingProject ? matchingProject.checkedDocumentIds : localCheckedDocs),
    [localCheckedDocs, matchingProject]
  );

  const updateSelectionParams = (nextCountry: DestinationCountryCode, nextIndustry: ExpansionIndustryId, nextSection: GuideSectionId) => {
    setCountryCode(nextCountry);
    setIndustryId(nextIndustry);
    setActiveSection(nextSection);
    setSearchParams({ country: nextCountry, industry: nextIndustry, section: nextSection });
  };

  const regions = useMemo(
    () => catalog.regions.filter((r) => r.countryCode === country.code),
    [catalog.regions, country.code]
  );
  const countryIndustry = useMemo(
    () => getCountryIndustryProfile(country.code, industry.id),
    [country.code, industry.id]
  );
  const generalRules = useMemo(
    () => catalog.rules.filter((r) => r.countryCode === country.code),
    [catalog.rules, country.code]
  );
  const sectorRegulations = useMemo(
    () => getSectorRegulationsFor(country.code, industry.id),
    [country.code, industry.id]
  );
  const formationSteps = useMemo(
    () => getFormationStepsForCountryAndStructure(country.code, legalStructureId),
    [country.code, legalStructureId]
  );
  const documentChecklist = useMemo(
    () =>
      generateCountryDocumentChecklist({
        countryCode: country.code,
        legalStructureId,
        industryId: industry.id,
        ownershipOrigin,
        isRegulatedActivity,
      }),
    [country.code, industry.id, isRegulatedActivity, legalStructureId, ownershipOrigin]
  );
  const taxRules = useMemo(() => getTaxRulesForCountry(country.code), [country.code]);
  const countryIncentives = useMemo(
    () => catalog.incentives.filter((inc) => inc.countryCode === country.code),
    [catalog.incentives, country.code]
  );
  const countryBanks = useMemo(
    () => catalog.banks.filter((b) => b.countryCode === country.code),
    [catalog.banks, country.code]
  );
  const countryContacts = useMemo(
    () => catalog.contacts.filter((c) => c.countryCode === country.code),
    [catalog.contacts, country.code]
  );

  const toggleFormationStep = async (stepId: string) => {
    const next = completedStepsSet.has(stepId)
      ? Array.from(completedStepsSet).filter((id) => id !== stepId)
      : [...Array.from(completedStepsSet), stepId];

    if (matchingProject) {
      await apiRequest(`/api/expansion/projects/${matchingProject.id}`, {
        method: 'PUT',
        body: JSON.stringify({ completedFormationStepIds: next }),
      });
    } else {
      setLocalCompletedSteps(next);
    }
  };

  const toggleDocumentCheck = async (docId: string) => {
    const next = checkedDocsSet.has(docId)
      ? Array.from(checkedDocsSet).filter((id) => id !== docId)
      : [...Array.from(checkedDocsSet), docId];

    if (matchingProject) {
      await apiRequest(`/api/expansion/projects/${matchingProject.id}`, {
        method: 'PUT',
        body: JSON.stringify({ checkedDocumentIds: next }),
      });
    } else {
      setLocalCheckedDocs(next);
    }
  };

  const handleSaveCostEstimate = async (snapshot: CostEstimatorSnapshot) => {
    if (!matchingProject) {
      toast(
        tr(
          'Create or sign in to a Business Investment Project to persist cost snapshots.',
          'Créez ou connectez-vous à un projet d’implantation Entreprise pour sauvegarder l’estimation des coûts.'
        ),
        'info'
      );
      return;
    }
    await apiRequest(`/api/expansion/projects/${matchingProject.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        costEstimateSnapshot: snapshot,
        currency: snapshot.currency,
        budgetAmount: snapshot.budgetAmount,
      }),
    });
    toast(
      tr(
        `Cost estimate saved to "${matchingProject.title}".`,
        `Estimation des coûts enregistrée dans « ${matchingProject.title} ».`
      ),
      'success'
    );
  };

  return (
    <ExpansionShell
      title={`${country.name} — ${industry.name} ${tr('Investment Guide', 'Guide d’implantation')}`}
      subtitle={tr(
        `Dynamic country & sector guide combining ${country.name} legal, tax, formation, banking, and support institutions with ${industry.name.toLowerCase()} intelligence.`,
        `Guide dynamique pays et secteur combinant le cadre juridique, fiscal, création d’entreprise, banques et organismes d’appui de ${country.name} avec l’analyse sectorielle ${industry.name.toLowerCase()}.`
      )}
      countryCode={country.code}
      industryId={industry.id}
      actions={
        <Link
          to={`/expansion/compare?countries=${country.code},FR,IE&industry=${industry.id}`}
          className="px-3.5 py-2 text-xs font-medium text-[#102440] bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
        >
          {tr(`Compare ${country.name}`, `Comparer ${country.name}`)}
        </Link>
      }
    >
      {/* Dynamic Country & Industry Context Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <CountryFlag code={country.code} className="w-10 h-7 rounded border border-slate-200" />
          <div>
            <div className="text-sm font-bold text-[#102440]">{country.name} × {industry.name}</div>
            <div className="text-[11px] text-slate-500">
              {tr('Capital:', 'Capitale :')} {country.capital} · {tr('Local currency:', 'Devise locale :')} {country.localCurrencyCode} ·{' '}
              <VerificationLabel status={country.verificationStatus} date={country.lastVerificationDate} />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-2">
            <span className="font-semibold text-[#102440]">{tr('Country:', 'Pays :')}</span>
            <select
              value={country.code}
              onChange={(e) => updateSelectionParams(e.target.value as DestinationCountryCode, industry.id, activeSection)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white text-[#102440] font-medium"
            >
              {catalog.countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="font-semibold text-[#102440]">{tr('Industry:', 'Secteur :')}</span>
            <select
              value={industry.id}
              onChange={(e) => updateSelectionParams(country.code, e.target.value as ExpansionIndustryId, activeSection)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white text-[#102440] font-medium"
            >
              {catalog.industries.map((ind) => (
                <option key={ind.id} value={ind.id}>
                  {ind.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* 9-Section Navigation Tabs */}
      <div className="border-b border-slate-200 flex overflow-x-auto gap-5">
        {sectionTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => updateSelectionParams(country.code, industry.id, t.id)}
            className={`pb-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
              activeSection === t.id
                ? 'border-[#102440] text-[#102440]'
                : 'border-transparent text-slate-500 hover:text-[#102440]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* SECTION A — COUNTRY OVERVIEW */}
      {activeSection === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[country.populationMetric, country.gdpMetric, country.gdpGrowthMetric].map((m) => (
              <div key={m.label} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                <div className="text-xs font-medium text-slate-500">{m.label}</div>
                <div className="text-sm font-bold text-[#102440]">{m.value}</div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                  <VerificationLabel status={m.verificationStatus} date={m.referenceDate} />
                  <a href={m.sourceUrl} target="_blank" rel="noreferrer" className="text-[#102440] hover:underline inline-flex items-center gap-1">
                    <span>{m.sourceName.split('(')[0].trim()}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-xs">
              <h2 className="font-display text-base font-semibold text-[#102440]">
                {tr('Macro Profile & Market Access', 'Profil macroéconomique & Accès aux marchés')}
              </h2>
              <div className="grid grid-cols-2 gap-3 bg-[#F6F8FB] p-3.5 rounded-lg border border-slate-200">
                <div><span className="text-slate-500">{tr('Capital:', 'Capitale :')}</span> <strong className="text-[#102440]">{country.capital}</strong></div>
                <div><span className="text-slate-500">{tr('Local Currency:', 'Devise locale :')}</span> <strong className="text-[#102440]">{country.localCurrencyCode}</strong></div>
                <div className="col-span-2"><span className="text-slate-500">{tr('Official Languages:', 'Langues officielles :')}</span> <strong className="text-[#102440]">{country.officialLanguages.join(', ')}</strong></div>
              </div>
              <div className="space-y-2.5 text-slate-700 leading-relaxed">
                <p><strong className="text-[#102440]">{tr('Economic Overview:', 'Vue économique :')}</strong> {country.economicOverview}</p>
                <p><strong className="text-[#102440]">{tr('International Trade:', 'Commerce international :')}</strong> {country.internationalTradeSummary}</p>
                <p><strong className="text-[#102440]">{tr('Access to International Markets:', 'Accès aux marchés internationaux :')}</strong> {country.marketAccessSummary}</p>
                <p><strong className="text-[#102440]">{tr('Infrastructure:', 'Infrastructures :')}</strong> {country.infrastructureSummary}</p>
                <p><strong className="text-[#102440]">{tr('Business Environment:', 'Environnement des affaires :')}</strong> {country.businessEnvironmentSummary}</p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-xs">
              <h2 className="font-display text-base font-semibold text-[#102440] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#A48449]" />
                <span>{tr('Main Business Cities & Regions', 'Principaux pôles & régions économiques')}</span>
              </h2>
              <div className="divide-y divide-slate-100">
                {regions.map((r) => (
                  <div key={r.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#102440]">{r.name}</span>
                      <span className="text-[11px] text-[#A48449] font-medium">{r.regionType}</span>
                    </div>
                    <p className="mt-1 text-slate-600 leading-relaxed">{r.summary}</p>
                  </div>
                ))}
              </div>
              <div className="pt-3 border-t border-slate-200 flex flex-wrap gap-4">
                <a href={country.officialInvestmentPortalUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#102440] hover:underline">
                  <span>{country.officialInvestmentPortalName}</span><ExternalLink className="w-3 h-3" />
                </a>
                <a href={country.registryAuthorityUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#102440] hover:underline">
                  <span>{country.registryAuthorityName}</span><ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION B — CORE INDUSTRIES & INDUSTRY INTELLIGENCE */}
      {activeSection === 'industry' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#102440]">
                  {country.name}: {industry.name} {tr('Intelligence', '— Analyse sectorielle')}
                </h2>
                <VerificationLabel status={countryIndustry.verificationStatus} date={countryIndustry.lastVerificationDate} />
              </div>
              <div className="text-right">
                <div className="text-[11px] text-slate-500">{tr('Ecosystem Strength Index', 'Indice de vitalité de l’écosystème')}</div>
                <div className="font-mono tabular-nums text-2xl font-bold text-[#102440]">
                  {countryIndustry.ecosystemStrengthScore}/100
                </div>
              </div>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{countryIndustry.industryOverview}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-lg bg-[#F6F8FB] border border-slate-200 space-y-1">
                <div className="font-semibold text-[#102440]">{tr('Verified Market Size', 'Taille de marché vérifiée')}</div>
                <div className="text-slate-700">{countryIndustry.marketSizeLabel}</div>
                <VerificationLabel status={countryIndustry.marketSizeStatus} />
              </div>
              <div className="p-4 rounded-lg bg-[#F6F8FB] border border-slate-200 space-y-1">
                <div className="font-semibold text-[#102440]">{tr('Verified Market Growth', 'Croissance du marché vérifiée')}</div>
                <div className="text-slate-700">{countryIndustry.marketGrowthLabel}</div>
                <VerificationLabel status={countryIndustry.marketGrowthStatus} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
              <h3 className="font-display text-sm font-semibold text-[#102440]">{tr('Active Sub-Sectors & Clusters', 'Sous-secteurs & Pôles actifs')}</h3>
              <ul className="list-disc pl-4 space-y-1 text-slate-700">
                {countryIndustry.activeSubSectors.map((s) => <li key={s}>{s}</li>)}
              </ul>
              <div className="pt-2 border-t border-slate-100">
                <div className="font-semibold text-[#102440] mb-1">{tr('Major Clusters & Locations', 'Principaux clusters & implantations')}</div>
                <p className="text-slate-600">{countryIndustry.majorClusters.join(' · ')}</p>
                <p className="mt-1 text-slate-500">{tr('Cities:', 'Villes :')} {countryIndustry.relevantBusinessLocations.join(', ')}</p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
              <h3 className="font-display text-sm font-semibold text-[#102440]">{tr('Trends, Opportunities & Challenges', 'Tendances, Opportunités & Défis')}</h3>
              <div>
                <div className="font-semibold text-[#102440]">{tr('Key Trends', 'Tendances clés')}</div>
                <ul className="list-disc pl-4 mt-1 space-y-1 text-slate-600">
                  {countryIndustry.trends.map((t, i) => <li key={i}>{t}</li>)}
                </ul>
              </div>
              <div>
                <div className="font-semibold text-emerald-800">{tr('Market Opportunities', 'Opportunités de marché')}</div>
                <ul className="list-disc pl-4 mt-1 space-y-1 text-slate-600">
                  {countryIndustry.marketOpportunities.map((o, i) => <li key={i}>{o}</li>)}
                </ul>
              </div>
              <div>
                <div className="font-semibold text-amber-800">{tr('Industry Challenges', 'Défis du secteur')}</div>
                <ul className="list-disc pl-4 mt-1 space-y-1 text-slate-600">
                  {countryIndustry.industryChallenges.map((c, i) => <li key={i}>{c}</li>)}
                </ul>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="font-display text-sm font-semibold text-[#102440]">{tr('Workforce & Industry Organisations', 'Main-d’œuvre & Organisations sectorielles')}</h3>
              <p className="text-slate-600 leading-relaxed">{countryIndustry.workforceAvailability}</p>
              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <div className="font-semibold text-[#102440]">{tr('Key Institutions', 'Institutions clés')}</div>
                {countryIndustry.majorOrganisations.map((org) => (
                  <a
                    key={org.name}
                    href={org.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between p-2 rounded border border-slate-200 hover:bg-slate-50 text-[#102440] font-medium"
                  >
                    <span>{org.name}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION C — INVESTMENT LAWS & BUSINESS REGULATIONS */}
      {activeSection === 'laws' && (
        <div className="space-y-5">
          <div className="p-4 rounded-xl bg-[#F6EFE2] border border-amber-300 text-xs text-[#102440] flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#A48449] shrink-0 mt-0.5" />
            <div>
              <strong>{tr('Corporate Registration vs. Operating Authorisation:', 'Immatriculation juridique vs Autorisation d’exploitation :')}</strong>{' '}
              {tr(
                `Incorporating a legal entity with ${country.registryAuthorityName} creates legal personality only. Regulated sectors (including ${industry.name}) require separate prior operating licences before commencing regulated commercial activity.`,
                `L’immatriculation d’une entité auprès de ${country.registryAuthorityName} ne confère que la personnalité juridique. Les secteurs réglementés (dont ${industry.name}) exigent des agréments préalables distincts avant toute exploitation commerciale.`
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* General Investment Rules */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#102440] flex items-center gap-2">
                <Scale className="w-4 h-4 text-[#A48449]" />
                <span>{tr(`General Investment & FDI Rules — ${country.name}`, `Règles générales d’investissement & IDE — ${country.name}`)}</span>
              </h2>
              <div className="space-y-4 divide-y divide-slate-100 text-xs">
                {generalRules.map((rule) => (
                  <div key={rule.id} className="pt-4 first:pt-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#A48449]">{rule.category}</span>
                      <VerificationLabel status={rule.verificationStatus} date={rule.lastVerificationDate} />
                    </div>
                    <div className="text-sm font-bold text-[#102440]">{rule.regulationName}</div>
                    <p className="text-slate-700 leading-relaxed">{rule.explanation}</p>
                    <div className="text-slate-600"><strong>{tr('Applies to:', 'Champ d’application :')}</strong> {rule.appliesTo}</div>
                    <div className="text-slate-500"><strong>{tr('Legal ref:', 'Réf. juridique :')}</strong> {rule.legalReference} · <strong>{tr('Authority:', 'Autorité :')}</strong> {rule.responsibleAuthority}</div>
                    <a href={rule.officialSourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-[#102440] hover:underline">
                      <span>{tr('Official Authority Source', 'Source officielle')}</span><ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ))}
              </div>
            </div>

            {/* Sector-Specific Authorisations */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#102440]">
                {tr(`Sector-Specific Regulations (${industry.name})`, `Réglementations sectorielles (${industry.name})`)}
              </h2>
              <div className="space-y-4 divide-y divide-slate-100 text-xs">
                {sectorRegulations.map((sr) => (
                  <div key={sr.id} className="pt-4 first:pt-0 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#102440]">{sr.authorisationType}</span>
                      <VerificationLabel status={sr.verificationStatus} date={sr.lastVerificationDate} />
                    </div>
                    <div className="text-sm font-bold text-[#102440]">{sr.regulationName}</div>
                    <p className="text-slate-700 leading-relaxed">{sr.explanation}</p>
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                      {sr.registrationDoesNotAuthoriseOperationNote}
                    </div>
                    <div className="text-slate-600"><strong>{tr('Applies to:', 'Champ d’application :')}</strong> {sr.appliesTo}</div>
                    <div className="text-slate-500"><strong>{tr('Legal ref:', 'Réf. juridique :')}</strong> {sr.legalReference} · <strong>{tr('Authority:', 'Autorité :')}</strong> {sr.responsibleAuthority}</div>
                    <a href={sr.officialSourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-[#102440] hover:underline">
                      <span>{tr('Official Regulator Source', 'Source du régulateur')}</span><ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION D — COMPANY FORMATION STEP-BY-STEP */}
      {activeSection === 'formation' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#102440]">
                {tr(`Step-by-Step Company Formation — ${country.name}`, `Création d’entreprise étape par étape — ${country.name}`)}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {tr(
                  'Procedures, notary/registry steps, statutory fees, and timelines adapt dynamically to the selected country and legal structure.',
                  'Les formalités, étapes notariales/registre, frais légaux et délais s’adaptent dynamiquement au pays et à la forme juridique sélectionnés.'
                )}
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-[#102440]">{tr('Legal Structure:', 'Forme juridique :')}</span>
              <select
                value={legalStructureId}
                onChange={(e) => setLegalStructureId(e.target.value)}
                className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white text-[#102440] font-medium"
              >
                {country.legalStructures.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.localLabel} — {s.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-3">
            {formationSteps.map((st) => {
              const checked = completedStepsSet.has(st.id);
              return (
                <div key={st.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4 text-xs">
                  <div className="flex items-start gap-3 flex-1">
                    <button
                      type="button"
                      onClick={() => toggleFormationStep(st.id)}
                      className="mt-0.5 text-[#102440] shrink-0"
                      aria-label={tr(`Mark step ${st.stepOrder} complete`, `Marquer l’étape ${st.stepOrder} comme terminée`)}
                    >
                      {checked ? <CheckSquare className="w-5 h-5 text-emerald-700" /> : <Square className="w-5 h-5 text-slate-400" />}
                    </button>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-[#A48449]">{tr(`Step ${st.stepOrder}`, `Étape ${st.stepOrder}`)}</span>
                        <h3 className={`text-sm font-bold ${checked ? 'line-through text-slate-400' : 'text-[#102440]'}`}>
                          {st.title}
                        </h3>
                      </div>
                      <p className="text-slate-700 leading-relaxed">{st.whatToDo}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 pt-1 text-slate-600">
                        <div><strong>{tr('Required documents:', 'Documents requis :')}</strong> {st.requiredDocuments.join(', ')}</div>
                        <div><strong>{tr('Where to submit:', 'Lieu de dépôt :')}</strong> {st.whereToSubmit}</div>
                        <div><strong>{tr('Authority:', 'Autorité :')}</strong> {st.governmentAuthority}</div>
                        <div><strong>{tr('Procedure mode:', 'Modalité :')}</strong> {st.procedureMode} · <strong>{tr('Timeline:', 'Délai :')}</strong> {st.estimatedProcessingTime}</div>
                        <div className="sm:col-span-2">
                          <strong>{tr('Fees:', 'Frais :')}</strong> {st.officialFeeLabel}{' '}
                          <span className={st.feeIsOfficialStatutory ? 'text-emerald-700 font-medium' : 'text-amber-700'}>
                            ({st.feeIsOfficialStatutory ? tr('Official tariff ref', 'Tarif officiel') : tr('Market / notary estimate', 'Estimation marché / notaire')})
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <a
                      href={st.officialWebsiteUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 rounded-lg text-[#102440] font-medium hover:bg-slate-50"
                    >
                      <span>{tr('Official Portal', 'Portail officiel')}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <VerificationLabel status={st.verificationStatus} date={st.lastVerificationDate} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION E — COUNTRY-ADAPTED DOCUMENT CHECKLIST */}
      {activeSection === 'documents' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-[#102440] flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-[#A48449]" />
                  <span>{tr(`Country-Adapted Document Requirements — ${country.name}`, `Exigences documentaires adaptées — ${country.name}`)}</span>
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {tr(
                    'Configure ownership origin, legal structure, and regulated status to mark mandatory, conditional, and optional documents accurately.',
                    'Paramétrez l’origine de l’actionnariat, la forme juridique et le statut réglementé pour qualifier les pièces obligatoires, conditionnelles ou optionnelles.'
                  )}
                </p>
              </div>
              <Link
                to="/documents"
                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] shrink-0"
              >
                {tr('Upload to Document Centre', 'Déposer au Centre documentaire')}
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-[#F6F8FB] p-3.5 rounded-lg border border-slate-200">
              <label className="space-y-1">
                <span className="font-semibold text-[#102440]">{tr('Legal Structure', 'Forme juridique')}</span>
                <select
                  value={legalStructureId}
                  onChange={(e) => setLegalStructureId(e.target.value)}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                >
                  {country.legalStructures.map((s) => (
                    <option key={s.id} value={s.id}>{s.localLabel}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-[#102440]">{tr('Shareholder Ownership', 'Actionnariat')}</span>
                <select
                  value={ownershipOrigin}
                  onChange={(e) => setOwnershipOrigin(e.target.value as 'domestic' | 'foreign_parent')}
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white"
                >
                  <option value="foreign_parent">{tr('Foreign Parent Company / Non-Resident', 'Société mère étrangère / Non-résident')}</option>
                  <option value="domestic">{tr('Domestic Local Shareholders', 'Actionnaires locaux')}</option>
                </select>
              </label>
              <label className="flex items-center gap-2 pt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRegulatedActivity}
                  onChange={(e) => setIsRegulatedActivity(e.target.checked)}
                />
                <span className="font-semibold text-[#102440]">{tr(`Regulated Sector Activity (${industry.name})`, `Activité réglementée (${industry.name})`)}</span>
              </label>
            </div>
          </div>

          {(['Company Documents', 'Identity Documents', 'Business Documents', 'Foreign Company Documents'] as const).map((cat) => {
            const items = documentChecklist.filter((d) => d.category === cat);
            if (items.length === 0) return null;
            const displayCat = lang === 'fr' ? (DOC_CATEGORY_LABELS_FR[cat] ?? cat) : cat;
            return (
              <div key={cat} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-3 bg-[#F6F8FB] border-b border-slate-200 font-display text-sm font-semibold text-[#102440]">
                  {displayCat} ({items.length})
                </div>
                <div className="divide-y divide-slate-100">
                  {items.map((doc) => {
                    const checked = checkedDocsSet.has(doc.id);
                    const levelTone =
                      doc.computedRequirementLevel === 'mandatory'
                        ? 'text-red-700'
                        : doc.computedRequirementLevel === 'conditional'
                        ? 'text-amber-700'
                        : 'text-slate-600';
                    const displayLevel = lang === 'fr'
                      ? (DOC_LEVEL_LABELS_FR[doc.computedRequirementLevel] ?? doc.computedRequirementLevel)
                      : doc.computedRequirementLevel;
                    return (
                      <div key={doc.id} className="p-4 flex items-start justify-between gap-4 text-xs">
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => toggleDocumentCheck(doc.id)}
                            className="mt-0.5 shrink-0"
                            aria-label={`Toggle ${doc.documentName}`}
                          >
                            {checked ? <CheckSquare className="w-4 h-4 text-emerald-700" /> : <Square className="w-4 h-4 text-slate-400" />}
                          </button>
                          <div>
                            <div className="font-semibold text-[#102440]">{doc.documentName}</div>
                            <p className="text-slate-600 mt-0.5">{doc.description}</p>
                            <p className="text-[11px] text-slate-500 mt-1">{doc.tailoredNote}</p>
                          </div>
                        </div>
                        <span className={`font-semibold uppercase text-[11px] shrink-0 ${levelTone}`}>
                          {displayLevel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SECTION F — TAXATION & TAX ESTIMATOR */}
      {activeSection === 'taxation' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-200">
              <h2 className="font-display text-base font-semibold text-[#102440]">
                {tr(`Categorised Tax Framework — ${country.name}`, `Cadre fiscal structuré — ${country.name}`)}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {tr(
                  'Corporate income, indirect VAT/sales tax, payroll, employer/employee social charges, withholding, dividends, capital gains, local, and property taxes separated cleanly. No single universal tax rate applies to every company.',
                  'Impôt sur les sociétés, TVA/taxes indirectes, charges sociales employeur/salarié, retenues à la source, dividendes, plus-values et impôts locaux séparés clairement. Aucun taux unique universel ne s’applique à toutes les entreprises.'
                )}
              </p>
            </div>
            <div className="divide-y divide-slate-100">
              {TAX_CATEGORY_META.map((meta) => {
                const rule = taxRules.find((r) => r.taxCategory === meta.key);
                if (!rule) return null;
                return (
                  <div key={rule.id} className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
                    <div className="lg:col-span-4 space-y-1">
                      <div className="font-semibold text-sm text-[#102440]">{meta.label}</div>
                      <VerificationLabel status={rule.verificationStatus} date={rule.lastVerificationDate} />
                      <div>
                        <a href={rule.officialSourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#102440] font-medium hover:underline">
                          <span>{rule.officialTaxAuthority}</span><ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                    <div className="lg:col-span-8 space-y-1.5 text-slate-700">
                      <div><strong className="text-[#102440]">{tr('Applicable Rate / Structure:', 'Taux / Barème applicable :')}</strong> {rule.applicableRateLabel}</div>
                      <div><strong className="text-[#102440]">{tr('Taxable Base:', 'Assiette imposable :')}</strong> {rule.taxableBase}</div>
                      <div><strong className="text-[#102440]">{tr('Conditions & Thresholds:', 'Conditions & Seuils :')}</strong> {rule.eligibilityConditions} ({rule.relevantThresholds})</div>
                      <div className="text-slate-500"><strong>{tr('Filing & Payment:', 'Déclaration & Paiement :')}</strong> {rule.filingObligations} · {rule.paymentFrequency}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <TaxEstimatorWidget country={country} legalStructureId={legalStructureId} />
        </div>
      )}

      {/* SECTION G — INCENTIVES & COST ESTIMATOR */}
      {activeSection === 'incentives' && (
        <div className="space-y-6">
          <IncentivesAndEligibilitySection
            countryCode={country.code}
            industryId={industry.id}
            incentives={countryIncentives}
          />
          <InvestmentCostEstimatorWidget
            country={country}
            industryId={industry.id}
            legalStructureId={legalStructureId}
            regions={regions.map((r) => r.name)}
            onSaveSnapshot={matchingProject ? handleSaveCostEstimate : undefined}
          />
        </div>
      )}

      {/* SECTION H — COUNTRY BANKS DIRECTORY PREVIEW */}
      {activeSection === 'banks' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#102440] flex items-center gap-2">
                <Landmark className="w-4 h-4 text-[#A48449]" />
                <span>{tr(`Banking Institutions Operating in ${country.name} (Candidate Research List)`, `Établissements bancaires en ${country.name} (Liste indicative)`)}</span>
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {tr(
                  "Informational country directory distinct from the platform's participating Financing Marketplace. Product details await official register verification.",
                  'Annuaire pays informatif distinct de la place de marché de financement participante. Les détails produits requièrent une vérification au registre officiel.'
                )}
              </p>
            </div>
            <Link
              to={`/expansion/banks?country=${country.code}`}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] shrink-0"
            >
              {tr('Open Full Banking Directory', 'Ouvrir l’annuaire complet')}
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {countryBanks.map((bank) => (
              <div key={bank.id} className="p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-sm text-[#102440]">{bank.institutionName}</div>
                    <div className="text-slate-500">{bank.institutionType} · {tr('Regulator:', 'Régulateur :')} {bank.regulatorName}</div>
                  </div>
                  <VerificationLabel status={bank.verificationStatus} date={bank.lastVerificationDate} />
                </div>
                <p className="text-slate-600">{bank.regulatoryStatusNote}</p>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <a href={bank.officialWebsite} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#102440] hover:underline">
                    <span>{tr('Official Website', 'Site officiel')}</span><ExternalLink className="w-3 h-3" />
                  </a>
                  <a href={bank.regulatorRegisterUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-slate-600 hover:underline">
                    <span>{tr('Regulator Register', 'Registre du régulateur')}</span><ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION I — CONTACTS & SUPPORT AGENCIES PREVIEW */}
      {activeSection === 'contacts' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#102440] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#A48449]" />
                <span>{tr(`Investment Contacts & Business Support Agencies — ${country.name}`, `Contacts d’investissement & Agences d’appui — ${country.name}`)}</span>
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {tr(
                  'Official investment promotion agencies, registration portals, and regional economic bodies.',
                  'Agences officielles de promotion des investissements, guichets d’immatriculation et organismes économiques régionaux.'
                )}
              </p>
            </div>
            <Link
              to={`/expansion/contacts?country=${country.code}`}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] shrink-0"
            >
              {tr('Open Contacts Directory & Enquiries', 'Ouvrir l’annuaire & demandes')}
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {countryContacts.map((cnt) => (
              <div key={cnt.id} className="p-4 rounded-xl border border-slate-200 space-y-2 text-xs">
                <div className="text-[11px] font-medium text-[#A48449]">{cnt.organizationType} · {cnt.region}</div>
                <div className="font-semibold text-sm text-[#102440]">{cnt.name}</div>
                <p className="text-slate-600">{cnt.description}</p>
                <div className="text-slate-500">{tr('Services:', 'Services :')} {cnt.services.join(', ')}</div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <VerificationLabel status={cnt.verificationStatus} date={cnt.lastVerificationDate} />
                  <a href={cnt.websiteUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#102440] hover:underline">
                    <span>{tr('Visit Official Website', 'Visiter le site officiel')}</span><ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </ExpansionShell>
  );
};
