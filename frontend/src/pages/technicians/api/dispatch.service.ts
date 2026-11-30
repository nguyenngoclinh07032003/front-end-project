import { notifyAssignment } from './dispatch-notifications';
import axios from 'axios';
import { hrmss } from '@/lib/axios.config';
import { StaffListSchema } from '@/schemas/resource.schemas';
import { officeOrdersApi } from '@/pages/orders/api/orders.api';
import { getOrderTechnicianInfo } from '@/pages/orders/utils/order-technician.utils';
import { servicesApi } from '@/pages/services/api/services.api';
import type { OfficeRequestItem } from '@/pages/orders/types/order.types';
import { isTechnicianRoleName } from '@/pages/users/components/user-create-dialog';
import { findMatchingCategory } from '@/pages/users/utils/specialty-category-mapper';
import type { CategoryListItem } from '@/schemas/service-category.schemas';
import { shiftsApi } from '@/pages/attendance_record/shifts/api';
import { formatShiftTime, type Shift } from '@/pages/attendance_record/shifts/types';
import { shiftsApi as scheduleShiftsApi } from '@/pages/schedule/api/shifts.api';
import { fetchTechnicianSpecialties } from '@/pages/users/api/technician-specialties-client';
import {
  Appointment,
  AppointmentPriority,
  AppointmentStatus,
  DispatchLog,
  ShiftInfo,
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
 * Trích xuất ngày định dạng YYYY-MM-DD theo giờ địa phương
 */
function toLocalDate(dateStr?: string | null): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }
  } catch {}
  return dateStr.split('T')[0] || '';
}

/**
 * Trích xuất giờ HH:mm an toàn
 */
function extractTime(dateStr?: string | null, fallback = '08:30'): string {
  if (!dateStr) return fallback;
  try {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      const h = String(d.getHours()).padStart(2, '0');
      const m = String(d.getMinutes()).padStart(2, '0');
      return `${h}:${m}`;
    }
  } catch {}
  if (dateStr.includes('T')) {
    return dateStr.split('T')[1].substring(0, 5);
  }
  return fallback;
}

/**
 * Chuyển đổi đơn hàng thật từ backend (OfficeRequestItem) sang đối tượng lịch hẹn (Appointment)
 */
function mapOfficeRequestToAppointment(
  req: OfficeRequestItem,
  categories: CategoryListItem[] = [],
): Appointment {
  // Ưu tiên thời gian lịch hẹn: Lịch hẹn thăm (visit scheduled_start) > Giờ hẹn của khách (preferred_time) > Ngày tạo
  const visitStart = req.visits?.[0]?.scheduled_start;
  const visitEnd = req.visits?.[0]?.scheduled_end;

  const rawDateStr = visitStart || req.preferred_time || req.created_at;
  const preferredDate = toLocalDate(rawDateStr) || new Date().toISOString().split('T')[0];

  const startTime = extractTime(visitStart || req.preferred_time, '08:30');
  const endTime = extractTime(visitEnd || req.preferred_time_end, '10:30');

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
    const matched = findMatchingCategory(req.problem_description, categories);
    if (matched) {
      categoryName = matched.category_name;
      categoryIcon = matched.icon || matched.type_icon || 'wrench';
      categoryColor = matched.color_icon || '#2563eb';
    }
  }

  // Trích xuất thông tin Kỹ thuật viên phụ trách chuẩn từ mọi cấu trúc Backend
  const resolvedTech = getOrderTechnicianInfo(req);
  const assignedTechId = resolvedTech?.technician_id
    ? String(resolvedTech.technician_id)
    : null;
  const assignedTechName = resolvedTech?.technician_name || null;
  const assignedTechCode = resolvedTech?.technician_code || null;

  // Chuyển đổi trạng thái đơn sang trạng thái lịch hẹn
  let status: AppointmentStatus = 'UNASSIGNED';
  if (req.request_status === 'RECEIVED') {
    status = assignedTechId ? 'ASSIGNED' : 'UNASSIGNED';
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
  } else if (assignedTechId) {
    status = 'ASSIGNED';
  }

  let priority: AppointmentPriority = 'NORMAL';
  if (req.request_source === 'HOTLINE' || req.request_type === 'WARRANTY') {
    priority = 'HIGH';
  }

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
    assignedTechnicianName: assignedTechName,
    assignedTechnicianCode: assignedTechCode,
    assignedAt: req.updated_at || null,
    notified: Boolean(assignedTechId),
    notifiedAt: assignedTechId ? req.updated_at || null : null,
    notificationStatus: assignedTechId ? 'SENT' : 'PENDING',
    note: req.problem_description,
  };
}

