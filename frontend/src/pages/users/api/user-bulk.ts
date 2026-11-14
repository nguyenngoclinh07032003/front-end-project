import type { UpdateUserStatusDto, UserListItem } from '../types';

export async function updateUserStatuses(
  items: UserListItem[],
  active: boolean,
  currentUserId: number | string | undefined,
  update: (id: number | string, dto: UpdateUserStatusDto) => Promise<unknown>,
  onProgress: (done: number) => void = () => {},
) {
  const success: string[] = [];
  const failed: { user: UserListItem; error: unknown }[] = [];
  for (const user of items) {
    try {
      if (currentUserId == null || String(user.id) === String(currentUserId))
        throw new Error(
          'Không thể thay đổi trạng thái tài khoản đang đăng nhập.',
        );
      await update(user.id, { isActive: active });
      success.push(String(user.id));
    } catch (error) {
      failed.push({ user, error });
    }
    onProgress(success.length + failed.length);
  }
  return { success, failed };
}
