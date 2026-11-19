import { SalaryCreatedBy, SalaryUser } from '../common/types';

export type ShiftRateDayType = 'weekday' | 'sunday';

export interface ShiftRateItem {
  id: number;
  ratePerCa: string; // Chuỗi NUMERIC(12,2) từ backend (VD: "200000.00")
  dayType: ShiftRateDayType;
  effectiveDate: string; // YYYY-MM-DD
  note?: string | null;
  createdAt: string;
  user?: SalaryUser;
  createdBy?: SalaryCreatedBy | null;
}

export interface ShiftRateCurrentRow {
  user: SalaryUser;
  weekday: ShiftRateItem | null;
  sunday: ShiftRateItem | null;
  effective?: {
    weekday: number | null;
    sunday: number | null;
    source: 'USER' | 'POSITION' | 'NONE';
  };
}

export interface CreateShiftRateDto {
  userId: number;
  ratePerCa: number;
  dayType: ShiftRateDayType;
  effectiveDate: string;
  note?: string;
}

export interface UpdateShiftRateDto {
  ratePerCa?: number;
  effectiveDate?: string;
  note?: string;
}
