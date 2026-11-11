// InJ Auth Contracts & Models based on PROMPT_FRONTEND.md

export interface LoginRequest {
  identifier: string;
  password: string;
  audience?: 'web' | 'extension';
}

export interface AuthUser {
  id: number;
  username: string;
  fullName: string;
  email: string;
  avatar?: string;
  emailVerified?: boolean;
  mustChangePassword?: boolean;
}

export interface LoginResponse {
  accessToken: string;
  expiresIn?: number; // Only schedule refresh when the backend supplies a lifetime.
  user: AuthUser;
  roles: string[];
  permissions: string[];
}

export interface TwoFactorChallengeResponse {
  twoFactorRequired: true;
  challengeToken: string;
  expiresInSeconds: number;
}

export type LoginResult = LoginResponse | TwoFactorChallengeResponse;

export interface TwoFactorStatusResponse {
  enabled: boolean;
  enabledAt: string | null;
  remainingRecoveryCodes: number;
}

export interface TwoFactorSetupResponse {
  secret: string;
  otpauthUri: string;
  expiresInSeconds: number;
}

export interface TwoFactorEnableResponse {
  code: string;
  message: string;
  recoveryCodes: string[];
}

export interface TwoFactorDisablePayload {
  password: string;
  code: string;
}

export interface RefreshResponse {
  accessToken: string;
  expiresIn?: number;
}

export interface SessionMeResponse {
  id: number;
  username: string;
  sessionId: string;
  jti: string;
  audience: string;
  roles: string[];
  permissions: string[];
  profile?: UserProfile;
}

export interface SessionItem {
  userId: number;
  sessionId: string;
  createdAt: number; // epoch ms
  lastUsedAt: number; // epoch ms
  userAgent: string;
  ip: string;
  audience: string;
  current: boolean;
}

export interface UserProfile {
  id: number;
  avatar?: string;
  username: string;
  email: string;
  emailVerified?: boolean;
  mustChangePassword?: boolean;
  fullName: string;
  employeeCode: string | null;
  department: string | null;
  positionId: string | null;
  hireDate: string | null; // YYYY-MM-DD
  employmentStatus: string;
  isActive: boolean;
  lastLoginAt: string; // ISO 8601
  createdAt: string; // ISO 8601
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

// Backward-compatible UserModel for existing Metronic UI components
export interface UserModel {
  id?: number;
  username: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  fullname?: string;
  fullName?: string;
  roles?: string[] | number[];
  permissions?: string[];
  pic?: string;
  avatar?: string;
  is_admin?: boolean;
}

export interface AuthModel {
  access_token: string;
  refresh_token?: string;
}
