import { z } from 'zod';

/**
 * Cấu hình tự động bắn đơn (Auto-Dispatch Settings) từ backend HRMSS:
 * GET /office/dispatch/settings
 * PUT /office/dispatch/settings
 */
export const DispatchSettingsSchema = z.object({
  auto_assign_enabled: z.boolean(),
  updated_by: z.number().nullable(), // null = chưa ai đổi (mặc định BẬT)
  updated_at: z.string().nullable(), // ISO UTC
});

export const UpdateDispatchSettingsSchema = z.object({
  auto_assign_enabled: z.boolean(),
});

/**
 * Kỹ thuật viên ứng viên được backend xếp hạng cho một đơn dịch vụ:
 * GET /office/requests/:id/candidates
 */
export const CandidateSchema = z.object({
  technician_id: z.number(),
  full_name: z.string().nullable().optional(),
  technician_name: z.string().nullable().optional(),
  employee_code: z.string().nullable().optional(),
  technician_code: z.string().nullable().optional(),
  eligible: z.boolean(),
  reasons: z.array(z.string()).default([]), // SPECIALTY_MISMATCH, TIME_CONFLICT, MAX_ACTIVE_JOBS...
  preferred: z.boolean().default(false), // thợ khách chỉ định
  active_jobs: z.number().default(0),
  distance_m: z.number().nullable().optional(),
  rating_average: z.number().nullable().optional(),
  score: z.number().default(0),
  team_eligible: z.boolean().optional(),
  covered_category_ids: z.array(z.number()).optional(),
  category_ids: z.array(z.number()).optional(),
});

export const CandidatesResponseSchema = z.object({
  request_id: z.number().optional().default(0),
  request_status: z.string().optional().default(''),
  candidates: z.array(CandidateSchema),
});

/**
 * Phản hồi danh sách ứng viên có thể ở dạng envelope { request_id, request_status, candidates }
 * hoặc mảng Candidate[] trực tiếp.
 */
export const CandidatesResultSchema = z.union([
  CandidatesResponseSchema,
  z.array(CandidateSchema).transform((candidates) => ({
    request_id: 0,
    request_status: '',
    candidates,
  })),
]);

export type DispatchSettings = z.infer<typeof DispatchSettingsSchema>;
export type UpdateDispatchSettingsDto = z.infer<typeof UpdateDispatchSettingsSchema>;
export type Candidate = z.infer<typeof CandidateSchema>;
export type CandidatesResponse = z.infer<typeof CandidatesResponseSchema>;
