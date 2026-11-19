import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { dispatchService } from './dispatch.service';

export const dispatchQueryKeys = queryKeys.dispatch;

export function useTechnicians(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: dispatchQueryKeys.technicians(),
    queryFn: ({ signal }) => dispatchService.getTechnicians(signal),
    staleTime: 30_000,
    enabled: options?.enabled ?? true,
    retry: (failureCount, error: any) => {
      if (error?.response?.status === 401 || error?.response?.status === 403) return false;
      return failureCount < 2;
    },
  });
}

export function useAppointments(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: dispatchQueryKeys.appointments(),
    queryFn: ({ signal }) => dispatchService.getAppointments(signal),
    staleTime: 30_000,
    enabled: options?.enabled ?? true,
    retry: (failureCount, error: any) => {
      if (error?.response?.status === 401 || error?.response?.status === 403) return false;
      return failureCount < 2;
    },
    refetchOnWindowFocus: false,
  });
}

export function useDispatchLogs() {
  return useQuery({
    queryKey: dispatchQueryKeys.logs(),
    queryFn: () => dispatchService.getLogs(),
    staleTime: 60_000,
  });
}

export function useAssignTechnicianMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: dispatchService.assignTechnician,
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.dispatch.all }),
        qc.invalidateQueries({ queryKey: queryKeys.officeOrders.all }),
      ]);
    },
  });
}

export function useReassignTechnicianMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: dispatchService.reassignTechnician,
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.dispatch.all }),
        qc.invalidateQueries({ queryKey: queryKeys.officeOrders.all }),
      ]);
    },
  });
}

export function useNotifyAssignmentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: dispatchService.notifyAssignment,
    retry: false,
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.dispatch.all }),
        qc.invalidateQueries({ queryKey: queryKeys.officeOrders.all }),
      ]);
    },
  });
}

