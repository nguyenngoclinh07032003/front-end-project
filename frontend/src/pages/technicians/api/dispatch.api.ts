import { hrmss } from '@/lib/axios.config';
import {
  Candidate,
  CandidatesResultSchema,
  DispatchSettings,
  DispatchSettingsSchema,
  UpdateDispatchSettingsDto,
  UpdateDispatchSettingsSchema,
} from '@/schemas/dispatch.schemas';

/**
 * Pure HTTP client layer for Dispatch Settings & Candidate Assignment.
 * All responses are parsed with strict Zod schemas.
 */
export const dispatchApi = {
  /**
   * Lấy cấu hình tự động bắn đơn: GET /office/dispatch/settings
   * Quyền: request.read.all hoặc request.manage
   */
  getSettings: async (signal?: AbortSignal): Promise<DispatchSettings> => {
    const raw = await hrmss.get<unknown>('/office/dispatch/settings', { signal });
    return DispatchSettingsSchema.parse(raw);
  },

  /**
   * Cập nhật cấu hình tự động bắn đơn: PUT /office/dispatch/settings
   * Quyền: request.manage
   */
  updateSettings: async (
    dto: UpdateDispatchSettingsDto,
    signal?: AbortSignal,
  ): Promise<DispatchSettings> => {
    const payload = UpdateDispatchSettingsSchema.parse(dto);
    const raw = await hrmss.put<unknown>('/office/dispatch/settings', payload, { signal });
    return DispatchSettingsSchema.parse(raw);
  },

  /**
   * Lấy danh sách kỹ thuật viên ứng viên đã được backend xếp hạng:
   * GET /office/requests/:id/candidates
   * Quyền: request.manage
   */
  getCandidates: async (
    requestId: number | string,
    signal?: AbortSignal,
  ): Promise<Candidate[]> => {
    const raw = await hrmss.get<unknown>(`/office/requests/${requestId}/candidates`, {
      signal,
    });
    const parsed = CandidatesResultSchema.parse(raw);
    return parsed.candidates;
  },

  /**
   * Phân công kỹ thuật viên cho đơn hàng:
   * POST /office/requests/:id/assign
   * Quyền: request.manage
   */
  assignTechnician: async (
    requestId: number | string,
    technicianId: number | string,
    signal?: AbortSignal,
  ): Promise<unknown> => {
    return hrmss.post(
      `/office/requests/${requestId}/assign`,
      { technician_id: Number(technicianId) },
      { signal },
    );
  },
};
