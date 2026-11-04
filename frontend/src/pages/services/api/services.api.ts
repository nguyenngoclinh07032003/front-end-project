import { api } from '@/lib/axios.config';
import { parseServiceCatalog } from './services-response';

export const servicesApi = {
  list: async (signal?: AbortSignal) =>
    parseServiceCatalog(await api.get<unknown>('/services', { signal })),
};
