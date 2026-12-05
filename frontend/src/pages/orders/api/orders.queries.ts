import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { LOCAL_ERROR_META } from '@/hooks/use-invalidate';
export { queryKeys };
import {
  AcceptancePayload,
  AssignTeamPayload,
  CancelRequestPayload,
  ConfirmPaymentPayload,
  CreateAcceptanceRecordPayload,
  CreateHotlineRequestPayload,
  CreateInvoicePayload,
  OfficeListFilterParams,
  ReplaceMaterialWarrantyPayload,
  RescheduleFollowUpPayload,
  ReworkPayload,
  ScheduleFollowUpPayload,
  UpdateAcceptanceRecordPayload,
  UpdateInvoicePayload,
  UpdateMaterialWarrantyPayload,
  VoidMaterialWarrantyPayload,
  WarrantyDecisionPayload,
} from '../types/order.types';
import { officeOrdersApi } from './orders.api';

export const officeOrderQueryKeys = queryKeys.officeOrders;

export function useOfficeOrders(
  params: OfficeListFilterParams = {},
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: officeOrderQueryKeys.list(params),
    queryFn: ({ signal }) => officeOrdersApi.list(params, signal),
    placeholderData: keepPreviousData,
    enabled: options?.enabled !== undefined ? options.enabled : true,
    staleTime: 10_000,
    retry: (failureCount, error: any) => {
      const status = error?.response?.status;
      if (status === 401 || status === 403 || status === 404) return false;
      return failureCount < 2;
    },
    refetchInterval: (query) => {
      const status = (query.state.error as any)?.response?.status;
      if (status === 401 || status === 403) return false;
      return 30_000; // Polling 30s theo đặc tả SUC-026
    },
    refetchOnWindowFocus: (query) => {
      const status = (query.state.error as any)?.response?.status;
      if (status === 401 || status === 403) return false;
      return true;
    },
  });
}

export function useOfficeOrderDetail(id: number | string | null | undefined) {
  return useQuery({
    queryKey: officeOrderQueryKeys.detail(id || ''),
    queryFn: ({ signal }) => officeOrdersApi.detail(id!, signal),
    enabled: Boolean(id),
    staleTime: 5_000,
    retry: (failureCount, error: any) => {
      const status = error?.response?.status;
      if (status === 401 || status === 403 || status === 404) return false;
      return failureCount < 2;
    },
    refetchInterval: (query) => {
      const status = (query.state.error as any)?.response?.status;
      if (status === 401 || status === 403) return false;
      return 15_000; // Polling 15s khi modal chi tiết đang mở
    },
    refetchOnWindowFocus: (query) => {
      const status = (query.state.error as any)?.response?.status;
      if (status === 401 || status === 403) return false;
      return true;
    },
  });
}

export function useOfficeOrderBill(
  id: number | string | null | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: ['officeOrders', 'bill', id],
    queryFn: ({ signal }) => officeOrdersApi.getBill(id!, signal),
    enabled: Boolean(id) && enabled,
    staleTime: 5_000,
    retry: 1,
  });
}

export function useTechnicianCandidates(
  id: number | string | null | undefined,
) {
  return useQuery({
    queryKey: officeOrderQueryKeys.candidates(id || ''),
    queryFn: ({ signal }) => officeOrdersApi.candidates(id!, signal),
    enabled: Boolean(id),
    staleTime: 15_000,
    retry: false,
    meta: { handleErrorLocally: true },
  });
}

/** Lịch sử phân công thợ của một đơn (chỉ văn phòng): GET /office/requests/:id/assignments. */
export function useRequestAssignments(
  id: number | string | null | undefined,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: officeOrderQueryKeys.assignments(id || ''),
    queryFn: ({ signal }) => officeOrdersApi.assignments(id!, signal),
    enabled: Boolean(id) && (options?.enabled ?? true),
    staleTime: 15_000,
    retry: 1,
  });
}

