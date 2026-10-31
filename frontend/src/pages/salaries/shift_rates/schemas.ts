import { z } from 'zod';

export const createShiftRatesSchema = z
  .object({
    userId: z.coerce.number().int().positive('Vui lòng chọn nhân viên'),
    effectiveDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Định dạng ngày phải là YYYY-MM-DD'),
    hasWeekday: z.boolean(),
    weekdayRate: z.coerce.number().min(0, 'Đơn giá ngày thường không được âm').optional(),
    hasSunday: z.boolean(),
    sundayRate: z.coerce.number().min(0, 'Đơn giá chủ nhật không được âm').optional(),
    note: z.string().max(500, 'Ghi chú tối đa 500 ký tự').optional(),
  })
  .refine(
    (data) => {
      if (!data.hasWeekday && !data.hasSunday) {
        return false;
      }
      return true;
    },
    {
      message: 'Vui lòng chọn cấu hình ít nhất một loại ngày (Ngày thường hoặc Chủ nhật)',
      path: ['hasWeekday'],
    },
  )
  .refine(
    (data) => {
      if (data.hasWeekday && (data.weekdayRate === undefined || isNaN(data.weekdayRate))) {
        return false;
      }
      return true;
    },
    {
      message: 'Vui lòng nhập đơn giá ca cho Ngày thường',
      path: ['weekdayRate'],
    },
  )
  .refine(
    (data) => {
      if (data.hasSunday && (data.sundayRate === undefined || isNaN(data.sundayRate))) {
        return false;
      }
      return true;
    },
    {
      message: 'Vui lòng nhập đơn giá ca cho Chủ nhật',
      path: ['sundayRate'],
    },
  );

export type CreateShiftRatesFormData = z.infer<typeof createShiftRatesSchema>;

export const updateShiftRateSchema = z.object({
  ratePerCa: z.coerce
    .number({ invalid_type_error: 'Vui lòng nhập số tiền hợp lệ' })
    .min(0, 'Đơn giá ca không được là số âm'),
  effectiveDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Định dạng ngày phải là YYYY-MM-DD'),
  note: z.string().max(500, 'Ghi chú tối đa 500 ký tự').optional(),
});

export type UpdateShiftRateFormData = z.infer<typeof updateShiftRateSchema>;
