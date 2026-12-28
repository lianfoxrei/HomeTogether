import React, { useLayoutEffect, useRef } from 'react';
import { GitBranch, Heart, Lock, ShieldCheck, Users, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Flip, gsap } from '../lib/gsap';
import { formatLocaleCurrency } from '../i18n';
import { HouseFloorId } from './House3DStage';

interface WorkspacePreviewProps {
  activeTab: HouseFloorId;
  onTabChange: (tab: HouseFloorId) => void;
}

export const WorkspacePreview: React.FC<WorkspacePreviewProps> = ({
  activeTab,
  onTabChange,
}) => {
  const { t, i18n } = useTranslation();
  const sectionRef = useRef<HTMLElement>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);

  const handleTabSelect = (next: HouseFloorId) => {
    if (next === activeTab) return;
    if (sectionRef.current) {
      const targets = sectionRef.current.querySelectorAll('.preview-tab-indicator');
      if (targets.length > 0) {
        flipStateRef.current = Flip.getState(targets);
      }
    }
    onTabChange(next);
  };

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
        gsap.from('.preview-panel-content', {
          y: 12,
          opacity: 0,
          duration: 0.38,
          ease: 'power2.out',
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [activeTab]);

  const tabs: Array<{ id: HouseFloorId; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'finance', icon: Wallet },
    { id: 'memories', icon: Heart },
    { id: 'genealogy', icon: GitBranch },
  ];

  return (
    <section ref={sectionRef} id="preview" className="reveal-section px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--accent-primary)]">
              {t('preview.eyebrow')}
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
              {t('preview.title')}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
              {t('preview.subtitle')}
            </p>
          </div>

          <div className="glass-panel-subtle inline-flex flex-wrap gap-1.5 rounded-2xl p-1.5">
            {tabs.map(({ id, icon: Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleTabSelect(id)}
                  className={`relative inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'text-white dark:text-slate-950'
                      : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  {active && (
                    <span
                      data-flip-id="preview-tab-indicator"
                      className="preview-tab-indicator absolute inset-0 rounded-xl bg-[var(--accent-primary)] shadow-sm"
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{t(`preview.tabs.${id}`)}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="reveal-card glass-panel-strong mt-8 overflow-hidden rounded-3xl p-6 sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--glass-border)] pb-4">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-primary)]" />
              <span className="text-sm font-bold text-[var(--ink-primary)]">
                {t(`preview.panels.${activeTab}.header`)}
              </span>
            </div>
            <span className="rounded-full bg-[var(--accent-warm-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--accent-warm)]">
              {t('preview.sampleBadge')}
            </span>
          </div>

          <div className="preview-panel-content">
          {activeTab === 'finance' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="grid gap-4 sm:grid-cols-3 lg:col-span-8">
                <div className="glass-panel-subtle rounded-2xl p-4">
                  <div className="text-xs text-[var(--ink-muted)]">
                    {t('modules.finance.previewIncome')}
                  </div>
                  <div className="mt-1.5 text-xl font-extrabold text-[var(--accent-primary)]">
                    {formatLocaleCurrency(42000000, i18n.language)}
                  </div>
                  <div className="mt-1 text-[11px] text-[var(--ink-secondary)]">decimal(15,2)</div>
                </div>
                <div className="glass-panel-subtle rounded-2xl p-4">
                  <div className="text-xs text-[var(--ink-muted)]">
                    {t('modules.finance.previewExpense')}
                  </div>
                  <div className="mt-1.5 text-xl font-extrabold text-[var(--accent-warm)]">
                    {formatLocaleCurrency(17500000, i18n.language)}
                  </div>
                  <div className="mt-1 text-[11px] text-[var(--ink-secondary)]">
                    {t('preview.panels.finance.budgetOk')}
                  </div>
                </div>
                <div className="glass-panel-subtle rounded-2xl p-4">
                  <div className="text-xs text-[var(--ink-muted)]">
                    {t('modules.finance.previewGoal')}
                  </div>
                  <div className="mt-1.5 text-xl font-extrabold text-[var(--ink-primary)]">
                    68%
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--ink-primary)]/10">
                    <div className="h-full w-[68%] rounded-full bg-[var(--accent-primary)]" />
                  </div>
                </div>
              </div>
              <div className="glass-panel-subtle rounded-2xl p-5 lg:col-span-4">
                <div className="text-xs font-bold text-[var(--ink-primary)]">
                  {t('preview.panels.finance.ruleTitle')}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {t('preview.panels.finance.ruleDesc')}
                </p>
              </div>
            </div>
          )}

          {activeTab === 'memories' && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {(['private', 'family', 'genealogy', 'custom'] as const).map((scope) => (
                <div
                  key={scope}
                  className="glass-panel-subtle flex flex-col justify-between rounded-2xl p-5"
                >
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-teal-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent-primary)]">
                      <Lock className="h-3 w-3" />
                      {t(`modules.memories.scopes.${scope}.code`)}
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {t(`modules.memories.scopes.${scope}.desc`)}
                    </p>
                  </div>
                  <div className="mt-4 border-t border-[var(--glass-border)] pt-3 text-[11px] font-medium text-[var(--ink-muted)]">
                    {t('preview.panels.memories.signedUrlNote')}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'genealogy' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="glass-panel-subtle rounded-2xl p-5 lg:col-span-7">
                <div className="flex items-center justify-between text-xs font-bold text-[var(--ink-primary)]">
                  <span className="inline-flex items-center gap-2">
                    <Users className="h-4 w-4 text-[var(--accent-primary)]" />
                    {t('hero.stage.genealogyTitle')}
                  </span>
                  <span className="text-[var(--ink-muted)]">{t('hero.stage.linkedFamilies')}</span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/60 p-3 text-center">
                    <div className="text-xs font-bold text-[var(--accent-primary)]">Family A</div>
                    <div className="mt-1 text-[11px] text-[var(--ink-muted)]">1 ADMIN · 1 Ballot</div>
                  </div>
                  <div className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/60 p-3 text-center">
                    <div className="text-xs font-bold text-[var(--accent-warm)]">Family B</div>
                    <div className="mt-1 text-[11px] text-[var(--ink-muted)]">1 ADMIN · 1 Ballot</div>
                  </div>
                  <div className="rounded-xl border border-[var(--glass-border)] bg-[var(--bg-canvas)]/60 p-3 text-center">
                    <div className="text-xs font-bold text-[var(--accent-primary)]">Family C</div>
                    <div className="mt-1 text-[11px] text-[var(--ink-muted)]">1 ADMIN · 1 Ballot</div>
                  </div>
                </div>
              </div>
              <div className="glass-panel-subtle flex flex-col justify-between rounded-2xl p-5 lg:col-span-5">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary)]">
                    <ShieldCheck className="h-4 w-4" />
                    {t('preview.panels.genealogy.ruleTitle')}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {t('preview.panels.genealogy.ruleDesc')}
                  </p>
                </div>
                <div className="mt-4 rounded-xl bg-[var(--accent-teal-soft)] px-3 py-2 font-mono text-[11px] text-[var(--accent-primary)]">
                  ceil(2N/3) · YES &gt; NO · 100% Unanimity
                </div>
              </div>
            </div>
          )}
          </div>
        </div>
      </div>
    </section>
  );
};
