import { SalaryCreatedBy, SalaryUser } from '../common/types';

export interface AllowanceItem {
  id: number;
  amount: string; // Chuỗi NUMERIC(12,2) từ backend (VD: "2000000.00")
  effectiveDate: string; // YYYY-MM-DD
  note?: string | null;
  createdAt: string;
  user?: SalaryUser;
  createdBy?: SalaryCreatedBy | null;
}

export interface AllowanceCurrentRow {
  user: SalaryUser;
  current: AllowanceItem | null;
  historyCount?: number;
  effective?: {
    value: number | null;
    source: 'USER' | 'POSITION' | 'NONE';
  };
}

export interface CreateAllowanceDto {
  userId: number;
  amount: number;
  effectiveDate: string;
  note?: string;
}

export interface UpdateAllowanceDto {
  amount?: number;
  effectiveDate?: string;
  note?: string;
}
