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
   * Sessions management is not supported by backend
   */
  getSessions: async (_signal?: AbortSignal): Promise<SessionItem[]> => [],

  /**
   * Sessions management is not supported by backend
   */
  deleteSession: async (_sessionId: string): Promise<void> => {},

  /**
   * Sessions management is not supported by backend
   */
  logoutAll: async () => ({ revoked: 0 }),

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
   * 2FA is not supported by backend
   */
  get2faStatus: async (_signal?: AbortSignal): Promise<TwoFactorStatusResponse> => ({
    enabled: false,
    enabledAt: null,
    remainingRecoveryCodes: 0,
  }),

  /**
   * 2FA is not supported by backend
   */
  setup2fa: async (): Promise<TwoFactorSetupResponse> => {
    throw new Error('Tính năng xác thực 2FA chưa được hỗ trợ trên hệ thống máy chủ.');
  },

  /**
   * 2FA is not supported by backend
   */
  enable2fa: async (_code: string): Promise<TwoFactorEnableResponse> => {
    throw new Error('Tính năng xác thực 2FA chưa được hỗ trợ trên hệ thống máy chủ.');
  },

  /**
   * 2FA is not supported by backend
   */
  disable2fa: async (_payload: TwoFactorDisablePayload): Promise<void> => {
    throw new Error('Tính năng xác thực 2FA chưa được hỗ trợ trên hệ thống máy chủ.');
  },
};
