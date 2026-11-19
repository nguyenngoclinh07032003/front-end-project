export type ShiftStatus = 'AVAILABLE' | 'UNAVAILABLE' | 'CANCELLED';

export interface ShiftItem {
  shift_id: number;
  technician: {
    technician_id: number;
    full_name: string;
    employee_code?: string;
  };
  starts_at: string;
  ends_at: string;
  shift_status: ShiftStatus;
  status_reason?: string | null;
}

export interface ShiftListParams {
  from: string; // YYYY-MM-DD (tối đa 31 ngày)
  to: string; // YYYY-MM-DD
  technician_id?: number;
  include_cancelled?: boolean;
}

export interface ShiftListResponse {
  from: string;
  to: string;
  items: ShiftItem[];
}

export interface CreateShiftPayload {
  technician_id: number;
  starts_at: string; // ISO 8601
  ends_at: string; // ISO 8601
  shift_status?: 'AVAILABLE' | 'UNAVAILABLE';
  status_reason?: string;
}

export interface UpdateShiftPayload {
  starts_at?: string;
  ends_at?: string;
  shift_status?: ShiftStatus;
  status_reason?: string;
}

export interface ScheduledJobItem {
  assignment_id: number;
  assignment_status: string;
  request_id: number;
  request_code: string;
  request_status: string;
  visit_number: number;
  visit_status: string;
  scheduled_start: string;
  scheduled_end: string;
}

export interface TechnicianDailySchedule {
  technician: {
    technician_id: number;
    full_name: string;
    employee_code?: string;
    phone?: string;
  };
  shifts: ShiftItem[];
  jobs: ScheduledJobItem[];
}

export interface DailyScheduleResponse {
  date: string;
  technicians: TechnicianDailySchedule[];
}
