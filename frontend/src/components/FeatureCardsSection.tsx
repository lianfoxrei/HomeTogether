import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Calendar,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Heart,
  Users,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { gsap } from '../lib/gsap';
import { useTheme } from '../context/ThemeContext';

interface FeatureDeckItem {
  key: 'family' | 'finance' | 'tasks' | 'calendar' | 'genealogy' | 'memories';
  icon: React.ComponentType<{ className?: string }>;
  lightPanelGradient: string;
  darkPanelGradient: string;
  lightIconColor: string;
  hexFill: string;
  lightBottomGlow: string;
  darkBottomGlow: string;
  buttonGlow: string;
}

const FEATURE_ITEMS: FeatureDeckItem[] = [
  {
    key: 'family',
    icon: Users,
    lightPanelGradient:
      'radial-gradient(120% 95% at 22% 14%, rgba(224, 231, 255, 0.98) 0%, rgba(199, 210, 254, 0.72) 48%, rgba(241, 245, 249, 0.96) 100%)',
    darkPanelGradient:
      'radial-gradient(120% 95% at 22% 14%, rgba(196, 181, 253, 0.76) 0%, rgba(129, 140, 248, 0.44) 45%, rgba(20, 22, 34, 0.96) 100%)',
    lightIconColor: 'text-indigo-700',
    hexFill: 'from-indigo-300/40 via-violet-400/25 to-slate-900/45',
    lightBottomGlow: 'rgba(129, 140, 248, 0.22)',
    darkBottomGlow: 'rgba(139, 92, 246, 0.72)',
    buttonGlow: 'dark:shadow-[0_10px_28px_rgba(139,92,246,0.48)]',
  },
  {
    key: 'finance',
    icon: Wallet,
    lightPanelGradient:
      'radial-gradient(120% 95% at 22% 14%, rgba(254, 243, 199, 0.96) 0%, rgba(253, 230, 138, 0.56) 48%, rgba(248, 250, 252, 0.96) 100%)',
    darkPanelGradient:
      'radial-gradient(120% 95% at 22% 14%, rgba(226, 214, 184, 0.68) 0%, rgba(148, 138, 114, 0.38) 46%, rgba(20, 22, 30, 0.96) 100%)',
    lightIconColor: 'text-amber-700',
    hexFill: 'from-amber-200/35 via-stone-300/20 to-slate-900/45',
    lightBottomGlow: 'rgba(245, 158, 11, 0.18)',
    darkBottomGlow: 'rgba(217, 179, 112, 0.56)',
    buttonGlow: 'dark:shadow-[0_10px_28px_rgba(217,179,112,0.4)]',
  },
  {
    key: 'memories',
    icon: Heart,
    lightPanelGradient:
      'radial-gradient(120% 95% at 22% 14%, rgba(255, 228, 230, 0.98) 0%, rgba(254, 205, 211, 0.65) 48%, rgba(248, 250, 252, 0.96) 100%)',
    darkPanelGradient:
      'radial-gradient(120% 95% at 22% 14%, rgba(244, 178, 198, 0.72) 0%, rgba(168, 108, 142, 0.4) 46%, rgba(22, 20, 32, 0.96) 100%)',
    lightIconColor: 'text-rose-700',
    hexFill: 'from-rose-200/35 via-fuchsia-300/25 to-slate-900/45',
    lightBottomGlow: 'rgba(244, 63, 94, 0.16)',
    darkBottomGlow: 'rgba(232, 121, 169, 0.6)',
    buttonGlow: 'dark:shadow-[0_10px_28px_rgba(232,121,169,0.42)]',
  },
  {
    key: 'genealogy',
    icon: GitBranch,
    lightPanelGradient:
      'radial-gradient(120% 95% at 22% 14%, rgba(209, 250, 229, 0.96) 0%, rgba(167, 243, 208, 0.58) 48%, rgba(248, 250, 252, 0.96) 100%)',
    darkPanelGradient:
      'radial-gradient(120% 95% at 22% 14%, rgba(167, 224, 199, 0.65) 0%, rgba(82, 152, 132, 0.38) 46%, rgba(18, 24, 30, 0.96) 100%)',
    lightIconColor: 'text-emerald-700',
    hexFill: 'from-emerald-200/35 via-teal-300/20 to-slate-900/45',
    lightBottomGlow: 'rgba(16, 185, 129, 0.16)',
    darkBottomGlow: 'rgba(52, 211, 153, 0.52)',
    buttonGlow: 'dark:shadow-[0_10px_28px_rgba(52,211,153,0.38)]',
  },
  {
    key: 'calendar',
    icon: Calendar,
    lightPanelGradient:
      'radial-gradient(120% 95% at 22% 14%, rgba(224, 242, 254, 0.98) 0%, rgba(186, 230, 253, 0.66) 48%, rgba(248, 250, 252, 0.96) 100%)',
    darkPanelGradient:
      'radial-gradient(120% 95% at 22% 14%, rgba(147, 208, 252, 0.68) 0%, rgba(79, 134, 214, 0.4) 46%, rgba(18, 22, 34, 0.96) 100%)',
    lightIconColor: 'text-sky-700',
    hexFill: 'from-sky-200/35 via-blue-300/25 to-slate-900/45',
    lightBottomGlow: 'rgba(14, 165, 233, 0.16)',
    darkBottomGlow: 'rgba(56, 189, 248, 0.58)',
    buttonGlow: 'dark:shadow-[0_10px_28px_rgba(56,189,248,0.42)]',
  },
  {
    key: 'tasks',
    icon: CheckSquare,
    lightPanelGradient:
      'radial-gradient(120% 95% at 22% 14%, rgba(243, 232, 255, 0.98) 0%, rgba(233, 213, 255, 0.68) 48%, rgba(248, 250, 252, 0.96) 100%)',
    darkPanelGradient:
      'radial-gradient(120% 95% at 22% 14%, rgba(216, 180, 254, 0.72) 0%, rgba(147, 94, 214, 0.4) 46%, rgba(22, 20, 34, 0.96) 100%)',
    lightIconColor: 'text-violet-700',
    hexFill: 'from-purple-200/35 via-violet-300/25 to-slate-900/45',
    lightBottomGlow: 'rgba(139, 92, 246, 0.18)',
    darkBottomGlow: 'rgba(168, 85, 247, 0.62)',
    buttonGlow: 'dark:shadow-[0_10px_28px_rgba(168,85,247,0.45)]',
  },
];

