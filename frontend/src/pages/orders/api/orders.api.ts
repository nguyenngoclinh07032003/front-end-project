import { hrmss } from '@/lib/axios.config';
import initialOrders from '@/DataJson/office-requests.json';
import {
  AcceptancePayload,
  CancelRequestPayload,
  ConfirmPaymentPayload,
  CreateHotlineRequestPayload,
  OfficeListFilterParams,
  OfficeRequestItem,
  OfficeRequestListResponse,
  ReworkPayload,
  TechnicianCandidate,
  WarrantyDecisionPayload,
} from '../types/order.types';

const STORAGE_KEY = 'hrmss_mock_office_orders_v1';

function getStoredOrders(): OfficeRequestItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialOrders as unknown as OfficeRequestItem[];
    return JSON.parse(raw);
  } catch {
    return initialOrders as unknown as OfficeRequestItem[];
  }
}

function saveStoredOrders(orders: OfficeRequestItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  } catch (err) {
    console.warn('Failed to save orders to localStorage', err);
  }
}

export const officeOrdersApi = {
  /**
   * 1. GET /office/requests/all — Lấy danh sách mọi đơn theo tab & bộ lọc
   */
  list: async (
    params: OfficeListFilterParams = {},
    signal?: AbortSignal,
  ): Promise<OfficeRequestListResponse> => {
    try {
      // Gọi API backend thật
      return await hrmss.get<OfficeRequestListResponse>('/office/requests/all', {
        params,
        signal,
      });
    } catch (err) {
      // Fallback dữ liệu mock trong src/DataJson khi backend chưa sẵn sàng hoặc offline
      console.warn('Fallback to local mock orders:', err);
      let list = getStoredOrders();

      // Lọc theo Status Group
      if (params.status && params.status !== 'ALL') {
        const group = params.status;
        list = list.filter((item) => {
          if (group === 'WAITING_TECHNICIAN') return item.request_status === 'RECEIVED';
          if (group === 'IN_SERVICE') {
            return [
              'ASSIGNED',
              'TRAVEL_STARTED',
              'IN_PROGRESS',
              'DIAGNOSED_PENDING_QUOTATION',
              'READY_FOR_REPAIR',
              'OUT_OF_WARRANTY',
            ].includes(item.request_status);
          }
          if (group === 'AWAITING_PAYMENT') {
            return [
              'PENDING_PAYMENT',
              'PARTIALLY_PAID_RECEIVABLE',
              'PENDING_REVIEW',
            ].includes(item.request_status);
          }
          if (group === 'AWAITING_ACCEPTANCE') {
            return item.request_status === 'READY_FOR_ACCEPTANCE';
          }
          if (group === 'WARRANTY_REVIEW') {
            return item.request_status === 'WARRANTY_PENDING';
          }
          if (group === 'COMPLETED') return item.request_status === 'COMPLETED';
          if (group === 'CANCELLED') {
            return [
              'CANCELLED_BY_CUSTOMER',
              'CANCELLED_BY_STAFF',
            ].includes(item.request_status);
          }
          return item.request_status === group;
        });
      }

      // Lọc theo Nguồn (Source)
      if (params.source && params.source !== 'ALL') {
        list = list.filter((item) => item.request_source === params.source);
      }

      // Lọc theo Từ khóa tìm kiếm (Mã đơn, Tên khách, SĐT)
      if (params.search && params.search.trim()) {
        const q = params.search.toLowerCase().trim();
        list = list.filter(
          (item) =>
            item.request_code.toLowerCase().includes(q) ||
            item.contact_name.toLowerCase().includes(q) ||
            item.contact_phone.includes(q),
        );
      }

      const page = params.page || 1;
      const limit = params.limit || 20;

      return {
        items: list,
        pagination: {
          page,
          limit,
          total: list.length,
          totalPages: Math.ceil(list.length / limit) || 1,
        },
      };
    }
  },

  /**
   * 2. GET /office/requests/:id — Xem chi tiết đơn
   */
  detail: async (
    id: number | string,
    signal?: AbortSignal,
  ): Promise<OfficeRequestItem> => {
    try {
      const res = await hrmss.get<{ request: OfficeRequestItem }>(
        `/office/requests/${id}`,
        { signal },
      );
      return res.request || (res as any);
    } catch (err) {
      console.warn(`Fallback detail for order ${id}:`, err);
      const orders = getStoredOrders();
      const found = orders.find(
        (o) => String(o.request_id) === String(id) || o.request_code === id,
      );
      if (!found) throw new Error('Không tìm thấy đơn hàng yêu cầu');
      return found;
    }
  },

  /**
   * 3. POST /office/requests — Đặt hộ khách gọi hotline
   */
  createHotline: async (
    payload: CreateHotlineRequestPayload,
  ): Promise<OfficeRequestItem> => {
    try {
      const res = await hrmss.post<{ request: OfficeRequestItem }>(
        '/office/requests',
        payload,
      );
      return res.request || (res as any);
    } catch (err) {
      console.warn('Fallback create hotline order:', err);
      const orders = getStoredOrders();
      const newId = Date.now();
      const newOrder: OfficeRequestItem = {
        request_id: newId,
        request_code: `REQ-${new Date().getFullYear()}${String(orders.length + 1).padStart(4, '0')}`,
        request_type: 'STANDARD',
        request_source: 'HOTLINE',
        request_status: 'RECEIVED',
        status_label: 'Chờ điều phối kỹ thuật viên',
        customer: {
          customer_id: payload.customer_id || newId,
          customer_name: payload.customer?.name || payload.new_address.contact_name,
          has_account: Boolean(payload.customer_id),
        },
        contact_name: payload.new_address.contact_name,
        contact_phone: payload.new_address.contact_phone,
        address_text: payload.new_address.address_text,
        preferred_time: payload.preferred_time,
        preferred_time_end: payload.preferred_time_end,
        problem_description: payload.problem_description,
        assigned_technician: null,
        bill: {
          booked_amount: 300000,
          quotation_total: 300000,
          supplemental_total: 0,
          external_purchase_total: 0,
          voucher_discount_amount: 0,
          amount_due: 300000,
          paid_amount: 0,
          remaining_amount: 300000,
          payment_status: 'UNPAID',
        },
        quotations: [],
        timeline: [
          {
            status: 'RECEIVED',
            time: new Date().toISOString(),
            changed_by: 'NV Tổng đài (Hotline)',
          },
        ],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      orders.unshift(newOrder);
      saveStoredOrders(orders);
      return newOrder;
    }
  },

  /**
   * 4. POST /office/requests/:id/cancel — Văn phòng hủy đơn chưa sửa
   */
  cancel: async (
    id: number | string,
    payload: CancelRequestPayload,
  ): Promise<{ request_id: number; request_status: string }> => {
    try {
      return await hrmss.post(`/office/requests/${id}/cancel`, payload);
    } catch (err) {
      console.warn(`Fallback cancel order ${id}:`, err);
      const orders = getStoredOrders();
      const target = orders.find((o) => String(o.request_id) === String(id));
      if (target) {
        target.request_status = 'CANCELLED_BY_STAFF';
        target.status_label = 'Đã hủy bởi văn phòng';
        target.timeline = target.timeline || [];
        target.timeline.push({
          status: 'CANCELLED_BY_STAFF',
          time: new Date().toISOString(),
          changed_by: `Văn phòng hủy: ${payload.reason}`,
        });
        saveStoredOrders(orders);
      }
      return { request_id: Number(id), request_status: 'CANCELLED_BY_STAFF' };
    }
  },

  /**
   * 5. GET /office/requests/:id/candidates — Gợi ý ứng viên thợ
   */
  candidates: async (
    id: number | string,
    signal?: AbortSignal,
  ): Promise<TechnicianCandidate[]> => {
    try {
      return await hrmss.get<TechnicianCandidate[]>(
        `/office/requests/${id}/candidates`,
        { signal },
      );
    } catch (err) {
      console.warn(`Fallback candidates for order ${id}:`, err);
      return [
        {
          technician_id: 1,
          technician_name: 'Nguyễn Văn Hùng',
          technician_code: 'KTV-001',
          phone: '0987112233',
          eligible: true,
          reasons: [],
          score: 95,
          distance_m: 1200,
          rating_average: 4.9,
        },
        {
          technician_id: 2,
          technician_name: 'Trần Minh Tuấn',
          technician_code: 'KTV-002',
          phone: '0912334455',
          eligible: false,
          reasons: ['MAX_ACTIVE_JOBS'],
          score: 60,
          distance_m: 3500,
          rating_average: 4.8,
        },
        {
          technician_id: 3,
          technician_name: 'Lê Hoàng Long',
          technician_code: 'KTV-003',
          phone: '0934556677',
          eligible: true,
          reasons: [],
          score: 88,
          distance_m: 2100,
          rating_average: 4.7,
        },
      ];
    }
  },

  /**
   * 6. POST /office/requests/:id/assign — Gán hoặc đổi thợ
   */
  assign: async (
    id: number | string,
    technicianId: number | string,
  ): Promise<OfficeRequestItem> => {
    try {
      return await hrmss.post(`/office/requests/${id}/assign`, {
        technician_id: Number(technicianId),
      });
    } catch (err) {
      console.warn(`Fallback assign order ${id} to tech ${technicianId}:`, err);
      const orders = getStoredOrders();
      const target = orders.find((o) => String(o.request_id) === String(id));
      if (target) {
        target.request_status = 'ASSIGNED';
        target.status_label = 'Đã phân công thợ';
        target.assigned_technician = {
          technician_id: Number(technicianId),
          technician_name: 'KTV Chỉ định',
          technician_code: `KTV-00${technicianId}`,
          phone: '0987000111',
        };
        target.timeline = target.timeline || [];
        target.timeline.push({
          status: 'ASSIGNED',
          time: new Date().toISOString(),
          changed_by: 'Văn phòng phân công thợ',
        });
        saveStoredOrders(orders);
      }
      return target!;
    }
  },

  /**
   * 7. POST /office/requests/:id/payments/confirm — Xác nhận tiền mặt / ngân hàng tại quầy
   */
  confirmPayment: async (
    id: number | string,
    payload: ConfirmPaymentPayload,
  ): Promise<{ request_status: string }> => {
    try {
      return await hrmss.post(`/office/requests/${id}/payments/confirm`, payload);
    } catch (err) {
      console.warn(`Fallback confirm payment for order ${id}:`, err);
      const orders = getStoredOrders();
      const target = orders.find((o) => String(o.request_id) === String(id));
      if (target && target.bill) {
        target.bill.paid_amount = target.bill.amount_due;
        target.bill.remaining_amount = 0;
        target.bill.payment_status = 'PAID';
        target.request_status = 'READY_FOR_ACCEPTANCE';
        target.status_label = 'Đã thanh toán · chờ nghiệm thu';
        target.timeline = target.timeline || [];
        target.timeline.push({
          status: 'READY_FOR_ACCEPTANCE',
          time: new Date().toISOString(),
          changed_by: `Văn phòng xác nhận thanh toán (${payload.method === 'CASH' ? 'Tiền mặt' : 'Chuyển khoản'})`,
        });
        saveStoredOrders(orders);
      }
      return { request_status: 'READY_FOR_ACCEPTANCE' };
    }
  },

  /**
   * 8. POST /office/requests/:id/acceptance — Nghiệm thu đơn sau khi đã trả đủ
   */
  acceptance: async (
    id: number | string,
    payload: AcceptancePayload,
  ): Promise<{ request_status: string }> => {
    try {
      return await hrmss.post(`/office/requests/${id}/acceptance`, payload);
    } catch (err) {
      console.warn(`Fallback acceptance for order ${id}:`, err);
      const orders = getStoredOrders();
      const target = orders.find((o) => String(o.request_id) === String(id));
      if (target) {
        target.request_status = 'COMPLETED';
        target.status_label = 'Hoàn thành · Đã nghiệm thu';
        target.timeline = target.timeline || [];
        target.timeline.push({
          status: 'COMPLETED',
          time: new Date().toISOString(),
          changed_by: `Văn phòng nghiệm thu: ${payload.note || 'Đạt yêu cầu kỹ thuật'}`,
        });
        saveStoredOrders(orders);
      }
      return { request_status: 'COMPLETED' };
    }
  },

  /**
   * 9. POST /office/requests/:id/rework — Khắc phục trong 3 ngày (tạo đơn KP-...)
   */
  createRework: async (
    id: number | string,
    payload: ReworkPayload,
  ): Promise<{ request: OfficeRequestItem; original_technician: any }> => {
    try {
      return await hrmss.post(`/office/requests/${id}/rework`, payload);
    } catch (err) {
      console.warn(`Fallback rework for order ${id}:`, err);
      const orders = getStoredOrders();
      const orig = orders.find((o) => String(o.request_id) === String(id));
      const newId = Date.now();
      const reworkOrder: OfficeRequestItem = {
        request_id: newId,
        request_code: `KP-${new Date().getFullYear()}${String(orders.length + 1).padStart(4, '0')}`,
        request_type: 'WARRANTY',
        request_source: 'REWORK',
        request_status: 'ASSIGNED',
        status_label: 'Đơn khắc phục (3 ngày) · Đã phân công',
        original_request_id: Number(id),
        customer: orig?.customer || {
          customer_id: 1,
          customer_name: 'Khách hàng',
          has_account: true,
        },
        contact_name: orig?.contact_name || 'Khách hàng',
        contact_phone: orig?.contact_phone || '0900000000',
        address_text: orig?.address_text || '',
        preferred_time: payload.preferred_time,
        preferred_time_end: payload.preferred_time_end,
        problem_description: `Khắc phục lỗi: ${payload.note || 'Máy phát sinh lỗi lại'} (từ đơn ${orig?.request_code})`,
        assigned_technician: orig?.assigned_technician || null,
        bill: {
          booked_amount: 0,
          quotation_total: 0,
          supplemental_total: 0,
          external_purchase_total: 0,
          voucher_discount_amount: 0,
          amount_due: 0,
          paid_amount: 0,
          remaining_amount: 0,
          payment_status: 'NOTHING_TO_PAY',
        },
        quotations: [],
        timeline: [
          {
            status: 'RECEIVED',
            time: new Date().toISOString(),
            changed_by: 'Văn phòng tạo đơn khắc phục 3 ngày',
          },
          {
            status: 'ASSIGNED',
            time: new Date().toISOString(),
            changed_by: `Cử lại thợ ${orig?.assigned_technician?.technician_name || 'gốc'}`,
          },
        ],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      orders.unshift(reworkOrder);
      saveStoredOrders(orders);
      return {
        request: reworkOrder,
        original_technician: {
          technician_id: orig?.assigned_technician?.technician_id,
          assigned: true,
          reasons: [],
        },
      };
    }
  },

  /**
   * 10. POST /office/requests/:id/warranty-decision — Duyệt / Từ chối bảo hành
   */
  warrantyDecision: async (
    id: number | string,
    payload: WarrantyDecisionPayload,
  ): Promise<{ request_status: string }> => {
    try {
      return await hrmss.post(
        `/office/requests/${id}/warranty-decision`,
        payload,
      );
    } catch (err) {
      console.warn(`Fallback warranty decision for order ${id}:`, err);
      const orders = getStoredOrders();
      const target = orders.find((o) => String(o.request_id) === String(id));
      if (target) {
        target.request_status =
          payload.decision === 'APPROVED' ? 'RECEIVED' : 'CANCELLED_BY_STAFF';
        target.status_label =
          payload.decision === 'APPROVED'
            ? 'Bảo hành được duyệt · Chờ thợ'
            : 'Từ chối bảo hành';
        target.timeline = target.timeline || [];
        target.timeline.push({
          status: target.request_status,
          time: new Date().toISOString(),
          changed_by: `Văn phòng ${payload.decision === 'APPROVED' ? 'duyệt' : 'từ chối'} bảo hành`,
        });
        saveStoredOrders(orders);
      }
      return { request_status: target?.request_status || 'RECEIVED' };
    }
  },

  /**
   * 11. GET /uploads/:id — Xem ảnh biên lai linh kiện mua ngoài
   */
  getUploadUrl: async (
    attachmentId: number | string,
    signal?: AbortSignal,
  ): Promise<string> => {
    try {
      const res = await hrmss.get<{ attachment: { image_url: string } }>(
        `/uploads/${attachmentId}`,
        { signal },
      );
      return (
        res.attachment?.image_url ||
        (res as any).image_url ||
        'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&auto=format&fit=crop&q=80'
      );
    } catch {
      // Mock ảnh biên lai mẫu đẹp mắt
      return 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&auto=format&fit=crop&q=80';
    }
  },

  /** Khôi phục dữ liệu demo ban đầu */
  resetDemoData: () => {
    localStorage.removeItem(STORAGE_KEY);
  },
};

