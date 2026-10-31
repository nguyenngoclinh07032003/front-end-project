import { apiRequest, refreshApiSession, setApiAccessToken } from './httpClient';

export interface AdminUser {
  user_id: string | number;
  username: string;
  email: string;
  role: { role_code: string };
}

let currentAdmin: AdminUser | null = null;

function requireAdmin(value: unknown): AdminUser {
  currentAdmin = null;
  const fail = (message: string): never => {
    setApiAccessToken(null);
    throw new Error(message);
  };
  // Phân biệt response sai cấu trúc với tài khoản thực sự không có quyền.
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return fail('Response API thiếu thông tin tài khoản user/account.');
  }
  // API có thể bọc tài khoản trong account hoặc user; /auth/me có thể trả trực tiếp.
  // Chỉ đọc dữ liệu do API trả về, không suy ra quyền từ tên đăng nhập.
  const envelope = value as Record<string, unknown>;
  const candidate = envelope.account ?? envelope.user ?? envelope;
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    return fail('Response API có cấu trúc tài khoản không hợp lệ.');
  }
  const user = candidate as Record<string, unknown>;
  if (!user.role || typeof user.role !== 'object' || Array.isArray(user.role)
    || typeof (user.role as Record<string, unknown>).role_code !== 'string'
    || !(user.role as { role_code: string }).role_code.trim()) {
    return fail('Response API thiếu role.role_code trong tài khoản. Chưa thể xác định quyền Admin.');
  }
  const roleCode = (user.role as { role_code: string }).role_code;
  if (roleCode !== 'ADMIN') {
    return fail(`Tài khoản có vai trò ${roleCode}; trang này yêu cầu vai trò ADMIN.`);
  }
  if (typeof user.username !== 'string' || !['string', 'number'].includes(typeof user.user_id)) {
    return fail('Response API thiếu user_id hoặc username hợp lệ.');
  }
  currentAdmin = user as unknown as AdminUser;
  return currentAdmin;
}

export function getCurrentAdmin(): AdminUser | null {
  return currentAdmin;
}

export async function loginAdmin(identifier: string, password: string): Promise<AdminUser> {
  currentAdmin = null;
  setApiAccessToken(null);
  const data = await apiRequest<{ access_token: string; user?: unknown; account?: unknown }>('/auth/login', {
    method: 'POST', authenticated: false, json: { identifier: identifier.trim(), password },
  });
  if (!data || typeof data.access_token !== 'string' || !data.access_token) {
    throw new Error('Response đăng nhập thiếu access_token.');
  }
  const user = requireAdmin(data);
  setApiAccessToken(data.access_token);
  return user;
}

export async function restoreAdminSession(): Promise<AdminUser> {
  // Sau khi tải lại trang, dùng cookie HttpOnly để khôi phục token trong bộ nhớ.
  currentAdmin = null;
  try {
    await refreshApiSession();
    return requireAdmin(await apiRequest<unknown>('/auth/me'));
  } catch (error) {
    setApiAccessToken(null);
    throw error;
  }
}

export async function logoutAdmin(): Promise<void> {
  await apiRequest('/auth/logout', { method: 'POST' });
  currentAdmin = null;
  setApiAccessToken(null);
}
