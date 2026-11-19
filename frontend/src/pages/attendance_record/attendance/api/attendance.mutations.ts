import { useMutation } from '@tanstack/react-query';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import { queryKeys } from '@/lib/query-keys';
import type {
  CheckInDto,
  PendingApprovalItem,
  RecordAttendanceDto,
  UpdateDayDto,
} from '../types';
import { attendanceApi } from './attendance.api';

/*
 * Dependency map:
 * - attendance → grid (company/me) + pending approvals
 * - payroll    → payroll is computed from approved shifts
 *
 * Attendance dialogs render their own error toasts → LOCAL_ERROR_META.
 */

const affected = () => [queryKeys.attendance.all, queryKeys.payroll.all];

/** Invalidate attendance + payroll (e.g. after a bulk run done via attendanceApi). */
export function useInvalidateAttendance() {
  const invalidate = useInvalidate();
  return () => invalidate(...affected());
}

export function useRecordAttendance() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: RecordAttendanceDto) => attendanceApi.create(dto),
    onSuccess: () => invalidate(...affected()),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateAttendanceDay() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, dto }: { id: number; dto: UpdateDayDto }) =>
      attendanceApi.update(id, dto),
    onSuccess: () => invalidate(...affected()),
    meta: LOCAL_ERROR_META,
  });
}

export function useCheckIn() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (dto: CheckInDto) => attendanceApi.checkIn(dto),
    onSuccess: () => invalidate(...affected()),
    meta: LOCAL_ERROR_META,
  });
}

export function useApproveShift() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ attendanceId, entryId }: { attendanceId: number; entryId: number }) =>
      attendanceApi.approveShift(attendanceId, entryId),
    onSuccess: () => invalidate(...affected()),
    meta: LOCAL_ERROR_META,
  });
}

/** Approves items sequentially; individual failures are skipped and counted. */
export function useApproveShiftsBatch() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (items: PendingApprovalItem[]) => {
      let successCount = 0;
      for (const item of items) {
        try {
          const entryId = item.entryId ?? item.shift?.entryId;
          await attendanceApi.approveShift(item.attendanceId, entryId);
          successCount++;
        } catch {
          // continue
        }
      }
      return { successCount, total: items.length };
    },
    onSettled: () => invalidate(...affected()),
    meta: LOCAL_ERROR_META,
  });
}

export function useRejectShift() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({
      attendanceId,
      entryId,
      reason,
    }: {
      attendanceId: number;
      entryId: number;
      reason: string;
    }) => attendanceApi.rejectShift(attendanceId, entryId, { reason }),
    onSuccess: () => invalidate(...affected()),
    meta: LOCAL_ERROR_META,
  });
}

export function useRemoveAttendanceShift() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ attendanceId, entryId }: { attendanceId: number; entryId: number }) =>
      attendanceApi.removeShift(attendanceId, entryId),
    // onSettled: a 404 means our grid is stale as well
    onSettled: () => invalidate(...affected()),
    meta: LOCAL_ERROR_META,
  });
}
