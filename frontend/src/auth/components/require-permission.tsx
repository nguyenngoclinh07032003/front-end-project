import { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { useAuth } from '@/auth/context/auth-context';
import { ScreenLoader } from '@/components/common/screen-loader';
import type { PermissionCode } from '@/config/permissions';

export function RequirePermission({
  code,
  children,
}: {
  code: PermissionCode;
  children: ReactNode;
}) {
  const { can, loading } = useAuth();
  if (loading) return <ScreenLoader />;
  return can(code) ? <>{children}</> : <Navigate to="/error/403" replace />;
}

