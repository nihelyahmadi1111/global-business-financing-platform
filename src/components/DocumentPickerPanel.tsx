import React, { useMemo, useState } from 'react';
import { Check, FileUp, FolderCheck } from 'lucide-react';
import {
  DOCUMENT_CENTRE_CATEGORIES,
  normalizeDocumentCategory,
  normalizeDocumentStatus,
} from '../data/documentRequirementsConfig.ts';
import { useLanguage } from '../context/LanguageContext.tsx';
import { useWorkspace } from '../context/WorkspaceContext.tsx';
import { translateCanonicalDocStatus, translateDocCategory } from '../i18n/portalCopy.ts';
import type { DocumentCentreCategory } from '../types/domain.ts';

interface DocumentPickerPanelProps {
  title?: string;
  selectedDocIds: string[];
  onChangeSelected: (docIds: string[]) => void;
  defaultCategory?: DocumentCentreCategory;
  applicationId?: string;
  linkedCollateralId?: string;
  sharedWithOrgIds?: string[];
  defaultCurrency?: string;
}

export const DocumentPickerPanel: React.FC<DocumentPickerPanelProps> = ({
  title,
  selectedDocIds,
  onChangeSelected,
  defaultCategory = 'Financing Application',
  applicationId = 'GENERAL-VAULT',
  linkedCollateralId,
  sharedWithOrgIds = [],
  defaultCurrency = 'EUR',
}) => {
  const { workspace, uploadDocument, refreshWorkspace, toast } = useWorkspace();
  const { lang, tr } = useLanguage();
  const documents = workspace?.documents ?? [];
  const effectiveTitle = title ?? tr('Attach Supporting Documents (Shared Document Centre)', 'Joindre des pièces justificatives (Centre documentaire)');

  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [uploadCategory, setUploadCategory] = useState<DocumentCentreCategory>(defaultCategory);
  const [reportingPeriod, setReportingPeriod] = useState('Current');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const visibleDocs = useMemo(() => {
    return documents.filter((d) => {
      if (categoryFilter !== 'ALL' && normalizeDocumentCategory(d.category) !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [documents, categoryFilter]);

  const toggleDoc = (docId: string) => {
    if (selectedDocIds.includes(docId)) {
      onChangeSelected(selectedDocIds.filter((id) => id !== docId));
    } else {
      onChangeSelected([...selectedDocIds, docId]);
    }
  };

  const handleQuickUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast(tr('Select a file to upload into the Shared Document Centre.', 'Sélectionnez un fichier à importer dans le centre documentaire.'), 'error');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('applicationId', applicationId);
      formData.append('category', uploadCategory);
      formData.append('reportingPeriod', reportingPeriod);
      formData.append('currency', defaultCurrency);
      if (linkedCollateralId) {
        formData.append('linkedCollateralId', linkedCollateralId);
      }
      if (sharedWithOrgIds.length > 0) {
        formData.append('sharedWithOrgIds', JSON.stringify(sharedWithOrgIds));
      }
      const res = await uploadDocument(formData);
      onChangeSelected(Array.from(new Set([...selectedDocIds, res.document.id])));
      setFile(null);
      await refreshWorkspace();
      toast(
        tr(
          `Uploaded "${res.document.filename}" to Shared Document Centre & attached.`,
          `« ${res.document.filename} » importé dans le centre documentaire et joint.`
        ),
        'success'
      );
    } catch {
      // handled in context
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="border border-slate-200 rounded-xl bg-[#FAFAF8] p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FolderCheck className="w-4 h-4 text-[#10233F]" />
          <h4 className="text-xs font-semibold text-[#10233F] uppercase tracking-wider">{effectiveTitle}</h4>
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white text-[#10233F]"
        >
          <option value="ALL">{tr(`All categories (${documents.length})`, `Toutes catégories (${documents.length})`)}</option>
          {DOCUMENT_CENTRE_CATEGORIES.map((c) => (
            <option key={c} value={c}>{translateDocCategory(c, lang)}</option>
          ))}
        </select>
      </div>

      {/* Existing Reusable Document List */}
      <div className="max-h-48 overflow-y-auto divide-y divide-slate-200/80 border border-slate-200 rounded-lg bg-white">
        {visibleDocs.length === 0 ? (
          <div className="p-3 text-xs text-slate-500">
            {tr(
              'No existing documents in this category yet. Upload below to add one once and reuse everywhere.',
              'Aucun document dans cette catégorie. Déposez un fichier ci-dessous pour le réutiliser partout.'
            )}
          </div>
        ) : (
          visibleDocs.map((doc) => {
            const checked = selectedDocIds.includes(doc.id);
            const normStatus = normalizeDocumentStatus(doc);
            return (
              <label
                key={doc.id}
                className={`flex items-center justify-between gap-3 px-3 py-2 text-xs cursor-pointer hover:bg-slate-50 ${
                  checked ? 'bg-[#F6EFE2]/60' : ''
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                      checked ? 'bg-[#10233F] border-[#10233F] text-white' : 'border-slate-300 bg-white'
                    }`}
                  >
                    {checked && <Check className="w-3 h-3" />}
                  </span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleDoc(doc.id)}
                    className="sr-only"
                  />
                  <span className="font-medium text-[#10233F] truncate">{doc.filename}</span>
                  <span className="text-slate-500 shrink-0">v{doc.version || 1}</span>
                </span>
                <span className="flex items-center gap-2 text-[11px] text-slate-500 shrink-0">
                  <span>{translateDocCategory(normalizeDocumentCategory(doc.category), lang)}</span>
                  <span>·</span>
                  <span>{translateCanonicalDocStatus(normStatus, lang)}</span>
                </span>
              </label>
            );
          })
        )}
      </div>

      {/* Inline Upload into Shared Document Centre */}
      <div className="pt-2 border-t border-slate-200 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
        <div className="md:col-span-3">
          <select
            value={uploadCategory}
            onChange={(e) => setUploadCategory(e.target.value as DocumentCentreCategory)}
            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-[#10233F]"
          >
            {DOCUMENT_CENTRE_CATEGORIES.map((c) => (
              <option key={c} value={c}>{translateDocCategory(c, lang)}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <input
            type="text"
            value={reportingPeriod}
            onChange={(e) => setReportingPeriod(e.target.value)}
            placeholder={tr('Period', 'Période')}
            className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
          />
        </div>
        <div className="md:col-span-5">
          <input
            type="file"
            accept=".pdf,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.webp"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="w-full text-xs text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded file:border file:border-slate-200 file:text-xs file:bg-white file:text-[#10233F]"
          />
        </div>
        <div className="md:col-span-2 flex justify-end">
          <button
            type="button"
            disabled={uploading || !file}
            onClick={handleQuickUpload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] disabled:opacity-40 whitespace-nowrap"
          >
            <FileUp className="w-3.5 h-3.5" />
            <span>{uploading ? tr('Uploading...', 'Envoi...') : tr('Upload', 'Importer')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
