import { z } from 'zod';

export const internalAccountSchema = z
  .object({
    username: z.string().trim().min(1, 'Nhập tên đăng nhập'),
    email: z.string().trim().email('Email không hợp lệ'),
    password: z.string().min(8, 'Mật khẩu phải có ít nhất 8 ký tự'),
    confirm_password: z
      .string()
      .min(8, 'Mật khẩu xác nhận phải có ít nhất 8 ký tự'),
    full_name: z.string().trim().min(1, 'Nhập họ và tên'),
    phone: z.string().trim().min(1, 'Nhập số điện thoại'),
    address: z.string().trim().optional(),
    role: z.enum(['TECHNICIAN', 'OFFICE_STAFF', 'MANAGER', 'ADMIN']),
  })
  .refine((value) => value.password === value.confirm_password, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirm_password'],
  });

export type InternalAccountForm = z.infer<typeof internalAccountSchema>;

export interface CreatedInternalAccount {
  account: {
    user_id: string;
    username: string;
    email: string;
    account_status: string;
    role: {
      role_id: string;
      role_code: InternalAccountForm['role'];
      role_name: string;
    };
  };
  profile: {
    user_id: string;
    full_name: string;
    phone: string;
    address: string | null;
  };
}
