import iconNames from './lucide-icon-names.json';

// Names from the installed Lucide library, including names containing digits.
export const menuIconNames: readonly string[] = iconNames;
const normalizedNames = new Map(
  iconNames.map((name) => [name.replace(/-/g, ''), name]),
);
const exactNames = new Set(iconNames);

/** Accept existing Lucide prefixes/component names and emit the API format. */
export function normalizeMenuIcon(value: string): string | null {
  const name = value.trim().replace(/^lucide:/i, '');
  if (!name) return null;
  if (exactNames.has(name)) return name;
  return normalizedNames.get(name.replace(/-/g, '').toLowerCase()) ?? null;
}
