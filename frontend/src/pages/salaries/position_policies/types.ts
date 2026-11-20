export interface PositionPolicy {
  id: number;
  positionId: number;
  weekdayRate: number;
  sundayRate: number;
  allowance: number;
  attendanceBonus: number | null; // null means "Theo kỳ"
  effectiveDate: string; // YYYY-MM-DD
  note?: string | null;
  createdAt?: string;
}

export interface PositionCurrentPolicyRow {
  position: {
    id: number;
    name: string;
    roleCode: string | null;
  };
  policy: PositionPolicy | null;
}

export interface CreatePositionPolicyDto {
  positionId: number;
  weekdayRate: number;
  sundayRate: number;
  allowance: number;
  attendanceBonus: number | null;
  effectiveDate: string;
  note?: string;
}

export interface UpdatePositionPolicyDto {
  weekdayRate?: number;
  sundayRate?: number;
  allowance?: number;
  attendanceBonus?: number | null;
  effectiveDate?: string;
  note?: string;
}
