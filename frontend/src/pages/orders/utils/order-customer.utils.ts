import { OfficeRequestItem } from '../types/order.types';

/**
 * Trích xuất tên khách hàng một cách thông minh từ nhiều nguồn của Backend:
 * 1. order.contact_name
 * 2. order.address.contact_name (đặc biệt trong các đơn APP / Hotline của Backend)
 * 3. order.customer.customer_name
 * 4. order.customer.name / full_name
 * 5. order.customer_name
 * 6. order.visits[0].customer_signature (chữ ký khách trong lần ghé thăm)
 * 7. Fallback: Khách (SĐT) nếu có số điện thoại
 * 8. Cuối cùng mới fallback: "Khách vãng lai" (khi hoàn toàn không có thông tin định danh nào)
 */
export function getOrderCustomerName(order?: Partial<OfficeRequestItem> | null): string {
  if (!order) return 'Khách hàng';
  const name =
    order.contact_name?.trim() ||
    order.address?.contact_name?.trim() ||
    order.customer?.customer_name?.trim() ||
    ((order.customer as unknown as Record<string, unknown>)?.name as string)?.trim() ||
    ((order.customer as unknown as Record<string, unknown>)?.full_name as string)?.trim() ||
    ((order as unknown as Record<string, unknown>)?.customer_name as string)?.trim() ||
    order.visits?.[0]?.customer_signature?.trim();

  if (name) return name;
  const phone = getOrderCustomerPhone(order);
  if (phone && phone !== 'Chưa cung cấp SĐT' && phone !== '—') return `Khách (${phone})`;
  return 'Khách vãng lai';
}

/**
 * Trích xuất số điện thoại khách hàng:
 * Kiểm tra cả contact_phone, address.contact_phone và customer.phone
 */
export function getOrderCustomerPhone(order?: Partial<OfficeRequestItem> | null): string {
  if (!order) return '—';
  return (
    order.contact_phone?.trim() ||
    order.address?.contact_phone?.trim() ||
    ((order.customer as unknown as Record<string, unknown>)?.phone as string)?.trim() ||
    'Chưa cung cấp SĐT'
  );
}

/**
 * Trích xuất địa chỉ thực hiện dịch vụ:
 * Kiểm tra cả address_text và address.address_text
 */
export function getOrderCustomerAddress(order?: Partial<OfficeRequestItem> | null): string {
  if (!order) return 'Địa chỉ linh hoạt';
  return (
    order.address_text?.trim() ||
    order.address?.address_text?.trim() ||
    'Địa chỉ linh hoạt'
  );
}

export type CustomerBadgeType = 'APP_ACCOUNT' | 'HOTLINE' | 'NO_ACCOUNT' | 'WALK_IN';

/**
 * Xác định phân loại khách hàng để hiển thị huy hiệu (Badge) chuẩn xác:
 * - Nếu đặt qua App (request_source === 'APP') hoặc có tier thành viên hoặc has_account === true -> "Có tài khoản App"
 * - Nếu đặt qua Hotline (request_source === 'HOTLINE') -> "Đặt qua Hotline"
 * - Nếu có thông tin Tên hoặc SĐT -> "Chưa tạo tài khoản App"
 * - Không có danh tính -> "Khách vãng lai"
 */
export function getOrderCustomerBadgeType(order?: Partial<OfficeRequestItem> | null): CustomerBadgeType {
  if (!order) return 'WALK_IN';

  // 1. Nếu nguồn đơn là APP hoặc có hạng thành viên (customer_tier_code) hoặc has_account = true
  if (
    order.request_source === 'APP' ||
    order.customer?.has_account === true ||
    Boolean(order.customer_tier_code) ||
    Boolean(order.customer_tier_name)
  ) {
    return 'APP_ACCOUNT';
  }

  // 2. Nếu nguồn đơn là Hotline
  if (order.request_source === 'HOTLINE') {
    return 'HOTLINE';
  }

  // 3. Nếu có thông tin định danh (Tên hoặc SĐT)
  const hasIdent = Boolean(
    order.contact_name?.trim() ||
    order.address?.contact_name?.trim() ||
    order.customer?.customer_name?.trim() ||
    ((order.customer as unknown as Record<string, unknown>)?.name as string)?.trim() ||
    order.contact_phone?.trim() ||
    order.address?.contact_phone?.trim()
  );

  if (hasIdent) return 'NO_ACCOUNT';
  return 'WALK_IN';
}

/**
 * Lấy nhãn hạng thành viên nếu có
 */
export function getOrderCustomerTierName(order?: Partial<OfficeRequestItem> | null): string | null {
  if (!order) return null;
  return order.customer_tier_name || order.customer_tier_code || null;
}