function getCircularOffset(index: number, activeIndex: number, total: number): number {
  let diff = index - activeIndex;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

export const FeatureCardsSection: React.FC = () => {
  const { t } = useTranslation();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const total = FEATURE_ITEMS.length;

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSmallScreen = typeof window !== 'undefined' && window.innerWidth < 640;
    const spreadX = isSmallScreen ? 150 : 288;
    const farX = isSmallScreen ? 250 : 440;

    cardRefs.current.forEach((el, idx) => {
      if (!el) return;
      const offset = getCircularOffset(idx, activeIndex, total);
      const absOffset = Math.abs(offset);

      let x = 0;
      let y = 0;
      let scale = 1;
      let opacity = 1;
      let rotationY = 0;
      let zIndex = 30;

      if (offset === 0) {
        x = 0;
        y = 0;
        scale = 1;
        opacity = 1;
        rotationY = 0;
        zIndex = 30;
      } else if (absOffset === 1) {
        x = offset * spreadX;
        y = 14;
        scale = 0.86;
        opacity = isDark ? 0.74 : 0.84;
        rotationY = offset * -8;
        zIndex = 20;
      } else {
        x = Math.sign(offset) * farX;
        y = 28;
        scale = 0.72;
        opacity = 0;
        rotationY = Math.sign(offset) * -14;
        zIndex = 10;
      }

      el.style.zIndex = String(zIndex);

      gsap.to(el, {
        x,
        y,
        scale,
        opacity,
        rotationY,
        rotationX: 0,
        transformPerspective: 1200,
        duration: prefersReduced ? 0.01 : 0.62,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    });
  }, [activeIndex, total, isDark]);

  const handleCardPointerMove = (idx: number, e: React.PointerEvent<HTMLElement>) => {
    if (idx !== activeIndex) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const card = cardRefs.current[idx];
    if (!card) return;
    const rect = card.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    gsap.to(card, {
      rotationY: relX * 8,
      rotationX: -relY * 6,
      y: -6,
      transformPerspective: 1200,
      duration: 0.3,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  const handleCardPointerLeave = (idx: number) => {
    if (idx !== activeIndex) return;
    const card = cardRefs.current[idx];
    if (!card) return;
    gsap.to(card, {
      rotationY: 0,
      rotationX: 0,
      y: 0,
      duration: 0.5,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  };

  return (
    <section
      id="features"
      className="relative overflow-hidden border-y border-slate-200/80 bg-gradient-to-b from-slate-50 via-indigo-50/35 to-white px-4 py-24 text-slate-900 sm:px-6 lg:py-32 dark:border-white/5 dark:from-[#080a12] dark:via-[#080a12] dark:to-[#080a12] dark:text-slate-100"
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') goPrev();
        if (e.key === 'ArrowRight') goNext();
      }}
    >
      {/* Soft Studio Atmospheric Light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 -top-24 h-[520px] w-[520px] -rotate-12 bg-gradient-to-br from-indigo-300/25 via-violet-200/15 to-transparent blur-[90px] dark:from-indigo-400/14 dark:via-violet-500/6"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/2 h-80 w-[44rem] -translate-x-1/2 rounded-full bg-indigo-300/20 blur-[140px] dark:bg-violet-600/14"
      />

      <div className="relative mx-auto max-w-6xl">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-indigo-600 dark:text-violet-300">
            {t('features7.eyebrow')}
          </p>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-5xl dark:text-white">
            {t('features7.title')}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300/85">
            {t('features7.subtitle')}
          </p>
        </div>

        {/* 3D Stacked Spotlight Card Deck (Harmonized Light & Dark Mode) */}
        <div className="scene-3d relative mx-auto mt-14 flex h-[500px] w-full max-w-5xl items-center justify-center sm:h-[540px]">
          {FEATURE_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            const offset = getCircularOffset(idx, activeIndex, total);
            const isActive = offset === 0;
            const isSide = Math.abs(offset) === 1;

            return (
              <article
                key={item.key}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                onClick={() => {
                  if (!isActive) setActiveIndex(idx);
                }}
                onPointerMove={(e) => handleCardPointerMove(idx, e)}
                onPointerLeave={() => handleCardPointerLeave(idx)}
                aria-current={isActive ? 'true' : undefined}
                className={`feature-glass-card absolute flex h-[460px] w-[295px] flex-col justify-between overflow-hidden rounded-[28px] border p-4 backdrop-blur-xl will-change-transform sm:h-[500px] sm:w-[350px] sm:p-5 ${
                  isActive
                    ? 'border-indigo-200/90 bg-white/98 shadow-[0_28px_70px_-20px_rgba(30,41,59,0.2)] dark:border-white/22 dark:bg-[#141620]/96 dark:shadow-[0_32px_80px_-18px_rgba(0,0,0,0.92)]'
                    : isSide
                      ? 'cursor-pointer border-slate-200/90 bg-white/90 shadow-lg shadow-slate-900/5 hover:border-indigo-300 dark:border-white/10 dark:bg-[#11131b]/90 dark:shadow-none dark:hover:border-white/22'
                      : 'pointer-events-none border-slate-200/50 bg-white/70 dark:border-white/5 dark:bg-[#10121a]/80'
                }`}
              >
                {/* Bottom-Right Luminous Glow + Subtle Halftone Dot Matrix */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 transition-opacity duration-500"
                  style={{
                    opacity: isActive ? 1 : 0.2,
                    background: `radial-gradient(85% 58% at 78% 96%, ${
                      isDark ? item.darkBottomGlow : item.lightBottomGlow
                    } 0%, transparent 72%)`,
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-56 transition-opacity duration-500"
                  style={{
                    opacity: isActive ? (isDark ? 0.34 : 0.22) : 0,
                    backgroundImage: isDark
                      ? 'radial-gradient(rgba(255, 255, 255, 0.42) 1px, transparent 1px)'
                      : 'radial-gradient(rgba(79, 70, 229, 0.28) 1px, transparent 1px)',
                    backgroundSize: '8px 8px',
                    maskImage:
                      'radial-gradient(80% 90% at 72% 72%, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 75%)',
                    WebkitMaskImage:
                      'radial-gradient(80% 90% at 72% 72%, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 75%)',
                  }}
                />

                {/* Top Luminous Atmospheric Visual Panel with Frosted 3D Hexagon Badge */}
                <div
                  className="relative flex h-[205px] w-full items-center justify-center overflow-hidden rounded-[20px] border border-slate-200/70 sm:h-[225px] dark:border-white/15"
                  style={{ background: isDark ? item.darkPanelGradient : item.lightPanelGradient }}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-8 -top-10 h-44 w-28 -rotate-[34deg] bg-gradient-to-b from-white/70 via-white/25 to-transparent blur-md dark:from-white/55 dark:via-white/15"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-10 -top-12 h-48 w-16 -rotate-[34deg] bg-gradient-to-b from-white/55 via-white/15 to-transparent blur-md dark:from-white/40 dark:via-white/10"
                  />

                  {/* Frosted 3D Glass Hexagon Badge */}
                  <div
                    className={`relative flex h-28 w-28 items-center justify-center transition-transform duration-500 sm:h-32 sm:w-32 ${
                      isActive ? 'scale-100' : 'scale-90 opacity-90'
                    }`}
                  >
                    <svg
                      viewBox="0 0 120 120"
                      className="absolute inset-0 h-full w-full drop-shadow-[0_14px_24px_rgba(30,41,59,0.16)] dark:drop-shadow-[0_18px_28px_rgba(0,0,0,0.48)]"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id={`hex-rim-${item.key}`} x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor={isDark ? 'rgba(255,255,255,0.74)' : 'rgba(255,255,255,0.95)'} />
                          <stop offset="50%" stopColor={isDark ? 'rgba(255,255,255,0.18)' : 'rgba(148,163,184,0.35)'} />
                          <stop offset="100%" stopColor={isDark ? 'rgba(255,255,255,0.48)' : 'rgba(255,255,255,0.85)'} />
                        </linearGradient>
                        <linearGradient id={`hex-fill-${item.key}`} x1="15%" y1="10%" x2="85%" y2="90%">
                          <stop offset="0%" stopColor={isDark ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.88)'} />
                          <stop offset="55%" stopColor={isDark ? 'rgba(165,155,210,0.18)' : 'rgba(255,255,255,0.62)'} />
                          <stop offset="100%" stopColor={isDark ? 'rgba(20,22,36,0.42)' : 'rgba(226,232,240,0.72)'} />
                        </linearGradient>
                      </defs>
                      <path
                        d="M54 9.5 C57.7 7.4 62.3 7.4 66 9.5 L103.5 31.1 C107.2 33.2 109.5 37.2 109.5 41.5 L109.5 78.5 C109.5 82.8 107.2 86.8 103.5 88.9 L66 110.5 C62.3 112.6 57.7 112.6 54 110.5 L16.5 88.9 C12.8 86.8 10.5 82.8 10.5 78.5 L10.5 41.5 C10.5 37.2 12.8 33.2 16.5 31.1 Z"
                        fill={`url(#hex-fill-${item.key})`}
                        stroke={`url(#hex-rim-${item.key})`}
                        strokeWidth="2.2"
                      />
                    </svg>
                    <div
                      className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-2xl dark:bg-gradient-to-br ${item.hexFill}`}
                    >
                      <Icon
                        className={`h-7 w-7 ${item.lightIconColor} dark:text-white dark:drop-shadow-[0_2px_10px_rgba(255,255,255,0.55)]`}
                      />
                    </div>
                  </div>
                </div>

                {/* Bottom Content & Pill CTA */}
                <div className="relative z-10 flex flex-1 flex-col justify-between px-2 pb-1 pt-5">
                  <div>
                    <h3 className="text-xl font-bold leading-snug tracking-tight text-slate-950 sm:text-2xl dark:text-white">
                      {t(`features7.items.${item.key}.title`)}
                    </h3>
                    <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300/85">
                      {t(`features7.items.${item.key}.desc`)}
                    </p>
                  </div>

                  <div className="mt-5">
                    {isActive ? (
                      <Link
                        to="/register"
                        className={`inline-flex items-center justify-center rounded-full bg-slate-950 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-slate-900/15 transition hover:bg-indigo-700 dark:bg-gradient-to-r dark:from-white dark:via-violet-50 dark:to-indigo-100 dark:text-slate-950 dark:hover:scale-[1.03] ${item.buttonGlow}`}
                      >
                        {t('ctaFinal.secondary')}
                      </Link>
                    ) : (
                      <span className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-slate-100 px-5 py-2 text-xs font-semibold text-slate-600 dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-300">
                        {t('ctaFinal.secondary')}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}

          {/* Left / Right Controls */}
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous feature"
            className="absolute left-1 top-1/2 z-40 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-800 shadow-lg backdrop-blur-md transition hover:border-indigo-300 hover:bg-white sm:left-3 dark:border-white/15 dark:bg-slate-950/75 dark:text-white dark:hover:border-white/35 dark:hover:bg-slate-900"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next feature"
            className="absolute right-1 top-1/2 z-40 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-800 shadow-lg backdrop-blur-md transition hover:border-indigo-300 hover:bg-white sm:right-3 dark:border-white/15 dark:bg-slate-950/75 dark:text-white dark:hover:border-white/35 dark:hover:bg-slate-900"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        {/* 6 Feature Pill Selectors */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
          {FEATURE_ITEMS.map((item, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-slate-950 text-white shadow-sm dark:bg-white dark:text-slate-950 dark:shadow-[0_0_20px_rgba(167,139,250,0.45)]'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-slate-950 dark:border-white/12 dark:bg-white/[0.05] dark:text-slate-300 dark:hover:border-white/25 dark:hover:text-white'
                }`}
              >
                {t(`features7.items.${item.key}.title`)}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
