export interface ViolationUser {
  id: number;
  username: string;
  fullName: string;
}

export interface ViolationRecorder {
  id: number;
  username: string;
  fullName: string;
}

export interface ViolationItem {
  id: number;
  date: string; // 'YYYY-MM-DD'
  fineAmount: string; // "200000.50" - String NUMERIC(12,2) from backend
  description: string;
  createdAt: string;
  user: ViolationUser;
  recordedBy: ViolationRecorder | null; // Can be null if recorder account was deleted
}

export interface ViolationSummary {
  count: number;
  totalFine: string; // "400000.70" - String NUMERIC(12,2) from backend
}

export interface ViolationsResponse {
  items: ViolationItem[];
  summary: ViolationSummary;
}

export interface CreateViolationDto {
  userId: number;
  violationDate: string; // 'YYYY-MM-DD'
  fineAmount: number; // number when sending to backend
  description: string;
}

export interface UpdateViolationDto {
  // Backend forbids updating userId!
  violationDate?: string;
  fineAmount?: number;
  description?: string;
}

export interface ViolationFilterParams {
  from?: string; // 'YYYY-MM-DD'
  to?: string;   // 'YYYY-MM-DD'
  userId?: number | string;
}

/**
 * Format string/numeric fine amount to Vietnamese currency (e.g. "200.000 ₫")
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
export function formatViolationDate(dateStr?: string | null): string {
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
export function formatViolationDateTime(isoStr?: string | null): string {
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
