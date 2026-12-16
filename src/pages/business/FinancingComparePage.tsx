import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Info, Scale } from 'lucide-react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { resolveDocumentChecklist } from '../../data/documentRequirementsConfig.ts';
import {
  FINANCING_FAMILIES,
  FINANCING_TAXONOMY_ITEMS,
  MISSING_PROVIDER_INFO_TEXT,
  PLATFORM_FINANCING_DISCLAIMER,
  getConfiguredProvidersForSolution,
  getTaxonomyItemById,
  type FinancingTaxonomyItem,
} from '../../config/financingTaxonomy.ts';

export const FinancingComparePage: React.FC = () => {
  const { lang, tr } = useLanguage();
  const { workspace } = useWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();

  const acct = workspace?.actor.accountType;
  const portalType = acct === 'lender' ? 'lender' : acct === 'partner' ? 'partner' : 'business';
  const company = workspace?.companies[0];
  const countryCode = company?.jurisdictionCode || 'ALL';
  const workspaceProducts = workspace?.products ?? [];

  const initialIds = (searchParams.get('ids') || '')
    .split(',')
    .map((s) => s.trim())
    .filter((id) => Boolean(getTaxonomyItemById(id)))
    .slice(0, 3);

  const [selectedIds, setSelectedIds] = useState<string[]>(
    initialIds.length > 0
      ? initialIds
      : ['revolving-credit-line', 'classic-factoring', 'equipment-leasing']
  );

  const items: FinancingTaxonomyItem[] = useMemo(
    () =>
      selectedIds
        .map((id) => getTaxonomyItemById(id))
        .filter((x): x is FinancingTaxonomyItem => Boolean(x)),
    [selectedIds]
  );

  const updateSlot = (slotIdx: number, nextId: string) => {
    const next = [...selectedIds];
    if (!nextId) {
      next.splice(slotIdx, 1);
    } else {
      next[slotIdx] = nextId;
    }
    const deduped = Array.from(new Set(next)).slice(0, 3);
    setSelectedIds(deduped);
    setSearchParams(deduped.length > 0 ? { ids: deduped.join(',') } : {}, { replace: true });
  };

  return (
    <PortalLayout portalType={portalType}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              to="/business/financing/browse"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10233F] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{tr('Back to financing catalogue', 'Retour au catalogue des financements')}</span>
            </Link>
            <h1 className="mt-2 font-display text-2xl font-bold text-[#10233F] flex items-center gap-2">
              <Scale className="w-5 h-5 text-[#9C7A3E]" />
              <span>{tr('Compare financing mechanisms', 'Comparer les mécanismes de financement')}</span>
            </h1>
          </div>
        </div>

        {/* Exact Platform Disclaimer */}
        <div className="rounded-xl border border-[#E4DED2] bg-white p-4 text-xs text-slate-700 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[#9C7A3E] shrink-0 mt-0.5" />
          <span>{PLATFORM_FINANCING_DISCLAIMER[lang]}</span>
        </div>

        {/* Selector for up to 3 mechanisms */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[0, 1, 2].map((slot) => (
            <div key={slot}>
              <label className="block text-xs font-semibold text-[#10233F] mb-1.5">
                {tr(`Option ${slot + 1}`, `Option ${slot + 1}`)}
              </label>
              <select
                value={selectedIds[slot] || ''}
                onChange={(e) => updateSlot(slot, e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-[#10233F]"
              >
                <option value="">{tr('None selected', 'Aucune sélection')}</option>
                {FINANCING_FAMILIES.map((fam) => (
                  <optgroup
                    key={fam.id}
                    label={`${fam.code} · ${lang === 'fr' ? fam.name_fr : fam.name_en}`}
                  >
                    {FINANCING_TAXONOMY_ITEMS.filter((i) => i.familyId === fam.id).map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {lang === 'fr' ? opt.name_fr : opt.name_en}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
          ))}
        </div>

        {/* Comparison Table */}
        {items.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#10233F] text-white">
                  <th className="p-4 w-48 font-semibold">{tr('Criterion', 'Critère')}</th>
                  {items.map((item) => (
                    <th key={item.id} className="p-4 min-w-[230px] font-display text-sm font-bold">
                      <Link
                        to={`/business/financing/solutions/${item.id}`}
                        className="hover:underline text-white"
                      >
                        {lang === 'fr' ? item.name_fr : item.name_en}
                      </Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="p-4 font-semibold text-[#10233F] bg-[#FAF8F3]">
                    {tr('Family', 'Famille')}
                  </td>
                  {items.map((item) => {
                    const fam = FINANCING_FAMILIES.find((f) => f.id === item.familyId);
                    return (
                      <td key={item.id} className="p-4 text-slate-700">
                        {fam?.code} · {lang === 'fr' ? fam?.name_fr : fam?.name_en}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#10233F] bg-[#FAF8F3]">
                    {tr('Nature', 'Nature')}
                  </td>
                  {items.map((item) => (
                    <td key={item.id} className="p-4 text-[#10233F] font-medium">
                      {lang === 'fr' ? item.nature_fr : item.nature}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#10233F] bg-[#FAF8F3]">
                    {tr('Purpose', 'Objet')}
                  </td>
                  {items.map((item) => (
                    <td key={item.id} className="p-4 text-slate-700 leading-relaxed">
                      {lang === 'fr' ? item.purpose_fr : item.purpose_en}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#10233F] bg-[#FAF8F3]">
                    {tr('Duration', 'Durée')}
                  </td>
                  {items.map((item) => (
                    <td key={item.id} className="p-4 text-slate-700">
                      {lang === 'fr' ? item.duration_fr : item.duration_en}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#10233F] bg-[#FAF8F3]">
                    {tr('Mechanism', 'Fonctionnement')}
                  </td>
                  {items.map((item) => (
                    <td key={item.id} className="p-4 text-slate-700 leading-relaxed">
                      {lang === 'fr' ? item.mechanism_fr : item.mechanism_en}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#10233F] bg-[#FAF8F3]">
                    {tr('Required documents', 'Pièces requises')}
                  </td>
                  {items.map((item) => {
                    const cl = resolveDocumentChecklist({
                      rules: workspace?.documentRequirementRules ?? [],
                      documents: workspace?.documents ?? [],
                      financingType: item.mappedFinancingType,
                      countryCode,
                    });
                    return (
                      <td key={item.id} className="p-4 text-slate-700 space-y-1">
                        <div className="font-semibold text-[#10233F]">
                          {cl.counts.requiredTotal} {tr('required', 'requis')} ·{' '}
                          {cl.counts.optionalTotal} {tr('optional', 'optionnel')}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {cl.rows
                            .filter((r) => r.item.required)
                            .slice(0, 3)
                            .map((r) => r.item.label)
                            .join(' · ')}
                        </div>
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-[#10233F] bg-[#FAF8F3]">
                    {tr('Configured providers', 'Établissements configurés')}
                  </td>
                  {items.map((item) => {
                    const providers = getConfiguredProvidersForSolution(
                      item.id,
                      workspaceProducts,
                      company?.jurisdictionCode
                    );
                    return (
                      <td key={item.id} className="p-4 text-slate-700">
                        {providers.length > 0
                          ? providers.map((p) => p.lenderName).join(', ')
                          : MISSING_PROVIDER_INFO_TEXT[lang]}
                      </td>
                    );
                  })}
                </tr>
                {portalType === 'business' && (
                  <tr>
                    <td className="p-4 font-semibold text-[#10233F] bg-[#FAF8F3]">
                      {tr('Action', 'Action')}
                    </td>
                    {items.map((item) => (
                      <td key={item.id} className="p-4">
                        <Link
                          to={`/business/financing-requests?wizard=open&taxonomyId=${encodeURIComponent(item.id)}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                        >
                          <span>{tr('Start a request', 'Démarrer une demande')}</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#D6B178]" />
                        </Link>
                      </td>
                    ))}
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PortalLayout>
  );
};
