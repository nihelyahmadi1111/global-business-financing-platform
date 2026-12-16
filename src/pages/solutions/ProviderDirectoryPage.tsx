import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, ExternalLink, Globe, Info } from 'lucide-react';
import { CountryFlag } from '../../components/expansion/CountryFlag.tsx';
import { EmptyStateBlock } from '../../components/UiPrimitives.tsx';
import {
  BUSINESS_NEEDS,
  PROVIDERS_SEED,
  PUBLIC_7_GOALS,
  SUPPORTED_12_COUNTRIES,
  getCountryDisplayName,
  getProviderTypeCategory,
  getSavedSessionCountry,
  saveSessionCountry,
  type CountrySelection,
  type NeedId,
  type Provider,
} from '../../data/solutionsSupportData.ts';
import { MODULE_STRINGS, SolutionsShell, useModuleLang } from '../../components/solutions/SolutionsShell.tsx';

const CANONICAL_TO_LEGACY_NEED_MAP: Record<string, NeedId[]> = {
  'find-financing': ['buy-import', 'unpaid-invoices', 'financing-guarantee'],
  'protect-my-business': ['protect-from-nonpayment', 'export-protect', 'financing-guarantee'],
  'expand-abroad': ['export-protect', 'buy-import'],
  'find-partner-subcontractor': ['financing-guarantee'],
};

