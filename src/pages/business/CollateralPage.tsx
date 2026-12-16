import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Download,
  Edit3,
  Plus,
  Share2,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { DocumentPickerPanel } from '../../components/DocumentPickerPanel.tsx';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { DemoNoticeBanner } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkflowCurrency } from '../../context/WorkflowCurrencyContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import type { Collateral, CollateralAssetCategory } from '../../types/domain.ts';
import { formatMoney } from '../../utils/localization.ts';

const ASSET_CATEGORY_LABELS: Record<CollateralAssetCategory, string> = {
  buildings: 'Buildings & Commercial Property',
  land: 'Land & Plots',
  machinery: 'Machinery & Production Lines',
  vehicles: 'Vehicles & Fleet',
  equipment: 'IT & Technical Equipment',
  other: 'Other Tangible / Financial Collateral',
};

const ASSET_CATEGORY_LABELS_FR: Record<CollateralAssetCategory, string> = {
  buildings: 'Bâtiments & immobilier d’entreprise',
  land: 'Terrains & foncier',
  machinery: 'Machines & lignes de production',
  vehicles: 'Véhicules & flotte',
  equipment: 'Équipements informatiques & techniques',
  other: 'Autres sûretés réelles ou financières',
};

export const CollateralPage: React.FC = () => {
  const { workspace, apiRequest, downloadDocument, refreshWorkspace, toast } = useWorkspace();
  const { lang, tr } = useLanguage();
  const { workflowCurrency } = useWorkflowCurrency();
  const catLabels = lang === 'fr' ? ASSET_CATEGORY_LABELS_FR : ASSET_CATEGORY_LABELS;

  const collaterals = workspace?.collaterals ?? [];
  const applications = workspace?.applications ?? [];
  const documents = workspace?.documents ?? [];
  const organizations = workspace?.organizations ?? [];
  const currencies = workspace?.currencies ?? [];
  const partnerBanks = useMemo(
    () => organizations.filter((o) => o.accountType === 'lender'),
    [organizations]
  );

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [assetCategory, setAssetCategory] = useState<CollateralAssetCategory>('machinery');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [estimatedValue, setEstimatedValue] = useState('');
  const [currency, setCurrency] = useState(workflowCurrency || applications[0]?.currency || 'EUR');
  const [valuationBasis, setValuationBasis] = useState('Independent appraisal / invoice');
  const [valuationDate, setValuationDate] = useState(new Date().toISOString().slice(0, 10));
  const [lienPriority, setLienPriority] = useState('First-ranking charge (proposed)');
  const [applicationId, setApplicationId] = useState<string>(applications[0]?.id || 'GENERAL-VAULT');
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [sharedWithOrgIds, setSharedWithOrgIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  // Currency-isolated summary totals (never combined across currencies without FX rate)
  const currencyTotals = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const c of collaterals) {
      const prev = map.get(c.currency) ?? { count: 0, total: 0 };
      map.set(c.currency, { count: prev.count + 1, total: prev.total + c.estimatedValue });
    }
    return Array.from(map.entries());
  }, [collaterals]);

  const resetForm = () => {
    setEditingId(null);
    setAssetCategory('machinery');
    setTitle('');
    setDescription('');
    setEstimatedValue('');
    setCurrency(workflowCurrency || applications[0]?.currency || 'EUR');
    setValuationBasis('Independent appraisal / invoice');
    setValuationDate(new Date().toISOString().slice(0, 10));
    setLienPriority('First-ranking charge (proposed)');
    setApplicationId(applications[0]?.id || 'GENERAL-VAULT');
    setSelectedDocIds([]);
    setSharedWithOrgIds([]);
  };

  const handleEdit = (col: Collateral) => {
    setEditingId(col.id);
    setAssetCategory(col.assetCategory || 'other');
    setTitle(col.title || col.assetType);
    setDescription(col.description);
    setEstimatedValue(String(col.estimatedValue));
    setCurrency(col.currency);
    setValuationBasis(col.valuationBasis);
    setValuationDate(col.valuationDate || new Date().toISOString().slice(0, 10));
    setLienPriority(col.lienPriority);
    setApplicationId(col.applicationId || 'GENERAL-VAULT');
    setSelectedDocIds(Array.from(new Set([...(col.documentIds ?? []), ...(col.valuationDocumentIds ?? [])])));
    setSharedWithOrgIds(col.sharedWithOrgIds ?? []);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericVal = Number(estimatedValue);
    if (!title.trim() || !currency || Number.isNaN(numericVal) || numericVal <= 0) {
      toast(
        tr(
          'Enter an asset title, positive estimated value, and currency.',
          'Saisissez un intitulé d’actif, une valeur estimée positive et une devise.'
        ),
        'error'
      );
      return;
    }
    setSaving(true);
    try {
      const payload = {
        assetCategory,
        assetType: ASSET_CATEGORY_LABELS[assetCategory],
        title: title.trim(),
        description: description.trim() || title.trim(),
        estimatedValue: numericVal,
        currency,
        valuationBasis,
        valuationDate,
        lienPriority,
        applicationId: applicationId || 'GENERAL-VAULT',
        documentIds: selectedDocIds,
        sharedWithOrgIds,
      };
      if (editingId) {
        await apiRequest(`/api/collaterals/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        toast(
          tr(`Updated collateral asset "${title.trim()}".`, `Actif garanti « ${title.trim()} » mis à jour.`),
          'success'
        );
      } else {
        await apiRequest('/api/collaterals', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        toast(
          tr(`Added collateral asset "${title.trim()}".`, `Actif garanti « ${title.trim()} » ajouté.`),
          'success'
        );
      }
      resetForm();
      await refreshWorkspace();
    } catch {
      // handled
    } finally {
      setSaving(false);
    }
  };

  const handleToggleShare = async (col: Collateral, bankOrgId: string) => {
    const current = col.sharedWithOrgIds ?? [];
    const next = current.includes(bankOrgId)
      ? current.filter((id) => id !== bankOrgId)
      : [...current, bankOrgId];
    try {
      await apiRequest(`/api/collaterals/${col.id}/share`, {
        method: 'PATCH',
        body: JSON.stringify({ sharedWithOrgIds: next }),
      });
      await refreshWorkspace();
      toast(
        tr(
          'Updated explicit bank sharing consent for collateral & attached evidence.',
          'Consentement explicite de partage bancaire mis à jour pour cette sûreté et ses justificatifs.'
        ),
        'success'
      );
    } catch {
      // handled
    }
  };

  const handleDelete = async (col: Collateral) => {
    try {
      await apiRequest(`/api/collaterals/${col.id}`, { method: 'DELETE' });
      await refreshWorkspace();
      toast(
        tr(
          `Removed collateral "${col.title || col.assetType}".`,
          `Sûreté « ${col.title || col.assetType} » supprimée.`
        ),
        'info'
      );
    } catch {
      // handled
    }
  };

  return (
    <PortalLayout portalType="business">
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#10233F]">
              {tr('Collateral Management', 'Gestion des sûretés & actifs')}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {tr(
                'Declare company-owned tangible assets, link ownership deeds and valuation reports from the Shared Document Centre, and control which banks receive collateral dossiers.',
                'Déclarez les actifs détenus par l’entreprise, associez les titres de propriété et rapports d’expertise du centre documentaire, et maîtrisez quelles banques y ont accès.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {currencyTotals.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-500">
                {tr('No assets declared yet', 'Aucun actif déclaré pour l’instant')}
              </div>
            ) : (
              currencyTotals.map(([curr, info]) => (
                <div key={curr} className="bg-white border border-slate-200 rounded-xl px-4 py-2.5">
                  <div className="text-[11px] text-slate-500">
                    {info.count} {tr('Asset(s)', 'Actif(s)')} · {curr}
                  </div>
                  <div className="font-mono text-base font-bold text-[#10233F] tabular-nums">
                    {formatMoney(info.total, curr)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Mandatory Distinction Banner */}
        <div className="rounded-xl border border-[#B89555]/60 bg-[#F6EFE2] p-4 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-[#9A7A3E] shrink-0 mt-0.5" />
          <div className="text-xs text-[#10233F] space-y-1 leading-relaxed">
            <div className="font-semibold text-sm">
              {tr(
                'Collateral is DIFFERENT from credit guarantees, insurance, and bank guarantees',
                'Les sûretés réelles sont DISTINCTES des garanties de crédit, des assurances et des cautions bancaires'
              )}
            </div>
            <p className="text-[#263445]">
              {lang === 'fr' ? (
                <>
                  <strong>Les sûretés réelles (garanties sur actifs)</strong> désignent des biens corporels ou financiers appartenant à l’entreprise (bâtiments, terrains, machines, véhicules, équipements) affectés en garantie d’un prêt.{' '}
                  <strong>Les garanties de crédit</strong> sont des mécanismes tiers de partage de risque, <strong>l’assurance-crédit</strong> protège les créances impayées et <strong>les cautions bancaires</strong> sont des engagements par signature émis par une banque.{' '}
                </>
              ) : (
                <>
                  <strong>Collateral</strong> consists of company-owned physical or financial assets (buildings, land, machinery, vehicles, equipment) pledged to secure a loan.{' '}
                  <strong>Credit guarantees</strong> are third-party public/mutual risk-sharing backstops, <strong>trade credit insurance</strong> protects unpaid invoices, and <strong>bank guarantees</strong> are bank-issued performance/payment undertakings.{' '}
                </>
              )}
              <Link to="/guarantees" className="underline font-semibold text-[#10233F]">
                {tr('Go to Guarantees & Protection', 'Accéder à Garanties & Protection')}
              </Link>
            </p>
          </div>
        </div>

        <DemoNoticeBanner
          text={tr(
            'Currency integrity: Asset valuations are strictly separated by ISO 4217 currency. Sharing collateral here grants access only to the banks you explicitly select.',
            'Intégrité des devises : les valorisations d’actifs sont strictement séparées par devise ISO 4217. Le partage n’ouvre l’accès qu’aux banques explicitement cochées.'
          )}
        />

        {/* Asset Declaration Form */}
        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-display text-base font-semibold text-[#10233F]">
              {editingId
                ? tr('Edit Collateral Asset', 'Modifier l’actif garanti')
                : tr('Declare New Collateral Asset', 'Déclarer un nouvel actif garanti')}
            </h2>
            {editingId && (
              <button type="button" onClick={resetForm} className="text-xs text-slate-500 hover:text-[#10233F] underline">
                {tr('Cancel editing', 'Annuler la modification')}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Asset Category *', 'Catégorie d’actif *')}
              </label>
              <select
                value={assetCategory}
                onChange={(e) => setAssetCategory(e.target.value as CollateralAssetCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-[#10233F]"
              >
                {(Object.keys(ASSET_CATEGORY_LABELS) as CollateralAssetCategory[]).map((k) => (
                  <option key={k} value={k}>{catLabels[k]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Asset Name / Title *', 'Intitulé de l’actif *')}
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={tr('e.g. DMG Mori 5-Axis CNC Cell', 'ex. Centre d’usinage CNC 5 axes DMG Mori')}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Estimated Value *', 'Valeur estimée *')}
              </label>
              <input
                type="number"
                required
                min={1}
                value={estimatedValue}
                onChange={(e) => setEstimatedValue(e.target.value)}
                placeholder="450000"
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Currency *', 'Devise *')}
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-[#10233F]"
              >
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>{c.code} — {c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Valuation Basis', 'Base de valorisation')}
              </label>
              <input
                type="text"
                value={valuationBasis}
                onChange={(e) => setValuationBasis(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Valuation Date', 'Date de valorisation')}
              </label>
              <input
                type="date"
                value={valuationDate}
                onChange={(e) => setValuationDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Lien / Security Priority', 'Rang de la sûreté')}
              </label>
              <input
                type="text"
                value={lienPriority}
                onChange={(e) => setLienPriority(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {tr('Link to Financing Request', 'Associer à une demande')}
              </label>
              <select
                value={applicationId}
                onChange={(e) => setApplicationId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-[#10233F]"
              >
                <option value="GENERAL-VAULT">{tr('Company Asset Pool (Unlinked)', 'Patrimoine général (non affecté)')}</option>
                {applications.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.id} ({a.currency} {a.amount.toLocaleString()})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {tr(
                'Asset Description, Serial / Registry Reference & Existing Liens',
                'Description de l’actif, référence cadastrale / n° de série & nantissements existants'
              )}
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={tr(
                'Location, land registry parcel number, serial numbers, existing encumbrances...',
                'Localisation, référence cadastrale, numéros de série, charges ou inscriptions existantes...'
              )}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>

          {/* Attach Evidence from Shared Document Centre */}
          <DocumentPickerPanel
            title={tr(
              'Attach Ownership Proof & Valuation Reports (Shared Document Centre)',
              'Joindre justificatifs de propriété & rapports d’expertise (Centre documentaire)'
            )}
            selectedDocIds={selectedDocIds}
            onChangeSelected={setSelectedDocIds}
            defaultCategory="Collateral and Assets"
            applicationId={applicationId || 'GENERAL-VAULT'}
            sharedWithOrgIds={sharedWithOrgIds}
            defaultCurrency={currency}
          />

          {/* Explicit Bank Sharing Consent */}
          <div className="border border-slate-200 rounded-xl p-4 space-y-2 bg-white">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#10233F]">
              <Share2 className="w-4 h-4" />
              <span>
                {tr(
                  'Explicit Bank Sharing Consent (Select which banks may inspect this asset & its evidence)',
                  'Consentement explicite de partage bancaire (sélectionnez les banques autorisées à consulter cet actif)'
                )}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {partnerBanks.map((bank) => {
                const checked = sharedWithOrgIds.includes(bank.id);
                return (
                  <label
                    key={bank.id}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer ${
                      checked ? 'border-[#10233F] bg-[#F6F8FB] font-medium text-[#10233F]' : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSharedWithOrgIds((prev) =>
                          prev.includes(bank.id) ? prev.filter((id) => id !== bank.id) : [...prev, bank.id]
                        )
                      }
                    />
                    <span className="truncate">{bank.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>
                {saving
                  ? tr('Saving...', 'Enregistrement...')
                  : editingId
                  ? tr('Save Asset Changes', 'Enregistrer les modifications')
                  : tr('Save Collateral Asset', 'Enregistrer l’actif garanti')}
              </span>
            </button>
          </div>
        </form>

        {/* Declared Collateral Portfolio */}
        <div className="space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#10233F]">
            {tr('Declared Collateral Assets', 'Actifs garantis déclarés')} ({collaterals.length})
          </h2>
          {collaterals.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
              {tr(
                'No collateral assets declared yet. Use the form above to add buildings, land, machinery, vehicles, or equipment.',
                'Aucun actif garanti déclaré pour l’instant. Utilisez le formulaire ci-dessus pour ajouter immeubles, terrains, machines, véhicules ou équipements.'
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {collaterals.map((col) => {
                const attachedDocIds = Array.from(
                  new Set([...(col.documentIds ?? []), ...(col.valuationDocumentIds ?? [])])
                );
                const attachedDocs = documents.filter((d) => attachedDocIds.includes(d.id));
                const missingEvidence = attachedDocs.length === 0;
                return (
                  <div key={col.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <Building2 className="w-3.5 h-3.5 text-[#10233F]" />
                          <span>{catLabels[col.assetCategory || 'other'] || col.assetType}</span>
                          {col.applicationId && col.applicationId !== 'GENERAL-VAULT' && (
                            <span className="font-mono text-[#10233F]">· {col.applicationId}</span>
                          )}
                        </div>
                        <h3 className="font-display text-base font-semibold text-[#10233F]">
                          {col.title || col.assetType}
                        </h3>
                        <p className="text-xs text-slate-600">{col.description}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono text-lg font-bold text-[#10233F] tabular-nums">
                          {formatMoney(col.estimatedValue, col.currency)}
                        </div>
                        <div className="text-[11px] text-slate-500">{col.lienPriority}</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
                      <div>
                        <span className="text-slate-500">{tr('Valuation basis:', 'Base de valorisation :')}</span>{' '}
                        <span className="text-[#10233F] font-medium">{col.valuationBasis}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">{tr('Valuation date:', 'Date :')}</span>{' '}
                        <span className="font-mono text-[#10233F]">
                          {col.valuationDate || tr('Not specified', 'Non précisée')}
                        </span>
                      </div>
                    </div>

                    {/* Evidence Completeness */}
                    <div className="p-3 rounded-lg bg-[#F6F8FB] border border-slate-200 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#10233F]">
                          {tr('Attached Ownership & Valuation Evidence', 'Justificatifs de propriété & valorisation')}
                        </span>
                        {missingEvidence ? (
                          <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>{tr('Missing evidence', 'Pièce manquante')}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>
                              {attachedDocs.length} {tr('doc(s) attached', 'document(s) joint(s)')}
                            </span>
                          </span>
                        )}
                      </div>
                      {missingEvidence ? (
                        <p className="text-slate-600">
                          {tr(
                            'Attach an ownership deed, registration certificate, or independent valuation report via Edit Asset so underwriting banks can recognize this collateral.',
                            'Joignez un titre de propriété, certificat d’immatriculation ou rapport d’expertise via Modifier pour que les banques retiennent cette sûreté.'
                          )}
                        </p>
                      ) : (
                        <div className="space-y-1">
                          {attachedDocs.map((d) => (
                            <div key={d.id} className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded border border-slate-200">
                              <span className="truncate font-medium text-[#10233F]">{d.filename}</span>
                              <button
                                type="button"
                                onClick={() => downloadDocument(d.id, d.filename)}
                                className="inline-flex items-center gap-1 text-[11px] text-[#10233F] hover:underline shrink-0"
                              >
                                <Download className="w-3 h-3" />
                                <span>{tr('Download', 'Télécharger')}</span>
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Quick Per-Bank Sharing Toggles */}
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-[#10233F]">
                        {tr('Shared With Banks (Explicit Consent)', 'Partagé avec les banques (consentement explicite)')}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {partnerBanks.map((bank) => {
                          const shared = (col.sharedWithOrgIds ?? []).includes(bank.id);
                          return (
                            <button
                              key={bank.id}
                              type="button"
                              onClick={() => handleToggleShare(col, bank.id)}
                              className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors ${
                                shared
                                  ? 'bg-[#10233F] text-white border-[#10233F]'
                                  : 'bg-white text-slate-600 border-slate-200 hover:border-[#10233F]'
                              }`}
                            >
                              {shared ? `✓ ${bank.name}` : `+ ${tr('Share with', 'Partager avec')} ${bank.name}`}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => handleEdit(col)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#10233F] border border-slate-200 rounded-lg hover:bg-slate-50"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{tr('Edit', 'Modifier')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(col)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{tr('Delete', 'Supprimer')}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </PortalLayout>
  );
};