export function useReceiptImage(
  attachmentId: number | string | null | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: officeOrderQueryKeys.receipt(attachmentId || ''),
    queryFn: ({ signal }) =>
      officeOrdersApi.getUploadUrl(attachmentId!, signal),
    enabled: enabled && Boolean(attachmentId),
    staleTime: 5 * 60 * 1000,
    retry: false,
    meta: { handleErrorLocally: true },
  });
}

export function useAssignOrderTechnician() {
  const qc = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: ({
      id,
      technicianId,
    }: {
      id: number | string;
      technicianId: number | string;
    }) => officeOrdersApi.assign(id, technicianId),
    onSuccess: async (_, { id }) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: officeOrderQueryKeys.assignments(id) }),
        qc.invalidateQueries({ queryKey: queryKeys.officeOrders.all }),
        qc.invalidateQueries({ queryKey: queryKeys.dispatch.all }),
        qc.invalidateQueries({ queryKey: ['office', 'warranties'] }),
      ]);
    },
  });
}

export function useConfirmCounterPayment() {
  const qc = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: ({
      id,
      payload,
    }: {
      id: number | string;
      payload: ConfirmPaymentPayload;
    }) => officeOrdersApi.confirmPayment(id, payload),
    onSuccess: async (_data, { id }) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.officeOrders.all }),
        qc.invalidateQueries({ queryKey: queryKeys.dispatch.all }),
        qc.invalidateQueries({ queryKey: ['officeOrders', 'bill', id] }),
      ]);
    },
  });
}

export function useAcceptanceOrder() {
  const qc = useQueryClient();
  return useMutation({
    retry: false,
    meta: LOCAL_ERROR_META,
    mutationFn: ({
      id,
      payload,
    }: {
      id: number | string;
      payload: AcceptancePayload;
    }) => officeOrdersApi.acceptance(id, payload),
    onSuccess: async (_data, { id }) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.officeOrders.all }),
        qc.invalidateQueries({ queryKey: queryKeys.officeOrders.detail(id) }),
        qc.invalidateQueries({ queryKey: queryKeys.dispatch.all }),
        qc.invalidateQueries({ queryKey: ['officeOrders', 'bill', id] }),
        qc.invalidateQueries({ queryKey: ['officeOrders', 'acceptance-records', id] }),
        qc.invalidateQueries({ queryKey: ['office', 'warranties'] }),
      ]);
    },
  });
}

export function useCheckPayos() {
  const qc = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: (id: number | string) => officeOrdersApi.checkPayos(id),
    onSuccess: async (data, id) => {
      qc.setQueryData(['officeOrders', 'bill', id], data.bill);
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.officeOrders.all }),
        qc.invalidateQueries({ queryKey: queryKeys.dispatch.all }),
      ]);
    },
  });
}

export function useCreateHotlineOrder() {
  const qc = useQueryClient();
  return useMutation({
    retry: false,
    meta: LOCAL_ERROR_META,
    mutationFn: (payload: CreateHotlineRequestPayload) =>
      officeOrdersApi.createHotline(payload),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.officeOrders.all }),
        qc.invalidateQueries({ queryKey: queryKeys.dispatch.all }),
        qc.invalidateQueries({ queryKey: ['office', 'warranties'] }),
      ]);
    },
  });
}

export function useCreateReworkOrder() {
  const qc = useQueryClient();
  return useMutation({
    retry: false,
    meta: LOCAL_ERROR_META,
    mutationFn: ({
      id,
      payload,
    }: {
      id: number | string;
      payload: ReworkPayload;
    }) => officeOrdersApi.createRework(id, payload),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.officeOrders.all }),
        qc.invalidateQueries({ queryKey: queryKeys.dispatch.all }),
        qc.invalidateQueries({ queryKey: ['office', 'warranties'] }),
      ]);
    },
  });
}

export function useWarrantyDecision() {
  const qc = useQueryClient();
  return useMutation({
    retry: false,
    meta: LOCAL_ERROR_META,
    mutationFn: ({
      id,
      payload,
    }: {
      id: number | string;
      payload: WarrantyDecisionPayload;
    }) => officeOrdersApi.warrantyDecision(id, payload),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.officeOrders.all }),
        qc.invalidateQueries({ queryKey: queryKeys.dispatch.all }),
        qc.invalidateQueries({ queryKey: ['office', 'warranties'] }),
      ]);
    },
  });
}

