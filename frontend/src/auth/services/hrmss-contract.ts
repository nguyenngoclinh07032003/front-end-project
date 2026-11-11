import type { AuthUser, LoginResponse, UserProfile } from '../lib/models';
import { mediaUrl } from '@/lib/media';

export interface ApiEnvelope<T> {
  code: string;
  message: string;
  data: T;
}

export interface HrmssUser {
  user_id: number | string;
  username?: string;
  email?: string;
  full_name?: string;
  role: string | { role_code: string };
  account_status?: string;
  created_at?: string;
}

export interface HrmssMe {
  account: HrmssUser;
  profile: {
    user_id: string | number;
    full_name: string | null;
    phone?: string | null;
    address?: string | null;
    avatar_url?: string | null;
    ava_storage_reference?: string | null;
  } | null;
  permissions: string[];
}

export function normalizeMe(data: HrmssMe) {
  if (!data?.account)
    throw new Error('Backend không trả về account trong /auth/me.');
  const rawAvatar =
    data.profile?.avatar_url ||
    data.profile?.ava_storage_reference ||
    (data.account as any)?.ava_storage_reference ||
    (data.account as any)?.avatar_url;
  const resolvedAvatar = mediaUrl(rawAvatar) ?? undefined;
  const identity = {
    ...data.account,
    full_name: data.profile?.full_name ?? data.account.full_name,
    avatar: resolvedAvatar,
  };
  return {
    ...normalizeUser(identity),
    avatar: resolvedAvatar,
    sessionId: '',
    jti: '',
    audience: '',
    roles: normalizeRoles(identity),
    permissions: data.permissions ?? [],
    profile: {
      ...normalizeProfile(identity),
      avatar: resolvedAvatar,
      isActive: data.account.account_status === 'ACTIVE',
      createdAt: data.account.created_at ?? '',
    },
  };
}

export interface HrmssToken {
  access_token: string;
  expires_in?: number;
}

export type HrmssLogin = HrmssToken &
  (HrmssUser | { user: HrmssUser } | { account: HrmssUser }) & {
    permissions?: string[];
  };

export function normalizeRoles(user: HrmssUser): string[] {
  const role = typeof user.role === 'string' ? user.role : user.role?.role_code;
  if (!role) throw new Error('Backend không trả về vai trò người dùng hợp lệ.');
  return [role];
}

export function normalizeToken(data: HrmssToken) {
  if (!data || typeof data.access_token !== 'string' || !data.access_token) {
    throw new Error('Backend không trả về access_token hợp lệ.');
  }
  return { accessToken: data.access_token, expiresIn: data.expires_in };
}

export function normalizeUser(user: HrmssUser & { avatar?: string }): AuthUser {
  if (
    !user ||
    user.user_id == null ||
    (typeof user.user_id !== 'string' && typeof user.user_id !== 'number') ||
    String(user.user_id).trim() === '' ||
    !Number.isSafeInteger(Number(user.user_id)) ||
    Number(user.user_id) <= 0
  ) {
    throw new Error('Backend không trả về user_id hợp lệ.');
  }
  return {
    id: Number(user.user_id),
    username: user.username ?? '',
    email: user.email ?? '',
    fullName: user.full_name || user.username || '',
    avatar: user.avatar,
  };
}

export function normalizeLogin(data: HrmssLogin): LoginResponse {
  const token = normalizeToken(data);
  const identity =
    'account' in data ? data.account : 'user' in data ? data.user : data;
  const user = normalizeUser(identity);
  return {
    ...token,
    user,
    roles: normalizeRoles(identity),
    permissions: Array.isArray(data.permissions)
      ? data.permissions.filter((permission) => typeof permission === 'string')
      : [],
  };
}

export function normalizeProfile(user: HrmssUser & { avatar?: string }): UserProfile {
  return {
    ...normalizeUser(user),
    avatar: user.avatar,
    employeeCode: null,
    department: null,
    positionId: null,
    hireDate: null,
    employmentStatus: '',
    isActive: true,
    lastLoginAt: '',
    createdAt: '',
  };
}
