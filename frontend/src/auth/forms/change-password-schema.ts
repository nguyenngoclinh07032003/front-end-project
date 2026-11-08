import { z } from 'zod';

export const getChangePasswordSchema = () =>
  z
    .object({
      currentPassword: z
        .string()
        .min(1, 'Vui lòng nhập mật khẩu hiện tại')
        .max(64, 'Mật khẩu không vượt quá 64 ký tự'),
      newPassword: z
        .string()
        .min(8, 'Mật khẩu mới phải có ít nhất 8 ký tự')
        .max(64, 'Mật khẩu mới không vượt quá 64 ký tự'),
      confirmPassword: z
        .string()
        .min(1, 'Vui lòng xác nhận mật khẩu mới')
        .max(64, 'Mật khẩu không vượt quá 64 ký tự'),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
      message: 'Xác nhận mật khẩu không khớp',
      path: ['confirmPassword'],
    })
    .refine((data) => data.newPassword !== data.currentPassword, {
      message: 'Mật khẩu mới phải khác mật khẩu hiện tại',
      path: ['newPassword'],
    });
export type ChangePasswordSchemaType = z.infer<
  ReturnType<typeof getChangePasswordSchema>
>;
