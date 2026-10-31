import { z } from 'zod';

export const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const shiftFormSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(1, 'Mã ca không được để trống')
      .max(5, 'Mã ca tối đa 5 ký tự'),
    name: z
      .string()
      .trim()
      .min(1, 'Tên ca không được để trống')
      .max(50, 'Tên ca tối đa 50 ký tự'),
    startTime: z
      .string()
      .regex(TIME_REGEX, 'Giờ bắt đầu phải theo định dạng HH:mm (VD: 08:00)'),
    endTime: z
      .string()
      .regex(TIME_REGEX, 'Giờ kết thúc phải theo định dạng HH:mm (VD: 17:00)'),
    sortOrder: z.coerce
      .number()
      .int('Thứ tự phải là số nguyên')
      .min(0, 'Thứ tự sắp xếp phải ≥ 0')
      .default(0),
    isActive: z.boolean().default(true),
  })
  .refine((data) => data.startTime !== data.endTime, {
    message: 'Giờ bắt đầu và giờ kết thúc không được trùng nhau (ca 0 phút)',
    path: ['endTime'],
  });

export type ShiftFormValues = z.infer<typeof shiftFormSchema>;

/**
 * Preview helper to compute duration and crossesMidnight from start/end times in UI
 */
export function computeShiftPreview(startTime?: string, endTime?: string) {
  if (!startTime || !endTime || !TIME_REGEX.test(startTime) || !TIME_REGEX.test(endTime)) {
    return null;
  }

  const [sH, sM] = startTime.split(':').map(Number);
  const [eH, eM] = endTime.split(':').map(Number);

  const startTotal = sH * 60 + sM;
  const endTotal = eH * 60 + eM;

  if (startTotal === endTotal) {
    return {
      durationMinutes: 0,
      crossesMidnight: false,
      isZeroLength: true,
    };
  }

  if (endTotal > startTotal) {
    return {
      durationMinutes: endTotal - startTotal,
      crossesMidnight: false,
      isZeroLength: false,
    };
  }

  // Crosses midnight (night shift)
  return {
    durationMinutes: 24 * 60 - startTotal + endTotal,
    crossesMidnight: true,
    isZeroLength: false,
  };
}
