import {
  PropsWithChildren,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AuthContext } from '@/auth/context/auth-context';
import {
  AuthModel,
  LoginResponse,
  LoginResult,
  SessionItem,
  UserModel,
  UserProfile,
} from '@/auth/lib/models';
import { authService } from '@/auth/services/auth-service';
import { tokenStore } from '@/auth/services/token-store';
import { hasCustomerRole } from '@/auth/lib/helpers';
import { authBroadcast } from '@/auth/services/auth-broadcast';
import {
  apiClient,
  isRefreshRejected,
  setAuthCallbacks,
} from '@/lib/axios.config';
import { queryClient } from '@/providers/query-client';
import { socketService } from '@/services/socket.service';

/** Thời gian chờ giữa các lần thử refresh lại khi lỗi tạm thời (mạng, 5xx). */
const REFRESH_RETRY_DELAYS_MS = [5_000, 15_000, 30_000];
/** Số lần thử lại khôi phục phiên khi khởi động trước khi về trang đăng nhập. */
const VERIFY_MAX_RETRIES = 3;

const retryDelay = (attempt: number) =>
  REFRESH_RETRY_DELAYS_MS[
    Math.min(attempt, REFRESH_RETRY_DELAYS_MS.length - 1)
  ];

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export function AuthProvider({ children }: PropsWithChildren) {
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<UserModel | undefined>(undefined);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [roles, setRoles] = useState<string[]>([]);
  const [permissions, setPermissions] = useState<string[]>([]);
  const initStarted = useRef(false);

  const isAdmin = roles.includes('ADMIN') || user?.is_admin === true;

  const clearSession = useCallback(() => {
    delete apiClient.defaults.headers.common.Authorization;
    tokenStore.clear();
    queryClient.clear();
    setIsAuthenticated(false);
    setUser(undefined);
    setProfile(null);
    setRoles([]);
    setPermissions([]);
    socketService.disconnect();
    try {
      localStorage.removeItem('accessToken');
    } catch {}
  }, []);

  const rejectCustomerSession = useCallback(async () => {
    try {
      await authService.logout().catch(() => {});
    } finally {
      clearSession();
      if (
        typeof window !== 'undefined' &&
        !window.location.pathname.startsWith('/error/404')
      ) {
        window.location.replace('/error/404');
      }
    }
  }, [clearSession]);

  // Silent refresh: chỉ xoá phiên khi refresh bị từ chối (400/401).
  // Lỗi mạng / 5xx (502 khi deploy, 503 SESSION_UNAVAILABLE) -> giữ phiên,
  // thử lại với backoff 5s, 15s, 30s (tối đa 30s).
  const runSilentRefresh = useCallback(
    async (attempt: number): Promise<void> => {
      try {
        // onRefreshSuccess (axios.config) tự lên lịch lần refresh kế tiếp.
        await authService.refresh();
      } catch (error) {
        if (isRefreshRejected(error)) {
          console.warn('Scheduled silent refresh rejected:', error);
          clearSession();
          return;
        }
        if (!tokenStore.getAccessToken()) return;
        const delay = retryDelay(attempt);
        console.warn(
          `Scheduled silent refresh failed, retrying in ${delay / 1000}s:`,
          error,
        );
        tokenStore.scheduleRefreshRetry(delay, () =>
          runSilentRefresh(attempt + 1),
        );
      }
    },
    [clearSession],
  );

  const scheduleRefresh = useCallback(
    (expiresIn: number | undefined) => {
      if (expiresIn === undefined || !Number.isFinite(expiresIn)) return;
      if (expiresIn <= 60) {
        // Token sắp hết hạn (vd. nhận từ tab khác): refresh ngay.
        tokenStore.scheduleRefreshRetry(0, () => runSilentRefresh(0));
        return;
      }
      tokenStore.scheduleSilentRefresh(expiresIn, () => runSilentRefresh(0));
    },
    [runSilentRefresh],
  );

  // Sync user and profile details from backend
  const syncSession = useCallback(async () => {
    try {
      const me = await authService.getMe();

      // Block CUSTOMER role upon session restoration
      if (hasCustomerRole(me.roles)) {
        await rejectCustomerSession();
        return;
      }

      setRoles(me.roles || []);
      setPermissions(me.permissions || []);

      const userModel: UserModel = {
        id: me.id,
        username: me.username,
        fullName: me.username,
        fullname: me.username,
        roles: me.roles,
        permissions: me.permissions,
        is_admin: me.roles?.includes('ADMIN'),
        avatar: (me as { avatar?: string }).avatar,
      };

      // Also try fetching profile in background to get fullName & email
      try {
        const userProfile = me.profile ?? (await authService.getProfile());
        setProfile(userProfile);
        userModel.email = userProfile.email || undefined;
        userModel.fullName = userProfile.fullName || me.username;
        userModel.fullname = userProfile.fullName || me.username;
        userModel.avatar =
          userProfile.avatar ||
          (userProfile as { avatarUrl?: string })?.avatarUrl ||
          (me as { avatar?: string }).avatar ||
          userModel.avatar;
      } catch {
        // Ignore profile fetch failure if minimal permissions
      }

      setUser(userModel);
      setIsAuthenticated(true);
    } catch (error) {
      console.error('Session sync error:', error);
    }
  }, [rejectCustomerSession]);

  // Initialize app: Restore session via POST /auth/refresh on reload / startup
  const verify = useCallback(async () => {
    try {
      for (let attempt = 0; ; attempt++) {
        try {
          const refreshRes = await authService.refresh();
          scheduleRefresh(refreshRes.expiresIn);
          break;
        } catch (error) {
          // 400/401: chưa đăng nhập / cookie không hợp lệ -> về đăng nhập.
          // Lỗi tạm thời: thử lại vài lần trước khi bỏ cuộc.
          if (isRefreshRejected(error) || attempt >= VERIFY_MAX_RETRIES) {
            throw error;
          }
          await wait(retryDelay(attempt));
        }
      }
      await syncSession();
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [scheduleRefresh, syncSession, clearSession]);

  useEffect(() => {
    // Setup Axios interceptor callbacks
    setAuthCallbacks({
      onAuthFailure: () => {
        delete apiClient.defaults.headers.common.Authorization;
        tokenStore.clear();
        queryClient.clear();
        setIsAuthenticated(false);
        setUser(undefined);
        setProfile(null);
        setRoles([]);
        setPermissions([]);
        socketService.disconnect();
      },
      onRefreshSuccess: (newAccessToken, expiresIn) => {
        scheduleRefresh(expiresIn);
        socketService.reconnectWithToken(newAccessToken);
      },
    });

    if (!initStarted.current) {
      initStarted.current = true;
      void verify();
    }
  }, [verify, scheduleRefresh]);

  const handleAuthSuccess = async (res: LoginResponse) => {
    // Block CUSTOMER role immediately
    if (hasCustomerRole(res.roles)) {
      await rejectCustomerSession();
      throw new Error('CUSTOMER_ROLE_BLOCKED');
    }

    // Clear queryClient cache & set header immediately to prevent session bleed
    queryClient.clear();
    apiClient.defaults.headers.common.Authorization = `Bearer ${res.accessToken}`;

    scheduleRefresh(res.expiresIn);

    const userModel: UserModel = {
      id: res.user.id,
      username: res.user.username,
      fullName: res.user.fullName,
      fullname: res.user.fullName,
      email: res.user.email,
      roles: res.roles || [],
      permissions: res.permissions || [],
      is_admin: res.roles?.includes('ADMIN'),
    };

    setUser(userModel);
    setRoles(res.roles || []);
    setPermissions(res.permissions || []);
    setIsAuthenticated(true);

    // Fetch profile in background
    try {
      const me = await authService.getMe();
      const userProfile = me.profile ?? (await authService.getProfile());
      setProfile(userProfile);
      setRoles(me.roles);
      setPermissions(me.permissions);
      userModel.roles = me.roles;
      userModel.permissions = me.permissions;
      userModel.is_admin = me.roles.includes('ADMIN');
      userModel.email = userProfile.email || userModel.email;
      userModel.username = userProfile.username || userModel.username;
      userModel.fullName = userProfile.fullName || userModel.fullName;
      userModel.fullname = userModel.fullName;
      userModel.avatar =
        userProfile.avatar ||
        (userProfile as { avatarUrl?: string })?.avatarUrl ||
        (me as { avatar?: string }).avatar ||
        userModel.avatar;
      setUser({ ...userModel });
    } catch {
      // Optional
    }
  };

  const login = async (
    identifier: string,
    password: string,
    audience?: 'web' | 'extension',
  ): Promise<LoginResult> => {
    try {
      setLoading(true);
      const res = await authService.login({
        identifier,
        password,
        audience: audience || 'web',
      });

      // If 2FA challenge is required, return directly without initializing session
      if ('twoFactorRequired' in res && res.twoFactorRequired) {
        return res;
      }

      const session = res as LoginResponse;
      // Login may only return an ID and role; retain the entered identifier as a display fallback.
      session.user.username ||= identifier;
      await handleAuthSuccess(session);
      return res;
    } finally {
      setLoading(false);
    }
  };

  const login2fa = async (
    challengeToken: string,
    code: string,
  ): Promise<LoginResponse> => {
    try {
      setLoading(true);
      const res = await authService.login2fa(challengeToken, code);
      await handleAuthSuccess(res);
      return res;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } finally {
      clearSession();
      // Báo các tab khác: cookie refresh đã bị thu hồi.
      authBroadcast.publishLogout();
    }
  };

  const logoutAll = async (): Promise<number> => {
    try {
      const res = await authService.logoutAll();
      await logout();
      return res.revoked;
    } catch {
      await logout();
      return 0;
    }
  };

  const changePassword = async (
    currentPassword: string,
    newPassword: string,
  ) => {
    await authService.changePassword({ currentPassword, newPassword });
    // Backend revokes all sessions and clears the refresh cookie on success.
    clearSession();
    authBroadcast.publishLogout();
  };

  const refreshSession = async () => {
    await syncSession();
  };

  const refreshProfile = async (): Promise<UserProfile | null> => {
    try {
      const me = await authService.getMe();
      const p = me.profile ?? (await authService.getProfile());
      setProfile(p);
      const newAvatar =
        p?.avatar ||
        (p as { avatarUrl?: string })?.avatarUrl ||
        (me as { avatar?: string })?.avatar;
      setUser((prev) =>
        prev
          ? {
              ...prev,
              fullName: p?.fullName || prev.fullName,
              fullname: p?.fullName || prev.fullname,
              email: p?.email || prev.email,
              avatar: newAvatar ?? prev.avatar,
            }
          : undefined,
      );
      return p;
    } catch {
      return null;
    }
  };

  const getSessions = async (): Promise<SessionItem[]> => {
    return await authService.getSessions();
  };

  // Permission & Role Check Helpers (Section 5)
  const can = useCallback(
    (permission: string) => permissions.includes(permission),
    [permissions],
  );

  const hasRole = useCallback((role: string) => roles.includes(role), [roles]);

  const hasAnyPermission = useCallback(
    (perms: string[]) => perms.some((p) => permissions.includes(p)),
    [permissions],
  );

  const hasAllPermissions = useCallback(
    (perms: string[]) => perms.every((p) => permissions.includes(p)),
    [permissions],
  );

  const legacyAuth: AuthModel | undefined = isAuthenticated
    ? {
        access_token: tokenStore.getAccessToken() || '',
      }
    : undefined;

  return (
    <AuthContext.Provider
      value={{
        loading,
        setLoading,
        isAuthenticated,
        user,
        setUser,
        profile,
        roles,
        permissions,
        isAdmin,
        login,
        login2fa,
        logout,
        logoutAll,
        changePassword,
        refreshSession,
        refreshProfile,
        verify,
        can,
        hasRole,
        hasAnyPermission,
        hasAllPermissions,
        getSessions,
        auth: legacyAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
