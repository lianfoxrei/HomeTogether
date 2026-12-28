import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BrandMark } from './BrandMark';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeSwitcher } from './ThemeSwitcher';

export const GlassNavbar: React.FC = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const isLanding = location.pathname === '/';

  const navItems = [
    { href: '#features', label: t('features7.eyebrow') },
    { href: '#memories', label: t('memoriesJourney.eyebrow') },
    { href: '#genealogy', label: t('genealogy3d.eyebrow') },
    { href: '#why-hometogether', label: t('nav.about') },
  ];

  return (
    <header className="app-glass-surface sticky top-0 z-40 border-b border-slate-900/[0.08] dark:border-white/[0.09]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <nav className="flex h-16 items-center justify-between gap-4">
          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <BrandMark className="h-8 w-8 shrink-0" />
            <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
              {t('brand.name')}
            </span>
          </Link>

          <div className="hidden items-center gap-7 md:flex">
            {navItems.map((item) =>
              isLanding ? (
                <a
                  key={item.href}
                  href={item.href}
                  className="text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-300"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.href}
                  to={`/${item.href}`}
                  className="text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-300"
                >
                  {item.label}
                </Link>
              )
            )}
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeSwitcher />
            <Link
              to="/login"
              className="hidden rounded-full px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-900/[0.05] hover:text-slate-950 sm:inline-flex dark:text-slate-200 dark:hover:bg-white/[0.08] dark:hover:text-white"
            >
              {t('nav.login')}
            </Link>
            <Link
              to="/register"
              className="hidden items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition-colors hover:bg-indigo-700 sm:inline-flex dark:bg-indigo-500 dark:text-white dark:hover:bg-indigo-400"
            >
              <span>{t('nav.getStarted')}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? t('nav.closeMenu') : t('nav.openMenu')}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-slate-900/10 bg-white/70 text-slate-800 md:hidden dark:border-white/15 dark:bg-white/[0.08] dark:text-white"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </nav>

        {mobileOpen && (
          <div className="border-t border-slate-900/[0.08] py-4 md:hidden dark:border-white/10">
            <div className="flex flex-col gap-1">
              {navItems.map((item) =>
                isLanding ? (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-900/[0.05] dark:text-slate-200 dark:hover:bg-white/10"
                  >
                    {item.label}
                  </a>
                ) : (
                  <Link
                    key={item.href}
                    to={`/${item.href}`}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-900/[0.05] dark:text-slate-200 dark:hover:bg-white/10"
                  >
                    {item.label}
                  </Link>
                )
              )}
              <div className="mt-3 flex gap-2 border-t border-slate-900/[0.08] pt-3 dark:border-white/10">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-full border border-slate-900/12 bg-white/80 px-4 py-2.5 text-center text-sm font-semibold text-slate-800 dark:border-white/15 dark:bg-white/[0.08] dark:text-white"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-full bg-indigo-600 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:text-white"
                >
                  {t('nav.getStarted')}
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
