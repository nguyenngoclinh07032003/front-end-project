import { z } from 'zod';

export const createAttendanceBonusSchema = z.object({
  userId: z
    .number({
      required_error: 'Vui lòng chọn nhân viên',
      invalid_type_error: 'Vui lòng chọn nhân viên',
    })
    .int('ID nhân viên phải là số nguyên')
    .min(1, 'Vui lòng chọn nhân viên'),
  bonusAmount: z
    .number({
      required_error: 'Vui lòng nhập mức thưởng',
      invalid_type_error: 'Mức thưởng phải là số',
    })
    .min(0, 'Mức thưởng phải lớn hơn hoặc bằng 0')
    .max(9999999999.99, 'Mức thưởng không được vượt quá 9.999.999.999,99')
    .refine(
      (val) => {
        const parts = val.toString().split('.');
        return !parts[1] || parts[1].length <= 2;
      },
      { message: 'Mức thưởng tối đa 2 chữ số thập phân' },
    ),
  effectiveDate: z
    .string({
      required_error: 'Vui lòng chọn ngày hiệu lực',
    })
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày hiệu lực phải có định dạng YYYY-MM-DD'),
  note: z
    .string()
    .max(1000, 'Ghi chú tối đa 1000 ký tự')
    .optional()
    .nullable(),
});

export type CreateAttendanceBonusFormData = z.infer<typeof createAttendanceBonusSchema>;

export const updateAttendanceBonusSchema = z
  .object({
    bonusAmount: z
      .number({
        invalid_type_error: 'Mức thưởng phải là số',
      })
      .min(0, 'Mức thưởng phải lớn hơn hoặc bằng 0')
      .max(9999999999.99, 'Mức thưởng không được vượt quá 9.999.999.999,99')
      .refine(
        (val) => {
          if (val === undefined) return true;
          const parts = val.toString().split('.');
          return !parts[1] || parts[1].length <= 2;
        },
        { message: 'Mức thưởng tối đa 2 chữ số thập phân' },
      )
      .optional(),
    effectiveDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày hiệu lực phải có định dạng YYYY-MM-DD')
      .optional(),
    note: z
      .string()
      .max(1000, 'Ghi chú tối đa 1000 ký tự')
      .optional()
      .nullable(),
  })
  .refine(
    (data) => {
      // Must have at least one field defined to avoid ATTENDANCE_BONUS_NOTHING_TO_UPDATE (422)
      return (
        data.bonusAmount !== undefined ||
        data.effectiveDate !== undefined ||
        data.note !== undefined
      );
    },
    {
      message: 'Vui lòng thay đổi ít nhất một trường thông tin',
    },
  );

export type UpdateAttendanceBonusFormData = z.infer<typeof updateAttendanceBonusSchema>;
