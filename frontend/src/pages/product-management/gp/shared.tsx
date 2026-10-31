import { useEffect, useState } from 'react';
import { CircleHelp, Gift, ShieldCheck, Sparkles, Tag } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import type { MoneyString } from '@/pages/inventory/types';
import { formatMoney, moneyState } from '@/pages/inventory/utils';
import type { GptSlot, GptSlotKind } from './types';

// ── Slot kind ───────────────────────────────────────────────────────────

export const SLOT_KIND: Record<
  GptSlotKind,
  { label: string; hint: string; className: string; icon: typeof Tag }
> = {
  sold: {
    label: 'Bán',
    hint: 'Khách trả tiền bình thường',
    className:
      'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    icon: Tag,
  },
  warranty: {
    label: 'Bảo hành',
    hint: 'Khách ĐÃ TRẢ TIỀN ở một chỗ khác — acc kia chết nên đổi sang đây',
    className:
      'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    icon: ShieldCheck,
  },
  gift: {
    label: 'Tặng',
    hint: 'Cho không / khuyến mãi — không ai trả tiền',
    className:
      'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300',
    icon: Gift,
  },
};

export function SlotKindBadge({ kind }: { kind: GptSlotKind }) {
  const meta = SLOT_KIND[kind] ?? SLOT_KIND.sold;
  const Icon = meta.icon;
  return (
    <span
      title={meta.hint}
      className={cn(
        'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold',
        meta.className,
      )}
    >
      <Icon className="size-3" />
      {meta.label}
    </span>
  );
}

export function CodexBadge() {
  return (
    <Badge
      variant="info"
      appearance="light"
      size="xs"
      className="gap-1 font-semibold"
      title="Loại này có Codex"
    >
      <Sparkles className="size-2.5" /> Codex
    </Badge>
  );
}

// ── Customer name ───────────────────────────────────────────────────────

/**
 * Current profile name wins. `customerName` (written at sale time) is only a
 * fallback for quick-typed / legacy slots — never read it when `customer` exists.
 */
export function slotCustomerName(slot: GptSlot): string | null {
  return slot.customer?.fullName ?? slot.customerName ?? null;
}

// ── Sold price display (null ≠ "0.00") ──────────────────────────────────

export function SoldPriceDisplay({
  value,
  kind,
}: {
  value: MoneyString | null | undefined;
  kind: GptSlotKind;
}) {
  const state = moneyState(value);
  if (state === 'unknown') {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-md border border-dashed border-muted-foreground/30 px-1.5 py-0.5 text-[11px] italic text-muted-foreground"
        title="Chưa chốt giá — KHÔNG phải 0đ"
      >
        <CircleHelp className="size-3" /> Chưa chốt giá
      </span>
    );
  }
  if (state === 'gifted') {
    // 0đ means opposite things depending on kind — say which.
    return kind === 'warranty' ? (
      <span
        className="text-[11px] font-medium text-amber-700 dark:text-amber-300"
        title="0đ ở đây vì khách đã trả ở chỗ gốc"
      >
        0 ₫ · đã trả ở chỗ gốc
      </span>
    ) : (
      <span className="text-[11px] font-medium text-violet-600 dark:text-violet-300">
        0 ₫ · miễn phí
      </span>
    );
  }
  return (
    <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
      {formatMoney(value as string)}
    </span>
  );
}

// ── Sale price input (tri-state: unset / priced) ────────────────────────

const VND = new Intl.NumberFormat('vi-VN');

/** `value`: '' = chưa chốt giá (null); digits = đồng. */
export function SalePriceInput({
  id,
  value,
  onChange,
  disabled,
  placeholder = 'VD: 129000',
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return (
    <div className="space-y-1">
      <div className="relative">
        <Input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          disabled={disabled}
          value={text}
          placeholder={placeholder}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, '');
            setText(digits);
            onChange(digits);
          }}
          className="h-9 pr-8 font-mono text-xs tabular-nums"
        />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
          ₫
        </span>
      </div>
      <p className="px-1 text-[11px] text-muted-foreground">
        {text === ''
          ? 'Để trống = chưa chốt giá (khác với 0đ).'
          : `= ${VND.format(Number(text))} ₫`}
      </p>
    </div>
  );
}

/** '' → null, digits → integer đồng. */
export const salePriceToDto = (v: string): number | null =>
  v === '' ? null : Number(v);

/** Decimal string from API → digits for the input ('' for null). */
export const salePriceFromApi = (v: MoneyString | null | undefined): string =>
  v === null || v === undefined || v === '' ? '' : String(v).split('.')[0];

// ── Slot usage bar ──────────────────────────────────────────────────────

export function SlotUsageBar({
  used,
  max,
  compact,
}: {
  used: number;
  max: number;
  compact?: boolean;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0;
  const full = max > 0 && used >= max;
  const over = used > max;
  return (
    <div className={cn('flex items-center gap-2', compact ? 'min-w-28' : 'min-w-40')}>
      <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            'absolute inset-y-0 left-0 rounded-full transition-all duration-500',
            over
              ? 'bg-destructive'
              : full
                ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                : 'bg-gradient-to-r from-primary to-violet-500',
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span
        className={cn(
          'shrink-0 font-mono text-xs font-semibold tabular-nums',
          full ? 'text-amber-600 dark:text-amber-400' : 'text-foreground',
        )}
      >
        {used}/{max}
      </span>
    </div>
  );
}
