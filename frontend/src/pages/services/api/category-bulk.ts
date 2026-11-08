import type { ServiceCategory } from './services-response';

export async function updateCategoryStatuses(
  items: ServiceCategory[],
  active: boolean,
  update: (id: string | number, active: boolean) => Promise<unknown>,
  onProgress: (done: number) => void = () => {},
) {
  const succeeded: string[] = [];
  const failed: { item: ServiceCategory; error: unknown }[] = [];
  for (const item of items) {
    try {
      await update(item.category_id, active);
      succeeded.push(String(item.category_id));
    } catch (error) {
      failed.push({ item, error });
    }
    onProgress(succeeded.length + failed.length);
  }
  return { succeeded, failed };
}
