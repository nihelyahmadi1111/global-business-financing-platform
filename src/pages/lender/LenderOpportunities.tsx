import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bookmark, Lock, RotateCcw, Unlock } from 'lucide-react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { ArchitecturalImage, getOpportunityPhoto } from '../../components/MediaVisuals.tsx';
import { StatusText } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { translateDocCategory } from '../../i18n/portalCopy.ts';
import { FINANCING_TYPE_LABELS, getFinancingTypeLabel } from '../../utils/localization.ts';

const REQUESTABLE_CATEGORIES = ['Company Profile', 'Financial Statements', 'Documents', 'Sources & Uses', 'Collateral'];

export const LenderOpportunities: React.FC = () => {
  const { workspace, activeOrg, apiRequest, toast } = useWorkspace();
  const { lang, tr } = useLanguage();
  const [countryFilter, setCountryFilter] = useState('All');
  const [sectorFilter, setSectorFilter] = useState('All');
  const [currencyFilter, setCurrencyFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [savedOnly, setSavedOnly] = useState(false);

  const [requestTargetAppId, setRequestTargetAppId] = useState<string | null>(null);
  const [selectedCats, setSelectedCats] = useState<string[]>(['Company Profile', 'Financial Statements']);
  const [purpose, setPurpose] = useState('Credit mandate evaluation');
  const [message, setMessage] = useState('Requesting access to review company financials and terms.');
  const [submitting, setSubmitting] = useState(false);

  const savedSet = new Set(activeOrg?.savedOpportunityIds ?? []);

  const applications = (workspace?.applications ?? []).filter((a) => {
    if (countryFilter !== 'All' && a.publicTeaser.country !== countryFilter) return false;
    if (sectorFilter !== 'All' && a.publicTeaser.sector !== sectorFilter) return false;
    if (currencyFilter !== 'All' && a.publicTeaser.currency !== currencyFilter) return false;
    if (typeFilter !== 'All' && a.publicTeaser.financingType !== typeFilter) return false;
    if (savedOnly && !savedSet.has(a.id)) return false;
    return true;
  });

  const countries = Array.from(new Set((workspace?.applications ?? []).map((a) => a.publicTeaser.country)));
  const sectors = Array.from(new Set((workspace?.applications ?? []).map((a) => a.publicTeaser.sector)));
  const currencies = Array.from(new Set((workspace?.applications ?? []).map((a) => a.publicTeaser.currency)));

  const resetFilters = () => {
    setCountryFilter('All');
    setSectorFilter('All');
    setCurrencyFilter('All');
    setTypeFilter('All');
    setSavedOnly(false);
  };

  const toggleSaveOpportunity = async (itemId: string) => {
    try {
      const res = await apiRequest<{ saved: boolean }>('/api/opportunities/save', {
        method: 'POST',
        body: JSON.stringify({ itemId }),
      });
      toast(
        res.saved
          ? tr(`Saved ${itemId} to your shortlist.`, `${itemId} ajouté à votre sélection.`)
          : tr(`Removed ${itemId} from saved opportunities.`, `${itemId} retiré des opportunités suivies.`),
        'info'
      );
    } catch {
      // handled
    }
  };

  const handleRequestAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestTargetAppId) return;
    setSubmitting(true);
    try {
      await apiRequest('/api/access-requests', {
        method: 'POST',
        body: JSON.stringify({
          applicationId: requestTargetAppId,
          requestedCategories: selectedCats,
          purpose,
          message,
        }),
      });
      toast(
        tr(`Access request sent for ${requestTargetAppId}.`, `Demande d’accès envoyée pour ${requestTargetAppId}.`),
        'success'
      );
      setRequestTargetAppId(null);
    } catch {
      // handled
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PortalLayout portalType="lender">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#10233F]">{tr('Marketplace', 'Place de marché')}</h1>
            <p className="mt-1 text-sm text-slate-600">
              {tr(
                'Discover financing requests matching your criteria. Confidential financials unlock after business consent.',
                'Découvrez les demandes de financement correspondant à vos critères. Les données confidentielles se débloquent après accord de l’entreprise.'
              )}
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">{applications.length} {tr('listings', 'dossiers')}</span>
        </div>

        {/* Clean Filter Strip matching Mockup */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3.5 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-[#10233F]"
          >
            <option value="All">{tr('All purposes', 'Tous les objets')}</option>
            {Object.keys(FINANCING_TYPE_LABELS).map((k) => (
              <option key={k} value={k}>{getFinancingTypeLabel(k, lang)}</option>
            ))}
          </select>
          <select
            value={sectorFilter}
            onChange={(e) => setSectorFilter(e.target.value)}
            className="px-3.5 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-[#10233F]"
          >
            <option value="All">{tr('All sectors', 'Tous les secteurs')}</option>
            {sectors.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="px-3.5 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-[#10233F]"
          >
            <option value="All">{tr('All regions', 'Toutes les régions')}</option>
            {countries.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={currencyFilter}
            onChange={(e) => setCurrencyFilter(e.target.value)}
            className="px-3.5 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-[#10233F]"
          >
            <option value="All">{tr('All currencies', 'Toutes les devises')}</option>
            {currencies.map((cur) => (
              <option key={cur} value={cur}>{cur}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setSavedOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors ${
              savedOnly
                ? 'bg-[#10233F] text-white border-[#10233F]'
                : 'bg-white text-[#10233F] border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{tr('Saved', 'Suivis')} ({savedSet.size})</span>
          </button>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] hover:underline px-2"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{tr('Reset filters', 'Réinitialiser')}</span>
          </button>
        </div>

        {/* Visual Opportunity Card Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {applications.map((app, index) => {
            const granted = Boolean(app.accessGrantedForViewer);
            const company = workspace?.companies.find((c) => c.id === app.companyId);
            const pendingReq = workspace?.accessRequests.find(
              (r) =>
                r.applicationId === app.id &&
                r.requesterOrgId === workspace.actor.organizationId &&
                r.status === 'pending'
            );

            return (
              <div key={app.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="h-40 overflow-hidden">
                    <ArchitecturalImage
                      src={getOpportunityPhoto(app.publicTeaser.sector, index)}
                      alt={app.publicTeaser.anonymizedLabel}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-slate-500">{app.id}</span>
                      <span className="inline-flex items-center gap-1">
                        {granted ? (
                          <>
                            <Unlock className="w-3.5 h-3.5 text-emerald-700" />
                            <StatusText label={tr('Access granted', 'Accès autorisé')} tone="success" />
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5 text-amber-700" />
                            <StatusText label={tr('Teaser only', 'Aperçu seul')} tone="warning" />
                          </>
                        )}
                      </span>
                    </div>

                    <h2 className="mt-2 font-display text-base font-semibold text-[#10233F] truncate">
                      {granted && company ? company.legalName : app.publicTeaser.anonymizedLabel}
                    </h2>

                    <div className="mt-1.5 font-mono text-xl font-bold text-[#10233F] tabular-nums">
                      {app.publicTeaser.amountRangeLabel}
                    </div>

                    <div className="mt-1 text-xs text-slate-600 line-clamp-1">
                      {getFinancingTypeLabel(app.publicTeaser.financingType, lang)} · {app.publicTeaser.country}
                    </div>
                  </div>
                </div>

                <div className="px-5 pb-5 flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={savedSet.has(app.id) ? tr('Unsave opportunity', 'Retirer des suivis') : tr('Save opportunity', 'Enregistrer l’opportunité')}
                    onClick={() => toggleSaveOpportunity(app.id)}
                    className={`p-2 rounded-lg border transition-colors shrink-0 ${
                      savedSet.has(app.id)
                        ? 'border-[#10233F] bg-[#10233F] text-white'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Bookmark className="w-4 h-4" />
                  </button>
                  {granted ? (
                    <Link
                      to={`/lender/applications/${app.id}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-[#10233F] border border-slate-300 rounded-lg hover:bg-slate-50"
                    >
                      <span>{tr('View details', 'Voir le dossier')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : pendingReq ? (
                    <div className="flex-1 text-center py-2 text-xs font-medium text-amber-700 bg-amber-50 rounded-lg">
                      {tr('Access request pending', 'Demande en attente')}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setRequestTargetAppId(app.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
                    >
                      <span>{tr('Request access', 'Demander l’accès')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Access Request Modal */}
        {requestTargetAppId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
            <form onSubmit={handleRequestAccess} className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4 shadow-xl">
              <h3 className="font-display text-lg font-semibold text-[#10233F]">
                {tr('Request Confidential Access', 'Demander un accès confidentiel')} · {requestTargetAppId}
              </h3>

              <div>
                <div className="text-xs font-medium text-slate-700 mb-2">{tr('Requested Categories', 'Catégories demandées')}</div>
                <div className="flex flex-wrap gap-2">
                  {REQUESTABLE_CATEGORIES.map((cat) => {
                    const active = selectedCats.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() =>
                          setSelectedCats((prev) =>
                            active ? prev.filter((c) => c !== cat) : [...prev, cat]
                          )
                        }
                        className={`px-3 py-1.5 text-xs rounded-lg border ${
                          active ? 'bg-[#10233F] text-white border-[#10233F]' : 'bg-white text-slate-600 border-slate-200'
                        }`}
                      >
                        {translateDocCategory(cat, lang)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Purpose', 'Objet')}</label>
                <input
                  type="text"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Short Message', 'Message court')}</label>
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRequestTargetAppId(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg"
                >
                  {tr('Cancel', 'Annuler')}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
                >
                  {submitting ? tr('Sending...', 'Envoi...') : tr('Send request', 'Envoyer la demande')}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </PortalLayout>
  );
};
