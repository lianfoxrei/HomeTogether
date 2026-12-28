import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { gsap } from '../lib/gsap';
import { BrandMark } from './BrandMark';

interface LoadingScreenProps {
  /** Called once the initial splash finishes */
  onComplete?: () => void;
  /** If true (e.g. /loading preview route), loops smoothly without unmounting */
  previewMode?: boolean;
  /** If true (e.g. route-guard session verification), shows a continuous spinner without fake % */
  indeterminate?: boolean;
  /** Optional custom status text */
  message?: string;
}

const RADIUS = 66;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const TICK_ANGLES = Array.from({ length: 24 }, (_, i) => i * 15);

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  onComplete,
  previewMode = false,
  indeterminate = false,
  message,
}) => {
  const { t } = useTranslation();
  const rootRef = useRef<HTMLDivElement>(null);
  const progressArcRef = useRef<SVGCircleElement>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    const root = rootRef.current;
    const progressArc = progressArcRef.current;
    if (!root || !progressArc) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      // Initial entrance
      gsap.from('.loader-card', {
        y: prefersReduced ? 0 : 18,
        scale: prefersReduced ? 1 : 0.94,
        opacity: 0,
        duration: prefersReduced ? 0.15 : 0.55,
        ease: 'power3.out',
      });

      gsap.from('.loader-stagger', {
        y: prefersReduced ? 0 : 10,
        opacity: 0,
        duration: prefersReduced ? 0.12 : 0.45,
        stagger: 0.08,
        delay: 0.08,
        ease: 'power3.out',
      });

      if (!prefersReduced) {
        // Gentle drifting ambient aurora blobs
        gsap.to('.loader-orb-a', {
          x: 28,
          y: -18,
          scale: 1.08,
          duration: 5.5,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
        gsap.to('.loader-orb-b', {
          x: -24,
          y: 20,
          scale: 1.1,
          duration: 6.8,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });

        // Outer architectural compass ring — slow counter-clockwise
        gsap.to('.loader-compass', {
          rotation: -360,
          transformOrigin: '90px 90px',
          duration: 22,
          repeat: -1,
          ease: 'none',
        });

        // Main continuous spinning progress ring — smooth clockwise
        gsap.to('.loader-spin-cw', {
          rotation: 360,
          transformOrigin: '90px 90px',
          duration: indeterminate ? 1.25 : 1.55,
          repeat: -1,
          ease: 'none',
        });

        // Inner hairline accent ring
        gsap.to('.loader-inner-ring', {
          rotation: 360,
          transformOrigin: '90px 90px',
          duration: 9,
          repeat: -1,
          ease: 'none',
        });

        // Subtle halo breath
        gsap.to('.loader-halo', {
          scale: 1.12,
          opacity: 0.85,
          duration: 2.2,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });

        // Center emblem gentle float
        gsap.to('.loader-emblem', {
          y: -2.5,
          duration: 1.9,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });

        // Diagonal specular sheen sweep across emblem
        gsap.fromTo(
          '.loader-sheen',
          { xPercent: -140 },
          {
            xPercent: 180,
            duration: 1.6,
            repeat: -1,
            repeatDelay: 1.8,
            ease: 'power2.inOut',
          }
        );

        // Breathing dots for indeterminate mode
        if (indeterminate) {
          gsap.to('.loader-dot', {
            opacity: 1,
            scale: 1.25,
            duration: 0.45,
            stagger: { each: 0.14, repeat: -1, yoyo: true },
            ease: 'sine.inOut',
          });
        }
      }

      if (indeterminate) {
        // Fixed 28% luminous arc spinning continuously while verifying auth
        gsap.set(progressArc, { strokeDashoffset: CIRCUMFERENCE * 0.72 });
        return;
      }

      const counter = { value: 0 };
      const syncProgress = () => {
        const v = Math.round(counter.value);
        setPercent(v);
        const offset = CIRCUMFERENCE * (1 - Math.max(0.06, counter.value / 100));
        gsap.set(progressArc, { strokeDashoffset: offset });
      };

      const tl = gsap.timeline({
        repeat: previewMode ? -1 : 0,
        repeatDelay: previewMode ? 0.65 : 0,
        onComplete: () => {
          if (!previewMode) onCompleteRef.current?.();
        },
      });

      tl.to(counter, {
        value: 42,
        duration: prefersReduced ? 0.08 : 0.42,
        ease: 'power2.out',
        onUpdate: syncProgress,
      })
        .to(counter, {
          value: 84,
          duration: prefersReduced ? 0.08 : 0.44,
          ease: 'power1.inOut',
          onUpdate: syncProgress,
        })
        .to(counter, {
          value: 100,
          duration: prefersReduced ? 0.06 : 0.28,
          ease: 'power2.inOut',
          onUpdate: syncProgress,
        });

      if (!previewMode) {
        tl.to(root, {
          opacity: 0,
          scale: prefersReduced ? 1 : 1.03,
          duration: prefersReduced ? 0.12 : 0.42,
          delay: 0.14,
          ease: 'power3.inOut',
        });
      }
    }, root);

    return () => ctx.revert();
  }, [indeterminate, previewMode]);

  const statusText =
    message ||
    (indeterminate
      ? t('loading.verifying', t('loading.status1'))
      : percent < 45
        ? t('loading.status1')
        : percent < 90
          ? t('loading.status2')
          : t('loading.status3'));

  return (
    <div
      ref={rootRef}
      role="status"
      aria-live="polite"
      aria-label={statusText}
      className="app-glass-canvas fixed inset-0 z-50 flex items-center justify-center overflow-hidden px-6 text-slate-900 dark:text-slate-100"
    >
      {/* Subtle Drifting Diffused Ambient Light */}
      <div
        aria-hidden="true"
        className="loader-orb-a pointer-events-none absolute -top-24 -left-16 h-96 w-96 rounded-full bg-indigo-500/18 blur-[110px] dark:bg-indigo-500/24"
      />
      <div
        aria-hidden="true"
        className="loader-orb-b pointer-events-none absolute -right-16 -bottom-24 h-96 w-96 rounded-full bg-teal-400/14 blur-[110px] dark:bg-sky-500/18"
      />
      <div
        aria-hidden="true"
        className="loader-halo pointer-events-none absolute h-72 w-72 rounded-full bg-indigo-400/15 opacity-60 blur-[85px] dark:bg-indigo-500/22"
      />

      {/* Central Liquid Glass Medallion */}
      <div className="loader-card app-glass-popover relative flex w-full max-w-[300px] flex-col items-center rounded-[2rem] px-8 py-9 text-center">
        {/* Top inner specular rim highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/90 to-transparent dark:via-white/35"
        />

        {/* Triple-Layer Orbital Ring + BrandMark */}
        <div className="loader-stagger relative flex h-44 w-44 items-center justify-center">
          <svg
            viewBox="0 0 180 180"
            className="h-full w-full overflow-visible"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={indeterminate ? undefined : percent}
          >
            <defs>
              <linearGradient id="ht-orbital-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="50%" stopColor="#4f46e5" />
                <stop offset="100%" stopColor="#8b5cf6" />
              </linearGradient>
              <filter id="ht-arc-glow" x="-25%" y="-25%" width="150%" height="150%">
                <feGaussianBlur stdDeviation="2.8" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* 1. Outer Architectural Compass Ticks */}
            <g className="loader-compass text-slate-400/55 dark:text-slate-500/50">
              {TICK_ANGLES.map((deg) => {
                const isMajor = deg % 90 === 0;
                const rad = (deg * Math.PI) / 180;
                const r1 = isMajor ? 80 : 82;
                const r2 = 86;
                return (
                  <line
                    key={deg}
                    x1={90 + r1 * Math.cos(rad)}
                    y1={90 + r1 * Math.sin(rad)}
                    x2={90 + r2 * Math.cos(rad)}
                    y2={90 + r2 * Math.sin(rad)}
                    stroke="currentColor"
                    strokeWidth={isMajor ? 1.8 : 1}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>

            {/* 2. Static Frosted Track */}
            <circle
              cx="90"
              cy="90"
              r={RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth="4.5"
              className="text-slate-900/[0.06] dark:text-white/[0.08]"
            />

            {/* 3. Continuous Spinning Luminous Gradient Arc */}
            <g className="loader-spin-cw">
              <circle
                ref={progressArcRef}
                cx="90"
                cy="90"
                r={RADIUS}
                fill="none"
                stroke="url(#ht-orbital-grad)"
                strokeWidth="4.8"
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={CIRCUMFERENCE * 0.94}
                filter="url(#ht-arc-glow)"
              />
              {/* Crisp Orbiting Pearl Dot */}
              <circle
                cx={90 + RADIUS}
                cy="90"
                r="4"
                fill="#ffffff"
                stroke="#4f46e5"
                strokeWidth="2"
              />
            </g>

            {/* 4. Inner Delicate Hairline Orbit */}
            <g className="loader-inner-ring">
              <circle
                cx="90"
                cy="90"
                r="50"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="2 7"
                className="text-indigo-500/35 dark:text-indigo-300/30"
              />
              <circle cx="90" cy="40" r="2.2" fill="#10b981" opacity="0.85" />
            </g>
          </svg>

          {/* Centered Floating Liquid Glass Emblem with Specular Sheen */}
          <div className="loader-emblem absolute flex h-18 w-18 items-center justify-center overflow-hidden rounded-2xl border border-white/90 bg-white/85 shadow-[0_10px_28px_-8px_rgba(79,70,229,0.28),inset_0_1px_0_rgba(255,255,255,0.95)] dark:border-white/18 dark:bg-[#111827]/85 dark:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.12)]">
            <div
              aria-hidden="true"
              className="loader-sheen pointer-events-none absolute inset-y-0 w-10 -skew-x-20 bg-gradient-to-r from-transparent via-white/70 to-transparent dark:via-white/25"
            />
            <BrandMark className="relative h-10 w-10" />
          </div>
        </div>

        {/* Wordmark */}
        <h1 className="loader-stagger mt-5 text-lg font-extrabold tracking-tight text-slate-950 dark:text-white">
          {t('brand.name')}
        </h1>

        {/* Status Copy */}
        <p className="loader-stagger mt-1 min-h-[20px] text-xs font-medium text-slate-500 dark:text-slate-400">
          {statusText}
        </p>

        {/* Progress Pill OR Breathing Dots */}
        {indeterminate ? (
          <div className="loader-stagger mt-4 flex items-center gap-1.5" aria-hidden="true">
            <span className="loader-dot h-1.5 w-1.5 rounded-full bg-indigo-500 opacity-35" />
            <span className="loader-dot h-1.5 w-1.5 rounded-full bg-indigo-500 opacity-35" />
            <span className="loader-dot h-1.5 w-1.5 rounded-full bg-indigo-500 opacity-35" />
          </div>
        ) : (
          <div className="loader-stagger mt-4 inline-flex items-center gap-2 rounded-full border border-slate-900/[0.08] bg-white/70 px-3.5 py-1 shadow-2xs dark:border-white/12 dark:bg-white/[0.06]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span
              data-testid="loading-percent"
              className="font-mono text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-200"
            >
              {percent}%
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
