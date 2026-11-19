import { useMutation, useQueryClient } from '@tanstack/react-query';
import { LOCAL_ERROR_META } from '@/hooks/use-invalidate';
import { queryKeys } from '@/lib/query-keys';
import {
  type ClockBody,
  type ReviewAttendanceBody,
  type ShiftTemplateCreate,
  type ShiftTemplateUpdate,
  type AssignShiftTemplateBody,
} from '@/schemas/attendance.schemas';
import { attendanceApi } from './attendance.api';

export function useClockIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ClockBody) => attendanceApi.clockIn(body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.attendance.all });
    },
    meta: LOCAL_ERROR_META,
  });
}

export function useClockOut() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ClockBody) => attendanceApi.clockOut(body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.attendance.all });
    },
    meta: LOCAL_ERROR_META,
  });
}

export function useReviewAttendance() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: ReviewAttendanceBody }) =>
      attendanceApi.reviewAttendance(id, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.attendance.all });
    },
    meta: LOCAL_ERROR_META,
  });
}

export function useCreateShiftTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: ShiftTemplateCreate) =>
      attendanceApi.createShiftTemplate(body),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.attendance.shiftTemplates(),
      });
    },
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateShiftTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: ShiftTemplateUpdate }) =>
      attendanceApi.updateShiftTemplate(id, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.attendance.shiftTemplates(),
      });
    },
    meta: LOCAL_ERROR_META,
  });
}

export function useAssignShiftTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      userId,
      body,
    }: {
      userId: number;
      body: AssignShiftTemplateBody;
    }) => attendanceApi.assignShiftTemplate(userId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.attendance.shiftTemplates(),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.users.all,
      });
    },
    meta: LOCAL_ERROR_META,
  });
}

// ==========================================
// Deprecated stubs for unmounted legacy code
// ==========================================
/* eslint-disable @typescript-eslint/no-explicit-any */
/** @deprecated */
export const useApproveShift = () => ({ mutateAsync: async () => {}, isPending: false }) as any;
/** @deprecated */
export const useApproveShiftsBatch = () => ({ mutateAsync: async () => {}, isPending: false }) as any;
/** @deprecated */
export const useRemoveAttendanceShift = () => ({ mutateAsync: async () => {}, isPending: false }) as any;
/** @deprecated */
export const useRejectShift = () => ({ mutateAsync: async () => {}, isPending: false }) as any;
/** @deprecated */
export const useRecordAttendance = () => ({ mutateAsync: async () => {}, isPending: false }) as any;
/** @deprecated */
export const useUpdateAttendanceDay = () => ({ mutateAsync: async () => {}, isPending: false }) as any;
/** @deprecated */
export const useCheckIn = () => ({ mutateAsync: async () => {}, isPending: false }) as any;
/** @deprecated */
export const useInvalidateAttendance = () => () => {};
