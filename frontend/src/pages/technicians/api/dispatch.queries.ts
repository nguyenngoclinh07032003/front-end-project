import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { dispatchService } from './dispatch.service';
import { officeOrderQueryKeys } from '@/pages/orders/api/orders.queries';

export const dispatchQueryKeys = {
  all: ['dispatch'] as const,
  technicians: () => ['dispatch', 'technicians'] as const,
  appointments: () => ['dispatch', 'appointments'] as const,
  logs: () => ['dispatch', 'logs'] as const,
};

export function useTechnicians() {
  return useQuery({
    queryKey: dispatchQueryKeys.technicians(),
    queryFn: () => dispatchService.getTechnicians(),
    staleTime: 30_000,
  });
}

export function useAppointments() {
  return useQuery({
    queryKey: dispatchQueryKeys.appointments(),
    queryFn: () => dispatchService.getAppointments(),
    staleTime: 30_000,
    retry: (failureCount, error: any) => {
      if (error?.response?.status === 403 || error?.status === 403) return false;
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
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: dispatchQueryKeys.all });
      void qc.invalidateQueries({ queryKey: officeOrderQueryKeys.all });
    },
  });
}

export function useReassignTechnicianMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: dispatchService.reassignTechnician,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: dispatchQueryKeys.all });
      void qc.invalidateQueries({ queryKey: officeOrderQueryKeys.all });
    },
  });
}

export function useNotifyAssignmentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: dispatchService.notifyAssignment,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: dispatchQueryKeys.all });
      void qc.invalidateQueries({ queryKey: officeOrderQueryKeys.all });
    },
  });
}

