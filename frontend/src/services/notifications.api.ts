import { hrmss } from '@/lib/axios.config';
import type {
  NotificationsListResponse,
  ReadNotificationResponse,
  ReadAllNotificationsResponse,
} from '@/types/notification.types';

export const notificationsApi = {
  list: (params: { page?: number; limit?: number; unread_only?: boolean }, signal?: AbortSignal) =>
    hrmss.get<NotificationsListResponse>('/notifications', {
      params: {
        page: params.page ?? 1,
        limit: Math.min(Math.max(params.limit ?? 20, 1), 50),
        unread_only: params.unread_only ?? false,
      },
      signal,
    }),

  markAsRead: (id: number) =>
    hrmss.patch<ReadNotificationResponse>(`/notifications/${id}/read`),

  markAllAsRead: () =>
    hrmss.patch<ReadAllNotificationsResponse>('/notifications/read-all'),

  delete: (id: number) =>
    hrmss.delete<{ success: boolean; notification_id: number }>(`/notifications/${id}`),

  deleteAllRead: () =>
    hrmss.delete<{ success: boolean; deleted_count: number }>('/notifications/read'),
};
