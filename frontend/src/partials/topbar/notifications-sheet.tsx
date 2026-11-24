import { ReactNode, useState, useRef, UIEvent } from 'react';
import { Bell, BellOff, CheckCheck, Loader2, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useNotifications } from '@/hooks/use-notifications';
import type { NotificationItem } from '@/types/notification.types';

function formatRelativeTime(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;

    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffSec < 60) return 'Vừa xong';
    if (diffMin < 60) return `${diffMin} phút trước`;
    if (diffHour < 24) return `${diffHour} giờ trước`;
    if (diffDay === 1) return 'Hôm qua';
    if (diffDay < 7) return `${diffDay} ngày trước`;

    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(d);
  } catch {
    return dateStr;
  }
}

interface NotificationRowProps {
  item: NotificationItem;
  onClick: (item: NotificationItem) => void;
  onDelete: (item: NotificationItem) => void;
}

function NotificationRow({ item, onClick, onDelete }: NotificationRowProps) {
  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(item);
  };

  return (
    <div
      onClick={() => onClick(item)}
      className={`group relative flex items-start gap-3 px-4 py-3.5 transition-colors cursor-pointer border-b border-border/50 ${
        item.is_read
          ? 'bg-transparent hover:bg-muted/40'
          : 'bg-primary/[0.04] dark:bg-primary/[0.08] hover:bg-primary/[0.08]'
      }`}
    >
      {/* Icon (Emoji or fallback) */}
      <div className="size-9 rounded-full bg-muted/80 flex items-center justify-center shrink-0 text-lg border border-border/40 select-none">
        {item.icon || '🔔'}
      </div>

      {/* Content */}
      <div className="flex flex-col gap-1 grow min-w-0 pr-8">
        <div className="flex items-start justify-between gap-2">
          <p
            className={`text-xs leading-snug line-clamp-2 ${
              item.is_read ? 'text-foreground/80 font-medium' : 'text-foreground font-semibold'
            }`}
          >
            {item.title}
          </p>
          {!item.is_read && (
            <span className="size-2 rounded-full bg-primary shrink-0 mt-1" title="Chưa đọc" />
          )}
        </div>

        {item.body && (
          <p className="text-2xs text-muted-foreground leading-relaxed line-clamp-3">
            {item.body}
          </p>
        )}

        <div className="flex items-center gap-2 text-3xs text-muted-foreground/80 mt-0.5 font-mono">
          <span>{formatRelativeTime(item.created_at)}</span>
          {item.is_read ? (
            <span className="text-[10px] text-muted-foreground/60">• Đã đọc</span>
          ) : (
            <span className="text-[10px] text-primary font-medium">• Chưa đọc</span>
          )}
        </div>
      </div>

      {/* Action Delete Button */}
      <div className="absolute right-3 top-3.5 flex items-center">
        {item.is_read ? (
          <button
            type="button"
            onClick={handleDelete}
            title="Xóa thông báo này"
            className="size-7 rounded-md flex items-center justify-center text-muted-foreground/60 hover:text-destructive hover:bg-destructive/10 transition-colors"
          >
            <Trash2 className="size-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleDelete}
            title="Không thể xóa: Bạn phải đọc thông báo này trước"
            className="size-7 rounded-md flex items-center justify-center text-muted-foreground/25 hover:text-amber-600 hover:bg-amber-500/10 transition-colors cursor-not-allowed"
          >
            <Trash2 className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

export function NotificationsSheet({ trigger }: { trigger?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const {
    items,
    unreadCount,
    readCount,
    isLoading,
    isFetchingMore,
    hasMore,
    loadMore,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllRead,
    activeTab,
    setActiveTab,
  } = useNotifications();

  const scrollRef = useRef<HTMLDivElement>(null);

  const handleScroll = (e: UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    if (target.scrollHeight - target.scrollTop - target.clientHeight < 40) {
      if (hasMore && !isFetchingMore && !isLoading) {
        loadMore();
      }
    }
  };

  const handleItemClick = (item: NotificationItem) => {
    void markAsRead(item);

    // Navigation if notification is linked to a service request
    if (item.request_id) {
      setOpen(false);
      navigate(`/admin/orders?search=${item.request_id}`);
    } else if (item.type.startsWith('SHIFT_')) {
      setOpen(false);
      navigate('/attendance?tab=shifts');
    } else if (item.type.startsWith('ATTENDANCE_')) {
      setOpen(false);
      navigate('/attendance');
    } else if (item.type === 'VIOLATION_RECORDED') {
      setOpen(false);
      navigate('/attendance?tab=violations');
    }
  };

  const badgeText = unreadCount > 99 ? '99+' : unreadCount > 0 ? String(unreadCount) : null;

  const defaultTrigger = (
    <Button
      variant="ghost"
      mode="icon"
      size="icon"
      className="size-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted relative"
      title="Thông báo"
    >
      <Bell className="size-4.5" />
      {badgeText && (
        <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center ring-2 ring-background pointer-events-none">
          {badgeText}
        </span>
      )}
    </Button>
  );

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger || defaultTrigger}</SheetTrigger>
      <SheetContent className="p-0 gap-0 sm:w-[460px] sm:max-w-none inset-5 start-auto h-auto rounded-lg [&_[data-slot=sheet-close]]:top-4.5 [&_[data-slot=sheet-close]]:end-5">
        <SheetHeader className="p-4 border-b border-border flex flex-row items-center justify-between">
          <div>
            <SheetTitle className="text-sm font-semibold flex items-center gap-2">
              Thông báo
              {unreadCount > 0 && (
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                  {unreadCount} chưa đọc
                </span>
              )}
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground mt-0.5">
              Cập nhật quyền hạn, ca làm việc, chấm công và trạng thái vận hành
            </SheetDescription>
          </div>
        </SheetHeader>

        <SheetBody className="grow p-0">
          <Tabs
            value={activeTab}
            onValueChange={(val) => setActiveTab(val as 'all' | 'unread')}
            className="w-full h-full flex flex-col"
          >
            <div className="px-4 pt-2.5 pb-2 border-b border-border/60 flex items-center justify-between gap-2">
              <TabsList className="bg-muted/50 p-0.5 h-8">
                <TabsTrigger value="all" className="text-xs h-7 px-3">
                  Tất cả
                </TabsTrigger>
                <TabsTrigger value="unread" className="text-xs h-7 px-3">
                  Chưa đọc
                  {unreadCount > 0 && (
                    <span className="ms-1 px-1.5 py-0.2 rounded-full text-[10px] bg-primary/20 text-primary font-mono">
                      {unreadCount}
                    </span>
                  )}
                </TabsTrigger>
              </TabsList>

              <div className="flex items-center gap-1">
                {readCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void deleteAllRead()}
                    className="h-7 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10 gap-1 px-2"
                    title="Xóa tất cả các thông báo đã đọc (giữ lại thông báo chưa đọc)"
                  >
                    <Trash2 className="size-3" />
                    Xóa đã đọc
                  </Button>
                )}
                {unreadCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void markAllAsRead()}
                    className="h-7 text-xs text-muted-foreground hover:text-foreground gap-1 px-2"
                    title="Đánh dấu đã đọc tất cả"
                  >
                    <CheckCheck className="size-3.5" />
                    Đọc tất cả
                  </Button>
                )}
              </div>
            </div>

            <TabsContent value={activeTab} className="mt-0 flex-1">
              <ScrollArea
                className="h-[calc(100vh-14rem)]"
                onScrollCapture={handleScroll}
                ref={scrollRef}
              >
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center py-16 gap-2 text-muted-foreground">
                    <Loader2 className="size-5 animate-spin" />
                    <span className="text-xs">Đang tải thông báo...</span>
                  </div>
                ) : items.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 px-4 text-center text-muted-foreground">
                    <BellOff className="size-8 mb-2 opacity-40" />
                    <p className="text-xs font-medium text-foreground/80">Chưa có thông báo</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {activeTab === 'unread'
                        ? 'Bạn đã đọc hết mọi thông báo quan trọng.'
                        : 'Các thông báo mới từ hệ thống sẽ xuất hiện tại đây.'}
                    </p>
                  </div>
                ) : (
                  <div>
                    {items.map((item) => (
                      <NotificationRow
                        key={item.notification_id}
                        item={item}
                        onClick={handleItemClick}
                        onDelete={deleteNotification}
                      />
                    ))}

                    {isFetchingMore && (
                      <div className="flex items-center justify-center py-3 text-xs text-muted-foreground gap-1.5">
                        <Loader2 className="size-3.5 animate-spin" />
                        Đang tải thêm...
                      </div>
                    )}

                    {hasMore && !isFetchingMore && (
                      <div className="p-3 text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={loadMore}
                          className="text-xs h-7 w-full text-muted-foreground hover:text-foreground"
                        >
                          Tải thêm thông báo cũ hơn
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </SheetBody>

        <SheetFooter className="border-t border-border p-3 flex flex-row items-center justify-between gap-2">
          <p className="text-[11px] text-muted-foreground">
            Thông báo chưa đọc được bảo vệ không thể xóa.
          </p>
          <div className="flex items-center gap-2">
            {readCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => void deleteAllRead()}
                className="text-xs h-7 text-destructive border-destructive/30 hover:bg-destructive/10 gap-1"
                title="Xóa tất cả các thông báo đã đọc"
              >
                <Trash2 className="size-3" />
                Xóa đã đọc ({readCount})
              </Button>
            )}
            {unreadCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => void markAllAsRead()}
                className="text-xs h-7"
              >
                Đánh dấu tất cả đã đọc
              </Button>
            )}
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
