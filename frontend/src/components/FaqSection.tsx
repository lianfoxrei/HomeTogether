import React, { useState } from 'react';
import { ChevronDown, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export const FaqSection: React.FC = () => {
  const { t } = useTranslation();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const items = t('faq.items', {
    returnObjects: true,
  }) as Array<{ q: string; a: string }>;

  return (
    <section id="faq" className="reveal-section px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--accent-primary)]">
            {t('faq.eyebrow')}
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
            {t('faq.title')}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--ink-secondary)]">
            {t('faq.subtitle')}
          </p>
        </div>

        <div className="mt-8 space-y-3">
          {items.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div
                key={item.q}
                className="reveal-card glass-panel overflow-hidden rounded-2xl"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
                >
                  <span className="text-sm font-bold text-[var(--ink-primary)] sm:text-base">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--accent-primary)] transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-[var(--glass-border)] px-5 py-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="reveal-card glass-panel-subtle mt-6 flex items-start gap-3 rounded-2xl p-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" />
          <span>{t('faq.commitment')}</span>
        </div>
      </div>
    </section>
  );
};
