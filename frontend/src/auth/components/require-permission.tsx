import { ReactNode } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import { Navigate } from 'react-router';
import type { PermissionCode } from '@/config/permissions';
import { ScreenLoader } from '@/components/common/screen-loader';

export function RequirePermission({
  code,
  anyOf,
  children,
}: {
  children: ReactNode;
} & (
  | { code: PermissionCode; anyOf?: never }
  | { code?: never; anyOf: readonly PermissionCode[] }
)) {
  const { can, loading } = useAuth();
  if (loading) return <ScreenLoader />;
  const allowed = anyOf ? anyOf.some(can) : can(code!);
  return allowed ? <>{children}</> : <Navigate to="/error/403" replace />;
}
