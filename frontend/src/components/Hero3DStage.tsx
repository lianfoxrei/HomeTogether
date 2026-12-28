import React, { useRef } from 'react';
import { GitBranch, Lock, ShieldCheck, Users, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { gsap, useGSAP } from '../lib/gsap';
import { formatLocaleCurrency } from '../i18n';

export const Hero3DStage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useGSAP(
    (_, contextSafe) => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const stage = stageRef.current;
        const card = cardRef.current;
        if (!stage || !card) return;

        const rotateXTo = gsap.quickTo(card, 'rotationX', { duration: 0.6, ease: 'power3.out' });
        const rotateYTo = gsap.quickTo(card, 'rotationY', { duration: 0.6, ease: 'power3.out' });

        // Gentle idle float on satellite cards
        gsap.to('.hero-float-a', {
          y: -10,
          duration: 3.4,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
        gsap.to('.hero-float-b', {
          y: 10,
          duration: 4.1,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });

        const handlePointerMove = contextSafe!((e: PointerEvent) => {
          const rect = stage.getBoundingClientRect();
          const relX = (e.clientX - rect.left) / rect.width - 0.5;
          const relY = (e.clientY - rect.top) / rect.height - 0.5;
          rotateYTo(relX * 16);
          rotateXTo(-relY * 14);
        });

        const handlePointerLeave = contextSafe!(() => {
          rotateXTo(0);
          rotateYTo(0);
        });

        stage.addEventListener('pointermove', handlePointerMove);
        stage.addEventListener('pointerleave', handlePointerLeave);

        return () => {
          stage.removeEventListener('pointermove', handlePointerMove);
          stage.removeEventListener('pointerleave', handlePointerLeave);
        };
      });

      return () => mm.revert();
    },
    { scope: stageRef }
  );

  return (
    <div ref={stageRef} className="scene-3d relative mx-auto w-full max-w-xl py-6">
      <div
        ref={cardRef}
        className="preserve-3d relative rounded-3xl will-change-transform"
      >
        {/* Main Liquid Glass 3D Constellation Card */}
        <div className="glass-panel-strong rounded-3xl p-6 sm:p-7">
          <div className="mb-5 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-teal-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--accent-primary)]">
              <GitBranch className="h-3.5 w-3.5" />
              {t('hero.stage.previewBadge')}
            </span>
            <span className="text-xs font-medium text-[var(--ink-muted)]">
              {t('hero.stage.linkedFamilies')}
            </span>
          </div>

          <h3 className="text-lg font-bold text-[var(--ink-primary)]">
            {t('hero.stage.genealogyTitle')}
          </h3>

          {/* Interactive Generational Tree Visual */}
          <div className="depth-layer-1 mt-5 rounded-2xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/55 p-4">
            <div className="flex flex-col items-center gap-3">
              {/* Gen 1 */}
              <div className="glass-panel-subtle flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-[var(--ink-primary)]">
                <Users className="h-3.5 w-3.5 text-[var(--accent-warm)]" />
                {t('hero.stage.gen1')}
              </div>

              <div className="h-4 w-px bg-[var(--accent-primary)]/40" />

              {/* Gen 2: 2 Family Blocks */}
              <div className="grid w-full grid-cols-2 gap-3">
                <div className="glass-panel rounded-xl p-3 text-center">
                  <div className="text-xs font-semibold text-[var(--accent-primary)]">
                    {t('hero.stage.gen2a')}
                  </div>
                  <div className="mt-1 text-[11px] text-[var(--ink-muted)]">
                    ADMIN · 1 Ballot
                  </div>
                </div>
                <div className="glass-panel rounded-xl p-3 text-center">
                  <div className="text-xs font-semibold text-[var(--accent-warm)]">
                    {t('hero.stage.gen2b')}
                  </div>
                  <div className="mt-1 text-[11px] text-[var(--ink-muted)]">
                    ADMIN · 1 Ballot
                  </div>
                </div>
              </div>

              <div className="h-4 w-px bg-[var(--accent-primary)]/40" />

              {/* Gen 3 */}
              <div className="glass-panel-subtle rounded-xl px-4 py-2 text-xs font-medium text-[var(--ink-secondary)]">
                {t('hero.stage.gen3')} · EDITOR (18+) / VIEWER (&lt;18)
              </div>
            </div>
          </div>

          {/* Bottom Governance Status */}
          <div className="depth-layer-2 mt-4 rounded-2xl border border-[var(--glass-border)] bg-[var(--accent-teal-soft)] p-3.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)]">
                <ShieldCheck className="h-4 w-4" />
                {t('hero.stage.voteCardTitle')}
              </span>
              <span className="rounded-full bg-[var(--glass-bg-strong)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink-primary)]">
                2 / 3 YES
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              {t('hero.stage.voteRule')}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
              {t('hero.stage.voteStatus')}
            </p>
          </div>
        </div>

        {/* Floating Satellite Card A: Finance (Depth Layer 3) */}
        <div className="hero-float-a depth-layer-3 glass-panel-strong mt-4 rounded-2xl p-4 sm:absolute sm:-left-8 sm:-bottom-8 sm:mt-0 sm:w-64">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-warm)]">
            <Wallet className="h-4 w-4" />
            {t('hero.stage.financeCardTitle')}
          </div>
          <div className="mt-1.5 text-lg font-extrabold tracking-tight text-[var(--ink-primary)]">
            {formatLocaleCurrency(24500000, i18n.language)}
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
            {t('hero.stage.financeNote')}
          </div>
        </div>

        {/* Floating Satellite Card B: Privacy (Depth Layer 3) */}
        <div className="hero-float-b depth-layer-3 glass-panel-strong mt-3 rounded-2xl p-3.5 sm:absolute sm:-right-6 sm:-top-7 sm:mt-0 sm:w-60">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-primary)]">
            <Lock className="h-3.5 w-3.5" />
            {t('hero.stage.privacyCardTitle')}
          </div>
          <div className="mt-1 text-[11px] font-medium tracking-wide text-[var(--ink-secondary)]">
            {t('hero.stage.privacyNote')}
          </div>
        </div>
      </div>
    </div>
  );
};
