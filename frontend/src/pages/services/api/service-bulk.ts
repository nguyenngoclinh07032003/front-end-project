import type { ServiceItem } from './services-response';

export async function updateServiceStatuses(
  items: ServiceItem[],
  active: boolean,
  update: (id: string | number, active: boolean) => Promise<unknown>,
  onProgress: (done: number) => void = () => {},
) {
  const succeeded: string[] = [];
  const failed: { item: ServiceItem; error: unknown }[] = [];
  for (const item of items) {
    try {
      await update(item.service_id, active);
      succeeded.push(String(item.service_id));
    } catch (error) {
      failed.push({ item, error });
    }
    onProgress(succeeded.length + failed.length);
  }
  return { succeeded, failed };
}
