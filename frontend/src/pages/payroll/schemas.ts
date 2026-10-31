import { z } from 'zod';

/**
 * Zod schema for GET /payroll query parameters.
 * Strict whitelist: only payMonth, payYear, userId are permitted.
 */
export const payrollQuerySchema = z.object({
  payMonth: z.coerce
    .number()
    .int('Tháng phải là số nguyên')
    .min(1, 'Tháng từ 1 đến 12')
    .max(12, 'Tháng từ 1 đến 12')
    .optional(),
  payYear: z.coerce
    .number()
    .int('Năm phải là số nguyên')
    .min(2000, 'Năm từ 2000 đến 2100')
    .max(2100, 'Năm từ 2000 đến 2100')
    .optional(),
  userId: z.coerce
    .number()
    .int()
    .min(1, 'UserId phải lớn hơn hoặc bằng 1')
    .optional(),
});

/**
 * Zod schema for POST /payroll/preview payload
 */
export const payrollPreviewRequestSchema = z.object({
  payMonth: z.coerce
    .number({ invalid_type_error: 'Vui lòng chọn tháng' })
    .int('Tháng phải là số nguyên')
    .min(1, 'Tháng từ 1 đến 12')
    .max(12, 'Tháng từ 1 đến 12'),
  payYear: z.coerce
    .number({ invalid_type_error: 'Vui lòng nhập năm' })
    .int('Năm phải là số nguyên')
    .min(2000, 'Năm từ 2000 đến 2100')
    .max(2100, 'Năm từ 2000 đến 2100'),
});

/**
 * Helper to validate decimal places (max 2 decimals)
 */
const isValidTwoDecimalNumber = (val: number | string): boolean => {
  const str = String(val);
  const parts = str.split('.');
  return parts.length <= 1 || parts[1].length <= 2;
};

/**
 * Schema for manual row adjustment (advance, commissionBonus, note)
 */
export const payrollManualInputSchema = z.object({
  advance: z.coerce
    .number({ invalid_type_error: 'Tạm ứng phải là số' })
    .min(0, 'Tạm ứng không được âm')
    .max(9999999999.99, 'Tạm ứng không được vượt quá 9.999.999.999,99')
    .refine(isValidTwoDecimalNumber, {
      message: 'Tạm ứng tối đa 2 chữ số thập phân',
    }),
  commissionBonus: z.coerce
    .number({ invalid_type_error: 'Hoa hồng phải là số' })
    .min(0, 'Hoa hồng không được âm')
    .max(9999999999.99, 'Hoa hồng không được vượt quá 9.999.999.999,99')
    .refine(isValidTwoDecimalNumber, {
      message: 'Hoa hồng tối đa 2 chữ số thập phân',
    }),
  note: z
    .string()
    .trim()
    .max(500, 'Ghi chú tối đa 500 ký tự')
    .optional()
    .nullable(),
});

/**
 * Schema for POST /payroll/close payload
 */
export const payrollCloseRequestSchema = z.object({
  payMonth: z.coerce
    .number()
    .int()
    .min(1)
    .max(12),
  payYear: z.coerce
    .number()
    .int()
    .min(2000)
    .max(2100),
  rows: z
    .array(
      z.object({
        userId: z.number().int().min(1),
        advance: z
          .number()
          .min(0)
          .max(9999999999.99)
          .refine(isValidTwoDecimalNumber, 'Tối đa 2 chữ số thập phân'),
        commissionBonus: z
          .number()
          .min(0)
          .max(9999999999.99)
          .refine(isValidTwoDecimalNumber, 'Tối đa 2 chữ số thập phân'),
        note: z.string().trim().max(500).optional(),
      }),
    )
    .min(1, 'Danh sách chốt không được rỗng')
    .max(500, 'Tối đa 500 dòng mỗi lần chốt'),
});

/**
 * Schema for POST /payroll/unlock payload
 * Reason is strictly REQUIRED and must be at least 10 characters.
 */
export const payrollUnlockRequestSchema = z.object({
  payMonth: z.coerce
    .number()
    .int()
    .min(1)
    .max(12),
  payYear: z.coerce
    .number()
    .int()
    .min(2000)
    .max(2100),
  reason: z
    .string({ required_error: 'Vui lòng nhập lý do hủy chốt' })
    .trim()
    .min(10, 'Lý do hủy chốt phải có ít nhất 10 ký tự')
    .max(500, 'Lý do hủy chốt tối đa 500 ký tự'),
});

export type PayrollPreviewRequestValues = z.infer<typeof payrollPreviewRequestSchema>;
export type PayrollManualInputValues = z.infer<typeof payrollManualInputSchema>;
export type PayrollCloseRequestValues = z.infer<typeof payrollCloseRequestSchema>;
export type PayrollUnlockRequestValues = z.infer<typeof payrollUnlockRequestSchema>;
