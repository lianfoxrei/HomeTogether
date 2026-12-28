import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  GitBranch,
  Heart,
  Move,
  RotateCcw,
  Shield,
  Wallet,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Draggable, Flip, gsap } from '../lib/gsap';

export type HouseFaceId = 'front' | 'right' | 'back' | 'left' | 'roof';

interface FaceConfig {
  id: HouseFaceId;
  rotationX: number;
  rotationY: number;
  icon: React.ComponentType<{ className?: string }>;
}

const FACES: FaceConfig[] = [
  { id: 'front', rotationX: -12, rotationY: 0, icon: Wallet },
  { id: 'right', rotationX: -12, rotationY: -90, icon: Heart },
  { id: 'back', rotationX: -12, rotationY: -180, icon: GitBranch },
  { id: 'left', rotationX: -12, rotationY: 90, icon: Calendar },
  { id: 'roof', rotationX: -48, rotationY: -32, icon: Shield },
];

const INITIAL_ROT = { x: -16, y: -28 };

export const Interactive3DHouseSection: React.FC = () => {
  const { t } = useTranslation();
  const [activeFace, setActiveFace] = useState<HouseFaceId>('front');

  const sectionRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const houseRef = useRef<HTMLDivElement>(null);
  const proxyRef = useRef<HTMLDivElement | null>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const isDraggingRef = useRef(false);

  const animateHouseToAngles = (rotX: number, rotY: number) => {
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

  const focusFace = (faceId: HouseFaceId) => {
    if (isDraggingRef.current) return;
    const cfg = FACES.find((f) => f.id === faceId);
    if (!cfg) return;

    if (faceId !== activeFace && sectionRef.current) {
      const indicator = sectionRef.current.querySelectorAll('.cube-face-pill-indicator');
      if (indicator.length > 0) {
        flipStateRef.current = Flip.getState(indicator);
      }
      setActiveFace(faceId);
    }

    animateHouseToAngles(cfg.rotationX, cfg.rotationY);
  };

  const handleResetView = () => {
    animateHouseToAngles(INITIAL_ROT.x, INITIAL_ROT.y);
  };

  // Setup Draggable + InertiaPlugin for free 360° orbit with clean revert/kill on unmount
  useEffect(() => {
    const viewport = viewportRef.current;
    const house = houseRef.current;
    if (!viewport || !house) return;

    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      gsap.set(house, {
        transformPerspective: 1400,
        transformOrigin: '50% 50% 0px',
        rotationX: INITIAL_ROT.x,
        rotationY: INITIAL_ROT.y,
      });

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const proxy = document.createElement('div');
        proxyRef.current = proxy;
        gsap.set(proxy, { x: INITIAL_ROT.y / 0.45, y: -INITIAL_ROT.x / 0.35 });

        const rotXTo = gsap.quickTo(house, 'rotationX', { duration: 0.35, ease: 'power3.out' });
        const rotYTo = gsap.quickTo(house, 'rotationY', { duration: 0.35, ease: 'power3.out' });

        const syncFromProxy = () => {
          const px = Number(gsap.getProperty(proxy, 'x')) || 0;
          const py = Number(gsap.getProperty(proxy, 'y')) || 0;
          const nextY = px * 0.45;
          const nextX = gsap.utils.clamp(-65, 16, -py * 0.35);
          rotYTo(nextY);
          rotXTo(nextX);
        };

        const draggables = Draggable.create(proxy, {
          trigger: viewport,
          type: 'x,y',
          inertia: true,
          edgeResistance: 0.5,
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

        return () => {
          draggables.forEach((d) => d.kill());
          proxyRef.current = null;
        };
      });
    }, sectionRef);

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, []);

  // Flip transition for active face pill indicator + info panel reveal
  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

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
        gsap.from('.cube-info-body', {
          y: 12,
          opacity: 0,
          duration: 0.38,
          ease: 'power2.out',
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [activeFace]);

  const activePoints = t(`houseCube.faces.${activeFace}.points`, {
    returnObjects: true,
  }) as string[];
  const activeHref = t(`houseCube.faces.${activeFace}.href`);

  const faceClass = (id: HouseFaceId) =>
    `absolute left-1/2 top-1/2 -ml-[100px] -mt-[75px] flex h-[150px] w-[200px] flex-col items-center justify-center rounded-xl border p-4 text-center backdrop-blur-md transition-colors duration-300 cursor-pointer ${
      activeFace === id
        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/20 shadow-[0_0_32px_rgba(15,118,110,0.35)]'
        : 'border-[var(--glass-border)] bg-[var(--glass-bg-strong)] hover:border-[var(--accent-primary)]/60'
    }`;

  const roofSlopeClass = `absolute left-1/2 top-1/2 -ml-[112px] -mt-[78px] flex h-[156px] w-[224px] flex-col items-center justify-center rounded-xl border backdrop-blur-md transition-colors duration-300 cursor-pointer ${
    activeFace === 'roof'
      ? 'border-[var(--accent-warm)] bg-[var(--accent-warm)]/25 shadow-[0_0_36px_rgba(245,158,11,0.35)]'
      : 'border-[var(--glass-border)] bg-[var(--accent-primary)]/15 hover:border-[var(--accent-warm)]/70'
  }`;

  return (
    <section
      ref={sectionRef}
      id="house-3d-explorer"
      className="reveal-section px-4 py-20 sm:px-6"
    >
      <div className="mx-auto max-w-7xl">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--accent-primary)]">
            {t('houseCube.eyebrow')}
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
            {t('houseCube.title')}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
            {t('houseCube.subtitle')}
          </p>
        </div>

        {/* 5 Face Selector Buttons with Flip Indicator */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <div className="glass-panel-subtle inline-flex flex-wrap items-center gap-1 rounded-2xl p-1.5">
            {FACES.map(({ id, icon: Icon }) => {
              const isSelected = activeFace === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-face-btn={id}
                  onMouseEnter={() => focusFace(id)}
                  onClick={() => focusFace(id)}
                  aria-pressed={isSelected}
                  className={`relative inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? 'text-white dark:text-slate-950'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {isSelected && (
                    <span
                      data-flip-id="cube-face-pill-indicator"
                      className="cube-face-pill-indicator absolute inset-0 rounded-xl bg-[var(--accent-primary)] shadow-sm"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{t(`houseCube.faces.${id}.button`)}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <span className="glass-panel-subtle hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-medium text-[var(--ink-muted)] sm:inline-flex">
              <Move className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              {t('houseCube.dragHint')}
            </span>
            <button
              type="button"
              onClick={handleResetView}
              className="glass-button inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              {t('houseCube.resetView')}
            </button>
          </div>
        </div>

        {/* 3D Interactive House Viewport + Synchronized Face Inspector */}
        <div className="mt-8 grid items-center gap-8 lg:grid-cols-12">
          {/* Left: True 3D CSS House (5 Interactive Faces) */}
          <div className="lg:col-span-6">
            <div
              ref={viewportRef}
              className="scene-3d glass-panel-strong relative flex h-[390px] w-full select-none items-center justify-center overflow-hidden rounded-3xl sm:h-[430px]"
            >
              <div
                ref={houseRef}
                data-house-cube="true"
                className="preserve-3d relative h-[150px] w-[200px] translate-y-10 will-change-transform"
              >
                {/* Ground Base */}
                <div
                  className="pointer-events-none absolute left-1/2 top-1/2 -ml-[120px] -mt-[120px] h-[240px] w-[240px] rounded-3xl border border-[var(--accent-primary)]/20 bg-[var(--accent-primary)]/10"
                  style={{ transform: 'rotateX(90deg) translateZ(-78px)' }}
                />

                {/* 1. FRONT FACE (Finance) */}
                <button
                  type="button"
                  data-house-face="front"
                  onMouseEnter={() => focusFace('front')}
                  onClick={() => focusFace('front')}
                  className={faceClass('front')}
                  style={{ transform: 'translateZ(100px)' }}
                >
                  <Wallet className="h-6 w-6 text-[var(--accent-primary)]" />
                  <span className="mt-2 text-xs font-bold text-[var(--ink-primary)]">
                    {t('houseCube.faces.front.button')}
                  </span>
                  <div className="mt-2 flex gap-2">
                    <span className="h-6 w-6 rounded-md border border-[var(--accent-primary)]/40 bg-[var(--accent-teal-soft)]" />
                    <span className="h-9 w-7 rounded-t-lg border border-[var(--accent-warm)]/50 bg-[var(--accent-warm-soft)]" />
                    <span className="h-6 w-6 rounded-md border border-[var(--accent-primary)]/40 bg-[var(--accent-teal-soft)]" />
                  </div>
                </button>

                {/* 2. RIGHT FACE (Memories) */}
                <button
                  type="button"
                  data-house-face="right"
                  onMouseEnter={() => focusFace('right')}
                  onClick={() => focusFace('right')}
                  className={faceClass('right')}
                  style={{ transform: 'rotateY(90deg) translateZ(100px)' }}
                >
                  <Heart className="h-6 w-6 text-[var(--accent-warm)]" />
                  <span className="mt-2 text-xs font-bold text-[var(--ink-primary)]">
                    {t('houseCube.faces.right.button')}
                  </span>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    <span className="h-5 w-8 rounded border border-[var(--accent-warm)]/40 bg-[var(--accent-warm-soft)]" />
                    <span className="h-5 w-8 rounded border border-[var(--accent-warm)]/40 bg-[var(--accent-warm-soft)]" />
                  </div>
                </button>

                {/* 3. BACK FACE (Genealogy & Consensus) */}
                <button
                  type="button"
                  data-house-face="back"
                  onMouseEnter={() => focusFace('back')}
                  onClick={() => focusFace('back')}
                  className={faceClass('back')}
                  style={{ transform: 'rotateY(180deg) translateZ(100px)' }}
                >
                  <GitBranch className="h-6 w-6 text-[var(--accent-primary)]" />
                  <span className="mt-2 text-xs font-bold text-[var(--ink-primary)]">
                    {t('houseCube.faces.back.button')}
                  </span>
                  <span className="mt-1.5 rounded-full bg-[var(--accent-teal-soft)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--accent-primary)]">
                    1 Family = 1 Ballot
                  </span>
                </button>

                {/* 4. LEFT FACE (Family, Calendar & Tasks) */}
                <button
                  type="button"
                  data-house-face="left"
                  onMouseEnter={() => focusFace('left')}
                  onClick={() => focusFace('left')}
                  className={faceClass('left')}
                  style={{ transform: 'rotateY(-90deg) translateZ(100px)' }}
                >
                  <Calendar className="h-6 w-6 text-[var(--accent-primary)]" />
                  <span className="mt-2 text-xs font-bold text-[var(--ink-primary)]">
                    {t('houseCube.faces.left.button')}
                  </span>
                  <div className="mt-2 flex gap-1.5">
                    <span className="h-5 w-12 rounded border border-[var(--accent-primary)]/40 bg-[var(--accent-teal-soft)]" />
                  </div>
                </button>

                {/* 5. ROOF (Pitched 3D Gable Roof — Front & Back Slopes) */}
                <button
                  type="button"
                  data-house-face="roof"
                  onMouseEnter={() => focusFace('roof')}
                  onClick={() => focusFace('roof')}
                  className={roofSlopeClass}
                  style={{ transform: 'translateY(-130px) translateZ(55px) rotateX(45deg)' }}
                >
                  <Shield className="h-6 w-6 text-[var(--accent-warm)]" />
                  <span className="mt-1.5 text-xs font-bold text-[var(--ink-primary)]">
                    {t('houseCube.faces.roof.button')}
                  </span>
                </button>

                <button
                  type="button"
                  aria-label={t('houseCube.faces.roof.button')}
                  onMouseEnter={() => focusFace('roof')}
                  onClick={() => focusFace('roof')}
                  className={roofSlopeClass}
                  style={{ transform: 'translateY(-130px) translateZ(-55px) rotateX(-45deg)' }}
                >
                  <Shield className="h-6 w-6 rotate-180 text-[var(--accent-warm)]" />
                </button>
              </div>
            </div>
          </div>

          {/* Right: Synchronized Liquid Glass Face Inspector Panel */}
          <div className="lg:col-span-6">
            <div className="glass-panel-strong rounded-3xl p-7 sm:p-8">
              <div className="cube-info-body">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-teal-soft)] px-3 py-1 text-xs font-bold text-[var(--accent-primary)]">
                    {t(`houseCube.faces.${activeFace}.faceTag`)}
                  </span>
                  <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                    {t('houseCube.activeLabel')}: {t(`houseCube.faces.${activeFace}.button`)}
                  </span>
                </div>

                <h3 className="mt-5 text-2xl font-extrabold tracking-tight text-[var(--ink-primary)]">
                  {t(`houseCube.faces.${activeFace}.title`)}
                </h3>

                <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {t(`houseCube.faces.${activeFace}.desc`)}
                </p>

                <ul className="mt-6 space-y-2.5">
                  {activePoints.map((pt) => (
                    <li
                      key={pt}
                      className="glass-panel-subtle flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-medium text-[var(--ink-primary)]"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <a
                    href={activeHref}
                    className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-primary)] px-5 py-2.5 text-xs font-semibold text-white dark:text-slate-950 transition-transform hover:-translate-y-0.5"
                  >
                    {t(`houseCube.faces.${activeFace}.cta`)}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
