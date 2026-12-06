import { useState } from 'react';
import { parseApiError } from '@/lib/api-error';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Trash2,
  AlertTriangle,
  Loader2,
  PowerOff,
  AlertCircle,
} from 'lucide-react';
import { UserListItem } from '../types';
import { useDeleteUser, useUpdateUserStatus } from '../api';

interface Props {
  user: UserListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  isSelf?: boolean;
}

export function UserDeleteDialog({
  user,
  open,
  onOpenChange,
  onSuccess,
  isSelf,
}: Props) {
  const [confirmUsername, setConfirmUsername] = useState('');
  const deleteMutation = useDeleteUser();
  const deactivateMutation = useUpdateUserStatus();
  const isDeleting = deleteMutation.isPending;
  const isDeactivating = deactivateMutation.isPending;
  const [hasDataError, setHasDataError] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState('');

  const handleClose = (newOpen: boolean) => {
    if (!newOpen) {
      setConfirmUsername('');
      setHasDataError(null);
      setGeneralError('');
    }
    onOpenChange(newOpen);
  };

  const handleDelete = async () => {
    if (!user) return;
    if (isSelf) {
      toast.error('Bạn không thể tự xóa tài khoản của chính mình.');
      return;
    }

    if (confirmUsername.trim() !== user.username) {
      toast.error('Tên đăng nhập xác nhận không khớp.');
      return;
    }

    setHasDataError(null);
    setGeneralError('');

    try {
      await deleteMutation.mutateAsync(user.id);
      toast.success(`Đã xóa vĩnh viễn tài khoản ${user.username}!`);
      onSuccess?.();
      handleClose(false);
    } catch (e) {
      const error = parseApiError(
        e,
        'Tài khoản đã phát sinh dữ liệu vận hành liên quan nên không thể xóa.',
      );

      if (error.code === 'USER_HAS_DATA' || error.status === 422) {
        setHasDataError(error.message);
      } else {
        setGeneralError(error.message);
      }
    }
  };

  // Immediate fallback deactivation action when USER_HAS_DATA occurs
  const handleDeactivateInstead = async () => {
    if (!user) return;

    try {
      await deactivateMutation.mutateAsync({
        id: user.id,
        dto: { isActive: false },
      });
      toast.success(
        `Đã khóa tài khoản ${user.username} thành công. Toàn bộ phiên đăng nhập đang hoạt động đã được thu hồi.`,
      );
      onSuccess?.();
      handleClose(false);
    } catch (e) {
      toast.error(parseApiError(e, 'Không thể khóa tài khoản.').message);
    }
  };

  if (!user) return null;

  const isConfirmed = confirmUsername.trim() === user.username;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <Trash2 className="size-5" />
            Xóa tài khoản nhân viên
          </DialogTitle>
          <DialogDescription>
            Xóa vĩnh viễn tài khoản của{' '}
            <strong className="text-foreground">{user.fullName}</strong> ({user.username}).
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4 py-2">
          {hasDataError ? (
            /* 422 USER_HAS_DATA Resolution Panel */
            <div className="p-4 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-950 dark:text-amber-200 text-xs flex flex-col gap-3">
              <div className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300 text-sm">
                <AlertTriangle className="size-5 shrink-0 text-amber-600" />
                Không thể xóa: Tài khoản đã có dữ liệu vận hành
              </div>
              <p className="leading-relaxed">
                {hasDataError}
              </p>
              <p className="text-muted-foreground leading-relaxed">
                Nhân viên này đã phát sinh dữ liệu trong hệ thống (chấm công, đơn dịch vụ, phê duyệt hoặc hồ sơ liên quan). Việc xóa vĩnh viễn sẽ làm mất tính toàn vẹn dữ liệu và lịch sử kiểm toán.
              </p>
              <div className="p-3 rounded-lg bg-background/80 border border-border flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col">
                  <span className="font-semibold text-foreground">
                    Giải pháp khuyến nghị:
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Khóa quyền đăng nhập để chặn truy cập mà vẫn giữ nguyên lịch sử dữ liệu.
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={handleDeactivateInstead}
                  disabled={isDeactivating}
                  className="gap-1.5 h-8 text-xs shrink-0"
                >
                  {isDeactivating && <Loader2 className="size-3.5 animate-spin" />}
                  <PowerOff className="size-3.5" />
                  Khóa tài khoản ngay
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* Deactivation recommendation advice */}
              <div className="p-3.5 rounded-xl bg-muted/40 border border-border text-xs text-muted-foreground flex flex-col gap-2">
                <div className="flex items-center gap-2 font-medium text-foreground">
                  <AlertCircle className="size-4 text-amber-500 shrink-0" />
                  Lưu ý quản trị:
                </div>
                <p className="leading-relaxed">
                  Hệ thống chỉ cho phép xóa vĩnh viễn tài khoản <strong>chưa từng phát sinh dữ liệu vận hành</strong> (tài khoản thử nghiệm hoặc tạo nhầm). Nếu nhân viên đã có lịch sử hoạt động, vui lòng dùng chức năng <strong>Khóa tài khoản</strong> để bảo toàn lịch sử đối soát.
                </p>
              </div>

              {/* Confirmation Input */}
              <div className="flex flex-col gap-2 p-3.5 rounded-xl bg-destructive/10 border border-destructive/20 text-xs">
                <span className="text-destructive font-semibold">
                  Để xác nhận xóa vĩnh viễn, vui lòng nhập chính xác tên đăng nhập:
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-sm bg-background px-2 py-1 rounded border select-all text-foreground">
                    {user.username}
                  </span>
                </div>
                <Input
                  value={confirmUsername}
                  onChange={(e) => setConfirmUsername(e.target.value)}
                  placeholder={`Nhập "${user.username}" để xác nhận`}
                  className="font-mono text-xs h-9 bg-background"
                  disabled={isDeleting}
                  autoFocus
                />
              </div>

              {generalError && (
                <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-xs text-destructive">
                  {generalError}
                </div>
              )}
            </>
          )}
        </DialogBody>

        <DialogFooter className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => handleClose(false)}
            disabled={isDeleting || isDeactivating}
          >
            {hasDataError ? 'Đóng' : 'Hủy'}
          </Button>
          {!hasDataError && (
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={isDeleting || !isConfirmed || isSelf}
              className="gap-1.5"
            >
              {isDeleting && <Loader2 className="size-4 animate-spin" />}
              Xóa vĩnh viễn
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
