import React, { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Home } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { gsap, useGSAP } from '../lib/gsap';
import { GlassNavbar } from '../components/GlassNavbar';

interface NotFoundPageProps {
  embedded?: boolean;
  homeTo?: string;
  homeLabel?: string;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({
  embedded = false,
  homeTo = '/',
  homeLabel,
}) => {
  const { t } = useTranslation();
  const pageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Staggered text entrance
        gsap.from('.nf-stagger', {
          y: 18,
          opacity: 0,
          duration: 0.55,
          stagger: 0.08,
          ease: 'power2.out',
        });

        // Playful floating cottage on a fluffy cloud
        gsap.to('.nf-floating-house', {
          y: -12,
          rotation: 1.6,
          transformOrigin: '50% 60%',
          duration: 2.6,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });

        // Chimney heart-smoke puffs rising playfully
        gsap.fromTo(
          '.nf-smoke',
          { y: 0, opacity: 0.85, scale: 0.7 },
          {
            y: -34,
            x: 10,
            opacity: 0,
            scale: 1.35,
            duration: 2.1,
            stagger: 0.65,
            repeat: -1,
            ease: 'power1.out',
          }
        );

        // Curious little cat blinking inside the cottage window
        gsap.to('.nf-cat-eyes', {
          scaleY: 0.1,
          transformOrigin: '50% 50%',
          duration: 0.14,
          repeat: -1,
          repeatDelay: 2.8,
          yoyo: true,
          ease: 'power1.inOut',
        });

        // Wiggling lost wooden signpost
        gsap.to('.nf-signpost', {
          rotation: 6,
          transformOrigin: '50% 100%',
          duration: 1.9,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });

        // Drifting paper airplane looping gently
        gsap.to('.nf-plane', {
          x: 24,
          y: -16,
          rotation: -8,
          duration: 2.9,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });

        // Twinkling little stars
        gsap.to('.nf-star', {
          scale: 1.35,
          opacity: 0.4,
          transformOrigin: '50% 50%',
          duration: 1.4,
          stagger: 0.35,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      });

      return () => mm.revert();
    },
    { scope: pageRef }
  );

  // Subtle playful mouse parallax on the floating cottage illustration
  const handleSceneMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = sceneRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    gsap.to(el, {
      x: relX * 16,
      y: relY * 10,
      duration: 0.45,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  const handleSceneLeave = () => {
    const el = sceneRef.current;
    if (!el) return;
    gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: 'power3.out', overwrite: 'auto' });
  };

  return (
    <div
      ref={pageRef}
      className={
        embedded
          ? 'app-glass-card mx-auto flex min-h-[68vh] max-w-4xl flex-col items-center justify-center rounded-3xl text-slate-900 antialiased dark:text-slate-100'
          : 'flex min-h-screen flex-col bg-gradient-to-b from-sky-50 via-white to-amber-50/40 text-slate-900 antialiased dark:from-[#090d1a] dark:via-[#0b1020] dark:to-[#0f1324] dark:text-slate-100'
      }
    >
      {!embedded && <GlassNavbar />}

      <main
        onPointerMove={handleSceneMove}
        onPointerLeave={handleSceneLeave}
        className={`relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4 sm:px-6 ${
          embedded ? 'py-8' : 'py-12'
        }`}
      >
        {/* Playful Animated Floating Family Cottage on a Cloud (Custom SVG + GSAP) */}
        <div
          ref={sceneRef}
          className="nf-stagger relative mx-auto w-full max-w-md select-none will-change-transform"
        >
          <svg
            viewBox="0 0 420 265"
            className="mx-auto h-auto w-full drop-shadow-[0_22px_36px_rgba(30,41,59,0.12)] dark:drop-shadow-[0_24px_44px_rgba(0,0,0,0.55)]"
            aria-hidden="true"
          >
            {/* Background Giant Soft 404 Numbers */}
            <text
              x="210"
              y="148"
              textAnchor="middle"
              className="fill-indigo-900/[0.06] text-[128px] font-black dark:fill-indigo-200/[0.07]"
              style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
            >
              404
            </text>

            {/* Twinkling Stars & Sparkles */}
            <g className="nf-star" fill="#f59e0b">
              <circle cx="58" cy="64" r="4" />
            </g>
            <g className="nf-star" fill="#6366f1">
              <circle cx="362" cy="58" r="4.5" />
            </g>
            <g className="nf-star" fill="#10b981">
              <circle cx="342" cy="142" r="3.5" />
            </g>
            <g className="nf-star" fill="#f43f5e">
              <circle cx="78" cy="158" r="3.5" />
            </g>

            {/* Playful Paper Airplane */}
            <g className="nf-plane" transform="translate(52, 92)">
              <path
                d="M0 14 L34 0 L19 24 L14 15 Z"
                fill="#6366f1"
                stroke="#ffffff"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <path d="M14 15 L34 0" stroke="#c7d2fe" strokeWidth="1.2" />
            </g>

            {/* Crooked Little Wooden Signpost ("?") */}
            <g className="nf-signpost" transform="translate(314, 150)">
              <rect x="13" y="18" width="6" height="44" rx="3" fill="#92400e" />
              <path
                d="M0 8 L36 4 L44 15 L36 25 L0 22 Z"
                fill="#f59e0b"
                stroke="#78350f"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <text
                x="19"
                y="19"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="13"
                fontWeight="800"
              >
                404?
              </text>
            </g>

            {/* Floating Cottage + Fluffy Cloud Group */}
            <g className="nf-floating-house">
              {/* Chimney Smoke Puffs */}
              <circle className="nf-smoke" cx="247" cy="66" r="6" fill="#cbd5e1" />
              <circle className="nf-smoke" cx="253" cy="54" r="8" fill="#e2e8f0" />
              <circle className="nf-smoke" cx="245" cy="46" r="5" fill="#fca5a5" />

              {/* Chimney */}
              <rect
                x="236"
                y="68"
                width="18"
                height="28"
                rx="3"
                fill="#b45309"
                stroke="#78350f"
                strokeWidth="2"
              />

              {/* Cottage Walls */}
              <rect
                x="148"
                y="112"
                width="116"
                height="78"
                rx="14"
                fill="#fffbeb"
                stroke="#1e293b"
                strokeWidth="2.5"
              />

              {/* Cozy Pitched Roof */}
              <path
                d="M132 120 L206 62 L280 120 Z"
                fill="#1f5c4e"
                stroke="#0f172a"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              {/* Roof Trim Highlight */}
              <path
                d="M144 115 L206 68 L268 115"
                fill="none"
                stroke="#5eead4"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeOpacity="0.45"
              />

              {/* Warm Arched Doorway */}
              <path
                d="M168 190 V156 C168 147 175 140 184 140 C193 140 200 147 200 156 V190 Z"
                fill="#d97706"
                stroke="#1e293b"
                strokeWidth="2.2"
              />
              <circle cx="192" cy="168" r="2.6" fill="#fef3c7" />

              {/* Glowing Window with Curious Little Cat Peeking Out */}
              <rect
                x="212"
                y="134"
                width="36"
                height="34"
                rx="8"
                fill="#fef08a"
                stroke="#1e293b"
                strokeWidth="2.2"
              />
              {/* Cute Little Cat Silhouette Inside Window */}
              <g transform="translate(230, 156)">
                {/* Cat Ears */}
                <path d="M-9 -6 L-11 -14 L-3 -9 Z" fill="#334155" />
                <path d="M9 -6 L11 -14 L3 -9 Z" fill="#334155" />
                {/* Cat Head */}
                <circle cx="0" cy="-2" r="10" fill="#334155" />
                {/* Blinking Eyes */}
                <g className="nf-cat-eyes">
                  <circle cx="-3.8" cy="-3" r="1.7" fill="#fef08a" />
                  <circle cx="3.8" cy="-3" r="1.7" fill="#fef08a" />
                </g>
                {/* Tiny Pink Nose */}
                <circle cx="0" cy="0" r="1.2" fill="#fb7185" />
              </g>
              {/* Window Sill */}
              <rect x="208" y="167" width="44" height="5" rx="2.5" fill="#94a3b8" />

              {/* Fluffy Cloud Carrying the Little Cottage */}
              <g>
                <ellipse cx="145" cy="198" rx="34" ry="20" fill="#ffffff" />
                <ellipse cx="186" cy="192" rx="42" ry="25" fill="#ffffff" />
                <ellipse cx="234" cy="194" rx="40" ry="24" fill="#ffffff" />
                <ellipse cx="272" cy="200" rx="30" ry="18" fill="#ffffff" />
                <rect x="140" y="196" width="136" height="22" rx="11" fill="#ffffff" />
              </g>
            </g>

            {/* Soft Ground Shadow Beneath Floating Cloud */}
            <ellipse
              cx="206"
              cy="242"
              rx="82"
              ry="9"
              className="fill-slate-900/10 dark:fill-black/45"
            />
          </svg>
        </div>

        {/* Friendly Playful Copy + Actions */}
        <div className="mx-auto mt-2 max-w-lg text-center">
          <span className="nf-stagger inline-flex items-center gap-1.5 rounded-full border border-amber-300/70 bg-amber-50 px-3.5 py-1 text-xs font-bold text-amber-800 dark:border-amber-400/25 dark:bg-amber-500/15 dark:text-amber-300">
            404 · {t('notFound.badge')}
          </span>

          <h1 className="nf-stagger mt-4 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl dark:text-white">
            {t('notFound.title')}
          </h1>

          <p className="nf-stagger mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
            {t('notFound.desc')}
          </p>

          <div className="nf-stagger mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={homeTo}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 dark:bg-white dark:text-slate-950 dark:hover:bg-indigo-100"
            >
              <Home className="h-4 w-4" />
              <span>{homeLabel || t('notFound.goHome')}</span>
            </Link>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-white/15 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{t('notFound.goBack')}</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
