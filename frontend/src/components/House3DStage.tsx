import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { GitBranch, Heart, Home, Lock, Move, RotateCcw, ShieldCheck, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Draggable, Flip, gsap } from '../lib/gsap';
import { formatLocaleCurrency } from '../i18n';

export type HouseFloorId = 'genealogy' | 'memories' | 'finance';

interface House3DStageProps {
  activeFloor?: HouseFloorId;
  onSelectFloor?: (floor: HouseFloorId) => void;
}

const DEFAULT_ROT_X = 8;
const DEFAULT_ROT_Y = -10;

export const House3DStage: React.FC<House3DStageProps> = ({
  activeFloor: controlledFloor,
  onSelectFloor,
}) => {
  const { t, i18n } = useTranslation();
  const [internalFloor, setInternalFloor] = useState<HouseFloorId>('genealogy');
  const activeFloor = controlledFloor ?? internalFloor;

  const stageRef = useRef<HTMLDivElement>(null);
  const houseRef = useRef<HTMLDivElement>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const proxyRef = useRef<HTMLDivElement | null>(null);

  const selectFloorWithFlip = (next: HouseFloorId) => {
    if (next === activeFloor) return;
    if (stageRef.current) {
      const targets = stageRef.current.querySelectorAll(
        '.house-floor-slab, .house-pill-indicator'
      );
      if (targets.length > 0) {
        flipStateRef.current = Flip.getState(targets);
      }
    }
    setInternalFloor(next);
    onSelectFloor?.(next);
  };

  // 1. Draggable + InertiaPlugin 3D orbit + ScrollTrigger depth separation with clean revert/kill
  useEffect(() => {
    const stage = stageRef.current;
    const house = houseRef.current;
    if (!stage || !house) return;

    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const proxy = document.createElement('div');
        proxyRef.current = proxy;
        gsap.set(proxy, { x: 0, y: 0 });

        gsap.set(house, {
          transformPerspective: 1500,
          transformOrigin: '50% 50% -40px',
          rotationX: DEFAULT_ROT_X,
          rotationY: DEFAULT_ROT_Y,
        });

        const rotXTo = gsap.quickTo(house, 'rotationX', { duration: 0.45, ease: 'power3.out' });
        const rotYTo = gsap.quickTo(house, 'rotationY', { duration: 0.45, ease: 'power3.out' });

        const syncRotationFromProxy = () => {
          const px = Number(gsap.getProperty(proxy, 'x')) || 0;
          const py = Number(gsap.getProperty(proxy, 'y')) || 0;
          rotYTo(gsap.utils.clamp(-24, 16, DEFAULT_ROT_Y + px * 0.16));
          rotXTo(gsap.utils.clamp(-12, 22, DEFAULT_ROT_X - py * 0.16));
        };

        const draggables = Draggable.create(proxy, {
          trigger: house,
          type: 'x,y',
          inertia: true,
          edgeResistance: 0.72,
          bounds: { minX: -120, maxX: 120, minY: -80, maxY: 80 },
          cursor: 'grab',
          activeCursor: 'grabbing',
          allowEventDefault: false,
          dragClickables: false,
          onDrag: syncRotationFromProxy,
          onThrowUpdate: syncRotationFromProxy,
        });

        // Subtle scroll-linked exploded depth separation
        gsap.to('.house-roof-layer', {
          y: -14,
          ease: 'none',
          scrollTrigger: {
            trigger: stage,
            start: 'top 25%',
            end: 'bottom top',
            scrub: 0.8,
          },
        });
        gsap.to('.house-floor-genealogy', {
          y: -6,
          ease: 'none',
          scrollTrigger: {
            trigger: stage,
            start: 'top 25%',
            end: 'bottom top',
            scrub: 0.8,
          },
        });
        gsap.to('.house-floor-finance', {
          y: 10,
          ease: 'none',
          scrollTrigger: {
            trigger: stage,
            start: 'top 25%',
            end: 'bottom top',
            scrub: 0.8,
          },
        });

        return () => {
          draggables.forEach((d) => d.kill());
          proxyRef.current = null;
        };
      });
    }, stageRef);

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, []);

  // 2. Flip transition + 3D floor elevation whenever activeFloor changes
  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      if (!prefersReduced && flipStateRef.current) {
        Flip.from(flipStateRef.current, {
          duration: 0.52,
          ease: 'power3.inOut',
          scale: true,
          nested: true,
          prune: true,
        });
      }
      flipStateRef.current = null;

      if (!prefersReduced) {
        const floorIds: HouseFloorId[] = ['genealogy', 'memories', 'finance'];
        floorIds.forEach((id) => {
          const isSelected = id === activeFloor;
          gsap.to(`.house-floor-${id}`, {
            z: isSelected ? 36 : 0,
            scale: isSelected ? 1.02 : 0.99,
            transformOrigin: '50% 50%',
            transformPerspective: 1500,
            duration: 0.48,
            ease: 'power3.out',
          });
        });
      }
    }, stageRef);

    return () => ctx.revert();
  }, [activeFloor]);

  const handleReset3D = () => {
    const house = houseRef.current;
    const proxy = proxyRef.current;
    if (proxy) gsap.set(proxy, { x: 0, y: 0 });
    if (house) {
      gsap.to(house, {
        rotationX: DEFAULT_ROT_X,
        rotationY: DEFAULT_ROT_Y,
        duration: 0.65,
        ease: 'power3.out',
      });
    }
  };

  const floors: Array<{
    id: HouseFloorId;
    level: string;
    icon: React.ComponentType<{ className?: string }>;
    accentClass: string;
    badgeBg: string;
    metric: string;
  }> = [
    {
      id: 'genealogy',
      level: t('house3d.floors.genealogy.level'),
      icon: GitBranch,
      accentClass: 'text-[var(--accent-primary)]',
      badgeBg: 'bg-[var(--accent-teal-soft)]',
      metric: t('house3d.floors.genealogy.metric'),
    },
    {
      id: 'memories',
      level: t('house3d.floors.memories.level'),
      icon: Heart,
      accentClass: 'text-[var(--accent-warm)]',
      badgeBg: 'bg-[var(--accent-warm-soft)]',
      metric: t('house3d.floors.memories.metric'),
    },
    {
      id: 'finance',
      level: t('house3d.floors.finance.level'),
      icon: Wallet,
      accentClass: 'text-[var(--accent-primary)]',
      badgeBg: 'bg-[var(--accent-teal-soft)]',
      metric: formatLocaleCurrency(24500000, i18n.language),
    },
  ];

  return (
    <div ref={stageRef} className="scene-3d relative mx-auto w-full max-w-xl py-2">
      {/* Interactive Floor Selector Pills with Flip Indicator */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-teal-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--accent-primary)]">
          <Home className="h-3.5 w-3.5" />
          {t('house3d.badge')}
        </span>

        <div className="flex items-center gap-1.5">
          <div className="glass-panel-subtle flex items-center gap-1 rounded-full p-1">
            {floors.map(({ id, icon: Icon }) => {
              const active = activeFloor === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => selectFloorWithFlip(id)}
                  className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'text-white dark:text-slate-950'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {active && (
                    <span
                      data-flip-id="house-pill-indicator"
                      className="house-pill-indicator absolute inset-0 rounded-full bg-[var(--accent-primary)] shadow-sm"
                    />
                  )}
                  <Icon className="relative z-10 h-3 w-3" />
                  <span className="relative z-10">{t(`house3d.floors.${id}.short`)}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleReset3D}
            title="Reset 3D angle"
            aria-label="Reset 3D angle"
            className="glass-button inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:text-[var(--accent-primary)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 3D Architectural House Assembly (Draggable + Inertia 3D Orbit) */}
      <div
        ref={houseRef}
        className="preserve-3d relative mx-auto flex select-none flex-col gap-3 will-change-transform"
      >
        {/* Pitched Liquid Glass Roof */}
        <div className="house-roof-layer preserve-3d relative mx-auto w-[92%]">
          <div
            className="house-roof-slab relative flex flex-col items-center justify-center rounded-t-[2.25rem] rounded-b-2xl px-6 py-4 text-center"
            style={{
              clipPath: 'polygon(50% 0%, 100% 42%, 100% 100%, 0% 100%, 0% 42%)',
            }}
          >
            <div className="mt-5 flex items-center gap-2 text-xs font-bold tracking-wide text-[var(--accent-primary)]">
              <ShieldCheck className="h-4 w-4" />
              <span>{t('house3d.roofTitle')}</span>
            </div>
            <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
              {t('house3d.roofSubtitle')}
            </p>
          </div>
        </div>

        {/* 3 Stacked Interactive Architectural Floors */}
        {floors.map(({ id, level, icon: Icon, accentClass, badgeBg, metric }) => {
          const isSelected = activeFloor === id;
          return (
            <button
              key={id}
              type="button"
              data-flip-id={`house-floor-${id}`}
              onClick={() => selectFloorWithFlip(id)}
              aria-pressed={isSelected}
              className={`house-floor-${id} house-floor-slab glass-panel-strong w-full rounded-2xl p-4 text-left cursor-pointer ${
                isSelected ? 'house-floor-active' : 'opacity-90 hover:opacity-100'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${badgeBg}`}
                  >
                    <Icon className={`h-5 w-5 ${accentClass}`} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                        {level}
                      </span>
                      {isSelected && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)]" />
                      )}
                    </div>
                    <h3 className="mt-0.5 text-sm font-bold text-[var(--ink-primary)] sm:text-base">
                      {t(`house3d.floors.${id}.title`)}
                    </h3>
                    {isSelected && (
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {t(`house3d.floors.${id}.summary`)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="shrink-0 rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/65 px-2.5 py-1.5 text-right">
                  <div className="text-[11px] font-bold text-[var(--ink-primary)]">{metric}</div>
                  <div className="text-[10px] text-[var(--ink-muted)]">
                    {t(`house3d.floors.${id}.tag`)}
                  </div>
                </div>
              </div>
            </button>
          );
        })}

        {/* Architectural Foundation Base */}
        <div className="glass-panel-subtle mx-auto flex w-[94%] items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-[11px] text-[var(--ink-muted)]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink-secondary)]">
            <Lock className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
            {t('house3d.foundation')}
          </span>
          <span className="hidden items-center gap-1 sm:inline-flex">
            <Move className="h-3 w-3 text-[var(--accent-primary)]" />
            {t('house3d.interactHint')}
          </span>
        </div>
      </div>
    </div>
  );
};
