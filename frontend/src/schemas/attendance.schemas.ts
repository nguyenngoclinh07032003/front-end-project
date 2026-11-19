import { z } from 'zod';

export const ShiftTypeSchema = z.enum(['CATALOG', 'TECHNICIAN_SHIFT']);
export type ShiftType = z.infer<typeof ShiftTypeSchema>;

export const ShiftOptionItemSchema = z.object({
  type: ShiftTypeSchema,
  shiftId: z.number().nullable(),
  technicianShiftId: z.number().nullable(),
  code: z.string(),
  name: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  crossesMidnight: z.boolean(),
  alreadyRecorded: z.boolean(),
});
export type ShiftOptionItem = z.infer<typeof ShiftOptionItemSchema>;

export const OfficeAreaSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  radiusM: z.number(),
}).nullable();
export type OfficeArea = z.infer<typeof OfficeAreaSchema>;

export const ShiftOptionsSchema = z.object({
  userId: z.number(),
  workDate: z.string(),
  kind: z.enum(['OFFICE', 'TECHNICIAN']),
  items: z.array(ShiftOptionItemSchema),
  requiresOfficeArea: z.boolean(),
  officeArea: OfficeAreaSchema,
});
export type ShiftOptions = z.infer<typeof ShiftOptionsSchema>;

export const CheckInDtoSchema = z.object({
  shiftId: z.number().optional(),
  technicianShiftId: z.number().optional(),
  latitude: z.number(),
  longitude: z.number(),
  accuracyM: z.number().optional(),
  note: z.string().optional(),
});
export type CheckInDto = z.infer<typeof CheckInDtoSchema>;

export const CheckInResultSchema = z.object({
  date: z.string(),
  attendanceId: z.number(),
  entryId: z.number(),
  outsideOfficeArea: z.boolean(),
  distanceM: z.number().nullable().optional(),
});
export type CheckInResult = z.infer<typeof CheckInResultSchema>;

export const AttendanceCheckInDetailSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  accuracyM: z.number().nullable().optional(),
  distanceM: z.number().nullable().optional(),
  outsideOfficeArea: z.boolean(),
  note: z.string().nullable().optional(),
}).nullable();
export type AttendanceCheckInDetail = z.infer<typeof AttendanceCheckInDetailSchema>;

export const AttendanceGridShiftSchema = z.object({
  entryId: z.number(),
  type: ShiftTypeSchema.optional().default('CATALOG'),
  shiftId: z.number().nullable(),
  technicianShiftId: z.number().nullable().optional(),
  shiftCode: z.string(),
  shiftName: z.string(),
  startTime: z.string(),
  endTime: z.string(),
  source: z.enum(['self', 'manager', 'system']).default('self'),
  status: z.enum(['pending', 'approved', 'rejected']),
  checkedInAt: z.string().nullable().optional(),
  recordedBy: z.any().nullable().optional(), // can be number or object
  checkIn: AttendanceCheckInDetailSchema.optional(),
  approvedBy: z.any().nullable().optional(),
  approvedAt: z.string().nullable().optional(),
  rejectReason: z.string().nullable().optional(),
});
export type AttendanceGridShift = z.infer<typeof AttendanceGridShiftSchema>;

export const AttendanceGridDaySchema = z.object({
  attendanceId: z.number(),
  date: z.string(),
  dayType: z.enum(['weekday', 'sunday']),
  isDayOff: z.boolean(),
  isLocked: z.boolean(),
  note: z.string().nullable().optional(),
  shifts: z.array(AttendanceGridShiftSchema),
});
export type AttendanceGridDay = z.infer<typeof AttendanceGridDaySchema>;

export const AttendanceSummarySchema = z.object({
  approvedShifts: z.number().default(0),
  pendingShifts: z.number().default(0),
  rejectedShifts: z.number().default(0),
  dayOffCount: z.number().default(0),
  workedDays: z.number().default(0),
});
export type AttendanceSummary = z.infer<typeof AttendanceSummarySchema>;

export const AttendanceUserGridSchema = z.object({
  id: z.number(),
  username: z.string().optional(),
  fullName: z.string(),
  employeeCode: z.string().nullable().optional(),
  roleCode: z.string().optional(),
  positionName: z.string().nullable().optional(),
});
export type AttendanceUserGrid = z.infer<typeof AttendanceUserGridSchema>;

export const AttendanceGridRowSchema = z.object({
  user: AttendanceUserGridSchema,
  days: z.array(AttendanceGridDaySchema),
  summary: AttendanceSummarySchema,
});
export type AttendanceGridRow = z.infer<typeof AttendanceGridRowSchema>;

export const AttendanceGridResponseSchema = z.object({
  month: z.number(),
  year: z.number(),
  periodStart: z.string(),
  periodEnd: z.string(),
  rows: z.array(AttendanceGridRowSchema),
});
export type AttendanceGridResponse = z.infer<typeof AttendanceGridResponseSchema>;

export const PendingApprovalItemSchema = z.object({
  attendanceId: z.number(),
  entryId: z.number(),
  date: z.string(),
  dayType: z.enum(['weekday', 'sunday']),
  user: AttendanceUserGridSchema,
  shift: AttendanceGridShiftSchema,
  source: z.enum(['self', 'manager', 'system']).optional().default('self'),
  checkIn: AttendanceCheckInDetailSchema.optional(),
});
export type PendingApprovalItem = z.infer<typeof PendingApprovalItemSchema>;

export const RecordAttendanceDtoSchema = z.object({
  userId: z.number(),
  workDate: z.string(),
  shiftIds: z.array(z.number()).optional(),
  technicianShiftIds: z.array(z.number()).optional(),
  note: z.string().optional(),
});
export type RecordAttendanceDto = z.infer<typeof RecordAttendanceDtoSchema>;
