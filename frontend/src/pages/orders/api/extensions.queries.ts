import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { extensionsApi } from './extensions.api';
import type {
  ExtensionDecisionPayload,
  ExtensionListParams,
} from '../types/extension.types';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { LOCAL_ERROR_META } from '@/hooks/use-invalidate';

// Flag ghi nhớ xem Backend VPS đã hỗ trợ endpoint /extensions hay chưa (tránh spam khi VPS chưa deploy bản 18/11)
let isExtensionsEndpointAvailable = true;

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
    queryFn: async ({ signal }) => {
      try {
        return await extensionsApi.list(params, signal);
      } catch (err: any) {
        if (err?.response?.status === 400 || err?.response?.status === 404) {
          isExtensionsEndpointAvailable = false;
        }
        throw err;
      }
    },
    enabled: options?.enabled !== false && isExtensionsEndpointAvailable,
    retry: false, // Tuyệt đối không retry khi lỗi 400 để tránh spam console
    staleTime: 60_000,
  });
}

export function usePendingExtensionsCount(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: extensionQueryKeys.pendingCount(),
    queryFn: async ({ signal }) => {
      if (!isExtensionsEndpointAvailable) {
        return 0;
      }
      try {
        const res = await extensionsApi.list({ status: 'PENDING', page: 1, limit: 1 }, signal);
        return res?.pagination?.total ?? 0;
      } catch (err: any) {
        // Fallback nhẹ nhàng nếu VPS Backend chưa deploy endpoint /extensions (400 hoặc 404)
        if (err?.response?.status === 400 || err?.response?.status === 404) {
          isExtensionsEndpointAvailable = false;
          return 0;
        }
        throw err;
      }
    },
    enabled: options?.enabled !== false && isExtensionsEndpointAvailable,
    retry: false, // Tuyệt đối không retry để tránh spam 4 lần vào console
    staleTime: 60_000,
    refetchInterval: false, // Không poll định kỳ khi server chưa có route
  });
}

export function useExtensionDecisionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    meta: LOCAL_ERROR_META,
    mutationFn: ({
      requestId,
      payload,
    }: {
      requestId: number | string;
      payload: ExtensionDecisionPayload;
    }) => extensionsApi.decide(requestId, payload),
    onSuccess: (_data, vars) => {
      if (vars.payload.decision === 'APPROVED') {
        toast.success(`Đã duyệt gia hạn đơn #${vars.requestId} thành công!`);
      } else {
        toast.info(`Đã từ chối gia hạn đơn #${vars.requestId}`);
      }
      queryClient.invalidateQueries({ queryKey: extensionQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: ['office', 'orders'] });
    },
    onError: (err: unknown) => {
      const parsed = parseApiError(err);
      toast.error(
        parsed.message || 'Không thể xử lý quyết định gia hạn. Vui lòng thử lại!',
      );
    },
  });
}
