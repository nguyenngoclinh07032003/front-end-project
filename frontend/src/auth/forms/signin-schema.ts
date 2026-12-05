import { z } from 'zod';

export const getSigninSchema = () => {
  return z.object({
    identifier: z
      .string()
      .trim()
      .min(1, { message: 'Vui lòng nhập email hoặc tên đăng nhập' })
      .max(120, { message: 'Tên đăng nhập không vượt quá 120 ký tự' }),
    password: z
      .string()
      .min(1, { message: 'Vui lòng nhập mật khẩu' })
      .max(64, { message: 'Mật khẩu không vượt quá 64 ký tự' }),
    rememberMe: z.boolean().optional(),
  });
};

export type SigninSchemaType = z.infer<ReturnType<typeof getSigninSchema>>;
