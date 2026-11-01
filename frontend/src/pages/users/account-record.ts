export interface AccountRow {
  id: string;
  username: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  status: string;
  createdAt: string;
}

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function string(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/** Account/profile shape shared by HRMSS account creation and /auth/me. */
export function normalizeAccountRow(value: unknown): AccountRow {
  const entry = record(value);
  const account = record(entry.account ?? value);
  const profile = record(entry.profile);
  const id = account.user_id;
  if (
    (typeof id !== 'string' && typeof id !== 'number') ||
    !String(id).trim()
  ) {
    throw new Error('Dữ liệu tài khoản thiếu user_id.');
  }
  const role = record(account.role);
  return {
    id: String(id),
    username: string(account.username),
    fullName: string(profile.full_name ?? account.full_name),
    email: string(account.email),
    phone: string(profile.phone ?? account.phone),
    role:
      string(role.role_name) || string(role.role_code) || string(account.role),
    status: string(account.account_status),
    createdAt: string(account.created_at),
  };
}
