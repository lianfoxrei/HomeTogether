import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  GitBranch,
  Heart,
  Lock,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { gsap, useGSAP } from '../lib/gsap';
import { GlassNavbar } from '../components/GlassNavbar';
import { FeatureCardsSection } from '../components/FeatureCardsSection';
import { BrandMark } from '../components/BrandMark';
import { formatLocaleCurrency } from '../i18n';

type PreviewTab = 'finance' | 'memories' | 'genealogy' | 'daily';

const MEMORY_GALLERY = [
  {
    key: 'reunion',
    src: '/images/memories/reunion.webp',
    spanClass: 'sm:col-span-2 sm:row-span-2 min-h-[280px] sm:min-h-[420px]',
  },
  {
    key: 'birthday',
    src: '/images/memories/birthday.webp',
    spanClass: 'min-h-[200px]',
  },
  {
    key: 'travel',
    src: '/images/memories/travel.webp',
    spanClass: 'min-h-[200px]',
  },
  {
    key: 'anniversary',
    src: '/images/memories/anniversary.webp',
    spanClass: 'min-h-[200px]',
  },
  {
    key: 'tet',
    src: '/images/memories/tet.webp',
    spanClass: 'min-h-[200px]',
  },
] as const;

export const LandingPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const pageRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<PreviewTab>('finance');

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.hero-enter', {
          y: 16,
          opacity: 0,
          duration: 0.55,
          stagger: 0.07,
          ease: 'power2.out',
        });
      });
      return () => mm.revert();
    },
    { scope: pageRef }
  );

  const memoryOptions = t('showcase.memories.options', {
    returnObjects: true,
  }) as Array<{ name: string; desc: string }>;

  const genealogyPoints = t('showcase.genealogy.points', {
    returnObjects: true,
  }) as string[];

  const dailyEvents = t('showcase.daily.events', { returnObjects: true }) as string[];
  const dailyTasks = t('showcase.daily.tasks', { returnObjects: true }) as string[];

  const whyPoints = t('whyChoose.points', {
    returnObjects: true,
  }) as Array<{ title: string; desc: string }>;

  const previewTabs: Array<{ id: PreviewTab; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'finance', icon: Wallet },
    { id: 'memories', icon: Heart },
    { id: 'genealogy', icon: GitBranch },
    { id: 'daily', icon: Calendar },
  ];

  return (
    <div
      ref={pageRef}
      className="min-h-screen bg-white text-slate-900 antialiased dark:bg-[#090c14] dark:text-slate-100"
    >
      <GlassNavbar />

      <main>
        {/* SECTION 1: FLAGSHIP COMMERCIAL SAAS HERO */}
        <section className="relative overflow-hidden px-4 pb-20 pt-12 sm:px-6 sm:pt-16 lg:pb-28 lg:pt-20">
          {/* Subtle Architectural Studio Backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-gradient-to-b from-slate-50 via-indigo-50/35 to-transparent dark:from-indigo-950/25 dark:via-slate-950/10 dark:to-transparent"
          />

          <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Left: Commercial Value Proposition */}
            <div className="lg:col-span-5">
              <div className="hero-enter inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/80 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-400/25 dark:bg-indigo-500/15 dark:text-indigo-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{t('hero.badge')}</span>
              </div>

              <h1 className="hero-enter mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight text-slate-950 sm:text-5xl dark:text-white">
                {t('hero.titleLine1')} {t('hero.titleLine2')}{' '}
                <span className="text-indigo-600 dark:text-indigo-400">
                  {t('hero.titleAccent')}
                </span>
              </h1>

              <p className="hero-enter mt-5 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                {t('hero.subtitle')}
              </p>

              <div className="hero-enter mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:bg-indigo-700 dark:bg-white dark:text-slate-950 dark:shadow-none dark:hover:bg-indigo-100"
                >
                  <span>{t('hero3d.ctaPrimary')}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 shadow-2xs transition hover:border-slate-300 hover:bg-slate-50 dark:border-white/15 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  {t('hero3d.ctaSecondary')}
                </a>
              </div>

              <div className="hero-enter mt-8 grid grid-cols-2 gap-4 border-t border-slate-200/80 pt-6 dark:border-white/10">
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    {t('whyChoose.points.0.title')}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {t('showcase.tabs.finance')} · {t('showcase.tabs.memories')}
                  </p>
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    {t('whyChoose.points.1.title')}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {t('showcase.tabs.genealogy')} · {t('showcase.tabs.daily')}
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Flagship Multi-Pane Commercial SaaS App Workspace Preview */}
            <div className="hero-enter lg:col-span-7">
              <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_30px_80px_-24px_rgba(15,23,42,0.2)] dark:border-white/12 dark:bg-[#111521] dark:shadow-[0_30px_80px_-24px_rgba(0,0,0,0.75)]">
                {/* Crisp Commercial App Chrome */}
                <div className="flex items-center justify-between border-b border-slate-200/80 bg-slate-50/90 px-4 py-3 dark:border-white/10 dark:bg-[#0d1019]">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                    <span className="ml-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      app.hometogether.vn
                    </span>
                  </div>
                  <span className="rounded-md border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300">
                    {t('showcase.sampleBadge')}
                  </span>
                </div>

                {/* App Shell: Left Mini Nav + Main Content */}
                <div className="grid sm:grid-cols-12">
                  {/* Left Sidebar Navigation */}
                  <div className="flex gap-1 overflow-x-auto border-b border-slate-200/80 bg-slate-50/50 p-2.5 sm:col-span-4 sm:flex-col sm:border-b-0 sm:border-r dark:border-white/10 dark:bg-[#0e121c]">
                    {previewTabs.map(({ id, icon: Icon }) => {
                      const active = activeTab === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setActiveTab(id)}
                          className={`inline-flex shrink-0 cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                            active
                              ? 'bg-indigo-600 text-white shadow-sm dark:bg-indigo-500'
                              : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white'
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          <span className="truncate">{t(`showcase.tabs.${id}`)}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Right Workspace Panel (Fixed balanced height across all 4 tabs) */}
                  <div className="h-[340px] overflow-hidden p-5 sm:col-span-8">
                    {activeTab === 'finance' && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="text-sm font-bold text-slate-900 dark:text-white">
                            {t('showcase.finance.title')}
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                            <TrendingUp className="h-3 w-3" />
                            +14%
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-slate-900/70">
                            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              {t('showcase.finance.incomeLabel')}
                            </div>
                            <div className="mt-1 text-base font-extrabold tabular-nums text-slate-950 sm:text-lg dark:text-white">
                              {formatLocaleCurrency(42000000, i18n.language)}
                            </div>
                          </div>
                          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-slate-900/70">
                            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              {t('showcase.finance.expenseLabel')}
                            </div>
                            <div className="mt-1 text-base font-extrabold tabular-nums text-indigo-600 sm:text-lg dark:text-indigo-400">
                              {formatLocaleCurrency(17500000, i18n.language)}
                            </div>
                          </div>
                        </div>

                        {/* Crisp SVG Cashflow Sparkline Chart */}
                        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-white/10 dark:bg-slate-900/60">
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span className="text-slate-700 dark:text-slate-200">
                              {t('showcase.finance.goalLabel')}
                            </span>
                            <span className="tabular-nums text-indigo-600 dark:text-indigo-400">
                              68%
                            </span>
                          </div>
                          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                            <div className="h-full w-[68%] rounded-full bg-gradient-to-r from-indigo-600 to-violet-500" />
                          </div>
                          <svg
                            viewBox="0 0 280 54"
                            className="mt-3 h-12 w-full"
                            aria-hidden="true"
                          >
                            <defs>
                              <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.28" />
                                <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
                              </linearGradient>
                            </defs>
                            <path
                              d="M0 44 C35 40, 55 24, 95 28 C135 32, 165 14, 210 18 C240 20, 260 8, 280 6 L280 54 L0 54 Z"
                              fill="url(#sparkFill)"
                            />
                            <path
                              d="M0 44 C35 40, 55 24, 95 28 C135 32, 165 14, 210 18 C240 20, 260 8, 280 6"
                              fill="none"
                              stroke="#6366f1"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                            />
                          </svg>
                        </div>
                      </div>
                    )}

                    {activeTab === 'memories' && (
                      <div className="space-y-3">
                        <div className="overflow-hidden rounded-xl border border-slate-200/80 dark:border-white/10">
                          <img
                            src="/images/memories/gathering-wide.webp"
                            alt={t('memoriesJourney.moments.reunion.title')}
                            width={640}
                            height={220}
                            className="h-24 w-full object-cover object-center"
                          />
                        </div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {t('showcase.memories.title')}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {memoryOptions.map((opt) => (
                            <div
                              key={opt.name}
                              className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-white/10 dark:bg-slate-900/70"
                            >
                              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-900 dark:text-white">
                                <Lock className="h-3 w-3 shrink-0 text-indigo-600 dark:text-indigo-400" />
                                <span className="truncate">{opt.name}</span>
                              </div>
                              <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-500 dark:text-slate-400">
                                {opt.desc}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {activeTab === 'genealogy' && (
                      <div className="space-y-4">
                        <div className="flex items-center gap-4">
                          <img
                            src="/images/genealogy-tree.webp"
                            alt={t('genealogy3d.title')}
                            width={160}
                            height={160}
                            className="h-24 w-24 shrink-0 rounded-xl border border-slate-200 bg-[#efe7db] object-cover dark:border-white/10"
                          />
                          <div>
                            <div className="text-sm font-bold text-slate-900 dark:text-white">
                              {t('showcase.genealogy.title')}
                            </div>
                            <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                              {t('showcase.genealogy.desc')}
                            </p>
                          </div>
                        </div>
                        <ul className="space-y-2">
                          {genealogyPoints.map((pt) => (
                            <li
                              key={pt}
                              className="flex items-start gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs text-slate-700 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-300"
                            >
                              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {activeTab === 'daily' && (
                      <div className="space-y-4">
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          {t('showcase.daily.title')}
                        </div>
                        <div className="space-y-2">
                          {dailyEvents.map((ev) => (
                            <div
                              key={ev}
                              className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-200"
                            >
                              <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
                              <span>{ev}</span>
                            </div>
                          ))}
                        </div>
                        <div className="space-y-1.5 border-t border-slate-200/80 pt-3 dark:border-white/10">
                          {dailyTasks.map((task) => (
                            <div
                              key={task}
                              className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300"
                            >
                              <CheckSquare className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                              <span>{task}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: 6 HIGHLIGHTED FEATURES — 3D STACKED SPOTLIGHT CARD DECK (USER REFERENCE STYLE) */}
        <FeatureCardsSection />

        {/* SECTION 3: MEMORIES GALLERY — PREMIUM EDITORIAL PHOTO BENTO */}
        <section
          id="memories"
          className="bg-slate-50 px-4 py-20 sm:px-6 lg:py-28 dark:bg-[#0d111c]"
        >
          <div className="mx-auto max-w-7xl">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
                {t('memoriesJourney.eyebrow')}
              </p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
                {t('memoriesJourney.title')}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {t('memoriesJourney.subtitle')}
              </p>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-4">
              {MEMORY_GALLERY.map((item) => (
                <figure
                  key={item.key}
                  className={`group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-200 shadow-sm dark:border-white/10 dark:bg-slate-900 ${item.spanClass}`}
                >
                  <img
                    src={item.src}
                    alt={t(`memoriesJourney.moments.${item.key}.title`)}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent p-4 text-white">
                    <div className="text-[11px] font-semibold text-indigo-200">
                      {t(`memoriesJourney.moments.${item.key}.date`)}
                    </div>
                    <div className="mt-0.5 text-sm font-bold">
                      {t(`memoriesJourney.moments.${item.key}.title`)}
                    </div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 4: CONSENSUAL GENEALOGY — 2-COLUMN COMMERCIAL SHOWCASE */}
        <section
          id="genealogy"
          className="border-y border-slate-200/80 bg-white px-4 py-20 sm:px-6 lg:py-28 dark:border-white/10 dark:bg-[#090c14]"
        >
          <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
                {t('genealogy3d.eyebrow')}
              </p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
                {t('genealogy3d.title')}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {t('showcase.genealogy.desc')}
              </p>

              <ul className="mt-7 space-y-3.5">
                {genealogyPoints.map((pt) => (
                  <li key={pt} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {pt}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-[#efe7db] p-5 shadow-md dark:border-white/10 dark:bg-slate-900">
                <img
                  src="/images/genealogy-tree.webp"
                  alt={t('genealogy3d.title')}
                  loading="lazy"
                  decoding="async"
                  width={1000}
                  height={1000}
                  className="mx-auto max-h-[420px] w-auto rounded-2xl object-contain"
                />
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: WHY FAMILIES TRUST HOMETOGETHER */}
        <section id="why-hometogether" className="px-4 py-20 sm:px-6 lg:py-28">
          <div className="mx-auto max-w-7xl">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400">
                {t('whyChoose.eyebrow')}
              </p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl dark:text-white">
                {t('whyChoose.title')}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {t('whyChoose.subtitle')}
              </p>
            </div>

            <div className="mt-14 grid gap-6 md:grid-cols-3">
              {whyPoints.map((pt, idx) => {
                const Icon = idx === 0 ? Users : idx === 1 ? ShieldCheck : Heart;
                return (
                  <div
                    key={pt.title}
                    className="rounded-2xl border border-slate-200/80 bg-white p-7 shadow-sm dark:border-white/10 dark:bg-[#111521]"
                  >
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-5 text-lg font-bold text-slate-950 dark:text-white">
                      {pt.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                      {pt.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 6: FLAGSHIP COMMERCIAL CTA BANNER (HARMONIZED LIGHT & DARK MODE) */}
        <section className="px-4 pb-20 sm:px-6 lg:pb-28">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50 via-white to-amber-50/70 px-6 py-16 text-center text-slate-950 shadow-xl shadow-indigo-950/5 sm:px-12 dark:border-white/10 dark:from-[#080a12] dark:via-[#0f1424] dark:to-[#080a12] dark:text-white dark:shadow-2xl">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-indigo-400/20 blur-[120px] dark:bg-indigo-600/30"
            />
            <h2 className="relative mx-auto max-w-3xl text-2xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-4xl dark:text-white">
              {t('ctaFinal.title')}
            </h2>
            <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-slate-900/15 transition hover:bg-indigo-700 dark:bg-white dark:text-slate-950 dark:shadow-lg dark:hover:bg-indigo-50"
              >
                <span>{t('ctaFinal.primary')}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-white/25 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
              >
                {t('ctaFinal.secondary')}
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* PROFESSIONAL COMMERCIAL SAAS FOOTER */}
      <footer className="border-t border-slate-200/80 bg-slate-50/80 dark:border-white/10 dark:bg-[#070a11]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-16">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
            {/* Brand Column */}
            <div className="lg:col-span-4">
              <Link to="/" className="inline-flex items-center gap-2.5">
                <BrandMark className="h-9 w-9" />
                <span className="text-base font-bold tracking-tight text-slate-950 dark:text-white">
                  {t('brand.name')}
                </span>
              </Link>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {t('brand.tagline')}
              </p>
              <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{t('whyChoose.points.1.title')}</span>
              </div>
            </div>

            {/* Product Column */}
            <div className="lg:col-span-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                {t('footerFull.features')}
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <a href="#features" className="transition-colors hover:text-indigo-600 dark:hover:text-white">
                    {t('features7.items.family.title')}
                  </a>
                </li>
                <li>
                  <a href="#features" className="transition-colors hover:text-indigo-600 dark:hover:text-white">
                    {t('features7.items.finance.title')}
                  </a>
                </li>
                <li>
                  <a href="#memories" className="transition-colors hover:text-indigo-600 dark:hover:text-white">
                    {t('memoriesJourney.eyebrow')}
                  </a>
                </li>
                <li>
                  <a href="#genealogy" className="transition-colors hover:text-indigo-600 dark:hover:text-white">
                    {t('genealogy3d.eyebrow')}
                  </a>
                </li>
              </ul>
            </div>

            {/* Account Column */}
            <div className="lg:col-span-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                {t('footerFull.about')}
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <Link to="/login" className="transition-colors hover:text-indigo-600 dark:hover:text-white">
                    {t('nav.login')}
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="transition-colors hover:text-indigo-600 dark:hover:text-white">
                    {t('nav.getStarted')}
                  </Link>
                </li>
                <li>
                  <Link to="/forgot-password" className="transition-colors hover:text-indigo-600 dark:hover:text-white">
                    {t('auth.forgotPassword')}
                  </Link>
                </li>
                <li>
                  <a href="#why-hometogether" className="transition-colors hover:text-indigo-600 dark:hover:text-white">
                    {t('whyChoose.eyebrow')}
                  </a>
                </li>
              </ul>
            </div>

            {/* Legal & Contact Column */}
            <div className="lg:col-span-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                {t('footerFull.contact')}
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <a href="mailto:support@hometogether.vn" className="transition-colors hover:text-indigo-600 dark:hover:text-white">
                    support@hometogether.vn
                  </a>
                </li>
                <li>
                  <Link to="/terms" className="transition-colors hover:text-indigo-600 dark:hover:text-white">
                    {t('footerFull.terms')}
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="transition-colors hover:text-indigo-600 dark:hover:text-white">
                    {t('footerFull.privacy')}
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-200/80 pt-6 text-xs text-slate-500 sm:flex-row dark:border-white/10 dark:text-slate-400">
            <p>© {new Date().getFullYear()} {t('brand.name')}. All rights reserved.</p>
            <p>VI · EN · JA · 中文</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
