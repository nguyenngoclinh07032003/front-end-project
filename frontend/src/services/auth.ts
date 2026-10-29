export interface UserProfile {
  id?: string;
  name: string;
  phone: string;
  email: string;
  gender: 'male' | 'female';
  birthday: string;
  role?: string;
  points?: number;
  companyName?: string;
}

const AUTH_STORAGE_KEY = 'hrmss_user_profile';

const DEFAULT_USER: UserProfile = {
  name: 'Cn Công Ty Tnhh Tm Acs Việt Nam Tại Hà Nội',
  phone: '0986003022',
  email: 'khachhang.acs@gmail.com',
  gender: 'male',
  birthday: '08/10/1982',
  points: 0,
  companyName: 'Cn Công Ty Tnhh Tm Acs Việt Nam Tại Hà Nội',
  role: 'CUSTOMER',
};

export function getStoredUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

export function setStoredUser(user: UserProfile): void {
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    window.dispatchEvent(new Event('hrmss_auth_change'));
  } catch (err) {
    console.error('Failed to save user', err);
  }
}

export function loginUserWithPhone(phone: string): UserProfile {
  const existing = getStoredUser();
  const user: UserProfile = existing
    ? { ...existing, phone }
    : { ...DEFAULT_USER, phone };
  setStoredUser(user);
  return user;
}

export function logoutUser(): void {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  window.dispatchEvent(new Event('hrmss_auth_change'));
}

