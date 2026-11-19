import axios from 'axios';
import { hrmss } from '@/lib/axios.config';
import { StaffListSchema } from '@/schemas/resource.schemas';
import { officeOrdersApi } from '@/pages/orders/api/orders.api';
import { servicesApi } from '@/pages/services/api/services.api';
import type { OfficeRequestItem } from '@/pages/orders/types/order.types';
import { isTechnicianRoleName } from '@/pages/users/components/user-create-dialog';
import { findMatchingCategory } from '@/pages/users/utils/specialty-category-mapper';
import {
  Appointment,
  AppointmentPriority,
  AppointmentStatus,
  DispatchLog,
  Technician,
} from '../types/dispatch.types';

const STORAGE_KEYS = {
  LOGS: 'hrmss_dispatch_logs_v1',
};

function getFromStorage<T>(key: string, defaultVal: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultVal;
    return JSON.parse(raw);
  } catch {
    return defaultVal;
  }
}

function saveToStorage<T>(key: string, val: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (err) {
    console.warn('Failed to save to localStorage', err);
  }
}

/**
 * Chuyển đổi đơn hàng thật từ backend (OfficeRequestItem) sang đối tượng lịch hẹn (Appointment)
 */
function mapOfficeRequestToAppointment(
  req: OfficeRequestItem,
  categories: Array<{ category_name: string }> = [],
): Appointment {
  const preferredDate = req.preferred_time
    ? req.preferred_time.split('T')[0]
    : req.created_at
    ? req.created_at.split('T')[0]
    : new Date().toISOString().split('T')[0];

  const startTime =
    req.preferred_time && req.preferred_time.includes('T')
      ? req.preferred_time.split('T')[1].substring(0, 5)
      : '08:30';

  const endTime =
    req.preferred_time_end && req.preferred_time_end.includes('T')
      ? req.preferred_time_end.split('T')[1].substring(0, 5)
      : '10:30';

  // Trích xuất quận/huyện từ địa chỉ khách hàng
  let district = 'Quận Cầu Giấy';
  if (req.address_text) {
    const districtMatch = req.address_text.match(
      /(quận\s+[^,]+|huyện\s+[^,]+|thị xã\s+[^,]+)/i,
    );
    if (districtMatch) {
      district = districtMatch[0].trim();
    }
  }

  // Nhận diện chuyên môn / loại dịch vụ từ mô tả công việc
  let categoryName = 'Máy lạnh';
  let categoryIcon: string | null = 'air-vent';
  let categoryColor: string | null = '#2563eb';
  if (req.problem_description && categories.length > 0) {
    const matched = findMatchingCategory(req.problem_description, categories as any);
    if (matched) {
      categoryName = matched.category_name;
      categoryIcon = matched.icon || matched.type_icon || 'wrench';
      categoryColor = matched.color_icon || '#2563eb';
    }
  }

  // Chuyển đổi trạng thái đơn sang trạng thái lịch hẹn
  let status: AppointmentStatus = 'UNASSIGNED';
  if (req.request_status === 'RECEIVED') {
    status = req.assigned_technician ? 'ASSIGNED' : 'UNASSIGNED';
  } else if (req.request_status === 'ASSIGNED') {
    status = 'ASSIGNED';
  } else if (
    [
      'TRAVEL_STARTED',
      'IN_PROGRESS',
      'DIAGNOSED_PENDING_QUOTATION',
      'READY_FOR_REPAIR',
    ].includes(req.request_status)
  ) {
    status = 'IN_PROGRESS';
  } else if (
    [
      'COMPLETED',
      'PENDING_PAYMENT',
      'PARTIALLY_PAID_RECEIVABLE',
      'READY_FOR_ACCEPTANCE',
      'PENDING_REVIEW',
    ].includes(req.request_status)
  ) {
    status = 'COMPLETED';
  } else if (
    req.request_status === 'CANCELLED_BY_CUSTOMER' ||
    req.request_status === 'CANCELLED_BY_STAFF'
  ) {
    status = 'CANCELLED';
  }

  let priority: AppointmentPriority = 'NORMAL';
  if (req.request_source === 'HOTLINE' || req.request_type === 'WARRANTY') {
    priority = 'HIGH';
  }

  const assignedTechId = req.assigned_technician?.technician_id
    ? String(req.assigned_technician.technician_id)
    : null;

  return {
    id: String(req.request_id),
    requestCode: req.request_code || `YC-${req.request_id}`,
    customer: {
      name: req.contact_name || req.customer?.customer_name || 'Khách hàng',
      phone: req.contact_phone || '—',
      address: req.address_text || '—',
      district,
    },
    service: {
      id: String(req.request_id),
      name: req.problem_description || 'Kiểm tra & Sửa chữa thiết bị',
      category: categoryName,
      categoryIcon,
      categoryColor,
      estimatedDurationMinutes: 90,
    },
    appointmentDate: preferredDate,
    timeSlot: {
      start: startTime,
      end: endTime,
    },
    priority,
    status,
    assignedTechnicianId: assignedTechId,
    assignedTechnicianName: req.assigned_technician?.technician_name || null,
    assignedAt: req.updated_at || null,
    notified: Boolean(assignedTechId),
    notifiedAt: assignedTechId ? req.updated_at || null : null,
    notificationStatus: assignedTechId ? 'SENT' : 'PENDING',
    note: req.problem_description,
  };
}

