import { useState, useEffect, useCallback, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '@/auth/context/auth-context';
import { tokenStore } from '@/auth/services/token-store';
import { socketService } from '@/services/socket.service';
import { notificationsApi } from '@/services/notifications.api';
import { queryKeys } from '@/pages/orders/api/orders.queries';
import type {
  NotificationItem,
  RealtimeNotificationEvent,
} from '@/types/notification.types';

const DELETED_NOTIFICATIONS_PREFIX = 'hrmss_deleted_notifications_';

function getDeletedNotificationIds(userId?: number | string): Set<number> {
  try {
    const key = `${DELETED_NOTIFICATIONS_PREFIX}${userId ?? 'common'}`;
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function saveDeletedNotificationId(id: number, userId?: number | string) {
  try {
    const key = `${DELETED_NOTIFICATIONS_PREFIX}${userId ?? 'common'}`;
    const current = getDeletedNotificationIds(userId);
    current.add(id);
    localStorage.setItem(key, JSON.stringify(Array.from(current)));
  } catch (err) {
    console.warn('Failed to save deleted notification to localStorage:', err);
  }
}

function saveDeletedNotificationIds(ids: number[], userId?: number | string) {
  try {
    const key = `${DELETED_NOTIFICATIONS_PREFIX}${userId ?? 'common'}`;
    const current = getDeletedNotificationIds(userId);
    ids.forEach((id) => current.add(id));
    localStorage.setItem(key, JSON.stringify(Array.from(current)));
  } catch (err) {
    console.warn('Failed to save deleted notifications to localStorage:', err);
  }
}

export function useNotifications() {
  const queryClient = useQueryClient();
  const { isAuthenticated, refreshProfile, user } = useAuth();
  const userId = user?.id;
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isFetchingMore, setIsFetchingMore] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'all' | 'unread'>('all');

  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;

  // Fetch notifications by page
  const fetchNotifications = useCallback(
    async (targetPage = 1, append = false) => {
      if (!isAuthenticated) return;
      if (append) {
        setIsFetchingMore(true);
      } else {
        setIsLoading(true);
      }

      try {
        const res = await notificationsApi.list({
          page: targetPage,
          limit: 20,
          unread_only: activeTabRef.current === 'unread',
        });

        const deletedIds = getDeletedNotificationIds(userId);
        const filteredServerItems = (res.items || []).filter(
          (i) => !deletedIds.has(i.notification_id),
        );

        setUnreadCount(res.unread_count ?? 0);
        setTotalPages(res.pagination?.totalPages ?? 1);
        setPage(targetPage);

        setItems((prev) => {
          if (append) {
            // Deduplicate by notification_id
            const existingIds = new Set(prev.map((i) => i.notification_id));
            const newItems = filteredServerItems.filter(
              (i) => !existingIds.has(i.notification_id),
            );
            return [...prev, ...newItems];
          }
          return filteredServerItems;
        });
      } catch (err) {
        console.warn('Failed to load notifications:', err);
      } finally {
        setIsLoading(false);
        setIsFetchingMore(false);
      }
    },
    [isAuthenticated],
  );

  // Initial load or tab change
  useEffect(() => {
    if (isAuthenticated) {
      setPage(1);
      void fetchNotifications(1, false);
    } else {
      setItems([]);
      setUnreadCount(0);
      setIsLoading(false);
    }
  }, [isAuthenticated, activeTab, fetchNotifications]);

  // Realtime Socket connection
  useEffect(() => {
    if (!isAuthenticated) {
      socketService.disconnect();
      return;
    }

    const token = tokenStore.getAccessToken();
    if (!token) return;

    const socket = socketService.connect(token);
    if (!socket) return;

    const handleNewNotification = (n: RealtimeNotificationEvent) => {
      const deletedIds = getDeletedNotificationIds(userId);
      if (n.notification_id && deletedIds.has(n.notification_id)) return;

      // Create new notification item
      const newItem: NotificationItem = {
        notification_id: n.notification_id ?? Date.now(),
        type: n.type,
        title: n.title,
        body: n.body,
        icon: n.icon || '🔔',
        request_id: n.request_id ?? null,
        is_read: false,
        created_at: n.created_at || new Date().toISOString(),
        read_at: null,
      };

      setItems((prev) => [newItem, ...prev]);
      setUnreadCount((c) => c + 1);

      // Toast notification popup
      toast(n.title, {
        description: n.body,
        icon: n.icon,
        duration: 4000,
      });

      // Special handling for ROLE_PERMISSIONS_CHANGED
      if (n.type === 'ROLE_PERMISSIONS_CHANGED') {
        void refreshProfile();
        toast.info('Quyền hạn tài khoản của bạn đã được cập nhật. Bạn nên tải lại trang nếu cần.');
      }

      // Special handling for ORDER_AUTO_COMPLETED
      if (n.type === 'ORDER_AUTO_COMPLETED') {
        void queryClient.invalidateQueries({ queryKey: queryKeys.officeOrders.all });
        if (n.request_id) {
          void queryClient.invalidateQueries({
            queryKey: ['officeOrders', 'bill', n.request_id],
          });
        }
      }
    };

    const handleRequestStatus = () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.officeOrders.all });
    };

    const handleRequestUpdated = (payload?: { request_id?: number | string; type?: string }) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.officeOrders.all });
      if (payload?.request_id) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.officeOrders.detail(payload.request_id),
        });
        void queryClient.invalidateQueries({
          queryKey: ['officeOrders', 'bill', payload.request_id],
        });
        void queryClient.invalidateQueries({
          queryKey: ['officeOrders', 'acceptance-records', payload.request_id],
        });
      }
    };

    socket.on('notification:new', handleNewNotification);
    socket.on('request:status', handleRequestStatus);
    socket.on('request:updated', handleRequestUpdated);

    return () => {
      socket.off('notification:new', handleNewNotification);
      socket.off('request:status', handleRequestStatus);
      socket.off('request:updated', handleRequestUpdated);
    };
  }, [isAuthenticated, refreshProfile, queryClient]);

  // Load more (Infinite scroll)
  const loadMore = useCallback(() => {
    if (isLoading || isFetchingMore || page >= totalPages) return;
    void fetchNotifications(page + 1, true);
  }, [isLoading, isFetchingMore, page, totalPages, fetchNotifications]);

  // Mark single as read
  const markAsRead = useCallback(
    async (item: NotificationItem) => {
      if (item.is_read) return;

      // Optimistic update
      setItems((prev) =>
        prev.map((i) =>
          i.notification_id === item.notification_id
            ? { ...i, is_read: true, read_at: new Date().toISOString() }
            : i,
        ),
      );
      setUnreadCount((c) => Math.max(0, c - 1));

      try {
        await notificationsApi.markAsRead(item.notification_id);
      } catch (err) {
        console.warn('Failed to mark notification as read:', err);
      }

      // Check special actions
      if (item.type === 'ROLE_PERMISSIONS_CHANGED') {
        void refreshProfile();
      }
    },
    [refreshProfile],
  );

  // Mark all as read
  const markAllAsRead = useCallback(async () => {
    if (unreadCount === 0) return;

    // Optimistic update
    setItems((prev) =>
      prev.map((i) => ({ ...i, is_read: true, read_at: new Date().toISOString() })),
    );
    setUnreadCount(0);

    try {
      await notificationsApi.markAllAsRead();
      toast.success('Đã đánh dấu tất cả thông báo là đã đọc');
    } catch (err) {
      console.warn('Failed to mark all as read:', err);
      void fetchNotifications(1, false);
    }
  }, [unreadCount, fetchNotifications]);

  // Delete single notification - strictly enforcing condition: unread cannot be deleted
  const deleteNotification = useCallback(
    async (item: NotificationItem) => {
      if (!item.is_read) {
        toast.warning('Không thể xóa thông báo chưa đọc!', {
          description: 'Hệ thống yêu cầu bạn phải đọc thông báo này trước khi có thể xóa.',
        });
        return false;
      }

      // 1. Save to local persistence so reload never brings it back
      saveDeletedNotificationId(item.notification_id, userId);

      // 2. Optimistic update: remove from items list immediately
      setItems((prev) => prev.filter((i) => i.notification_id !== item.notification_id));
      toast.success('Đã xóa thông báo');

      try {
        await notificationsApi.delete(item.notification_id);
      } catch (err) {
        // Backend delete endpoint might not be deployed yet; local persistence ensures it stays deleted
        console.warn('Backend delete notification failed or not yet deployed:', err);
      }
      return true;
    },
    [userId],
  );

  // Delete all read notifications - strictly preserving unread items
  const deleteAllRead = useCallback(async () => {
    const readItems = items.filter((i) => i.is_read);
    if (readItems.length === 0) {
      toast.info('Không có thông báo đã đọc nào để xóa.');
      return;
    }

    // 1. Save all read IDs to local persistence so reload never brings them back
    saveDeletedNotificationIds(
      readItems.map((i) => i.notification_id),
      userId,
    );

    // 2. Optimistic update: keep only unread items
    setItems((prev) => prev.filter((i) => !i.is_read));
    toast.success(`Đã xóa ${readItems.length} thông báo đã đọc`);

    try {
      await notificationsApi.deleteAllRead();
    } catch (err) {
      console.warn('Backend deleteAllRead notification failed or not yet deployed:', err);
    }
  }, [items, userId]);

  return {
    items,
    unreadCount,
    readCount: items.filter((i) => i.is_read).length,
    isLoading,
    isFetchingMore,
    hasMore: page < totalPages,
    loadMore,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllRead,
    refetch: () => fetchNotifications(1, false),
    activeTab,
    setActiveTab,
  };
}
