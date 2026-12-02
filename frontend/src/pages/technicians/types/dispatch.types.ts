export type TechnicianStatus = 'AVAILABLE' | 'BUSY' | 'ON_LEAVE';

export interface LocationInfo {
  district: string;
  address: string;
  lat?: number;
  lng?: number;
}

export interface ShiftInfo {
  name: string;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
}

export interface Technician {
  id: string;
  userId?: number | string | null;
  username?: string;
  name: string;
  employeeCode: string;
  avatar?: string;
  phone: string;
  email: string;
  status: TechnicianStatus;
  specialties: string[];
  rating: number;
  completedJobs: number;
  currentLocation: LocationInfo;
  shift: ShiftInfo;
  maxDailyCapacity: number;
  assignedJobsCount: number;
  assignedAppointments: string[];
}

export type AppointmentStatus =
  | 'UNASSIGNED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export type AppointmentPriority = 'LOW' | 'NORMAL' | 'MEDIUM' | 'HIGH' | 'URGENT';

export type NotificationStatus = 'PENDING' | 'SENT' | 'CONFIRMED' | 'FAILED';

export interface CustomerInfo {
  name: string;
  phone: string;
  address: string;
  district: string;
}

export interface ServiceInfo {
  id: string;
  name: string;
  category: string;
  categoryIcon?: string | null;
  categoryColor?: string | null;
  estimatedDurationMinutes: number;
}

export interface TimeSlot {
  start: string; // HH:mm
  end: string;   // HH:mm
}

export interface Appointment {
  id: string;
  requestCode: string;
  customer: CustomerInfo;
  service: ServiceInfo;
  appointmentDate: string; // YYYY-MM-DD
  timeSlot: TimeSlot;
  priority: AppointmentPriority;
  status: AppointmentStatus;
  assignedTechnicianId: string | null;
  assignedTechnicianName: string | null;
  assignedTechnicianCode?: string | null;
  assignedAt: string | null;
  notified: boolean;
  notifiedAt: string | null;
  notificationStatus: NotificationStatus | null;
  note?: string;
}

export type ConflictSeverity = 'ERROR' | 'WARNING';

export type ConflictType =
  | 'TIME_OVERLAP'
  | 'TRAVEL_BUFFER'
  | 'OUTSIDE_SHIFT'
  | 'ON_LEAVE'
  | 'CAPACITY_EXCEEDED';

export interface ScheduleConflict {
  type: ConflictType;
  severity: ConflictSeverity;
  message: string;
  details?: string;
  conflictingAppointmentId?: string;
  conflictingAppointmentCode?: string;
}

/** Một dòng lịch sử điều phối, dựng từ timeline (request_status_history) của chi tiết đơn. */
/** Một lượt phân công thợ (GET /office/requests/:id/assignments). */
export interface DispatchLog {
  id: string;
  visitNumber: number | null;
  assignedAt: string;
  technicianName: string;
  employeeCode: string;
  role: 'LEAD' | 'SUPPORT';
  status: string;
  source: string;
  /** null = hệ thống tự gán */
  assignedByName: string | null;
  endedAt: string | null;
  endReason: string | null;
  officeNote: string | null;
}

export interface DispatchFilterState {
  date: string;
  specialty: string;
  district: string;
  status: string;
  search: string;
}

