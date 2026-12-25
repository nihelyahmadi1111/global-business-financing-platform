import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bookmark } from 'lucide-react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { DemoNoticeBanner, StatusText } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { formatLocalizedDateTime, formatMoney } from '../../utils/localization.ts';

export const InvestorPortfolio: React.FC = () => {
  const { workspace, activeUser, activeOrg, apiRequest, toast } = useWorkspace();
  const { lang, tr } = useLanguage();

  const translateStage = (stage: string) => {
    if (lang === 'en') return stage.replace(/_/g, ' ');
    const map: Record<string, string> = {
      screening: 'Pré-sélection',
      due_diligence: 'Due diligence',
      ic_review: 'Revue comité',
      non_binding_interest: 'Intérêt non engageant',
      passed: 'Écarté',
    };
    return map[stage] ?? stage.replace(/_/g, ' ');
  };

  const translateInstrument = (inst: string) => {
    if (lang === 'en') return inst.replace(/_/g, ' ');
    const map: Record<string, string> = {
      equity: 'Fonds propres',
      revenue_based: 'Sur revenus',
      debt: 'Dette privée',
      convertible: 'Convertible',
    };
    return map[inst] ?? inst.replace(/_/g, ' ');
  };
  const interests = workspace?.investmentInterests ?? [];
  const savedIds = new Set(activeOrg?.savedOpportunityIds ?? []);
  const savedOpportunities = (workspace?.investments ?? []).filter((o) => savedIds.has(o.id));

  const totalsByCurrency = interests.reduce<Record<string, { indicative: number; count: number }>>(
    (acc, i) => {
      if (!acc[i.currency]) acc[i.currency] = { indicative: 0, count: 0 };
      acc[i.currency].indicative += i.indicativeTicket;
      acc[i.currency].count += 1;
      return acc;
    },
    {}
  );

  const handleUnsave = async (itemId: string) => {
    try {
      await apiRequest('/api/opportunities/save', {
        method: 'POST',
        body: JSON.stringify({ itemId }),
      });
      toast(tr('Removed from saved opportunities.', 'Retiré des opportunités enregistrées.'), 'info');
    } catch {
      // handled
    }
  };

  return (
    <PortalLayout portalType="investor">
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#10233F]">
            {tr('Saved Opportunities & Non-Binding Interest Pipeline', 'Opportunités suivies & Pipeline d’intérêt non engageant')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {tr(
              'Track bookmarked deals and non-binding expressions of interest grouped strictly by currency.',
              'Suivez vos dossiers favoris et marques d’intérêt non engageantes ventilés strictement par devise.'
            )}
          </p>
        </div>

        <DemoNoticeBanner
          text={tr(
            'Non-Binding Pipeline Only: Expressions of interest recorded below are indicative research records—not executed securities transactions, fund transfers, or binding capital commitments.',
            'Pipeline non engageant uniquement : les marques d’intérêt ci-dessous sont des fiches d’étude indicatives et ne constituent ni des transactions exécutées, ni des transferts de fonds, ni des engagements fermes.'
          )}
        />

        {Object.keys(totalsByCurrency).length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {Object.entries(totalsByCurrency).map(([currency, agg]) => (
              <div key={currency} className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs text-slate-500">
                  {tr('Indicative Non-Binding Interest', 'Intérêt indicatif non engageant')} ({currency}) · {agg.count}{' '}
                  {agg.count === 1 ? tr('deal', 'dossier') : tr('deals', 'dossiers')}
                </div>
                <div className="mt-2 font-mono text-xl font-bold text-[#10233F] tabular-nums">
                  {formatMoney(agg.indicative, currency, activeUser?.preferredLocale)}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Saved Opportunities Shortlist */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#10233F]">
              {tr('Saved Opportunities', 'Opportunités enregistrées')} ({savedOpportunities.length})
            </h2>
            <Link to="/investor/opportunities" className="text-xs font-medium text-[#2563EB] hover:underline">
              {tr('Browse all opportunities', 'Parcourir toutes les opportunités')}
            </Link>
          </div>
          {savedOpportunities.length === 0 ? (
            <div className="p-6 text-xs text-slate-500">
              {tr(
                'No saved opportunities yet. Bookmark deals from the Investment Opportunities feed to track them here.',
                'Aucune opportunité enregistrée pour le moment. Ajoutez des dossiers en favoris depuis le flux d’opportunités pour les suivre ici.'
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {savedOpportunities.map((opp) => (
                <div key={opp.id} className="px-6 py-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="font-medium text-sm text-[#10233F]">
                      {opp.accessGrantedForViewer ? opp.title : opp.publicTeaser.anonymizedLabel}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {translateInstrument(opp.instrumentType)} · {opp.sector} · {opp.country} · {opp.publicTeaser.ticketRangeLabel}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleUnsave(opp.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>{tr('Remove', 'Retirer')}</span>
                    </button>
                    {opp.accessGrantedForViewer && (
                      <Link
                        to={`/investor/opportunities/${opp.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#10233F] rounded-lg"
                      >
                        <span>{tr('Open room', 'Ouvrir la salle')}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Non-Binding Interest Pipeline Table */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-semibold text-[#10233F]">
              {tr('Non-Binding Expressions of Interest', 'Marques d’intérêt non engageantes')} ({interests.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F6F8FB] text-xs font-medium text-slate-600">
                  <th className="py-3 px-4">{tr('Opportunity', 'Opportunité')}</th>
                  <th className="py-3 px-4 text-right">{tr('Indicative Ticket', 'Ticket indicatif')}</th>
                  <th className="py-3 px-4">{tr('Pipeline Stage', 'Étape')}</th>
                  <th className="py-3 px-4">{tr('Diligence Notes', 'Notes d’analyse')}</th>
                  <th className="py-3 px-4">{tr('Updated', 'Mis à jour')}</th>
                  <th className="py-3 px-4 text-right">{tr('Action', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {interests.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 px-4 text-xs text-slate-500 text-center">
                      {tr('No non-binding expressions of interest recorded yet.', 'Aucune marque d’intérêt enregistrée pour le moment.')}
                    </td>
                  </tr>
                ) : (
                  interests.map((item) => {
                    const opp = workspace?.investments.find((o) => o.id === item.opportunityId);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-mono text-xs text-slate-500">{item.opportunityId}</div>
                          <div className="font-medium text-[#10233F]">
                            {opp ? (opp.accessGrantedForViewer ? opp.title : opp.publicTeaser.anonymizedLabel) : item.opportunityId}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[#10233F]">
                          {formatMoney(item.indicativeTicket, item.currency, activeUser?.preferredLocale)}
                        </td>
                        <td className="py-3 px-4">
                          <StatusText label={translateStage(item.pipelineStage)} tone="info" />
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate">{item.notes || '—'}</td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums">
                          {formatLocalizedDateTime(item.updatedAt, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Link
                            to={`/investor/opportunities/${item.opportunityId}`}
                            className="text-xs font-medium text-[#2563EB] hover:underline"
                          >
                            {tr('Update', 'Mettre à jour')}
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
};

