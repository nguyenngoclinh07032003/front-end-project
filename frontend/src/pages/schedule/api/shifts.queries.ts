import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { shiftsApi } from './shifts.api';
import type {
  CreateShiftPayload,
  ShiftListParams,
  UpdateShiftPayload,
} from '../types/shift.types';
import { toast } from 'sonner';
import { extractApiErrorMessage } from '@/lib/api-error';
import { LOCAL_ERROR_META } from '@/hooks/use-invalidate';

export const shiftQueryKeys = {
  all: ['office', 'shifts'] as const,
  list: (params: ShiftListParams) => [...shiftQueryKeys.all, 'list', params] as const,
  schedule: (date?: string, technicianId?: number) =>
    [...shiftQueryKeys.all, 'schedule', date, technicianId] as const,
};

export function useDailySchedule(
  params: { date?: string; technician_id?: number } = {},
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: shiftQueryKeys.schedule(params.date, params.technician_id),
    queryFn: ({ signal }) => shiftsApi.getDailySchedule(params, signal),
    enabled: options?.enabled !== false,
    staleTime: 20_000,
    refetchInterval: 30_000,
  });
}

export function useCreateShiftMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    meta: LOCAL_ERROR_META,
    mutationFn: (payload: CreateShiftPayload) => shiftsApi.create(payload),
    onSuccess: () => {
      toast.success('Đã tạo ca làm việc mới thành công!');
      queryClient.invalidateQueries({ queryKey: shiftQueryKeys.all });
    },
    onError: (err: unknown) => {
      toast.error(
        extractApiErrorMessage(
          err,
          'Không thể tạo ca làm việc. Vui lòng kiểm tra lại thời gian trùng ca hoặc trạng thái thợ!',
        ),
      );
    },
  });
}

export function useUpdateShiftMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    meta: LOCAL_ERROR_META,
    mutationFn: ({ id, payload }: { id: number | string; payload: UpdateShiftPayload }) =>
      shiftsApi.update(id, payload),
    onSuccess: (_data, vars) => {
      if (vars.payload.shift_status === 'CANCELLED') {
        toast.info('Đã hủy ca làm việc thành công!');
      } else {
        toast.success('Đã cập nhật ca làm việc thành công!');
      }
      queryClient.invalidateQueries({ queryKey: shiftQueryKeys.all });
    },
    onError: (err: unknown) => {
      toast.error(
        extractApiErrorMessage(err, 'Không thể cập nhật ca làm việc. Vui lòng thử lại!'),
      );
    },
  });
}
