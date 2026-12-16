import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { DemoNoticeBanner, StatusText } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { formatMoney } from '../../utils/localization.ts';

export const InvestorDashboard: React.FC = () => {
  const { workspace, activeOrg, activeUser } = useWorkspace();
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

  const investments = workspace?.investments ?? [];
  const interests = workspace?.investmentInterests ?? [];
  const savedCount = activeOrg?.savedOpportunityIds?.length ?? 0;
  const pendingRequests = (workspace?.accessRequests ?? []).filter(
    (ar) => ar.requesterOrgId === workspace?.actor.organizationId && ar.status === 'pending'
  );

  return (
    <PortalLayout portalType="investor">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#10233F]">
              {tr('Investor Workspace', 'Espace Investisseur')} · {activeOrg?.name ?? tr('Investor', 'Investisseur')}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {activeOrg?.mandate?.investorType ?? tr('Institutional Investor', 'Investisseur institutionnel')} ·{' '}
              {tr('Mandate horizon', 'Horizon d’investissement')}{' '}
              {activeOrg?.mandate?.horizonYears ?? tr('3–6 years', '3–6 ans')} ·{' '}
              {activeOrg?.mandate?.returnPreference ?? tr('Configurable mandate', 'Mandat configurable')}
            </p>
          </div>
          <Link
            to="/investor/opportunities"
            className="px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] whitespace-nowrap shrink-0"
          >
            {tr('Discover opportunities', 'Découvrir les opportunités')}
          </Link>
        </div>

        <DemoNoticeBanner
          text={tr(
            'Investor Portal: Debt, equity, and revenue-based opportunities are separated with instrument disclosures. Expressions of interest are strictly non-binding; securities trading and custody are outside MVP scope.',
            'Portail Investisseur : les opportunités en dette, fonds propres et revenus sont distinguées avec leurs mentions propres. Les marques d’intérêt sont strictement non engageantes ; l’exécution ou la conservation de titres est hors périmètre.'
          )}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs text-slate-500">{tr('Eligible Opportunities', 'Opportunités éligibles')}</div>
            <div className="mt-2 font-mono text-2xl font-bold text-[#10233F] tabular-nums">
              {investments.length}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {investments.filter((i) => i.accessGrantedForViewer).length} {tr('access granted', 'accès accordé')} ·{' '}
              {investments.filter((i) => !i.accessGrantedForViewer).length} {tr('teaser only', 'aperçu seul')}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs text-slate-500">{tr('Pending Access Requests', 'Demandes d’accès en attente')}</div>
            <div className="mt-2 font-mono text-2xl font-bold text-[#9C7A3E] tabular-nums">
              {pendingRequests.length}
            </div>
            <div className="mt-1 text-xs text-slate-500">{tr('Awaiting business consent', 'En attente d’accord entreprise')}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs text-slate-500">{tr('Diligence Pipeline (Non-Binding)', 'Pipeline de due diligence (non engageant)')}</div>
            <div className="mt-2 font-mono text-2xl font-bold text-[#10233F] tabular-nums">
              {interests.length}
            </div>
            <div className="mt-1 text-xs text-slate-500">{tr('Non-binding interest records', 'Marques d’intérêt non engageantes')}</div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs text-slate-500">{tr('Saved Opportunities', 'Opportunités suivies')}</div>
            <div className="mt-2 font-mono text-2xl font-bold text-[#10233F] tabular-nums">
              {savedCount}
            </div>
            <div className="mt-1 text-xs text-slate-500">{tr('Shortlisted opportunities', 'Dossiers présélectionnés')}</div>
          </div>
        </div>

        {/* Mandate Fit Snapshot */}
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-[#10233F]">
            {tr('Configured Investment Mandate', 'Mandat d’investissement configuré')}
          </h2>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <div className="text-slate-500">{tr('Operating Markets', 'Zones géographiques')}</div>
              <div className="mt-1 font-medium text-[#10233F]">
                {(activeOrg?.mandate?.operatingMarkets ?? [tr('Global', 'International')]).join(', ')}
              </div>
            </div>
            <div>
              <div className="text-slate-500">{tr('Ticket Range', 'Fourchette de ticket')}</div>
              <div className="mt-1 font-mono font-semibold text-[#10233F]">
                {activeOrg?.mandate
                  ? `${formatMoney(activeOrg.mandate.minTicket, activeOrg.mandate.ticketCurrency, activeUser?.preferredLocale)} – ${formatMoney(activeOrg.mandate.maxTicket, activeOrg.mandate.ticketCurrency, activeUser?.preferredLocale)}`
                  : tr('Configurable', 'Configurable')}
              </div>
            </div>
            <div>
              <div className="text-slate-500">{tr('Accepted Currencies', 'Devises acceptées')}</div>
              <div className="mt-1 font-mono text-[#10233F]">
                {(activeOrg?.mandate?.acceptedCurrencies ?? ['USD', 'EUR']).join(', ')}
              </div>
            </div>
            <div>
              <div className="text-slate-500">{tr('Preferred Sectors', 'Secteurs ciblés')}</div>
              <div className="mt-1 text-[#10233F]">
                {(activeOrg?.mandate?.eligibleSectors ?? [tr('Technology', 'Technologie')]).join(', ')}
              </div>
            </div>
          </div>
        </div>

        {/* Active Diligence Pipeline */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#10233F]">
              {tr('Due Diligence Pipeline (Non-Binding Interests)', 'Pipeline de due diligence (marques d’intérêt)')}
            </h2>
            <Link to="/investor/opportunities" className="text-xs font-medium text-[#10233F] hover:underline">
              {tr('Explore all opportunities', 'Voir toutes les opportunités')}
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {interests.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">{tr('No active diligence items yet.', 'Aucun dossier en cours d’analyse.')}</div>
            ) : (
              interests.map((ii) => {
                const opp = investments.find((o) => o.id === ii.opportunityId);
                return (
                  <div key={ii.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-[#10233F]">
                        {opp?.title ?? ii.opportunityId}
                      </div>
                      <div className="mt-1 text-xs text-slate-600">
                        {tr('Indicative ticket:', 'Ticket indicatif :')}{' '}
                        <span className="font-mono font-medium">
                          {formatMoney(ii.indicativeTicket, ii.currency, activeUser?.preferredLocale)}
                        </span>{' '}
                        · {tr('Non-binding (not a commitment)', 'Non engageant (sans engagement ferme)')}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{ii.notes}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <StatusText label={translateStage(ii.pipelineStage)} tone="info" />
                      <Link
                        to={`/investor/opportunities/${ii.opportunityId}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#10233F] hover:text-[#9C7A3E]"
                      >
                        <span>{tr('Open diligence', 'Ouvrir le dossier')}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </PortalLayout>
  );
};