/**
 * Lấy danh sách ca làm việc từ catalog /attendance/shifts (GET /shifts hoặc /attendance/shifts)
 */
async function fetchShiftCatalog(signal?: AbortSignal): Promise<Shift[]> {
  try {
    const res = await shiftsApi.list(signal);
    if (Array.isArray(res) && res.length > 0) {
      return res;
    }
  } catch (err) {
    if (axios.isCancel(err) || (err as { name?: string })?.name === 'CanceledError') {
      throw err;
    }
  }

  try {
    const res = await hrmss.get<Shift[]>('/attendance/shifts', { signal });
    if (Array.isArray(res) && res.length > 0) {
      return res;
    }
  } catch (err) {
    if (axios.isCancel(err) || (err as { name?: string })?.name === 'CanceledError') {
      throw err;
    }
  }

  return [];
}

/**
 * Trích xuất giờ HH:mm an toàn từ chuỗi ISO 8601
 */
function extractHHmmFromIso(isoStr?: string | null): string {
  if (!isoStr) return '--:--';
  try {
    const d = new Date(isoStr);
    if (!isNaN(d.getTime())) {
      const h = String(d.getHours()).padStart(2, '0');
      const m = String(d.getMinutes()).padStart(2, '0');
      return `${h}:${m}`;
    }
  } catch {
    // fallback
  }
  if (isoStr.includes(':')) {
    const parts = isoStr.split(':');
    return `${parts[0].padStart(2, '0')}:${parts[1].slice(0, 2).padStart(2, '0')}`;
  }
  return '--:--';
}

/**
 * Service Điều phối Kỹ thuật viên & Lịch hẹn kết nối API thật của hệ thống
 */
