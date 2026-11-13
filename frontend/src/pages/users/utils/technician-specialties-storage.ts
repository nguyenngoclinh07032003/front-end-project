import initialTechnicians from '@/DataJson/technicians.json';

const STORAGE_KEY_PREFIX = 'hrmss_user_specialties_';
const MOCK_TECHS_STORAGE_KEY = 'hrmss_mock_technicians_v1';

export interface UserSpecialtyIdentifiable {
  id?: number | string | null;
  email?: string | null;
  username?: string | null;
  fullName?: string | null;
  employeeCode?: string | null;
  avatarUrl?: string | null;
  phone?: string | null;
  specialties?: string[] | null;
}

/**
 * Đọc danh sách chuyên môn của kỹ thuật viên.
 * Ưu tiên:
 * 1. Trường `specialties` trực tiếp từ backend (nếu có).
 * 2. Lưu trữ theo `userId` chuẩn xác (`hrmss_user_specialties_<userId>`).
 * 3. Lưu trữ theo `hrmss_mock_technicians_v1` (khớp theo `userId` trước, sau đó fallback email/mã NV).
 * 4. Fallback dữ liệu mock ban đầu `technicians.json`.
 */
export function getTechnicianSpecialties(user: UserSpecialtyIdentifiable | null | undefined): string[] {
  if (!user) return [];

  // 1. Trường trực tiếp từ user object (khi backend hỗ trợ)
  if (Array.isArray(user.specialties) && user.specialties.length > 0) {
    return user.specialties;
  }

  // 2. Định danh bằng userId ổn định
  if (user.id != null) {
    try {
      const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${user.id}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch {
      // Ignore JSON parse error
    }
  }

  // 3. Tìm trong hrmss_mock_technicians_v1
  try {
    const raw = localStorage.getItem(MOCK_TECHS_STORAGE_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) {
        // Ưu tiên khớp theo userId hoặc tech_<userId>
        const found = list.find((t: any) => {
          if (user.id != null && (t.userId === user.id || t.id === `tech_${user.id}` || t.id === user.id)) {
            return true;
          }
          if (user.employeeCode && t.employeeCode?.toLowerCase() === user.employeeCode.toLowerCase()) {
            return true;
          }
          if (user.email && t.email?.toLowerCase() === user.email.toLowerCase()) {
            return true;
          }
          if (user.username && t.username?.toLowerCase() === user.username.toLowerCase()) {
            return true;
          }
          return false;
        });

        if (found && Array.isArray(found.specialties)) {
          return found.specialties;
        }
      }
    }
  } catch {
    // Ignore JSON parse error
  }

  // 4. Fallback theo technicians.json
  try {
    const foundJson = initialTechnicians.find((t: any) => {
      if (user.employeeCode && t.employeeCode?.toLowerCase() === user.employeeCode.toLowerCase()) {
        return true;
      }
      if (user.email && t.email?.toLowerCase() === user.email.toLowerCase()) {
        return true;
      }
      if (user.fullName && t.name?.trim().toLowerCase() === user.fullName.trim().toLowerCase()) {
        return true;
      }
      return false;
    });

    if (foundJson && Array.isArray(foundJson.specialties)) {
      return foundJson.specialties;
    }
  } catch {
    // Ignore JSON parse error
  }

  return [];
}

/**
 * Lưu chuyên môn của kỹ thuật viên.
 * - Ghi theo userId chuẩn xác.
 * - Đồng bộ danh sách mock KTV (`hrmss_mock_technicians_v1`) phục vụ phân bổ & điều phối.
 * - Giữ nguyên mảng rỗng `[]` nếu người dùng bỏ chọn tất cả (không tự ép mặc định).
 */
export function setTechnicianSpecialties(
  user: UserSpecialtyIdentifiable,
  specialties: string[],
): void {
  const sanitizedSpecialties = Array.isArray(specialties)
    ? specialties.map((s) => s.trim()).filter(Boolean)
    : [];

  // 1. Lưu theo userId
  if (user.id != null) {
    try {
      localStorage.setItem(
        `${STORAGE_KEY_PREFIX}${user.id}`,
        JSON.stringify(sanitizedSpecialties),
      );
    } catch (e) {
      console.warn('Lỗi lưu chuyên môn theo userId:', e);
    }
  }

  // Lưu dự phòng theo email / username
  if (user.email) {
    try {
      localStorage.setItem(
        `hrmss_user_specialties_email_${user.email.toLowerCase()}`,
        JSON.stringify(sanitizedSpecialties),
      );
    } catch {}
  }
  if (user.username) {
    try {
      localStorage.setItem(
        `hrmss_user_specialties_username_${user.username.toLowerCase()}`,
        JSON.stringify(sanitizedSpecialties),
      );
    } catch {}
  }

  // 2. Đồng bộ bản ghi mock trong hrmss_mock_technicians_v1
  try {
    const raw = localStorage.getItem(MOCK_TECHS_STORAGE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const currentTechs = Array.isArray(list) ? list : [];

    const idx = currentTechs.findIndex((t: any) => {
      if (user.id != null && (t.userId === user.id || t.id === `tech_${user.id}` || t.id === user.id)) {
        return true;
      }
      if (user.employeeCode && t.employeeCode?.toLowerCase() === user.employeeCode.toLowerCase()) {
        return true;
      }
      if (user.email && t.email?.toLowerCase() === user.email.toLowerCase()) {
        return true;
      }
      if (user.username && t.username?.toLowerCase() === user.username.toLowerCase()) {
        return true;
      }
      return false;
    });

    if (idx >= 0) {
      currentTechs[idx].specialties = sanitizedSpecialties;
      if (user.id != null) currentTechs[idx].userId = user.id;
      if (user.username) currentTechs[idx].username = user.username;
    } else {
      currentTechs.push({
        id: user.id != null ? `tech_${user.id}` : `tech_${Date.now()}`,
        userId: user.id ?? null,
        name: user.fullName || user.username || 'Kỹ thuật viên',
        username: user.username || '',
        employeeCode: user.employeeCode || (user.id != null ? `KTV-${user.id}` : `KTV-${Date.now()}`),
        avatar: user.avatarUrl || 'media/avatars/300-1.png',
        phone: user.phone || '—',
        email: user.email || '',
        status: 'AVAILABLE',
        specialties: sanitizedSpecialties, // Lưu đúng danh sách (kể cả rỗng)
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
      });
    }

    localStorage.setItem(MOCK_TECHS_STORAGE_KEY, JSON.stringify(currentTechs));
  } catch (e) {
    console.warn('Lỗi đồng bộ hrmss_mock_technicians_v1:', e);
  }
}

