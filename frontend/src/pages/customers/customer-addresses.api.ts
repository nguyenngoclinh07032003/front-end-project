import { hrmss } from '@/lib/axios.config';
import {
  CustomerAddress,
  CustomerAddressInput,
  CustomerAddressSchema,
} from '@/schemas/customer-address.schemas';
import { z } from 'zod';

export const customerAddressesApi = {
  list: async (signal?: AbortSignal): Promise<CustomerAddress[]> => {
    const raw = await hrmss.get<unknown>('/customer/addresses', { signal });
    return z.array(CustomerAddressSchema).parse(raw);
  },

  create: async (data: CustomerAddressInput): Promise<CustomerAddress> => {
    const raw = await hrmss.post<unknown>('/customer/addresses', data);
    return CustomerAddressSchema.parse(raw);
  },

  update: async (
    id: string | number,
    data: Partial<CustomerAddressInput>,
  ): Promise<CustomerAddress> => {
    const raw = await hrmss.patch<unknown>(`/customer/addresses/${id}`, data);
    return CustomerAddressSchema.parse(raw);
  },

  delete: async (id: string | number): Promise<void> => {
    await hrmss.delete(`/customer/addresses/${id}`);
  },
};

