import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Building2, ExternalLink, MapPin } from 'lucide-react';
import { CountryFlag } from '../../components/expansion/CountryFlag.tsx';
import {
  GuaranteeDemoBadge,
  GuaranteeProgrammeStatusText,
  GuaranteesShell,
} from '../../components/guarantees/GuaranteesShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useGuaranteesCatalogue } from '../../hooks/useGuaranteesCatalogue.ts';

export const GuaranteesCountriesPage: React.FC = () => {
  const { tr } = useLanguage();
  const { code } = useParams<{ code?: string }>();
  const navigate = useNavigate();
  const { catalogue, loading, includeDemo, setIncludeDemo, compareIds, toggleCompare } =
    useGuaranteesCatalogue();

  const [selectedRegionCode, setSelectedRegionCode] = useState<string>('');
  const [compareNotice, setCompareNotice] = useState<string | null>(null);

  const selectedCountry = useMemo(() => {
    if (!code || !catalogue) return null;
    return catalogue.countries.find((c) => c.code === code.toUpperCase()) ?? null;
  }, [code, catalogue]);

  const countryRegions = useMemo(() => {
    if (!selectedCountry || !catalogue) return [];
    return catalogue.regions.filter((r) => r.countryCode === selectedCountry.code);
  }, [selectedCountry, catalogue]);

  const countryInstitutions = useMemo(() => {
    if (!selectedCountry || !catalogue) return [];
    return catalogue.institutions.filter((i) => i.countryCode === selectedCountry.code && !i.isDemo);
  }, [selectedCountry, catalogue]);

  const countryCatalogueProgrammes = useMemo(() => {
    if (!selectedCountry || !catalogue) return [];
    return catalogue.programmes.filter((p) => p.countryCode === selectedCountry.code && !p.isDemo);
  }, [selectedCountry, catalogue]);

  const countryDemoProgrammes = useMemo(() => {
    if (!selectedCountry || !catalogue || !includeDemo) return [];
    return catalogue.programmes.filter((p) => p.countryCode === selectedCountry.code && p.isDemo);
  }, [selectedCountry, catalogue, includeDemo]);

  const selectedRegion = useMemo(() => {
    if (!selectedRegionCode) return null;
    return countryRegions.find((r) => r.code === selectedRegionCode) ?? null;
  }, [countryRegions, selectedRegionCode]);

  const routedInstitution = useMemo(() => {
    if (!selectedRegion || !catalogue) return null;
    const targetInstId =
      selectedCountry?.code === 'CH'
        ? catalogue.config.swissCantonToInstitution[selectedRegion.code] || selectedRegion.defaultRoutingInstitutionId
        : selectedRegion.defaultRoutingInstitutionId;
    if (!targetInstId) return null;
    return catalogue.institutions.find((i) => i.id === targetInstId) ?? null;
  }, [selectedRegion, selectedCountry, catalogue]);

  const handleToggleCompare = (progId: string) => {
    const res = toggleCompare(progId);
    if (!res.ok && res.reason) {
      setCompareNotice(res.reason);
    } else {
      setCompareNotice(null);
    }
  };

  if (code && !loading && !selectedCountry) {
    return (
      <GuaranteesShell
        title={tr('Jurisdiction Not Found', 'Juridiction introuvable')}
        subtitle={tr(
          'The requested guarantee jurisdiction is not in the 12 supported countries.',
          'La juridiction demandée ne figure pas parmi les 12 pays couverts.'
        )}
        includeDemo={includeDemo}
        onToggleDemo={setIncludeDemo}
        compareCount={compareIds.length}
      >
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <p className="text-sm text-slate-600">
            {tr('Select one of the 12 covered countries from the explorer.', 'Sélectionnez l’un des 12 pays couverts dans l’explorateur.')}
          </p>
          <Link to="/guarantees/countries" className="text-sm font-medium text-[#102440] underline">
            {tr('Back to all 12 countries', 'Retour aux 12 pays')}
          </Link>
        </div>
      </GuaranteesShell>
    );
  }

  return (
    <GuaranteesShell
      title={
        selectedCountry
          ? `${selectedCountry.name} (${selectedCountry.code}) — ${tr('Guarantee Landscape', 'Dispositifs de garantie')}`
          : tr('Guarantee Country Explorer (12 Jurisdictions)', 'Explorateur pays des garanties (12 juridictions)')
      }
      subtitle={
        selectedCountry
          ? selectedCountry.notes
          : tr(
              'Inspect official public guarantee institutions, regional routing rules, and verification status across all 12 priority markets.',
              'Consultez les organismes publics de garantie officiels, règles d’orientation régionale et statuts de vérification sur les 12 marchés prioritaires.'
            )
      }
      includeDemo={includeDemo}
      onToggleDemo={setIncludeDemo}
      compareCount={compareIds.length}
      actions={
        selectedCountry ? (
          <div className="flex items-center gap-2">
            <Link
              to="/guarantees/countries"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#102440] bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{tr('All 12 countries', 'Les 12 pays')}</span>
            </Link>
            <Link
              to={`/guarantees/finder?country=${selectedCountry.code}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#102440] rounded-lg hover:bg-[#142C4B]"
            >
              <span>{tr(`Check Eligibility in ${selectedCountry.code}`, `Vérifier l’éligibilité (${selectedCountry.code})`)}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : undefined
      }
    >
      {compareNotice && (
        <div className="rounded-lg border border-amber-300 bg-[#F6EFE2] px-4 py-2.5 text-xs text-[#102440]">
          {compareNotice}
        </div>
      )}

      {!selectedCountry ? (
        /* 12-Country Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(catalogue?.countries ?? []).map((country) => (
            <button
              key={country.code}
              type="button"
              onClick={() => {
                setSelectedRegionCode('');
                navigate(`/guarantees/countries/${country.code}`);
              }}
              className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#102440] transition-colors flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <CountryFlag code={country.code} />
                    <div>
                      <div className="font-display text-base font-semibold text-[#102440]">
                        {country.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {country.regionCluster} · {country.defaultCurrency}
                        {country.isEuMember ? tr(' · EU Member', ' · Membre UE') : ''}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-slate-500">{country.code}</span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">{country.notes}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-600">
                  {tr('Verified programmes:', 'Programmes vérifiés :')}{' '}
                  <strong className="font-mono tabular-nums text-[#102440]">
                    {country.verifiedProgrammesCount}
                  </strong>
                </span>
                <span className="text-slate-500 font-mono tabular-nums">
                  {country.institutionsCount} {tr('institutions', 'institutions')} · {country.catalogueProgrammesCount} {tr('entries', 'entrées')}
                </span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        /* Country Detail View */
        <div className="space-y-6">
          {/* Country KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3">
              <CountryFlag code={selectedCountry.code} className="w-9 h-6 rounded-sm border border-slate-200 shrink-0" />
              <div>
                <div className="text-[11px] text-slate-500">{tr('Local Currency', 'Devise locale')}</div>
                <div className="font-mono text-sm font-bold text-[#102440]">{selectedCountry.defaultCurrency}</div>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">{tr('Verified programmes', 'Programmes vérifiés')}</div>
              <div className="mt-1 font-mono text-xl font-bold text-[#102440] tabular-nums">
                {selectedCountry.verifiedProgrammesCount}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">{tr('Official institutions', 'Institutions officielles')}</div>
              <div className="mt-1 font-mono text-xl font-bold text-[#102440] tabular-nums">
                {countryInstitutions.length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-[11px] text-slate-500">{tr('Catalogue entries (unverified)', 'Entrées catalogue (non vérifiées)')}</div>
              <div className="mt-1 font-mono text-xl font-bold text-[#102440] tabular-nums">
                {countryCatalogueProgrammes.filter((p) => !p.isVerified).length}
              </div>
            </div>
          </div>

          {/* Regional / Cantonal Routing Explorer (Switzerland 26 cantons & Belgium 3 regions) */}
          {selectedCountry.hasRegionalRouting && countryRegions.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#102440] flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#A48449]" />
                    <span>{selectedCountry.regionalRoutingLabel || tr('Regional Cooperative Routing', 'Orientation régionale / cantonale')}</span>
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    {selectedCountry.code === 'CH'
                      ? tr(
                          'Select a Swiss canton to identify the territorial SME guarantee cooperative (BG Mitte, BG Ost-Süd, or Cautionnement Romand), alongside national women-led SAFFA.',
                          'Sélectionnez un canton suisse pour identifier la coopérative de cautionnement compétente (BG Mitte, BG Ost-Süd ou Cautionnement Romand), en plus de SAFFA.'
                        )
                      : tr(
                          'Select a Belgian region to view the competent regional public financing & guarantee agency.',
                          'Sélectionnez une région belge pour identifier l’organisme public régional de financement et de garantie.'
                        )}
                  </p>
                </div>
                <select
                  value={selectedRegionCode}
                  onChange={(e) => setSelectedRegionCode(e.target.value)}
                  className="px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg text-[#102440] focus:outline-none focus:border-[#102440]"
                  aria-label={tr('Select canton or region', 'Sélectionner un canton ou une région')}
                >
                  <option value="">
                    {selectedCountry.code === 'CH'
                      ? tr('Select Swiss canton (26)...', 'Choisir un canton suisse (26)...')
                      : tr('Select region...', 'Choisir une région...')}
                  </option>
                  {countryRegions.map((r) => (
                    <option key={r.id} value={r.code}>
                      {r.code} — {r.name}
                    </option>
                  ))}
                </select>
              </div>

              {selectedRegion && (
                <div className="rounded-lg border border-slate-200 bg-[#FAFAF8] p-4 space-y-1.5">
                  <div className="text-xs font-semibold text-[#102440]">
                    {tr(
                      `Routed Regional Institution for ${selectedRegion.name} (${selectedRegion.code}):`,
                      `Organisme régional compétent pour ${selectedRegion.name} (${selectedRegion.code}) :`
                    )}
                  </div>
                  {routedInstitution ? (
                    <div className="text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <strong>{routedInstitution.name}</strong> ({routedInstitution.officialDomain})
                        {selectedRegion.routingNote ? ` · ${selectedRegion.routingNote}` : ''}
                      </span>
                      <a
                        href={routedInstitution.officialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[#102440] font-medium hover:underline"
                      >
                        <span>{tr('Official Portal', 'Portail officiel')}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-600">
                      {tr('Requires Confirmation with territorial cooperative.', 'À confirmer auprès de la coopérative territoriale.')}
                    </div>
                  )}
                  {selectedCountry.code === 'CH' && (
                    <div className="text-[11px] text-slate-500 pt-1">
                      {tr('Note: Women-owned SMEs across all 26 cantons may also review national', 'Remarque : les PME dirigées par des femmes dans les 26 cantons peuvent aussi solliciter')}{' '}
                      <strong className="text-[#102440]">SAFFA</strong> (Bürgschaftsgenossenschaft für Frauen, saffa.ch).
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Official Guarantee & Export Institutions */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-semibold text-[#102440]">
              {tr(`Named Official Institutions in ${selectedCountry.name}`, `Institutions officielles en ${selectedCountry.name}`)}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {countryInstitutions.map((inst) => (
                <div key={inst.id} className="border border-slate-200 rounded-lg p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-[#102440]">{inst.name}</div>
                      <div className="text-xs text-slate-500">
                        {inst.institutionKind.replace(/_/g, ' ')} ·{' '}
                        <span className="font-mono">{inst.officialDomain}</span>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-amber-700 whitespace-nowrap">
                      {inst.verificationStatus === 'verified' ? tr('Verified', 'Vérifié') : tr('Requires Confirmation', 'À confirmer')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{inst.notes}</p>
                  <div className="pt-1 flex items-center justify-between text-xs">
                    <span className="text-slate-500">
                      {tr('Last verified:', 'Dernière vérification :')}{' '}
                      <span className="font-mono">{inst.lastVerifiedAt ? inst.lastVerifiedAt.slice(0, 10) : tr('Requires Confirmation', 'À confirmer')}</span>
                    </span>
                    <a
                      href={inst.officialUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#102440] font-medium hover:underline"
                    >
                      <span>{tr('Official site', 'Site officiel')}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Real Catalogue Programmes */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-[#102440]">
                  {tr(`Catalogue Programmes in ${selectedCountry.name}`, `Programmes au catalogue — ${selectedCountry.name}`)}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {tr(
                    'Unverified catalogue parameters display "Requires Confirmation" rather than invented percentages or caps.',
                    'Les paramètres non vérifiés affichent « À confirmer » plutôt que des taux ou plafonds inventés.'
                  )}
                </p>
              </div>
              <span className="text-xs font-mono text-slate-500">
                {countryCatalogueProgrammes.length} {tr('entries', 'entrées')}
              </span>
            </div>

            {countryCatalogueProgrammes.length === 0 ? (
              <p className="text-xs text-slate-500">
                {tr('No catalogue entries recorded for this country yet.', 'Aucune entrée au catalogue enregistrée pour ce pays.')}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 pr-4 font-medium">{tr('Programme', 'Programme')}</th>
                      <th className="py-2.5 pr-4 font-medium">{tr('Institution', 'Institution')}</th>
                      <th className="py-2.5 pr-4 font-medium">{tr('Status', 'Statut')}</th>
                      <th className="py-2.5 pr-4 font-medium">{tr('Coverage %', 'Couverture %')}</th>
                      <th className="py-2.5 pr-4 font-medium">{tr('Cap', 'Plafond')}</th>
                      <th className="py-2.5 text-right font-medium">{tr('Actions', 'Actions')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {countryCatalogueProgrammes.map((prog) => {
                      const inst = catalogue?.institutions.find((i) => i.id === prog.institutionId);
                      const inCompare = compareIds.includes(prog.id);
                      return (
                        <tr key={prog.id} className="hover:bg-slate-50/70">
                          <td className="py-3 pr-4">
                            <Link
                              to={`/guarantees/programmes/${prog.id}`}
                              className="font-semibold text-[#102440] hover:underline"
                            >
                              {prog.name}
                            </Link>
                            <div className="text-[11px] text-slate-500 mt-0.5">{prog.instrumentType.replace(/_/g, ' ')}</div>
                          </td>
                          <td className="py-3 pr-4 text-slate-700">{inst?.shortName || prog.institutionId}</td>
                          <td className="py-3 pr-4">
                            <GuaranteeProgrammeStatusText status={prog.status} />
                          </td>
                          <td className="py-3 pr-4 font-mono tabular-nums text-slate-700">
                            {prog.coveragePctMax !== null ? `${prog.coveragePctMax}%` : tr('Requires Confirmation', 'À confirmer')}
                          </td>
                          <td className="py-3 pr-4 font-mono tabular-nums text-slate-700">
                            {prog.capAmount !== null && prog.currency
                              ? `${prog.currency} ${prog.capAmount.toLocaleString()}`
                              : tr('Requires Confirmation', 'À confirmer')}
                          </td>
                          <td className="py-3 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() => handleToggleCompare(prog.id)}
                              className={`px-2.5 py-1 rounded border text-[11px] font-medium ${
                                inCompare
                                  ? 'bg-[#102440] text-white border-[#102440]'
                                  : 'bg-white text-[#102440] border-slate-300 hover:bg-slate-50'
                              }`}
                            >
                              {inCompare ? tr('In Compare', 'Comparé') : tr('+ Compare', '+ Comparer')}
                            </button>
                            <Link
                              to={`/guarantees/programmes/${prog.id}`}
                              className="inline-block px-2.5 py-1 rounded border border-slate-200 text-[11px] font-medium text-slate-700 hover:text-[#102440]"
                            >
                              {tr('Details', 'Détails')}
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Isolated DEMO programmes in this country if toggle is ON */}
          {countryDemoProgrammes.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-2.5">
                <GuaranteeDemoBadge />
                <h2 className="font-display text-base font-semibold text-[#102440]">
                  {tr(`DEMO Sample Programmes in ${selectedCountry.name}`, `Programmes démo en ${selectedCountry.name}`)}
                </h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {countryDemoProgrammes.map((prog) => {
                  const inCompare = compareIds.includes(prog.id);
                  return (
                    <div key={prog.id} className="border border-slate-200 rounded-lg p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-[#A48449]" />
                          <Link
                            to={`/guarantees/programmes/${prog.id}`}
                            className="text-sm font-semibold text-[#102440] hover:underline"
                          >
                            {prog.name}
                          </Link>
                        </div>
                        <GuaranteeDemoBadge />
                      </div>
                      <p className="text-xs text-slate-600">{prog.summary}</p>
                      <div className="text-xs font-mono tabular-nums text-slate-700">
                        {tr('Coverage:', 'Couverture :')} {prog.coveragePctMax}% ({prog.coverageBasis.replace(/_/g, ' ')}) · {tr('Cap:', 'Plafond :')}{' '}
                        {prog.currency} {prog.capAmount?.toLocaleString()}
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleToggleCompare(prog.id)}
                          className={`px-2.5 py-1 rounded border text-[11px] font-medium ${
                            inCompare
                              ? 'bg-[#102440] text-white border-[#102440]'
                              : 'bg-white text-[#102440] border-slate-300'
                          }`}
                        >
                          {inCompare ? tr('In Compare', 'Comparé') : tr('+ Compare', '+ Comparer')}
                        </button>
                        <Link
                          to={`/guarantees/calculator?programmeId=${prog.id}`}
                          className="px-2.5 py-1 rounded border border-slate-200 text-[11px] font-medium text-[#102440] hover:bg-slate-50"
                        >
                          {tr('Calculate', 'Calculer')}
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </GuaranteesShell>
  );
};
