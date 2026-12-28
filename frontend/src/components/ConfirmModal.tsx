import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Trash2, X } from 'lucide-react';

export interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning' | 'primary';
  /** When set, the user must type this exact text to unlock the confirm button (for dangerous deletes). */
  requireConfirmText?: string;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  tone = 'danger',
  requireConfirmText,
  loading = false,
  onConfirm,
  onCancel,
}) => {
  const { t } = useTranslation();
  const [typed, setTyped] = useState('');

  useEffect(() => {
    if (!open) {
      setTyped('');
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const trimmedRequired = requireConfirmText?.trim() ?? '';
  const needsExactMatch = trimmedRequired.length > 0;
  const isMatched = !needsExactMatch || typed.trim() === trimmedRequired;

  const iconBg =
    tone === 'danger'
      ? 'bg-rose-500/12 text-rose-600 dark:bg-rose-400/15 dark:text-rose-400'
      : tone === 'warning'
        ? 'bg-amber-500/12 text-amber-600 dark:bg-amber-400/15 dark:text-amber-300'
        : 'bg-indigo-500/12 text-indigo-600 dark:bg-indigo-400/15 dark:text-indigo-300';

  const btnCls =
    tone === 'danger'
      ? 'bg-rose-600 hover:bg-rose-700 text-white'
      : tone === 'warning'
        ? 'bg-amber-600 hover:bg-amber-700 text-white'
        : 'bg-indigo-600 hover:bg-indigo-700 text-white';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
      onClick={() => !loading && onCancel()}
    >
      <div
        className="app-glass-popover w-full max-w-md rounded-3xl p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${iconBg}`}>
            {tone === 'danger' ? <Trash2 className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h3 className="mt-4 text-base font-bold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {description}
        </p>

        {needsExactMatch && (
          <div className="mt-4 space-y-2 rounded-2xl border border-rose-500/20 bg-rose-500/[0.05] p-3.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-200">
              {t('confirm.typeNamePrompt', { name: trimmedRequired })}
            </label>
            <input
              type="text"
              autoFocus
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={trimmedRequired}
              className="w-full rounded-xl border border-rose-500/25 bg-white/85 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20 dark:bg-slate-900/80 dark:text-white"
            />
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-xl border border-slate-900/10 bg-white/75 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-white dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/12"
          >
            {cancelLabel ?? t('common.cancel')}
          </button>
          <button
            type="button"
            disabled={loading || !isMatched}
            onClick={() => void onConfirm()}
            className={`rounded-xl px-4 py-2 text-sm font-semibold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-45 ${btnCls}`}
          >
            {loading ? t('common.loading') : (confirmLabel ?? t('common.delete'))}
          </button>
        </div>
      </div>
    </div>
  );
};
