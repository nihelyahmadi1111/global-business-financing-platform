import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  FileUp,
  FolderCheck,
  Link2,
  Shield,
} from 'lucide-react';
import {
  GuaranteeDemoBadge,
  GuaranteesShell,
} from '../../components/guarantees/GuaranteesShell.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import { useGuaranteesCatalogue } from '../../hooks/useGuaranteesCatalogue.ts';
import type { GuaranteeApplicationManualStatus } from '../../types/guarantees.ts';

const MANUAL_STATUS_OPTIONS: { value: GuaranteeApplicationManualStatus; en: string; fr: string }[] = [
  { value: 'draft_checklist', en: 'Draft Checklist (Self-Reported)', fr: 'Liste de contrôle brouillon (déclarative)' },
  { value: 'prepared', en: 'Prepared for Submission (Self-Reported)', fr: 'Prête pour dépôt (déclarative)' },
  { value: 'submitted_to_bank_partner', en: 'Submitted via Bank Partner (Self-Reported)', fr: 'Soumise via banque partenaire (déclarative)' },
  { value: 'submitted_to_institution', en: 'Submitted to Guarantee Institution (Self-Reported)', fr: 'Soumise à l’institution de garantie (déclarative)' },
  { value: 'under_partner_review', en: 'Under Partner Review (Self-Reported)', fr: 'En cours d’examen partenaire (déclarative)' },
  { value: 'self_reported_approved', en: 'Approved / Issued (Self-Reported)', fr: 'Approuvée / émise (déclarative)' },
  { value: 'self_reported_declined', en: 'Declined (Self-Reported)', fr: 'Refusée (déclarative)' },
  { value: 'withdrawn', en: 'Withdrawn (Self-Reported)', fr: 'Retirée (déclarative)' },
];

const MANUAL_STATUS_LABELS: Record<GuaranteeApplicationManualStatus, { en: string; fr: string }> =
  Object.fromEntries(MANUAL_STATUS_OPTIONS.map((o) => [o.value, { en: o.en, fr: o.fr }])) as Record<
    GuaranteeApplicationManualStatus,
    { en: string; fr: string }
  >;

