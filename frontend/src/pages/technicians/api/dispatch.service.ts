import initialTechnicians from '@/DataJson/technicians.json';
import initialAppointments from '@/DataJson/appointments.json';
import initialLogs from '@/DataJson/dispatch-logs.json';
import {
  Appointment,
  DispatchLog,
  Technician,
} from '../types/dispatch.types';

const STORAGE_KEYS = {
  TECHNICIANS: 'hrmss_mock_technicians_v1',
  APPOINTMENTS: 'hrmss_mock_appointments_v1',
  LOGS: 'hrmss_mock_dispatch_logs_v1',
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
 * Mock Dispatch Service
 * Tự động đồng bộ với localStorage trong quá trình test.
 * Khi có API backend sẽ thay thế bằng các hàm axios tương ứng.
 */
export const dispatchService = {
  // --- 1. TECHNICIANS ---
  getTechnicians: async (): Promise<Technician[]> => {
    // TODO: Connect to backend API: GET /api/v1/technicians when backend is ready
    await new Promise((r) => setTimeout(r, 200));
    return getFromStorage<Technician[]>(
      STORAGE_KEYS.TECHNICIANS,
      initialTechnicians as unknown as Technician[],
    );
  },

  // --- 2. APPOINTMENTS ---
  getAppointments: async (): Promise<Appointment[]> => {
    // TODO: Connect to backend API: GET /api/v1/appointments when backend is ready
    await new Promise((r) => setTimeout(r, 200));
    return getFromStorage<Appointment[]>(
      STORAGE_KEYS.APPOINTMENTS,
      initialAppointments as unknown as Appointment[],
    );
  },

  // --- 3. DISPATCH LOGS ---
  getLogs: async (): Promise<DispatchLog[]> => {
    // TODO: Connect to backend API: GET /api/v1/dispatch/logs when backend is ready
    await new Promise((r) => setTimeout(r, 150));
    return getFromStorage<DispatchLog[]>(
      STORAGE_KEYS.LOGS,
      initialLogs as unknown as DispatchLog[],
    );
  },

  // --- 4. ASSIGN TECHNICIAN ---
  assignTechnician: async (params: {
    appointmentId: string;
    technicianId: string;
    note?: string;
  }): Promise<{ appointment: Appointment; technician: Technician }> => {
    // TODO: Connect to backend API: POST /api/v1/dispatch/assign when backend is ready
    await new Promise((r) => setTimeout(r, 300));

    const appointments = getFromStorage<Appointment[]>(
      STORAGE_KEYS.APPOINTMENTS,
      initialAppointments as unknown as Appointment[],
    );
    const technicians = getFromStorage<Technician[]>(
      STORAGE_KEYS.TECHNICIANS,
      initialTechnicians as unknown as Technician[],
    );
    const logs = getFromStorage<DispatchLog[]>(
      STORAGE_KEYS.LOGS,
      initialLogs as unknown as DispatchLog[],
    );

    const targetAppt = appointments.find((a) => a.id === params.appointmentId);
    const targetTech = technicians.find((t) => t.id === params.technicianId);

    if (!targetAppt) throw new Error('Không tìm thấy lịch hẹn');
    if (!targetTech) throw new Error('Không tìm thấy kỹ thuật viên');

    // Cập nhật appointment
    targetAppt.assignedTechnicianId = targetTech.id;
    targetAppt.assignedTechnicianName = targetTech.name;
    targetAppt.assignedAt = new Date().toISOString();
    targetAppt.status = 'ASSIGNED';
    targetAppt.notified = false;
    targetAppt.notificationStatus = 'PENDING';
    if (params.note) targetAppt.note = params.note;

    // Cập nhật technician
    if (!targetTech.assignedAppointments.includes(targetAppt.id)) {
      targetTech.assignedAppointments.push(targetAppt.id);
    }
    targetTech.assignedJobsCount = targetTech.assignedAppointments.length;
    if (targetTech.assignedJobsCount >= targetTech.maxDailyCapacity) {
      targetTech.status = 'BUSY';
    }

    // Ghi log
    const newLog: DispatchLog = {
      id: `log_${Date.now()}`,
      appointmentId: targetAppt.id,
      requestCode: targetAppt.requestCode,
      action: 'ASSIGN',
      performedBy: 'Quản trị viên',
      timestamp: new Date().toISOString(),
      assignedTechnicianId: targetTech.id,
      assignedTechnicianName: targetTech.name,
      reason: params.note || 'Phân công trực tiếp',
    };
    logs.unshift(newLog);

    saveToStorage(STORAGE_KEYS.APPOINTMENTS, appointments);
    saveToStorage(STORAGE_KEYS.TECHNICIANS, technicians);
    saveToStorage(STORAGE_KEYS.LOGS, logs);

    return { appointment: targetAppt, technician: targetTech };
  },

  // --- 5. REASSIGN TECHNICIAN ---
  reassignTechnician: async (params: {
    appointmentId: string;
    newTechnicianId: string;
    reason: string;
  }): Promise<{ appointment: Appointment }> => {
    // TODO: Connect to backend API: POST /api/v1/dispatch/reassign when backend is ready
    await new Promise((r) => setTimeout(r, 300));

    const appointments = getFromStorage<Appointment[]>(
      STORAGE_KEYS.APPOINTMENTS,
      initialAppointments as unknown as Appointment[],
    );
    const technicians = getFromStorage<Technician[]>(
      STORAGE_KEYS.TECHNICIANS,
      initialTechnicians as unknown as Technician[],
    );
    const logs = getFromStorage<DispatchLog[]>(
      STORAGE_KEYS.LOGS,
      initialLogs as unknown as DispatchLog[],
    );

    const targetAppt = appointments.find((a) => a.id === params.appointmentId);
    if (!targetAppt) throw new Error('Không tìm thấy lịch hẹn');

    const prevTechId = targetAppt.assignedTechnicianId;
    const prevTechName = targetAppt.assignedTechnicianName;

    const newTech = technicians.find((t) => t.id === params.newTechnicianId);
    if (!newTech) throw new Error('Không tìm thấy kỹ thuật viên mới');

    // Gỡ khỏi KTV cũ
    if (prevTechId) {
      const prevTech = technicians.find((t) => t.id === prevTechId);
      if (prevTech) {
        prevTech.assignedAppointments = prevTech.assignedAppointments.filter(
          (id) => id !== targetAppt.id,
        );
        prevTech.assignedJobsCount = prevTech.assignedAppointments.length;
        if (prevTech.assignedJobsCount < prevTech.maxDailyCapacity && prevTech.status === 'BUSY') {
          prevTech.status = 'AVAILABLE';
        }
      }
    }

    // Gán cho KTV mới
    targetAppt.assignedTechnicianId = newTech.id;
    targetAppt.assignedTechnicianName = newTech.name;
    targetAppt.assignedAt = new Date().toISOString();
    targetAppt.notified = false;
    targetAppt.notificationStatus = 'PENDING';

    if (!newTech.assignedAppointments.includes(targetAppt.id)) {
      newTech.assignedAppointments.push(targetAppt.id);
    }
    newTech.assignedJobsCount = newTech.assignedAppointments.length;
    if (newTech.assignedJobsCount >= newTech.maxDailyCapacity) {
      newTech.status = 'BUSY';
    }

    // Ghi log
    const newLog: DispatchLog = {
      id: `log_${Date.now()}`,
      appointmentId: targetAppt.id,
      requestCode: targetAppt.requestCode,
      action: 'REASSIGN',
      performedBy: 'Quản trị viên',
      timestamp: new Date().toISOString(),
      previousTechnicianId: prevTechId,
      previousTechnicianName: prevTechName,
      assignedTechnicianId: newTech.id,
      assignedTechnicianName: newTech.name,
      reason: params.reason,
    };
    logs.unshift(newLog);

    saveToStorage(STORAGE_KEYS.APPOINTMENTS, appointments);
    saveToStorage(STORAGE_KEYS.TECHNICIANS, technicians);
    saveToStorage(STORAGE_KEYS.LOGS, logs);

    return { appointment: targetAppt };
  },

  // --- 6. NOTIFY ASSIGNMENT ---
  notifyAssignment: async (params: {
    appointmentId: string;
    channels: ('PUSH' | 'SMS' | 'ZALO')[];
  }): Promise<{ success: boolean; appointment: Appointment }> => {
    // TODO: Connect to backend API: POST /api/v1/dispatch/notify when backend is ready
    await new Promise((r) => setTimeout(r, 400));

    const appointments = getFromStorage<Appointment[]>(
      STORAGE_KEYS.APPOINTMENTS,
      initialAppointments as unknown as Appointment[],
    );
    const targetAppt = appointments.find((a) => a.id === params.appointmentId);
    if (!targetAppt) throw new Error('Không tìm thấy lịch hẹn');

    targetAppt.notified = true;
    targetAppt.notifiedAt = new Date().toISOString();
    targetAppt.notificationStatus = 'SENT';

    saveToStorage(STORAGE_KEYS.APPOINTMENTS, appointments);
    return { success: true, appointment: targetAppt };
  },

  // Reset demo data
  resetDemoData: () => {
    localStorage.removeItem(STORAGE_KEYS.TECHNICIANS);
    localStorage.removeItem(STORAGE_KEYS.APPOINTMENTS);
    localStorage.removeItem(STORAGE_KEYS.LOGS);
  },
};