export const dispatchService = {
  // --- 1. LẤY DANH SÁCH KỸ THUẬT VIÊN THẬT (GET /users?type=staff) & CA TỪ /attendance/shifts ---
  getTechnicians: async (signal?: AbortSignal): Promise<Technician[]> => {
    try {
      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

      const [rawUsers, shifts, dailyScheduleRes] = await Promise.all([
        hrmss.get<unknown>('/users', {
          params: { type: 'staff', limit: 100 },
          signal,
        }),
        fetchShiftCatalog(signal),
        scheduleShiftsApi
          .getDailySchedule({ date: todayStr }, signal)
          .catch((err) => {
            if (axios.isCancel(err) || (err as { name?: string })?.name === 'CanceledError') {
              throw err;
            }
            return null;
          }),
      ]);
      const parsed = StaffListSchema.parse(rawUsers);

      // Xác định ca làm việc từ catalog /attendance/shifts
      const activeShifts = shifts.filter((s) => s.isActive);
      const primaryShift = activeShifts.length > 0 ? activeShifts[0] : shifts[0];
      const defaultShift: ShiftInfo = primaryShift
        ? {
            name: primaryShift.name,
            startTime: formatShiftTime(primaryShift.startTime),
            endTime: formatShiftTime(primaryShift.endTime),
          }
        : {
            name: 'Ca hành chính',
            startTime: '08:00',
            endTime: '17:30',
          };

      const resolveTechShift = (
        u: unknown,
      ): { shift: ShiftInfo; isUnavailable: boolean } => {
        const uId =
          typeof (u as { id: unknown }).id === 'number'
            ? (u as { id: number }).id
            : Number((u as { id: unknown }).id) || null;

        // 1. Ưu tiên cao nhất: Lịch ca thật của thợ được xếp theo ngày hôm nay
        if (uId && dailyScheduleRes?.technicians) {
          const techDaily = dailyScheduleRes.technicians.find(
            (t) => t.technician?.technician_id === uId,
          );
          if (techDaily && Array.isArray(techDaily.shifts) && techDaily.shifts.length > 0) {
            const activeTodayShift =
              techDaily.shifts.find((s) => s.shift_status === 'AVAILABLE') ||
              techDaily.shifts[0];
            if (activeTodayShift) {
              const start = extractHHmmFromIso(activeTodayShift.starts_at);
              const end = extractHHmmFromIso(activeTodayShift.ends_at);
              if (start !== '--:--' && end !== '--:--') {
                return {
                  shift: {
                    name: activeTodayShift.status_reason || 'Ca trực thợ',
                    startTime: start,
                    endTime: end,
                  },
                  isUnavailable: activeTodayShift.shift_status === 'UNAVAILABLE',
                };
              }
            }
          }
        }

        // 2. Kiểm tra nếu user có cấu hình shift/shiftId riêng
        const custom = u as {
          shiftId?: number;
          shift_id?: number;
          shift?: { name?: string; startTime?: string; endTime?: string };
        };

        if (custom.shift?.startTime && custom.shift?.endTime) {
          return {
            shift: {
              name: custom.shift.name || defaultShift.name,
              startTime: formatShiftTime(custom.shift.startTime),
              endTime: formatShiftTime(custom.shift.endTime),
            },
            isUnavailable: false,
          };
        }

        const shiftId = custom.shiftId ?? custom.shift_id;
        if (shiftId) {
          const found = shifts.find((s) => s.id === shiftId);
          if (found) {
            return {
              shift: {
                name: found.name,
                startTime: formatShiftTime(found.startTime),
                endTime: formatShiftTime(found.endTime),
              },
              isUnavailable: false,
            };
          }
        }

        return { shift: defaultShift, isUnavailable: false };
      };

      // Lọc nhân viên có vai trò Kỹ thuật viên
      const techUsers = parsed.items.filter(
        (u) =>
          u.roles?.some((r) => isTechnicianRoleName(r.name)) ||
          u.fullName?.toLowerCase().includes('kỹ thuật') ||
          u.username?.toLowerCase().includes('tech'),
      );

      // Lấy danh mục đang hoạt động để phân giải ID thành tên danh mục
      const activeCats = await servicesApi.activeCategoryOptions(signal).catch(() => []);
      const catMap = new Map<string, string>();
      for (const cat of activeCats) {
        catMap.set(String(cat.category_id), cat.category_name);
      }

      // Trích xuất raw items từ rawUsers nếu backend trả sẵn specialties
      const rawUserMap = new Map<string, any>();
      if (typeof rawUsers === 'object' && rawUsers !== null) {
        const rawItems = Array.isArray((rawUsers as any).items)
          ? (rawUsers as any).items
          : Array.isArray((rawUsers as any).data?.items)
          ? (rawUsers as any).data.items
          : Array.isArray(rawUsers)
          ? rawUsers
          : [];
        for (const item of rawItems) {
          if (item && item.id != null) {
            rawUserMap.set(String(item.id), item);
          }
        }
      }

      // Tải chuyên môn thực tế của KTV từ GET /admin/technicians/:id/specialties
      const targetTechList = techUsers.length > 0 ? techUsers : parsed.items;
      const techSpecialtiesMap = new Map<string, string[]>();
      await Promise.allSettled(
        targetTechList.map(async (u) => {
          try {
            const specItems = await fetchTechnicianSpecialties(hrmss.get, u.id, signal);
            const names = specItems
              .map((item) => item.category_name || catMap.get(String(item.category_id)) || item.category_id)
              .filter(Boolean);
            techSpecialtiesMap.set(String(u.id), names);
          } catch {
            // Không làm gián đoạn nếu API chuyên môn trả lỗi với user này
          }
        }),
      );

      // Nếu hệ thống đã có tài khoản KTV, map trực tiếp từ DB
      if (techUsers.length > 0) {
        return techUsers.map((u) => {
          const rawItem = rawUserMap.get(String(u.id));
          const rawSpecs = rawItem?.specialties || (u as any).specialties;
          const fetchedSpecs = techSpecialtiesMap.get(String(u.id));

          let specialties: string[] = [];
          if (Array.isArray(fetchedSpecs) && fetchedSpecs.length > 0) {
            specialties = fetchedSpecs;
          } else if (Array.isArray(rawSpecs) && rawSpecs.length > 0) {
            specialties = rawSpecs.map((s: any) =>
              typeof s === 'string'
                ? (catMap.get(s) || s)
                : s?.category_name || catMap.get(String(s?.category_id)) || s?.category_id || String(s),
            );
          }

          const { shift, isUnavailable } = resolveTechShift(u);

          // Trích xuất tọa độ GPS thực tế của thợ nếu có, fallback về trung tâm Cầu Giấy
          const rawLoc = u as {
            latitude?: number;
            longitude?: number;
            last_location_lat?: number;
            last_location_lng?: number;
            lat?: number;
            lng?: number;
            district?: string;
            address?: string;
            address_text?: string;
          };
          const lat = rawLoc.latitude ?? rawLoc.last_location_lat ?? rawLoc.lat ?? 21.0285;
          const lng = rawLoc.longitude ?? rawLoc.last_location_lng ?? rawLoc.lng ?? 105.8542;
          const district = rawLoc.district ?? 'Quận Cầu Giấy';
          const address = rawLoc.address ?? rawLoc.address_text ?? 'Hà Nội';

          return {
            id: String(u.id),
            userId: typeof u.id === 'number' ? u.id : Number(u.id) || null,
            name: u.fullName || u.username,
            username: u.username || '',
            employeeCode: u.employeeCode || `KTV-${u.id}`,
            avatar: 'media/avatars/300-1.png',
            phone: u.phone || '—',
            email: u.email || '',
            status: !u.isActive || isUnavailable ? 'ON_LEAVE' : 'AVAILABLE',
            specialties,
            rating: 5.0,
            completedJobs: 0,
            currentLocation: {
              district,
              address,
              lat,
              lng,
            },
            shift,
            maxDailyCapacity: 4,
            assignedJobsCount: 0,
            assignedAppointments: [],
          };
        });
      }

      // Trường hợp chưa có user nào mang role TECHNICIAN:
      // Map toàn bộ danh sách nhân viên hoạt động thành ứng viên điều phối để không bị rỗng
      return parsed.items.map((u) => {
        const rawItem = rawUserMap.get(String(u.id));
        const rawSpecs = rawItem?.specialties || (u as any).specialties;
        const fetchedSpecs = techSpecialtiesMap.get(String(u.id));

        let specialties: string[] = [];
        if (Array.isArray(fetchedSpecs) && fetchedSpecs.length > 0) {
          specialties = fetchedSpecs;
        } else if (Array.isArray(rawSpecs) && rawSpecs.length > 0) {
          specialties = rawSpecs.map((s: any) =>
            typeof s === 'string'
              ? (catMap.get(s) || s)
              : s?.category_name || catMap.get(String(s?.category_id)) || s?.category_id || String(s),
          );
        }

        const { shift, isUnavailable } = resolveTechShift(u);

        const rawLoc = u as {
          latitude?: number;
          longitude?: number;
          last_location_lat?: number;
          last_location_lng?: number;
          lat?: number;
          lng?: number;
          district?: string;
          address?: string;
          address_text?: string;
        };
        const lat = rawLoc.latitude ?? rawLoc.last_location_lat ?? rawLoc.lat ?? 21.0285;
        const lng = rawLoc.longitude ?? rawLoc.last_location_lng ?? rawLoc.lng ?? 105.8542;
        const district = rawLoc.district ?? 'Quận Cầu Giấy';
        const address = rawLoc.address ?? rawLoc.address_text ?? 'Hà Nội';

        return {
          id: String(u.id),
          userId: typeof u.id === 'number' ? u.id : Number(u.id) || null,
          name: u.fullName || u.username,
          username: u.username || '',
          employeeCode: u.employeeCode || `NV-${u.id}`,
          avatar: 'media/avatars/300-1.png',
          phone: u.phone || '—',
          email: u.email || '',
          status: !u.isActive || isUnavailable ? 'ON_LEAVE' : 'AVAILABLE',
          specialties,
          rating: 5.0,
          completedJobs: 0,
          currentLocation: {
            district,
            address,
            lat,
            lng,
          },
          shift,
          maxDailyCapacity: 4,
          assignedJobsCount: 0,
          assignedAppointments: [],
        };
      });
    } catch (err) {
      if (axios.isCancel(err) || (err as { name?: string })?.name === 'CanceledError') {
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
      if (axios.isCancel(err) || (err as { name?: string })?.name === 'CanceledError') {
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
  notifyAssignment,
};
