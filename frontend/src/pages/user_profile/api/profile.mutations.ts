import { useAuth } from '@/auth/context/auth-context';
import { useMutation } from '@tanstack/react-query';
import { LOCAL_ERROR_META, useInvalidate } from '@/hooks/use-invalidate';
import { queryKeys } from '@/lib/query-keys';
import type {
  ChangePasswordPayload,
  TwoFactorDisablePayload,
  UpdateMyProfileDto,
  UpdateUserProfileDto,
} from '../types';
import { profileApi } from './profile.api';

/*
 * Dependency map:
 * - users        → own profile (`users.me`), admin profile (`users.detail`), user lists & dropdowns
 * - positions    → admin profile edit can move a user to another position (userCount)
 * - auth.2fa     → enable / disable 2FA
 * - auth.sessions→ revoke session, change password (revokes other sessions)
 *
 * All dialogs render their own error UI → LOCAL_ERROR_META.
 */

export function useUpdateMyProfile() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (
      args:
        | UpdateMyProfileDto
        | { payload: UpdateMyProfileDto; file?: File | null },
    ) => {
      if ('payload' in args) {
        return profileApi.updateMyProfile(args.payload, args.file);
      }
      return profileApi.updateMyProfile(args);
    },
    onSuccess: () => invalidate(queryKeys.users.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useUpdateUserProfile() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({
      id,
      payload,
      file,
    }: {
      id: number | string;
      payload: UpdateUserProfileDto;
      file?: File | null;
    }) => profileApi.updateUserProfile(id, payload, file),
    onSuccess: () => invalidate(queryKeys.users.all, queryKeys.positions.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useChangePassword() {
  const { changePassword } = useAuth();
  return useMutation({
    mutationFn: (data: ChangePasswordPayload) => changePassword(data.currentPassword, data.newPassword),
    meta: LOCAL_ERROR_META,
  });
}

export function useRequestEmailVerification() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: () => profileApi.requestEmailVerification(),
    // Stale badge: server reports the email was verified elsewhere
    onSuccess: (res) => {
      if (res.code === 'EMAIL_ALREADY_VERIFIED') return invalidate(queryKeys.users.all);
    },
    meta: LOCAL_ERROR_META,
  });
}

export function useVerifyEmail() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (code: string) => profileApi.verifyEmail(code),
    // `emailVerified` flag on the profile / user rows
    onSuccess: () => invalidate(queryKeys.users.all),
    meta: LOCAL_ERROR_META,
  });
}

export function useSetupTwoFactor() {
  return useMutation({
    mutationFn: () => profileApi.setup2fa(),
    meta: LOCAL_ERROR_META,
  });
}

export function useEnableTwoFactor() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (code: string) => profileApi.enable2fa(code),
    onSuccess: () => invalidate(queryKeys.auth.twoFactor()),
    meta: LOCAL_ERROR_META,
  });
}

export function useDisableTwoFactor() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (payload: TwoFactorDisablePayload) => profileApi.disable2fa(payload),
    onSuccess: () => invalidate(queryKeys.auth.twoFactor()),
    meta: LOCAL_ERROR_META,
  });
}

export function useDeleteSession() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (sessionId: string) => profileApi.deleteSession(sessionId),
    // onSettled: a 404 means the session is already gone → list must refresh too
    onSettled: () => invalidate(queryKeys.auth.sessions()),
    meta: LOCAL_ERROR_META,
  });
}

export function useLogoutAllSessions() {
  return useMutation({
    mutationFn: () => profileApi.logoutAll(),
    meta: LOCAL_ERROR_META,
  });
}
