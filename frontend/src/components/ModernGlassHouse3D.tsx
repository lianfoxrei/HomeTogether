import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Calendar,
  GitBranch,
  Heart,
  Move,
  RotateCcw,
  Shield,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Draggable, Flip, gsap } from '../lib/gsap';

export type ModernHouseFaceId = 'front' | 'right' | 'back' | 'left' | 'roof';

interface FaceSpec {
  id: ModernHouseFaceId;
  rotationX: number;
  rotationY: number;
  icon: React.ComponentType<{ className?: string }>;
}

const FACES: FaceSpec[] = [
  { id: 'front', rotationX: -14, rotationY: -18, icon: Wallet },
  { id: 'right', rotationX: -14, rotationY: -98, icon: Heart },
  { id: 'back', rotationX: -14, rotationY: -182, icon: GitBranch },
  { id: 'left', rotationX: -14, rotationY: 82, icon: Calendar },
  { id: 'roof', rotationX: -48, rotationY: -34, icon: Shield },
];

const DEFAULT_ROT = { x: -16, y: -26 };

export const ModernGlassHouse3D: React.FC = () => {
  const { t } = useTranslation();
  const [activeFace, setActiveFace] = useState<ModernHouseFaceId>('front');

  const wrapRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const houseRef = useRef<HTMLDivElement>(null);
  const proxyRef = useRef<HTMLDivElement | null>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const isDraggingRef = useRef(false);

  const rotateTo = (rotX: number, rotY: number) => {
    const house = houseRef.current;
    if (!house) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (proxyRef.current) {
      gsap.set(proxyRef.current, { x: rotY / 0.45, y: -rotX / 0.35 });
    }

    if (prefersReduced) {
      gsap.set(house, { rotationX: rotX, rotationY: rotY });
      return;
    }

    gsap.to(house, {
      rotationX: rotX,
      rotationY: rotY,
      duration: 0.9,
      ease: 'power3.out',
      overwrite: 'auto',
    });
  };

  const focusFace = (faceId: ModernHouseFaceId) => {
    if (isDraggingRef.current) return;
    const spec = FACES.find((f) => f.id === faceId);
    if (!spec) return;

    if (faceId !== activeFace && wrapRef.current) {
      const pills = wrapRef.current.querySelectorAll('.hero-house-pill-indicator');
      if (pills.length > 0) {
        flipStateRef.current = Flip.getState(pills);
      }
      setActiveFace(faceId);
    }

    rotateTo(spec.rotationX, spec.rotationY);
  };

  const handleReset = () => {
    rotateTo(DEFAULT_ROT.x, DEFAULT_ROT.y);
  };

  useEffect(() => {
    const viewport = viewportRef.current;
    const house = houseRef.current;
    if (!viewport || !house) return;

    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      gsap.set(house, {
        transformPerspective: 1500,
        transformOrigin: '50% 50% 0px',
        rotationX: DEFAULT_ROT.x,
        rotationY: DEFAULT_ROT.y,
      });

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const proxy = document.createElement('div');
        proxyRef.current = proxy;
        gsap.set(proxy, { x: DEFAULT_ROT.y / 0.45, y: -DEFAULT_ROT.x / 0.35 });

        const syncFromProxy = () => {
          const px = Number(gsap.getProperty(proxy, 'x')) || 0;
          const py = Number(gsap.getProperty(proxy, 'y')) || 0;
          gsap.to(house, {
            rotationY: px * 0.45,
            rotationX: gsap.utils.clamp(-62, 16, -py * 0.35),
            duration: 0.25,
            ease: 'power2.out',
            overwrite: 'auto',
          });
        };

        const draggables = Draggable.create(proxy, {
          trigger: viewport,
          type: 'x,y',
          inertia: true,
          edgeResistance: 0.55,
          cursor: 'grab',
          activeCursor: 'grabbing',
          dragClickables: false,
          onPress: () => {
            gsap.killTweensOf(house);
          },
          onDragStart: () => {
            isDraggingRef.current = true;
          },
          onDrag: syncFromProxy,
          onThrowUpdate: syncFromProxy,
          onDragEnd: () => {
            window.setTimeout(() => {
              isDraggingRef.current = false;
            }, 60);
          },
        });

        // Subtle ambient breathing float on the modern villa
        gsap.to('.modern-villa-float', {
          y: -8,
          duration: 3.4,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });

        return () => {
          draggables.forEach((d) => d.kill());
          proxyRef.current = null;
        };
      });
    }, wrapRef);

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, []);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      if (!prefersReduced && flipStateRef.current) {
        Flip.from(flipStateRef.current, {
          duration: 0.45,
          ease: 'power3.inOut',
          scale: true,
        });
      }
      flipStateRef.current = null;

      if (!prefersReduced) {
        gsap.from('.hero-house-caption', {
          y: 8,
          opacity: 0,
          duration: 0.32,
          ease: 'power2.out',
        });
      }
    }, wrapRef);

    return () => ctx.revert();
  }, [activeFace]);

  const wallClass = (id: ModernHouseFaceId) =>
    `absolute left-1/2 top-1/2 -ml-[110px] -mt-[80px] flex h-[160px] w-[220px] flex-col justify-between rounded-2xl border p-4 backdrop-blur-xl transition-all duration-300 cursor-pointer ${
      activeFace === id
        ? 'border-[var(--accent-primary)] bg-[var(--glass-bg-strong)] shadow-[0_0_36px_rgba(15,118,110,0.32)]'
        : 'border-[var(--glass-border)] bg-[var(--glass-bg)] hover:border-[var(--accent-primary)]/60'
    }`;

  const roofPlaneClass = `absolute left-1/2 top-1/2 -ml-[124px] -mt-[86px] flex h-[172px] w-[248px] flex-col items-center justify-center rounded-2xl border backdrop-blur-xl transition-all duration-300 cursor-pointer ${
    activeFace === 'roof'
      ? 'border-[var(--accent-warm)] bg-[var(--accent-warm)]/25 shadow-[0_0_40px_rgba(245,158,11,0.34)]'
      : 'border-[var(--glass-border)] bg-[var(--accent-primary)]/16 hover:border-[var(--accent-warm)]/70'
  }`;

  return (
    <div ref={wrapRef} className="relative mx-auto w-full max-w-2xl">
      {/* Top Bar: Badge + Reset */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="glass-panel-subtle inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold text-[var(--accent-primary)]">
          <Sparkles className="h-3.5 w-3.5" />
          {t('house3d.badge')}
        </span>

        <button
          type="button"
          onClick={handleReset}
          className="glass-button inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold text-[var(--ink-primary)] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3 text-[var(--accent-primary)]" />
          {t('house3d.resetView')}
        </button>
      </div>

      {/* Main 3D Liquid Glass Villa Stage */}
      <div
        ref={viewportRef}
        className="scene-3d glass-panel-strong relative flex h-[380px] w-full select-none items-center justify-center overflow-hidden rounded-[2rem] sm:h-[430px]"
      >
        {/* Soft Ambient Floor Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 h-28 w-72 rounded-full bg-[var(--accent-primary)]/20 blur-3xl"
        />

        <div className="modern-villa-float preserve-3d">
          <div
            ref={houseRef}
            data-house-cube="true"
            className="preserve-3d relative h-[160px] w-[220px] translate-y-12 will-change-transform"
          >
            {/* Modern Floating Terrace Base */}
            <div
              className="pointer-events-none absolute left-1/2 top-1/2 -ml-[136px] -mt-[136px] h-[272px] w-[272px] rounded-[2rem] border border-[var(--accent-primary)]/25 bg-[var(--glass-bg-subtle)] shadow-2xl"
              style={{ transform: 'rotateX(90deg) translateZ(-84px)' }}
            />

            {/* 1. FRONT FACADE — Modern Glass Entrance & Warm Living Room */}
            <button
              type="button"
              data-house-face="front"
              onClick={() => focusFace('front')}
              className={wallClass('front')}
              style={{ transform: 'translateZ(110px)' }}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--accent-primary)]">
                  <Wallet className="h-3.5 w-3.5" />
                  {t('house3d.faces.front.tag')}
                </span>
                <span className="h-2 w-2 rounded-full bg-[var(--accent-warm)]" />
              </div>

              {/* Modern Panoramic Windows & Glass Door */}
              <div className="grid grid-cols-3 items-end gap-2">
                <div className="h-14 rounded-lg border border-[var(--accent-primary)]/35 bg-gradient-to-b from-[var(--accent-teal-soft)] to-[var(--accent-warm-soft)]" />
                <div className="h-20 rounded-t-xl border border-[var(--accent-warm)]/45 bg-gradient-to-b from-[var(--accent-warm-soft)] to-[var(--glass-bg-strong)]" />
                <div className="h-14 rounded-lg border border-[var(--accent-primary)]/35 bg-gradient-to-b from-[var(--accent-teal-soft)] to-[var(--accent-warm-soft)]" />
              </div>
            </button>

            {/* 2. RIGHT FACADE — Memories Sunroom */}
            <button
              type="button"
              data-house-face="right"
              onClick={() => focusFace('right')}
              className={wallClass('right')}
              style={{ transform: 'rotateY(90deg) translateZ(110px)' }}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--accent-warm)]">
                  <Heart className="h-3.5 w-3.5" />
                  {t('house3d.faces.right.tag')}
                </span>
                <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)]" />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="h-16 rounded-xl border border-[var(--accent-warm)]/40 bg-[var(--accent-warm-soft)]" />
                <div className="h-16 rounded-xl border border-[var(--accent-primary)]/35 bg-[var(--accent-teal-soft)]" />
              </div>
            </button>

            {/* 3. BACK FACADE — Family Tree Garden View */}
            <button
              type="button"
              data-house-face="back"
              onClick={() => focusFace('back')}
              className={wallClass('back')}
              style={{ transform: 'rotateY(180deg) translateZ(110px)' }}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--accent-primary)]">
                  <GitBranch className="h-3.5 w-3.5" />
                  {t('house3d.faces.back.tag')}
                </span>
              </div>

              <div className="flex h-16 items-center justify-center rounded-xl border border-[var(--accent-primary)]/35 bg-[var(--accent-teal-soft)]">
                <GitBranch className="h-7 w-7 text-[var(--accent-primary)]" />
              </div>
            </button>

            {/* 4. LEFT FACADE — Daily Calendar & Cozy Study */}
            <button
              type="button"
              data-house-face="left"
              onClick={() => focusFace('left')}
              className={wallClass('left')}
              style={{ transform: 'rotateY(-90deg) translateZ(110px)' }}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--accent-primary)]">
                  <Calendar className="h-3.5 w-3.5" />
                  {t('house3d.faces.left.tag')}
                </span>
              </div>

              <div className="space-y-2">
                <div className="h-7 rounded-lg border border-[var(--accent-primary)]/30 bg-[var(--accent-teal-soft)]" />
                <div className="h-7 rounded-lg border border-[var(--accent-warm)]/30 bg-[var(--accent-warm-soft)]" />
              </div>
            </button>

            {/* 5. MODERN GLASS PITCHED ROOF (Front & Back Slopes) */}
            <button
              type="button"
              data-house-face="roof"
              onClick={() => focusFace('roof')}
              className={roofPlaneClass}
              style={{ transform: 'translateY(-141px) translateZ(61px) rotateX(45deg)' }}
            >
              <Shield className="h-6 w-6 text-[var(--accent-warm)]" />
              <span className="mt-1.5 text-xs font-bold text-[var(--ink-primary)]">
                {t('house3d.faces.roof.tag')}
              </span>
            </button>

            <button
              type="button"
              aria-label={t('house3d.faces.roof.button')}
              onClick={() => focusFace('roof')}
              className={roofPlaneClass}
              style={{ transform: 'translateY(-141px) translateZ(-61px) rotateX(-45deg)' }}
            >
              <Shield className="h-6 w-6 rotate-180 text-[var(--accent-warm)]" />
            </button>
          </div>
        </div>

        {/* Bottom Subtle Drag Hint */}
        <div className="pointer-events-none absolute bottom-3.5 left-1/2 -translate-x-1/2">
          <span className="glass-panel-subtle inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium text-[var(--ink-muted)]">
            <Move className="h-3 w-3 text-[var(--accent-primary)]" />
            {t('house3d.dragHint')}
          </span>
        </div>
      </div>

      {/* 5 Face Selector Pills (Flip Animated) + Concise Human Caption */}
      <div className="mt-4 flex flex-col gap-3">
        <div className="glass-panel-subtle flex flex-wrap items-center justify-center gap-1 rounded-2xl p-1.5">
          {FACES.map(({ id, icon: Icon }) => {
            const active = activeFace === id;
            return (
              <button
                key={id}
                type="button"
                data-face-btn={id}
                onMouseEnter={() => focusFace(id)}
                onClick={() => focusFace(id)}
                aria-pressed={active}
                className={`relative inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'text-white dark:text-slate-950'
                    : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {active && (
                  <span
                    data-flip-id="hero-house-pill-indicator"
                    className="hero-house-pill-indicator absolute inset-0 rounded-xl bg-[var(--accent-primary)] shadow-sm"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{t(`house3d.faces.${id}.button`)}</span>
              </button>
            );
          })}
        </div>

        <div className="hero-house-caption glass-panel rounded-2xl px-5 py-4">
          <div className="text-xs font-bold text-[var(--accent-primary)]">
            {t(`house3d.faces.${activeFace}.tag`)}
          </div>
          <h3 className="mt-1 text-base font-bold text-[var(--ink-primary)]">
            {t(`house3d.faces.${activeFace}.title`)}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
            {t(`house3d.faces.${activeFace}.desc`)}
          </p>
        </div>
      </div>
    </div>
  );
};
