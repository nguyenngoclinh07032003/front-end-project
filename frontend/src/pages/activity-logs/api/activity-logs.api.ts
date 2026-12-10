import { hrmss } from '@/lib/axios.config';
import { useQuery } from '@tanstack/react-query';
import type {
  ActivityLogsResponse,
  ActivityLogsFilterParams,
} from '../types/activity-logs.types';

export const activityLogsApi = {
  list: (params: ActivityLogsFilterParams = {}, signal?: AbortSignal) => {
    const cleanParams: Record<string, unknown> = {};
    if (params.type && params.type !== 'ALL') cleanParams.type = params.type;
    if (params.action?.trim()) cleanParams.action = params.action.trim();
    if (params.entity?.trim()) cleanParams.entity = params.entity.trim();
    if (params.actor_id?.trim()) cleanParams.actor_id = params.actor_id.trim();
    if (params.from?.trim()) cleanParams.from = params.from.trim();
    if (params.to?.trim()) cleanParams.to = params.to.trim();
    if (params.page) cleanParams.page = params.page;
    if (params.limit) cleanParams.limit = Math.min(params.limit, 100);

    return hrmss.get<ActivityLogsResponse>('/admin/activity-logs', {
      params: cleanParams,
      signal,
    });
  },
};

export function useActivityLogs(
  params: ActivityLogsFilterParams,
  enabled = true,
) {
  return useQuery({
    queryKey: ['activity-logs', params],
    queryFn: ({ signal }) => activityLogsApi.list(params, signal),
    enabled,
    staleTime: 3_000,
    refetchInterval: enabled ? 5_000 : false,
  });
}
