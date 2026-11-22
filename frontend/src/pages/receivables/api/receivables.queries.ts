import { useMutation, useQuery, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { hrmss } from '@/lib/axios.config';
import type {
  ReceivableDetailResponse,
  ReceivableFilterParams,
  ReceivableListResponse,
  RecordFollowUpPayload,
  RecordFollowUpResponse,
} from '../types/receivable.types';

export const receivablesApi = {
  list: async (params: ReceivableFilterParams = {}, signal?: AbortSignal) => {
    const cleanParams: Record<string, string | number> = {};
    if (params.search && params.search.trim()) cleanParams.search = params.search.trim();
    if (params.status) cleanParams.status = params.status;
    if (params.overdue) cleanParams.overdue = params.overdue;
    if (params.page) cleanParams.page = params.page;
    if (params.limit) cleanParams.limit = params.limit;

    return hrmss.get<ReceivableListResponse>('/office/receivables', {
      params: cleanParams,
      signal,
    });
  },

  detail: async (id: number | string, signal?: AbortSignal) => {
    return hrmss.get<ReceivableDetailResponse>(`/office/receivables/${id}`, { signal });
  },

  recordFollowUp: async (id: number | string, payload: RecordFollowUpPayload) => {
    const cleanBody: Record<string, string> = {
      collection_outcome: payload.collection_outcome.trim(),
    };
    if (payload.payment_commitment && payload.payment_commitment.trim()) {
      cleanBody.payment_commitment = payload.payment_commitment.trim();
    }
    if (payload.promised_payment_date && payload.promised_payment_date.trim()) {
      cleanBody.promised_payment_date = payload.promised_payment_date.trim();
    }
    if (payload.notes && payload.notes.trim()) {
      cleanBody.notes = payload.notes.trim();
    }
    if (payload.payment_due_date && payload.payment_due_date.trim()) {
      cleanBody.payment_due_date = payload.payment_due_date.trim();
    }

    return hrmss.post<RecordFollowUpResponse>(`/office/receivables/${id}/follow-ups`, cleanBody);
  },
};

export const receivableQueryKeys = {
  all: ['office-receivables'] as const,
  list: (params: ReceivableFilterParams) => [...receivableQueryKeys.all, 'list', params] as const,
  detail: (id: number | string) => [...receivableQueryKeys.all, 'detail', String(id)] as const,
};

export function useReceivables(params: ReceivableFilterParams = {}, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: receivableQueryKeys.list(params),
    queryFn: ({ signal }) => receivablesApi.list(params, signal),
    placeholderData: keepPreviousData,
    enabled: options?.enabled !== undefined ? options.enabled : true,
    staleTime: 10_000,
  });
}

export function useReceivableDetail(id: number | string | null | undefined) {
  return useQuery({
    queryKey: receivableQueryKeys.detail(id || ''),
    queryFn: ({ signal }) => receivablesApi.detail(id!, signal),
    enabled: Boolean(id),
    staleTime: 5_000,
  });
}

export function useRecordFollowUp() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number | string; payload: RecordFollowUpPayload }) =>
      receivablesApi.recordFollowUp(id, payload),
    onSuccess: (_, variables) => {
      void qc.invalidateQueries({ queryKey: receivableQueryKeys.all });
      void qc.invalidateQueries({ queryKey: receivableQueryKeys.detail(variables.id) });
    },
  });
}
