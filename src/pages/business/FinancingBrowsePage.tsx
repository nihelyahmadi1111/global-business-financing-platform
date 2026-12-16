import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  Info,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { useGuide } from '../../components/guide/GuideContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import {
  FINANCING_FAMILIES,
  FINANCING_TAXONOMY_ITEMS,
  MISSING_PROVIDER_INFO_TEXT,
  PLATFORM_FINANCING_DISCLAIMER,
  getConfiguredProvidersForSolution,
  type FinancingFamilyId,
} from '../../config/financingTaxonomy.ts';

export const FinancingBrowsePage: React.FC = () => {
  const { lang, tr } = useLanguage();
  const { workspace } = useWorkspace();
  const { openGuide } = useGuide();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialFam = (searchParams.get('family') as FinancingFamilyId | null) || 'ALL';
  const [selectedFamily, setSelectedFamily] = useState<'ALL' | FinancingFamilyId>(
    ['A', 'B', 'C', 'D', 'E', 'F'].includes(initialFam) ? initialFam : 'ALL'
  );
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const acct = workspace?.actor.accountType;
  const portalType = acct === 'lender' ? 'lender' : acct === 'partner' ? 'partner' : 'business';
  const companyCountry = workspace?.companies[0]?.jurisdictionCode;
  const workspaceProducts = workspace?.products ?? [];

  const handleFamilySelect = (fam: 'ALL' | FinancingFamilyId) => {
    setSelectedFamily(fam);
    if (fam === 'ALL') {
      searchParams.delete('family');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ family: fam }, { replace: true });
    }
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(0, 3)
    );
  };

  const visibleFamilies = useMemo(
    () =>
      selectedFamily === 'ALL'
        ? FINANCING_FAMILIES
        : FINANCING_FAMILIES.filter((f) => f.id === selectedFamily),
    [selectedFamily]
  );

  return (
    <PortalLayout portalType={portalType}>
      <div className="space-y-6">
        {/* Header */}
        <div className="bg-[#10233F] text-white rounded-2xl p-6 sm:p-8 border border-[#142C4B]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2 max-w-3xl">
              <div className="text-xs font-semibold text-[#D6B178] uppercase tracking-wider">
                {tr('Financing Catalogue · 6 Families · 26 Mechanisms', 'Catalogue financement · 6 familles · 26 mécanismes')}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                {tr('Browse financing by type', 'Parcourir les financements par type')}
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                {tr(
                  'Explore debt, receivables, asset-backed, leasing, international trade, and equity/hybrid mechanisms. Guarantees and insurance remain separate in Guarantees & Protection.',
                  'Explorez les crédits, créances, financements d’actifs, crédit-bail, commerce international et fonds propres/hybrides. Les garanties et assurances restent distinctes dans Garanties & Protection.'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {portalType === 'business' && (
                <button
                  type="button"
                  onClick={() => openGuide('business', { startFinancingJourney: true })}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#10233F] bg-[#FAF8F3] rounded-lg hover:bg-white transition-colors"
                >
                  <Compass className="w-4 h-4 text-[#9C7A3E]" />
                  <span>{tr('Help me choose (3-step guide)', 'M’aider à choisir (guide 3 étapes)')}</span>
                </button>
              )}

              {portalType === 'business' && (
                <Link
                  to="/business/financing-requests?wizard=open"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#B89555] rounded-lg hover:bg-[#a68449] transition-colors"
                >
                  <span>{tr('Start a request', 'Démarrer une demande')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Exact Platform Disclaimer */}
        <div className="rounded-xl border border-[#E4DED2] bg-white p-4 text-xs text-slate-700 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[#9C7A3E] shrink-0 mt-0.5" />
          <span>{PLATFORM_FINANCING_DISCLAIMER[lang]}</span>
        </div>

        {/* Family Filter Bar + Sticky Compare Control */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleFamilySelect('ALL')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                selectedFamily === 'ALL'
                  ? 'bg-[#10233F] text-white border-[#10233F]'
                  : 'bg-white text-[#10233F] border-slate-200 hover:border-[#10233F]'
              }`}
            >
              {tr('All 6 families (26)', 'Les 6 familles (26)')}
            </button>
            {FINANCING_FAMILIES.map((fam) => (
              <button
                key={fam.id}
                type="button"
                onClick={() => handleFamilySelect(fam.id)}
                className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                  selectedFamily === fam.id
                    ? 'bg-[#10233F] text-white border-[#10233F]'
                    : 'bg-white text-[#10233F] border-slate-200 hover:border-[#10233F]'
                }`}
              >
                {fam.id}. {lang === 'fr' ? fam.name_fr : fam.name_en}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              navigate(
                compareIds.length > 0
                  ? `/business/financing/compare?ids=${encodeURIComponent(compareIds.join(','))}`
                  : '/business/financing/compare'
              )
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#10233F] bg-white border border-[#10233F] rounded-lg hover:bg-[#F6F8FB] shrink-0"
          >
            <Scale className="w-3.5 h-3.5 text-[#9C7A3E]" />
            <span>
              {tr(`Compare (${compareIds.length}/3)`, `Comparer (${compareIds.length}/3)`)}
            </span>
          </button>
        </div>

        {/* Families & 26 Mechanisms */}
        <div className="space-y-8">
          {visibleFamilies.map((family) => {
            const items = FINANCING_TAXONOMY_ITEMS.filter((i) => i.familyId === family.id);
            return (
              <section key={family.id} className="space-y-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-semibold text-[#9C7A3E]">
                        {family.code}
                      </span>
                      <h2 className="font-display text-xl font-bold text-[#10233F]">
                        {lang === 'fr' ? family.name_fr : family.name_en}
                      </h2>
                    </div>
                    <span className="text-xs font-mono text-slate-500">
                      {items.length} {tr('mechanisms', 'mécanismes')}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    <strong className="text-[#10233F]">
                      {tr('When is this right for you?', 'Quand est-ce adapté ?')}
                    </strong>{' '}
                    {lang === 'fr' ? family.whenRight_fr : family.whenRight_en}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {items.map((item) => {
                    const checked = compareIds.includes(item.id);
                    const providers = getConfiguredProvidersForSolution(
                      item.id,
                      workspaceProducts,
                      companyCountry
                    );

                    return (
                      <div
                        key={item.id}
                        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#10233F] transition-colors"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <span className="px-2 py-0.5 rounded bg-[#F6F8FB] border border-slate-200 text-[11px] font-medium text-[#10233F]">
                              {lang === 'fr' ? item.nature_fr : item.nature}
                            </span>
                            <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCompare(item.id)}
                                className="rounded border-slate-300 text-[#10233F]"
                              />
                              <span>{tr('Compare', 'Comparer')}</span>
                            </label>
                          </div>

                          <Link
                            to={`/business/financing/solutions/${item.id}`}
                            className="block font-display text-base font-bold text-[#10233F] hover:underline"
                          >
                            {lang === 'fr' ? item.name_fr : item.name_en}
                          </Link>

                          <p className="text-xs text-slate-600 leading-relaxed">
                            {lang === 'fr' ? item.purpose_fr : item.purpose_en}
                          </p>

                          <div className="pt-1 text-[11px] text-slate-500 space-y-1">
                            <div>
                              <strong className="text-[#10233F]">{tr('Duration:', 'Durée :')}</strong>{' '}
                              {lang === 'fr' ? item.duration_fr : item.duration_en}
                            </div>
                            <div>
                              <strong className="text-[#10233F]">{tr('Providers:', 'Établissements :')}</strong>{' '}
                              {providers.length > 0
                                ? providers.map((p) => p.lenderName).join(', ')
                                : MISSING_PROVIDER_INFO_TEXT[lang]}
                            </div>
                          </div>

                          {item.countryOverlay && (
                            <div className="p-2.5 rounded-lg bg-[#FAF8F3] border border-[#E4DED2] text-[11px] text-[#10233F]">
                              <strong>{item.countryOverlay.countries.join(', ')}:</strong>{' '}
                              {lang === 'fr'
                                ? item.countryOverlay.note_fr
                                : item.countryOverlay.note_en}
                            </div>
                          )}
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                          <Link
                            to={`/business/financing/solutions/${item.id}`}
                            className="font-semibold text-[#10233F] hover:underline"
                          >
                            {tr('Details & documents', 'Fiche & pièces')}
                          </Link>

                          {portalType === 'business' && (
                            <Link
                              to={`/business/financing-requests?wizard=open&taxonomyId=${item.id}`}
                              className="inline-flex items-center gap-1 font-semibold text-[#9C7A3E] hover:text-[#10233F]"
                            >
                              <span>{tr('Start request', 'Démarrer')}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {/* Clear Separation Callout to Guarantees & Protection */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#9C7A3E] shrink-0 mt-0.5" />
            <div className="text-xs text-slate-600 space-y-1">
              <div className="font-semibold text-[#10233F]">
                {tr(
                  'Looking for credit guarantees or trade credit insurance?',
                  'Vous recherchez une garantie de crédit ou une assurance-crédit ?'
                )}
              </div>
              <p>
                {tr(
                  'Guarantees and insurance protect or support a financing facility — they are managed separately under Guarantees & Protection.',
                  'Les garanties et assurances protègent ou complètent un financement ; elles sont gérées séparément dans Garanties & Protection.'
                )}
              </p>
            </div>
          </div>
          <Link
            to="/guarantees/finder"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50 shrink-0"
          >
            <span>{tr('Open Credit Guarantees', 'Ouvrir les garanties de crédit')}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#9C7A3E]" />
          </Link>
        </div>
      </div>
    </PortalLayout>
  );
};
