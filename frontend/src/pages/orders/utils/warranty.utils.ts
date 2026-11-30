import { OfficeRequestItem, EWarrantyInfo, WarrantyStatus } from '../types/order.types';

export type { EWarrantyInfo, WarrantyStatus };

export interface ServiceWarrantyMap {
  byId?: Map<number, number> | Record<number, number>;
  byName?: Map<string, number> | Record<string, number>;
}

/**
 * Calculates warranty status, remaining days, and warranty code for an order.
 * Resolves exact service warranty days if available in catalog or order items.
 */
export function calculateOrderWarranty(
  order: OfficeRequestItem,
  forceActive = false,
  serviceWarrantyMap?: ServiceWarrantyMap,
): EWarrantyInfo | null {
  if (!order) return null;

  // If not completed and not explicitly a warranty rework order, not an active warranty
  const isCompleted = order.request_status === 'COMPLETED' || forceActive;
  const isWarranty = order.request_type === 'WARRANTY' || order.request_source === 'REWORK';

  if (!isCompleted && !isWarranty) {
    return null;
  }

  // Warranty code: prefer existing warranty_code or generate BH-{request_code}
  const rawOrder = order as unknown as Record<string, unknown>;
  const rawWarranty = (order.warranty || rawOrder.warranty || order.original_warranty || rawOrder.original_warranty) as
    | Record<string, unknown>
    | undefined;

  const code =
    order.warranty?.warranty_code ||
    (rawWarranty?.warranty_code as string) ||
    (rawOrder.warranty_code as string) ||
    (order.request_code.startsWith('BH-') ? order.request_code : `BH-${order.request_code}`);

  // Check if items have warranty_days or resolve via serviceWarrantyMap
  let maxItemDays = 0;
  if (Array.isArray(order.items)) {
    for (const it of order.items) {
      const directDays = (it as unknown as Record<string, unknown>).warranty_days as number | undefined;
      const mappedById = it.service_id
        ? serviceWarrantyMap?.byId instanceof Map
          ? serviceWarrantyMap.byId.get(it.service_id)
          : serviceWarrantyMap?.byId?.[it.service_id]
        : undefined;
      const cleanName = it.service_name?.trim().toLowerCase();
      const mappedByName = cleanName
        ? serviceWarrantyMap?.byName instanceof Map
          ? serviceWarrantyMap.byName.get(cleanName)
          : serviceWarrantyMap?.byName?.[cleanName]
        : undefined;

      const itemDays = directDays || mappedById || mappedByName;
      if (itemDays && itemDays > maxItemDays) {
        maxItemDays = itemDays;
      }
    }
  }

  // Also check services_summary if maxItemDays === 0
  if (maxItemDays === 0 && Array.isArray(order.services_summary)) {
    for (const sName of order.services_summary) {
      const cleanName = sName.trim().toLowerCase();
      const mapped =
        serviceWarrantyMap?.byName instanceof Map
          ? serviceWarrantyMap.byName.get(cleanName)
          : serviceWarrantyMap?.byName?.[cleanName];
      if (mapped && mapped > maxItemDays) {
        maxItemDays = mapped;
      }
    }
  }

  const desc = (
    (order.problem_description || '') +
    ' ' +
    (order.services_summary?.join(' ') || '') +
    ' ' +
    (order.items?.map((it) => it.service_name || '').join(' ') || '')
  ).toLowerCase();

  const isCleaningOrMaintenance =
    desc.includes('vệ sinh') ||
    desc.includes('bảo dưỡng') ||
    desc.includes('bơm ga') ||
    desc.includes('bơm gas') ||
    desc.includes('kiểm tra');

  // Duration in days:
  // 1. Existing backend warranty object's warranty_days
  // 2. Max days derived from services (catalog or items)
  const beWarrantyDays =
    order.warranty?.warranty_days ??
    (rawWarranty?.warranty_days as number | undefined) ??
    order.original_warranty?.warranty_days ??
    (rawOrder.warranty_days as number | undefined);

  // Đối với dịch vụ vệ sinh / bảo dưỡng: nếu không có hạng mục nào có bảo hành dài hạn riêng (> 0 ngày từ catalog),
  // thì dù Backend có lưu gói 3-4 ngày (của Giai đoạn 1 tái sửa) vẫn xác định là KHÔNG ÁP DỤNG BẢO HÀNH DỊCH VỤ
  const isExplicitlyNonWarranty =
    rawWarranty?.status === 'NO_WARRANTY' ||
    order.warranty?.status === 'NO_WARRANTY' ||
    (isCleaningOrMaintenance && maxItemDays === 0 && (!beWarrantyDays || beWarrantyDays <= 4));

  // If explicitly NO_WARRANTY from backend or no warranty days configured anywhere
  if (
    isExplicitlyNonWarranty ||
    beWarrantyDays === 0 ||
    (beWarrantyDays === 0 && maxItemDays === 0)
  ) {
    return {
      warranty_code: code,
      warranty_days: 0,
      starts_at: null,
      expires_at: null,
      remaining_days: 0,
      status: 'NO_WARRANTY',
      terms: 'Dịch vụ trong đơn không áp dụng chính sách bảo hành.',
    };
  }

  let rawDays = maxItemDays > 0 ? maxItemDays : beWarrantyDays;

  // Nếu chưa có rawDays nhưng có khoảng thời gian starts_at và expires_at từ backend:
  const expStr = order.warranty?.expires_at || (rawWarranty?.expires_at as string | undefined);
  const startStr = order.warranty?.starts_at || (rawWarranty?.starts_at as string | undefined);
  if ((!rawDays || rawDays <= 0) && expStr && startStr) {
    const s = new Date(startStr).getTime();
    const e = new Date(expStr).getTime();
    if (e > s) {
      rawDays = Math.round((e - s) / (1000 * 60 * 60 * 24));
    }
  }

  // Nếu không có bất kỳ số ngày bảo hành nào được cấu hình (từ backend hoặc dịch vụ):
  // Dứt khoát trả về NO_WARRANTY, không được tự ý gán fallback 60 ngày.
  if (!rawDays || rawDays <= 0) {
    return {
      warranty_code: code,
      warranty_days: 0,
      starts_at: null,
      expires_at: null,
      remaining_days: 0,
      status: 'NO_WARRANTY',
      terms: 'Dịch vụ trong đơn không áp dụng chính sách bảo hành.',
    };
  }

  const days = rawDays;

  // Start date: prefer backend starts_at, then updated_at (completion/acceptance time) or created_at
  const startRaw =
    order.warranty?.starts_at ||
    (rawWarranty?.starts_at as string) ||
    order.original_warranty?.starts_at ||
    order.updated_at ||
    order.created_at;
  const startDate = startRaw ? new Date(startRaw) : new Date();

  // Expiration date: prefer backend expires_at, then calculate from startDate + days
  const expireRaw =
    order.warranty?.expires_at ||
    (rawWarranty?.expires_at as string) ||
    order.original_warranty?.expires_at;
  const expireDate = expireRaw
    ? new Date(expireRaw)
    : new Date(startDate.getTime() + days * 24 * 60 * 60 * 1000);

  // Calculate remaining days: prefer backend remaining_days, fallback to calculation
  const beRemainingDays =
    order.warranty?.remaining_days ??
    (rawWarranty?.remaining_days as number | undefined) ??
    order.original_warranty?.remaining_days;

  const now = new Date();
  const diffMs = expireDate.getTime() - now.getTime();
  const calcRemainingDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const remainingDays =
    beRemainingDays !== undefined && beRemainingDays !== null
      ? beRemainingDays
      : calcRemainingDays;

  let status: WarrantyStatus = 'VALID';
  if (remainingDays < 0) {
    status = 'OUT_OF_WARRANTY';
  } else if (remainingDays <= 7) {
    status = 'EXPIRING_SOON';
  }

  return {
    warranty_code: code,
    warranty_days: days,
    starts_at: startDate.toISOString(),
    expires_at: expireDate.toISOString(),
    remaining_days: remainingDays,
    status,
    terms: `Gói dịch vụ: ${days} ngày`,
  };
}
