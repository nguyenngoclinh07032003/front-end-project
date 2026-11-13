import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { dispatchService } from './dispatch.service';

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
    staleTime: 60_000,
  });
}

export function useAppointments() {
  return useQuery({
    queryKey: dispatchQueryKeys.appointments(),
    queryFn: () => dispatchService.getAppointments(),
    staleTime: 60_000,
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
    },
  });
}

export function useReassignTechnicianMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: dispatchService.reassignTechnician,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: dispatchQueryKeys.all });
    },
  });
}

export function useNotifyAssignmentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: dispatchService.notifyAssignment,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: dispatchQueryKeys.all });
    },
  });
}

