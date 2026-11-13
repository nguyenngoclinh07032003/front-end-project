import { hrmss } from '@/lib/axios.config';
import { CustomerDetailSchema } from './customer-detail-schema';

export interface CreateCustomerDto {
  username: string;
  email: string;
  password: string;
  confirm_password: string;
  full_name: string;
  phone: string;
  address?: string;
}

export interface CreateCustomerResponseData {
  account: {
    user_id: number | string;
    username: string;
    email: string;
    account_status: string;
    role: {
      role_id: number | string;
      role_code: string;
      role_name: string;
    };
  };
  profile: {
    user_id: number | string;
    full_name: string;
    phone: string;
    address?: string | null;
  };
  customer: {
    customer_id: number | string;
    linked_existing: boolean;
  };
}

export const adminCustomersApi = {
  remove: (id: string) =>
    hrmss.delete('/admin/accounts/' + encodeURIComponent(id)),
  detail: async (id: string, signal?: AbortSignal) => {
    const result = CustomerDetailSchema.safeParse(
      await hrmss.get('/admin/accounts/' + encodeURIComponent(id), { signal }),
    );
    if (!result.success)
      throw new Error('Dữ liệu chi tiết khách hàng không đúng định dạng.');
    if (result.data.account.user_id !== id)
      throw new Error(
        'Thông tin tài khoản trả về không khớp khách hàng được chọn.',
      );
    return result.data;
  },
  updateStatus: (id: string, status: 'LOCKED' | 'ACTIVE') =>
    hrmss.patch('/admin/accounts/' + encodeURIComponent(id) + '/status', {
      status,
    }),
  createCustomer: (dto: CreateCustomerDto) =>
    hrmss.post<CreateCustomerResponseData>('/admin/accounts/customers', dto),
};
