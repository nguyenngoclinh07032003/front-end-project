import { hrmss } from '@/lib/axios.config';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  HandoverItem,
  HandoversFilterParams,
  HandoversResponse,
} from '../types/handover.types';

export const handoversApi = {
  list: (params: HandoversFilterParams = {}, signal?: AbortSignal) => {
    const cleanParams: Record<string, unknown> = {};
    if (params.status && params.status !== 'ALL') cleanParams.status = params.status;
    if (params.technician_id) cleanParams.technician_id = params.technician_id;
    if (params.page && params.page >= 1) cleanParams.page = params.page;
    if (params.limit && params.limit >= 1) cleanParams.limit = Math.min(params.limit, 100);

    return hrmss.get<HandoversResponse>('/office/handovers', {
      params: cleanParams,
      signal,
    });
  },

  detail: async (id: number | string, signal?: AbortSignal) => {
    const res = await hrmss.get<{ handover: HandoverItem } | HandoverItem>(
      `/office/handovers/${id}`,
      { signal },
    );
    return 'handover' in res ? res.handover : res;
  },

  confirm: (id: number | string, note?: string) =>
    hrmss.post<{ handover: HandoverItem }>(`/office/handovers/${id}/confirm`, {
      note: note?.trim() || undefined,
    }),

  reject: (id: number | string, reason: string) =>
    hrmss.post<{ handover: HandoverItem }>(`/office/handovers/${id}/reject`, {
      reason: reason.trim(),
    }),
};

export const HANDOVERS_QUERY_KEY = ['office-handovers'] as const;

export function useOfficeHandovers(params: HandoversFilterParams = {}) {
  return useQuery({
    queryKey: [...HANDOVERS_QUERY_KEY, params],
    queryFn: ({ signal }) => handoversApi.list(params, signal),
    staleTime: 10_000,
    refetchInterval: 30_000,
  });
}

export function useOfficeHandoverDetail(id: number | string | null | undefined) {
  return useQuery({
    queryKey: [...HANDOVERS_QUERY_KEY, 'detail', id],
    queryFn: ({ signal }) => handoversApi.detail(id!, signal),
    enabled: Boolean(id),
    staleTime: 5_000,
  });
}

export function useConfirmHandover() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, note }: { id: number | string; note?: string }) =>
      handoversApi.confirm(id, note),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: HANDOVERS_QUERY_KEY });
    },
  });
}

export function useRejectHandover() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: number | string; reason: string }) =>
      handoversApi.reject(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: HANDOVERS_QUERY_KEY });
    },
  });
}
