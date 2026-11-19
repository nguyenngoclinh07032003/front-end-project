export interface SalaryUser {
  id: number;
  username: string;
  fullName: string;
  employeeCode?: string | null;
  positionName?: string | null;
  isActive?: boolean;
  employmentStatus?: 'active' | 'on_leave' | 'terminated';
}

export interface SalaryCreatedBy {
  id: number;
  username: string;
  fullName: string;
}

export interface BlockingPeriod {
  payMonth: number;
  payYear: number;
  periodEnd: string;
  fromPeriodConfig: boolean;
}

export interface PayrollLockDetails {
  effectiveDate?: string;
  blockingCount?: number;
  blockingPeriods?: BlockingPeriod[];
  earliestAllowedAfter?: string;
}

export interface PayrollLockError {
  statusCode?: number;
  code?: string;
  message?: string;
  details?: PayrollLockDetails;
}
