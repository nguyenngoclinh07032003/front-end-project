export interface NotificationItem {
  notification_id: number;
  type: string;
  title: string;
  body: string;
  icon: string; // emoji e.g. "📅", "🔐", "⚠️"
  request_id: number | null;
  is_read: boolean;
  created_at: string;
  read_at: string | null;
}

export interface NotificationsListResponse {
  items: NotificationItem[];
  unread_count: number;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ReadNotificationResponse {
  notification_id: number;
  is_read: boolean;
  unread_count: number;
}

export interface ReadAllNotificationsResponse {
  updated: number;
  unread_count: 0;
}

export interface RealtimeNotificationEvent {
  notification_id?: number;
  type: string;
  title: string;
  body: string;
  icon: string;
  request_id?: number | null;
  created_at?: string;
  is_read?: boolean;
}
