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
