import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { gsap } from '../lib/gsap';

interface FloatingPhotoSpec {
  id: string;
  momentKey: 'birthday' | 'travel' | 'reunion' | 'anniversary' | 'tet';
  src: string;
  layer: 'fg' | 'mid' | 'bg';
  posClass: string;
  sizeClass: string;
  rotation: number;
  depth: number;
  orbitX: number;
  orbitY: number;
  swayRot: number;
  durX: number;
  durY: number;
  phaseDelay: number;
}

// 3-layer depth composition (Foreground, Midground, Background) with unique asynchronous elliptical orbits
const FLOATING_PHOTOS: FloatingPhotoSpec[] = [
  {
    id: 'p1',
    momentKey: 'birthday',
    src: '/images/memories/birthday.webp',
    layer: 'fg',
    posClass: 'left-[3%] top-[8%]',
    sizeClass: 'h-32 w-32 sm:h-40 sm:w-40',
    rotation: -8,
    depth: 1.55,
    orbitX: 28,
    orbitY: -24,
    swayRot: 5.5,
    durX: 4.4,
    durY: 5.3,
    phaseDelay: 0,
  },
  {
    id: 'p2',
    momentKey: 'travel',
    src: '/images/memories/travel.webp',
    layer: 'bg',
    posClass: 'left-[23%] top-[7%]',
    sizeClass: 'h-24 w-24 sm:h-30 sm:w-30',
    rotation: 4,
    depth: 0.65,
    orbitX: -14,
    orbitY: 16,
    swayRot: -3.2,
    durX: 6.2,
    durY: 5.1,
    phaseDelay: 0.7,
  },
  {
    id: 'p3',
    momentKey: 'tet',
    src: '/images/memories/tet.webp',
    layer: 'mid',
    posClass: 'right-[21%] top-[8%]',
    sizeClass: 'h-28 w-28 sm:h-36 sm:w-36',
    rotation: -4,
    depth: 1.1,
    orbitX: 22,
    orbitY: 20,
    swayRot: 4.2,
    durX: 5.1,
    durY: 4.2,
    phaseDelay: 1.1,
  },
  {
    id: 'p4',
    momentKey: 'anniversary',
    src: '/images/memories/anniversary.webp',
    layer: 'fg',
    posClass: 'right-[3%] top-[10%]',
    sizeClass: 'h-28 w-28 sm:h-36 sm:w-36',
    rotation: 9,
    depth: 1.5,
    orbitX: -26,
    orbitY: -22,
    swayRot: -5.2,
    durX: 4.1,
    durY: 5.0,
    phaseDelay: 0.4,
  },
  {
    id: 'p5',
    momentKey: 'reunion',
    src: '/images/memories/reunion.webp',
    layer: 'mid',
    posClass: 'left-[2%] top-[44%]',
    sizeClass: 'h-28 w-28 sm:h-36 sm:w-36',
    rotation: -6,
    depth: 1.15,
    orbitX: 24,
    orbitY: -18,
    swayRot: 4.0,
    durX: 5.4,
    durY: 4.6,
    phaseDelay: 1.4,
  },
  {
    id: 'p6',
    momentKey: 'travel',
    src: '/images/memories/travel.webp',
    layer: 'mid',
    posClass: 'right-[2%] top-[43%]',
    sizeClass: 'h-28 w-28 sm:h-36 sm:w-36',
    rotation: 7,
    depth: 1.15,
    orbitX: -22,
    orbitY: 22,
    swayRot: -4.4,
    durX: 4.8,
    durY: 5.8,
    phaseDelay: 0.9,
  },
  {
    id: 'p7',
    momentKey: 'birthday',
    src: '/images/memories/birthday.webp',
    layer: 'bg',
    posClass: 'left-[13%] bottom-[8%]',
    sizeClass: 'h-24 w-24 sm:h-32 sm:w-32',
    rotation: 5,
    depth: 0.72,
    orbitX: 16,
    orbitY: -18,
    swayRot: -3.5,
    durX: 6.0,
    durY: 4.9,
    phaseDelay: 0.5,
  },
  {
    id: 'p8',
    momentKey: 'reunion',
    src: '/images/memories/reunion.webp',
    layer: 'fg',
    posClass: 'left-[38%] bottom-[5%]',
    sizeClass: 'h-28 w-36 sm:h-36 sm:w-44',
    rotation: 6,
    depth: 1.48,
    orbitX: -24,
    orbitY: -22,
    swayRot: 4.6,
    durX: 4.7,
    durY: 5.6,
    phaseDelay: 1.2,
  },
  {
    id: 'p9',
    momentKey: 'anniversary',
    src: '/images/memories/anniversary.webp',
    layer: 'bg',
    posClass: 'right-[23%] bottom-[9%]',
    sizeClass: 'h-24 w-24 sm:h-30 sm:w-30',
    rotation: -8,
    depth: 0.68,
    orbitX: 15,
    orbitY: 16,
    swayRot: 3.4,
    durX: 5.9,
    durY: 6.6,
    phaseDelay: 0.2,
  },
  {
    id: 'p10',
    momentKey: 'tet',
    src: '/images/memories/tet.webp',
    layer: 'fg',
    posClass: 'right-[4%] bottom-[7%]',
    sizeClass: 'h-30 w-30 sm:h-38 sm:w-38',
    rotation: -5,
    depth: 1.45,
    orbitX: -26,
    orbitY: -24,
    swayRot: -4.8,
    durX: 4.3,
    durY: 5.2,
    phaseDelay: 1.6,
  },
];

