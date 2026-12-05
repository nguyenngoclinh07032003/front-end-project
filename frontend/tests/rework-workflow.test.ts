import test from 'node:test';
import assert from 'node:assert/strict';
import { AxiosError } from 'axios';
import {
  checkReworkEligibility,
  getOrderCompletedAt,
  formatRemainingTime,
  REWORK_WINDOW_HOURS,
  REWORK_WINDOW_MS,
} from '../src/pages/orders/utils/rework.utils';
import { OfficeRequestItem } from '../src/pages/orders/types/order.types';
import { parseApiError } from '../src/lib/api-error';

test('rework.utils: returns ineligible when order is null or undefined', () => {
  assert.equal(checkReworkEligibility(null).isEligible, false);
  assert.equal(checkReworkEligibility(undefined).isEligible, false);
});

test('rework.utils: returns ineligible when order is not COMPLETED', () => {
  const order: Partial<OfficeRequestItem> = {
    request_id: 1,
    request_code: 'YC-001',
    request_status: 'IN_PROGRESS',
    created_at: '2026-11-20T10:00:00.000Z',
    updated_at: '2026-11-20T12:00:00.000Z',
  };
  const result = checkReworkEligibility(order as OfficeRequestItem);
  assert.equal(result.isEligible, false);
  assert.match(result.reason!, /COMPLETED/);
});

test('rework.utils: cannot create rework from an existing rework order', () => {
  const reworkOrder: Partial<OfficeRequestItem> = {
    request_id: 2,
    request_code: 'KP-002',
    request_source: 'REWORK',
    request_status: 'COMPLETED',
    created_at: '2026-11-20T10:00:00.000Z',
  };
  const result = checkReworkEligibility(reworkOrder as OfficeRequestItem);
  assert.equal(result.isEligible, false);
  assert.match(result.reason!, /đơn khắc phục khác/);
});

test('rework.utils: detects existing pending rework order for same original request', () => {
  const originalOrder: Partial<OfficeRequestItem> = {
    request_id: 10,
    request_code: 'YC-010',
    request_status: 'COMPLETED',
    created_at: '2026-11-30T08:00:00.000Z',
    updated_at: '2026-11-30T10:00:00.000Z',
  };
  const existingRework: Partial<OfficeRequestItem> = {
    request_id: 11,
    request_code: 'KP-011',
    request_source: 'REWORK',
    original_request_id: 10,
    request_status: 'ASSIGNED',
  };
  const allOrders = [originalOrder, existingRework] as OfficeRequestItem[];

  const result = checkReworkEligibility(
    originalOrder as OfficeRequestItem,
    allOrders,
  );
  assert.equal(result.isEligible, false);
  assert.equal(result.existingReworkOrder?.request_code, 'KP-011');
  assert.match(result.reason!, /KP-011 đang xử lý/);
});

test('rework.utils: allows rework if previous rework was CANCELLED', () => {
  const originalOrder: Partial<OfficeRequestItem> = {
    request_id: 10,
    request_code: 'YC-010',
    request_status: 'COMPLETED',
    updated_at: '2026-11-30T10:00:00.000Z',
  };
  const cancelledRework: Partial<OfficeRequestItem> = {
    request_id: 11,
    request_code: 'KP-011',
    request_source: 'REWORK',
    original_request_id: 10,
    request_status: 'CANCELLED_BY_CUSTOMER',
  };
  const allOrders = [originalOrder, cancelledRework] as OfficeRequestItem[];
  const now = new Date('2026-11-30T12:00:00.000Z');

  const result = checkReworkEligibility(
    originalOrder as OfficeRequestItem,
    allOrders,
    now,
  );
  assert.equal(result.isEligible, true);
  assert.ok(result.remainingHours! > 0);
});

test('rework.utils: validates 72h window correctly', () => {
  const completedAt = '2026-11-28T10:00:00.000Z';
  const order: Partial<OfficeRequestItem> = {
    request_id: 20,
    request_code: 'YC-020',
    request_status: 'COMPLETED',
    timeline: [
      {
        status: 'COMPLETED',
        time: completedAt,
      },
    ],
  };

  // Case 1: 24h later -> eligible (48h remaining)
  const now24h = new Date('2026-11-29T10:00:00.000Z');
  const res24h = checkReworkEligibility(order as OfficeRequestItem, [], now24h);
  assert.equal(res24h.isEligible, true);
  assert.equal(res24h.remainingHours, 48);
  assert.equal(res24h.remainingTimeFormatted, '2 ngày 0 giờ');

  // Case 2: 71h later -> eligible (1h remaining)
  const now71h = new Date('2026-12-01T09:00:00.000Z');
  const res71h = checkReworkEligibility(order as OfficeRequestItem, [], now71h);
  assert.equal(res71h.isEligible, true);
  assert.equal(res71h.remainingHours, 1);
  assert.equal(res71h.remainingTimeFormatted, '1 giờ 0 phút');

  // Case 3: 73h later -> expired
  const now73h = new Date('2026-12-01T11:00:00.000Z');
  const res73h = checkReworkEligibility(order as OfficeRequestItem, [], now73h);
  assert.equal(res73h.isEligible, false);
  assert.equal(res73h.remainingHours, 0);
  assert.match(res73h.reason!, /Đã quá thời hạn 3 ngày/);
});

