import { hrmss } from '@/lib/axios.config';
import { useQuery } from '@tanstack/react-query';
import type {
  ReportsSummary,
  ReportsTechniciansResponse,
  ReportsJobsResponse,
} from '../types/reports.types';

export interface ReportsJobsParams {
  view: 'OPEN' | 'PENDING' | 'OVERDUE' | 'FOLLOW_UP';
  status?: string;
  technician_id?: string | number;
  page?: number;
  limit?: number;
}

export const reportsApi = {
  getSummary: (from: string, to: string, signal?: AbortSignal) =>
    hrmss.get<ReportsSummary>('/reports/summary', {
      params: { from, to },
      signal,
    }),

  getTechnicians: (from: string, to: string, signal?: AbortSignal) =>
    hrmss.get<ReportsTechniciansResponse>('/reports/technicians', {
      params: { from, to },
      signal,
    }),

  getJobs: (params: ReportsJobsParams, signal?: AbortSignal) =>
    hrmss.get<ReportsJobsResponse>('/reports/jobs', {
      params,
      signal,
    }),
};

export function useReportsSummary(from: string, to: string, enabled = true) {
  return useQuery({
    queryKey: ['reports', 'summary', from, to],
    queryFn: ({ signal }) => reportsApi.getSummary(from, to, signal),
    enabled: enabled && Boolean(from) && Boolean(to),
    staleTime: 30_000,
  });
}

export function useReportsTechnicians(from: string, to: string, enabled = true) {
  return useQuery({
    queryKey: ['reports', 'technicians', from, to],
    queryFn: ({ signal }) => reportsApi.getTechnicians(from, to, signal),
    enabled: enabled && Boolean(from) && Boolean(to),
    staleTime: 30_000,
  });
}

export function useReportsJobs(params: ReportsJobsParams, enabled = true) {
  return useQuery({
    queryKey: ['reports', 'jobs', params],
    queryFn: ({ signal }) => reportsApi.getJobs(params, signal),
    enabled,
    staleTime: 30_000,
  });
}
