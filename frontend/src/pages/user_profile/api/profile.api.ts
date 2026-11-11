import { api, apiClient } from '@/lib/axios.config';
import { toBody } from '@/lib/media';
import {
  ChangePasswordPayload,
  EmailVerificationConfirmResponse,
  EmailVerificationRequestResponse,
  SessionItem,
  TwoFactorDisablePayload,
  TwoFactorEnableResponse,
  TwoFactorSetupResponse,
  TwoFactorStatusResponse,
  UpdateMyProfileDto,
  UpdateUserProfileDto,
  UserProfileResponse,
} from '../types';

/** Pure HTTP layer for the profile / account-security screens. */
export const profileApi = {
  /**
   * GET /users/me
   * Complete employee profile information for current user
   */
  getMyProfile: (signal?: AbortSignal) =>
    api.get<UserProfileResponse>('/users/me', { signal }),

  /**
   * GET /users/:id
   * Requires Bearer token and 'users:view' permission
   */
  getUserById: (id: number | string, signal?: AbortSignal) =>
    api.get<UserProfileResponse>(`/users/${id}`, { signal }),

  /**
   * PATCH /users/me
   * Updates current user's profile (4 fields: phone, avatarUrl, dateOfBirth, address)
   */
  updateMyProfile: (payload: UpdateMyProfileDto, avatarFile?: File | null) => {
    const body = avatarFile ? toBody(payload, [avatarFile], 'avatar') : payload;
    return api.patch<UserProfileResponse>('/users/me', body);
  },

  /**
   * PATCH /users/:id
   * Admin updates user profile (7 fields, requires 'users:update')
   */
  updateUserProfile: (
    id: number | string,
    payload: UpdateUserProfileDto,
    avatarFile?: File | null,
  ) => {
    const body = avatarFile ? toBody(payload, [avatarFile], 'avatar') : payload;
    return api.patch<UserProfileResponse>(`/users/${id}`, body);
  },

  /**
   * GET /auth/sessions
   * List of active sessions for current user
   */
  getSessions: (signal?: AbortSignal) =>
    api.get<SessionItem[]>('/auth/sessions', { signal }),

  /**
   * DELETE /auth/sessions/:sessionId
   * Revoke a single active session (204 No Content)
   */
  deleteSession: async (sessionId: string): Promise<void> => {
    await apiClient.delete(`/auth/sessions/${sessionId}`);
  },

  /**
   * POST /auth/logout-all
   * Revokes all active sessions across all devices (including current)
   */
  logoutAll: () => api.post<{ revoked: number }>('/auth/logout-all'),

  /**
   * POST /auth/change-password
   * Changes password (HTTP 200; all sessions revoked).
   */
  changePassword: async (data: ChangePasswordPayload): Promise<void> => {
    await apiClient.post('/auth/change-password', {current_password:data.currentPassword,new_password:data.newPassword,confirm_password:data.newPassword});
  },

  /**
   * POST /auth/email-verification
   * Request email verification code (200 OK)
   */
  requestEmailVerification: () =>
    api.post<EmailVerificationRequestResponse>('/auth/email-verification'),

  /**
   * POST /auth/verify-email
   * Submit 6-digit verification code
   */
  verifyEmail: (code: string) =>
    api.post<EmailVerificationConfirmResponse>('/auth/verify-email', { code }),

  /**
   * GET /auth/2fa
   * Get 2FA status for the current user
   */
  get2faStatus: (signal?: AbortSignal) =>
    api.get<TwoFactorStatusResponse>('/auth/2fa', { signal }),

  /**
   * POST /auth/2fa/setup
   * Generate 2FA secret and OTP auth URI
   */
  setup2fa: () => api.post<TwoFactorSetupResponse>('/auth/2fa/setup'),

  /**
   * POST /auth/2fa/enable
   * Verify code and enable 2FA, receiving recovery codes
   */
  enable2fa: (code: string) =>
    api.post<TwoFactorEnableResponse>('/auth/2fa/enable', { code: code.trim() }),

  /**
   * POST /auth/2fa/disable
   * Disable 2FA using password and verification code
   */
  disable2fa: async (payload: TwoFactorDisablePayload): Promise<void> => {
    await apiClient.post('/auth/2fa/disable', {
      password: payload.password,
      code: payload.code.trim(),
    });
  },
};
