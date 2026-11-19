import { z } from 'zod';

export const ClockPointSchema = z
  .object({
    at: z.string(),
    latitude: z.number().nullable(),
    longitude: z.number().nullable(),
    accuracy_m: z.number().nullable(),
    distance_m: z.number().nullable(),
  })
  .nullable();

export type ClockPoint = z.infer<typeof ClockPointSchema>;

export const AttendanceUserSchema = z.object({
  user_id: z.number(),
  full_name: z.string().nullable(),
  employee_code: z.string().nullable(),
  role_code: z.string().nullable(),
});

export type AttendanceUser = z.infer<typeof AttendanceUserSchema>;

export const ShiftSourceSchema = z.enum([
  'OFFICE_TEMPLATE',
  'TECHNICIAN_SHIFT',
  'UNSCHEDULED',
]);

export type ShiftSource = z.infer<typeof ShiftSourceSchema>;

export const AttendanceStatusSchema = z.enum([
  'WORKING',
  'COMPLETED',
  'MISSING_CLOCK_OUT',
  'ABSENT',
]);

export type AttendanceStatus = z.infer<typeof AttendanceStatusSchema>;

export const ApprovalStatusSchema = z.enum([
  'AUTO_APPROVED',
  'PENDING_REVIEW',
  'APPROVED',
  'REJECTED',
]);

export type ApprovalStatus = z.infer<typeof ApprovalStatusSchema>;

export const AttendanceReviewSchema = z
  .object({
    reviewed_by: z.number().nullable(),
    reviewed_at: z.string(),
    note: z.string().nullable(),
  })
  .nullable();

export type AttendanceReview = z.infer<typeof AttendanceReviewSchema>;

export const AttendanceRecordSchema = z.object({
  attendance_id: z.number(),
  user: AttendanceUserSchema,
  work_date: z.string(), // YYYY-MM-DD
  shift_source: ShiftSourceSchema,
  shift_template_id: z.number().nullable(),
  technician_shift_id: z.number().nullable(),
  planned_start_at: z.string().nullable(),
  planned_end_at: z.string().nullable(),
  grace_minutes: z.number(),
  check_in: ClockPointSchema,
  check_out: ClockPointSchema,
  late_minutes: z.number(),
  early_leave_minutes: z.number(),
  is_late: z.boolean(),
  is_early_leave: z.boolean(),
  attendance_status: AttendanceStatusSchema,
  approval_status: ApprovalStatusSchema,
  exception_codes: z.array(z.string()),
  employee_note: z.string().nullable(),
  verified_by_job: z.boolean(),
  review: AttendanceReviewSchema,
});

export type AttendanceRecord = z.infer<typeof AttendanceRecordSchema>;

export const CurrentShiftSchema = z
  .object({
    shift_source: ShiftSourceSchema,
    work_date: z.string(),
    planned_start_at: z.string().nullable(),
    planned_end_at: z.string().nullable(),
    grace_minutes: z.number(),
    shift_template_id: z.number().nullable(),
    technician_shift_id: z.number().nullable(),
  })
  .nullable();

export type CurrentShift = z.infer<typeof CurrentShiftSchema>;

export const OfficeAreaSchema = z
  .object({
    latitude: z.number(),
    longitude: z.number(),
    radius_m: z.number(),
  })
  .nullable();

export type OfficeArea = z.infer<typeof OfficeAreaSchema>;

export const TodayStatusSchema = z.object({
  server_time: z.string(),
  work_date: z.string(),
  current_shift: CurrentShiftSchema,
  open_record: AttendanceRecordSchema.nullable(),
  recent_records: z.array(AttendanceRecordSchema),
  office_area: OfficeAreaSchema,
  requires_office_area: z.boolean(),
});

export type TodayStatus = z.infer<typeof TodayStatusSchema>;

export const ShiftTemplateSchema = z.object({
  shift_template_id: z.number(),
  template_code: z.string(),
  template_name: z.string(),
  start_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Định dạng HH:MM'),
  end_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Định dạng HH:MM'),
  overnight: z.boolean(),
  grace_minutes: z.number(),
  work_days: z.array(z.number().int().min(1).max(7)),
  is_default: z.boolean(),
  is_active: z.boolean(),
  assigned_count: z.number().optional(),
});

export type ShiftTemplate = z.infer<typeof ShiftTemplateSchema>;

export const ShiftTemplatesResponseSchema = z.object({
  items: z.array(ShiftTemplateSchema),
});

