import type { AxiosRequestConfig } from 'axios';
import { z } from 'zod';
import type {
  AcceptancePayload,
  CancelRequestPayload,
  ConfirmPaymentPayload,
  CreateHotlineRequestPayload,
  OfficeListFilterParams,
  OfficeRequestItem,
  OfficeRequestListResponse,
  ReworkPayload,
  TechnicianCandidate,
  WarrantyDecisionPayload,
} from '../types/order.types';

interface OrdersTransport {
  get<T>(url: string, config?: AxiosRequestConfig): Promise<T>;
  post<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T>;
}

type OrderResponse = OfficeRequestItem | { request: OfficeRequestItem };
const unwrapOrder = (response: OrderResponse) =>
  'request' in response ? response.request : response;
const ReceiptSchema = z.union([
  z.object({ attachment: z.object({ image_url: z.string().trim().min(1) }) }),
  z.object({ image_url: z.string().trim().min(1) }),
]);

/** Production API: errors always reject; no mock/localStorage fallback. */
export function createOfficeOrdersApi(http: OrdersTransport) {
  return {
    list: (params: OfficeListFilterParams = {}, signal?: AbortSignal) => {
      const cleanParams: Record<string, unknown> = {};
      if (params.status && params.status !== 'ALL')
        cleanParams.status = params.status;
      if (params.search?.trim())
        cleanParams.search = params.search.trim().slice(0, 100);
      if (params.source && String(params.source) !== 'ALL')
        cleanParams.source = params.source;
      if (params.request_type && String(params.request_type) !== 'ALL')
        cleanParams.request_type = params.request_type;
      if (params.page && params.page >= 1) cleanParams.page = params.page;
      if (params.limit && params.limit >= 1) cleanParams.limit = params.limit;
      return http.get<OfficeRequestListResponse>('/office/requests/all', {
        params: cleanParams,
        signal,
      });
    },
    detail: async (id: number | string, signal?: AbortSignal) =>
      unwrapOrder(
        await http.get<OrderResponse>(`/office/requests/${id}`, { signal }),
      ),
    createHotline: async (payload: CreateHotlineRequestPayload) =>
      unwrapOrder(await http.post<OrderResponse>('/office/requests', payload)),
    cancel: (id: number | string, payload: CancelRequestPayload) =>
      http.post<{ request_id: number; request_status: string }>(
        `/office/requests/${id}/cancel`,
        payload,
      ),
    candidates: (id: number | string, signal?: AbortSignal) =>
      http.get<TechnicianCandidate[]>(`/office/requests/${id}/candidates`, {
        signal,
      }),
    assign: (id: number | string, technicianId: number | string) =>
      http.post<OfficeRequestItem>(`/office/requests/${id}/assign`, {
        technician_id: Number(technicianId),
      }),
    confirmPayment: (id: number | string, payload: ConfirmPaymentPayload) =>
      http.post<{ request_status: string }>(
        `/office/requests/${id}/payments/confirm`,
        payload,
      ),
    acceptance: (id: number | string, payload: AcceptancePayload) =>
      http.post<{ request_status: string }>(
        `/office/requests/${id}/acceptance`,
        payload,
      ),
    createRework: (id: number | string, payload: ReworkPayload) =>
      http.post<{ request: OfficeRequestItem; original_technician: unknown }>(
        `/office/requests/${id}/rework`,
        payload,
      ),
    warrantyDecision: (id: number | string, payload: WarrantyDecisionPayload) =>
      http.post<{ request_status: string }>(
        `/office/requests/${id}/warranty-decision`,
        payload,
      ),
    getUploadUrl: async (
      attachmentId: number | string,
      signal?: AbortSignal,
    ): Promise<string> => {
      const raw = await http.get<unknown>(`/uploads/${attachmentId}`, {
        signal,
      });
      const result = ReceiptSchema.safeParse(raw);
      if (!result.success)
        throw new Error('Máy chủ không trả về đường dẫn biên lai hợp lệ.');
      return 'attachment' in result.data
        ? result.data.attachment.image_url
        : result.data.image_url;
    },
  };
}
