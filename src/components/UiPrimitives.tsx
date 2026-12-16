import React from 'react';
import { useLanguage } from '../context/LanguageContext.tsx';

/**
 * Clean unboxed or subtle hairline status text (respects zero-pill discipline:
 * no candy capsules or decorative pulsing dots).
 */
export const StatusText: React.FC<{
  label: string;
  tone?: 'neutral' | 'info' | 'warning' | 'success' | 'danger';
}> = ({ label, tone = 'neutral' }) => {
  const styles: Record<string, string> = {
    neutral: 'text-slate-600',
    info: 'text-[#10233F] font-medium',
    warning: 'text-amber-700 font-medium',
    success: 'text-emerald-700 font-medium',
    danger: 'text-red-700 font-medium',
  };
  return <span className={`text-xs whitespace-nowrap ${styles[tone]}`}>{label}</span>;
};

export function getApplicationStatusTone(
  status: string
): 'neutral' | 'info' | 'warning' | 'success' | 'danger' {
  switch (status) {
    case 'approved':
    case 'validated':
    case 'accepted':
      return 'success';
    case 'documents_requested':
    case 'additional_info_required':
    case 'awaiting_review':
    case 'watchlist':
    case 'missing':
      return 'warning';
    case 'declined':
    case 'rejected':
    case 'overdue':
    case 'expired':
      return 'danger';
    case 'under_review':
    case 'financial_analysis':
    case 'awaiting_decision':
    case 'uploaded':
      return 'info';
    default:
      return 'neutral';
  }
}

export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}> = ({ open, title, description, confirmLabel, danger = false, onCancel, onConfirm }) => {
  const { tr } = useLanguage();
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 shadow-xl">
        <h3 id="confirm-modal-title" className="font-display text-lg font-semibold text-[#10233F]">
          {title}
        </h3>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">{description}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors focus-visible:outline-2 focus-visible:outline-[#10233F]"
          >
            {tr('Cancel', 'Annuler')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-[#10233F] ${
              danger ? 'bg-red-700 hover:bg-red-800' : 'bg-[#10233F] hover:bg-[#183256]'
            }`}
          >
            {confirmLabel ?? tr('Confirm', 'Confirmer')}
          </button>
        </div>
      </div>
    </div>
  );
};

export const EmptyStateBlock: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="border border-slate-200 bg-white rounded-xl p-10 text-center">
    <h3 className="font-display text-base font-semibold text-[#10233F]">{title}</h3>
    <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto leading-relaxed">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-5 px-4 py-2 text-sm font-medium text-white bg-[#10233F] rounded-lg hover:bg-[#183256] transition-colors"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const DemoNoticeBanner: React.FC<{ text: string; tone?: 'neutral' | 'warning' }> = ({
  text,
  tone = 'neutral',
}) => (
  <div
    className={`rounded-lg border px-4 py-2.5 text-xs leading-relaxed ${
      tone === 'warning'
        ? 'bg-[#F6EFE2] border-[#B89555]/40 text-[#10233F]'
        : 'bg-slate-50 border-slate-200 text-slate-600'
    }`}
  >
    {text}
  </div>
);
