import { ZodError } from 'zod';
import { MenuTreeSchema, type MenuNode } from '../schemas/menu.schemas';

export type LoadedMenu =
  | { source: 'dynamic'; items: MenuNode[] }
  | { source: 'static'; reason: 'endpoint-unavailable' };

function httpStatus(error: unknown): number | undefined {
  return (error as { response?: { status?: number } } | null)?.response?.status;
}

export async function loadMenu(fetchMenu: () => Promise<unknown>): Promise<LoadedMenu> {
  let raw: unknown;
  try {
    raw = await fetchMenu();
  } catch (error) {
    const status = httpStatus(error);
    if (status === 404 || status === 501) {
      return { source: 'static', reason: 'endpoint-unavailable' };
    }
    throw error;
  }
  return { source: 'dynamic', items: MenuTreeSchema.parse(raw) };
}

export function retryMenu(failureCount: number, error: unknown): boolean {
  if (error instanceof ZodError) return false;
  const status = httpStatus(error);
  if (status && status >= 400 && status < 500) return false;
  return failureCount < 1;
}
