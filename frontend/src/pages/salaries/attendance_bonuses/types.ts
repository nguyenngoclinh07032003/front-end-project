export interface AttendanceBonusUser {
  id: number;
  username: string;
  fullName: string;
  positionName?: string | null;
}

export interface AttendanceBonusCurrentRow {
  user: AttendanceBonusUser;
  current: number | string | null;
  effective?: {
    value: number | null;
    source: 'USER' | 'POSITION' | 'PERIOD' | 'NONE';
  };
}

export interface AttendanceBonusItem {
  id: number;
  user: AttendanceBonusUser;
  bonusAmount: string; // string e.g. "600000.00" or "0.00"
  effectiveDate: string; // 'YYYY-MM-DD'
  note: string | null;
  createdAt: string;
  createdBy?: AttendanceBonusUser | null;
}

export interface CreateAttendanceBonusDto {
  userId: number;
  bonusAmount: number; // number when sending
  effectiveDate: string; // 'YYYY-MM-DD'
  note?: string;
}

export interface UpdateAttendanceBonusDto {
  bonusAmount?: number;
  effectiveDate?: string;
  note?: string | null;
}

export interface UserBonusGroup {
  userId: number;
  user: AttendanceBonusUser;
  activeItem: AttendanceBonusItem;
  historyItems: AttendanceBonusItem[];
  allCount: number;
}

/**
 * Format string bonus amount to VND currency string
 * Note: '0.00' should format to '0 ₫' (do NOT return empty or '—')
 */
export function formatBonusAmount(amountStr?: string | null): string {
  if (amountStr == null || amountStr === '') return '0 ₫';
  const num = parseFloat(amountStr);
  if (isNaN(num)) return '0 ₫';
  return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(num)} ₫`;
}

/**
 * Check if a bonus amount string represents zero (explicit no bonus)
 */
export function isZeroBonus(amountStr?: string | null): boolean {
  if (!amountStr) return false;
  const num = parseFloat(amountStr);
  return num === 0;
}
