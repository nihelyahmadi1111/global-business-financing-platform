import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, CheckCircle2, Circle } from 'lucide-react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { DemoNoticeBanner } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { formatMoney } from '../../utils/localization.ts';

export const InvestorOpportunityDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { workspace, activeOrg, activeUser, apiRequest, toast } = useWorkspace();
  const { lang, tr } = useLanguage();

  const translateInstrument = (inst: string) => {
    if (lang === 'en') return inst.replace(/_/g, ' ');
    const map: Record<string, string> = {
      equity: 'Fonds propres / Capital',
      revenue_based: 'Financement basé sur les revenus',
      debt: 'Dette privée',
      convertible: 'Instrument convertible',
    };
    return map[inst] ?? inst.replace(/_/g, ' ');
  };

  const opp = workspace?.investments.find((o) => o.id === id);
  const existingInterest = workspace?.investmentInterests.find((i) => i.opportunityId === id);
  const company = workspace?.companies.find((c) => c.id === opp?.companyId);
  const metric = workspace?.financialMetrics.find((m) => m.companyId === opp?.companyId);

  const [localChecklist, setLocalChecklist] = useState(opp?.diligenceChecklist ?? []);
  const [ticketAmount, setTicketAmount] = useState<number>(existingInterest?.indicativeTicket ?? opp?.minTicket ?? 250000);
  const [pipelineStage, setPipelineStage] = useState(existingInterest?.pipelineStage ?? 'due_diligence');
  const [notes, setNotes] = useState(existingInterest?.notes ?? '');

  if (!opp) {
    return (
      <PortalLayout portalType="investor">
        <div className="bg-white border border-slate-200 rounded-xl p-8">
          <div className="text-sm text-slate-600">{tr('Opportunity not found.', 'Opportunité introuvable.')}</div>
          <Link to="/investor/opportunities" className="mt-3 inline-block text-sm text-[#10233F] underline">
            {tr('Back to opportunities', 'Retour aux opportunités')}
          </Link>
        </div>
      </PortalLayout>
    );
  }

  const isSaved = (activeOrg?.savedOpportunityIds ?? []).includes(opp.id);

  const toggleItem = (itemId: string) => {
    setLocalChecklist((prev) =>
      prev.map((it) => (it.id === itemId ? { ...it, completed: !it.completed } : it))
    );
  };

  const handleToggleSave = async () => {
    try {
      const res = await apiRequest<{ saved: boolean }>('/api/opportunities/save', {
        method: 'POST',
        body: JSON.stringify({ itemId: opp.id }),
      });
      toast(
        res.saved
          ? tr('Saved to your investor shortlist.', 'Ajouté à votre sélection investisseur.')
          : tr('Removed from saved shortlist.', 'Retiré de votre sélection.'),
        'info'
      );
    } catch {
      // handled
    }
  };

  const handleSaveInterest = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/api/investor/interest', {
      method: 'POST',
      body: JSON.stringify({
        opportunityId: opp.id,
        indicativeTicket: ticketAmount,
        currency: opp.currency,
        pipelineStage,
        notes,
      }),
    });
    toast(tr('Recorded non-binding expression of interest.', 'Marque d’intérêt non engageante enregistrée.'), 'success');
  };

  return (
    <PortalLayout portalType="investor">
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link
              to="/investor/opportunities"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#10233F]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{tr('Back to opportunities', 'Retour aux opportunités')}</span>
            </Link>
            <h1 className="mt-2 font-display text-2xl font-bold text-[#10233F]">{opp.title}</h1>
            <p className="mt-1 text-sm text-slate-600">
              {tr('Instrument:', 'Instrument :')} <span className="font-semibold text-[#10233F]">{translateInstrument(opp.instrumentType)}</span> ·{' '}
              {opp.sector} · {opp.country} · {tr('Target', 'Objectif')} {formatMoney(opp.targetAmount, opp.currency, activeUser?.preferredLocale)}
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggleSave}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border transition-colors ${
              isSaved
                ? 'bg-[#10233F] text-white border-[#10233F]'
                : 'bg-white text-[#10233F] border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{isSaved ? tr('Saved in shortlist', 'Dans votre sélection') : tr('Save opportunity', 'Enregistrer l’opportunité')}</span>
          </button>
        </div>

        <DemoNoticeBanner tone="warning" text={`${tr('Instrument Risk Disclosure:', 'Mention sur les risques de l’instrument :')} ${opp.riskDisclosures}`} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Due Diligence & Financials */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Company & Financial Snapshot', 'Aperçu entreprise & données financières')}
              </h2>
              {!opp.accessGrantedForViewer ? (
                <p className="text-sm text-slate-600">
                  {tr(
                    'Confidential financials are hidden until the business approves access.',
                    'Les états financiers confidentiels restent masqués jusqu’à l’accord de l’entreprise.'
                  )}
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm pt-2 border-t border-slate-100">
                  <div>
                    <div className="text-xs text-slate-500">{tr('Legal Entity', 'Raison sociale')}</div>
                    <div className="font-medium text-[#10233F]">{company?.legalName}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">{tr('Revenue', 'Chiffre d’affaires')} ({metric?.reportingPeriod})</div>
                    <div className="font-mono font-semibold text-[#10233F] tabular-nums">
                      {metric ? formatMoney(metric.revenue, metric.currency, activeUser?.preferredLocale) : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">{tr('EBITDA Margin', 'Marge d’EBITDA')}</div>
                    <div className="font-mono font-semibold text-[#10233F] tabular-nums">
                      {metric ? `${metric.ebitdaMarginPct.toFixed(1)}%` : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">{tr('Operating Cash Flow', 'Flux de trésorerie d’exploitation')}</div>
                    <div className="font-mono font-semibold text-[#10233F] tabular-nums">
                      {metric ? formatMoney(metric.operatingCashFlow, metric.currency, activeUser?.preferredLocale) : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">{tr('Target Return / Structure', 'Rendement cible / Structure')}</div>
                    <div className="text-xs text-[#10233F]">{opp.targetReturnRange}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">{tr('Min Ticket', 'Ticket minimum')}</div>
                    <div className="font-mono text-xs text-[#10233F]">
                      {formatMoney(opp.minTicket, opp.currency, activeUser?.preferredLocale)}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {tr('Due Diligence Checklist', 'Liste de contrôle due diligence')}
              </h2>
              {localChecklist.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {tr('Checklist unlocks once data room access is granted.', 'La liste est accessible une fois l’accès data room accordé.')}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {localChecklist.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleItem(item.id)}
                      className="w-full text-left flex items-start gap-3 p-3 rounded-lg border border-slate-200 hover:bg-slate-50"
                    >
                      {item.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="text-xs font-semibold text-[#10233F]">{item.label}</div>
                        <div className="text-[11px] text-slate-500">{item.notes}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Non-Binding Interest Pipeline & Regulatory Boundary */}
          <div className="lg:col-span-5 space-y-6">
            <form onSubmit={handleSaveInterest} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#10233F]">
                  {tr('Express Non-Binding Interest', 'Exprimer un intérêt non engageant')}
                </h2>
                <span className="text-[11px] font-medium text-[#9C7A3E]">{tr('Non-binding only', 'Non engageant uniquement')}</span>
              </div>
              <p className="text-xs text-slate-500">
                {tr(
                  'Recording interest updates your diligence pipeline. It is NOT a binding commitment, securities order, or executed transaction.',
                  'L’enregistrement met à jour votre pipeline d’analyse. Il ne constitue NI un engagement ferme, NI un ordre sur titres, NI une transaction exécutée.'
                )}
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {tr('Indicative Ticket', 'Ticket indicatif')} ({opp.currency})
                  </label>
                  <input
                    type="number"
                    value={ticketAmount}
                    onChange={(e) => setTicketAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Pipeline Stage', 'Étape du suivi')}</label>
                  <select
                    value={pipelineStage}
                    onChange={(e) => setPipelineStage(e.target.value as typeof pipelineStage)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="screening">{tr('Screening', 'Pré-sélection')}</option>
                    <option value="due_diligence">{tr('Due diligence', 'Due diligence')}</option>
                    <option value="ic_review">{tr('IC review', 'Revue comité')}</option>
                    <option value="non_binding_interest">{tr('Non-binding interest', 'Intérêt non engageant')}</option>
                    <option value="passed">{tr('Passed', 'Écarté')}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Analyst Notes', 'Notes d’analyse')}</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={tr(
                    'Record diligence thesis, risks, and valuation/coupon observations...',
                    'Consignez la thèse d’investissement, les risques et vos observations de valorisation ou de taux...'
                  )}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <button
                type="submit"
                className="w-full px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
              >
                {tr('Save non-binding interest & notes', 'Enregistrer la marque d’intérêt & notes')}
              </button>
            </form>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5">
              <h3 className="font-display text-sm font-semibold text-[#10233F]">
                {tr('Regulatory Scope Boundary', 'Périmètre réglementaire')}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {tr(
                  'This MVP intentionally excludes securities trading, fund custody, payment settlement, and binding commitment execution. Any formal subscription or legal agreement takes place off-platform through licensed legal and custodial channels.',
                  'Cette plateforme exclut volontairement la négociation de titres, la conservation de fonds, le règlement-livraison et la signature d’engagements fermes. Toute souscription formelle s’effectue hors plateforme via des conseils et dépositaires habilités.'
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
};

