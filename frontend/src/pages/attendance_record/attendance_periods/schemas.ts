import { z } from 'zod';

export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const attendancePeriodFormSchema = z
  .object({
    payMonth: z.coerce
      .number({ invalid_type_error: 'Vui lòng chọn tháng' })
      .int('Tháng phải là số nguyên')
      .min(1, 'Tháng phải từ 1 đến 12')
      .max(12, 'Tháng phải từ 1 đến 12'),
    payYear: z.coerce
      .number({ invalid_type_error: 'Vui lòng nhập năm' })
      .int('Năm phải là số nguyên')
      .min(2000, 'Năm hợp lệ từ 2000 đến 2100')
      .max(2100, 'Năm hợp lệ từ 2000 đến 2100'),
    periodStart: z
      .string()
      .trim()
      .regex(DATE_REGEX, 'Ngày bắt đầu phải có định dạng YYYY-MM-DD (VD: 2026-08-26)'),
    periodEnd: z
      .string()
      .trim()
      .regex(DATE_REGEX, 'Ngày kết thúc phải có định dạng YYYY-MM-DD (VD: 2026-09-25)'),
    minShiftsForBonus: z.coerce
      .number({ invalid_type_error: 'Vui lòng nhập số ca tối thiểu' })
      .int('Số ca tối thiểu phải là số nguyên')
      .min(0, 'Số ca tối thiểu không được âm'),
    bonusAmount: z.coerce
      .number({ invalid_type_error: 'Vui lòng nhập mức tiền thưởng' })
      .min(0, 'Mức thưởng không được âm')
      .refine(
        (val) => {
          const parts = val.toString().split('.');
          return parts.length === 1 || parts[1].length <= 2;
        },
        { message: 'Mức thưởng tối đa 2 chữ số thập phân' },
      ),
    maxErrorsForAllowance: z.coerce
      .number({ invalid_type_error: 'Vui lòng nhập số lần vi phạm tối đa' })
      .int('Số lần vi phạm phải là số nguyên')
      .min(0, 'Số lần vi phạm không được âm'),
    countSundayInBonus: z.boolean().default(true),
    note: z.string().trim().max(500, 'Ghi chú tối đa 500 ký tự').optional().nullable(),
  })
  .refine(
    (data) => {
      if (!data.periodStart || !data.periodEnd) return true;
      return data.periodEnd >= data.periodStart;
    },
    {
      message: 'Ngày kết thúc kỳ lương phải cùng hoặc sau ngày bắt đầu',
      path: ['periodEnd'],
    },
  );

export type AttendancePeriodFormValues = z.infer<typeof attendancePeriodFormSchema>;

/**
 * Suggest default start and end dates for a given month and year.
 * Standard payroll rule commonly runs from 26th of previous month to 25th of current month.
 */
export function getDefaultPeriodDates(month: number, year: number): {
  periodStart: string;
  periodEnd: string;
} {
  // Previous month calculation
  let prevMonth = month - 1;
  let prevYear = year;
  if (prevMonth === 0) {
    prevMonth = 12;
    prevYear = year - 1;
  }

  const startM = prevMonth.toString().padStart(2, '0');
  const endM = month.toString().padStart(2, '0');

  return {
    periodStart: `${prevYear}-${startM}-26`,
    periodEnd: `${year}-${endM}-25`,
  };
}
