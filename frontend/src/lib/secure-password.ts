/**
 * Sinh mật khẩu ngẫu nhiên an toàn bằng Web Crypto (`crypto.getRandomValues`).
 *
 * - Chỉ số ngẫu nhiên đều nhờ rejection sampling (không dùng `%` thiên lệch, không dùng Math.random).
 * - Trộn bằng Fisher–Yates với cùng nguồn ngẫu nhiên.
 * - Luôn có ít nhất 1 ký tự hoa, thường, số, ký hiệu.
 * - Độ dài kẹp trong 8–64 theo luật mật khẩu backend.
 */

const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER = 'abcdefghijkmnopqrstuvwxyz';
const DIGITS = '23456789';
const SYMBOLS = '!@#$%^&*()_+-=';
const CLASSES = [UPPER, LOWER, DIGITS, SYMBOLS] as const;
const ALL = CLASSES.join('');

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 64;
export const DEFAULT_GENERATED_PASSWORD_LENGTH = 14;

/** Số nguyên ngẫu nhiên đều trong [0, max) (max ≤ 2^32). */
export function secureRandomInt(max: number): number {
  if (!Number.isInteger(max) || max <= 0 || max > 0x1_0000_0000) {
    throw new RangeError('max must be an integer in (0, 2^32].');
  }
  const range = 0x1_0000_0000; // 2^32
  // Bỏ các giá trị thuộc phần dư cuối để mọi chỉ số có xác suất như nhau.
  const limit = range - (range % max);
  const buf = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buf);
    if (buf[0] < limit) return buf[0] % max;
  }
}

function pick(chars: string): string {
  return chars[secureRandomInt(chars.length)];
}

/** Fisher–Yates trộn tại chỗ. */
function shuffle<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export function generateSecurePassword(
  length: number = DEFAULT_GENERATED_PASSWORD_LENGTH,
): string {
  const len = Math.min(
    PASSWORD_MAX_LENGTH,
    Math.max(PASSWORD_MIN_LENGTH, Math.floor(length)),
  );
  const chars = CLASSES.map(pick);
  while (chars.length < len) chars.push(pick(ALL));
  return shuffle(chars).join('');
}
