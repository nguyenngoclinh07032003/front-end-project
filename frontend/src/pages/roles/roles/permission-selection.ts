/**
 * Sửa quyền của CHÍNH vai trò mình thì không được bỏ các quyền này - bỏ là tự khóa mình khỏi
 * màn phân quyền. Khớp SELF_LOCKOUT_PERMISSIONS ở BE (BE trả 409 ROLE_SELF_LOCKOUT).
 * Áp dụng cả với ADMIN khi sửa cột ADMIN.
 */
export const SELF_LOCKOUT_PERMISSIONS: readonly string[] = [
  'role.read',
  'permission.read',
  'role.permission.manage',
];

export const isSelfLockoutPermission = (code: string) =>
  SELF_LOCKOUT_PERMISSIONS.includes(code);

/** Add eligible grants without removing existing (including unknown) IDs. */
export function mergePermissionGrants(
  existing: string[],
  eligible: string[],
): string[] {
  return Array.from(new Set([...existing, ...eligible]));
}
export function samePermissionIds(a: string[], b: string[]): boolean {
  return (
    JSON.stringify([...new Set(a)].sort()) ===
    JSON.stringify([...new Set(b)].sort())
  );
}
