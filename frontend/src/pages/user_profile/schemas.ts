import { z } from 'zod';
import { getChangePasswordSchema } from '@/auth/forms/change-password-schema';

function normalizePhoneInput(val: string): string {
  const cleaned = val.trim().replace(/[\s.-]+/g, '');
  if (cleaned.startsWith('+84')) return `0${cleaned.slice(3)}`;
  if (cleaned.startsWith('84') && cleaned.length === 11) return `0${cleaned.slice(2)}`;
  return cleaned;
}

function normalizeWhitespace(val: string): string {
  return val.trim().replace(/\s+/g, ' ');
}

export const profileFormSchema = z.object({
  phone: z
    .string()
    .transform((val) => normalizePhoneInput(val))
    .pipe(
      z
        .string()
        .regex(
          /^0[0-9]{9,10}$/,
          'Số điện thoại không hợp lệ (gồm 10–11 chữ số, bắt đầu bằng 0 hoặc +84)',
        )
        .or(z.literal('')),
    )
    .nullable()
    .optional(),
  avatarUrl: z
    .string()
    .trim()
    .max(255, 'Avatar URL không vượt quá 255 ký tự')
    .or(z.literal(''))
    .nullable()
    .optional(),
  idCardNumber: z
    .string()
    .transform((val) => val.trim().replace(/[\s-]+/g, ''))
    .pipe(
      z
        .string()
        .regex(/^([0-9]{9}|[0-9]{12})$/, 'CMND/CCCD phải đúng 9 hoặc 12 chữ số')
        .or(z.literal('')),
    )
    .nullable()
    .optional(),
  dateOfBirth: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
        const d = new Date(`${val}T00:00:00`);
        if (isNaN(d.getTime())) return false;
        const now = new Date();
        return d <= now && d.getFullYear() >= 1900;
      },
      'Ngày sinh không hợp lệ (không được vượt quá ngày hiện tại)',
    )
    .nullable()
    .optional(),
  address: z
    .string()
    .transform((val) => normalizeWhitespace(val))
    .pipe(z.string().max(500, 'Địa chỉ không vượt quá 500 ký tự'))
    .nullable()
    .optional(),
  bankAccount: z
    .string()
    .transform((val) => val.trim().replace(/[\s.-]+/g, ''))
    .pipe(
      z
        .string()
        .regex(
          /^[0-9]{6,30}$/,
          'Số tài khoản ngân hàng chỉ gồm chữ số (6–30 ký tự)',
        )
        .or(z.literal('')),
    )
    .nullable()
    .optional(),
  bankName: z
    .string()
    .transform((val) => normalizeWhitespace(val))
    .pipe(z.string().max(100, 'Tên ngân hàng không vượt quá 100 ký tự'))
    .nullable()
    .optional(),
});

export type ProfileFormValues = z.infer<typeof profileFormSchema>;

export const changePasswordSchema = getChangePasswordSchema();

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

export const verifyEmailSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^[0-9]{6}$/, 'Mã xác thực gồm đúng 6 chữ số'),
});

export type VerifyEmailFormValues = z.infer<typeof verifyEmailSchema>;

/**
 * Clean and format profile fields before sending to API:
 * 1. dateOfBirth cut to YYYY-MM-DD
 * 2. bankAccount strip spaces and dashes
 * 3. "" converted to null
 */
export function sanitizeProfilePayload(
  values: ProfileFormValues,
  canEditAll: boolean,
) {
  const sanitizeValue = (val: string | null | undefined): string | null => {
    if (val === undefined || val === null) return null;
    const trimmed = String(val).trim();
    return trimmed === '' ? null : trimmed;
  };

  let formattedDob: string | null = null;
  if (values.dateOfBirth) {
    const dobStr = String(values.dateOfBirth).trim();
    if (dobStr.includes('T')) {
      formattedDob = dobStr.split('T')[0];
    } else if (dobStr.length >= 10) {
      formattedDob = dobStr.slice(0, 10);
    } else {
      formattedDob = dobStr || null;
    }
  }

  const base = {
    phone: values.phone ? sanitizeValue(normalizePhoneInput(values.phone)) : null,
    avatarUrl: sanitizeValue(values.avatarUrl),
    dateOfBirth: formattedDob,
    address: values.address ? sanitizeValue(normalizeWhitespace(values.address)) : null,
  };

  if (!canEditAll) {
    // Only 4 fields can be updated when lacking users:update permission
    return { profile: base };
  }

  // With users:update permission, can update all 7 fields
  const cleanIdCard = values.idCardNumber
    ? sanitizeValue(values.idCardNumber.replace(/[\s-]+/g, ''))
    : null;
  const cleanBankAccount = values.bankAccount
    ? sanitizeValue(values.bankAccount.replace(/[\s.-]+/g, ''))
    : null;

  return {
    profile: {
      ...base,
      idCardNumber: cleanIdCard,
      bankAccount: cleanBankAccount,
      bankName: values.bankName ? sanitizeValue(normalizeWhitespace(values.bankName)) : null,
    },
  };
}
