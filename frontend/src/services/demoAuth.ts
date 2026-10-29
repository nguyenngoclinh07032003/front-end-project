import type { UserProfile } from './auth';

// DEMO AUTH: Xóa file này khi tích hợp API xác thực thật.
// Không dùng hồ sơ trong localStorage để xác định quyền truy cập API backend.
export const DEMO_AUTH_ENABLED = import.meta.env.DEV && import.meta.env.VITE_ENABLE_DEMO_AUTH === 'true';
export const DEMO_OTP = '123456';
export const DEMO_STAFF_EMAIL = 'technician@demo.test';
export const DEMO_STAFF_PASSWORD = 'Demo123!';
const DEMO_STORAGE_KEY = 'hrmss_demo_user_profile';

export function getDemoUser(): UserProfile | null {
  if (!DEMO_AUTH_ENABLED) return null;
  try {
    const user = JSON.parse(localStorage.getItem(DEMO_STORAGE_KEY) || 'null');
    if (!user || typeof user.name !== 'string' || typeof user.phone !== 'string' || typeof user.email !== 'string'
      || !['male', 'female'].includes(user.gender) || typeof user.birthday !== 'string'
      || !['CUSTOMER', 'TECHNICIAN'].includes(user.role)) return null;
    return user as UserProfile;
  } catch {
    return null;
  }
}

export function saveDemoUser(user: UserProfile): void {
  if (!DEMO_AUTH_ENABLED) throw new Error('Đăng nhập demo đã tắt.');
  localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event('hrmss_auth_change'));
}

export function clearDemoUser(): void {
  localStorage.removeItem(DEMO_STORAGE_KEY);
  window.dispatchEvent(new Event('hrmss_auth_change'));
}

export function loginDemoCustomer(phone: string, otp: string): void {
  if (!DEMO_AUTH_ENABLED || otp !== DEMO_OTP) throw new Error('Mã OTP demo không đúng.');
  const normalizedPhone = phone.replace(/^84/, '0');
  if (!/^0[35789][0-9]{8}$/.test(normalizedPhone)) throw new Error('Số điện thoại không hợp lệ.');
  saveDemoUser({ id: `demo-customer-${normalizedPhone}`, name: 'Khách hàng Demo', phone: normalizedPhone,
    email: 'customer@demo.test', gender: 'male', birthday: '01/01/2000', role: 'CUSTOMER', points: 0 });
}

export function loginDemoStaff(email: string, password: string): void {
  if (!DEMO_AUTH_ENABLED || email.trim().toLowerCase() !== DEMO_STAFF_EMAIL || password !== DEMO_STAFF_PASSWORD) {
    throw new Error('Email hoặc mật khẩu demo không đúng.');
  }
  saveDemoUser({ id: 'demo-technician', name: 'Kỹ thuật viên Demo', phone: '0900000000',
    email: DEMO_STAFF_EMAIL, gender: 'male', birthday: '01/01/2000', role: 'TECHNICIAN', points: 0 });
}
