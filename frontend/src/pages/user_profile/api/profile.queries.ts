import { useQuery } from '@tanstack/react-query';
import { DEFAULT_QUERY_OPTIONS } from '@/hooks/use-api-query';
import { queryKeys } from '@/lib/query-keys';
import { profileApi } from './profile.api';

/*
 * Profile & security screens render their own error / empty states,
 * so every query here handles errors locally (no global toast).
 */
const LOCAL = { handleErrorLocally: true } as const;

/** Logged-in user's own profile */
export function useMyProfile(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.users.me(),
    queryFn: ({ signal }) => profileApi.getMyProfile(signal),
    ...DEFAULT_QUERY_OPTIONS,
    enabled: options.enabled ?? true,
    meta: LOCAL,
  });
}

/**
 * Another user's profile (admin view).
 * Shares `users.detail(id)` with the users module, so edits from either screen stay in sync.
 */
export function useUserProfile(
  id: number | string | undefined,
  options: { enabled?: boolean } = {},
) {
  const numericId = id != null ? Number(id) : undefined;
  return useQuery({
    queryKey: queryKeys.users.detail(numericId ?? 0),
    queryFn: ({ signal }) => profileApi.getUserById(numericId as number, signal),
    ...DEFAULT_QUERY_OPTIONS,
    enabled: (options.enabled ?? true) && numericId != null && !Number.isNaN(numericId),
    meta: LOCAL,
  });
}

/** 2FA status — 2FA is currently not supported by backend */
export function useTwoFactorStatus(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.auth.twoFactor(),
    queryFn: ({ signal }) => profileApi.get2faStatus(signal),
    ...DEFAULT_QUERY_OPTIONS,
    enabled: options.enabled ?? false,
    meta: LOCAL,
  });
}

/** Active login sessions — sessions management is currently not supported by backend */
export function useSessions(options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: queryKeys.auth.sessions(),
    queryFn: ({ signal }) => profileApi.getSessions(signal),
    select: (data) => [...data].sort((a, b) => b.lastUsedAt - a.lastUsedAt),
    ...DEFAULT_QUERY_OPTIONS,
    staleTime: 0,
    enabled: options.enabled ?? false,
    meta: LOCAL,
  });
}
