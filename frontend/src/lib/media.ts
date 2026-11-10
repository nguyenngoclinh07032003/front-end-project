const getApiOrigin = () => {
  const url = import.meta.env.VITE_API_URL || '';
  try {
    return new URL(url).origin;
  } catch {
    return typeof window !== 'undefined' ? window.location.origin : '';
  }
};

export const API_ORIGIN = getApiOrigin();

/**
 * Ghép domain API cho mọi image_url / avatar_url tương đối.
 * Link http(s) cũ giữ nguyên; null/undefined -> null.
 */
export const mediaUrl = (value: string | null | undefined): string | null => {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  try {
    return new URL(value, API_ORIGIN).href;
  } catch {
    return value;
  }
};

/**
 * Đóng gói request body:
 * - Không có file -> object JSON như cũ.
 * - Có file -> multipart/form-data: "data" = chuỗi JSON, files ở trường `fileField`.
 */
export function toBody(
  data: object | undefined,
  files: File[],
  fileField: 'files' | 'avatar' = 'files',
): FormData | object {
  if (files.length === 0) return data ?? {};
  const form = new FormData();
  if (data && Object.keys(data).length > 0) {
    form.append('data', JSON.stringify(data));
  }
  files.forEach((f) => form.append(fileField, f));
  return form;
}

