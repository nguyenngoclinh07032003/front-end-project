import { api, MAX_PAGE_LIMIT } from '@/lib/axios.config';

/**
 * Lấy đủ mọi trang của một danh sách phân trang (backend giới hạn limit ≤ 100).
 *
 * Phong bì danh sách của backend (shared/utils/response.js `pageMeta`):
 *   `{ items, pagination: { page, limit, total, totalPages } }` (totalPages ≥ 1).
 * Riêng `/users` trả `{ items, meta: { page, limit, total, totalPages, hasNext } }`
 * (có thể lồng thêm trong `data`). `readPage` đọc được cả hai dạng.
 */

export interface PageChunk<T> {
  items: T[];
  /** Tổng số trang backend báo; không có -> dừng khi trang trả ít hơn pageSize. */
  totalPages?: number | null;
}

export interface FetchAllPagesOptions {
  /** Số dòng mỗi trang (mặc định 100 = tối đa backend cho phép). */
  pageSize?: number;
  /** Chặn vòng lặp vô hạn / dữ liệu quá lớn (mặc định 50 trang). */
  maxPages?: number;
  signal?: AbortSignal;
}

export const DEFAULT_MAX_PAGES = 50;

export async function fetchAllPages<T>(
  fetchPage: (page: number, limit: number) => Promise<PageChunk<T>>,
  {
    pageSize = MAX_PAGE_LIMIT,
    maxPages = DEFAULT_MAX_PAGES,
    signal,
  }: FetchAllPagesOptions = {},
): Promise<T[]> {
  const limit = Math.min(Math.max(1, pageSize), MAX_PAGE_LIMIT);
  const all: T[] = [];

  for (let page = 1; page <= maxPages; page++) {
    signal?.throwIfAborted?.();
    const chunk = await fetchPage(page, limit);
    const items = Array.isArray(chunk.items) ? chunk.items : [];
    all.push(...items);

    const totalPages = Number(chunk.totalPages);
    const done = Number.isFinite(totalPages) && totalPages > 0
      ? page >= totalPages
      : items.length < limit;
    if (done) return all;

    if (page === maxPages && import.meta.env.DEV) {
      console.warn(
        `[fetchAllPages] Dừng ở ${maxPages} trang (${all.length} dòng); danh sách còn dữ liệu chưa tải.`,
      );
    }
  }

  return all;
}

/** Đọc `items` + `totalPages` từ phản hồi danh sách (pagination hoặc meta, có/không lồng `data`). */
export function readPage<T>(raw: unknown): PageChunk<T> {
  if (Array.isArray(raw)) return { items: raw as T[], totalPages: 1 };
  if (!raw || typeof raw !== 'object') return { items: [], totalPages: 1 };

  const obj = raw as Record<string, unknown>;
  const nested =
    obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)
      ? (obj.data as Record<string, unknown>)
      : null;

  const items =
    (Array.isArray(obj.items) && obj.items) ||
    (nested && Array.isArray(nested.items) && nested.items) ||
    (Array.isArray(obj.data) && obj.data) ||
    [];

  const meta = (obj.pagination ??
    obj.meta ??
    nested?.pagination ??
    nested?.meta) as { totalPages?: unknown } | undefined;
  const totalPages =
    meta && meta.totalPages != null ? Number(meta.totalPages) : null;

  return { items: items as T[], totalPages };
}

/**
 * Tải toàn bộ `/users` (dropdown / bộ lọc / điều phối) theo từng trang 100 dòng.
 * Trả về các phần tử thô của backend (`items`), giữ nguyên cấu trúc để caller tự parse.
 */
export async function fetchAllUsers<T = unknown>(
  params: Record<string, unknown> = {},
  options: FetchAllPagesOptions = {},
): Promise<T[]> {
  const { signal } = options;
  return fetchAllPages<T>(
    async (page, limit) =>
      readPage<T>(
        await api.get<unknown>('/users', {
          params: { ...params, page, limit },
          signal,
        }),
      ),
    options,
  );
}
