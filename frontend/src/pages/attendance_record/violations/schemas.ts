import { z } from 'zod';

export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const violationFormSchema = z.object({
  userId: z.coerce
    .number({ invalid_type_error: 'Vui lòng chọn nhân viên' })
    .int('ID nhân viên phải là số nguyên')
    .min(1, 'Vui lòng chọn nhân viên'),
  violationDate: z
    .string()
    .trim()
    .regex(DATE_REGEX, 'Ngày vi phạm phải theo định dạng YYYY-MM-DD (VD: 2026-09-10)'),
  fineAmount: z.coerce
    .number({ invalid_type_error: 'Vui lòng nhập số tiền phạt' })
    .min(0, 'Tiền phạt không được âm (cho phép 0 ₫ để nhắc nhở)')
    .refine(
      (val) => {
        const parts = val.toString().split('.');
        return parts.length === 1 || parts[1].length <= 2;
      },
      { message: 'Tiền phạt tối đa 2 chữ số thập phân' },
    ),
  description: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập lý do/mô tả vi phạm')
    .max(500, 'Mô tả vi phạm tối đa 500 ký tự'),
});

export type ViolationFormValues = z.infer<typeof violationFormSchema>;

/**
 * Validate date range: returns error message if 'to' is earlier than 'from'
 */
export function validateDateRange(
  from?: string | null,
  to?: string | null,
): string | null {
  if (!from || !to) return null;
  if (to < from) {
    return 'Ngày kết thúc (Đến ngày) không được trước ngày bắt đầu (Từ ngày).';
  }
  return null;
}
