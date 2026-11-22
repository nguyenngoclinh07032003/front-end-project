import { OfficeRequestItem } from '../types/order.types';

export type WarrantyStatus = 'VALID' | 'EXPIRING_SOON' | 'OUT_OF_WARRANTY' | 'NONE';

export interface EWarrantyInfo {
  warranty_code: string;
  warranty_days: number;
  starts_at: string;
  expires_at: string;
  remaining_days: number;
  status: WarrantyStatus;
  terms?: string;
}

/**
 * Calculates warranty status, remaining days, and warranty code for an order.
 */
export function calculateOrderWarranty(order: OfficeRequestItem): EWarrantyInfo | null {
  if (!order) return null;

  // If not completed and not explicitly a warranty rework order, not an active warranty
  const isCompleted = order.request_status === 'COMPLETED';
  const isWarranty = order.request_type === 'WARRANTY' || order.request_source === 'REWORK';

  if (!isCompleted && !isWarranty) {
    return null;
  }

  // Warranty code: prefer existing warranty_code or generate BH-{request_code}
  const rawOrder = order as unknown as Record<string, unknown>;
  const code =
    (rawOrder.warranty_code as string) ||
    (order.request_code.startsWith('BH-') ? order.request_code : `BH-${order.request_code}`);

  // Duration in days: default to 90 days for standard repairs or 30 days for hotline
  const days = (rawOrder.warranty_days as number) || (order.request_source === 'HOTLINE' ? 30 : 90);

  // Start date: updated_at (completion time) or created_at
  const startRaw = order.updated_at || order.created_at;
  const startDate = startRaw ? new Date(startRaw) : new Date();

  // Expiration date
  const expireDate = new Date(startDate.getTime() + days * 24 * 60 * 60 * 1000);

  // Calculate remaining days
  const now = new Date();
  const diffMs = expireDate.getTime() - now.getTime();
  const remainingDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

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
    terms: `Bảo hành kỹ thuật ${days} ngày cho các hạng mục đã hoàn thành nghiệm thu.`,
  };
}