export const MemoriesJourneySection: React.FC = () => {
  const { t } = useTranslation();
  const sectionRef = useRef<HTMLElement>(null);
  const [spotlightId, setSpotlightId] = useState<string>('p1');
  const [isUserHovering, setIsUserHovering] = useState(false);

  // Gently cycle spotlight across floating memories when idle
  useEffect(() => {
    if (isUserHovering) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setSpotlightId((prev) => {
        const currentIdx = FLOATING_PHOTOS.findIndex((p) => p.id === prev);
        return FLOATING_PHOTOS[(currentIdx + 1) % FLOATING_PHOTOS.length].id;
      });
    }, 3200);

    return () => window.clearInterval(timer);
  }, [isUserHovering]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const scrollWraps = gsap.utils.toArray<HTMLElement>('.memory-scroll-wrap');
        const parallaxWraps = gsap.utils.toArray<HTMLElement>('.memory-parallax-wrap');
        const floatCards = gsap.utils.toArray<HTMLElement>('.memory-float-card');
        const mobileCards = gsap.utils.toArray<HTMLElement>('.memory-mobile-float');

        // 1. Scroll-driven vertical parallax & depth scale
        scrollWraps.forEach((wrap, idx) => {
          const depth = FLOATING_PHOTOS[idx]?.depth ?? 1;
          gsap.fromTo(
            wrap,
            { y: 42 * depth, opacity: 0.78 },
            {
              y: -36 * depth,
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top 92%',
                end: 'bottom 10%',
                scrub: 0.85,
              },
            }
          );
        });

        // 2. Continuous asynchronous elliptical orbits (independent X, Y & rotation/scale cycles)
        floatCards.forEach((card, idx) => {
          const spec = FLOATING_PHOTOS[idx];
          if (!spec) return;

          gsap.fromTo(
            card,
            { x: -spec.orbitX * 0.5 },
            {
              x: spec.orbitX,
              duration: spec.durX,
              delay: spec.phaseDelay,
              repeat: -1,
              yoyo: true,
              ease: 'sine.inOut',
            }
          );

          gsap.fromTo(
            card,
            { y: -spec.orbitY * 0.45, rotation: spec.rotation - spec.swayRot * 0.5 },
            {
              y: spec.orbitY,
              rotation: spec.rotation + spec.swayRot,
              duration: spec.durY,
              delay: spec.phaseDelay * 0.6,
              repeat: -1,
              yoyo: true,
              ease: 'sine.inOut',
            }
          );
        });

        // Gentle automatic drift on mobile cards
        mobileCards.forEach((card, idx) => {
          gsap.to(card, {
            y: idx % 2 === 0 ? -7 : 7,
            rotation: idx % 2 === 0 ? 1.4 : -1.4,
            duration: 3.4 + idx * 0.45,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          });
        });

        // 3. Multi-layer pointer parallax (Foreground reacts faster/deeper than Background)
        const onMove = (e: PointerEvent) => {
          const rect = section.getBoundingClientRect();
          const relX = (e.clientX - rect.left) / rect.width - 0.5;
          const relY = (e.clientY - rect.top) / rect.height - 0.5;

          parallaxWraps.forEach((wrap, idx) => {
            const spec = FLOATING_PHOTOS[idx];
            const depth = spec?.depth ?? 1;
            gsap.to(wrap, {
              x: relX * 64 * depth,
              y: relY * 42 * depth,
              rotationY: relX * 16 * depth,
              rotationX: -relY * 14 * depth,
              transformPerspective: 1100,
              duration: spec?.layer === 'fg' ? 0.55 : spec?.layer === 'mid' ? 0.78 : 1.0,
              ease: 'power2.out',
              overwrite: 'auto',
            });
          });
        };

        const onLeave = () => {
          parallaxWraps.forEach((wrap) => {
            gsap.to(wrap, {
              x: 0,
              y: 0,
              rotationY: 0,
              rotationX: 0,
              duration: 1.05,
              ease: 'power3.out',
              overwrite: 'auto',
            });
          });
        };

        section.addEventListener('pointermove', onMove);
        section.addEventListener('pointerleave', onLeave);

        return () => {
          section.removeEventListener('pointermove', onMove);
          section.removeEventListener('pointerleave', onLeave);
        };
      });
    }, sectionRef);

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="memories-journey"
      className="relative min-h-[650px] overflow-hidden bg-[#071726] px-4 py-28 text-slate-100 sm:min-h-[780px] sm:px-6 lg:min-h-[840px]"
    >
      {/* Subtle Ambient Warm Light Blooms in Deep Navy Sky */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/4 top-1/4 h-72 w-72 rounded-full bg-amber-400/8 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1/4 right-1/4 h-80 w-80 rounded-full bg-sky-400/10 blur-[130px]"
      />

      {/* 3-Layer Floating Real Family Photographs (FG / MID / BG) */}
      <div className="scene-3d pointer-events-none absolute inset-0 hidden md:block">
        {FLOATING_PHOTOS.map((photo) => {
          const isSpotlight = spotlightId === photo.id;
          const layerZ = isSpotlight
            ? 'z-30'
            : photo.layer === 'fg'
              ? 'z-20'
              : photo.layer === 'mid'
                ? 'z-10'
                : 'z-0';
          const layerTone =
            photo.layer === 'bg' && !isSpotlight ? 'opacity-80 brightness-90' : 'opacity-100';

          return (
            <div
              key={photo.id}
              className={`memory-scroll-wrap absolute ${photo.posClass} ${photo.sizeClass} ${layerZ}`}
            >
              <div className="memory-parallax-wrap h-full w-full will-change-transform">
                <figure
                  onMouseEnter={() => {
                    setIsUserHovering(true);
                    setSpotlightId(photo.id);
                  }}
                  onMouseLeave={() => setIsUserHovering(false)}
                  onClick={() => setSpotlightId(photo.id)}
                  className={`memory-float-card pointer-events-auto group relative h-full w-full cursor-pointer overflow-hidden rounded-2xl border bg-slate-900/60 transition-[border-color,box-shadow,opacity,filter] duration-500 will-change-transform ${layerTone} ${
                    isSpotlight
                      ? 'scale-110 border-amber-300/80 shadow-[0_0_45px_rgba(251,191,36,0.34),0_26px_60px_-14px_rgba(0,0,0,0.9)]'
                      : 'border-white/15 shadow-[0_24px_60px_-14px_rgba(0,0,0,0.8)] hover:scale-110 hover:border-amber-200/70'
                  }`}
                >
                  <img
                    src={photo.src}
                    alt={t(`memoriesJourney.moments.${photo.momentKey}.title`)}
                    loading="lazy"
                    className={`h-full w-full object-cover transition-transform duration-700 ${
                      isSpotlight ? 'scale-105' : 'group-hover:scale-105'
                    }`}
                  />
                  <figcaption
                    className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/92 via-slate-950/60 to-transparent px-2.5 pb-2 pt-6 transition-opacity duration-500 ${
                      isSpotlight ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    <div className="text-[10px] font-bold text-amber-300">
                      {t(`memoriesJourney.moments.${photo.momentKey}.date`)}
                    </div>
                    <div className="truncate text-[11px] font-semibold text-white">
                      {t(`memoriesJourney.moments.${photo.momentKey}.title`)}
                    </div>
                  </figcaption>
                </figure>
              </div>
            </div>
          );
        })}
      </div>

      {/* Centered Editorial Serif Typography (Clear Safe Zone) */}
      <div className="relative z-20 mx-auto flex min-h-[420px] max-w-2xl flex-col items-center justify-center rounded-3xl px-4 text-center sm:min-h-[540px]">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-amber-300/90">
          {t('memoriesJourney.eyebrow')}
        </p>
        <h2 className="font-display mt-4 text-4xl font-normal leading-[1.15] tracking-tight text-slate-100 sm:text-6xl">
          {t('memoriesJourney.title')}
        </h2>
        <p className="mt-5 max-w-xl text-sm leading-relaxed text-slate-300/90 sm:text-base">
          {t('memoriesJourney.subtitle')}
        </p>
      </div>

      {/* Mobile Animated Photo Grid */}
      <div className="relative z-20 mt-8 grid grid-cols-2 gap-3 md:hidden">
        {FLOATING_PHOTOS.slice(0, 4).map((photo) => (
          <figure
            key={photo.id}
            className="memory-mobile-float relative overflow-hidden rounded-2xl border border-white/15 bg-slate-900/70 shadow-xl will-change-transform"
          >
            <img
              src={photo.src}
              alt={t(`memoriesJourney.moments.${photo.momentKey}.title`)}
              loading="lazy"
              className="h-36 w-full object-cover"
            />
            <figcaption className="p-2.5">
              <div className="text-[10px] font-bold text-amber-300">
                {t(`memoriesJourney.moments.${photo.momentKey}.date`)}
              </div>
              <div className="text-xs font-semibold text-white">
                {t(`memoriesJourney.moments.${photo.momentKey}.title`)}
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
};
