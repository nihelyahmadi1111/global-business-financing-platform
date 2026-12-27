import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bookmark, Lock, Unlock } from 'lucide-react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { ArchitecturalImage, getOpportunityPhoto } from '../../components/MediaVisuals.tsx';
import { DemoNoticeBanner, StatusText } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';

const INSTRUMENT_LABELS_EN: Record<string, string> = {
  equity: 'Equity Investment (Dilutive / No Fixed Amortization)',
  revenue_based: 'Revenue-Based Financing (Revenue-Linked Payout)',
  debt: 'Private Credit Debt Note (Fixed/Floating Coupon)',
  convertible: 'Convertible Instrument',
};

const INSTRUMENT_LABELS_FR: Record<string, string> = {
  equity: 'Prise de participation (capital)',
  revenue_based: 'Financement basé sur les revenus',
  debt: 'Dette privée (taux fixe / variable)',
  convertible: 'Instrument convertible',
};

export const InvestorOpportunities: React.FC = () => {
  const { workspace, activeOrg, apiRequest, toast } = useWorkspace();
  const { lang, tr } = useLanguage();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [instrumentFilter, setInstrumentFilter] = useState('All');
  const [currencyFilter, setCurrencyFilter] = useState('All');
  const [savedOnly, setSavedOnly] = useState(false);

  const [requestAppId, setRequestAppId] = useState<string | null>(null);
  const [reqPurpose, setReqPurpose] = useState(
    lang === 'fr'
      ? 'Analyse du mandat & consultation de la data room'
      : 'Mandate screening & due diligence pack review'
  );
  const [reqMessage, setReqMessage] = useState(
    lang === 'fr'
      ? 'Demande d’accès aux états financiers historiques et au dossier de due diligence.'
      : 'Requesting access to historical financials and due diligence room.'
  );

  const instLabels = lang === 'fr' ? INSTRUMENT_LABELS_FR : INSTRUMENT_LABELS_EN;

  const savedSet = new Set(activeOrg?.savedOpportunityIds ?? []);

  const opportunities = (workspace?.investments ?? []).filter((opp) => {
    if (instrumentFilter !== 'All' && opp.instrumentType !== instrumentFilter) return false;
    if (currencyFilter !== 'All' && opp.currency !== currencyFilter) return false;
    if (savedOnly && !savedSet.has(opp.id)) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      if (
        !opp.title.toLowerCase().includes(q) &&
        !opp.sector.toLowerCase().includes(q) &&
        !opp.country.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const currencies = Array.from(new Set((workspace?.investments ?? []).map((o) => o.currency)));

  const handleRequestAccess = async (e: React.FormEvent, appId: string) => {
    e.preventDefault();
    await apiRequest('/api/access-requests', {
      method: 'POST',
      body: JSON.stringify({
        applicationId: appId,
        requestedCategories: ['Company Profile', 'Financial Statements', 'Due Diligence Pack'],
        purpose: reqPurpose,
        message: reqMessage,
      }),
    });
    toast(
      tr(
        'Access request submitted. The business must approve consent before confidential records unlock.',
        'Demande d’accès transmise. L’entreprise doit approuver l’accès avant le déverrouillage des données confidentielles.'
      ),
      'success'
    );
    setRequestAppId(null);
  };

  const toggleSaveOpportunity = async (itemId: string) => {
    try {
      const res = await apiRequest<{ saved: boolean }>('/api/opportunities/save', {
        method: 'POST',
        body: JSON.stringify({ itemId }),
      });
      toast(
        res.saved
          ? tr('Opportunity saved to shortlist.', 'Opportunité ajoutée à votre sélection.')
          : tr('Opportunity removed from shortlist.', 'Opportunité retirée de votre sélection.'),
        'info'
      );
    } catch {
      // handled
    }
  };

  return (
    <PortalLayout portalType="investor">
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#10233F]">
            {tr('Investment Opportunities', 'Opportunités d’investissement')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {tr(
              'Equity, revenue-based financing, and private credit opportunities are clearly separated with instrument-specific disclosures.',
              'Les opportunités en capital, financement basé sur les revenus et dette privée sont clairement distinguées avec leurs informations dédiées.'
            )}
          </p>
        </div>

        <DemoNoticeBanner
          text={tr(
            'Illustrative Opportunity Feed & Non-Binding Teasers: Opportunities shown below are consent-gated research previews—not binding securities offerings, regulated brokerage placements, or executed capital commitments.',
            'Flux d’opportunités indicatif & aperçus non engageants : les dossiers ci-dessous sont des fiches d’étude soumises à consentement et ne constituent ni des offres publiques fermes ni des engagements contractuels.'
          )}
        />

        <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            id="inv-opp-search"
            name="q"
            type="search"
            aria-label={tr('Search investment opportunities', 'Rechercher des opportunités d’investissement')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr('Search sector, country, or title...', 'Rechercher secteur, pays ou intitulé...')}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg"
          />
          <select
            id="inv-opp-instrument"
            name="instrumentType"
            aria-label={tr('Filter by instrument type', 'Filtrer par type d’instrument')}
            value={instrumentFilter}
            onChange={(e) => setInstrumentFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            <option value="All">{tr('All instrument types', 'Tous les instruments')}</option>
            <option value="equity">{tr('Equity Investment', 'Fonds propres / Capital')}</option>
            <option value="revenue_based">{tr('Revenue-Based Financing', 'Financement sur revenus')}</option>
            <option value="debt">{tr('Private Credit Debt Note', 'Dette privée')}</option>
          </select>
          <select
            id="inv-opp-currency"
            name="currency"
            aria-label={tr('Filter by currency', 'Filtrer par devise')}
            value={currencyFilter}
            onChange={(e) => setCurrencyFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            <option value="All">{tr('All currencies', 'Toutes les devises')}</option>
            {currencies.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setSavedOnly((v) => !v)}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
              savedOnly
                ? 'bg-[#10233F] text-white border-[#10233F]'
                : 'bg-white text-[#10233F] border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{tr('Saved only', 'Sélection uniquement')} ({savedSet.size})</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {opportunities.map((opp, idx) => {
            const granted = Boolean(opp.accessGrantedForViewer);
            return (
              <div key={opp.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="h-40 overflow-hidden">
                    <ArchitecturalImage
                      src={getOpportunityPhoto(opp.sector, idx)}
                      alt={granted ? opp.title : opp.publicTeaser.anonymizedLabel}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-medium text-[#2563EB] truncate max-w-[60%]">
                        {instLabels[opp.instrumentType]?.split(' (')[0] ?? opp.instrumentType}
                      </span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        {granted ? (
                          <>
                            <Unlock className="w-3.5 h-3.5 text-emerald-700" />
                            <StatusText label={tr('Unlocked', 'Déverrouillé')} tone="success" />
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5 text-amber-700" />
                            <StatusText label={tr('Teaser only', 'Aperçu seul')} tone="warning" />
                          </>
                        )}
                      </span>
                    </div>

                    <h2 className="mt-2 font-display text-base font-semibold text-[#10233F]">
                      {granted ? opp.title : opp.publicTeaser.anonymizedLabel}
                    </h2>
                    <div className="mt-1 font-mono text-lg font-bold text-[#10233F] tabular-nums">
                      {opp.publicTeaser.ticketRangeLabel}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {opp.sector} · {opp.country} · {opp.horizonYears} {tr('yrs', 'ans')}
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={savedSet.has(opp.id) ? tr('Unsave opportunity', 'Retirer des favoris') : tr('Save opportunity', 'Enregistrer l’opportunité')}
                    onClick={() => toggleSaveOpportunity(opp.id)}
                    className={`p-2 rounded-lg border transition-colors shrink-0 ${
                      savedSet.has(opp.id)
                        ? 'border-[#10233F] bg-[#10233F] text-white'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Bookmark className="w-4 h-4" />
                  </button>
                  {granted ? (
                    <Link
                      to={`/investor/opportunities/${opp.id}`}
                      className="flex-1 block text-center px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                    >
                      {tr('Open diligence room', 'Ouvrir la data room')}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setRequestAppId(opp.applicationId || opp.id)}
                      className="flex-1 px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                    >
                      {tr('Request diligence access', 'Demander l’accès data room')}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {requestAppId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
            <form onSubmit={(e) => handleRequestAccess(e, requestAppId)} className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl">
              <h3 className="font-display text-lg font-semibold text-[#10233F]">
                {tr('Request Due Diligence Access', 'Demander l’accès due diligence')} · {requestAppId}
              </h3>
              <div>
                <label htmlFor="inv-req-purpose" className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Evaluation Purpose', 'Objet de l’étude')}
                </label>
                <input
                  id="inv-req-purpose"
                  name="purpose"
                  type="text"
                  value={reqPurpose}
                  onChange={(e) => setReqPurpose(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="inv-req-message" className="block text-xs font-medium text-slate-700 mb-1">
                  {tr('Message to Company', 'Message à l’entreprise')}
                </label>
                <textarea
                  id="inv-req-message"
                  name="message"
                  rows={3}
                  value={reqMessage}
                  onChange={(e) => setReqMessage(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRequestAppId(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg"
                >
                  {tr('Cancel', 'Annuler')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg"
                >
                  {tr('Submit request', 'Envoyer la demande')}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </PortalLayout>
  );
};
