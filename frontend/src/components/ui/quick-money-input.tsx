import React, { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';

export interface QuickMoneyInputProps {
  id?: string;
  value?: number | string;
  onChange?: (value: number | undefined) => void;
  onBlur?: () => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  error?: string;
  allowZero?: boolean;
  unit?: string;
  hideUnit?: boolean;
  showHelper?: boolean;
}

/**
 * Format a number as Vietnamese currency string (e.g. 700000 -> "700.000 ₫")
 */
function formatVndDisplay(amount: number): string {
  return `${amount.toLocaleString('vi-VN')} ₫`;
}

/**
 * Intelligent parser that converts user input (including short thousands like 700 -> 700,000)
 * into a full numeric VND amount.
 */
export function parseQuickMoney(raw: string | number | undefined | null): number | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw === 'number') {
    if (isNaN(raw)) return undefined;
    if (raw > 0 && raw < 10000) return Math.round(raw * 1000);
    return Math.round(raw);
  }

  const str = raw.trim().toLowerCase();
  if (str === '') return undefined;
  if (str === '0') return 0;

  // 1. Suffix 'k' (e.g., "700k", "86.5k")
  if (/^(\d+(?:[.,]\d+)?)\s*k$/i.test(str)) {
    const val = parseFloat(str.replace('k', '').replace(',', '.'));
    return isNaN(val) ? undefined : Math.round(val * 1000);
  }

  // 2. Suffix 'tr' or 'm' (e.g., "1.5tr", "2m")
  if (/^(\d+(?:[.,]\d+)?)\s*(?:tr|m)$/i.test(str)) {
    const val = parseFloat(str.replace(/tr|m/g, '').replace(',', '.'));
    return isNaN(val) ? undefined : Math.round(val * 1000000);
  }

  // 3. User typed a decimal with dot or comma like "86.5" or "1.5"
  if (/^\d+[.,]\d{1,2}$/.test(str)) {
    const val = parseFloat(str.replace(',', '.'));
    if (!isNaN(val) && val > 0 && val < 10000) {
      return Math.round(val * 1000);
    }
  }

  // 4. Strip all dots, commas, spaces and non-digit characters
  const digitsOnly = str.replace(/[^\d]/g, '');
  if (!digitsOnly) return undefined;

  const num = parseInt(digitsOnly, 10);
  if (isNaN(num)) return undefined;

  // If num < 10000 (and > 0), user typed the abbreviated thousand amount!
  // e.g. 700 -> 700,000; 86 -> 86,000; 100 -> 100,000; 1500 -> 1,500,000
  if (num > 0 && num < 10000) {
    return num * 1000;
  }

  return num;
}

export function QuickMoneyInput({
  id,
  value,
  onChange,
  onBlur,
  placeholder = 'VD: 200 (hoặc 200.000)',
  disabled = false,
  className = '',
  error,
  allowZero = true,
  unit = '₫',
  hideUnit = false,
  showHelper = true,
}: QuickMoneyInputProps) {
  // Local string in the input field
  const [text, setText] = useState<string>(() => {
    if (value === undefined || value === null || value === '') return '';
    const num = Number(value);
    if (isNaN(num)) return '';
    if (num === 0) return allowZero ? '0' : '';
    return num.toLocaleString('vi-VN');
  });

  const [isFocused, setIsFocused] = useState(false);

  // Sync from external value when NOT focused (e.g. form reset or initial data load)
  useEffect(() => {
    if (isFocused) return;
    if (value === undefined || value === null || value === '') {
      setText('');
      return;
    }
    const num = Number(value);
    if (isNaN(num)) {
      setText('');
      return;
    }
    if (num === 0) {
      setText(allowZero ? '0' : '');
      return;
    }
    setText(num.toLocaleString('vi-VN'));
  }, [value, isFocused, allowZero]);

  // Current parsed numeric value
  const parsedValue = parseQuickMoney(text);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setText(raw);
    const parsed = parseQuickMoney(raw);
    onChange?.(parsed);
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    e.target.select();
  };

  const handleBlur = () => {
    setIsFocused(false);
    const parsed = parseQuickMoney(text);
    if (parsed === undefined) {
      setText('');
      onChange?.(undefined);
    } else if (parsed === 0) {
      setText('0');
      onChange?.(0);
    } else {
      setText(parsed.toLocaleString('vi-VN'));
      onChange?.(parsed);
    }
    onBlur?.();
  };

  // Whether user typed a shortcut (e.g. "700" where text differs from full formatted amount)
  const isShortcut =
    parsedValue !== undefined &&
    parsedValue > 0 &&
    text.trim() !== '' &&
    text.trim() !== parsedValue.toLocaleString('vi-VN') &&
    text.trim() !== parsedValue.toString();

  const showCurrencySuffix = !hideUnit && Boolean(unit);

  return (
    <div className="space-y-1">
      <div className="relative">
        <Input
          id={id}
          type="text"
          inputMode="numeric"
          value={text}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          disabled={disabled}
          placeholder={placeholder}
          className={`${showCurrencySuffix ? 'pr-8' : ''} text-xs font-mono ${
            error ? 'border-destructive' : ''
          } ${className}`}
        />
        {showCurrencySuffix && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground pointer-events-none select-none">
            {unit}
          </span>
        )}
      </div>

      {/* Live Helper: Shows preview when user enters a shortcut like 700 */}
      {showHelper && isShortcut && parsedValue !== undefined && (
        <div className="flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium px-1 animate-in fade-in-50">
          <span>👉 Thành tiền:</span>
          <span className="font-mono font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
            {formatVndDisplay(parsedValue)}
          </span>
        </div>
      )}
    </div>
  );
}
