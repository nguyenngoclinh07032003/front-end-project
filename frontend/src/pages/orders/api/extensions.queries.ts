import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { extensionsApi } from './extensions.api';
import type {
  ExtensionDecisionPayload,
  ExtensionListParams,
} from '../types/extension.types';
import { toast } from 'sonner';

export const extensionQueryKeys = {
  all: ['office', 'extensions'] as const,
  list: (params: ExtensionListParams) =>
    [...extensionQueryKeys.all, 'list', params] as const,
  pendingCount: () => [...extensionQueryKeys.all, 'pending-count'] as const,
};

export function useExtensionsList(
  params: ExtensionListParams = {},
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: extensionQueryKeys.list(params),
    queryFn: ({ signal }) => extensionsApi.list(params, signal),
    enabled: options?.enabled !== false,
    staleTime: 15_000,
    refetchInterval: 30_000,
  });
}

export function usePendingExtensionsCount(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: extensionQueryKeys.pendingCount(),
    queryFn: async ({ signal }) => {
      const res = await extensionsApi.list({ status: 'PENDING', limit: 1 }, signal);
      return res?.pagination?.total ?? 0;
    },
    enabled: options?.enabled !== false,
    staleTime: 15_000,
    refetchInterval: 30_000,
  });
}

export function useExtensionDecisionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      requestId,
      payload,
    }: {
      requestId: number | string;
      payload: ExtensionDecisionPayload;
    }) => extensionsApi.decide(requestId, payload),
    onSuccess: (data, vars) => {
      if (vars.payload.decision === 'APPROVED') {
        toast.success(`Đã duyệt gia hạn đơn #${vars.requestId} thành công!`);
      } else {
        toast.info(`Đã từ chối gia hạn đơn #${vars.requestId}`);
      }
      queryClient.invalidateQueries({ queryKey: extensionQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: ['office', 'orders'] });
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.errors?.[0]?.message ||
        'Không thể xử lý quyết định gia hạn. Vui lòng thử lại!';
      toast.error(msg);
    },
  });
}
