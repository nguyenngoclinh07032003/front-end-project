import type { MenuConfig } from '@/config/types';

/** Static items are selected only after the endpoint is confirmed unavailable. */
export function selectMenuSource(
  explicitItems: MenuConfig | undefined,
  source: 'dynamic' | 'static' | undefined,
  dynamicItems: MenuConfig,
  staticItems: MenuConfig,
): MenuConfig {
  return explicitItems ?? (source === 'static' ? staticItems : dynamicItems);
}
