import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { officeOrdersApi } from './orders.api';
import {
  AcceptancePayload,
  CancelRequestPayload,
  ConfirmPaymentPayload,
  CreateHotlineRequestPayload,
  OfficeListFilterParams,
  ReworkPayload,
  WarrantyDecisionPayload,
} from '../types/order.types';

export const officeOrderQueryKeys = {
  all: ['office-orders'] as const,
  lists: () => ['office-orders', 'list'] as const,
  list: (params: OfficeListFilterParams) =>
    ['office-orders', 'list', params] as const,
  details: () => ['office-orders', 'detail'] as const,
  detail: (id: number | string) => ['office-orders', 'detail', String(id)] as const,
  candidates: (id: number | string) =>
    ['office-orders', 'candidates', String(id)] as const,
  receipt: (id: number | string) =>
    ['office-orders', 'receipt', String(id)] as const,
};

export function useOfficeOrders(params: OfficeListFilterParams = {}) {
  return useQuery({
    queryKey: officeOrderQueryKeys.list(params),
    queryFn: ({ signal }) => officeOrdersApi.list(params, signal),
    staleTime: 30_000,
  });
}

export function useOfficeOrderDetail(id: number | string | null | undefined) {
  return useQuery({
    queryKey: officeOrderQueryKeys.detail(id || ''),
    queryFn: ({ signal }) => officeOrdersApi.detail(id!, signal),
    enabled: Boolean(id),
    staleTime: 30_000,
  });
}

export function useTechnicianCandidates(id: number | string | null | undefined) {
  return useQuery({
    queryKey: officeOrderQueryKeys.candidates(id || ''),
    queryFn: ({ signal }) => officeOrdersApi.candidates(id!, signal),
    enabled: Boolean(id),
    staleTime: 15_000,
  });
}

export function useReceiptImage(attachmentId: number | string | null | undefined) {
  return useQuery({
    queryKey: officeOrderQueryKeys.receipt(attachmentId || ''),
    queryFn: ({ signal }) => officeOrdersApi.getUploadUrl(attachmentId!, signal),
    enabled: Boolean(attachmentId),
    staleTime: 5 * 60 * 1000,
  });
}

export function useCreateHotlineOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateHotlineRequestPayload) =>
      officeOrdersApi.createHotline(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: officeOrderQueryKeys.all });
    },
  });
}

export function useCancelOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number | string;
      payload: CancelRequestPayload;
    }) => officeOrdersApi.cancel(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: officeOrderQueryKeys.all });
    },
  });
}

export function useAssignOrderTechnician() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      technicianId,
    }: {
      id: number | string;
      technicianId: number | string;
    }) => officeOrdersApi.assign(id, technicianId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: officeOrderQueryKeys.all });
    },
  });
}

export function useConfirmCounterPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number | string;
      payload: ConfirmPaymentPayload;
    }) => officeOrdersApi.confirmPayment(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: officeOrderQueryKeys.all });
    },
  });
}

export function useAcceptanceOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number | string;
      payload: AcceptancePayload;
    }) => officeOrdersApi.acceptance(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: officeOrderQueryKeys.all });
    },
  });
}

export function useCreateReworkOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number | string;
      payload: ReworkPayload;
    }) => officeOrdersApi.createRework(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: officeOrderQueryKeys.all });
    },
  });
}

export function useWarrantyDecision() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number | string;
      payload: WarrantyDecisionPayload;
    }) => officeOrdersApi.warrantyDecision(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: officeOrderQueryKeys.all });
    },
  });
}