export function useCancelOrder() {
  const qc = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: ({
      id,
      payload,
    }: {
      id: number | string;
      payload: CancelRequestPayload;
    }) => officeOrdersApi.cancel(id, payload),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.officeOrders.all }),
        qc.invalidateQueries({ queryKey: queryKeys.dispatch.all }),
        qc.invalidateQueries({ queryKey: ['office', 'warranties'] }),
      ]);
    },
  });
}

// --- Acceptance Records Hooks (SUC-089 -> 091) ---
export function useAcceptanceRecords(
  id: number | string | null | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: ['officeOrders', 'acceptance-records', id],
    queryFn: async ({ signal }) => {
      const res = await officeOrdersApi.listAcceptanceRecords(id!, signal);
      return res?.items || [];
    },
    enabled: Boolean(id) && enabled,
    staleTime: 5_000,
  });
}

export function useCreateAcceptanceRecord() {
  const qc = useQueryClient();
  return useMutation({
    meta: LOCAL_ERROR_META,
    mutationFn: ({
      id,
      payload,
    }: {
      id: number | string;
      payload: CreateAcceptanceRecordPayload;
    }) => officeOrdersApi.createAcceptanceRecord(id, payload),
    onSuccess: async (_, { id }) => {
      await Promise.all([
        qc.invalidateQueries({
          queryKey: ['officeOrders', 'acceptance-records', id],
        }),
        qc.invalidateQueries({ queryKey: officeOrderQueryKeys.detail(id) }),
        qc.invalidateQueries({ queryKey: officeOrderQueryKeys.all }),
        qc.invalidateQueries({ queryKey: ['dispatch'] }),
        qc.invalidateQueries({ queryKey: ['office', 'warranties'] }),
      ]);
    },
  });
}

export function useUpdateAcceptanceRecord() {
  const qc = useQueryClient();
  return useMutation({
    meta: LOCAL_ERROR_META,
    mutationFn: ({
      id,
      recordId,
      payload,
    }: {
      id: number | string;
      recordId: number | string;
      payload: UpdateAcceptanceRecordPayload;
    }) => officeOrdersApi.updateAcceptanceRecord(id, recordId, payload),
    onSuccess: async (_, { id }) => {
      await Promise.all([
        qc.invalidateQueries({
          queryKey: ['officeOrders', 'acceptance-records', id],
        }),
        qc.invalidateQueries({ queryKey: officeOrderQueryKeys.detail(id) }),
        qc.invalidateQueries({ queryKey: officeOrderQueryKeys.all }),
        qc.invalidateQueries({ queryKey: ['dispatch'] }),
        qc.invalidateQueries({ queryKey: ['office', 'warranties'] }),
      ]);
    },
  });
}

// --- Invoices Hooks (SUC-092 -> 093) ---
export function useInvoices(
  id: number | string | null | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: ['officeOrders', 'invoices', id],
    queryFn: async ({ signal }) => {
      const res = await officeOrdersApi.listInvoices(id!, signal);
      return res?.items || [];
    },
    enabled: Boolean(id) && enabled,
    staleTime: 5_000,
  });
}

export function useCreateInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number | string;
      payload: CreateInvoicePayload;
    }) => officeOrdersApi.createInvoice(id, payload),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['officeOrders', 'invoices', id] });
      qc.invalidateQueries({ queryKey: officeOrderQueryKeys.detail(id) });
    },
  });
}

export function useUpdateInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      invoiceId,
      payload,
    }: {
      id: number | string;
      invoiceId: number | string;
      payload: UpdateInvoicePayload;
    }) => officeOrdersApi.updateInvoice(id, invoiceId, payload),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['officeOrders', 'invoices', id] });
      qc.invalidateQueries({ queryKey: officeOrderQueryKeys.detail(id) });
    },
  });
}

