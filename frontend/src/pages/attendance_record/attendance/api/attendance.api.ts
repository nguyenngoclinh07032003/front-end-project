import { hrmss } from '@/lib/axios.config';
import {
  TodayStatusSchema,
  ClockResponseSchema,
  MyAttendanceResponseSchema,
  AttendanceRecordsResponseSchema,
  ShiftTemplatesResponseSchema,
  ShiftTemplateSingleResponseSchema,
  AssignShiftTemplateResponseSchema,
  type TodayStatus,
  type AttendanceRecord,
  type ClockBody,
  type ReviewAttendanceBody,
  type ShiftTemplate,
  type ShiftTemplateCreate,
  type ShiftTemplateUpdate,
  type AssignShiftTemplateBody,
} from '@/schemas/attendance.schemas';

export interface GetAttendanceRecordsParams {
  from?: string;
  to?: string;
  user_id?: number;
  attendance_status?: string;
  approval_status?: string;
  page?: number;
  limit?: number;
}

export const attendanceApi = {
  /** GET /attendance/me/today */
  getTodayStatus: async (signal?: AbortSignal): Promise<TodayStatus> => {
    const raw = await hrmss.get<unknown>('/attendance/me/today', { signal });
    return TodayStatusSchema.parse(raw);
  },

  /** POST /attendance/me/clock-in */
  clockIn: async (body: ClockBody): Promise<AttendanceRecord> => {
    const raw = await hrmss.post<unknown>('/attendance/me/clock-in', body);
    return ClockResponseSchema.parse(raw).record;
  },

  /** POST /attendance/me/clock-out */
  clockOut: async (body: ClockBody): Promise<AttendanceRecord> => {
    const raw = await hrmss.post<unknown>('/attendance/me/clock-out', body);
    return ClockResponseSchema.parse(raw).record;
  },

  /** GET /attendance/me?from=YYYY-MM-DD&to=YYYY-MM-DD */
  getMyAttendance: async (
    params: { from: string; to: string },
    signal?: AbortSignal,
  ): Promise<{ from: string; to: string; items: AttendanceRecord[] }> => {
    const raw = await hrmss.get<unknown>('/attendance/me', {
      params,
      signal,
    });
    return MyAttendanceResponseSchema.parse(raw);
  },

  /** GET /attendance/records?... */
  getAttendanceRecords: async (
    params: GetAttendanceRecordsParams,
    signal?: AbortSignal,
  ) => {
    const raw = await hrmss.get<unknown>('/attendance/records', {
      params,
      signal,
    });
    return AttendanceRecordsResponseSchema.parse(raw);
  },

  /** POST /attendance/records/:id/review */
  reviewAttendance: async (
    id: number,
    body: ReviewAttendanceBody,
  ): Promise<AttendanceRecord> => {
    const raw = await hrmss.post<unknown>(
      `/attendance/records/${id}/review`,
      body,
    );
    return ClockResponseSchema.parse(raw).record;
  },

  /** GET /attendance/shift-templates */
  getShiftTemplates: async (signal?: AbortSignal): Promise<ShiftTemplate[]> => {
    const raw = await hrmss.get<unknown>('/attendance/shift-templates', {
      signal,
    });
    return ShiftTemplatesResponseSchema.parse(raw).items;
  },

  /** POST /attendance/shift-templates */
  createShiftTemplate: async (
    body: ShiftTemplateCreate,
  ): Promise<ShiftTemplate> => {
    const raw = await hrmss.post<unknown>('/attendance/shift-templates', body);
    return ShiftTemplateSingleResponseSchema.parse(raw).template;
  },

  /** PATCH /attendance/shift-templates/:id */
  updateShiftTemplate: async (
    id: number,
    body: ShiftTemplateUpdate,
  ): Promise<ShiftTemplate> => {
    const raw = await hrmss.patch<unknown>(
      `/attendance/shift-templates/${id}`,
      body,
    );
    return ShiftTemplateSingleResponseSchema.parse(raw).template;
  },

  /** PUT /attendance/staff/:userId/shift-template */
  assignShiftTemplate: async (
    userId: number,
    body: AssignShiftTemplateBody,
  ) => {
    const raw = await hrmss.put<unknown>(
      `/attendance/staff/${userId}/shift-template`,
      body,
    );
    return AssignShiftTemplateResponseSchema.parse(raw);
  },

  /* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
  /** @deprecated Legacy VietHaShop stubs for unmounted components */
  grid: async (_params?: any, _signal?: AbortSignal) => ({ items: [], users: [], daysInMonth: 30 } as any),
  create: async (_dto?: any) => ({} as any),
  pending: async (_signal?: AbortSignal) => ([] as any),
  update: async (_id: any, _dto: any) => ({} as any),
  checkIn: async (_dto?: any) => ({} as any),
  approveShift: async (..._args: any[]) => ({} as any),
  rejectShift: async (..._args: any[]) => ({} as any),
  removeShift: async (..._args: any[]) => ({} as any),
};

/** @deprecated Legacy VietHaShop types */
export type AttendanceGridParams = Record<string, any>;

