import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ExternalLink, Info, Landmark, Search } from 'lucide-react';
import { CountryFlag } from '../../components/expansion/CountryFlag.tsx';
import {
  ExpansionShell,
  VerificationLabel,
  useExpansionCatalog,
} from '../../components/expansion/ExpansionShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import type { DestinationCountryCode } from '../../types/expansion.ts';

function getInitials(name: string): string {
  const words = name.replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] || ''}${words[1][0] || ''}`.toUpperCase();
}

export const BankDirectoryPage: React.FC = () => {
  const { tr } = useLanguage();
  const { catalog } = useExpansionCatalog();
  const [searchParams] = useSearchParams();

  const initialCountry = (searchParams.get('country') || 'ALL').toUpperCase();
  const [countryFilter, setCountryFilter] = useState<string>(initialCountry);
  const [bankTypeFilter, setBankTypeFilter] = useState<string>('ALL');
  const [financingTypeFilter, setFinancingTypeFilter] = useState<string>('ALL');
  const [industryFilter, setIndustryFilter] = useState<string>('ALL');
  const [companySizeFilter, setCompanySizeFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const bankTypes = Array.from(new Set(catalog.banks.map((b) => b.institutionType)));

  const filteredBanks = useMemo(() => {
    return catalog.banks.filter((b) => {
      if (countryFilter !== 'ALL' && b.countryCode !== countryFilter) return false;
      if (bankTypeFilter !== 'ALL' && b.institutionType !== bankTypeFilter) return false;
      if (companySizeFilter !== 'ALL' && !b.supportedCompanySizes.includes(companySizeFilter as 'small' | 'medium' | 'large')) return false;
      if (financingTypeFilter !== 'ALL' && !b.financingTypesSupported.some((f) => f.toLowerCase().includes(financingTypeFilter.toLowerCase()))) {
        // Candidate institutions carry "Verify directly on official institution website" — keep visible only when ALL is chosen unless explicitly tagged
        if (financingTypeFilter !== 'ALL') return false;
      }
      if (industryFilter !== 'ALL' && !b.relevantSectors.toLowerCase().includes(industryFilter.toLowerCase()) && !b.relevantSectors.includes('Cross-sector')) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          b.institutionName.toLowerCase().includes(q) ||
          b.regulatorName.toLowerCase().includes(q) ||
          b.countryCode.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [bankTypeFilter, catalog.banks, companySizeFilter, countryFilter, financingTypeFilter, industryFilter, search]);

  return (
    <ExpansionShell
      title={tr('International Banking Directory (12 Countries)', 'Annuaire bancaire international (12 pays)')}
      subtitle={tr(
        'Structured directory of candidate commercial, corporate, SME, and public banking institutions operating across the 12 destination markets (including Switzerland), paired with official financial regulator registers.',
        'Annuaire structuré des banques commerciales, corporate, PME et publiques actives sur les 12 marchés cibles (dont la Suisse), avec liens vers les registres officiels des régulateurs.'
      )}
      countryCode={countryFilter !== 'ALL' ? (countryFilter as DestinationCountryCode) : undefined}
      actions={
        <Link
          to="/business/marketplace"
          className="px-4 py-2 text-xs font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] whitespace-nowrap shrink-0"
        >
          {tr('Open Participating Financing Marketplace', 'Accéder à la place de marché de financement')}
        </Link>
      }
    >
      {/* Important Distinction & Regulator Verification Notice */}
      <div className="p-4 rounded-xl bg-[#F6EFE2] border border-amber-300 text-xs text-[#102440] flex items-start gap-3">
        <Info className="w-4 h-4 text-[#A48449] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div>
            <strong>{tr('Candidate Institution Research Directory (Distinct from Financing Marketplace):', 'Annuaire de recherche bancaire (distinct de la place de marché) :')}</strong>{' '}
            {tr(
              'This directory lists candidate banks across the 12 target countries for market orientation. Participating lenders accepting live digital applications on this platform are managed separately in',
              'Cet annuaire recense les banques de référence dans les 12 pays cibles pour l’orientation marché. Les établissements partenaires acceptant des demandes numériques sur la plateforme figurent dans'
            )}{' '}
            <Link to="/business/marketplace" className="font-semibold underline">{tr('Banks & Products', 'Banques & Solutions')}</Link>.
          </div>
          <div className="text-slate-700">
            {tr(
              "No bank logos, direct contact details, or unverified lending product promises are fabricated. Confirm each institution's live regulatory status via FINMA (Switzerland), EBA / national EU registers, FDIC / OCC (US), or OSFI (Canada) before submitting onboarding requests.",
              'Aucun logo bancaire, contact direct ou promesse de financement non vérifiée n’est fabriqué. Vérifiez le statut réglementaire actif de chaque établissement auprès de la FINMA (Suisse), de l’ABE / registres nationaux UE, FDIC / OCC (États-Unis) ou BSIF (Canada) avant toute demande.'
            )}
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
          <div className="lg:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr('Search bank name or regulator...', 'Rechercher une banque ou un régulateur...')}
              className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
          <select
            aria-label={tr('Filter by country', 'Filtrer par pays')}
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white text-[#102440]"
          >
            <option value="ALL">{tr(`All 12 Countries (${catalog.banks.length})`, `Tous les 12 pays (${catalog.banks.length})`)}</option>
            {catalog.countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>
          <select
            aria-label={tr('Filter by bank type', 'Filtrer par type d’établissement')}
            value={bankTypeFilter}
            onChange={(e) => setBankTypeFilter(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white text-[#102440]"
          >
            <option value="ALL">{tr('All Institution Types', 'Tous types d’établissements')}</option>
            {bankTypes.map((bt) => (
              <option key={bt} value={bt}>{bt}</option>
            ))}
          </select>
          <select
            aria-label={tr('Filter by industry', 'Filtrer par secteur')}
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white text-[#102440]"
          >
            <option value="ALL">{tr('All Sectors', 'Tous secteurs')}</option>
            {catalog.industries.map((ind) => (
              <option key={ind.id} value={ind.name}>{ind.name}</option>
            ))}
          </select>
          <select
            aria-label={tr('Filter by company size', 'Filtrer par taille d’entreprise')}
            value={companySizeFilter}
            onChange={(e) => setCompanySizeFilter(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg bg-white text-[#102440]"
          >
            <option value="ALL">{tr('All Company Sizes', 'Toutes tailles d’entreprise')}</option>
            <option value="micro">{tr('Micro', 'Microentreprise')}</option>
            <option value="small">{tr('Small', 'Petite')}</option>
            <option value="medium">{tr('Medium', 'Moyenne')}</option>
            <option value="large">{tr('Large', 'Grande')}</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1 border-t border-slate-100">
          <span>
            {tr('Showing', 'Affichage de')} <strong className="text-[#102440] font-mono tabular-nums">{filteredBanks.length}</strong>{' '}
            {tr('candidate institutions', 'établissements recensés')}
          </span>
          <label className="inline-flex items-center gap-2">
            <span>{tr('Financing Filter:', 'Filtre financement :')}</span>
            <select
              value={financingTypeFilter}
              onChange={(e) => setFinancingTypeFilter(e.target.value)}
              className="px-2.5 py-1 border border-slate-300 rounded bg-white text-[#102440]"
            >
              <option value="ALL">{tr('Show all (verify products via official site)', 'Tout afficher (vérifier sur le site officiel)')}</option>
              <option value="Verify directly">{tr('Awaiting Official Product Verification', 'En attente de vérification officielle')}</option>
            </select>
          </label>
        </div>
      </div>

      {/* Bank Cards */}
      {filteredBanks.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2 text-xs text-slate-600">
          <Landmark className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="text-sm font-semibold text-[#102440]">
            {tr('No candidate banks match your current filters', 'Aucune banque ne correspond à vos critères')}
          </div>
          <button
            type="button"
            onClick={() => {
              setCountryFilter('ALL');
              setBankTypeFilter('ALL');
              setFinancingTypeFilter('ALL');
              setIndustryFilter('ALL');
              setCompanySizeFilter('ALL');
              setSearch('');
            }}
            className="mt-2 px-4 py-1.5 text-xs font-medium text-[#102440] border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            {tr('Reset Filters', 'Réinitialiser les filtres')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredBanks.map((bank) => {
            const countryObj = catalog.countries.find((c) => c.code === bank.countryCode);
            return (
              <div key={bank.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {/* Neutral monogram placeholder — never a fabricated bank logo */}
                    <div
                      className="w-11 h-11 rounded-lg bg-[#F6F8FB] border border-slate-200 flex items-center justify-center font-display font-bold text-sm text-[#102440] shrink-0"
                      title={tr('Institutional monogram (no fabricated bank logo)', 'Monogramme institutionnel (aucun logo fabriqué)')}
                    >
                      {getInitials(bank.institutionName)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <CountryFlag code={bank.countryCode} className="w-5 h-3.5 rounded-sm border border-slate-200" />
                        <h3 className="font-display text-sm font-bold text-[#102440]">{bank.institutionName}</h3>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {countryObj?.name ?? bank.countryCode} · {bank.institutionType}
                      </div>
                    </div>
                  </div>
                  <VerificationLabel status={bank.verificationStatus} date={bank.lastVerificationDate} />
                </div>

                <div className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200 space-y-1">
                  <div><strong className="text-[#102440]">{tr('Supervisory Authority:', 'Autorité de supervision :')}</strong> {bank.regulatorName}</div>
                  <div className="text-slate-600">{bank.regulatoryStatusNote}</div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-600">
                  <div><strong className="text-[#102440]">{tr('Corporate Banking:', 'Banque d’entreprise :')}</strong> {bank.corporateBankingServices}</div>
                  <div><strong className="text-[#102440]">{tr('SME Banking:', 'Services PME :')}</strong> {bank.smeBankingServices}</div>
                  <div><strong className="text-[#102440]">{tr('Corporate Lending:', 'Financements corporate :')}</strong> {bank.corporateLending}</div>
                  <div><strong className="text-[#102440]">{tr('International Services:', 'Opérations internationales :')}</strong> {bank.internationalFinancing}</div>
                  <div className="sm:col-span-2"><strong className="text-[#102440]">{tr('Relevant Sectors:', 'Secteurs couverts :')}</strong> {bank.relevantSectors}</div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <a
                    href={bank.officialWebsite}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#102440] hover:underline"
                  >
                    <span>{tr('Official Institution Portal', 'Site officiel de l’établissement')}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href={bank.regulatorRegisterUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-slate-600 hover:text-[#102440] hover:underline"
                  >
                    <span>{tr('Verify on Regulator Register', 'Vérifier au registre officiel')}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ExpansionShell>
  );
};
