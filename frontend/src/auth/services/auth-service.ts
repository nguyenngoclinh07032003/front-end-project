import {
  ChangePasswordRequest,
  LoginRequest,
  LoginResponse,
  LoginResult,
  RefreshResponse,
  SessionItem,
  SessionMeResponse,
  TwoFactorDisablePayload,
  TwoFactorEnableResponse,
  TwoFactorSetupResponse,
  TwoFactorStatusResponse,
  UserProfile,
} from '@/auth/lib/models';
import { api, apiClient } from '@/lib/axios.config';
import { tokenStore } from './token-store';

export const authService = {
  /**
   * POST /auth/login
   * Body: { identifier, password, audience? }
   * Returns LoginResponse or TwoFactorChallengeResponse (when twoFactorRequired: true)
   */
  async login(credentials: LoginRequest): Promise<LoginResult> {
    const payload: LoginRequest = {
      identifier: credentials.identifier,
      password: credentials.password,
      audience: credentials.audience || 'web',
    };

    const response = await api.post<LoginResult>('/auth/login', payload);

    // If 2FA challenge is required, DO NOT set access token or authorization header
    if ('twoFactorRequired' in response && response.twoFactorRequired) {
      return response;
    }

    const { accessToken } = response as LoginResponse;

    // Save access token to RAM and set default header
    tokenStore.setAccessToken(accessToken);
    apiClient.defaults.headers.common.Authorization = `Bearer ${accessToken}`;

    return response;
  },

  /**
   * POST /auth/login/2fa
   * Body: { challengeToken, code }
   * Second step of 2FA login (returns same shape as login)
   */
  async login2fa(challengeToken: string, code: string): Promise<LoginResponse> {
    const response = await api.post<LoginResponse>('/auth/login/2fa', {
      challengeToken,
      code: code.trim(),
    });

    const { accessToken } = response;
    tokenStore.setAccessToken(accessToken);
    apiClient.defaults.headers.common.Authorization = `Bearer ${accessToken}`;

    return response;
  },

  /**
   * GET /auth/2fa
   * Returns current 2FA status
   */
  async get2faStatus(): Promise<TwoFactorStatusResponse> {
    return await api.get<TwoFactorStatusResponse>('/auth/2fa');
  },

  /**
   * POST /auth/2fa/setup
   * Step 1: Start 2FA setup and get QR / secret
   */
  async setup2fa(): Promise<TwoFactorSetupResponse> {
    return await api.post<TwoFactorSetupResponse>('/auth/2fa/setup');
  },

  /**
   * POST /auth/2fa/enable
   * Step 2: Confirm 2FA setup with 6-digit code and get recovery codes
   */
  async enable2fa(code: string): Promise<TwoFactorEnableResponse> {
    return await api.post<TwoFactorEnableResponse>('/auth/2fa/enable', {
      code: code.trim(),
    });
  },

  /**
   * POST /auth/2fa/disable
   * Disable 2FA with current password and code (TOTP or recovery code)
   */
  async disable2fa(payload: TwoFactorDisablePayload): Promise<void> {
    await apiClient.post('/auth/2fa/disable', {
      password: payload.password,
      code: payload.code.trim(),
    });
  },

  /**
   * POST /auth/refresh
   * Sends httpOnly cookie inj_refresh_token automatically
   */
  async refresh(): Promise<RefreshResponse> {
    const response = await api.post<RefreshResponse>('/auth/refresh');
    const { accessToken } = response;

    // Update in-memory access token and default header
    tokenStore.setAccessToken(accessToken);
    apiClient.defaults.headers.common.Authorization = `Bearer ${accessToken}`;

    return response;
  },

  /**
   * POST /auth/logout
   * Always succeeds (204) even if cookie expired.
   */
  async logout(): Promise<void> {
    try {
      await apiClient.post('/auth/logout');
    } catch (error) {
      console.warn('Logout request completed with error:', error);
    } finally {
      delete apiClient.defaults.headers.common.Authorization;
      tokenStore.clear();
    }
  },

  /**
   * POST /auth/logout-all
   * Revokes all active sessions across all devices.
   */
  async logoutAll(): Promise<{ revoked: number }> {
    return await api.post<{ revoked: number }>('/auth/logout-all');
  },

  /**
   * GET /auth/me
   * Fast in-memory session identity check (0 DB queries)
   */
  async getMe(): Promise<SessionMeResponse> {
    return await api.get<SessionMeResponse>('/auth/me');
  },

  /**
   * GET /auth/sessions
   * List of active sessions for current user
   */
  async getSessions(): Promise<SessionItem[]> {
    return await api.get<SessionItem[]>('/auth/sessions');
  },

  /**
   * POST /auth/change-password
   * Body: { currentPassword, newPassword (min 12 chars) }
   */
  async changePassword(data: ChangePasswordRequest): Promise<void> {
    await apiClient.post('/auth/change-password', data);
  },

  /**
   * GET /users/me
   * Complete employee profile information
   */
  async getProfile(): Promise<UserProfile> {
    return await api.get<UserProfile>('/users/me');
  },

  /**
   * POST /auth/email-verification
   * Request email verification code (200 OK)
   */
  async requestEmailVerification(): Promise<{
    code: string;
    message: string;
    expiresInMinutes?: number;
  }> {
    return await api.post('/auth/email-verification');
  },

  /**
   * POST /auth/verify-email
   * Submit 6-digit verification code
   */
  async verifyEmail(code: string): Promise<{
    code: string;
    message: string;
    emailVerified: boolean;
  }> {
    return await api.post('/auth/verify-email', { code });
  },

  /**
   * GET /users/:id
   * Requires Bearer token and 'users:view' permission
   */
  async getUserById(id: number): Promise<UserProfile> {
    return await api.get<UserProfile>(`/users/${id}`);
  },
};
