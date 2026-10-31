import { useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import {
  ChevronLeft,
  ChevronRight,
  Laptop,
  Loader2,
  LogOut,
  Shield,
} from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import {
  useDeleteSession,
  useLogoutAllSessions,
  useSessions,
} from '../api';
import { SessionListItem } from './session-list-item';

interface SessionsCardProps {
  className?: string;
}

const SESSIONS_PER_PAGE = 3;

export function SessionsCard({ className }: SessionsCardProps) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [logoutAllDialogOpen, setLogoutAllDialogOpen] = useState(false);
  const [isLoggingOutAll, setIsLoggingOutAll] = useState(false);

  // Sorted by lastUsedAt descending (see useSessions select)
  const { data: sessionData = [], isLoading: isLoadingSessions } = useSessions();
  const { mutateAsync: deleteSession } = useDeleteSession();
  const { mutateAsync: logoutAllSessions } = useLogoutAllSessions();
  // Rows hidden immediately after revoke, before the refetch lands
  const [revokedIds, setRevokedIds] = useState<string[]>([]);
  const sessions = sessionData.filter((s) => !revokedIds.includes(s.sessionId));
  const [currentPage, setCurrentPage] = useState(1);

  const handleRevokeSingle = async (sessionId: string) => {
    try {
      await deleteSession(sessionId);
      toast.success('Đã đăng xuất thiết bị thành công.');
      // Remove row immediately (mutation refetches the list)
      setRevokedIds((prev) => [...prev, sessionId]);
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 404) {
        // Session expired or not yours -> remove row (mutation reloads the list)
        setRevokedIds((prev) => [...prev, sessionId]);
      } else if (status === 403) {
        toast.error('Không thể đăng xuất phiên làm việc hiện tại.');
      } else {
        toast.error('Không thể đăng xuất thiết bị. Vui lòng thử lại.');
      }
    }
  };

  const handleLogoutAll = async () => {
    setIsLoggingOutAll(true);
    try {
      await logoutAllSessions();
      toast.success('Đã đăng xuất tất cả các thiết bị.');
      setLogoutAllDialogOpen(false);
      // Revokes all sessions including current. Redirect to login.
      await logout();
      navigate('/auth/login', { replace: true });
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message || 'Có lỗi xảy ra khi đăng xuất tất cả.',
      );
      setIsLoggingOutAll(false);
    }
  };

  // Pagination calculation
  const totalPages = Math.ceil(sessions.length / SESSIONS_PER_PAGE) || 1;
  const currentSessions = sessions.slice(
    (currentPage - 1) * SESSIONS_PER_PAGE,
    currentPage * SESSIONS_PER_PAGE,
  );

  return (
    <>
      <Card className={cn('border border-border shadow-xs flex flex-col', className)}>
        <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-border/60">
          <div className="flex items-center gap-2">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Laptop className="size-4 text-primary" />
              Thiết bị đang đăng nhập
            </CardTitle>
            {sessions.length > 0 && (
              <Badge variant="outline" className="text-[11px] text-muted-foreground px-1.5 py-0">
                {sessions.length}
              </Badge>
            )}
          </div>

          {sessions.length > 1 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLogoutAllDialogOpen(true)}
              className="text-xs text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30 shrink-0 gap-1.5 cursor-pointer h-8"
            >
              <LogOut className="size-3.5" />
              Đăng xuất tất cả
            </Button>
          )}
        </CardHeader>

        <CardContent className="pt-4 flex-1 flex flex-col justify-between space-y-3">
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
              Danh sách các phiên và thiết bị đang đăng nhập vào tài khoản của bạn.
            </p>

            {isLoadingSessions ? (
              <div className="py-6 flex items-center justify-center text-muted-foreground">
                <Loader2 className="size-5 animate-spin mr-2" />
                <span className="text-xs">Đang tải danh sách thiết bị...</span>
              </div>
            ) : sessions.length === 0 ? (
              <p className="text-xs text-muted-foreground py-3 text-center">
                Không tìm thấy phiên đăng nhập nào.
              </p>
            ) : (
              <ScrollArea className="max-h-[220px] pr-1.5">
                <div className="divide-y divide-border/40 rounded-lg border border-border/60 p-2 bg-muted/20">
                  {currentSessions.map((session) => (
                    <SessionListItem
                      key={session.sessionId}
                      session={session}
                      onRevoke={handleRevokeSingle}
                    />
                  ))}
                </div>
              </ScrollArea>
            )}

            {/* Pagination Controls when sessions exceed SESSIONS_PER_PAGE */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2 px-1 text-xs text-muted-foreground">
                <span>
                  Trang {currentPage} / {totalPages} ({sessions.length} phiên)
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="h-7 w-7 p-0"
                  >
                    <ChevronLeft className="size-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="h-7 w-7 p-0"
                  >
                    <ChevronRight className="size-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Card Footer Note */}
          <div className="pt-2 border-t border-border/40 flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <Shield className="size-3 text-primary" />
              Tự động gia hạn phiên khi còn sử dụng.
            </span>
            <span>{sessions.length} thiết bị hoạt động</span>
          </div>
        </CardContent>
      </Card>

      {/* Logout All Confirm Dialog */}
      <AlertDialog
        open={logoutAllDialogOpen}
        onOpenChange={setLogoutAllDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <LogOut className="size-5" />
              Đăng xuất khỏi tất cả các thiết bị?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm">
              Thao tác này sẽ chấm dứt mọi phiên làm việc trên các thiết bị và trình duyệt khác, <strong>bao gồm cả phiên hiện tại này</strong>. Bạn sẽ phải đăng nhập lại để tiếp tục sử dụng.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isLoggingOutAll}>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleLogoutAll}
              disabled={isLoggingOutAll}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isLoggingOutAll && (
                <Loader2 className="size-4 animate-spin mr-2" />
              )}
              Đăng xuất tất cả
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
