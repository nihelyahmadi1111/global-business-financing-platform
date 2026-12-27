import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Plus,
  Sliders,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  GuaranteeDemoBadge,
  GuaranteeProgrammeStatusText,
  GuaranteesShell,
} from '../../components/guarantees/GuaranteesShell.tsx';
import { ConfirmModal } from '../../components/UiPrimitives.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { useGuaranteesCatalogue, type EnrichedGuaranteeProgramme } from '../../hooks/useGuaranteesCatalogue.ts';
import type { GuaranteeConfig, ProgrammeStatus } from '../../types/guarantees.ts';

type CuratorTab = 'catalogue' | 'config' | 'import' | 'access';

export const GuaranteeCuratorAdminPage: React.FC = () => {
  const { tr } = useLanguage();
  const { workspace, activeUser, apiRequest, toast } = useWorkspace();
  const { catalogue, includeDemo, setIncludeDemo, compareIds, refreshCatalogue } =
    useGuaranteesCatalogue();

  const isAdmin = workspace?.actor.role === 'operations_admin';
  const isCurator = isAdmin || Boolean(activeUser?.canCurateGuarantees);

  const [tab, setTab] = useState<CuratorTab>('catalogue');
  const [filterText, setFilterText] = useState('');
  const [staleOnly, setStaleOnly] = useState(false);

  // Edit / Verify selected programme
  const [editingProg, setEditingProg] = useState<EnrichedGuaranteeProgramme | null>(null);
  const [verifyUrl, setVerifyUrl] = useState('');
  const [verifyStatus, setVerifyStatus] = useState<ProgrammeStatus>('active');
  const [verifyNote, setVerifyNote] = useState('');

  // Create programme state
  const [newName, setNewName] = useState('');
  const [newCountry, setNewCountry] = useState('CH');
  const [newInstitutionId, setNewInstitutionId] = useState('');
  const [newOfficialUrl, setNewOfficialUrl] = useState('');

  // Config draft
  const [configDraft, setConfigDraft] = useState<GuaranteeConfig | null>(null);

  // Bulk import state
  const [importFormat, setImportFormat] = useState<'csv' | 'json'>('csv');
  const [importText, setImportText] = useState(
    'name,countryCode,institutionId,status,coveragePctMax,capAmount,currency,officialSourceUrl\n'
  );
  const [importPreview, setImportPreview] = useState<
    { rowIndex: number; valid: boolean; errors: string[]; programme?: { name: string; countryCode: string; status: string } }[] | null
  >(null);

  // Confirm modal for deleting DEMO data
  const [confirmClearDemo, setConfirmClearDemo] = useState(false);

  useEffect(() => {
    if (catalogue?.config && !configDraft) {
      setConfigDraft(catalogue.config);
    }
    if (catalogue?.institutions && !newInstitutionId) {
      const first = catalogue.institutions.find((i) => !i.isDemo);
      if (first) setNewInstitutionId(first.id);
    }
  }, [catalogue?.config, catalogue?.institutions]);

  if (!isCurator) {
    return (
      <GuaranteesShell
        title={tr('Access Restricted · Catalogue Curator Required', 'Accès restreint · Curateur du catalogue requis')}
        subtitle={tr(
          'Only Operations Admins or designated Guarantee Catalogue Curators can modify guarantee programmes, verify terms, or clear DEMO data.',
          'Seuls les administrateurs opérationnels ou les curateurs désignés peuvent modifier les programmes, vérifier les conditions ou supprimer les données DÉMO.'
        )}
        includeDemo={includeDemo}
        onToggleDemo={setIncludeDemo}
        compareCount={compareIds.length}
      >
        <div className="bg-white border border-red-200 rounded-xl p-6 text-xs text-red-800">
          {tr(
            'Unauthorized: your account does not hold Catalogue Curator permissions.',
            'Accès non autorisé : votre compte ne dispose pas des droits de curateur du catalogue.'
          )}
        </div>
      </GuaranteesShell>
    );
  }

  const filteredProgrammes = (catalogue?.programmes ?? []).filter((p) => {
    if (staleOnly && !p.isStale) return false;
    if (filterText.trim()) {
      const q = filterText.toLowerCase();
      return p.name.toLowerCase().includes(q) || p.countryCode.toLowerCase().includes(q);
    }
    return true;
  });

  const handleSaveProgrammeEdit = async (e: React.FormEvent, prog: EnrichedGuaranteeProgramme) => {
    e.preventDefault();
    try {
      await apiRequest(`/api/guarantees/admin/programmes/${prog.id}`, {
        method: 'PUT',
        body: JSON.stringify(prog),
      });
      toast(tr('Saved programme changes.', 'Modifications du programme enregistrées.'), 'success');
      setEditingProg(null);
      await refreshCatalogue();
    } catch {
      // handled
    }
  };

  const handleRecordVerification = async (progId: string) => {
    try {
      await apiRequest(`/api/guarantees/admin/programmes/${progId}/verify`, {
        method: 'POST',
        body: JSON.stringify({
          officialSourceUrl: verifyUrl,
          status: verifyStatus,
          note: verifyNote,
        }),
      });
      toast(tr('Verification timestamp & official source recorded.', 'Horodatage de vérification et source officielle enregistrés.'), 'success');
      setEditingProg(null);
      await refreshCatalogue();
    } catch {
      // handled
    }
  };

  const handleCreateProgramme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newInstitutionId) return;
    try {
      await apiRequest('/api/guarantees/admin/programmes', {
        method: 'POST',
        body: JSON.stringify({
          name: newName,
          countryCode: newCountry,
          institutionId: newInstitutionId,
          status: newOfficialUrl.trim() ? 'active' : 'requires_confirmation',
          officialSourceUrl: newOfficialUrl.trim() || null,
        }),
      });
      setNewName('');
      setNewOfficialUrl('');
      toast(tr('Created new guarantee programme record.', 'Nouvelle fiche de programme de garantie créée.'), 'success');
      await refreshCatalogue();
    } catch {
      // handled
    }
  };

  const handleSaveConfig = async (config: GuaranteeConfig) => {
    try {
      await apiRequest('/api/guarantees/admin/config', {
        method: 'PUT',
        body: JSON.stringify(config),
      });
      toast(tr('Updated Guarantee Curator config & Swiss canton routing.', 'Configuration du curateur et routage cantonal suisse mis à jour.'), 'success');
      await refreshCatalogue();
    } catch {
      // handled
    }
  };

  const handlePreviewImport = async () => {
    try {
      const res = await apiRequest<{
        rows: { rowIndex: number; valid: boolean; errors: string[]; programme?: { name: string; countryCode: string; status: string } }[];
      }>('/api/guarantees/admin/import/preview', {
        method: 'POST',
        body: JSON.stringify({ rawText: importText, format: importFormat }),
      });
      setImportPreview(res.rows);
    } catch {
      // handled
    }
  };

  const handleCommitImport = async () => {
    try {
      const res = await apiRequest<{ importedCount: number; skippedCount: number }>(
        '/api/guarantees/admin/import/commit',
        {
          method: 'POST',
          body: JSON.stringify({ rawText: importText, format: importFormat }),
        }
      );
      toast(
        tr(
          `Imported ${res.importedCount} programme(s); skipped ${res.skippedCount}.`,
          `${res.importedCount} programme(s) importé(s) ; ${res.skippedCount} ignoré(s).`
        ),
        'success'
      );
      setImportPreview(null);
      await refreshCatalogue();
    } catch {
      // handled
    }
  };

  const handleToggleCuratorUser = async (userId: string, nextVal: boolean) => {
    try {
      await apiRequest(`/api/guarantees/admin/users/${userId}/curator`, {
        method: 'POST',
        body: JSON.stringify({ canCurateGuarantees: nextVal }),
      });
      toast(tr('Updated user Catalogue Curator permission.', 'Droits de curateur de l’utilisateur mis à jour.'), 'success');
    } catch {
      // handled
    }
  };

  const handleClearDemoData = async () => {
    setConfirmClearDemo(false);
    try {
      const res = await apiRequest<{ removedProgrammes: number; removedApplications: number }>(
        '/api/guarantees/admin/demo/clear',
        { method: 'POST' }
      );
      toast(
        tr(
          `Removed DEMO guarantee seed (${res.removedProgrammes} programmes, ${res.removedApplications} sample applications). Real catalogue intact.`,
          `Données DÉMO supprimées (${res.removedProgrammes} programmes, ${res.removedApplications} demandes exemples). Le catalogue réel reste intact.`
        ),
        'success'
      );
      await refreshCatalogue();
    } catch {
      // handled
    }
  };

  return (
    <GuaranteesShell
      title={tr('Guarantee Catalogue Curator Console', 'Console de curation du catalogue de garanties')}
      subtitle={tr(
        'Verify official programme parameters, manage stale-verification thresholds & Swiss canton routing, run bulk CSV/JSON imports, and manage DEMO seed cleanup.',
        'Vérifiez les paramètres officiels des programmes, gérez les seuils d’actualisation et le routage cantonal suisse, importez en masse (CSV/JSON) et nettoyez les données DÉMO.'
      )}
      includeDemo={includeDemo}
      onToggleDemo={setIncludeDemo}
      compareCount={compareIds.length}
      actions={
        <button
          type="button"
          onClick={() => setConfirmClearDemo(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>{tr('Delete All DEMO Guarantee Data', 'Supprimer toutes les données DÉMO')}</span>
        </button>
      }
    >
      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'catalogue' as CuratorTab, label: tr('Catalogue & Verification', 'Catalogue et vérification') },
          { id: 'config' as CuratorTab, label: tr('Rules, Stale Threshold & Cantons', 'Règles, seuils et cantons') },
          { id: 'import' as CuratorTab, label: tr('Bulk CSV / JSON Import', 'Import en masse CSV / JSON') },
          ...(isAdmin ? [{ id: 'access' as CuratorTab, label: tr('Curator Permissions', 'Droits des curateurs') }] : []),
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg border ${
              tab === t.id
                ? 'bg-[#102440] text-white border-[#102440]'
                : 'bg-white text-[#102440] border-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'catalogue' && (
        <div className="space-y-6">
          {/* Quick Add Programme */}
          <form onSubmit={handleCreateProgramme} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="text-xs font-semibold text-[#102440] flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#A48449]" />
              <span>{tr('Add Guarantee Programme to Catalogue', 'Ajouter un programme de garantie au catalogue')}</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
              <input
                type="text"
                required
                placeholder={tr('Programme name', 'Nom du programme')}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg"
              />
              <select
                value={newCountry}
                onChange={(e) => setNewCountry(e.target.value)}
                className="px-3 py-2 bg-white border border-slate-300 rounded-lg"
              >
                {(catalogue?.countries ?? []).map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name}
                  </option>
                ))}
              </select>
              <select
                value={newInstitutionId}
                onChange={(e) => setNewInstitutionId(e.target.value)}
                className="px-3 py-2 bg-white border border-slate-300 rounded-lg"
              >
                {(catalogue?.institutions ?? [])
                  .filter((i) => !i.isDemo)
                  .map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.countryCode} · {i.shortName}
                    </option>
                  ))}
              </select>
              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder={tr('Official URL (optional)', 'URL officielle (optionnel)')}
                  value={newOfficialUrl}
                  onChange={(e) => setNewOfficialUrl(e.target.value)}
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 font-semibold text-white bg-[#102440] rounded-lg whitespace-nowrap"
                >
                  {tr('Create', 'Créer')}
                </button>
              </div>
            </div>
          </form>

          {/* Edit / Record Verification Drawer */}
          {editingProg && (
            <div className="bg-white border border-[#102440] rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#102440]">
                  {tr('Edit & Verify:', 'Modifier et vérifier :')} {editingProg.name} ({editingProg.countryCode})
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingProg(null)}
                  className="text-xs text-slate-500 hover:text-[#102440]"
                >
                  {tr('Close', 'Fermer')}
                </button>
              </div>

              <form onSubmit={(e) => handleSaveProgrammeEdit(e, editingProg)} className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">{tr('Status', 'Statut')}</label>
                  <select
                    value={editingProg.status}
                    onChange={(e) =>
                      setEditingProg({ ...editingProg, status: e.target.value as ProgrammeStatus })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="requires_confirmation">{tr('Requires Confirmation', 'À confirmer')}</option>
                    <option value="active">{tr('Active (Verified)', 'Actif (vérifié)')}</option>
                    <option value="paused">{tr('Paused', 'En pause')}</option>
                    <option value="closed">{tr('Closed', 'Fermé')}</option>
                    <option value="expired">{tr('Expired', 'Expiré')}</option>
                    <option value="suspended">{tr('Suspended', 'Suspendu')}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">{tr('Coverage Max (%)', 'Couverture max. (%)')}</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={editingProg.coveragePctMax ?? ''}
                    onChange={(e) =>
                      setEditingProg({
                        ...editingProg,
                        coveragePctMax: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">{tr('Cap Amount & Currency', 'Plafond et devise')}</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={0}
                      placeholder={tr('Cap', 'Plafond')}
                      value={editingProg.capAmount ?? ''}
                      onChange={(e) =>
                        setEditingProg({
                          ...editingProg,
                          capAmount: e.target.value === '' ? null : Number(e.target.value),
                        })
                      }
                      className="flex-1 px-3 py-2 font-mono border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      maxLength={3}
                      placeholder={tr('CCY', 'DEV')}
                      value={editingProg.currency ?? ''}
                      onChange={(e) =>
                        setEditingProg({
                          ...editingProg,
                          currency: e.target.value ? e.target.value.toUpperCase() : null,
                        })
                      }
                      className="w-20 px-2 py-2 font-mono uppercase border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">{tr('Official Source URL', 'URL de la source officielle')}</label>
                  <input
                    type="url"
                    value={editingProg.officialSourceUrl ?? ''}
                    onChange={(e) =>
                      setEditingProg({ ...editingProg, officialSourceUrl: e.target.value || null })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full px-4 py-2 font-semibold text-white bg-[#102440] rounded-lg"
                  >
                    {tr('Save Parameters', 'Enregistrer les paramètres')}
                  </button>
                </div>
              </form>

              <div className="pt-4 border-t border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs items-end">
                <div className="md:col-span-2">
                  <label className="block font-semibold text-emerald-800 mb-1">
                    {tr('Record Verification — Official URL', 'Enregistrer la vérification — URL officielle')}
                  </label>
                  <input
                    type="url"
                    value={verifyUrl}
                    onChange={(e) => setVerifyUrl(e.target.value)}
                    placeholder="https://official-institution.example/programme"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">{tr('Verified Status', 'Statut vérifié')}</label>
                  <select
                    value={verifyStatus}
                    onChange={(e) => setVerifyStatus(e.target.value as ProgrammeStatus)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="active">{tr('Active', 'Actif')}</option>
                    <option value="paused">{tr('Paused', 'En pause')}</option>
                    <option value="closed">{tr('Closed', 'Fermé')}</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => handleRecordVerification(editingProg.id)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{tr('Record verification', 'Valider la vérification')}</span>
                </button>
              </div>
            </div>
          )}

          {/* Filter & Table */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="search"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder={tr('Filter by programme name or country...', 'Filtrer par nom de programme ou pays...')}
                className="flex-1 min-w-[220px] max-w-md px-3.5 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={staleOnly}
                  onChange={(e) => setStaleOnly(e.target.checked)}
                  className="rounded border-slate-300 text-[#102440]"
                />
                <span>
                  {tr(
                    `Show unverified / stale only (>${catalogue?.config.staleThresholdDays ?? 90}d)`,
                    `Afficher uniquement non vérifiés / obsolètes (>${catalogue?.config.staleThresholdDays ?? 90} j)`
                  )}
                </span>
              </label>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4 font-medium">{tr('Programme', 'Programme')}</th>
                    <th className="py-2.5 pr-4 font-medium">{tr('Country', 'Pays')}</th>
                    <th className="py-2.5 pr-4 font-medium">{tr('Status', 'Statut')}</th>
                    <th className="py-2.5 pr-4 font-medium">{tr('Last Verified', 'Dernière vérification')}</th>
                    <th className="py-2.5 text-right font-medium">{tr('Curate', 'Curation')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredProgrammes.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#102440]">{p.name}</span>
                          <GuaranteeDemoBadge isDemo={p.isDemo} />
                        </div>
                        {p.isStale && !p.isDemo && (
                          <div className="text-[11px] text-amber-700">{tr('Needs verification', 'Vérification requise')}</div>
                        )}
                      </td>
                      <td className="py-3 pr-4 font-mono">{p.countryCode}</td>
                      <td className="py-3 pr-4">
                        <GuaranteeProgrammeStatusText status={p.status} />
                      </td>
                      <td className="py-3 pr-4 font-mono">
                        {p.lastVerifiedAt ? p.lastVerifiedAt.slice(0, 10) : tr('Never verified', 'Jamais vérifié')}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProg(p);
                            setVerifyUrl(p.officialSourceUrl || '');
                            setVerifyStatus(p.status === 'requires_confirmation' ? 'active' : p.status);
                            setVerifyNote('');
                          }}
                          className="px-3 py-1 rounded border border-slate-300 text-[#102440] font-medium hover:bg-slate-50"
                        >
                          {tr('Edit / Verify', 'Modifier / Vérifier')}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'config' && configDraft && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#102440]">
              <Sliders className="w-4 h-4 text-[#A48449]" />
              <span>{tr('Verification & Classification Configuration', 'Configuration de vérification et de classification')}</span>
            </div>
            <button
              type="button"
              onClick={() => handleSaveConfig(configDraft)}
              className="px-4 py-2 font-semibold text-white bg-[#102440] rounded-lg"
            >
              {tr('Save Configuration', 'Enregistrer la configuration')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                {tr('Stale Verification Threshold (Days)', 'Seuil d’obsolescence de vérification (jours)')}
              </label>
              <input
                type="number"
                min={1}
                value={configDraft.staleThresholdDays}
                onChange={(e) =>
                  setConfigDraft({ ...configDraft, staleThresholdDays: Number(e.target.value) || 90 })
                }
                className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                {tr('Startup Max Company Age (Years)', 'Âge maximal startup (années)')}
              </label>
              <input
                type="number"
                min={1}
                value={configDraft.startupMaxAgeYears}
                onChange={(e) =>
                  setConfigDraft({ ...configDraft, startupMaxAgeYears: Number(e.target.value) || 5 })
                }
                className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                {tr('Medium SME Max Employees (EU)', 'Effectif max. ETI / PME moyenne (UE)')}
              </label>
              <input
                type="number"
                min={1}
                value={configDraft.euSmeRules.mediumMaxEmployees}
                onChange={(e) =>
                  setConfigDraft({
                    ...configDraft,
                    euSmeRules: {
                      ...configDraft.euSmeRules,
                      mediumMaxEmployees: Number(e.target.value) || 249,
                    },
                  })
                }
                className="w-full px-3 py-2 font-mono border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="font-semibold text-[#102440]">
              {tr(
                'Swiss 26-Canton Cooperative Routing Table (Editable)',
                'Table de routage des 26 cantons suisses vers les coopératives (modifiable)'
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
              {Object.entries(configDraft.swissCantonToInstitution).map(([canton, instId]) => (
                <div key={canton} className="border border-slate-200 rounded-lg p-2 space-y-1">
                  <div className="font-mono font-bold text-[#102440]">{canton}</div>
                  <select
                    value={instId}
                    onChange={(e) =>
                      setConfigDraft({
                        ...configDraft,
                        swissCantonToInstitution: {
                          ...configDraft.swissCantonToInstitution,
                          [canton]: e.target.value,
                        },
                      })
                    }
                    className="w-full px-1.5 py-1 text-[11px] bg-white border border-slate-300 rounded"
                  >
                    <option value="inst-ch-bg-mitte">BG Mitte</option>
                    <option value="inst-ch-bg-ost">BG Ost-Süd</option>
                    <option value="inst-ch-cautionnement">Cautionnement Romand</option>
                    <option value="inst-ch-saffa">SAFFA</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'import' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#102440]">
              <Upload className="w-4 h-4 text-[#A48449]" />
              <span>
                {tr(
                  'Bulk CSV / JSON Programme Import (Preview & Validate First)',
                  'Import en masse CSV / JSON (aperçu et validation préalables)'
                )}
              </span>
            </div>
            <select
              value={importFormat}
              onChange={(e) => {
                const fmt = e.target.value as 'csv' | 'json';
                setImportFormat(fmt);
                setImportPreview(null);
              }}
              className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg"
            >
              <option value="csv">CSV</option>
              <option value="json">{tr('JSON Array', 'Tableau JSON')}</option>
            </select>
          </div>

          <textarea
            rows={7}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            className="w-full p-3 font-mono text-[11px] border border-slate-300 rounded-lg"
          />

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handlePreviewImport}
              className="px-4 py-2 font-semibold text-[#102440] bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              {tr('Preview & Validate', 'Aperçu et validation')}
            </button>
            <button
              type="button"
              disabled={!importPreview || !importPreview.some((r) => r.valid)}
              onClick={handleCommitImport}
              className="px-4 py-2 font-semibold text-white bg-[#102440] rounded-lg disabled:opacity-50"
            >
              {tr('Commit Valid Rows', 'Importer les lignes valides')}
            </button>
          </div>

          {importPreview && (
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <th className="p-2.5 font-medium">{tr('Row', 'Ligne')}</th>
                    <th className="p-2.5 font-medium">{tr('Programme', 'Programme')}</th>
                    <th className="p-2.5 font-medium">{tr('Validation', 'Validation')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {importPreview.map((r) => (
                    <tr key={r.rowIndex}>
                      <td className="p-2.5 font-mono">{r.rowIndex}</td>
                      <td className="p-2.5 font-medium text-[#102440]">
                        {r.programme ? `${r.programme.name} (${r.programme.countryCode})` : '—'}
                      </td>
                      <td className="p-2.5">
                        {r.valid ? (
                          <span className="text-emerald-700 font-semibold">{tr('Valid', 'Valide')}</span>
                        ) : (
                          <span className="text-red-700">{r.errors.join('; ')}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'access' && isAdmin && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-xs">
          <h2 className="font-display text-base font-semibold text-[#102440]">
            {tr('Assign Guarantee Catalogue Curator Permission', 'Attribuer le rôle de curateur du catalogue')}
          </h2>
          <div className="divide-y divide-slate-100">
            {(workspace?.users ?? []).map((u) => {
              const userMembership = (workspace?.memberships ?? []).find((m) => m.userId === u.id);
              const userRole = userMembership?.role ?? u.accountType;
              const isUserAdmin = userRole === 'operations_admin';
              return (
                <div key={u.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-semibold text-[#102440]">{u.fullName}</div>
                    <div className="text-slate-500">
                      {u.email} · {userRole.replace(/_/g, ' ')}
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isUserAdmin || Boolean(u.canCurateGuarantees)}
                      disabled={isUserAdmin}
                      onChange={(e) => handleToggleCuratorUser(u.id, e.target.checked)}
                      className="rounded border-slate-300 text-[#102440]"
                    />
                    <span>
                      {isUserAdmin
                        ? tr('Always Curator (Admin)', 'Toujours curateur (Admin)')
                        : tr('Catalogue Curator', 'Curateur du catalogue')}
                    </span>
                  </label>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmClearDemo}
        title={tr('Delete All DEMO Guarantee Data?', 'Supprimer toutes les données de garantie DÉMO ?')}
        description={tr(
          'This permanently removes all DEMO programmes, DEMO institutions, DEMO sample guarantee checklists, and DEMO bank guarantee reviews. Real catalogue records (12 countries, named institutions, and verified terms) stay untouched.',
          'Cette action supprime définitivement tous les programmes DÉMO, institutions DÉMO, listes de contrôle exemples et examens bancaires DÉMO. Les données réelles du catalogue (12 pays, institutions nommées et conditions vérifiées) restent intactes.'
        )}
        confirmLabel={tr('Delete All DEMO Guarantee Data', 'Supprimer toutes les données DÉMO')}
        danger
        onCancel={() => setConfirmClearDemo(false)}
        onConfirm={handleClearDemoData}
      />
    </GuaranteesShell>
  );
};
