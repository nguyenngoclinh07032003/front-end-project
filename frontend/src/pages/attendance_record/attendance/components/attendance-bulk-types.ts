export interface UserOption {
  id: number;
  fullName: string;
  username: string;
  employeeCode?: string | null;
}

export type BulkTaskStatus =
  | 'pending'
  | 'running'
  | 'success'
  | 'skipped'
  | 'error';

export interface BulkTaskItem {
  id: string; // `${userId}_${date}`
  userId: number;
  userName: string;
  userCode?: string | null;
  date: string; // YYYY-MM-DD
  shiftIds: number[];
  shiftNames: string[];
  note?: string;
  status: BulkTaskStatus;
  skipReason?: string;
  errorMessage?: string;
}

export interface BulkEmployeeSummary {
  userId: number;
  userName: string;
  userCode?: string | null;
  successCount: number;
  skipCount: number;
  errorCount: number;
  tasks: BulkTaskItem[];
}

export interface BulkExecutionProgress {
  total: number;
  completed: number;
  running: number;
  success: number;
  skipped: number;
  error: number;
  currentTaskDescription?: string;
  isRunning: boolean;
  isFinished: boolean;
  isCancelled: boolean;
}

export interface AttendanceDayData {
  attendanceId: number;
  date: string; // YYYY-MM-DD
  dayType: 'weekday' | 'sunday';
  isDayOff: boolean;
  isLocked: boolean;
  note: string | null;
  shifts: Array<{
    shiftId: number;
    shiftCode: string;
    shiftName: string;
    status: 'pending' | 'approved' | 'rejected';
  }>;
}
