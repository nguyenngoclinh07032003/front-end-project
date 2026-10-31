/**
 * Format string/numeric fine or salary amount to Vietnamese currency (e.g. "15.000.000 ₫")
 * ONLY parse for display - never modify backend string or save back!
 */
export function formatVndCurrency(amount: string | number | null | undefined): string {
  if (amount == null || amount === '') return '0 ₫';
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(num)) return '0 ₫';
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(num)} ₫`;
}

/**
 * Format 'YYYY-MM-DD' to Vietnamese display format 'DD/MM/YYYY'
 */
export function formatSalaryDate(dateStr?: string | null): string {
  if (!dateStr) return '--/--/----';
  const parts = dateStr.slice(0, 10).split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}/${month}/${year}`;
  }
  return dateStr;
}

/**
 * Format ISO datetime string to 'DD/MM/YYYY HH:mm'
 */
export function formatSalaryDateTime(isoStr?: string | null): string {
  if (!isoStr) return '--/--/---- --:--';
  try {
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    const day = d.getDate().toString().padStart(2, '0');
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const year = d.getFullYear();
    const hours = d.getHours().toString().padStart(2, '0');
    const minutes = d.getMinutes().toString().padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  } catch {
    return isoStr;
  }
}

/**
 * Returns today's ISO date string: 'YYYY-MM-DD'
 */
export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = (now.getMonth() + 1).toString().padStart(2, '0');
  const d = now.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Suggest 1st day of next month as default suggested effective date
 */
export function getDefaultNextMonthEffectiveDate(): string {
  const now = new Date();
  let m = now.getMonth() + 2; // 1-indexed next month
  let y = now.getFullYear();
  if (m > 12) {
    m = 1;
    y += 1;
  }
  return `${y}-${m.toString().padStart(2, '0')}-01`;
}

/**
 * Add 1 day to an ISO date string 'YYYY-MM-DD' -> 'YYYY-MM-DD'
 * Used for suggesting the next effective date after earliestAllowedAfter
 */
export function getNextDayIsoDate(dateStr: string): string {
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      d.setDate(d.getDate() + 1);
      const y = d.getFullYear();
      const m = (d.getMonth() + 1).toString().padStart(2, '0');
      const day = d.getDate().toString().padStart(2, '0');
      return `${y}-${m}-${day}`;
    }
  } catch {
    // fallback
  }
  return dateStr;
}
