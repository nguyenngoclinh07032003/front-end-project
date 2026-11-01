import { z } from 'zod';

export const checkInSchema = z.object({
  shiftId: z.coerce.number().int().positive('Vui lòng chọn ca làm việc hợp lệ'),
});

export type CheckInFormValues = z.infer<typeof checkInSchema>;

export const recordAttendanceSchema = z
  .object({
    userId: z.coerce.number().int().positive('Vui lòng chọn nhân viên'),
    workDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày làm việc không đúng định dạng YYYY-MM-DD'),
    shiftIds: z
      .array(z.coerce.number().int().positive())
      .min(1, 'Vui lòng chọn ít nhất 1 ca làm việc')
      .max(6, 'Tối đa 6 ca làm việc trong một ngày'),
    note: z.string().max(1000, 'Ghi chú tối đa 1000 ký tự').optional(),
  })
  .refine(
    (data) => {
      const unique = new Set(data.shiftIds);
      return unique.size === data.shiftIds.length;
    },
    {
      message: 'Các ca làm việc trong ngày không được trùng nhau',
      path: ['shiftIds'],
    },
  );

export type RecordAttendanceFormValues = z.infer<typeof recordAttendanceSchema>;

export const rejectShiftSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, 'Lý do từ chối không được để trống')
    .max(500, 'Lý do từ chối tối đa 500 ký tự'),
});

export type RejectShiftFormValues = z.infer<typeof rejectShiftSchema>;

export const updateDaySchema = z.object({
  isDayOff: z.boolean().optional(),
  note: z.string().max(500, 'Ghi chú tối đa 500 ký tự').optional(),
});

export type UpdateDayFormValues = z.infer<typeof updateDaySchema>;
