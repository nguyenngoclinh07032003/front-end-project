import { z } from 'zod';

export const createCustomerSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(1, 'Tên người dùng là bắt buộc')
      .max(100, 'Tên người dùng tối đa 100 ký tự')
      .refine((v) => !v.includes('@'), 'Tên người dùng không được chứa ký tự "@"'),
    email: z
      .string()
      .trim()
      .min(1, 'Email là bắt buộc')
      .email('Email không đúng định dạng'),
    password: z
      .string()
      .min(8, 'Mật khẩu phải từ 8 đến 64 ký tự')
      .max(64, 'Mật khẩu phải từ 8 đến 64 ký tự'),
    confirm_password: z.string().min(1, 'Vui lòng xác nhận mật khẩu'),
    full_name: z
      .string()
      .trim()
      .min(1, 'Họ và tên là bắt buộc')
      .max(200, 'Họ và tên tối đa 200 ký tự'),
    phone: z
      .string()
      .trim()
      .min(1, 'Số điện thoại là bắt buộc')
      .regex(
        /^\+?[0-9]{9,15}$/,
        'Số điện thoại phải từ 9 đến 15 chữ số (có thể bắt đầu bằng "+")',
      ),
    address: z
      .string()
      .trim()
      .max(500, 'Địa chỉ tối đa 500 ký tự')
      .refine(
        (val) => val === '' || val.length >= 5,
        'Địa chỉ nếu nhập phải từ 5 đến 500 ký tự',
      )
      .optional()
      .or(z.literal('')),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirm_password'],
  });

export type CreateCustomerFormValues = z.infer<typeof createCustomerSchema>;

