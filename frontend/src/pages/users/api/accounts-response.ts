import type { UserListItem, UserListResponse } from '../types';

const object = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const text = (value: unknown) => (typeof value === 'string' ? value : '');

export function normalizeAccountList(
  response: unknown,
  page = 1,
  limit = 20,
): UserListResponse {
  const envelope = object(response);
  const data = object(envelope.data);
  const rows = Array.isArray(envelope.data)
    ? envelope.data
    : (data.items ?? data.accounts);
  if (!Array.isArray(rows))
    throw new Error(
      'Response danh sách tài khoản phải chứa mảng data, data.items hoặc data.accounts.',
    );
  const items = rows.map((value): UserListItem => {
    const row = object(value);
    const account = object(row.account ?? row);
    const profile = object(row.profile);
    const role = object(account.role);
    const id = Number(account.user_id);
    if (account.user_id == null || !Number.isSafeInteger(id) || id <= 0)
      throw new Error('Dữ liệu tài khoản thiếu user_id hợp lệ.');
    const roleCode = text(role.role_code) || text(account.role);
    return {
      id,
      username: text(account.username),
      email: text(account.email),
      fullName:
        text(profile.full_name ?? account.full_name) || text(account.username),
      employeeCode: null,
      department: text(profile.department ?? account.department) || null,
      positionId: null,
      hireDate: null,
      employmentStatus:
        account.account_status === 'ACTIVE' ? 'active' : 'terminated',
      isActive: account.account_status === 'ACTIVE',
      lastLoginAt: text(account.last_login_at) || null,
      createdAt: text(account.created_at),
      roles: roleCode
        ? [
            {
              id: Number(role.role_id) || 0,
              name: roleCode,
              description: text(role.role_name),
            },
          ]
        : [],
      profile: {
        phone: text(profile.phone ?? account.phone),
        address: text(profile.address) || null,
      },
    };
  });
  const pagination = object(data.pagination ?? data.meta ?? envelope.meta);
  const total = Number(pagination.total ?? data.total ?? items.length);
  const actualPage = Number(pagination.page ?? page);
  const actualLimit = Number(pagination.limit ?? limit);
  if (
    !Number.isFinite(total) ||
    total < 0 ||
    !Number.isFinite(actualPage) ||
    actualPage < 1 ||
    !Number.isFinite(actualLimit) ||
    actualLimit < 1
  )
    throw new Error('Thông tin phân trang tài khoản không hợp lệ.');
  const totalPages = Math.max(1, Math.ceil(total / actualLimit));
  return {
    items,
    meta: {
      page: actualPage,
      limit: actualLimit,
      total,
      totalPages,
      hasNext: actualPage < totalPages,
      hasPrev: actualPage > 1,
    },
  };
}

export interface AccountFilterParams {
  page: number;
  limit: number;
  search?: string;
  role?: string;
  status?: 'ACTIVE' | 'LOCKED';
}
