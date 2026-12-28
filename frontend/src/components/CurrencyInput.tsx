import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

interface CurrencyInputProps {
  value: string;
  onChange: (rawDigits: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  suffix?: string;
}

/**
 * Locale-aware currency input: displays grouping separators per active language
 * (e.g. vi -> "1.000.000", en/ja/zh-CN -> "1,000,000") while emitting raw digits ("1000000").
 */
export const CurrencyInput: React.FC<CurrencyInputProps> = ({
  value,
  onChange,
  placeholder,
  required,
  disabled,
  className = '',
  suffix = '₫',
}) => {
  const { i18n } = useTranslation();

  const formatted = useMemo(() => {
    const digits = (value || '').replace(/[^\d]/g, '');
    if (!digits) return '';
    const num = Number(digits);
    if (Number.isNaN(num)) return digits;
    try {
      return new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 0 }).format(num);
    } catch {
      return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    }
  }, [value, i18n.language]);

  return (
    <div className={`relative ${className}`}>
      <input
        type="text"
        inputMode="numeric"
        required={required}
        disabled={disabled}
        placeholder={placeholder}
        value={formatted}
        onChange={(e) => {
          const raw = e.target.value.replace(/[^\d]/g, '');
          onChange(raw);
        }}
        className="app-glass-input w-full rounded-xl py-2.5 pr-8 pl-3.5 text-sm font-semibold tabular-nums dark:text-white"
      />
      {suffix && (
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-semibold text-slate-400">
          {suffix}
        </span>
      )}
    </div>
  );
};