export const MyAttendanceResponseSchema = z.object({
  from: z.string(),
  to: z.string(),
  items: z.array(AttendanceRecordSchema),
});

export const AttendancePaginationMetaSchema = z.object({
  page: z.number(),
  limit: z.number(),
  total: z.number(),
  total_pages: z.number(),
});

export const AttendanceRecordsResponseSchema = z.object({
  items: z.array(AttendanceRecordSchema),
  meta: AttendancePaginationMetaSchema,
});

export const ClockResponseSchema = z.object({
  record: AttendanceRecordSchema,
});

export const ShiftTemplateSingleResponseSchema = z.object({
  template: ShiftTemplateSchema,
});

export const AssignShiftTemplateResponseSchema = z.object({
  user_id: z.number(),
  shift_template: ShiftTemplateSchema.nullable(),
  uses_default: z.boolean(),
});

// Request Body Schemas
export const ClockBodySchema = z
  .object({
    latitude: z.number(),
    longitude: z.number(),
    accuracy_m: z.number().optional(),
    note: z.string().trim().min(3, 'Ghi chú tối thiểu 3 ký tự').max(500, 'Ghi chú tối đa 500 ký tự').optional(),
  })
  .strict();

export type ClockBody = z.infer<typeof ClockBodySchema>;

export const ReviewAttendanceBodySchema = z
  .object({
    decision: z.enum(['APPROVED', 'REJECTED']),
    note: z.string().trim().max(500).optional(),
  })
  .strict()
  .refine(
    (data) => data.decision !== 'REJECTED' || (data.note && data.note.length > 0),
    {
      message: 'Từ chối bắt buộc phải nhập lý do',
      path: ['note'],
    },
  );

export type ReviewAttendanceBody = z.infer<typeof ReviewAttendanceBodySchema>;

export const ShiftTemplateCodeRegex = /^[A-Z][A-Z0-9_]{1,29}$/;

export const ShiftTemplateCreateSchema = z
  .object({
    template_code: z
      .string()
      .trim()
      .toUpperCase()
      .min(2, 'Mã ca từ 2 đến 30 ký tự')
      .max(30, 'Mã ca từ 2 đến 30 ký tự')
      .regex(
        ShiftTemplateCodeRegex,
        'Mã ca gồm chữ in hoa, số và _, bắt đầu bằng chữ cái',
      ),
    template_name: z.string().trim().min(1, 'Tên ca là bắt buộc').max(100),
    start_time: z
      .string()
      .trim()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Định dạng giờ phải là HH:MM (00:00 - 23:59)'),
    end_time: z
      .string()
      .trim()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Định dạng giờ phải là HH:MM (00:00 - 23:59)'),
    grace_minutes: z
      .number()
      .int('Phút đi muộn cho phép phải là số nguyên')
      .min(0, 'Tối thiểu 0 phút')
      .max(120, 'Tối đa 120 phút')
      .default(10),
    work_days: z
      .array(z.number().int().min(1).max(7))
      .min(1, 'Chọn ít nhất 1 ngày làm việc trong tuần')
      .default([1, 2, 3, 4, 5, 6]),
    is_default: z.boolean().default(false),
    is_active: z.boolean().default(true),
  })
  .strict();

export type ShiftTemplateCreate = z.infer<typeof ShiftTemplateCreateSchema>;

export const ShiftTemplateUpdateSchema = z
  .object({
    template_name: z.string().trim().min(1, 'Tên ca là bắt buộc').max(100).optional(),
    start_time: z
      .string()
      .trim()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Định dạng giờ phải là HH:MM')
      .optional(),
    end_time: z
      .string()
      .trim()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Định dạng giờ phải là HH:MM')
      .optional(),
    grace_minutes: z
      .number()
      .int()
      .min(0, 'Tối thiểu 0 phút')
      .max(120, 'Tối đa 120 phút')
      .optional(),
    work_days: z
      .array(z.number().int().min(1).max(7))
      .min(1, 'Chọn ít nhất 1 ngày làm việc trong tuần')
      .optional(),
    is_default: z.boolean().optional(),
    is_active: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    'Phải cập nhật ít nhất một trường',
  );

export type ShiftTemplateUpdate = z.infer<typeof ShiftTemplateUpdateSchema>;

export const AssignShiftTemplateSchema = z
  .object({
    shift_template_id: z.number().nullable(),
  })
  .strict();

export type AssignShiftTemplateBody = z.infer<typeof AssignShiftTemplateSchema>;
