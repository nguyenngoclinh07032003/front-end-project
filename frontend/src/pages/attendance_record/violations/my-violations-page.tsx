import { Navigate } from 'react-router';

/**
 * Backward-compatibility: redirects /violations/me to /violations?tab=me
 */
export function MyViolationsPage() {
  return <Navigate to="/violations?tab=me" replace />;
}
