import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { ScreenLoader } from '@/components/common/screen-loader';
import { useAuth } from './context/auth-context';
import { hasCustomerRole } from './lib/helpers';

/**
 * Component to protect routes that require authentication.
 * Displays a smooth ScreenLoader while checking session on initial boot.
 * If user has role CUSTOMER: revokes session and redirects to /error/404.
 * If user is not authenticated: redirects to the login page.
 */
export const RequireAuth = () => {
  const { isAuthenticated, loading, roles, logout } = useAuth();
  const location = useLocation();

  const isCustomer = hasCustomerRole(roles);

  // If customer role detected, immediately invalidate session in background
  useEffect(() => {
    if (isAuthenticated && isCustomer) {
      void logout();
    }
  }, [isAuthenticated, isCustomer, logout]);

  // Show screen loader during initial silent refresh check (Splash / Skeleton)
  if (loading) {
    return <ScreenLoader />;
  }

  // If customer role, block access to all internal routes and redirect to 404
  if (isAuthenticated && isCustomer) {
    return <Navigate to="/error/404" replace />;
  }

  // If not authenticated, redirect to login page with return URL
  if (!isAuthenticated) {
    return (
      <Navigate
        to={`/auth/signin?next=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  }

  // If authenticated and permitted staff, render child routes
  return <Outlet />;
};
