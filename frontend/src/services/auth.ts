// DEMO AUTH: Thay các hàm trung gian bằng lời gọi API và xử lý phiên thật, sau đó xóa demoAuth.ts.
import { getDemoUser, saveDemoUser, clearDemoUser } from './demoAuth';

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

export function getStoredUser(): UserProfile | null {
  return getDemoUser();
}

export function setStoredUser(user: UserProfile): void {
  saveDemoUser(user);
}

export function logoutUser(): void {
  clearDemoUser();
}
