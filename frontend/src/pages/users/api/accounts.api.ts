import { api } from '@/lib/axios.config';
import type {
  CreatedInternalAccount,
  InternalAccountForm,
} from '../internal-account-schema';
import {
  normalizeAccountList,
  type AccountFilterParams,
} from './accounts-response';

export const accountsApi = {
  list: async (params: AccountFilterParams, signal?: AbortSignal) =>
    normalizeAccountList(
      await api.get<unknown>('/admin/accounts', { params, signal }),
      params.page,
      params.limit,
    ),
  create: async (payload: InternalAccountForm) => {
    const response = await api.post<{ data: CreatedInternalAccount }>(
      '/admin/accounts',
      payload,
    );
    if (!response.data?.account?.user_id) {
      throw new Error('Response tạo tài khoản thiếu account.user_id.');
    }
    return response.data;
  },
};
