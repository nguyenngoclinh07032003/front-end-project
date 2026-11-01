import Decimal from 'decimal.js';
import { addDays, format } from 'date-fns';
import type { DateOnly, MoneyString } from './types';

// ── Money ───────────────────────────────────────────────────────────────
//
// `costPrice` is a decimal STRING in đồng.
//   null        → KHÔNG BIẾT GIÁ  (must look different from 0)
//   "0.00"      → ĐƯỢC TẶNG
//   "114000.00" → 114.000 ₫
//
// Never parseFloat() to add money — use Decimal (or let the backend sum).

export type MoneyState = 'unknown' | 'gifted' | 'priced';

export function moneyState(value: MoneyString | null | undefined): MoneyState {
  if (value === null || value === undefined || value === '') return 'unknown';
  try {
    return new Decimal(value).isZero() ? 'gifted' : 'priced';
  } catch {
    return 'unknown';
  }
}

const VND_INT = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });

/**
 * Format a decimal string for display. Uses Decimal to avoid float drift, and
 * only shows decimals if the value actually has a non-zero fractional part.
 */
export function formatMoney(value: MoneyString | Decimal): string {
  const d = value instanceof Decimal ? value : new Decimal(value);
  if (d.isInteger()) {
    // Safe: integer đồng amounts stay well below Number.MAX_SAFE_INTEGER
    return `${VND_INT.format(d.toNumber())} ₫`;
  }
  const [intPart, frac] = d.toFixed(2).split('.');
  return `${VND_INT.format(Number(intPart))},${frac} ₫`;
}

export interface MoneySummary {
  /** Sum of KNOWN prices only (gifted counts as 0). */
  total: Decimal;
  pricedCount: number;
  giftedCount: number;
  unknownCount: number;
}

/** Sum known costs; unknown prices are COUNTED separately, never treated as 0. */
export function summarizeMoney(
  values: (MoneyString | null | undefined)[],
): MoneySummary {
  let total = new Decimal(0);
  let pricedCount = 0;
  let giftedCount = 0;
  let unknownCount = 0;
  for (const v of values) {
    const s = moneyState(v);
    if (s === 'unknown') unknownCount++;
    else if (s === 'gifted') giftedCount++;
    else {
      pricedCount++;
      total = total.plus(v as string);
    }
  }
  return { total, pricedCount, giftedCount, unknownCount };
}

// ── Date-only (`YYYY-MM-DD`) ────────────────────────────────────────────
//
// `new Date("2026-10-01")` parses as UTC midnight → shows 30/09 in Vietnam.
// So date-only values are handled as strings, never through `new Date(str)`.

const DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})/;

/** `"2026-10-01"` → `"01/10/2026"` via string split, no Date object. */
export function formatDateOnly(value: DateOnly | null | undefined): string {
  if (!value) return '';
  const m = DATE_ONLY_RE.exec(value);
  if (!m) return value;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

/** Today in LOCAL time as `YYYY-MM-DD`. */
export function todayDateOnly(): DateOnly {
  return format(new Date(), 'yyyy-MM-dd');
}

/** Today (local) + n days as `YYYY-MM-DD`. */
export function dateOnlyFromToday(days: number): DateOnly {
  return format(addDays(new Date(), days), 'yyyy-MM-dd');
}

/**
 * Whole days from today (local) until a date-only value. Negative = past.
 * Builds both dates with the LOCAL constructor so no timezone shift occurs.
 */
export function daysUntil(value: DateOnly | null | undefined): number | null {
  if (!value) return null;
  const m = DATE_ONLY_RE.exec(value);
  if (!m) return null;
  const target = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

/** Full ISO timestamps (createdAt/updatedAt) — `new Date()` is correct here. */
export function formatTimestamp(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return format(d, 'dd/MM/yyyy HH:mm');
}

// ── Item code prefix ────────────────────────────────────────────────────
//
// The letter part of an item code must EQUAL the product code.
// `CC` (CAPCUT) ≠ `CCT` (CAPCUT TEAM) — take the whole leading letter run.

/** Leading run of letters: `"CCT032"` → `"CCT"`, `"GP396"` → `"GP"`. */
export function codeLetterPrefix(code: string): string {
  return /^[A-Za-z]+/.exec(code)?.[0] ?? '';
}

/**
 * Splits whatever the user typed/pasted into the suffix part, given the
 * product prefix. `("GP396", "GP")` → `"396"`, `("396", "GP")` → `"396"`.
 */
export function stripProductPrefix(input: string, productCode: string): string {
  const trimmed = input.trim().toUpperCase();
  const prefix = productCode.toUpperCase();
  if (prefix && trimmed.startsWith(prefix)) {
    const rest = trimmed.slice(prefix.length);
    // Only strip if what remains doesn't start with a letter
    // (otherwise "CCT032" under product "CC" would wrongly become "T032").
    if (!/^[A-Z]/.test(rest)) return rest;
  }
  return trimmed;
}
