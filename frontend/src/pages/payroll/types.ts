/**
 * Types definition for the Payroll module (/payroll)
 */

export interface PayrollUser {
  id: number;
  username: string;
  fullName: string;
}

export interface PayrollPeriod {
  payMonth: number;
  payYear: number;
  periodStart: string; // YYYY-MM-DD
  periodEnd: string; // YYYY-MM-DD
  minShiftsForBonus: number;
  bonusAmount: string;
  maxErrorsForAllowance: number;
  countSundayInBonus: boolean;
}

export type PayrollWarningCode =
  | 'NO_APPROVED_SHIFTS'
  | 'NO_WEEKDAY_RATE'
  | 'NO_SUNDAY_RATE'
  | 'ALLOWANCE_CUT_BY_VIOLATIONS'
  | 'INACTIVE_ACCOUNT'
  | 'NO_POSITION'
  | 'NO_POSITION_POLICY';

export interface PayrollRateSource {
  weekday: 'USER' | 'POSITION' | 'NONE';
  sunday: 'USER' | 'POSITION' | 'NONE';
  allowance: 'USER' | 'POSITION' | 'NONE';
  attendanceBonus: 'USER' | 'POSITION' | 'PERIOD';
}

/**
 * Preview row from POST /payroll/preview
 * Note: All amounts and shifts are STRINGS.
 * null != "0.00"
 */
export interface PayrollPreviewRow {
  user: PayrollUser;
  position?: { id: number; name: string } | null;
  rateSource?: PayrollRateSource;

  totalWeekdayShifts: string;
  totalSundayShifts: string;
  totalShifts: string;

  weekdayRate: string | null;
  sundayRate: string | null;

  weekdayPay: string;
  sundayPay: string;
  totalShiftPay: string;

  violationCount: number;
  totalFine: string;

  bonusShifts: string;
  attendanceBonusOverride?: string | null;
  attendanceBonus: string;

  allowanceRate: string | null;
  responsibilityAllowance: string;

  commissionBonus: string;
  advance: string;

  totalIncome: string;
  actualReceived: string;

  warnings: PayrollWarningCode[];
  alreadyClosed: boolean;

  note?: string | null;
}

/**
 * Closed row from GET /payroll or POST /payroll/close
 * Note: Closed rows DO NOT have weekdayRate, sundayRate, allowanceRate
 */
export interface PayrollClosedRow {
  id?: number;
  user: PayrollUser;
  position?: { id: number; name: string } | null;

  totalWeekdayShifts: string;
  totalSundayShifts: string;
  totalShifts: string;

  weekdayPay: string;
  sundayPay: string;
  totalShiftPay: string;

  violationCount: number;
  totalFine: string;

  bonusShifts: string;
  attendanceBonus: string;

  responsibilityAllowance: string;

  commissionBonus: string;
  advance: string;

  totalIncome: string;
  actualReceived: string;

  note?: string | null;
  closedAt?: string;
  closedBy?: PayrollUser;
}

export interface PayrollPreviewResponse {
  period: PayrollPeriod;
  rows: PayrollPreviewRow[];
}

export interface PayrollCloseRowRequest {
  userId: number;
  advance: number;
  commissionBonus: number;
  note?: string;
}

export interface PayrollCloseRequest {
  payMonth: number;
  payYear: number;
  rows: PayrollCloseRowRequest[];
}

export interface PayrollSkippedItem {
  user: PayrollUser;
  reason: string;
}

export interface PayrollCloseResponse {
  period?: PayrollPeriod;
  closed: PayrollClosedRow[];
  skipped: PayrollSkippedItem[];
}

export interface PayrollUnlockRequest {
  payMonth: number;
  payYear: number;
  reason: string;
}

export interface PayrollUnlockResponse {
  payMonth: number;
  payYear: number;
  deletedCount: number;
  unlockedDays: number;
}

/**
 * STRICT Query parameters for GET /payroll.
 * Only payMonth, payYear, userId are accepted by backend ValidationPipe (forbidNonWhitelisted).
 */
export interface PayrollQueryParams {
  payMonth?: number;
  payYear?: number;
  userId?: number;
}

export type PayrollViewMode = 'preview' | 'closed';

export type PayrollUiState = 'loading' | 'error' | 'empty' | 'data';
