import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  /** 0-based current page index */
  page: number;
  totalPages: number;
  totalItems?: number;
  onPageChange: (nextPage: number) => void;
  className?: string;
}

export const PaginationBar: React.FC<PaginationBarProps> = ({
  page,
  totalPages,
  totalItems,
  onPageChange,
  className = '',
}) => {
  const { t } = useTranslation();
  if (totalPages <= 1) return null;

  return (
    <div
      className={`mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/[0.06] pt-3 text-xs dark:border-white/[0.08] ${className}`}
    >
      <span className="tabular-nums text-slate-500 dark:text-slate-400">
        {t('common.pageOf', { current: page + 1, total: totalPages })}
        {totalItems != null ? ` · ${totalItems}` : ''}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 0}
          onClick={() => onPageChange(Math.max(0, page - 1))}
          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-900/10 bg-white/70 px-2.5 py-1.5 font-semibold text-slate-700 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/12"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t('common.prev')}</span>
        </button>
        <button
          type="button"
          disabled={page >= totalPages - 1}
          onClick={() => onPageChange(Math.min(totalPages - 1, page + 1))}
          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-900/10 bg-white/70 px-2.5 py-1.5 font-semibold text-slate-700 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/12"
        >
          <span className="hidden sm:inline">{t('common.next')}</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
