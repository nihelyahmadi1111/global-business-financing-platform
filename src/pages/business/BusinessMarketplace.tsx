import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Compass, Info, RotateCcw, Search } from 'lucide-react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { ArchitecturalImage, PLATFORM_IMAGES } from '../../components/MediaVisuals.tsx';
import {
  FINANCING_TAXONOMY_ITEMS,
  MISSING_PROVIDER_INFO_TEXT,
  PLATFORM_FINANCING_DISCLAIMER,
  doesCountryMatchEligibility,
  doesProductMatchTaxonomy,
  getTaxonomyItemById,
} from '../../config/financingTaxonomy.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { PRIORITY_12_COUNTRIES } from '../../data/countryConfig.ts';
import { findWorldCountry } from '../../data/worldCountries.ts';
import { ALL_PLATFORM_CURRENCIES } from '../../utils/currencies.ts';
import { FINANCING_TYPE_LABELS, getFinancingTypeLabel } from '../../utils/localization.ts';

export const BusinessMarketplace: React.FC = () => {
  const { workspace } = useWorkspace();
  const { lang, tr } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const company = workspace?.companies[0];
  const companyCountryCode = company?.jurisdictionCode;

  const [countryFilter, setCountryFilter] = useState<string>(
    () => searchParams.get('country') || 'All'
  );
  const [typeFilter, setTypeFilter] = useState<string>(
    () => searchParams.get('type') || 'All'
  );
  const [taxonomyFilter, setTaxonomyFilter] = useState<string>(
    () => searchParams.get('taxonomyId') || 'All'
  );
  const [currencyFilter, setCurrencyFilter] = useState<string>(
    () => searchParams.get('currency') || 'All'
  );
  const [amountFilter, setAmountFilter] = useState<string>(
    () => searchParams.get('amount') || ''
  );
  const [searchText, setSearchText] = useState<string>('');

  const activeProducts = useMemo(
    () => (workspace?.products ?? []).filter((p) => p.active !== false),
    [workspace?.products]
  );

  const countryOptions = useMemo(() => {
    const map = new Map<string, string>();
    PRIORITY_12_COUNTRIES.forEach((c) => map.set(c.code, `${c.code} — ${c.name}`));
    activeProducts.forEach((p) => {
      p.eligibleCountries.forEach((entry) => {
        if (entry.toUpperCase() === 'ALL') return;
        const wc = findWorldCountry(entry);
        if (wc) {
          map.set(wc.code, `${wc.code} — ${wc.name}`);
        } else if (!map.has(entry)) {
          map.set(entry, entry);
        }
      });
    });
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [activeProducts]);

  const currencyOptions = useMemo(() => {
    const set = new Set<string>(ALL_PLATFORM_CURRENCIES.map((c) => c.code));
    activeProducts.forEach((p) => p.currencies.forEach((c) => set.add(c.toUpperCase())));
    return Array.from(set).sort();
  }, [activeProducts]);

  const parsedAmount = Number(amountFilter);
  const hasAmountFilter = amountFilter.trim() !== '' && Number.isFinite(parsedAmount) && parsedAmount > 0;

  const filteredProducts = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return activeProducts.filter((p) => {
      if (countryFilter !== 'All' && !doesCountryMatchEligibility(p.eligibleCountries, countryFilter)) {
        return false;
      }
      if (typeFilter !== 'All' && p.financingType !== typeFilter) {
        return false;
      }
      if (taxonomyFilter !== 'All' && !doesProductMatchTaxonomy(p, taxonomyFilter)) {
        return false;
      }
      if (
        currencyFilter !== 'All' &&
        p.currencies.length > 0 &&
        !p.currencies.some((c) => c.toUpperCase() === currencyFilter.toUpperCase())
      ) {
        return false;
      }
      if (hasAmountFilter && (p.minAmount > 0 || p.maxAmount > 0)) {
        if (p.maxAmount > 0 && parsedAmount > p.maxAmount) return false;
        if (p.minAmount > 0 && parsedAmount < p.minAmount) return false;
      }
      if (q) {
        const hay = `${p.name} ${p.lenderName} ${p.summary} ${getFinancingTypeLabel(p.financingType, lang)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    activeProducts,
    countryFilter,
    currencyFilter,
    hasAmountFilter,
    lang,
    parsedAmount,
    searchText,
    taxonomyFilter,
    typeFilter,
  ]);

  const activeTaxonomyObj = taxonomyFilter !== 'All' ? getTaxonomyItemById(taxonomyFilter) : undefined;
  const hasAnyFilter =
    countryFilter !== 'All' ||
    typeFilter !== 'All' ||
    taxonomyFilter !== 'All' ||
    currencyFilter !== 'All' ||
    hasAmountFilter ||
    searchText.trim() !== '';

  const clearFilters = () => {
    setCountryFilter('All');
    setTypeFilter('All');
    setTaxonomyFilter('All');
    setCurrencyFilter('All');
    setAmountFilter('');
    setSearchText('');
    setSearchParams({}, { replace: true });
  };

  return (
    <PortalLayout portalType="business">
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#10233F]">
              {tr('Lenders & Financing Products', 'Établissements & solutions de financement')}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {tr(
                'Browse participating banks and investors configured in this workspace and start a targeted credit request.',
                'Parcourez les banques et investisseurs configurés dans cet espace et initiez une demande ciblée.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {companyCountryCode && (
              <button
                type="button"
                onClick={() =>
                  setCountryFilter((prev) =>
                    prev === companyCountryCode ? 'All' : companyCountryCode
                  )
                }
                className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                  countryFilter === companyCountryCode
                    ? 'bg-[#10233F] text-white border-[#10233F]'
                    : 'bg-white text-[#10233F] border-slate-300 hover:bg-slate-50'
                }`}
              >
                {tr(
                  `Match my country (${companyCountryCode})`,
                  `Pays de mon entreprise (${companyCountryCode})`
                )}
              </button>
            )}
            <Link
              to="/business/financing/browse"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#10233F] bg-[#FAF8F3] border border-[#E4DED2] rounded-lg hover:border-[#10233F]"
            >
              <Compass className="w-3.5 h-3.5 text-[#9C7A3E]" />
              <span>{tr('Browse 26 mechanisms', 'Catalogue 26 mécanismes')}</span>
            </Link>
          </div>
        </div>

        {/* Exact Platform Disclaimer */}
        <div className="rounded-xl bg-[#FAF8F3] border border-[#E4DED2] px-4 py-3 text-xs text-[#10233F] flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[#9C7A3E] shrink-0 mt-0.5" />
          <span>{PLATFORM_FINANCING_DISCLAIMER[lang]}</span>
        </div>

        {activeTaxonomyObj && (
          <div className="rounded-xl bg-[#F6F8FB] border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <span className="text-slate-500">
                {tr('Filtered by financing mechanism:', 'Filtré par mécanisme :')}{' '}
              </span>
              <strong className="text-[#10233F]">
                {lang === 'fr' ? activeTaxonomyObj.name_fr : activeTaxonomyObj.name_en}
              </strong>
            </div>
            <Link
              to={`/business/financing/solutions/${activeTaxonomyObj.id}`}
              className="text-[#10233F] font-semibold underline"
            >
              {tr('View mechanism guide', 'Voir la fiche du mécanisme')}
            </Link>
          </div>
        )}

        {/* Filter Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
            <div className="lg:col-span-2 relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder={tr(
                  'Search institution or product name...',
                  'Rechercher un établissement ou produit...'
                )}
                className="w-full pl-8 pr-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              />
            </div>

            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              aria-label={tr('Filter by country', 'Filtrer par pays')}
            >
              <option value="All">{tr('All countries', 'Tous les pays')}</option>
              {countryOptions.map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              aria-label={tr('Filter by financing category', 'Filtrer par catégorie')}
            >
              <option value="All">{tr('All categories', 'Toutes catégories')}</option>
              {Object.keys(FINANCING_TYPE_LABELS).map((ft) => (
                <option key={ft} value={ft}>
                  {getFinancingTypeLabel(ft, lang)}
                </option>
              ))}
            </select>

            <select
              value={currencyFilter}
              onChange={(e) => setCurrencyFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              aria-label={tr('Filter by currency', 'Filtrer par devise')}
            >
              <option value="All">{tr('All currencies', 'Toutes devises')}</option>
              {currencyOptions.map((cur) => (
                <option key={cur} value={cur}>
                  {cur}
                </option>
              ))}
            </select>

            <input
              type="number"
              min={0}
              value={amountFilter}
              onChange={(e) => setAmountFilter(e.target.value)}
              placeholder={tr('Target amount (e.g. 250000)', 'Montant cible (ex. 250000)')}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg font-mono bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-500">
                {tr('Mechanism filter:', 'Mécanisme précis :')}
              </span>
              <select
                value={taxonomyFilter}
                onChange={(e) => setTaxonomyFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-[#F6F8FB] text-[#10233F]"
              >
                <option value="All">{tr('All 26 mechanisms', 'Tous les 26 mécanismes')}</option>
                {FINANCING_TAXONOMY_ITEMS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {lang === 'fr' ? item.name_fr : item.name_en}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-slate-600 font-medium">
                {filteredProducts.length}{' '}
                {tr('matching product(s)', 'produit(s) correspondant(s)')}
              </span>
              {hasAnyFilter && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#10233F] underline"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{tr('Reset filters', 'Réinitialiser')}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
            <div className="text-sm font-semibold text-[#10233F]">
              {MISSING_PROVIDER_INFO_TEXT[lang]}
            </div>
            <p className="text-xs text-slate-600 max-w-lg mx-auto leading-relaxed">
              {tr(
                'No configured institution product matches your current filter selection. You can reset the filters or create an Open Marketplace financing request so participating institutions can review your dossier.',
                'Aucun produit d’établissement configuré ne correspond à vos filtres actuels. Vous pouvez réinitialiser les filtres ou déposer une demande sur la Place de marché ouverte.'
              )}
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              {hasAnyFilter && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-4 py-2 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  {tr('Show all products', 'Afficher tous les produits')}
                </button>
              )}
              <Link
                to={`/business/financing-requests?wizard=open${
                  taxonomyFilter !== 'All' ? `&taxonomyId=${encodeURIComponent(taxonomyFilter)}` : ''
                }`}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
              >
                <span>{tr('Start Open Marketplace request', 'Créer une demande ouverte')}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#D6B178]" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredProducts.map((prod, idx) => {
              const matchesCompanyCountry = companyCountryCode
                ? doesCountryMatchEligibility(prod.eligibleCountries, companyCountryCode)
                : false;
              const hasAmounts = prod.minAmount > 0 || prod.maxAmount > 0;
              const targetTaxId =
                taxonomyFilter !== 'All'
                  ? taxonomyFilter
                  : prod.eligibleTaxonomyIds && prod.eligibleTaxonomyIds.length > 0
                  ? prod.eligibleTaxonomyIds[0]
                  : '';

              return (
                <div
                  key={prod.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="h-36 overflow-hidden relative">
                      <ArchitecturalImage
                        src={idx % 2 === 0 ? PLATFORM_IMAGES.bankFacade : PLATFORM_IMAGES.heroTower}
                        alt={prod.lenderName}
                        className="w-full h-full object-cover"
                      />
                      {matchesCompanyCountry && (
                        <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#10233F]/90 text-white text-[10px] font-medium">
                          <CheckCircle2 className="w-3 h-3 text-[#D6B178]" />
                          {tr(`Eligible (${companyCountryCode})`, `Éligible (${companyCountryCode})`)}
                        </span>
                      )}
                    </div>
                    <div className="p-5 space-y-2.5">
                      <div className="text-xs font-medium text-[#9C7A3E]">
                        {prod.lenderName} · {getFinancingTypeLabel(prod.financingType, lang)}
                      </div>
                      <h2 className="font-display text-base font-semibold text-[#10233F]">
                        {prod.name}
                      </h2>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {prod.summary || MISSING_PROVIDER_INFO_TEXT[lang]}
                      </p>
                      <div className="pt-2 border-t border-slate-100 space-y-1 text-[11px] text-slate-600">
                        <div className="text-xs text-[#10233F] font-mono tabular-nums font-medium">
                          {hasAmounts
                            ? `${prod.currencies[0] || ''} ${prod.minAmount.toLocaleString()} – ${
                                prod.maxAmount > 0 ? prod.maxAmount.toLocaleString() : '∞'
                              }`
                            : MISSING_PROVIDER_INFO_TEXT[lang]}
                        </div>
                        <div>
                          <span className="text-slate-500">{tr('Countries:', 'Pays :')}</span>{' '}
                          {prod.eligibleCountries.length > 0
                            ? prod.eligibleCountries.join(', ')
                            : MISSING_PROVIDER_INFO_TEXT[lang]}
                        </div>
                        <div>
                          <span className="text-slate-500">{tr('Currencies:', 'Devises :')}</span>{' '}
                          {prod.currencies.length > 0
                            ? prod.currencies.join(', ')
                            : MISSING_PROVIDER_INFO_TEXT[lang]}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="px-5 py-3.5 bg-[#F6F8FB] border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500 truncate">
                      {prod.indicativeTermRange || MISSING_PROVIDER_INFO_TEXT[lang]}
                    </span>
                    <Link
                      to={`/business/financing-requests?wizard=open&targetOrg=${encodeURIComponent(
                        prod.lenderOrgId
                      )}&type=${encodeURIComponent(prod.financingType)}${
                        targetTaxId ? `&taxonomyId=${encodeURIComponent(targetTaxId)}` : ''
                      }`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] shrink-0"
                    >
                      <span>{tr('Apply', 'Demander')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </PortalLayout>
  );
};

