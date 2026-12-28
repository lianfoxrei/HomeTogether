import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bot, RotateCcw, Send, Sparkles, User as UserIcon, X } from 'lucide-react';
import { aiAssistantApi } from '../services/heritageApi';

interface AiAssistantWidgetProps {
  authenticated: boolean;
  activeFamilyId?: number | null;
  activeFamilyName?: string | null;
}

interface ChatMsg {
  id: number;
  role: 'assistant' | 'user';
  text: string;
}

/**
 * Clean Markdown renderer for AI replies:
 * - Converts **bold**, *italic*, `code`, bullet/numbered lists, and ### headings into crisp React nodes
 * - Never leaks raw `**` or `###` markdown tokens to the user.
 */
const renderInline = (text: string): React.ReactNode[] => {
  const nodes: React.ReactNode[] = [];
  const regex = /(\*\*([^*]+)\*\*|`([^`]+)`|\*([^*]+)\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    if (match[2] !== undefined) {
      nodes.push(
        <strong key={key++} className="font-semibold text-slate-900 dark:text-white">
          {match[2]}
        </strong>
      );
    } else if (match[3] !== undefined) {
      nodes.push(
        <code key={key++} className="rounded-md bg-emerald-500/12 px-1.5 py-0.5 font-mono text-[11px] text-emerald-800 dark:text-emerald-200">
          {match[3]}
        </code>
      );
    } else if (match[4] !== undefined) {
      nodes.push(
        <em key={key++} className="italic">
          {match[4]}
        </em>
      );
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  // Strip any stray unmatched ** tokens just in case
  return nodes.map((n, i) => (typeof n === 'string' ? <React.Fragment key={`s-${i}`}>{n.replace(/\*\*/g, '')}</React.Fragment> : n));
};

const FormattedAiMessage: React.FC<{ text: string }> = ({ text }) => {
  const lines = text.split(/\r?\n/);
  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;

        // Headings (### / ## / #)
        const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
        if (headingMatch) {
          return (
            <p key={idx} className="pt-0.5 text-[12px] font-bold text-emerald-800 dark:text-emerald-300">
              {renderInline(headingMatch[1])}
            </p>
          );
        }

        // Bullet items (-, *, •)
        const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-0.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
              <span className="flex-1">{renderInline(bulletMatch[1])}</span>
            </div>
          );
        }

        // Numbered items (1. ...)
        const numMatch = line.match(/^(\d+\.)\s+(.+)$/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-0.5">
              <span className="shrink-0 font-bold text-emerald-700 dark:text-emerald-300">{numMatch[1]}</span>
              <span className="flex-1">{renderInline(numMatch[2])}</span>
            </div>
          );
        }

        return <p key={idx}>{renderInline(line)}</p>;
      })}
    </div>
  );
};

export const AiAssistantWidget: React.FC<AiAssistantWidgetProps> = ({
  authenticated,
  activeFamilyId,
  activeFamilyName,
}) => {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const listRef = useRef<HTMLDivElement | null>(null);

  const buildWelcomeState = () => {
    const welcome = authenticated
      ? activeFamilyName
        ? t('ai.welcomeAuthScoped', { family: activeFamilyName })
        : t('ai.welcomeAuthNoFamily')
      : t('ai.welcomeGuest');
    setMessages([{ id: Date.now(), role: 'assistant', text: welcome }]);
    setSuggestions(
      authenticated
        ? [t('ai.suggestFinance'), t('ai.suggestLife'), t('ai.suggestHeritage')]
        : [t('ai.suggestAbout'), t('ai.suggestRegister'), t('ai.suggestForgot')]
    );
  };

  useEffect(() => {
    buildWelcomeState();
  }, [authenticated, activeFamilyId, activeFamilyName, i18n.language, t]);

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [messages, busy, open]);

  const sendMessage = async (text: string) => {
    const clean = text.trim();
    if (!clean || busy) return;
    setInput('');
    setMessages((prev) => [...prev, { id: Date.now(), role: 'user', text: clean }]);
    setBusy(true);
    try {
      const res = await aiAssistantApi.chat({
        message: clean,
        familyId: authenticated ? activeFamilyId ?? null : null,
        lang: i18n.language,
      });
      setMessages((prev) => [...prev, { id: Date.now() + 1, role: 'assistant', text: res.reply }]);
      if (res.suggestions && res.suggestions.length > 0) {
        setSuggestions(res.suggestions);
      }
    } catch {
      setMessages((prev) => [...prev, { id: Date.now() + 1, role: 'assistant', text: t('ai.errorFallback') }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed right-5 bottom-5 z-[70] flex flex-col items-end gap-3">
      {open && (
        <div className="app-glass-popover flex h-[min(78vh,540px)] w-[min(94vw,400px)] flex-col overflow-hidden rounded-3xl border border-emerald-500/20 shadow-2xl shadow-emerald-950/20 transition-all duration-200 dark:border-white/15">
          {/* Premium Glass Header */}
          <div className="relative overflow-hidden bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 px-4 py-3.5 text-white">
            <div className="pointer-events-none absolute -top-8 -right-8 h-24 w-24 rounded-full bg-white/15 blur-2xl" />
            <div className="relative flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30 backdrop-blur-md">
                  <Bot className="h-4.5 w-4.5" />
                  <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-emerald-700 bg-lime-300" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold tracking-tight">{t('ai.title')}</p>
                  <p className="truncate text-[10px] text-emerald-100/90">
                    {authenticated
                      ? activeFamilyName
                        ? t('ai.scopeFamilyBadge', { family: activeFamilyName })
                        : t('ai.readOnlyBadge')
                      : t('ai.guestBadge')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={buildWelcomeState}
                  title={t('ai.resetChat')}
                  className="cursor-pointer rounded-xl p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="cursor-pointer rounded-xl p-1.5 text-white/80 transition hover:bg-white/15 hover:text-white"
                  aria-label="Close AI Assistant"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Conversation Stream (includes inline suggestion cards) */}
          <div ref={listRef} className="glass-scrollbar flex-1 space-y-3 overflow-y-auto px-4 py-3.5">
            {messages.map((m) => (
              <div key={m.id} className={`flex items-end gap-2 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {m.role === 'assistant' && (
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                    <Sparkles className="h-3.5 w-3.5" />
                  </div>
                )}
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs ${
                    m.role === 'user'
                      ? 'rounded-br-md bg-gradient-to-br from-emerald-600 to-teal-600 text-white'
                      : 'rounded-bl-md border border-slate-200/75 bg-white/85 text-slate-700 dark:border-white/10 dark:bg-white/[0.06] dark:text-slate-200'
                  }`}
                >
                  {m.role === 'assistant' ? <FormattedAiMessage text={m.text} /> : <span>{m.text}</span>}
                </div>
                {m.role === 'user' && (
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900/10 text-slate-600 dark:bg-white/10 dark:text-slate-300">
                    <UserIcon className="h-3.5 w-3.5" />
                  </div>
                )}
              </div>
            ))}

            {/* Inline Quick Suggestions inside the conversation */}
            {!busy && suggestions.length > 0 && (
              <div className="flex flex-col items-start gap-1.5 pl-8 pt-1">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={busy}
                    onClick={() => void sendMessage(s)}
                    className="inline-flex max-w-[90%] cursor-pointer items-center gap-1.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.08] px-3.5 py-2 text-left text-xs font-medium text-emerald-800 shadow-2xs transition hover:border-emerald-500/60 hover:bg-emerald-500/15 disabled:opacity-45 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-200 dark:hover:bg-emerald-400/20"
                  >
                    <Sparkles className="h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-300" />
                    <span>{s}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Animated Thinking / Typing Indicator */}
            {busy && (
              <div className="flex items-end gap-2 justify-start">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                  <Sparkles className="h-3.5 w-3.5 animate-spin" style={{ animationDuration: '2.4s' }} />
                </div>
                <div className="flex items-center gap-2.5 rounded-2xl rounded-bl-md border border-emerald-500/25 bg-emerald-500/[0.08] px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-600 dark:bg-emerald-300" style={{ animationDelay: '0ms' }} />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-600 dark:bg-emerald-300" style={{ animationDelay: '150ms' }} />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-600 dark:bg-emerald-300" style={{ animationDelay: '300ms' }} />
                  </span>
                  <span className="animate-pulse font-medium">{t('ai.thinking')}</span>
                </div>
              </div>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-slate-200/70 bg-white/60 p-3 dark:border-white/10 dark:bg-slate-900/50"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={busy}
              placeholder={t('ai.inputPlaceholder')}
              className="app-glass-input flex-1 rounded-2xl px-3.5 py-2 text-xs disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/25 transition hover:scale-105 hover:from-emerald-500 hover:to-teal-500 disabled:scale-100 disabled:opacity-45"
              aria-label="Send"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Launcher Button with Subtle Glow */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="group relative flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 via-teal-600 to-emerald-700 text-white shadow-xl shadow-emerald-600/35 ring-2 ring-white/70 transition hover:scale-105 hover:shadow-2xl dark:ring-white/20"
        title={t('ai.title')}
        aria-label={t('ai.title')}
      >
        {!open && (
          <span className="pointer-events-none absolute inset-0 animate-ping rounded-full bg-emerald-400/30" style={{ animationDuration: '3s' }} />
        )}
        {open ? <X className="relative h-5 w-5" /> : <Sparkles className="relative h-6 w-6 transition-transform duration-300 group-hover:rotate-12" />}
      </button>
    </div>
  );
};
