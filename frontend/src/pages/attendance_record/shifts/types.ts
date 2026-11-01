export interface Shift {
  id: number;
  code: string;
  name: string;
  startTime: string; // 'HH:mm'
  endTime: string; // 'HH:mm'
  durationMinutes: number;
  crossesMidnight: boolean;
  sortOrder: number;
  isActive: boolean;
  attendanceCount: number;
}

export interface CreateShiftDto {
  code: string; // <= 5 chars
  name: string; // <= 50 chars
  startTime: string; // 'HH:mm'
  endTime: string; // 'HH:mm'
  sortOrder?: number;
  isActive?: boolean;
}

export interface UpdateShiftDto {
  code?: string;
  name?: string;
  startTime?: string;
  endTime?: string;
  sortOrder?: number;
  isActive?: boolean;
}

export interface ShiftInUseDetails {
  attendanceCount?: number;
}

export interface ApiErrorResponse {
  statusCode?: number;
  code?: string;
  message: string;
  details?: ShiftInUseDetails & {
    fields?: string[];
    resource?: string;
  };
}

/**
 * Format durationMinutes into friendly human readable Vietnamese string
 * E.g. 480 -> "8h", 510 -> "8h 30m", 45 -> "45m"
 */
export function formatShiftDuration(minutes?: number | null): string {
  if (minutes == null || isNaN(minutes) || minutes <= 0) return '0m';

  const hours = Math.floor(minutes / 60);
  const remainingMins = minutes % 60;

  if (hours > 0 && remainingMins > 0) {
    return `${hours}h ${remainingMins}m`;
  }
  if (hours > 0) {
    return `${hours}h`;
  }
  return `${remainingMins}m`;
}

/**
 * Safely format time string to 'HH:mm' (strip seconds if returned as 'HH:mm:ss')
 */
export function formatShiftTime(timeStr?: string | null): string {
  if (!timeStr) return '--:--';
  const parts = timeStr.split(':');
  if (parts.length >= 2) {
    return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}`;
  }
  return timeStr;
}