export const GuaranteeApplicationsPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { lang, tr } = useLanguage();
  const { workspace, apiRequest, uploadDocument, refreshWorkspace, toast } = useWorkspace();
  const { catalogue, includeDemo, setIncludeDemo, compareIds } = useGuaranteesCatalogue();

  const numLocale = lang === 'fr' ? 'fr-FR' : 'en-GB';
  const rc = tr('Requires Confirmation', 'À confirmer');

  const formatStatusReportingLabel = (label: string) =>
    label === 'Self-Reported' ? tr('Self-Reported', 'Déclaratif') : label;

  const apps = workspace?.guaranteeApplications ?? [];
  const allSlots = workspace?.guaranteeApplicationDocuments ?? [];
  const allEvents = workspace?.guaranteeApplicationEvents ?? [];
  const vaultDocs = workspace?.documents ?? [];
  const financingApps = workspace?.applications ?? [];
  const bankReviews = workspace?.bankGuaranteeReviews ?? [];

  const selectedApp = useMemo(() => (id ? apps.find((a) => a.id === id) ?? null : null), [id, apps]);

  const [newProgId, setNewProgId] = useState('');
  const [newLinkedFinId, setNewLinkedFinId] = useState('');
  const [newConsent, setNewConsent] = useState(false);
  const [creating, setCreating] = useState(false);

  const [notesDraft, setNotesDraft] = useState<string | null>(null);
  const [savingPatch, setSavingPatch] = useState(false);
  const [vaultSelectBySlot, setVaultSelectBySlot] = useState<Record<string, string>>({});
  const [uploadingSlotId, setUploadingSlotId] = useState<string | null>(null);

  const handleCreateChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProgId) return;
    setCreating(true);
    try {
      const linkedFin = financingApps.find((f) => f.id === newLinkedFinId);
      const res = await apiRequest<{ guaranteeApplication: { id: string } }>('/api/guarantees/applications', {
        method: 'POST',
        body: JSON.stringify({
          programmeId: newProgId,
          linkedFinancingApplicationId: linkedFin?.id || undefined,
          linkedLenderOrgIds: linkedFin?.selectedTargetOrgIds || [],
          financingCurrency: linkedFin?.currency || null,
          requestedFinancingAmount: linkedFin?.amount ?? null,
          consentSharedWithBanks: newConsent,
        }),
      });
      toast(tr('Created manual guarantee application checklist.', 'Liste de contrôle de demande de garantie créée.'), 'success');
      navigate(`/guarantees/applications/${res.guaranteeApplication.id}`);
    } catch {
      // handled
    } finally {
      setCreating(false);
    }
  };

  const handlePatchApp = async (
    appId: string,
    updates: {
      manualStatus?: GuaranteeApplicationManualStatus;
      notes?: string;
      linkedFinancingApplicationId?: string;
      consentSharedWithBanks?: boolean;
    }
  ) => {
    setSavingPatch(true);
    try {
      await apiRequest(`/api/guarantees/applications/${appId}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      toast(tr('Guarantee checklist updated (Self-Reported).', 'Liste de contrôle mise à jour (déclarative).'), 'success');
    } catch {
      // handled
    } finally {
      setSavingPatch(false);
    }
  };

  const handleLinkVault = async (appId: string, slotId: string) => {
    const vaultDocumentId = vaultSelectBySlot[slotId];
    if (!vaultDocumentId) {
      toast(tr('Choose an existing Document Vault file first.', 'Sélectionnez d’abord un fichier existant du coffre documentaire.'), 'error');
      return;
    }
    try {
      await apiRequest(`/api/guarantees/applications/${appId}/documents/${slotId}/link-vault`, {
        method: 'POST',
        body: JSON.stringify({ vaultDocumentId, markUploaded: false }),
      });
      toast(tr('Linked Document Vault file by ID (zero duplication).', 'Fichier du coffre documentaire lié par identifiant (sans duplication).'), 'success');
    } catch {
      // handled
    }
  };

  const handleDirectUploadAndLink = async (slotId: string, category: string, file: File | null) => {
    if (!selectedApp || !file) return;
    setUploadingSlotId(slotId);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('applicationId', selectedApp.linkedFinancingApplicationId || 'GENERAL-VAULT');
      fd.append('category', category || 'Guarantee Evidence');
      fd.append('reportingPeriod', 'FY 2026');
      fd.append('currency', selectedApp.financingCurrency || 'EUR');
      const uploaded = await uploadDocument(fd);

      await apiRequest(`/api/guarantees/applications/${selectedApp.id}/documents/${slotId}/link-vault`, {
        method: 'POST',
        body: JSON.stringify({ vaultDocumentId: uploaded.document.id, markUploaded: true }),
      });
      await refreshWorkspace();
      toast(
        tr(
          `Uploaded "${uploaded.document.filename}" once to Document Vault & linked to checklist.`,
          `« ${uploaded.document.filename} » téléversé une seule fois dans le coffre et lié à la liste de contrôle.`
        ),
        'success'
      );
    } catch {
      // handled
    } finally {
      setUploadingSlotId(null);
    }
  };

  if (id && !selectedApp) {
    return (
      <GuaranteesShell
        title={tr('Guarantee Checklist Not Found', 'Liste de contrôle introuvable')}
        subtitle={tr(
          "The requested guarantee application checklist is not in your organization's workspace.",
          'La liste de contrôle demandée ne figure pas dans l’espace de votre entreprise.'
        )}
        includeDemo={includeDemo}
        onToggleDemo={setIncludeDemo}
        compareCount={compareIds.length}
      >
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <Link to="/guarantees/applications" className="text-sm font-medium text-[#102440] underline">
            {tr('Back to My Guarantee Checklists', 'Retour à mes listes de contrôle')}
          </Link>
        </div>
      </GuaranteesShell>
    );
  }

  if (selectedApp) {
    const slots = allSlots.filter((s) => s.guaranteeApplicationId === selectedApp.id);
    const events = allEvents.filter((e) => e.guaranteeApplicationId === selectedApp.id);
    const relatedBankReviews = bankReviews.filter(
      (r) => r.guaranteeApplicationId === selectedApp.id || (selectedApp.linkedFinancingApplicationId && r.financingApplicationId === selectedApp.linkedFinancingApplicationId)
    );
    const completedCount = slots.filter((s) => s.status !== 'missing').length;

    return (
      <GuaranteesShell
        title={`${selectedApp.programmeName} — ${tr('Checklist & Evidence', 'Liste de contrôle et justificatifs')}`}
        subtitle={`${selectedApp.institutionName} (${selectedApp.countryCode}) · ${tr('Status Tracking:', 'Suivi du statut :')} ${formatStatusReportingLabel(selectedApp.statusReportingLabel)}`}
        includeDemo={includeDemo}
        onToggleDemo={setIncludeDemo}
        compareCount={compareIds.length}
        actions={
          <Link
            to="/guarantees/applications"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#102440] bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{tr('All Checklists', 'Toutes les listes')}</span>
          </Link>
        }
      >
        <div className="space-y-6">
          {/* Manual Status & Bank Consent Panel */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <Shield className="w-5 h-5 text-[#A48449]" />
                <div>
                  <div className="text-sm font-semibold text-[#102440] flex items-center gap-2">
                    <span>{tr('Self-Reported Manual Workflow', 'Suivi manuel déclaratif')}</span>
                    <GuaranteeDemoBadge isDemo={selectedApp.isDemo} />
                  </div>
                  <div className="text-xs text-slate-500">
                    {tr(
                      'All status updates are self-reported by your company until reviewed independently by a participating bank.',
                      'Toutes les mises à jour de statut sont déclaratives tant qu’une banque participante n’a pas effectué son examen indépendant.'
                    )}
                  </div>
                </div>
              </div>
              <div className="text-xs font-mono text-slate-600">
                {tr('Checklist readiness:', 'État d’avancement :')} <strong>{completedCount}/{slots.length}</strong>{' '}
                {tr('documents attached', 'documents joints')}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-[#102440] mb-1">
                  {tr('Manual Status', 'Statut manuel')} ({formatStatusReportingLabel(selectedApp.statusReportingLabel)})
                </label>
                <select
                  value={selectedApp.manualStatus}
                  disabled={savingPatch}
                  onChange={(e) =>
                    handlePatchApp(selectedApp.id, { manualStatus: e.target.value as GuaranteeApplicationManualStatus })
                  }
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-[#102440]"
                >
                  {MANUAL_STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {lang === 'fr' ? opt.fr : opt.en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-[#102440] mb-1">
                  {tr('Linked Financing Request', 'Demande de financement liée')}
                </label>
                <select
                  value={selectedApp.linkedFinancingApplicationId || ''}
                  disabled={savingPatch}
                  onChange={(e) => handlePatchApp(selectedApp.id, { linkedFinancingApplicationId: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-[#102440]"
                >
                  <option value="">{tr('Standalone (Not linked)', 'Autonome (non liée)')}</option>
                  {financingApps.map((fa) => (
                    <option key={fa.id} value={fa.id}>
                      {fa.id} — {fa.currency} {fa.amount.toLocaleString(numLocale)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col justify-end">
                <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 bg-[#FAFAF8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedApp.consentSharedWithBanks}
                    disabled={savingPatch}
                    onChange={(e) => handlePatchApp(selectedApp.id, { consentSharedWithBanks: e.target.checked })}
                    className="mt-0.5 rounded border-slate-300 text-[#102440]"
                  />
                  <span>
                    <strong className="block text-[#102440]">
                      {tr('Consent to share with banks', 'Consentement au partage avec les banques')}
                    </strong>
                    <span className="text-[11px] text-slate-500">
                      {tr(
                        'Only when checked can authorized lenders view this candidate guarantee.',
                        'Cette option doit être cochée pour que les prêteurs autorisés consultent cette garantie candidate.'
                      )}
                    </span>
                  </span>
                </label>
              </div>
            </div>

            {selectedApp.requestedFinancingAmount !== null && selectedApp.financingCurrency && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-xs">
                <div className="border border-slate-200 rounded-lg p-3">
                  <div className="text-slate-500">{tr('Linked Financing Facility', 'Ligne de financement liée')}</div>
                  <div className="mt-1 font-mono font-bold text-[#102440]">
                    {selectedApp.financingCurrency} {selectedApp.requestedFinancingAmount.toLocaleString(numLocale)}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-lg p-3">
                  <div className="text-slate-500">{tr('Indicative Covered Amount', 'Montant couvert indicatif')}</div>
                  <div className="mt-1 font-mono font-bold text-emerald-700">
                    {selectedApp.estimatedCoveredAmount !== null
                      ? `${selectedApp.financingCurrency} ${selectedApp.estimatedCoveredAmount.toLocaleString(numLocale)}`
                      : rc}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-lg p-3">
                  <div className="text-slate-500">{tr('Indicative Uncovered Exposure', 'Exposition non couverte indicative')}</div>
                  <div className="mt-1 font-mono font-bold text-[#102440]">
                    {selectedApp.estimatedUncoveredAmount !== null
                      ? `${selectedApp.financingCurrency} ${selectedApp.estimatedUncoveredAmount.toLocaleString(numLocale)}`
                      : rc}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2 text-xs">
              <label className="block font-semibold text-[#102440]">{tr('Company Notes', 'Notes de l’entreprise')}</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={notesDraft ?? selectedApp.notes ?? ''}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder={tr(
                    'Record submission dates, institution reference numbers, or reminders...',
                    'Notez les dates de dépôt, numéros de dossier ou rappels...'
                  )}
                  className="flex-1 px-3 py-2 border border-slate-300 rounded-lg"
                />
                <button
                  type="button"
                  disabled={savingPatch}
                  onClick={() => handlePatchApp(selectedApp.id, { notes: notesDraft ?? selectedApp.notes ?? '' })}
                  className="px-4 py-2 font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B]"
                >
                  {tr('Save Note', 'Enregistrer')}
                </button>
              </div>
            </div>
          </div>

          {/* Checklist Documents (Link Vault Item OR Upload Once) */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#102440]">
                {tr(
                  'Required Documents Checklist (Zero-Duplication Document Vault Linking)',
                  'Liste des documents requis (liaison sans duplication depuis le coffre)'
                )}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {tr(
                  'Link existing files from your Document Vault by ID, or upload a new file once into the Document Vault and attach it automatically.',
                  'Liez des fichiers déjà présents dans votre coffre documentaire par identifiant, ou téléversez un nouveau document une seule fois pour l’associer automatiquement.'
                )}
              </p>
            </div>

            <div className="divide-y divide-slate-200">
              {slots.map((slot) => (
                <div key={slot.id} className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-[#102440]">{slot.documentName}</span>
                      <span className="text-[11px] text-slate-500">
                        {slot.isMandatory ? tr('Mandatory', 'Obligatoire') : tr('Optional', 'Facultatif')} · {slot.category}
                      </span>
                    </div>
                    {slot.vaultDocumentId ? (
                      <div className="flex items-center gap-1.5 text-emerald-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>
                          {tr('Linked to Vault Document', 'Lié au document du coffre')}{' '}
                          <span className="font-mono">{slot.vaultDocumentId}</span> ({slot.vaultFilename})
                        </span>
                      </div>
                    ) : (
                      <div className="text-amber-700">
                        {tr('Missing — link existing Vault file or upload below', 'Manquant — liez un fichier existant du coffre ou téléversez-en un ci-dessous')}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      value={vaultSelectBySlot[slot.id] || ''}
                      onChange={(e) =>
                        setVaultSelectBySlot((prev) => ({ ...prev, [slot.id]: e.target.value }))
                      }
                      className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg max-w-[230px]"
                    >
                      <option value="">{tr('Choose existing Vault file...', 'Choisir un fichier du coffre...')}</option>
                      {vaultDocs.map((vd) => (
                        <option key={vd.id} value={vd.id}>
                          {vd.filename} ({vd.category})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleLinkVault(selectedApp.id, slot.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 font-medium text-[#102440] bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>{tr('Link Vault File', 'Lier le fichier')}</span>
                    </button>

                    <label className="inline-flex items-center gap-1 px-3 py-1.5 font-medium text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] cursor-pointer">
                      <FileUp className="w-3.5 h-3.5" />
                      <span>
                        {uploadingSlotId === slot.id
                          ? tr('Uploading...', 'Téléversement...')
                          : tr('Upload to Vault & Link', 'Téléverser et lier')}
                      </span>
                      <input
                        type="file"
                        className="sr-only"
                        disabled={uploadingSlotId === slot.id}
                        onChange={(e) => {
                          const file = e.target.files?.[0] ?? null;
                          void handleDirectUploadAndLink(slot.id, slot.category, file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bank Review Feedback (without private bank internal notes) & Event Timeline */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-base font-semibold text-[#102440]">
                {tr('Participating Bank Guarantee Reviews', 'Examens de garantie par les banques participantes')}
              </h2>
              {relatedBankReviews.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {tr(
                    'No lender guarantee review recorded yet. Risk mitigation remains unverified until a participating bank completes review.',
                    'Aucun examen de garantie enregistré par un prêteur pour le moment. L’atténuation du risque reste non vérifiée tant qu’une banque participante n’a pas validé le dossier.'
                  )}
                </p>
              ) : (
                <div className="space-y-3 text-xs">
                  {relatedBankReviews.map((rev) => (
                    <div key={rev.id} className="border border-slate-200 rounded-lg p-3.5 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#102440]">{rev.lenderOrgName}</span>
                        <span className="font-mono text-emerald-700 font-semibold">
                          {rev.reviewStatus.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <div className="font-mono text-slate-600">
                        {tr('Confirmed %:', '% confirmé :')} {rev.confirmedCoveragePct !== null ? `${rev.confirmedCoveragePct}%` : rc} · {tr('Cap:', 'Plafond :')}{' '}
                        {rev.confirmedCapAmount !== null ? `${rev.currency || ''} ${rev.confirmedCapAmount.toLocaleString(numLocale)}` : rc}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {tr('Reviewed', 'Examiné le')} {rev.reviewedAt.slice(0, 10)} · {rev.reviewedBy}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-base font-semibold text-[#102440]">
                {tr('Checklist Event Log', 'Journal des événements')}
              </h2>
              <ul className="divide-y divide-slate-100 text-xs">
                {events.map((ev) => (
                  <li key={ev.id} className="py-2.5">
                    <div className="font-medium text-[#102440]">{ev.summary}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {ev.createdAt.slice(0, 16).replace('T', ' ')} · {ev.actorName}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </GuaranteesShell>
    );
  }

  return (
    <GuaranteesShell
      title={tr('My Guarantee Applications & Checklists', 'Mes demandes et listes de contrôle de garantie')}
      subtitle={tr(
        'Track manual self-reported guarantee preparations, link existing Document Vault files with zero duplication, and manage bank sharing consent.',
        'Suivez vos préparations déclaratives de garanties, liez vos fichiers du coffre documentaire sans duplication et gérez le consentement de partage bancaire.'
      )}
      includeDemo={includeDemo}
      onToggleDemo={setIncludeDemo}
      compareCount={compareIds.length}
    >
      {/* Create New Checklist Form */}
      <form onSubmit={handleCreateChecklist} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#102440]">
          <FolderCheck className="w-4 h-4 text-[#A48449]" />
          <span>{tr('Start a New Guarantee Application Checklist', 'Démarrer une nouvelle liste de contrôle de garantie')}</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">{tr('Guarantee Programme', 'Programme de garantie')}</label>
            <select
              value={newProgId}
              onChange={(e) => setNewProgId(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
            >
              <option value="">{tr('Select programme...', 'Sélectionner un programme...')}</option>
              {(catalogue?.programmes ?? []).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.isDemo ? '[DEMO] ' : ''}{p.name} ({p.countryCode})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              {tr('Optional: Link Financing Request', 'Optionnel : lier une demande de financement')}
            </label>
            <select
              value={newLinkedFinId}
              onChange={(e) => setNewLinkedFinId(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg"
            >
              <option value="">{tr('Standalone checklist', 'Liste de contrôle autonome')}</option>
              {financingApps.map((fa) => (
                <option key={fa.id} value={fa.id}>
                  {fa.id} — {fa.currency} {fa.amount.toLocaleString(numLocale)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={!newProgId || creating}
              className="w-full px-4 py-2 font-semibold text-white bg-[#102440] rounded-lg hover:bg-[#142C4B] disabled:opacity-50"
            >
              {creating ? tr('Creating...', 'Création...') : tr('Create Checklist', 'Créer la liste de contrôle')}
            </button>
          </div>
        </div>
        <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
          <input
            type="checkbox"
            checked={newConsent}
            onChange={(e) => setNewConsent(e.target.checked)}
            className="rounded border-slate-300 text-[#102440]"
          />
          <span>
            {tr(
              'Grant consent immediately to share this candidate checklist with selected participating banks',
              'Autoriser immédiatement le partage de cette liste candidate avec les banques participantes sélectionnées'
            )}
          </span>
        </label>
      </form>

      {/* Applications Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-[#102440]">
          {tr(`Active & Draft Guarantee Checklists (${apps.length})`, `Listes de contrôle actives et brouillons (${apps.length})`)}
        </h2>
        {apps.length === 0 ? (
          <p className="text-xs text-slate-500">
            {tr(
              'No guarantee application checklists yet. Start one above or from the 16-question Guided Check.',
              'Aucune liste de contrôle pour le moment. Créez-en une ci-dessus ou depuis le test guidé en 16 questions.'
            )}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">{tr('Programme', 'Programme')}</th>
                  <th className="py-2.5 pr-4 font-medium">{tr('Status (Self-Reported)', 'Statut (déclaratif)')}</th>
                  <th className="py-2.5 pr-4 font-medium">{tr('Linked Financing', 'Financement lié')}</th>
                  <th className="py-2.5 pr-4 font-medium">{tr('Bank Consent', 'Consentement bancaire')}</th>
                  <th className="py-2.5 text-right font-medium">{tr('Action', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {apps.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/guarantees/applications/${app.id}`}
                          className="font-semibold text-[#102440] hover:underline"
                        >
                          {app.programmeName}
                        </Link>
                        <GuaranteeDemoBadge isDemo={app.isDemo} />
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {app.institutionName} · {app.countryCode}
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="font-medium text-[#102440]">
                        {MANUAL_STATUS_LABELS[app.manualStatus]?.[lang] ?? app.manualStatus.replace(/_/g, ' ')}
                      </span>
                      <div className="text-[11px] text-slate-500">{formatStatusReportingLabel(app.statusReportingLabel)}</div>
                    </td>
                    <td className="py-3 pr-4 font-mono text-slate-700">
                      {app.linkedFinancingApplicationId ? (
                        <Link
                          to={`/business/financing-requests/${app.linkedFinancingApplicationId}`}
                          className="text-[#102440] hover:underline"
                        >
                          {app.linkedFinancingApplicationId}
                        </Link>
                      ) : (
                        tr('Standalone', 'Autonome')
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <span className={app.consentSharedWithBanks ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
                        {app.consentSharedWithBanks
                          ? tr('Shared with consent', 'Partagé avec consentement')
                          : tr('Private to company', 'Privé à l’entreprise')}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <Link
                        to={`/guarantees/applications/${app.id}`}
                        className="px-3 py-1.5 rounded border border-slate-200 text-[#102440] font-medium hover:bg-slate-50"
                      >
                        {tr('Manage Checklist', 'Gérer la liste')}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </GuaranteesShell>
  );
};
