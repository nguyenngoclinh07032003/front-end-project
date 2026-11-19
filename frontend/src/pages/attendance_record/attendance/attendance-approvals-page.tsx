import { Navigate } from 'react-router';

/**
 * Backward compatibility: redirects /attendance/approvals to /attendance?tab=approvals
 */
export function AttendanceApprovalsPage() {
  return <Navigate to="/attendance?tab=approvals" replace />;
}

export default AttendanceApprovalsPage;
