import type { AxiosRequestConfig } from 'axios';
import { z } from 'zod';
import type {
  AcceptancePayload,
  AcceptanceRecordItem,
  AssignTeamPayload,
  AssignTeamResponse,
  CancelRequestPayload,
  CheckPayosResult,
  ConfirmPaymentPayload,
  CreateAcceptanceRecordPayload,
  CreateHotlineRequestPayload,
  CreateInvoicePayload,
  FollowUpVisitResponse,
  InvoiceRecordItem,
  MaterialWarrantyItem,
  OfficeBillDetailResponse,
  OfficeListFilterParams,
  OfficeRequestItem,
  OfficeRequestListResponse,
  RequestAssignmentItem,
  RequestAssignmentListResponse,
  ReplaceMaterialWarrantyPayload,
  RescheduleFollowUpPayload,
  ReworkPayload,
  ScheduleFollowUpPayload,
  TechnicianCandidate,
  UpdateAcceptanceRecordPayload,
  UpdateInvoicePayload,
  UpdateMaterialWarrantyPayload,
  VoidMaterialWarrantyPayload,
  WarrantyDecisionPayload,
  WarrantyDecisionResponse,
} from '../types/order.types';

interface OrdersTransport {
  get<T>(url: string, config?: AxiosRequestConfig): Promise<T>;
  post<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T>;
  put<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T>;
  patch<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T>;
  delete<T>(url: string, config?: AxiosRequestConfig): Promise<T>;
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
      if (params.customer_id)
        cleanParams.customer_id = Number(params.customer_id);
      if (params.customer_user_id)
        cleanParams.customer_user_id = Number(params.customer_user_id);
      if (params.page && params.page >= 1) cleanParams.page = params.page;
      if (params.limit && params.limit >= 1) cleanParams.limit = params.limit;
      if (params.sort && ['created_at', 'updated_at', 'preferred_time', 'request_code'].includes(params.sort)) {
        cleanParams.sort = params.sort;
      }
      if (params.order && ['asc', 'desc'].includes(params.order)) {
        cleanParams.order = params.order;
      }
      return http.get<OfficeRequestListResponse>('/office/requests/all', {
        params: cleanParams,
        signal,
      });
    },
    detail: async (id: number | string, signal?: AbortSignal) =>
      unwrapOrder(
        await http.get<OrderResponse>(`/office/requests/${id}`, { signal }),
      ),
    getBill: (id: number | string, signal?: AbortSignal) =>
      http.get<OfficeBillDetailResponse>(`/office/requests/${id}/bill`, {
        signal,
      }),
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
    /** GET /office/requests/:id/assignments — lịch sử phân công (chỉ văn phòng), cũ → mới. */
    assignments: async (
      id: number | string,
      signal?: AbortSignal,
    ): Promise<RequestAssignmentItem[]> => {
      const res = await http.get<RequestAssignmentListResponse>(
        `/office/requests/${id}/assignments`,
        { signal },
      );
      return Array.isArray(res?.items) ? res.items : [];
    },
    /** POST /office/requests/:id/assign — `reason` (≤500 ký tự) được backend ghi vào lịch sử trạng thái. */
    assign: (
      id: number | string,
      technicianId: number | string,
      reason?: string | null,
    ) => {
      const cleanReason = reason?.trim().slice(0, 500);
      return http.post<OfficeRequestItem>(`/office/requests/${id}/assign`, {
        technician_id: Number(technicianId),
        ...(cleanReason ? { reason: cleanReason } : {}),
      });
    },
    confirmPayment: (id: number | string, payload: ConfirmPaymentPayload) =>
      http.post<{ request_status: string }>(
        `/office/requests/${id}/payments/confirm`,
        payload,
      ),
    checkPayos: (id: number | string) =>
      http.post<CheckPayosResult>(`/office/requests/${id}/payments/check-payos`),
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
      http.post<WarrantyDecisionResponse>(
        `/office/requests/${id}/warranty-decision`,
        payload,
      ),
    // Acceptance Records (SUC-089 -> 091)
    listAcceptanceRecords: (id: number | string, signal?: AbortSignal) =>
      http.get<{ items: AcceptanceRecordItem[] }>(
        `/office/requests/${id}/acceptance-records`,
        { signal },
      ),
    createAcceptanceRecord: (
      id: number | string,
      payload: CreateAcceptanceRecordPayload,
    ) =>
      http.post<{ acceptance_record: AcceptanceRecordItem }>(
        `/office/requests/${id}/acceptance-records`,
        payload,
      ),
    updateAcceptanceRecord: (
      id: number | string,
      recordId: number | string,
      payload: UpdateAcceptanceRecordPayload,
    ) =>
      http.patch<{ acceptance_record: AcceptanceRecordItem }>(
        `/office/requests/${id}/acceptance-records/${recordId}`,
        payload,
      ),
    // Invoices (SUC-092 -> 093)
    listInvoices: (id: number | string, signal?: AbortSignal) =>
      http.get<{ items: InvoiceRecordItem[] }>(
        `/office/requests/${id}/invoices`,
        { signal },
      ),
    createInvoice: (id: number | string, payload: CreateInvoicePayload) =>
      http.post<{ invoice: InvoiceRecordItem }>(
        `/office/requests/${id}/invoices`,
        payload,
      ),
    updateInvoice: (
      id: number | string,
      invoiceId: number | string,
      payload: UpdateInvoicePayload,
    ) =>
      http.patch<{ invoice: InvoiceRecordItem }>(
        `/office/requests/${id}/invoices/${invoiceId}`,
        payload,
      ),
    scheduleFollowUp: (id: number | string, payload: ScheduleFollowUpPayload) =>
      http.post<FollowUpVisitResponse>(
        `/office/requests/${id}/follow-up-visit`,
        payload,
      ),
    rescheduleFollowUp: (
      id: number | string,
      payload: RescheduleFollowUpPayload,
    ) =>
      http.patch<FollowUpVisitResponse>(
        `/office/requests/${id}/follow-up-visit`,
        payload,
      ),
    // Material Warranties (Phần 33)
    updateMaterialWarranty: (
      warrantyId: number | string,
      payload: UpdateMaterialWarrantyPayload,
    ) =>
      http
        .patch<{ success: boolean; warranty: MaterialWarrantyItem }>(
          `/material-warranties/${warrantyId}`,
          payload,
        )
        .catch(() =>
          http.put<{ success: boolean; warranty: MaterialWarrantyItem }>(
            `/material-warranties/${warrantyId}`,
            payload,
          ),
        ),
    replaceMaterialWarranty: (
      warrantyId: number | string,
      payload: ReplaceMaterialWarrantyPayload,
    ) =>
      http.post<{ success: boolean; warranty: MaterialWarrantyItem }>(
        `/material-warranties/${warrantyId}/replace`,
        payload,
      ),
    voidMaterialWarranty: (
      warrantyId: number | string,
      payload: VoidMaterialWarrantyPayload,
    ) =>
      http.post<{ success: boolean; warranty: MaterialWarrantyItem }>(
        `/material-warranties/${warrantyId}/void`,
        payload,
      ),
    // Team Assignment (Phần 31 - 25/11/2026)
    assignTeam: (id: number | string, payload: AssignTeamPayload) =>
      http.post<AssignTeamResponse>(`/office/requests/${id}/assign-team`, payload),
    removeSupportTechnician: (
      requestId: number | string,
      supportId: number | string,
    ) =>
      http.delete<{ success: boolean }>(
        `/office/requests/${requestId}/support-technicians/${supportId}`,
      ),
    // Sổ Thẻ Bảo Hành Điện Tử (Backend 01/12/2026)
    listWarranties: (signal?: AbortSignal) =>
      http.get<unknown>('/office/warranties', { signal }),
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