export const ProviderDirectoryPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [lang, setLang] = useModuleLang();
  const strings = MODULE_STRINGS[lang];

  const initialCountry = searchParams.get('country') || getSavedSessionCountry() || 'ALL';
  const initialNeed = searchParams.get('need') || 'ALL';

  const [countryFilter, setCountryFilter] = useState<string>(initialCountry);
  const [needFilter, setNeedFilter] = useState<string>(initialNeed);
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  const updateFilters = (nextCountry: string, nextNeed: string) => {
    const p = new URLSearchParams();
    if (nextCountry && nextCountry !== 'ALL') p.set('country', nextCountry);
    if (nextNeed && nextNeed !== 'ALL') p.set('need', nextNeed);
    setSearchParams(p, { replace: true });
    if (nextCountry !== 'ALL' && nextCountry !== 'GLOBAL') {
      saveSessionCountry(nextCountry as CountrySelection);
    }
  };

  const canonicalProviderGoals = PUBLIC_7_GOALS.filter((g) =>
    ['find-financing', 'protect-my-business', 'expand-abroad', 'find-partner-subcontractor'].includes(g.id)
  );
  const legacyNeeds = BUSINESS_NEEDS.filter((n) => n.destination === 'insurance-financing');

  const matchesNeedAndType = (prov: Provider): boolean => {
    if (typeFilter !== 'ALL' && getProviderTypeCategory(prov.type) !== typeFilter) return false;
    if (needFilter !== 'ALL') {
      const mapped = CANONICAL_TO_LEGACY_NEED_MAP[needFilter];
      if (mapped) {
        return prov.products.some((prod) => prod.needIds.some((nid) => mapped.includes(nid)));
      }
      return prov.products.some((prod) => prod.needIds.includes(needFilter as NeedId));
    }
    return true;
  };

  const verifiedLocalForSelectedCountry = useMemo(() => {
    if (countryFilter === 'ALL' || countryFilter === 'OTHER' || countryFilter === 'GLOBAL') return [];
    return PROVIDERS_SEED.filter((p) => p.country === countryFilter && matchesNeedAndType(p));
  }, [countryFilter, needFilter, typeFilter]);

  const hasAnySeedForCountry = useMemo(() => {
    if (countryFilter === 'ALL' || countryFilter === 'OTHER' || countryFilter === 'GLOBAL') return true;
    return PROVIDERS_SEED.some((p) => p.country === countryFilter);
  }, [countryFilter]);

  const globalProviders = useMemo(() => {
    return PROVIDERS_SEED.filter((p) => p.country === 'GLOBAL' && matchesNeedAndType(p));
  }, [needFilter, typeFilter]);

  const allMatchingProviders = useMemo(() => {
    return PROVIDERS_SEED.filter((p) => matchesNeedAndType(p));
  }, [needFilter, typeFilter]);

  const showUnverifiedCountryFallback =
    countryFilter === 'OTHER' || (countryFilter !== 'ALL' && countryFilter !== 'GLOBAL' && !hasAnySeedForCountry);

  const renderProviderCard = (prov: Provider) => {
    const firstOffer = prov.products[0]?.covers || prov.products[0]?.name || strings.contactProviderToConfirm;
    return (
      <div
        key={prov.id}
        className="bg-white border border-[#E4DED2] rounded-[3px] p-5 flex flex-col justify-between gap-4"
      >
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {prov.country === 'GLOBAL' ? (
                <div className="w-7 h-5 rounded-[2px] bg-[#FAF8F3] border border-[#E4DED2] flex items-center justify-center shrink-0">
                  <Globe className="w-3.5 h-3.5 text-[#10233F]" />
                </div>
              ) : (
                <CountryFlag code={prov.country} />
              )}
              <div>
                <h3 className="font-display text-base font-semibold text-[#10233F]">{prov.name}</h3>
                <div className="text-xs text-[#1F2933]/65">
                  {getCountryDisplayName(prov.country, lang)} · {prov.type}
                </div>
              </div>
            </div>
          </div>

          <div className="text-xs text-[#1F2933]/80 leading-relaxed">
            <strong className="text-[#10233F]">{strings.whatItOffers}:</strong> {firstOffer}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {prov.products.map((prod) => (
              <span
                key={prod.name}
                className="px-2 py-0.5 rounded-[2px] bg-[#FAF8F3] border border-[#E4DED2] text-[11px] font-medium text-[#10233F]"
              >
                {prod.name}
              </span>
            ))}
          </div>
        </div>

        <div className="pt-3 border-t border-[#E4DED2] flex flex-wrap items-center justify-between gap-2">
          <Link
            to={`/providers/${prov.id}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-[3px] hover:bg-[#142C4B]"
          >
            <span>{strings.viewDetails}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#A07F4F]" />
          </Link>
          <a
            href={prov.website}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#10233F] border border-[#E4DED2] rounded-[3px] hover:border-[#10233F]"
          >
            <span>{strings.openOfficialWebsite}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    );
  };

  return (
    <SolutionsShell
      kicker={lang === 'fr' ? 'Répertoire vérifié' : 'Verified Directory'}
      title={strings.providerDirectoryTitle}
      subtitle={strings.providerDirectorySubtitle}
      breadcrumbs={[
        { label: strings.home, to: '/' },
        { label: strings.wizardHeading, to: '/find-solution' },
        { label: strings.providerDirectoryTitle },
      ]}
      backTo="/find-solution"
      lang={lang}
      onChangeLang={setLang}
    >
      {/* Filters */}
      <div className="bg-white border border-[#E4DED2] rounded-[3px] p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div>
          <label htmlFor="prov-filter-country" className="block font-semibold text-[#10233F] mb-1.5">
            {strings.filterCountry}
          </label>
          <select
            id="prov-filter-country"
            value={countryFilter}
            onChange={(e) => {
              const next = e.target.value;
              setCountryFilter(next);
              updateFilters(next, needFilter);
            }}
            className="w-full px-3 py-2 bg-white border border-[#E4DED2] rounded-[3px] text-[#10233F]"
          >
            <option value="ALL">{strings.allCountries}</option>
            {SUPPORTED_12_COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {lang === 'fr' ? c.nameFr : c.name}
              </option>
            ))}
            <option value="OTHER">{strings.otherCountry}</option>
            <option value="GLOBAL">{lang === 'fr' ? 'Fournisseurs internationaux (GLOBAL)' : 'International (GLOBAL)'}</option>
          </select>
        </div>

        <div>
          <label htmlFor="prov-filter-need" className="block font-semibold text-[#10233F] mb-1.5">
            {strings.filterNeed}
          </label>
          <select
            id="prov-filter-need"
            value={needFilter}
            onChange={(e) => {
              const next = e.target.value;
              setNeedFilter(next);
              updateFilters(countryFilter, next);
            }}
            className="w-full px-3 py-2 bg-white border border-[#E4DED2] rounded-[3px] text-[#10233F]"
          >
            <option value="ALL">{strings.allNeeds}</option>
            <optgroup label={lang === 'fr' ? 'Objectifs principaux' : 'Business Goals'}>
              {canonicalProviderGoals.map((g) => (
                <option key={g.id} value={g.id}>
                  {lang === 'fr' ? g.titleFr : g.title}
                </option>
              ))}
            </optgroup>
            <optgroup label={lang === 'fr' ? 'Besoins spécifiques' : 'Specific Situations'}>
              {legacyNeeds.map((n) => (
                <option key={n.id} value={n.id}>
                  {lang === 'fr' ? n.titleFr : n.title}
                </option>
              ))}
            </optgroup>
          </select>
        </div>

        <div>
          <label htmlFor="prov-filter-type" className="block font-semibold text-[#10233F] mb-1.5">
            {strings.filterType}
          </label>
          <select
            id="prov-filter-type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full px-3 py-2 bg-white border border-[#E4DED2] rounded-[3px] text-[#10233F]"
          >
            <option value="ALL">{strings.allTypes}</option>
            <option value="Private insurer">{strings.typePrivate}</option>
            <option value="Government export agency">{strings.typeAgency}</option>
            <option value="Other">{strings.typeOther}</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {countryFilter === 'ALL' ? (
        allMatchingProviders.length === 0 ? (
          <EmptyStateBlock
            title={lang === 'fr' ? 'Aucun fournisseur correspondant' : 'No matching providers'}
            description={
              lang === 'fr'
                ? 'Réinitialisez vos filtres pour afficher tous les fournisseurs vérifiés.'
                : 'Reset your filters to view all verified providers in the directory.'
            }
            actionLabel={lang === 'fr' ? 'Réinitialiser les filtres' : 'Reset filters'}
            onAction={() => {
              setCountryFilter('ALL');
              setNeedFilter('ALL');
              setTypeFilter('ALL');
              updateFilters('ALL', 'ALL');
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allMatchingProviders.map((prov) => renderProviderCard(prov))}
          </div>
        )
      ) : showUnverifiedCountryFallback ? (
        <div className="space-y-5">
          <div className="rounded-[3px] border border-[#A07F4F]/45 bg-[#FAF8F3] p-4 flex items-start gap-3 text-xs text-[#10233F]">
            <Info className="w-4 h-4 text-[#A07F4F] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">{strings.verifyingCountryMsg}</div>
              <p className="mt-1 text-[#1F2933]/80">
                {lang === 'fr'
                  ? 'En attendant la vérification locale pour ce pays, vous pouvez consulter les groupes internationaux ci-dessous et confirmer directement leur couverture.'
                  : 'While we verify local entities for this jurisdiction, you may review international groups below and confirm coverage directly.'}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-[#10233F]">
              {strings.globalProvidersHeading}
            </h2>
            {globalProviders.length === 0 ? (
              <EmptyStateBlock
                title={lang === 'fr' ? 'Aucun fournisseur international ne correspond à ce filtre' : 'No international providers match the selected filters'}
                description={lang === 'fr' ? 'Essayez un autre besoin ou réinitialisez les filtres.' : 'Try adjusting your business need or provider type filter.'}
                actionLabel={lang === 'fr' ? 'Voir tous les fournisseurs' : 'Show all'}
                onAction={() => {
                  setNeedFilter('ALL');
                  setTypeFilter('ALL');
                  updateFilters(countryFilter, 'ALL');
                }}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {globalProviders.map((prov) => renderProviderCard(prov))}
              </div>
            )}
          </div>
        </div>
      ) : countryFilter === 'GLOBAL' ? (
        <div className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-[#10233F]">
            {strings.globalProvidersHeading}
          </h2>
          {globalProviders.length === 0 ? (
            <EmptyStateBlock
              title={lang === 'fr' ? 'Aucun résultat' : 'No matching international providers'}
              description={lang === 'fr' ? 'Modifiez le filtre de besoin ou de type.' : 'Try selecting another business need or provider type.'}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {globalProviders.map((prov) => renderProviderCard(prov))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-[#10233F]">
              {getCountryDisplayName(countryFilter, lang)}
            </h2>
            {verifiedLocalForSelectedCountry.length === 0 ? (
              <EmptyStateBlock
                title={lang === 'fr' ? 'Aucun fournisseur local pour ces filtres' : 'No local providers match the selected filters'}
                description={
                  lang === 'fr'
                    ? 'Aucun fournisseur national ne correspond à ce besoin précis ; vérifiez les fournisseurs internationaux ci-dessous ou réinitialisez les filtres.'
                    : 'No country-specific provider matched this exact filter. Check the international providers below or clear the need filter.'
                }
                actionLabel={lang === 'fr' ? 'Effacer le filtre besoin' : 'Show all needs'}
                onAction={() => {
                  setNeedFilter('ALL');
                  setTypeFilter('ALL');
                  updateFilters(countryFilter, 'ALL');
                }}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {verifiedLocalForSelectedCountry.map((prov) => renderProviderCard(prov))}
              </div>
            )}
          </div>

          {globalProviders.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-[#E4DED2]">
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {strings.globalProvidersHeading}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {globalProviders.map((prov) => renderProviderCard(prov))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Cross-links to existing bank & guarantee directories (avoid duplication) */}
      <div className="bg-white border border-[#E4DED2] rounded-[3px] p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="text-[#1F2933]/80">
          {lang === 'fr'
            ? 'Vous cherchez plutôt une banque commerciale ou un fonds public de garantie ?'
            : 'Looking for commercial banks or public loan guarantee programmes in these 12 countries?'}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/guarantees/countries" className="font-semibold text-[#10233F] hover:underline">
            {lang === 'fr' ? 'Programmes publics de garantie →' : 'Country Guarantee Explorer →'}
          </Link>
          <Link to="/expansion/banks" className="font-semibold text-[#10233F] hover:underline">
            {lang === 'fr' ? 'Répertoire des banques (12 pays) →' : 'Bank Directory (12 Countries) →'}
          </Link>
        </div>
      </div>
    </SolutionsShell>
  );
};
