import { hrmss } from '@/lib/axios.config';
import { createOfficeOrdersApi } from './orders-api-client';

export const officeOrdersApi = createOfficeOrdersApi(hrmss);
