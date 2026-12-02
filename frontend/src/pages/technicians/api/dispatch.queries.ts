import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { dispatchService } from './dispatch.service';
import { dispatchApi } from './dispatch.api';
import type { DispatchSettings, UpdateDispatchSettingsDto } from '@/schemas/dispatch.schemas';

export const dispatchQueryKeys = queryKeys.dispatch;

/**
 * Lấy cấu hình tự động phân công từ Backend: GET /office/dispatch/settings
 */
export function useDispatchSettings(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.dispatchSettings.all,
    queryFn: ({ signal }) => dispatchApi.getSettings(signal),
    staleTime: 15_000,
    enabled: options?.enabled ?? true,
    retry: (failureCount, error: unknown) => {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 401 || status === 403) return false;
      return failureCount < 2;
    },
  });
}

/**
 * Cập nhật cấu hình tự động phân công: PUT /office/dispatch/settings
 * Hỗ trợ cập nhật lạc quan (optimistic update) và rollback khi có lỗi
 */
export function useUpdateDispatchSettingsMutation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (dto: UpdateDispatchSettingsDto) => dispatchApi.updateSettings(dto),
    onMutate: async (newSettings) => {
      // Hủy mọi truy vấn đang chạy để tránh ghi đè lên cập nhật lạc quan
      await qc.cancelQueries({ queryKey: queryKeys.dispatchSettings.all });

      // Lưu lại giá trị trước đó để rollback nếu gặp lỗi
      const previousSettings = qc.getQueryData<DispatchSettings>(queryKeys.dispatchSettings.all);

      // Cập nhật lạc quan trên cache
      if (previousSettings) {
        qc.setQueryData<DispatchSettings>(queryKeys.dispatchSettings.all, {
          ...previousSettings,
          auto_assign_enabled: newSettings.auto_assign_enabled,
          updated_at: new Date().toISOString(),
        });
      }

      return { previousSettings };
    },
    onError: (_err, _newSettings, context) => {
      // Rollback về trạng thái cũ nếu API báo lỗi
      if (context?.previousSettings) {
        qc.setQueryData(queryKeys.dispatchSettings.all, context.previousSettings);
      }
    },
    onSettled: async () => {
      // Invalidate để đảm bảo dữ liệu đồng bộ chính xác với máy chủ
      await qc.invalidateQueries({ queryKey: queryKeys.dispatchSettings.all });
    },
  });
}

/**
 * Lấy danh sách kỹ thuật viên ứng viên đã được backend chấm điểm và xếp hạng
 */
export function useCandidateList(
  requestId: number | string | null | undefined,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: queryKeys.officeOrders.candidates(requestId || ''),
    queryFn: ({ signal }) => dispatchApi.getCandidates(requestId!, signal),
    enabled: Boolean(requestId) && (options?.enabled ?? true),
    staleTime: 10_000,
  });
}

export function useTechnicians(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: dispatchQueryKeys.technicians(),
    queryFn: ({ signal }) => dispatchService.getTechnicians(signal),
    staleTime: 15_000,
    refetchInterval: 30_000,
    enabled: options?.enabled ?? true,
    retry: (failureCount, error: unknown) => {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 401 || status === 403) return false;
      return failureCount < 2;
    },
    refetchOnWindowFocus: true,
  });
}

export function useAppointments(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: dispatchQueryKeys.appointments(),
    queryFn: ({ signal }) => dispatchService.getAppointments(signal),
    staleTime: 10_000,
    refetchInterval: 15_000,
    enabled: options?.enabled ?? true,
    retry: (failureCount, error: unknown) => {
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 401 || status === 403) return false;
      return failureCount < 2;
    },
    refetchOnWindowFocus: true,
  });
}

/**
 * Lịch sử điều phối của một đơn (GET /office/requests/:id/assignments).
 * Key nằm dưới officeOrders.assignments(id) nên mọi mutation gán / đổi thợ invalidate được.
 */
export function useDispatchLogs(
  requestId: string | null | undefined,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: [...queryKeys.officeOrders.assignments(requestId ?? ''), 'dispatch-logs'] as const,
    queryFn: ({ signal }) => dispatchService.getLogs(String(requestId), signal),
    enabled: Boolean(requestId) && (options?.enabled ?? true),
    staleTime: 15_000,
  });
}

export function useAssignTechnicianMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: dispatchService.assignTechnician,
    onSuccess: async (_, { appointmentId }) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.officeOrders.assignments(appointmentId) }),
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
    onSuccess: async (_, { appointmentId }) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.officeOrders.assignments(appointmentId) }),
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

