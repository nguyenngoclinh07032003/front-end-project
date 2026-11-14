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
import { api, apiClient, refreshTokensSingleFlight } from '@/lib/axios.config';
import {
  normalizeLogin,
  normalizeMe,
  normalizeToken,
  type ApiEnvelope,
  type HrmssLogin,
  type HrmssMe,
} from './hrmss-contract';
import { tokenStore } from './token-store';

export const authService = {
  /**
   * POST /auth/login
   * Body: { identifier, password }
   * Returns LoginResponse or TwoFactorChallengeResponse (when twoFactorRequired: true)
   */
  async login(credentials: LoginRequest): Promise<LoginResult> {
    const payload: LoginRequest = {
      identifier: credentials.identifier,
      password: credentials.password,
    };

    const envelope = await api.post<ApiEnvelope<HrmssLogin>>(
      '/auth/login',
      payload,
    );
    const token = normalizeToken(envelope.data);
    let response: LoginResponse;
    try {
      response = normalizeLogin(envelope.data);
    } catch {
      // Some deployments return only a token or an incomplete account at login.
      // Resolve the authenticated identity from /auth/me instead of guessing an ID.
      tokenStore.setAccessToken(token.accessToken);
      try {
        const meEnvelope = await api.get<ApiEnvelope<HrmssMe>>('/auth/me');
        const me = normalizeMe(meEnvelope.data);
        response = {
          ...token,
          user: {
            id: me.id,
            username: me.username,
            fullName: me.fullName,
            email: me.email,
          },
          roles: me.roles,
          permissions: me.permissions,
        };
      } catch (error) {
        tokenStore.clear();
        throw error;
      }
    }
    tokenStore.setAccessToken(response.accessToken);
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
   * 2FA is not supported by backend - returns disabled status without API call
   */
  async get2faStatus(): Promise<TwoFactorStatusResponse> {
    return { enabled: false, enabledAt: null, remainingRecoveryCodes: 0 };
  },

  /**
   * 2FA setup is not supported by backend
   */
  async setup2fa(): Promise<TwoFactorSetupResponse> {
    throw new Error('Tính năng xác thực 2FA chưa được hỗ trợ trên hệ thống máy chủ.');
  },

  /**
   * 2FA enable is not supported by backend
   */
  async enable2fa(_code: string): Promise<TwoFactorEnableResponse> {
    throw new Error('Tính năng xác thực 2FA chưa được hỗ trợ trên hệ thống máy chủ.');
  },

  /**
   * 2FA disable is not supported by backend
   */
  async disable2fa(_payload: TwoFactorDisablePayload): Promise<void> {
    throw new Error('Tính năng xác thực 2FA chưa được hỗ trợ trên hệ thống máy chủ.');
  },

  /**
   * POST /auth/refresh
   * Sends the httpOnly refresh_token cookie automatically
   */
  async refresh(): Promise<RefreshResponse> {
    const accessToken = await refreshTokensSingleFlight();
    return { accessToken };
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
   * Sessions management is not supported by backend
   */
  async logoutAll(): Promise<{ revoked: number }> {
    return { revoked: 0 };
  },

  /**
   * GET /auth/me
   * Fast in-memory session identity check (0 DB queries)
   */
  async getMe(): Promise<SessionMeResponse> {
    const response = await api.get<ApiEnvelope<HrmssMe>>('/auth/me');
    return normalizeMe(response.data);
  },

  /**
   * Sessions management is not supported by backend - returns empty list without API call
   */
  async getSessions(): Promise<SessionItem[]> {
    return [];
  },

  /**
   * POST /auth/change-password
   * Body: current_password, new_password, confirm_password (8–64 characters).
   */
  async changePassword(data: ChangePasswordRequest): Promise<void> {
    await apiClient.post('/auth/change-password', {
      current_password: data.currentPassword,
      new_password: data.newPassword,
      confirm_password: data.newPassword,
    });
  },

  /**
   * GET /auth/me
   * Complete employee profile information
   */
  async getProfile(): Promise<UserProfile> {
    const response = await api.get<ApiEnvelope<HrmssMe>>('/auth/me');
    return normalizeMe(response.data).profile;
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
