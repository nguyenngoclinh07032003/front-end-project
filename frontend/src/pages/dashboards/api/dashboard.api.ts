import { hrmss } from '@/lib/axios.config';
import { useQuery } from '@tanstack/react-query';
import type { DashboardData } from '../types/dashboard.types';

export const dashboardApi = {
  get: (signal?: AbortSignal) => hrmss.get<DashboardData>('/dashboard', { signal }),
};

export const DASHBOARD_QUERY_KEY = ['dashboard'] as const;

export function useDashboard() {
  return useQuery({
    queryKey: DASHBOARD_QUERY_KEY,
    queryFn: ({ signal }) => dashboardApi.get(signal),
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    refetchInterval: 30_000,
  });
}
