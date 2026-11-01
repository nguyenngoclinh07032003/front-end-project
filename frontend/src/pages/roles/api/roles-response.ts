/** Unwrap the HRMSS response envelope while supporting existing bare responses. */
export function unwrapRoleResponse<T>(response: T | { data: T }): T {
  if (response !== null && typeof response === 'object' && 'data' in response) {
    return response.data;
  }
  return response as T;
}

export function readRoleList<T>(response: T[] | { data: T[] }): T[] {
  const data = unwrapRoleResponse(response);
  if (!Array.isArray(data)) {
    throw new Error('API vai trò/quyền phải trả về danh sách trong data.');
  }
  return data;
}