test('api-error: translates REWORK error codes to Vietnamese', () => {
  const axiosErrorExpired = new AxiosError('Bad Request', 'ERR_BAD_REQUEST', undefined, undefined, {
    status: 400,
    statusText: 'Bad Request',
    headers: {},
    config: {} as any,
    data: {
      code: 'REWORK_WINDOW_EXPIRED',
      message: 'REWORK_WINDOW_EXPIRED',
    },
  });
  const errExpired = parseApiError(axiosErrorExpired);
  assert.match(errExpired.message, /Đã quá thời hạn 3 ngày/);

  const axiosErrorExists = new AxiosError('Conflict', 'ERR_BAD_REQUEST', undefined, undefined, {
    status: 409,
    statusText: 'Conflict',
    headers: {},
    config: {} as any,
    data: {
      code: 'REWORK_ALREADY_EXISTS',
      message: 'REWORK_ALREADY_EXISTS',
    },
  });
  const errExists = parseApiError(axiosErrorExists);
  assert.match(errExists.message, /đã có đơn khắc phục/);
});

test('warranty.utils: correctly identifies cleaning and maintenance orders as NO_WARRANTY', async () => {
  const { calculateOrderWarranty } = await import('../src/pages/orders/utils/warranty.utils');

  // Đơn vệ sinh, bảo dưỡng bình nóng lạnh
  const cleaningOrder: Partial<OfficeRequestItem> = {
    request_id: 99,
    request_code: 'YC-CLEAN-01',
    request_status: 'COMPLETED',
    problem_description: 'Vệ sinh, bảo dưỡng bình nóng lạnh Ariston 30L',
    services_summary: ['Vệ sinh, bảo dưỡng bình nóng lạnh'],
    items: [
      {
        request_item_id: 1,
        service_id: 10,
        service_name: 'Vệ sinh, bảo dưỡng bình nóng lạnh',
        quantity: 1,
        unit_price: 150000,
        subtotal: 150000,
      },
    ],
    updated_at: '2026-12-01T08:00:00.000Z',
  };

  // Catalog dịch vụ không cấu hình warranty_days cho dịch vụ này
  const mockServiceWarrantyMap = {
    byId: new Map<number, number>(),
    byName: new Map<string, number>(),
  };

  const w = calculateOrderWarranty(
    cleaningOrder as OfficeRequestItem,
    false,
    mockServiceWarrantyMap,
  );

  assert.ok(w !== null);
  assert.equal(w?.status, 'NO_WARRANTY');
  assert.equal(w?.warranty_days, 0);
  assert.match(w?.terms!, /không áp dụng chính sách bảo hành/);
});

test('warranty.utils: resolves warranty duration when service catalog defines warranty_days', async () => {
  const { calculateOrderWarranty } = await import('../src/pages/orders/utils/warranty.utils');

  const repairOrder: Partial<OfficeRequestItem> = {
    request_id: 100,
    request_code: 'YC-REPAIR-01',
    request_status: 'COMPLETED',
    problem_description: 'Sửa bình nóng lạnh Ferroli nhảy rơle chống giật',
    items: [
      {
        request_item_id: 2,
        service_id: 20,
        service_name: 'Thay rơle chống giật bình nóng lạnh',
        quantity: 1,
        unit_price: 350000,
        subtotal: 350000,
      },
    ],
    updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  };

  // Catalog dịch vụ cấu hình 90 ngày bảo hành cho service_id: 20
  const mockServiceWarrantyMap = {
    byId: new Map<number, number>([[20, 90]]),
    byName: new Map<string, number>(),
  };

  const w = calculateOrderWarranty(
    repairOrder as OfficeRequestItem,
    false,
    mockServiceWarrantyMap,
  );

  assert.ok(w !== null);
  assert.equal(w?.status, 'VALID');
  assert.equal(w?.warranty_days, 90);
  assert.ok(w?.remaining_days! >= 87 && w?.remaining_days! <= 90);
});
