import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  FileUp,
  FolderOpen,
  History,
  Search,
  Share2,
  X,
} from 'lucide-react';
import { PortalLayout } from '../../components/LayoutShell.tsx';
import { DemoNoticeBanner, getApplicationStatusTone, StatusText } from '../../components/UiPrimitives.tsx';
import {
  CANONICAL_STATUS_LABELS,
  DOCUMENT_CENTRE_CATEGORIES,
  normalizeDocumentCategory,
  normalizeDocumentStatus,
} from '../../data/documentRequirementsConfig.ts';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useWorkflowCurrency } from '../../context/WorkflowCurrencyContext.tsx';
import { useWorkspace } from '../../context/WorkspaceContext.tsx';
import type { CanonicalDocumentStatus, DocumentCentreCategory, DocumentRecord } from '../../types/domain.ts';
import { formatLocalizedDateTime } from '../../utils/localization.ts';

const CATEGORY_LABELS_FR: Record<DocumentCentreCategory, string> = {
  Company: 'Entreprise',
  Financial: 'Financier',
  'Financing Application': 'Dossier de financement',
  'Collateral and Assets': 'Sûretés & Actifs',
  Insurance: 'Assurance',
  Guarantee: 'Garantie',
  'Due Diligence': 'Audit préalable (Due Diligence)',
  'Valuation Reports': 'Rapports de valorisation',
  'Business and Legal': 'Juridique & Activité',
};

const CANONICAL_STATUS_LABELS_FR: Record<CanonicalDocumentStatus, string> = {
  uploaded: 'Importé',
  awaiting_review: 'En attente d’examen',
  accepted: 'Accepté',
  missing: 'Manquant',
  expired: 'Expiré',
};

