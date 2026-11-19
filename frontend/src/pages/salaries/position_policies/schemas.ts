import { z } from 'zod';

export const positionPolicyFormSchema = z.object({
  positionId: z.coerce.number().positive('Vui lòng chọn chức vụ'),
  weekdayRate: z.coerce.number().min(0, 'Đơn giá ngày thường không được âm'),
  sundayRate: z.coerce.number().min(0, 'Đơn giá chủ nhật không được âm'),
  allowance: z.coerce.number().min(0, 'Phụ cấp trách nhiệm không được âm'),
  attendanceBonus: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
    z.number().min(0, 'Thưởng chuyên cần không được âm').nullable(),
  ),
  effectiveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày hiệu lực phải có định dạng YYYY-MM-DD'),
  note: z.string().max(500, 'Ghi chú tối đa 500 ký tự').optional(),
});

export type PositionPolicyFormValues = z.infer<typeof positionPolicyFormSchema>;
