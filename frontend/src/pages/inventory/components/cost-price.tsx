import { useEffect, useState } from 'react';
import { CircleHelp, Gift, Lightbulb } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import type { MoneyString } from '../types';
import { formatMoney, moneyState } from '../utils';

/**
 * Displays a `costPrice` with three VISUALLY DISTINCT states:
 *   null    → "Chưa rõ giá"  (unknown — most legacy rows)
 *   "0.00"  → "Được tặng"    (gifted / sponsored)
 *   other   → formatted VND
 */
export function CostPriceDisplay({
  value,
  className,
}: {
  value: MoneyString | null | undefined;
  className?: string;
}) {
  const state = moneyState(value);

  if (state === 'unknown') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded-md border border-dashed border-muted-foreground/30 px-1.5 py-0.5 text-[11px] italic text-muted-foreground',
          className,
        )}
        title="Không biết giá vốn — KHÔNG phải 0đ"
      >
        <CircleHelp className="size-3" />
        Chưa rõ giá
      </span>
    );
  }

  if (state === 'gifted') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded-md bg-violet-500/10 px-1.5 py-0.5 text-[11px] font-medium text-violet-600 dark:text-violet-300',
          className,
        )}
        title="Giá vốn 0đ — hàng được tặng / tài trợ"
      >
        <Gift className="size-3" />
        Được tặng
      </span>
    );
  }

  return (
    <span
      className={cn(
        'font-mono text-xs font-semibold tabular-nums text-foreground',
        className,
      )}
    >
      {formatMoney(value as string)}
    </span>
  );
}

// ── Input ───────────────────────────────────────────────────────────────

export type CostPriceMode = 'unknown' | 'gifted' | 'priced';

export interface CostPriceValue {
  mode: CostPriceMode;
  /** Digits only, full đồng (e.g. "114000"). Only meaningful when mode = 'priced'. */
  amount: string;
}

export function costPriceValueFromApi(
  value: MoneyString | null | undefined,
): CostPriceValue {
  const state = moneyState(value);
  if (state === 'unknown') return { mode: 'unknown', amount: '' };
  if (state === 'gifted') return { mode: 'gifted', amount: '' };
  // Strip a ".00" tail; keep integer đồng
  const intPart = String(value).split('.')[0];
  return { mode: 'priced', amount: intPart };
}

/** Convert to the request body value: `null` | `0` | integer đồng. */
export function costPriceToDto(v: CostPriceValue): number | null {
  if (v.mode === 'unknown') return null;
  if (v.mode === 'gifted') return 0;
  const n = Number(v.amount);
  return Number.isFinite(n) ? n : null;
}

const MODES: { value: CostPriceMode; label: string }[] = [
  { value: 'priced', label: 'Có giá' },
  { value: 'unknown', label: 'Chưa biết giá' },
  { value: 'gifted', label: 'Được tặng (0đ)' },
];

const VND = new Intl.NumberFormat('vi-VN');

/**
 * Explicit tri-state money input. No "114 → 114.000" magic: the API is in
 * đồng, so the user types the full amount. If they type a suspiciously small
 * number we SUGGEST ×1000, but never apply it silently.
 */
export function CostPriceInput({
  id,
  value,
  onChange,
  error,
  disabled,
}: {
  id?: string;
  value: CostPriceValue;
  onChange: (v: CostPriceValue) => void;
  error?: string;
  disabled?: boolean;
}) {
  const [text, setText] = useState(value.amount);
  useEffect(() => setText(value.amount), [value.amount]);

  const num = Number(text || '0');
  const looksShortened = value.mode === 'priced' && num > 0 && num < 1000;

  return (
    <div className="space-y-2">
      <div
        role="radiogroup"
        aria-label="Trạng thái giá vốn"
        className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5"
      >
        {MODES.map((m) => (
          <button
            key={m.value}
            type="button"
            role="radio"
            aria-checked={value.mode === m.value}
            disabled={disabled}
            onClick={() => onChange({ ...value, mode: m.value })}
            className={cn(
              'rounded-md px-2.5 py-1 text-[11px] font-medium transition-all',
              value.mode === m.value
                ? 'bg-background text-foreground shadow-xs ring-1 ring-border'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {m.label}
          </button>
        ))}
      </div>

      {value.mode === 'priced' && (
        <div className="space-y-1">
          <div className="relative">
            <Input
              id={id}
              inputMode="numeric"
              autoComplete="off"
              placeholder="VD: 114000"
              disabled={disabled}
              value={text}
              aria-invalid={!!error || undefined}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '');
                setText(digits);
                onChange({ mode: 'priced', amount: digits });
              }}
              className="pr-10 font-mono text-xs tabular-nums"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
              ₫
            </span>
          </div>
          {text && !looksShortened && (
            <p className="px-1 text-[11px] text-muted-foreground">
              = <strong className="font-mono">{VND.format(num)} ₫</strong>
            </p>
          )}
          {looksShortened && (
            <div className="flex flex-wrap items-center gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-1.5 text-[11px] text-amber-800 dark:text-amber-200">
              <Lightbulb className="size-3.5 shrink-0" />
              <span>
                Bạn đang nhập <strong>{VND.format(num)} ₫</strong>. Sheet cũ
                ghi tắt nghìn đồng — có phải ý bạn là{' '}
                <strong>{VND.format(num * 1000)} ₫</strong>?
              </span>
              <button
                type="button"
                className="ml-auto rounded bg-amber-500/20 px-2 py-0.5 font-semibold hover:bg-amber-500/30"
                onClick={() => {
                  const fixed = String(num * 1000);
                  setText(fixed);
                  onChange({ mode: 'priced', amount: fixed });
                }}
              >
                Đổi thành {VND.format(num * 1000)}
              </button>
            </div>
          )}
        </div>
      )}

      {value.mode === 'unknown' && (
        <p className="px-1 text-[11px] text-muted-foreground">
          Lưu <code>null</code> — báo cáo chi phí sẽ tính là{' '}
          <em>chưa rõ</em>, không phải 0đ.
        </p>
      )}
      {value.mode === 'gifted' && (
        <p className="px-1 text-[11px] text-muted-foreground">
          Lưu <code>0</code> — hàng được tặng / tài trợ, giá vốn thật sự bằng
          0.
        </p>
      )}

      {error && <p className="text-[11px] text-destructive">{error}</p>}
    </div>
  );
}