export function useScheduleFollowUpMutation() {
  const qc = useQueryClient();
  return useMutation({
    meta: LOCAL_ERROR_META,
    mutationFn: ({
      id,
      payload,
    }: {
      id: number | string;
      payload: ScheduleFollowUpPayload;
    }) => officeOrdersApi.scheduleFollowUp(id, payload),
    onSuccess: async (_, { id }) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: officeOrderQueryKeys.detail(id) }),
        qc.invalidateQueries({ queryKey: officeOrderQueryKeys.all }),
        qc.invalidateQueries({ queryKey: ['reports'] }),
      ]);
    },
  });
}

export function useRescheduleFollowUpMutation() {
  const qc = useQueryClient();
  return useMutation({
    meta: LOCAL_ERROR_META,
    mutationFn: ({
      id,
      payload,
    }: {
      id: number | string;
      payload: RescheduleFollowUpPayload;
    }) => officeOrdersApi.rescheduleFollowUp(id, payload),
    onSuccess: async (_, { id }) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: officeOrderQueryKeys.detail(id) }),
        qc.invalidateQueries({ queryKey: officeOrderQueryKeys.all }),
        qc.invalidateQueries({ queryKey: ['reports'] }),
      ]);
    },
  });
}

export function useUpdateMaterialWarranty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      warrantyId,
      payload,
    }: {
      warrantyId: number | string;
      payload: UpdateMaterialWarrantyPayload;
      orderId?: number | string;
    }) => officeOrdersApi.updateMaterialWarranty(warrantyId, payload),
    onSuccess: async (_, { orderId }) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: officeOrderQueryKeys.all }),
        ...(orderId
          ? [qc.invalidateQueries({ queryKey: officeOrderQueryKeys.detail(orderId) })]
          : []),
        qc.invalidateQueries({ queryKey: ['reports'] }),
      ]);
    },
  });
}

export function useReplaceMaterialWarranty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      warrantyId,
      payload,
    }: {
      warrantyId: number | string;
      payload: ReplaceMaterialWarrantyPayload;
    }) => officeOrdersApi.replaceMaterialWarranty(warrantyId, payload),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: officeOrderQueryKeys.all }),
        qc.invalidateQueries({ queryKey: ['reports'] }),
      ]);
    },
  });
}

export function useVoidMaterialWarranty() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      warrantyId,
      payload,
    }: {
      warrantyId: number | string;
      payload: VoidMaterialWarrantyPayload;
    }) => officeOrdersApi.voidMaterialWarranty(warrantyId, payload),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: officeOrderQueryKeys.all }),
        qc.invalidateQueries({ queryKey: ['reports'] }),
      ]);
    },
  });
}

export function useAssignTeamMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number | string;
      payload: AssignTeamPayload;
    }) => officeOrdersApi.assignTeam(id, payload),
    onSuccess: async (_, { id }) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: officeOrderQueryKeys.assignments(id) }),
        qc.invalidateQueries({ queryKey: officeOrderQueryKeys.detail(id) }),
        qc.invalidateQueries({ queryKey: officeOrderQueryKeys.all }),
        qc.invalidateQueries({ queryKey: ['dispatch'] }),
        qc.invalidateQueries({ queryKey: ['reports'] }),
      ]);
    },
  });
}

export function useRemoveSupportTechnicianMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      requestId,
      supportId,
    }: {
      requestId: number | string;
      supportId: number | string;
    }) => officeOrdersApi.removeSupportTechnician(requestId, supportId),
    onSuccess: async (_, { requestId }) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: officeOrderQueryKeys.detail(requestId) }),
        qc.invalidateQueries({ queryKey: officeOrderQueryKeys.all }),
        qc.invalidateQueries({ queryKey: ['dispatch'] }),
      ]);
    },
  });
}

export function useOfficeWarranties() {
  return useQuery({
    queryKey: ['office', 'warranties'],
    queryFn: ({ signal }) => officeOrdersApi.listWarranties(signal),
    staleTime: 10_000,
    retry: false,
  });
}