export const DocumentCentrePage: React.FC = () => {
  const { workspace, activeUser, activeOrg, apiRequest, uploadDocument, downloadDocument, refreshWorkspace, toast } = useWorkspace();
  const { workflowCurrency } = useWorkflowCurrency();
  const { lang, tr } = useLanguage();

  const categoryLabel = (cat: DocumentCentreCategory) => (lang === 'fr' ? CATEGORY_LABELS_FR[cat] : cat);
  const statusLabel = (st: CanonicalDocumentStatus) =>
    lang === 'fr' ? CANONICAL_STATUS_LABELS_FR[st] : CANONICAL_STATUS_LABELS[st];

  const isLenderOrInvestor = activeOrg?.accountType === 'lender' || activeOrg?.accountType === 'investor';
  const portalType = activeOrg?.accountType === 'lender' ? 'lender' : activeOrg?.accountType === 'investor' ? 'investor' : 'business';

  const documents = workspace?.documents ?? [];
  const applications = workspace?.applications ?? [];
  const organizations = workspace?.organizations ?? [];
  const currencies = workspace?.currencies ?? [];
  const partnerBanks = useMemo(
    () => organizations.filter((o) => o.accountType === 'lender' || o.accountType === 'investor'),
    [organizations]
  );

  const [searchParams] = useSearchParams();
  const paramCategory = searchParams.get('category') || 'ALL';
  const paramStatus = searchParams.get('status') || 'ALL';
  const paramQ = searchParams.get('q') || '';

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>(paramCategory);
  const [selectedStatus, setSelectedStatus] = useState<string>(paramStatus);
  const [searchQuery, setSearchQuery] = useState(paramQ);

  useEffect(() => {
    setSelectedCategory(searchParams.get('category') || 'ALL');
    setSelectedStatus(searchParams.get('status') || 'ALL');
    setSearchQuery(searchParams.get('q') || '');
  }, [searchParams]);

  // Upload form state
  const [uploadCategory, setUploadCategory] = useState<DocumentCentreCategory>('Financial');
  const [uploadAppId, setUploadAppId] = useState<string>('GENERAL-VAULT');
  const [reportingPeriod, setReportingPeriod] = useState<string>('FY 2025');
  const [docCurrency, setDocCurrency] = useState<string>(workflowCurrency || applications[0]?.currency || 'EUR');
  const [expiresAt, setExpiresAt] = useState<string>('');
  const [replacesDocId, setReplacesDocId] = useState<string>('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Preview & Sharing modals
  const [previewData, setPreviewData] = useState<{ doc: DocumentRecord; previewText: string } | null>(null);
  const [sharingDoc, setSharingDoc] = useState<DocumentRecord | null>(null);
  const [sharingSelection, setSharingSelection] = useState<string[]>([]);
  const [linkedAppsSelection, setLinkedAppsSelection] = useState<string[]>([]);
  const [savingSharing, setSavingSharing] = useState(false);

  const enrichedDocs = useMemo(() => {
    return documents.map((d) => {
      const cat = normalizeDocumentCategory(d.category);
      const normStatus = normalizeDocumentStatus(d);
      return { ...d, canonicalCategory: cat, canonicalStatus: normStatus };
    });
  }, [documents]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: enrichedDocs.length };
    DOCUMENT_CENTRE_CATEGORIES.forEach((c) => {
      counts[c] = enrichedDocs.filter((d) => d.canonicalCategory === c).length;
    });
    return counts;
  }, [enrichedDocs]);

  const statusCounts = useMemo(() => {
    return {
      uploaded: enrichedDocs.filter((d) => d.canonicalStatus === 'uploaded').length,
      awaiting_review: enrichedDocs.filter((d) => d.canonicalStatus === 'awaiting_review').length,
      accepted: enrichedDocs.filter((d) => d.canonicalStatus === 'accepted').length,
      missing: enrichedDocs.filter((d) => d.canonicalStatus === 'missing').length,
      expired: enrichedDocs.filter((d) => d.canonicalStatus === 'expired').length,
    };
  }, [enrichedDocs]);

  const filteredDocs = useMemo(() => {
    return enrichedDocs.filter((d) => {
      if (selectedCategory !== 'ALL' && d.canonicalCategory !== selectedCategory) return false;
      if (selectedStatus !== 'ALL' && d.canonicalStatus !== selectedStatus) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (
          !d.filename.toLowerCase().includes(q) &&
          !d.canonicalCategory.toLowerCase().includes(q) &&
          !categoryLabel(d.canonicalCategory).toLowerCase().includes(q) &&
          !d.reportingPeriod.toLowerCase().includes(q) &&
          !(d.applicationId || '').toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [enrichedDocs, selectedCategory, selectedStatus, searchQuery, lang]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast(
        tr(
          'Please select a file (PDF, XLS/XLSX, CSV, PNG, JPG, WEBP).',
          'Veuillez sélectionner un fichier (PDF, XLS/XLSX, CSV, PNG, JPG, WEBP).'
        ),
        'error'
      );
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('applicationId', uploadAppId || 'GENERAL-VAULT');
      formData.append('category', uploadCategory);
      formData.append('reportingPeriod', reportingPeriod);
      formData.append('currency', docCurrency || workflowCurrency || 'EUR');
      if (expiresAt) formData.append('expiresAt', expiresAt);
      if (replacesDocId) formData.append('replacesDocId', replacesDocId);

      const res = await uploadDocument(formData);
      await refreshWorkspace();
      toast(
        res.document.isDuplicate
          ? tr(
              `Uploaded "${res.document.filename}" (duplicate checksum flagged).`,
              `« ${res.document.filename} » importé (empreinte en doublon signalée).`
            )
          : tr(
              `Uploaded "${res.document.filename}" (v${res.document.version || 1}) to Document Centre.`,
              `« ${res.document.filename} » (v${res.document.version || 1}) importé dans le Centre documentaire.`
            ),
        res.document.isDuplicate ? 'info' : 'success'
      );
      setFile(null);
      setReplacesDocId('');
      setExpiresAt('');
    } catch {
      // handled in context
    } finally {
      setUploading(false);
    }
  };

  const handlePreview = async (doc: DocumentRecord) => {
    try {
      const res = await apiRequest<{ document: DocumentRecord; previewText: string }>(`/api/documents/${doc.id}/preview`);
      setPreviewData({ doc: res.document, previewText: res.previewText });
    } catch {
      // handled
    }
  };

  const openSharingModal = (doc: DocumentRecord) => {
    setSharingDoc(doc);
    setSharingSelection(doc.sharedWithOrgIds ?? []);
    setLinkedAppsSelection(
      doc.linkedRequestIds?.length
        ? doc.linkedRequestIds
        : doc.applicationId && doc.applicationId !== 'GENERAL-VAULT'
          ? [doc.applicationId]
          : []
    );
  };

  const handleSaveSharing = async () => {
    if (!sharingDoc) return;
    setSavingSharing(true);
    try {
      await apiRequest(`/api/documents/${sharingDoc.id}/sharing`, {
        method: 'PATCH',
        body: JSON.stringify({
          sharedWithOrgIds: sharingSelection,
          linkedRequestIds: linkedAppsSelection,
        }),
      });
      await refreshWorkspace();
      toast(
        tr(
          `Updated sharing consent and linked requests for "${sharingDoc.filename}".`,
          `Consentement de partage et dossiers liés mis à jour pour « ${sharingDoc.filename} ».`
        ),
        'success'
      );
      setSharingDoc(null);
    } catch {
      // handled
    } finally {
      setSavingSharing(false);
    }
  };

  const handleMarkStatus = async (docId: string, status: 'accepted' | 'awaiting_review' | 'expired') => {
    try {
      await apiRequest(`/api/documents/${docId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await refreshWorkspace();
      toast(
        tr(
          `Document marked as ${statusLabel(status)}.`,
          `Document marqué comme « ${statusLabel(status)} ».`
        ),
        'success'
      );
    } catch {
      // handled
    }
  };

  return (
    <PortalLayout portalType={portalType}>
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#10233F]">
              {tr('Shared Document Centre', 'Centre documentaire partagé')}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {tr(
                'Upload documents once, organize across 9 standard categories, track versions and expiration dates, and share with explicit recipient consent across Financing Requests, Collateral, Guarantees, and Financial Diagnostics.',
                'Importez vos documents une seule fois, classez-les en 9 catégories standard, suivez les versions et dates d’expiration, et partagez-les avec consentement explicite entre vos demandes de financement, sûretés, garanties et diagnostics financiers.'
              )}
            </p>
          </div>
          <div className="grid grid-cols-5 gap-2 text-center bg-white border border-slate-200 rounded-xl px-4 py-2.5 shrink-0">
            <div>
              <div className="text-[11px] text-slate-500">{tr('Uploaded', 'Importés')}</div>
              <div className="font-mono text-sm font-bold text-[#10233F] tabular-nums">{statusCounts.uploaded}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">{tr('Awaiting', 'En attente')}</div>
              <div className="font-mono text-sm font-bold text-amber-700 tabular-nums">{statusCounts.awaiting_review}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">{tr('Accepted', 'Acceptés')}</div>
              <div className="font-mono text-sm font-bold text-emerald-700 tabular-nums">{statusCounts.accepted}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">{tr('Missing', 'Manquants')}</div>
              <div className="font-mono text-sm font-bold text-amber-700 tabular-nums">{statusCounts.missing}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">{tr('Expired', 'Expirés')}</div>
              <div className="font-mono text-sm font-bold text-red-700 tabular-nums">{statusCounts.expired}</div>
            </div>
          </div>
        </div>

        <DemoNoticeBanner
          tone="warning"
          text={tr(
            'Privacy & Access Control: Documents stay private to your organization unless you grant explicit per-bank sharing consent or link them to an approved Financing Request access grant.',
            'Confidentialité et contrôle d’accès : vos documents restent strictement privés au sein de votre organisation tant que vous n’accordez pas un consentement explicite par établissement ou un lien vers une demande approuvée.'
          )}
        />

        {/* Upload Form (Available for Business, Chartered Accountant, Admin) */}
        {!isLenderOrInvestor && (
          <form onSubmit={handleUpload} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-[#10233F]">
                {replacesDocId
                  ? tr('Upload New Document Version', 'Importer une nouvelle version du document')
                  : tr('Upload to Shared Document Centre', 'Importer dans le Centre documentaire')}
              </h2>
              {replacesDocId && (
                <button
                  type="button"
                  onClick={() => setReplacesDocId('')}
                  className="text-xs text-slate-500 hover:text-[#10233F] underline"
                >
                  {tr('Cancel version replacement', 'Annuler le remplacement de version')}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Category', 'Catégorie')}</label>
                <select
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value as DocumentCentreCategory)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-[#10233F]"
                >
                  {DOCUMENT_CENTRE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{categoryLabel(c)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Link to Request (Optional)', 'Lier à un dossier (optionnel)')}</label>
                <select
                  value={uploadAppId}
                  onChange={(e) => setUploadAppId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-[#10233F]"
                >
                  <option value="GENERAL-VAULT">{tr('Shared Vault (Reuse Anywhere)', 'Coffre partagé (réutilisable partout)')}</option>
                  {applications.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.id} ({a.currency})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Period / Reference', 'Période / Référence')}</label>
                <input
                  type="text"
                  value={reportingPeriod}
                  onChange={(e) => setReportingPeriod(e.target.value)}
                  placeholder={tr('e.g. FY 2025 or Q1 2026', 'ex. Exercice 2025 ou T1 2026')}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Currency', 'Devise')}</label>
                <select
                  value={docCurrency}
                  onChange={(e) => setDocCurrency(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white text-[#10233F]"
                >
                  <option value="">{tr('Not monetary / General', 'Non monétaire / Général')}</option>
                  {currencies.map((c) => (
                    <option key={c.code} value={c.code}>{c.code}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">{tr('Expiration Date (Optional)', 'Date d’expiration (optionnel)')}</label>
                <input
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
              <input
                type="file"
                accept=".pdf,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.webp"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="text-xs text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border file:border-slate-200 file:text-xs file:font-medium file:bg-[#F6F8FB] file:text-[#10233F] hover:file:bg-slate-100"
              />
              <button
                type="submit"
                disabled={uploading}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50 shrink-0"
              >
                <FileUp className="w-4 h-4" />
                <span>
                  {uploading
                    ? tr('Uploading...', 'Import en cours...')
                    : replacesDocId
                      ? tr('Upload New Version', 'Importer nouvelle version')
                      : tr('Upload File', 'Importer le fichier')}
                </span>
              </button>
            </div>
          </form>
        )}

        {/* Category Folders & Search Filters */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-4 space-y-1.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 px-2 pb-1">
              {tr('9 Standard Categories', '9 catégories standard')}
            </div>
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                selectedCategory === 'ALL' ? 'bg-[#10233F] text-white' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2">
                <FolderOpen className="w-3.5 h-3.5" />
                <span>{tr('All Documents', 'Tous les documents')}</span>
              </span>
              <span className="font-mono">{categoryCounts.ALL}</span>
            </button>
            {DOCUMENT_CENTRE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left ${
                  selectedCategory === cat ? 'bg-[#10233F] text-white' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="truncate pr-2">{categoryLabel(cat)}</span>
                <span className="font-mono shrink-0">{categoryCounts[cat] || 0}</span>
              </button>
            ))}
          </div>

          <div className="lg:col-span-9 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={tr('Search filename, period, request ID...', 'Rechercher un fichier, une période ou une référence...')}
                  className="w-full pl-9 pr-3 py-1.5 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs text-slate-500">{tr('Status:', 'Statut :')}</label>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-[#10233F]"
                >
                  <option value="ALL">{tr('All Statuses', 'Tous les statuts')}</option>
                  <option value="uploaded">{statusLabel('uploaded')}</option>
                  <option value="awaiting_review">{statusLabel('awaiting_review')}</option>
                  <option value="accepted">{statusLabel('accepted')}</option>
                  <option value="missing">{statusLabel('missing')}</option>
                  <option value="expired">{statusLabel('expired')}</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F6F8FB] text-xs font-medium text-slate-600">
                    <th className="py-3 px-4">{tr('Document', 'Document')}</th>
                    <th className="py-3 px-4">{tr('Category & Period', 'Catégorie & Période')}</th>
                    <th className="py-3 px-4">{tr('Shared / Linked', 'Partage / Liens')}</th>
                    <th className="py-3 px-4">{tr('Status', 'Statut')}</th>
                    <th className="py-3 px-4">{tr('Updated / Expiry', 'Mise à jour / Exp.')}</th>
                    <th className="py-3 px-4 text-right">{tr('Actions', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredDocs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                        {tr('No documents match the current filters.', 'Aucun document ne correspond aux filtres actifs.')}
                      </td>
                    </tr>
                  ) : (
                    filteredDocs.map((doc) => {
                      const sharedCount = doc.sharedWithOrgIds?.length ?? 0;
                      const linkedReqs = Array.from(
                        new Set([
                          ...(doc.linkedRequestIds ?? []),
                          ...(doc.applicationId && doc.applicationId !== 'GENERAL-VAULT' ? [doc.applicationId] : []),
                        ])
                      );
                      return (
                        <tr key={doc.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4">
                            <div className="font-medium text-[#10233F] flex items-center gap-2">
                              <span>{doc.filename}</span>
                              <span className="text-[11px] font-mono text-slate-500">v{doc.version || 1}</span>
                            </div>
                            {doc.isDuplicate && (
                              <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-amber-700">
                                <AlertTriangle className="w-3 h-3" />
                                <span>{tr('Duplicate checksum flagged', 'Doublon détecté')}</span>
                              </div>
                            )}
                            {doc.reviewNotes && (
                              <div className="mt-0.5 text-xs text-slate-500">{doc.reviewNotes}</div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-700">
                            <div className="font-medium">{categoryLabel(doc.canonicalCategory)}</div>
                            <div className="text-slate-500">
                              {doc.reportingPeriod} {doc.currency ? `· ${doc.currency}` : ''}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600">
                            <div>
                              {linkedReqs.length > 0 ? (
                                <span className="font-mono text-[#10233F]">{linkedReqs.join(', ')}</span>
                              ) : (
                                <span className="text-slate-400">{tr('Reusable Vault', 'Coffre réutilisable')}</span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {sharedCount > 0
                                ? tr(`Shared explicitly with ${sharedCount} bank(s)`, `Partagé explicitement avec ${sharedCount} établissement(s)`)
                                : tr('Private (not shared)', 'Privé (non partagé)')}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <StatusText
                              label={statusLabel(doc.canonicalStatus)}
                              tone={getApplicationStatusTone(doc.canonicalStatus)}
                            />
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-500 tabular-nums">
                            <div>
                              {doc.uploadedAt
                                ? formatLocalizedDateTime(doc.uploadedAt, activeUser?.preferredDateFormat, activeUser?.preferredTimeZone)
                                : tr('Pending upload', 'En attente d’import')}
                            </div>
                            {doc.expiresAt && (
                              <div className={`text-[11px] ${doc.canonicalStatus === 'expired' ? 'text-red-700 font-semibold' : 'text-slate-500'}`}>
                                {tr('Exp:', 'Exp. :')} {doc.expiresAt}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {doc.canonicalStatus !== 'missing' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handlePreview(doc)}
                                    title={tr('Preview', 'Aperçu')}
                                    className="p-1.5 text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-[#10233F]"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => downloadDocument(doc.id, doc.filename)}
                                    title={tr('Download', 'Télécharger')}
                                    className="p-1.5 text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-[#10233F]"
                                  >
                                    <Download className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                              {!isLenderOrInvestor && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openSharingModal(doc)}
                                    title={tr('Manage Consent & Links', 'Gérer le partage et les liens')}
                                    className="p-1.5 text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-[#10233F]"
                                  >
                                    <Share2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setReplacesDocId(doc.id);
                                      setUploadCategory(doc.canonicalCategory);
                                      setReportingPeriod(doc.reportingPeriod);
                                      window.scrollTo({ top: 0, behavior: 'smooth' });
                                    }}
                                    title={tr('Upload New Version', 'Importer une nouvelle version')}
                                    className="p-1.5 text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-[#10233F]"
                                  >
                                    <History className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                              {isLenderOrInvestor && doc.canonicalStatus !== 'accepted' && doc.canonicalStatus !== 'missing' && (
                                <button
                                  type="button"
                                  onClick={() => handleMarkStatus(doc.id, 'accepted')}
                                  title={tr('Mark Accepted', 'Marquer comme accepté')}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-emerald-700 border border-emerald-200 rounded-lg hover:bg-emerald-50"
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>{tr('Accept', 'Accepter')}</span>
                                </button>
                              )}
                            </div>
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
      </div>

      {/* Document Preview Modal */}
      {previewData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 shadow-xl space-y-4">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-display text-base font-semibold text-[#10233F]">{previewData.doc.filename}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {categoryLabel(normalizeDocumentCategory(previewData.doc.category))} · v{previewData.doc.version || 1} · {previewData.doc.reportingPeriod}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewData(null)}
                className="p-1 text-slate-500 hover:text-[#10233F]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <pre className="p-4 rounded-lg bg-[#F6F8FB] border border-slate-200 text-xs font-mono text-slate-700 whitespace-pre-wrap max-h-80 overflow-y-auto">
              {previewData.previewText}
            </pre>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => downloadDocument(previewData.doc.id, previewData.doc.filename)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{tr('Download Full File', 'Télécharger le fichier complet')}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Explicit Consent Sharing & Request Linking Modal */}
      {sharingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-display text-base font-semibold text-[#10233F]">
                  {tr('Sharing Consent & Module Links', 'Consentement de partage & Liens')}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{sharingDoc.filename}</p>
              </div>
              <button type="button" onClick={() => setSharingDoc(null)} className="p-1 text-slate-500 hover:text-[#10233F]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#10233F]">
                {tr('Explicit Recipient Consent (Banks / Institutions)', 'Consentement explicite par destinataire (banques / établissements)')}
              </div>
              <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
                {partnerBanks.map((org) => {
                  const checked = sharingSelection.includes(org.id);
                  return (
                    <label key={org.id} className="flex items-center justify-between px-3 py-2 text-xs cursor-pointer hover:bg-slate-50">
                      <span className="font-medium text-[#10233F]">{org.name}</span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSharingSelection((prev) =>
                            prev.includes(org.id) ? prev.filter((id) => id !== org.id) : [...prev, org.id]
                          )
                        }
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#10233F]">
                {tr('Reuse Across Financing Requests', 'Réutiliser sur vos demandes de financement')}
              </div>
              <div className="max-h-32 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
                {applications.length === 0 ? (
                  <div className="p-3 text-xs text-slate-500">
                    {tr('No active financing requests yet.', 'Aucune demande de financement active pour le moment.')}
                  </div>
                ) : (
                  applications.map((a) => {
                    const checked = linkedAppsSelection.includes(a.id);
                    return (
                      <label key={a.id} className="flex items-center justify-between px-3 py-2 text-xs cursor-pointer hover:bg-slate-50">
                        <span className="font-mono text-[#10233F]">
                          {a.id} ({a.currency} {a.amount.toLocaleString()})
                        </span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setLinkedAppsSelection((prev) =>
                              prev.includes(a.id) ? prev.filter((id) => id !== a.id) : [...prev, a.id]
                            )
                          }
                        />
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSharingDoc(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                {tr('Cancel', 'Annuler')}
              </button>
              <button
                type="button"
                disabled={savingSharing}
                onClick={handleSaveSharing}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-50"
              >
                {savingSharing ? tr('Saving...', 'Enregistrement...') : tr('Save Consent & Links', 'Enregistrer le partage')}
              </button>
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
};
