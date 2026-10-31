import { Navigate } from 'react-router';

/**
 * Backward-compatibility: redirects /attendance/me to /attendance?tab=me
 */
export function MyAttendancePage() {
  return <Navigate to="/attendance?tab=me" replace />;
}
