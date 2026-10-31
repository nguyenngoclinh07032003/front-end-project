import { z } from 'zod';

export const getSigninSchema = () => {
  return z.object({
    identifier: z
      .string()
      .trim()
      .min(1, { message: 'Vui lòng nhập email hoặc tên đăng nhập' }),
    password: z.string().min(1, { message: 'Vui lòng nhập mật khẩu' }),
    rememberMe: z.boolean().optional(),
  });
};

export type SigninSchemaType = z.infer<ReturnType<typeof getSigninSchema>>;
