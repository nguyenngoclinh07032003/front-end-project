import { api } from '@/lib/axios.config';
import type {
  CourseraAccount,
  CreateCustomerAccountDto,
  CreateCustomerOrderDto,
  CredentialCheckDto,
  CustomerAccountListResponse,
  CustomerOrderItem,
  CustomerOrderListResponse,
  ImportConfirmResponse,
  ImportPreviewResponse,
  UpdateCustomerAccountDto,
  UpdateCustomerOrderDto,
} from '../types';

type ListParams = Record<string, unknown>;

/** Pure HTTP layer for customer orders. */
export const customerOrdersApi = {
  list: (params: ListParams, signal?: AbortSignal) =>
    api.get<CustomerOrderListResponse>('/coursera/customer-orders', { params, signal }),

  /** May create a new customer account (inline `account` / legacy fields) */
  create: (dto: CreateCustomerOrderDto) =>
    api.post<CustomerOrderItem>('/coursera/customer-orders', dto),

  /** Changing customerName/courseraAccount/password updates the shared account */
  update: (id: number, dto: UpdateCustomerOrderDto | { note: string | null }) =>
    api.patch<CustomerOrderItem>(`/coursera/customer-orders/${id}`, dto),

  importPreview: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post<ImportPreviewResponse>('/coursera/customer-orders/import/preview', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  /** IMPORT_EXPIRED when the ticket is stale/used */
  importConfirm: (importId: string) =>
    api.post<ImportConfirmResponse>('/coursera/customer-orders/import/confirm', { importId }),
};

/** Pure HTTP layer for shared Coursera customer accounts. */
export const customerAccountsApi = {
  list: (params: ListParams, signal?: AbortSignal) =>
    api.get<CustomerAccountListResponse>('/coursera/customer-accounts', { params, signal }),

  /** 409 DUPLICATE_RESOURCE */
  create: (dto: CreateCustomerAccountDto) =>
    api.post<CourseraAccount>('/coursera/customer-accounts', dto),

  /** ACCOUNT_NOTHING_TO_UPDATE / DUPLICATE_RESOURCE */
  update: (id: number, dto: UpdateCustomerAccountDto) =>
    api.patch<CourseraAccount>(`/coursera/customer-accounts/${id}`, dto),

  /** ACCOUNT_HAS_NO_PASSWORD */
  credentialCheck: (id: number, dto: CredentialCheckDto) =>
    api.post<CourseraAccount>(`/coursera/customer-accounts/${id}/credential-check`, dto),
};
