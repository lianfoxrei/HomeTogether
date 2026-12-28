import React, { useEffect, useRef, useState } from 'react';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ThemeMode, useTheme } from '../context/ThemeContext';

const OPTIONS: Array<{ mode: ThemeMode; icon: React.ComponentType<{ className?: string }> }> = [
  { mode: 'light', icon: Sun },
  { mode: 'dark', icon: Moon },
  { mode: 'system', icon: Monitor },
];

export const ThemeSwitcher: React.FC = () => {
  const { mode, resolvedTheme, setMode } = useTheme();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutsideClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const ActiveIcon = resolvedTheme === 'dark' ? Moon : Sun;

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t('theme.label')}
        aria-expanded={open}
        aria-haspopup="listbox"
        title={t(`theme.${mode}`)}
        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-900/10 bg-white/70 text-slate-700 shadow-2xs transition-colors hover:bg-white sm:h-9 sm:w-9 sm:rounded-lg dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/12"
      >
        <ActiveIcon className="h-4 w-4 text-amber-500 dark:text-amber-300" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t('theme.label')}
          className="absolute right-0 top-full z-50 mt-2 w-40 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-white/15 dark:bg-slate-900"
        >
          {OPTIONS.map(({ mode: optMode, icon: Icon }) => {
            const active = mode === optMode;
            return (
              <button
                key={optMode}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  setMode(optMode);
                  setOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                  active
                    ? 'bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Icon className="h-3.5 w-3.5" />
                  <span>{t(`theme.${optMode}`)}</span>
                </span>
                {active && <Check className="h-3.5 w-3.5" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