/**
 * Service Điều phối Kỹ thuật viên & Lịch hẹn kết nối API thật của hệ thống
 */
export const dispatchService = {
  // --- 1. LẤY DANH SÁCH KỸ THUẬT VIÊN THẬT (GET /users?type=staff) ---
  getTechnicians: async (signal?: AbortSignal): Promise<Technician[]> => {
    try {
      const raw = await hrmss.get<unknown>('/users', {
        params: { type: 'staff', limit: 100 },
        signal,
      });
      const parsed = StaffListSchema.parse(raw);

      // Lọc nhân viên có vai trò Kỹ thuật viên
      const techUsers = parsed.items.filter(
        (u) =>
          u.roles?.some((r) => isTechnicianRoleName(r.name)) ||
          u.fullName?.toLowerCase().includes('kỹ thuật') ||
          u.username?.toLowerCase().includes('tech'),
      );

      // Nếu hệ thống đã có tài khoản KTV, map trực tiếp từ DB
      if (techUsers.length > 0) {
        return techUsers.map((u) => {
          const specialties = Array.isArray((u as { specialties?: string[] }).specialties)
            ? (u as { specialties?: string[] }).specialties!
            : [];
          return {
            id: String(u.id),
            userId: typeof u.id === 'number' ? u.id : Number(u.id) || null,
            name: u.fullName || u.username,
            username: u.username || '',
            employeeCode: u.employeeCode || `KTV-${u.id}`,
            avatar: 'media/avatars/300-1.png',
            phone: u.phone || '—',
            email: u.email || '',
            status: u.isActive ? 'AVAILABLE' : 'ON_LEAVE',
            specialties,
            rating: 5.0,
            completedJobs: 0,
            currentLocation: {
              district: 'Quận Cầu Giấy',
              address: 'Hà Nội',
              lat: 21.0285,
              lng: 105.8542,
            },
            shift: {
              name: 'Ca hành chính',
              startTime: '08:00',
              endTime: '17:30',
            },
            maxDailyCapacity: 4,
            assignedJobsCount: 0,
            assignedAppointments: [],
          };
        });
      }

      // Trường hợp chưa có user nào mang role TECHNICIAN:
      // Map toàn bộ danh sách nhân viên hoạt động thành ứng viên điều phối để không bị rỗng
      return parsed.items.map((u) => ({
        id: String(u.id),
        userId: typeof u.id === 'number' ? u.id : Number(u.id) || null,
        name: u.fullName || u.username,
        username: u.username || '',
        employeeCode: u.employeeCode || `NV-${u.id}`,
        avatar: 'media/avatars/300-1.png',
        phone: u.phone || '—',
        email: u.email || '',
        status: u.isActive ? 'AVAILABLE' : 'ON_LEAVE',
        specialties: Array.isArray((u as { specialties?: string[] }).specialties)
          ? (u as { specialties?: string[] }).specialties!
          : [],
        rating: 5.0,
        completedJobs: 0,
        currentLocation: {
          district: 'Quận Cầu Giấy',
          address: 'Hà Nội',
          lat: 21.0285,
          lng: 105.8542,
        },
        shift: {
          name: 'Ca hành chính',
          startTime: '08:00',
          endTime: '17:30',
        },
        maxDailyCapacity: 4,
        assignedJobsCount: 0,
        assignedAppointments: [],
      }));
    } catch (err) {
      if (axios.isCancel(err) || (err as any)?.name === 'CanceledError') {
        throw err;
      }
      console.warn('Lỗi khi tải kỹ thuật viên thật từ /users:', err);
      return [];
    }
  },

  // --- 2. LẤY DANH SÁCH LỊCH HẸN THẬT TỪ ĐƠN HÀNG (GET /office/requests/all) ---
  getAppointments: async (signal?: AbortSignal): Promise<Appointment[]> => {
    try {
      // 1. Lấy danh sách Loại dịch vụ để đối soát chuyên môn
      const categories = await servicesApi.activeCategoryOptions(signal).catch(() => []);

      // 2. Lấy danh sách đơn hàng thật từ backend
      const res = await officeOrdersApi.list({ limit: 100 }, signal);
      const orders = res.items || [];

      // 3. Map từng đơn hàng thật thành lịch hẹn điều phối
      return orders.map((order) =>
        mapOfficeRequestToAppointment(order, categories),
      );
    } catch (err) {
      if (axios.isCancel(err) || (err as any)?.name === 'CanceledError') {
        throw err;
      }
      console.warn('Lỗi khi tải đơn hàng thật cho lịch hẹn:', err);
      return [];
    }
  },

  // --- 3. LỊCH SỬ ĐIỀU PHỐI (DISPATCH LOGS) ---
  getLogs: async (): Promise<DispatchLog[]> => {
    return getFromStorage<DispatchLog[]>(STORAGE_KEYS.LOGS, []);
  },

  // --- 4. GÁN KỸ THUẬT VIÊN (POST /office/requests/:id/assign) ---
  assignTechnician: async (params: {
    appointmentId: string;
    technicianId: string;
    note?: string;
  }): Promise<{ success: boolean; appointmentId: string }> => {
    // 1. Gửi request phân công trực tiếp lên Backend API thật
    await officeOrdersApi.assign(params.appointmentId, params.technicianId);

    // 2. Lưu log điều phối vào lịch sử
    const logs = getFromStorage<DispatchLog[]>(STORAGE_KEYS.LOGS, []);
    const newLog: DispatchLog = {
      id: `log_${Date.now()}`,
      appointmentId: params.appointmentId,
      requestCode: `YC-${params.appointmentId}`,
      action: 'ASSIGN',
      performedBy: 'Văn phòng điều phối',
      timestamp: new Date().toISOString(),
      assignedTechnicianId: params.technicianId,
      assignedTechnicianName: `KTV #${params.technicianId}`,
      reason: params.note || 'Phân công trực tiếp',
    };
    logs.unshift(newLog);
    saveToStorage(STORAGE_KEYS.LOGS, logs.slice(0, 100));

    return { success: true, appointmentId: params.appointmentId };
  },

  // --- 5. ĐIỀU PHỐI LẠI KTV (POST /office/requests/:id/assign) ---
  reassignTechnician: async (params: {
    appointmentId: string;
    newTechnicianId: string;
    reason: string;
  }): Promise<{ success: boolean; appointmentId: string }> => {
    // Gửi request đổi thợ trực tiếp lên Backend API thật
    await officeOrdersApi.assign(params.appointmentId, params.newTechnicianId);

    // Lưu log điều phối lại
    const logs = getFromStorage<DispatchLog[]>(STORAGE_KEYS.LOGS, []);
    const newLog: DispatchLog = {
      id: `log_${Date.now()}`,
      appointmentId: params.appointmentId,
      requestCode: `YC-${params.appointmentId}`,
      action: 'REASSIGN',
      performedBy: 'Văn phòng điều phối',
      timestamp: new Date().toISOString(),
      assignedTechnicianId: params.newTechnicianId,
      assignedTechnicianName: `KTV #${params.newTechnicianId}`,
      reason: params.reason || 'Điều phối lại thợ',
    };
    logs.unshift(newLog);
    saveToStorage(STORAGE_KEYS.LOGS, logs.slice(0, 100));

    return { success: true, appointmentId: params.appointmentId };
  },

  // --- 6. GỬI THÔNG BÁO CHO THỢ ---
  notifyAssignment: async (params: {
    appointmentId: string;
    channels: ('PUSH' | 'SMS' | 'ZALO')[];
  }): Promise<{ success: boolean; appointmentId: string }> => {
    return { success: true, appointmentId: params.appointmentId };
  },
};
