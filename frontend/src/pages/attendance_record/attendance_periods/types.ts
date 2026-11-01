export interface CreatedByUser {
  id: number;
  username: string;
  fullName: string;
}

export interface AttendancePeriod {
  id: number;
  payMonth: number;
  payYear: number;
  periodStart: string; // 'YYYY-MM-DD'
  periodEnd: string;   // 'YYYY-MM-DD'
  minShiftsForBonus: number;
  bonusAmount: string; // Backend returns numeric(12,2) as string, e.g. "500000.00"
  maxErrorsForAllowance: number;
  countSundayInBonus: boolean;
  note: string | null;
  createdAt: string;
  createdBy?: CreatedByUser | null;
  payrollCount: number;
}

export interface CreateAttendancePeriodDto {
  payMonth: number;
  payYear: number;
  periodStart: string;
  periodEnd: string;
  minShiftsForBonus: number;
  bonusAmount: number; // number when sending
  maxErrorsForAllowance: number;
  countSundayInBonus?: boolean;
  note?: string | null;
}

export interface UpdateAttendancePeriodDto {
  // Backend forbids updating payMonth & payYear!
  periodStart?: string;
  periodEnd?: string;
  minShiftsForBonus?: number;
  bonusAmount?: number;
  maxErrorsForAllowance?: number;
  countSundayInBonus?: boolean;
  note?: string | null;
}

export interface PeriodDeleteErrorDetails {
  payMonth: number;
  payYear: number;
  payrollCount: number;
}

/**
 * Format numeric/string amount to Vietnamese currency string (e.g. 500.000 ₫)
 */
export function formatVndCurrency(amount: string | number | null | undefined): string {
  if (amount == null || amount === '') return '0 ₫';
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(num)) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(num);
}

/**
 * Format date string 'YYYY-MM-DD' to Vietnamese display format 'DD/MM/YYYY'
 */
export function formatPeriodDate(dateStr?: string | null): string {
  if (!dateStr) return '--/--/----';
  // If format is YYYY-MM-DD
  const parts = dateStr.slice(0, 10).split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}/${month}/${year}`;
  }
  return dateStr;
}

/**
 * Format short date 'DD/MM'
 */
export function formatShortPeriodDate(dateStr?: string | null): string {
  if (!dateStr) return '--/--';
  const parts = dateStr.slice(0, 10).split('-');
  if (parts.length === 3) {
    const [, month, day] = parts;
    return `${day}/${month}`;
  }
  return dateStr;
}

/**
 * Format period month and year: e.g. "Tháng 09/2026"
 */
export function formatPeriodMonth(month: number, year: number): string {
  const m = month.toString().padStart(2, '0');
  return `Tháng ${m}/${year}`;
}
