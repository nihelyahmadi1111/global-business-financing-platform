import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Check,
  ExternalLink,
  FolderPlus,
  Info,
  SlidersHorizontal,
} from 'lucide-react';
import { CountryFlag } from '../../components/expansion/CountryFlag.tsx';
import {
  ExpansionShell,
  VerificationLabel,
  useExpansionCatalog,
} from '../../components/expansion/ExpansionShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { getCountryIndustryProfile } from '../../data/expansionCountriesAndIndustries.ts';
import {
  DEFAULT_SCORING_WEIGHTS,
  scoreCountriesForAssessment,
} from '../../services/expansionEngine.ts';
import type {
  DestinationCountryCode,
  ExpansionIndustryId,
} from '../../types/expansion.ts';

export const CompareCountriesPage: React.FC = () => {
  const { tr } = useLanguage();
  const { workspace, session, apiRequest, toast } = useWorkspace();
  const { catalog } = useExpansionCatalog();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialCodes = (searchParams.get('countries') || 'CH,NL,FR,IE')
    .split(',')
    .map((c) => c.trim().toUpperCase())
    .filter((c) => catalog.countries.some((country) => country.code === c)) as DestinationCountryCode[];

  const [selectedCodes, setSelectedCodes] = useState<DestinationCountryCode[]>(
    initialCodes.length >= 2 ? initialCodes.slice(0, 4) : ['CH', 'NL', 'FR']
  );
  const [industryId, setIndustryId] = useState<ExpansionIndustryId>(
    ((searchParams.get('industry') as ExpansionIndustryId) || 'healthcare')
  );
  const [saving, setSaving] = useState(false);

  const toggleCountry = (code: DestinationCountryCode) => {
    setSelectedCodes((prev) => {
      let next: DestinationCountryCode[];
      if (prev.includes(code)) {
        if (prev.length <= 2) {
          toast(tr('Select at least two countries to compare.', 'Sélectionnez au moins deux pays à comparer.'), 'info');
          return prev;
        }
        next = prev.filter((c) => c !== code);
      } else {
        if (prev.length >= 4) {
          toast(tr('Maximum of four countries can be compared at once.', 'Vous pouvez comparer quatre pays au maximum simultanément.'), 'info');
          return prev;
        }
        next = [...prev, code];
      }
      setSearchParams({ countries: next.join(','), industry: industryId });
      return next;
    });
  };

  const comparedCountries = useMemo(
    () =>
      selectedCodes
        .map((code) => catalog.countries.find((c) => c.code === code))
        .filter((c): c is NonNullable<typeof c> => Boolean(c)),
    [catalog.countries, selectedCodes]
  );

  const scoredAll = useMemo(
    () =>
      scoreCountriesForAssessment(
        {
          companyName: workspace?.companies?.[0]?.legalName || 'Prospective Investor',
          currentCountry: workspace?.companies?.[0]?.country || 'International',
          companySize: workspace?.companies?.[0]?.companySize || 'small',
          mainActivity: workspace?.companies?.[0]?.sector || 'Expansion',
          employeeCount: workspace?.companies?.[0]?.employeeCount || 15,
          annualRevenue: null,
          existingInternationalPresence: '',
          industryId,
          subSector: '',
          objectiveId: 'subsidiary',
          estimatedBudget: null,
          preferredCurrency: '',
          expectedEmployees: 10,
          targetMarket: 'Regional bloc (EU / North America)',
          requiredInfrastructure: 'Standard office & digital',
          timeline: 'Medium-term (6–18 months)',
          preferredRegion: 'Any',
          operatingCostImportance: 'Medium',
          taxIncentiveImportance: 'Medium',
          workforceImportance: 'Medium',
        },
        DEFAULT_SCORING_WEIGHTS
      ),
    [industryId, workspace?.companies]
  );

  const handleSaveComparisonProject = async () => {
    if (!session) {
      toast(
        tr(
          'Sign in to save this country comparison to My Investment Projects.',
          'Connectez-vous pour enregistrer cette comparaison dans Mes projets d’implantation.'
        ),
        'info'
      );
      navigate('/auth/sign-in');
      return;
    }
    setSaving(true);
    try {
      const topRanked = comparedCountries
        .map((c) => scoredAll.find((s) => s.countryCode === c.code)!)
        .sort((a, b) => b.suitabilityScore - a.suitabilityScore)[0];
      const industryName = catalog.industries.find((i) => i.id === industryId)?.name || industryId;

      const res = await apiRequest<{ project: { id: string } }>('/api/expansion/projects', {
        method: 'POST',
        body: JSON.stringify({
          companyId: workspace?.companies?.[0]?.id,
          title: `Country Comparison (${comparedCountries.map((c) => c.code).join(' vs ')}) — ${industryName}`,
          destinationCountryCode: topRanked.countryCode,
          industryId,
          objectiveId: 'subsidiary',
          currency: '',
          budgetAmount: null,
          status: 'Comparing countries',
          comparedCountries: selectedCodes,
          savedComparisonNote: `Compared ${comparedCountries.map((c) => c.name).join(', ')} for ${industryName}. Top indicative score under default 25/20/15/15/15/10 criteria: ${topRanked.countryName} (${topRanked.suitabilityScore}/100).`,
        }),
      });
      toast(tr('Saved country comparison to My Investment Projects.', 'Comparaison enregistrée dans Mes projets d’implantation.'), 'success');
      navigate(`/expansion/projects?highlight=${res.project.id}`);
    } finally {
      setSaving(false);
    }
  };

  const selectedIndustry = catalog.industries.find((i) => i.id === industryId) || catalog.industries[0];

  return (
    <ExpansionShell
      title={tr('Compare Destination Countries (2–4 Markets)', 'Comparer les pays de destination (2–4 marchés)')}
      subtitle={tr(
        'Side-by-side comparison across economic context, industry ecosystem, investment rules, legal structures, taxation, formation costs, banking, and support agencies.',
        'Comparatif côte à côte : contexte économique, écosystème sectoriel, règles d’investissement, formes juridiques, fiscalité, coûts de création, banques et agences d’appui.'
      )}
      countryCode={selectedCodes[0]}
      industryId={industryId}
      actions={
        <button
          type="button"
          disabled={saving}
          onClick={handleSaveComparisonProject}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <FolderPlus className="w-3.5 h-3.5" />
          <span>{saving ? tr('Saving...', 'Enregistrement...') : tr('Save Comparison to My Projects', 'Enregistrer dans Mes projets')}</span>
        </button>
      }
    >
      {/* Country & Industry Picker */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#102440]">
              {tr(`Select 2 to 4 Countries (${selectedCodes.length}/4 active)`, `Sélectionnez 2 à 4 pays (${selectedCodes.length}/4 actifs)`)}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {tr(
                'Choose the destination markets and target industry to dynamically adapt ecosystem, incentive, and regulatory rows.',
                'Choisissez les marchés cibles et le secteur pour actualiser dynamiquement les lignes écosystème, aides et réglementation.'
              )}
            </p>
          </div>
          <label className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-[#102440] whitespace-nowrap">{tr('Target Industry:', 'Secteur cible :')}</span>
            <select
              value={industryId}
              onChange={(e) => {
                const nextInd = e.target.value as ExpansionIndustryId;
                setIndustryId(nextInd);
                setSearchParams({ countries: selectedCodes.join(','), industry: nextInd });
              }}
              className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium bg-white text-[#102440]"
            >
              {catalog.industries.map((ind) => (
                <option key={ind.id} value={ind.id}>
                  {ind.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {catalog.countries.map((c) => {
            const active = selectedCodes.includes(c.code);
            return (
              <button
                key={c.code}
                type="button"
                onClick={() => toggleCountry(c.code)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-[#102440] text-white border-[#102440]'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <CountryFlag code={c.code} className="w-5 h-3.5 rounded-sm border border-white/30" />
                <span>{c.name}</span>
                {active && <Check className="w-3 h-3 text-[#C6A66A]" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Country Summary Cards & Charted Dimension Bars */}
      <div className={`grid grid-cols-1 md:grid-cols-2 ${comparedCountries.length >= 3 ? 'xl:grid-cols-4' : 'xl:grid-cols-2'} gap-4`}>
        {comparedCountries.map((country) => {
          const scoreObj = scoredAll.find((s) => s.countryCode === country.code)!;
          const ci = getCountryIndustryProfile(country.code, industryId);
          return (
            <div key={country.code} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <CountryFlag code={country.code} className="w-8 h-5 rounded-sm border border-slate-200" />
                  <div>
                    <div className="font-display text-base font-bold text-[#102440]">{country.name}</div>
                    <div className="text-[11px] text-slate-500">{country.capital} · {country.localCurrencyCode}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-slate-500">{tr('Indicative Fit', 'Adéquation indicative')}</div>
                  <div className="font-mono tabular-nums text-lg font-bold text-[#102440]">
                    {scoreObj.suitabilityScore}/100
                  </div>
                </div>
              </div>

              {/* Clean visual bar breakdown */}
              <div className="space-y-2 text-[11px]">
                {[
                  { label: `${selectedIndustry.name.split('&')[0].trim()} ${tr('Ecosystem', 'Écosystème')}`, val: ci.ecosystemStrengthScore },
                  { label: tr('Market Potential', 'Potentiel marché'), val: country.dimensionProfiles.marketPotential.indexScore },
                  { label: tr('Tax & Incentives', 'Fiscalité & Aides'), val: country.dimensionProfiles.taxAndIncentives.indexScore },
                  { label: tr('Cost Competitiveness', 'Compétitivité coûts'), val: country.dimensionProfiles.operatingCosts.indexScore },
                  { label: tr('Regulatory Access', 'Accès réglementaire'), val: country.dimensionProfiles.regulatoryAccessibility.indexScore },
                  { label: tr('Infrastructure', 'Infrastructures'), val: country.dimensionProfiles.infrastructure.indexScore },
                ].map((bar) => (
                  <div key={bar.label} className="space-y-0.5">
                    <div className="flex justify-between text-slate-600">
                      <span className="truncate">{bar.label}</span>
                      <span className="font-mono tabular-nums font-semibold text-[#102440]">{bar.val}</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#102440] rounded-full"
                        style={{ width: `${bar.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <VerificationLabel status={country.verificationStatus} date={country.lastVerificationDate} />
                <Link
                  to={`/expansion/guides?country=${country.code}&industry=${industryId}`}
                  className="font-semibold text-[#102440] hover:underline"
                >
                  {tr('Full Guide →', 'Guide complet →')}
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Transparent Ranking Explanation Notice */}
      <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 flex items-start gap-3 text-xs text-slate-700">
        <Info className="w-4 h-4 text-[#A48449] shrink-0 mt-0.5" />
        <div>
          <strong className="text-[#102440]">{tr('Methodology Transparency:', 'Transparence méthodologique :')}</strong>{' '}
          {tr(
            'Indicative Fit scores above apply default weights (Industry Ecosystem 25%, Market Potential 20%, Taxation & Incentives 15%, Operating Costs 15%, Regulatory Accessibility 15%, Infrastructure 10%). No country is ranked without criteria data — adjust weights anytime in',
            'Les scores ci-dessus appliquent les pondérations par défaut (Écosystème 25 %, Potentiel marché 20 %, Fiscalité & aides 15 %, Coûts 15 %, Accès réglementaire 15 %, Infrastructures 10 %). Aucun pays n’est classé sans données — ajustez les pondérations dans'
          )}{' '}
          <Link to="/expansion/find-country" className="font-semibold text-[#102440] underline inline-flex items-center gap-1">
            <SlidersHorizontal className="w-3 h-3" /> {tr('Find the Best Country', 'Trouver le meilleur pays')}
          </Link>
          .
        </div>
      </div>

      {/* 15-Dimension Comparison Matrix */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-[#102440]">
            {tr(`15-Dimension Side-by-Side Matrix (${selectedIndustry.name})`, `Matrice comparative sur 15 dimensions (${selectedIndustry.name})`)}
          </h2>
          <span className="text-xs text-slate-500">{tr('All figures include source status', 'Tous les chiffres incluent le statut source')}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-[#F6F8FB]">
                <th className="py-3 px-4 font-semibold text-[#102440] min-w-[190px]">{tr('Comparison Dimension', 'Dimension comparée')}</th>
                {comparedCountries.map((c) => (
                  <th key={c.code} className="py-3 px-4 font-semibold text-[#102440] min-w-[220px]">
                    <div className="flex items-center gap-2">
                      <CountryFlag code={c.code} className="w-5 h-3.5 rounded-sm border border-slate-200" />
                      <span>{c.name}</span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 align-top">
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">{tr('1. Economic Indicators & Population', '1. Indicateurs économiques & Population')}</td>
                {comparedCountries.map((c) => (
                  <td key={c.code} className="py-3 px-4 text-slate-600 space-y-1">
                    <div>{tr('Pop:', 'Pop. :')} <strong className="text-[#102440]">{c.populationMetric.value}</strong></div>
                    <div>{tr('GDP:', 'PIB :')} {c.gdpMetric.value}</div>
                    <div className="text-[11px] text-slate-400">{tr('Ref:', 'Réf. :')} {c.populationMetric.sourceName}</div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">{tr(`2. Industry Ecosystem (${selectedIndustry.name})`, `2. Écosystème sectoriel (${selectedIndustry.name})`)}</td>
                {comparedCountries.map((c) => {
                  const ci = getCountryIndustryProfile(c.code, industryId);
                  return (
                    <td key={c.code} className="py-3 px-4 text-slate-600 space-y-1">
                      <div className="font-mono font-semibold text-[#102440]">{tr('Ecosystem Score:', 'Score écosystème :')} {ci.ecosystemStrengthScore}/100</div>
                      <div>{ci.ecosystemRationale}</div>
                      <div className="text-[11px] text-slate-500">{tr('Clusters:', 'Pôles :')} {ci.majorClusters.slice(0, 2).join('; ')}</div>
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">{tr('3. Market Potential & Access', '3. Potentiel de marché & Accès')}</td>
                {comparedCountries.map((c) => (
                  <td key={c.code} className="py-3 px-4 text-slate-600">
                    <div>{c.marketAccessSummary}</div>
                    <div className="mt-1 text-[11px] text-slate-500">{c.dimensionProfiles.marketPotential.rationale}</div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">{tr('4. Investment Restrictions & FDI Screening', '4. Restrictions & Filtrage IDE')}</td>
                {comparedCountries.map((c) => {
                  const rule = catalog.rules.find((r) => r.countryCode === c.code);
                  return (
                    <td key={c.code} className="py-3 px-4 text-slate-600">
                      <div className="font-medium text-[#102440]">{rule?.regulationName || tr('Check national FDI framework', 'Vérifier le cadre IDE national')}</div>
                      <div className="mt-1">{rule?.appliesTo || c.regulatoryConsiderations[0]}</div>
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">{tr('5. Company Creation Requirements', '5. Exigences de création d’entreprise')}</td>
                {comparedCountries.map((c) => (
                  <td key={c.code} className="py-3 px-4 text-slate-600">
                    <div>{tr('Authority:', 'Autorité :')} <strong className="text-[#102440]">{c.registryAuthorityName}</strong></div>
                    <div className="mt-1">{c.dimensionProfiles.regulatoryAccessibility.rationale}</div>
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">{tr('6. Primary Legal Structures', '6. Principales formes juridiques')}</td>
                {comparedCountries.map((c) => (
                  <td key={c.code} className="py-3 px-4 text-slate-600 space-y-1">
                    {c.legalStructures.map((s) => (
                      <div key={s.id}>
                        <strong className="text-[#102440]">{s.localLabel}</strong>: {s.minShareCapitalNote}
                      </div>
                    ))}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">{tr('7. Corporate Taxation (CIT)', '7. Impôt sur les sociétés (IS)')}</td>
                {comparedCountries.map((c) => (
                  <td key={c.code} className="py-3 px-4 text-slate-600">{c.dimensionProfiles.corporateTaxSummary}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">{tr('8. VAT / Sales Tax', '8. TVA / Taxe sur les ventes')}</td>
                {comparedCountries.map((c) => (
                  <td key={c.code} className="py-3 px-4 text-slate-600">{c.dimensionProfiles.vatSummary}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">{tr('9. Payroll & Employer Social Costs', '9. Masse salariale & Charges patronales')}</td>
                {comparedCountries.map((c) => (
                  <td key={c.code} className="py-3 px-4 text-slate-600">{c.dimensionProfiles.payrollCostSummary}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">{tr('10. Investment Incentives (Candidate)', '10. Incitations à l’investissement (indicatives)')}</td>
                {comparedCountries.map((c) => {
                  const incs = catalog.incentives.filter((i) => i.countryCode === c.code);
                  return (
                    <td key={c.code} className="py-3 px-4 text-slate-600 space-y-1">
                      {incs.map((inc) => (
                        <div key={inc.id}>• <strong className="text-[#102440]">{inc.programmeName}</strong></div>
                      ))}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">{tr('11. Company Formation Costs', '11. Coûts de création')}</td>
                {comparedCountries.map((c) => (
                  <td key={c.code} className="py-3 px-4 text-slate-600">{c.dimensionProfiles.formationCostSummary}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">{tr('12. Workforce Availability', '12. Disponibilité de la main-d’œuvre')}</td>
                {comparedCountries.map((c) => (
                  <td key={c.code} className="py-3 px-4 text-slate-600">{c.dimensionProfiles.workforceSummary}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">{tr('13. Infrastructure', '13. Infrastructures')}</td>
                {comparedCountries.map((c) => (
                  <td key={c.code} className="py-3 px-4 text-slate-600">{c.infrastructureSummary}</td>
                ))}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">{tr('14. Banking Ecosystem (Candidate List)', '14. Écosystème bancaire (liste indicative)')}</td>
                {comparedCountries.map((c) => {
                  const banks = catalog.banks.filter((b) => b.countryCode === c.code);
                  return (
                    <td key={c.code} className="py-3 px-4 text-slate-600">
                      <div>
                        {banks.slice(0, 4).map((b) => b.institutionName).join(', ')} ({banks.length} {tr('candidate entries', 'établissements recensés')})
                      </div>
                      <div className="mt-1 text-[11px] text-amber-700">{tr('Regulator register verification required', 'Vérification au registre officiel requise')}</div>
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-3 px-4 font-semibold text-slate-700">{tr('15. Business Support & Sources', '15. Appui aux entreprises & Sources')}</td>
                {comparedCountries.map((c) => (
                  <td key={c.code} className="py-3 px-4 text-slate-600 space-y-1">
                    <a
                      href={c.officialInvestmentPortalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#102440] hover:underline"
                    >
                      <span>{c.officialInvestmentPortalName}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <div>
                      <VerificationLabel status={c.verificationStatus} date={c.lastVerificationDate} />
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </ExpansionShell>
  );
};
