import React from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  GitBranch,
  Info,
  Landmark,
  Scale,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { StatusText, getApplicationStatusTone } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { resolveDocumentChecklist } from '../../data/documentRequirementsConfig.ts';
import {
  FINANCING_FAMILIES,
  FINANCING_TAXONOMY_BY_ID,
  MISSING_PROVIDER_INFO_TEXT,
  PLATFORM_FINANCING_DISCLAIMER,
  getConfiguredProvidersForSolution,
  getTaxonomyItemById,
} from '../../config/financingTaxonomy.ts';
import { translateCanonicalDocStatus, translateDocCategory } from '../../i18n/portalCopy.ts';

export const FinancingSolutionPage: React.FC = () => {
  const { solutionId } = useParams<{ solutionId: string }>();
  const { lang, tr } = useLanguage();
  const { workspace } = useWorkspace();

  const acct = workspace?.actor.accountType;
  const portalType = acct === 'lender' ? 'lender' : acct === 'partner' ? 'partner' : 'business';
  const company = workspace?.companies[0];
  const countryCode = company?.jurisdictionCode || 'ALL';

  const item = solutionId ? getTaxonomyItemById(solutionId) : undefined;
  const family = item ? FINANCING_FAMILIES.find((f) => f.id === item.familyId) : undefined;

  if (!item) {
    return (
      <PortalLayout portalType={portalType}>
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-4">
          <h1 className="font-display text-xl font-bold text-[#10233F]">
            {tr('Financing mechanism not found', 'Mécanisme de financement introuvable')}
          </h1>
          <Link
            to="/business/financing/browse"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10233F] underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{tr('Back to all financing types', 'Retour au catalogue des financements')}</span>
          </Link>
        </div>
      </PortalLayout>
    );
  }

  const checklist = resolveDocumentChecklist({
    rules: workspace?.documentRequirementRules ?? [],
    documents: workspace?.documents ?? [],
    financingType: item.mappedFinancingType,
    countryCode,
  });

  const configuredProviders = getConfiguredProvidersForSolution(
    item.id,
    workspace?.products ?? [],
    company?.jurisdictionCode
  );

  const oftenCombined = item.relatedIds.filter((r) => r.relation === 'often combined with');
  const doNotConfuse = item.relatedIds.filter((r) => r.relation === 'do not confuse with');

  return (
    <PortalLayout portalType={portalType}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/business/financing/browse"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#10233F] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{tr('Browse by type', 'Parcourir par type')}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to={`/business/financing/compare?ids=${encodeURIComponent(item.id)}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#10233F] bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              <Scale className="w-3.5 h-3.5 text-[#9C7A3E]" />
              <span>{tr('Compare with others', 'Comparer avec d’autres')}</span>
            </Link>

            {portalType === 'business' && (
              <Link
                to={`/business/financing-requests?wizard=open&taxonomyId=${encodeURIComponent(item.id)}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
              >
                <span>{tr('Start a financing request', 'Démarrer une demande')}</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#D6B178]" />
              </Link>
            )}
          </div>
        </div>

        {/* Hero Summary */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono font-semibold text-[#9C7A3E]">
              {family?.code} · {lang === 'fr' ? family?.name_fr : family?.name_en}
            </span>
            <span className="px-2.5 py-0.5 rounded bg-[#F6F8FB] border border-slate-200 font-semibold text-[#10233F]">
              {lang === 'fr' ? item.nature_fr : item.nature}
            </span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#10233F]">
            {lang === 'fr' ? item.name_fr : item.name_en}
          </h1>

          <p className="text-sm text-slate-700 leading-relaxed max-w-3xl">
            {lang === 'fr' ? item.plainExplanation_fr : item.plainExplanation_en}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100 text-xs">
            <div className="p-3.5 rounded-xl bg-[#F6F8FB] border border-slate-200">
              <div className="text-slate-500 font-medium">{tr('Purpose', 'Objet')}</div>
              <div className="mt-1 font-semibold text-[#10233F]">
                {lang === 'fr' ? item.purpose_fr : item.purpose_en}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F6F8FB] border border-slate-200">
              <div className="text-slate-500 font-medium">{tr('Typical duration', 'Durée indicative')}</div>
              <div className="mt-1 font-semibold text-[#10233F]">
                {lang === 'fr' ? item.duration_fr : item.duration_en}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F6F8FB] border border-slate-200">
              <div className="text-slate-500 font-medium">{tr('Mechanism', 'Mécanisme')}</div>
              <div className="mt-1 font-semibold text-[#10233F]">
                {lang === 'fr' ? item.mechanism_fr : item.mechanism_en}
              </div>
            </div>
          </div>

          {item.countryOverlay && (
            <div className="p-4 rounded-xl bg-[#FAF8F3] border border-[#E4DED2] text-xs text-[#10233F] flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[#9C7A3E] shrink-0 mt-0.5" />
              <div>
                <strong>
                  {tr('Country specificity', 'Spécificité pays')} ({item.countryOverlay.countries.join(', ')}):
                </strong>{' '}
                {lang === 'fr' ? item.countryOverlay.note_fr : item.countryOverlay.note_en}
              </div>
            </div>
          )}
        </div>

        {/* Exact Platform Disclaimer */}
        <div className="rounded-xl border border-[#E4DED2] bg-white p-4 text-xs text-slate-700 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-[#9C7A3E] shrink-0 mt-0.5" />
          <span>{PLATFORM_FINANCING_DISCLAIMER[lang]}</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Considerations + Configured Providers + Complementary Modules */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <h2 className="font-display text-lg font-bold text-[#10233F]">
                {tr('Typical considerations (varies by institution)', 'Points d’attention courants (variables selon l’établissement)')}
              </h2>
              <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                {(lang === 'fr' ? item.typicalConsiderations_fr : item.typicalConsiderations_en).map(
                  (c) => (
                    <li key={c} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#9C7A3E] shrink-0 mt-0.5" />
                      <span>{c}</span>
                    </li>
                  )
                )}
              </ul>
            </div>

            {/* Configured Providers (strictly from workspace products — never invented) */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#10233F]">
                  {tr('Configured providers in this workspace', 'Établissements configurés dans cet espace')}
                </h2>
                <Link
                  to={`/business/marketplace?taxonomyId=${encodeURIComponent(item.id)}`}
                  className="text-xs font-semibold text-[#10233F] underline"
                >
                  {tr('View directory', 'Voir l’annuaire')}
                </Link>
              </div>

              {configuredProviders.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 text-xs text-slate-700 space-y-1">
                  <div className="font-semibold text-[#10233F]">
                    {MISSING_PROVIDER_INFO_TEXT[lang]}
                  </div>
                  <p className="text-slate-600">
                    {tr(
                      'No institution product is currently configured for this exact mechanism and country in the active demo workspace. You can still prepare your request and submit via Open Marketplace or direct bank invitation.',
                      'Aucun produit d’établissement n’est configuré pour ce mécanisme exact et ce pays dans cet espace. Vous pouvez néanmoins préparer votre dossier et le soumettre via la place de marché ou une sélection d’établissements.'
                    )}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {configuredProviders.map((prod) => {
                    const hasAmounts = prod.minAmount > 0 || prod.maxAmount > 0;
                    return (
                      <div
                        key={prod.id}
                        className="p-4 rounded-xl border border-slate-200 bg-[#F6F8FB] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="text-sm font-semibold text-[#10233F]">
                            {prod.lenderName} — {prod.name}
                          </div>
                          <div className="text-xs text-slate-600">
                            {tr('Countries:', 'Pays :')}{' '}
                            {prod.eligibleCountries.length > 0
                              ? prod.eligibleCountries.join(', ')
                              : MISSING_PROVIDER_INFO_TEXT[lang]}{' '}
                            · {tr('Currencies:', 'Devises :')}{' '}
                            {prod.currencies.length > 0
                              ? prod.currencies.join(', ')
                              : MISSING_PROVIDER_INFO_TEXT[lang]}
                          </div>
                          <div className="text-[11px] text-slate-600">
                            {tr('Ticket:', 'Montant :')}{' '}
                            {hasAmounts
                              ? `${prod.currencies[0] || ''} ${prod.minAmount.toLocaleString()} – ${
                                  prod.maxAmount > 0 ? prod.maxAmount.toLocaleString() : '∞'
                                }`
                              : MISSING_PROVIDER_INFO_TEXT[lang]}{' '}
                            · {tr('Term:', 'Durée :')}{' '}
                            {prod.indicativeTermRange || MISSING_PROVIDER_INFO_TEXT[lang]}
                          </div>
                        </div>
                        {portalType === 'business' && (
                          <Link
                            to={`/business/financing-requests?wizard=open&taxonomyId=${encodeURIComponent(item.id)}&targetOrg=${encodeURIComponent(prod.lenderOrgId)}`}
                            className="px-3.5 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256] shrink-0"
                          >
                            {tr('Apply to this institution', 'Soumettre à cet établissement')}
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Connections to Other Modules */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
              <h2 className="font-display text-lg font-bold text-[#10233F]">
                {tr('Connected workspace modules', 'Modules connectés de votre espace')}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <Link
                  to="/business/diagnostic"
                  className="p-3.5 rounded-xl bg-[#F6F8FB] border border-slate-200 hover:border-[#10233F] flex items-center justify-between gap-2"
                >
                  <span className="font-semibold text-[#10233F]">
                    {tr('Financial Diagnostic', 'Diagnostic financier')}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#9C7A3E]" />
                </Link>

                {item.supportsBusinessPlanLink && (
                  <Link
                    to="/business/business-plan"
                    className="p-3.5 rounded-xl bg-[#F6F8FB] border border-slate-200 hover:border-[#10233F] flex items-center justify-between gap-2"
                  >
                    <span className="font-semibold text-[#10233F]">
                      {tr('Business Plan & Projections', 'Business Plan & prévisionnel')}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#9C7A3E]" />
                  </Link>
                )}

                {item.requiresCollateralSection && (
                  <Link
                    to="/business/collateral"
                    className="p-3.5 rounded-xl bg-[#F6F8FB] border border-slate-200 hover:border-[#10233F] flex items-center justify-between gap-2"
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#10233F]">
                      <Landmark className="w-3.5 h-3.5 text-[#9C7A3E]" />
                      <span>{tr('Collateral Register', 'Registre des sûretés')}</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#9C7A3E]" />
                  </Link>
                )}

                {item.supportsGuaranteeComplement && (
                  <Link
                    to={`/guarantees/finder${company?.jurisdictionCode ? `?country=${company.jurisdictionCode}` : ''}`}
                    className="p-3.5 rounded-xl bg-[#F6F8FB] border border-slate-200 hover:border-[#10233F] flex items-center justify-between gap-2"
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#10233F]">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#9C7A3E]" />
                      <span>{tr('Credit Guarantees', 'Garanties de crédit')}</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#9C7A3E]" />
                  </Link>
                )}

                {item.supportsCreditInsuranceComplement && (
                  <Link
                    to="/guarantees/trade-protection"
                    className="p-3.5 rounded-xl bg-[#F6F8FB] border border-slate-200 hover:border-[#10233F] flex items-center justify-between gap-2"
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#10233F]">
                      <ShieldAlert className="w-3.5 h-3.5 text-[#9C7A3E]" />
                      <span>{tr('Credit Insurance', 'Assurance-crédit')}</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#9C7A3E]" />
                  </Link>
                )}

                {item.linksToTriangularFinancing && (
                  <Link
                    to="/collaboration/triangular-financing"
                    className="p-3.5 rounded-xl bg-[#F6F8FB] border border-slate-200 hover:border-[#10233F] flex items-center justify-between gap-2"
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#10233F]">
                      <GitBranch className="w-3.5 h-3.5 text-[#9C7A3E]" />
                      <span>{tr('Triangular Financing', 'Financement triangulaire')}</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#9C7A3E]" />
                  </Link>
                )}

                {item.linksToAcquisitionDueDiligence && (
                  <Link
                    to="/growth?intent=due-diligence"
                    className="p-3.5 rounded-xl bg-[#F6F8FB] border border-slate-200 hover:border-[#10233F] flex items-center justify-between gap-2"
                  >
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#10233F]">
                      <Building2 className="w-3.5 h-3.5 text-[#9C7A3E]" />
                      <span>{tr('Valuation & Due Diligence', 'Valorisation & Due diligence')}</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#9C7A3E]" />
                  </Link>
                )}
              </div>
            </div>

            {/* Relations: Often Combined With & Do Not Confuse With */}
            {(oftenCombined.length > 0 || doNotConfuse.length > 0) && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                {oftenCombined.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-[#10233F]">
                      {tr('Often combined with', 'Souvent combiné avec')}
                    </h3>
                    <div className="space-y-2">
                      {oftenCombined.map((rel) => {
                        const target = FINANCING_TAXONOMY_BY_ID[rel.id];
                        if (!target) return null;
                        return (
                          <Link
                            key={rel.id}
                            to={`/business/financing/solutions/${rel.id}`}
                            className="block p-3 rounded-xl bg-[#F6F8FB] border border-slate-200 hover:border-[#10233F] text-xs"
                          >
                            <div className="font-semibold text-[#10233F]">
                              {lang === 'fr' ? target.name_fr : target.name_en}
                            </div>
                            <div className="text-slate-600 mt-0.5">
                              {lang === 'fr' ? rel.note_fr : rel.note_en}
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}

                {doNotConfuse.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-[#10233F]">
                      {tr('Do not confuse with', 'À ne pas confondre avec')}
                    </h3>
                    <div className="space-y-2">
                      {doNotConfuse.map((rel) => {
                        const target = FINANCING_TAXONOMY_BY_ID[rel.id];
                        if (!target) return null;
                        return (
                          <Link
                            key={rel.id}
                            to={`/business/financing/solutions/${rel.id}`}
                            className="block p-3 rounded-xl bg-[#FAF8F3] border border-[#E4DED2] hover:border-[#10233F] text-xs"
                          >
                            <div className="font-semibold text-[#10233F]">
                              {lang === 'fr' ? target.name_fr : target.name_en}
                            </div>
                            <div className="text-slate-600 mt-0.5">
                              {lang === 'fr' ? rel.note_fr : rel.note_en}
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Live Document Centre Checklist */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[#9C7A3E]" />
                <h2 className="font-display text-base font-bold text-[#10233F]">
                  {tr('Required documents checklist', 'Pièces justificatives requises')}
                </h2>
              </div>
              <Link to="/documents" className="text-xs font-semibold text-[#10233F] underline">
                {tr('Document Centre', 'Centre documentaire')}
              </Link>
            </div>

            <div className="text-xs text-slate-600">
              {checklist.rule.title} ·{' '}
              <span className="font-mono">
                {checklist.counts.requiredTotal} {tr('required', 'requis')} ·{' '}
                {checklist.counts.optionalTotal} {tr('optional', 'optionnel')}
              </span>
            </div>

            <div className="space-y-2">
              {checklist.rows.map((row) => (
                <div
                  key={row.item.id}
                  className="p-3 rounded-xl bg-[#F6F8FB] border border-slate-200/80 flex items-start justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#10233F]">{row.item.label}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {translateDocCategory(row.item.category, lang)} ·{' '}
                      {row.item.required ? tr('Required', 'Requis') : tr('Optional', 'Optionnel')}
                    </div>
                  </div>
                  <StatusText
                    label={translateCanonicalDocStatus(row.status, lang)}
                    tone={getApplicationStatusTone(row.status)}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
};
