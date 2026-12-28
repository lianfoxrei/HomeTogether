import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface GlassDatePickerProps {
  value: string; // 'YYYY-MM-DD' or 'YYYY-MM-DDTHH:mm'
  onChange: (value: string) => void;
  mode?: 'date' | 'datetime';
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  allowClear?: boolean;
}

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function parseValue(value: string): { year: number; month: number; day: number; hour: string; minute: string } | null {
  if (!value) return null;
  const [datePart, timePart] = value.split('T');
  const parts = datePart?.split('-').map(Number);
  if (!parts || parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const [h = '09', m = '00'] = (timePart || '09:00').split(':');
  return {
    year: parts[0],
    month: parts[1] - 1,
    day: parts[2],
    hour: pad2(Number(h) || 0),
    minute: pad2(Number(m) || 0),
  };
}

function formatOut(year: number, month: number, day: number, mode: 'date' | 'datetime', hour: string, minute: string) {
  const base = `${year}-${pad2(month + 1)}-${pad2(day)}`;
  return mode === 'datetime' ? `${base}T${hour}:${minute}` : base;
}

export const GlassDatePicker: React.FC<GlassDatePickerProps> = ({
  value,
  onChange,
  mode = 'date',
  placeholder,
  disabled = false,
  className = '',
  allowClear = true,
}) => {
  const { i18n, t } = useTranslation();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const parsed = useMemo(() => parseValue(value), [value]);
  const today = useMemo(() => new Date(), []);

  const [viewYear, setViewYear] = useState(() => parsed?.year ?? today.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => parsed?.month ?? today.getMonth());
  const [hour, setHour] = useState(() => parsed?.hour ?? '09');
  const [minute, setMinute] = useState(() => parsed?.minute ?? '00');

  useEffect(() => {
    if (parsed) {
      setViewYear(parsed.year);
      setViewMonth(parsed.month);
      setHour(parsed.hour);
      setMinute(parsed.minute);
    }
  }, [parsed]);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const monthLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(i18n.language, { month: 'long', year: 'numeric' }).format(
        new Date(viewYear, viewMonth, 1)
      );
    } catch {
      return `${viewMonth + 1}/${viewYear}`;
    }
  }, [i18n.language, viewMonth, viewYear]);

  const weekdays = useMemo(() => {
    // Monday-first week labels (2024-01-01 is a Monday)
    return Array.from({ length: 7 }, (_, i) => {
      try {
        return new Intl.DateTimeFormat(i18n.language, { weekday: 'narrow' }).format(
          new Date(2024, 0, 1 + i)
        );
      } catch {
        return ['M', 'T', 'W', 'T', 'F', 'S', 'S'][i];
      }
    });
  }, [i18n.language]);

  const days = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const startOffset = (first.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null }> = [];
    for (let i = 0; i < startOffset; i++) cells.push({ day: null });
    for (let d = 1; d <= daysInMonth; d++) cells.push({ day: d });
    return cells;
  }, [viewYear, viewMonth]);

  const displayText = useMemo(() => {
    if (!parsed) return '';
    try {
      const dt = new Date(
        parsed.year,
        parsed.month,
        parsed.day,
        Number(parsed.hour),
        Number(parsed.minute)
      );
      return new Intl.DateTimeFormat(
        i18n.language,
        mode === 'datetime'
          ? { dateStyle: 'medium', timeStyle: 'short' }
          : { dateStyle: 'medium' }
      ).format(dt);
    } catch {
      return value;
    }
  }, [parsed, i18n.language, mode, value]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const selectDay = (d: number) => {
    onChange(formatOut(viewYear, viewMonth, d, mode, hour, minute));
    if (mode === 'date') setOpen(false);
  };

  const handleTimeChange = (nextHour: string, nextMinute: string) => {
    setHour(nextHour);
    setMinute(nextMinute);
    if (parsed) {
      onChange(formatOut(parsed.year, parsed.month, parsed.day, 'datetime', nextHour, nextMinute));
    } else {
      onChange(
        formatOut(today.getFullYear(), today.getMonth(), today.getDate(), 'datetime', nextHour, nextMinute)
      );
    }
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className="app-glass-input flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-800 disabled:cursor-not-allowed disabled:opacity-55 dark:text-slate-100"
      >
        <span className="flex min-w-0 items-center gap-2">
          <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-indigo-500 dark:text-indigo-300" />
          <span className={`truncate ${displayText ? '' : 'text-slate-400 dark:text-slate-500'}`}>
            {displayText || placeholder || 'YYYY-MM-DD'}
          </span>
        </span>
        {allowClear && value && (
          <span
            role="button"
            tabIndex={0}
            aria-label={t('common.cancel')}
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.stopPropagation();
                onChange('');
              }
            }}
            className="rounded-full p-0.5 text-slate-400 hover:bg-slate-900/10 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-3 w-3" />
          </span>
        )}
      </button>

      {open && (
        <div className="app-glass-popover absolute top-full left-0 z-50 mt-2 w-72 rounded-3xl p-4">
          {/* Month Header */}
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={goPrevMonth}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-900/[0.06] dark:text-slate-300 dark:hover:bg-white/10"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-bold capitalize text-slate-900 dark:text-white">
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={goNextMonth}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-900/[0.06] dark:text-slate-300 dark:hover:bg-white/10"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="mb-1.5 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400">
            {weekdays.map((w, idx) => (
              <span key={idx}>{w}</span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((cell, idx) => {
              if (!cell.day) return <span key={idx} className="h-8" />;
              const isSelected =
                parsed?.year === viewYear &&
                parsed?.month === viewMonth &&
                parsed?.day === cell.day;
              const isToday =
                today.getFullYear() === viewYear &&
                today.getMonth() === viewMonth &&
                today.getDate() === cell.day;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => selectDay(cell.day!)}
                  className={`flex h-8 w-full cursor-pointer items-center justify-center rounded-xl text-xs font-medium tabular-nums transition ${
                    isSelected
                      ? 'bg-indigo-600 font-bold text-white shadow-sm shadow-indigo-600/30 dark:bg-indigo-500'
                      : isToday
                        ? 'border border-indigo-500/40 bg-indigo-500/10 font-semibold text-indigo-700 dark:text-indigo-200'
                        : 'text-slate-700 hover:bg-slate-900/[0.06] dark:text-slate-200 dark:hover:bg-white/10'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          {/* Optional Time Picker */}
          {mode === 'datetime' && (
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-900/[0.08] pt-3 dark:border-white/[0.08]">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                <Clock className="h-3.5 w-3.5" />
                {hour}:{minute}
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={hour}
                  onChange={(e) => {
                    const v = Math.max(0, Math.min(23, Number(e.target.value) || 0));
                    handleTimeChange(pad2(v), minute);
                  }}
                  className="app-glass-input w-12 rounded-xl px-2 py-1 text-center text-xs font-semibold tabular-nums dark:text-white"
                />
                <span className="text-xs font-bold text-slate-400">:</span>
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={minute}
                  onChange={(e) => {
                    const v = Math.max(0, Math.min(59, Number(e.target.value) || 0));
                    handleTimeChange(hour, pad2(v));
                  }}
                  className="app-glass-input w-12 rounded-xl px-2 py-1 text-center text-xs font-semibold tabular-nums dark:text-white"
                />
              </div>
            </div>
          )}

          {/* Footer quick actions */}
          <div className="mt-3 flex items-center justify-between border-t border-slate-900/[0.08] pt-2.5 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => {
                setViewYear(today.getFullYear());
                setViewMonth(today.getMonth());
                onChange(
                  formatOut(today.getFullYear(), today.getMonth(), today.getDate(), mode, hour, minute)
                );
                if (mode === 'date') setOpen(false);
              }}
              className="rounded-xl px-2.5 py-1 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-500/10 dark:text-indigo-300"
            >
              {t('common.today', 'Hôm nay')}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-xl bg-indigo-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-indigo-700 dark:bg-indigo-500"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
