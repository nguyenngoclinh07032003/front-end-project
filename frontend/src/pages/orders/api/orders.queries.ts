import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import {
  AcceptancePayload,
  CancelRequestPayload,
  ConfirmPaymentPayload,
  CreateHotlineRequestPayload,
  OfficeListFilterParams,
  ReworkPayload,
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

export function useCreateHotlineOrder() {
  const qc = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: (payload: CreateHotlineRequestPayload) =>
      officeOrdersApi.createHotline(payload),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.officeOrders.all }),
        qc.invalidateQueries({ queryKey: queryKeys.dispatch.all }),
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
      ]);
    },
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
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.officeOrders.all }),
        qc.invalidateQueries({ queryKey: queryKeys.dispatch.all }),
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
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.officeOrders.all });
    },
  });
}

export function useAcceptanceOrder() {
  const qc = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: ({
      id,
      payload,
    }: {
      id: number | string;
      payload: AcceptancePayload;
    }) => officeOrdersApi.acceptance(id, payload),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.officeOrders.all });
    },
  });
}

export function useCreateReworkOrder() {
  const qc = useQueryClient();
  return useMutation({
    retry: false,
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
      ]);
    },
  });
}

export function useWarrantyDecision() {
  const qc = useQueryClient();
  return useMutation({
    retry: false,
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
      ]);
    },
  });
}
