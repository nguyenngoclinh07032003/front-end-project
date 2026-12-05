import { extractApiErrorMessage } from '@/lib/api-error';
import { attendanceApi } from '../api/attendance.api';
import {
  AttendanceDayData,
  BulkExecutionProgress,
  BulkTaskItem,
} from './attendance-bulk-types';

/**
 * Formats a Date object to 'YYYY-MM-DD' using pure local arithmetic.
 * NEVER uses .toISOString() to avoid UTC+7 date-shifting bugs.
 */
export function formatLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Parses 'YYYY-MM-DD' string to a safe noon local Date object.
 */
export function parseLocalDateStr(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

/**
 * Returns an array of 'YYYY-MM-DD' strings between startStr and endStr inclusive.
 */
export function getDatesRange(startStr: string, endStr: string): string[] {
  if (!startStr || !endStr) return [];
  if (endStr < startStr) return [];

  const dates: string[] = [];
  const current = parseLocalDateStr(startStr);
  const end = parseLocalDateStr(endStr);

  while (current <= end) {
    dates.push(formatLocalDateStr(current));
    current.setDate(current.getDate() + 1);
  }

  return dates;
}

/**
 * Checks if a 'YYYY-MM-DD' date string falls on Sunday.
 */
export function isDateSunday(dateStr: string): boolean {
  const date = parseLocalDateStr(dateStr);
  return date.getDay() === 0;
}

/**
 * Extracts unique month & year pairs intersected by an array of 'YYYY-MM-DD' dates.
 */
export function getUniqueMonthsYears(
  dates: string[],
): Array<{ month: number; year: number }> {
  const seen = new Set<string>();
  const result: Array<{ month: number; year: number }> = [];

  for (const d of dates) {
    const [y, m] = d.split('-').map(Number);
    const key = `${m}_${y}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push({ month: m, year: y });
    }
  }

  return result;
}

/**
 * Pre-fetches existing attendance grids for the required months
 * to accurately detect already recorded shifts and locked dates.
 */
export async function fetchExistingAttendanceForMonths(
  monthsYears: Array<{ month: number; year: number }>,
): Promise<Map<string, AttendanceDayData>> {
  const map = new Map<string, AttendanceDayData>();

  // Fetch for all relevant months in parallel
  const promises = monthsYears.map(async ({ month, year }) => {
    try {
      const response: any = await attendanceApi.grid({ month, year, includeInactive: true });

      const rows: any[] = response?.rows || [];
      for (const row of rows) {
        const userId = row?.user?.id;
        if (!userId) continue;

        const days: any[] = row?.days || [];
        for (const day of days) {
          const dateStr = day?.date;
          if (!dateStr) continue;

          const key = `${userId}_${dateStr}`;
          map.set(key, {
            attendanceId: day.attendanceId,
            date: dateStr,
            dayType: day.dayType,
            isDayOff: Boolean(day.isDayOff),
            isLocked: Boolean(day.isLocked),
            note: day.note,
            shifts: day.shifts || [],
          });
        }
      }
    } catch (err) {
      console.warn(`Error prefetching attendance for month ${month}/${year}:`, err);
    }
  });

  await Promise.all(promises);
  return map;
}

/**
 * Helper to execute a single task with automatic backoff retry on HTTP 429 Too Many Requests.
 */
async function postAttendanceWithRetry(
  task: BulkTaskItem,
  maxRetries = 2,
): Promise<any> {
  let attempt = 0;

  while (true) {
    try {
      return await attendanceApi.create({
        userId: task.userId,
        workDate: task.date,
        shiftIds: task.shiftIds,
        note: task.note?.trim() || undefined,
      });
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 429 && attempt < maxRetries) {
        attempt++;
        const retryAfterSec = Number(err?.response?.headers?.['retry-after']);
        const waitMs =
          !isNaN(retryAfterSec) && retryAfterSec > 0
            ? retryAfterSec * 1000
            : 1000 * attempt + 300;
        await new Promise((res) => setTimeout(res, waitMs));
        continue;
      }
      throw err;
    }
  }
}

/**
 * Executes bulk attendance tasks using a controlled worker pool (concurrency 2-3)
 * with pacing delays and automatic 429 backoff retry.
 * Ensures backend Postgres connection pool (10 connections) is never overwhelmed.
 */
export async function runBulkAttendanceTasks({
  tasks,
  concurrencyLimit = 2,
  pacingDelayMs = 180,
  onProgress,
  checkCancelled,
}: {
  tasks: BulkTaskItem[];
  concurrencyLimit?: number;
  pacingDelayMs?: number;
  onProgress: (progress: BulkExecutionProgress) => void;
  checkCancelled: () => boolean;
}): Promise<void> {
  const pendingTasks = tasks.filter((t) => t.status === 'pending');
  const skippedCount = tasks.filter((t) => t.status === 'skipped').length;

  let completed = skippedCount;
  let running = 0;
  let successCount = 0;
  let errorCount = 0;

  const notify = (currentDesc?: string) => {
    onProgress({
      total: tasks.length,
      completed,
      running,
      success: successCount,
      skipped: skippedCount,
      error: errorCount,
      currentTaskDescription: currentDesc,
      isRunning: running > 0 && !checkCancelled(),
      isFinished: completed >= tasks.length,
      isCancelled: checkCancelled(),
    });
  };

  notify('Bắt đầu ghi nhận...');

  // Queue runner with worker pool
  let queueIndex = 0;

  const worker = async () => {
    while (queueIndex < pendingTasks.length) {
      if (checkCancelled()) {
        break;
      }

      const task = pendingTasks[queueIndex++];
      if (!task) break;

      running++;
      task.status = 'running';
      notify(`Đang ghi: ${task.userName} - Ngày ${task.date} (${task.shiftIds.length} ca)`);

      try {
        await postAttendanceWithRetry(task, 2);

        task.status = 'success';
        successCount++;
      } catch (err: any) {
        task.status = 'error';
        errorCount++;

        const respData = err?.response?.data;
        const code = respData?.code;

        // Branching according to API contract specification
        if (code === 'USER_INACTIVE') {
          task.errorMessage = 'Tài khoản nhân viên này đang bị khóa.';
        } else if (code === 'USER_NOT_IN_ATTENDANCE') {
          task.errorMessage = 'Nhân viên không thuộc diện chấm công theo ca.';
        } else if (code === 'SHIFT_NOT_USABLE') {
          task.errorMessage = 'Ca làm việc không tồn tại hoặc đã bị tắt.';
        } else if (code === 'ATTENDANCE_LOCKED') {
          task.errorMessage = 'Ngày này đã chốt sổ lương.';
        } else if (code === 'ATTENDANCE_SHIFT_DUPLICATE') {
          task.errorMessage = 'Ca làm việc đã tồn tại cho ngày này.';
        } else if (code === 'ATTENDANCE_BAD_REFERENCE') {
          task.errorMessage = 'Ca hoặc nhân viên không tồn tại.';
        } else if (code === 'DATABASE_ERROR') {
          task.errorMessage = 'Lỗi máy chủ cơ sở dữ liệu. Vui lòng báo kỹ thuật.';
        } else {
          task.errorMessage = extractApiErrorMessage(err, 'Lỗi khi ghi nhận công hộ.');
        }
      } finally {
        running--;
        completed++;
        notify();

        // Pacing delay to avoid burst 429 rate limit
        if (pacingDelayMs > 0 && !checkCancelled()) {
          await new Promise((res) => setTimeout(res, pacingDelayMs));
        }
      }
    }
  };

  // Run up to concurrencyLimit workers in parallel
  const workers = Array.from({
    length: Math.min(concurrencyLimit, pendingTasks.length),
  }).map(() => worker());

  await Promise.all(workers);

  // If stopped early, mark remaining pending tasks as cancelled
  if (checkCancelled()) {
    for (const task of pendingTasks) {
      if (task.status === 'pending') {
        task.status = 'error';
        task.errorMessage = 'Đã hủy bởi người dùng.';
        errorCount++;
        completed++;
      }
    }
  }

  onProgress({
    total: tasks.length,
    completed: tasks.length,
    running: 0,
    success: successCount,
    skipped: skippedCount,
    error: errorCount,
    currentTaskDescription: undefined,
    isRunning: false,
    isFinished: true,
    isCancelled: checkCancelled(),
  });
}
