import { z } from 'zod';

export const createAllowanceSchema = z.object({
  userId: z.coerce
    .number({ invalid_type_error: 'Vui lòng chọn nhân viên' })
    .int()
    .positive('Vui lòng chọn nhân viên'),
  amount: z.coerce
    .number({ invalid_type_error: 'Vui lòng nhập số tiền hợp lệ' })
    .min(0, 'Mức phụ cấp không được là số âm (mức 0 ₫ dùng khi ngừng hưởng phụ cấp)'),
  effectiveDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Định dạng ngày phải là YYYY-MM-DD'),
  note: z.string().max(500, 'Ghi chú tối đa 500 ký tự').optional(),
});

export type CreateAllowanceFormData = z.infer<typeof createAllowanceSchema>;

export const updateAllowanceSchema = z.object({
  amount: z.coerce
    .number({ invalid_type_error: 'Vui lòng nhập số tiền hợp lệ' })
    .min(0, 'Mức phụ cấp không được là số âm'),
  effectiveDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Định dạng ngày phải là YYYY-MM-DD'),
  note: z.string().max(500, 'Ghi chú tối đa 500 ký tự').optional(),
});

export type UpdateAllowanceFormData = z.infer<typeof updateAllowanceSchema>;
