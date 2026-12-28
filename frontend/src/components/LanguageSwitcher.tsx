import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '../i18n';

export const LanguageSwitcher: React.FC = () => {
  const { i18n, t } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const normalizedLang = i18n.language?.startsWith('zh')
    ? 'zh-CN'
    : (i18n.language || 'vi').split('-')[0];
  const current =
    SUPPORTED_LANGUAGES.find((l) => l.code === normalizedLang) ?? SUPPORTED_LANGUAGES[0];

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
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

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={t('language.label')}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-slate-900/10 bg-white/70 px-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-white sm:h-9 sm:gap-1.5 sm:rounded-lg sm:px-2.5 dark:border-white/12 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/12"
      >
        <Globe className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
        <span>{current.shortLabel}</span>
        <ChevronDown className={`hidden h-3.5 w-3.5 text-slate-400 transition-transform sm:block ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={t('language.label')}
          className="absolute right-0 top-full z-50 mt-2 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-white/15 dark:bg-slate-900"
        >
          {SUPPORTED_LANGUAGES.map((lang) => {
            const active = lang.code === current.code;
            return (
              <button
                key={lang.code}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => {
                  i18n.changeLanguage(lang.code);
                  setOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                  active
                    ? 'bg-indigo-50 font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10'
                }`}
              >
                <span>{lang.nativeName}</span>
                {active && <Check className="h-3.5 w-3.5" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
