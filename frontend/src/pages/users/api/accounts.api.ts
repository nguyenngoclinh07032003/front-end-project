import { api } from '@/lib/axios.config';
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
};

