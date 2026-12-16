import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, History, Layers, Landmark } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.tsx';
import type { GuideRole } from '../../config/guideFlowsConfig.ts';
import { useGuide } from './GuideContext.tsx';

export const DashboardGuideCard: React.FC<{
  portalRole: GuideRole;
}> = ({ portalRole }) => {
  const { lang, tr } = useLanguage();
  const { openGuide, triggerFullMenu, recentPaths } = useGuide();

  const subtitle =
    portalRole === 'lender'
      ? tr(
          'Answer 2 short questions to jump directly to pending applications, financial spreads, document requests, collateral, or product rules.',
          'Répondez à 2 questions rapides pour accéder directement aux dossiers en attente, à l’analyse entreprise, aux demandes de pièces, aux sûretés ou aux produits.'
        )
      : portalRole === 'partner'
      ? tr(
          'Answer 2 short questions to open shared client financials, prepare due diligence files, support financing dossiers, or message clients.',
          'Répondez à 2 questions rapides pour consulter les états financiers partagés, préparer une due diligence ou accompagner un dossier de financement.'
        )
      : tr(
          'Use the guided journey to identify suitable financing across 26 mechanisms, or jump directly to diagnostics, protection, collaboration, or documents.',
          'Utilisez le parcours guidé pour identifier un financement adapté parmi 26 mécanismes, ou accédez au diagnostic, aux garanties, aux partenariats ou aux documents.'
        );

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#9C7A3E]">
            <Compass className="w-3.5 h-3.5" />
            <span>{tr('Guided Navigation', 'Orientation guidée')}</span>
          </div>
          <h2 className="font-display text-lg font-bold text-[#10233F]">
            {tr('What would you like to achieve today?', 'Que souhaitez-vous accomplir aujourd’hui ?')}
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {portalRole === 'business' && (
            <button
              type="button"
              onClick={() => openGuide('business', { startFinancingJourney: true })}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256] transition-colors whitespace-nowrap"
            >
              <Landmark className="w-3.5 h-3.5 text-[#D6B178]" />
              <span>{tr('Find financing (3-step guide)', 'Trouver un financement (3 étapes)')}</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#D6B178]" />
            </button>
          )}

          <button
            type="button"
            onClick={() => openGuide(portalRole)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              portalRole === 'business'
                ? 'text-[#10233F] bg-[#FAF8F3] border border-[#E4DED2] hover:border-[#10233F]'
                : 'text-white bg-[#10233F] hover:bg-[#183256]'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-[#9C7A3E]" />
            <span>{tr('Guide me', 'Me guider')}</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#9C7A3E]" />
          </button>

          <button
            type="button"
            onClick={triggerFullMenu}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-[#10233F] bg-[#F6F8FB] border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5 text-[#9C7A3E]" />
            <span>{tr('Show me the full menu', 'Menu complet')}</span>
          </button>
        </div>
      </div>

      {recentPaths.length > 0 && (
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 text-slate-500 font-medium mr-1">
            <History className="w-3.5 h-3.5" />
            <span>{tr('Recent & saved:', 'Récents et enregistrés :')}</span>
          </span>
          {recentPaths.map((item) => (
            <Link
              key={item.url}
              to={item.url}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#FAF8F3] border border-[#E4DED2] text-[#10233F] hover:border-[#10233F] transition-colors"
            >
              <span className="truncate max-w-[260px]">
                {lang === 'fr' ? item.label_fr : item.label_en}
              </span>
              <ArrowRight className="w-3 h-3 text-[#9C7A3E]" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
