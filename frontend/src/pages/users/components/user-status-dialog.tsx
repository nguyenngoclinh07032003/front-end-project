import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useUpdateUserStatus } from '../api';
import type { UserListItem } from '../types';

interface Props {
  user: UserListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  isSelf?: boolean;
}
export function UserStatusDialog({
  user,
  open,
  onOpenChange,
  onSuccess,
  isSelf,
}: Props) {
  const mutation = useUpdateUserStatus();
  const [error, setError] = useState('');
  useEffect(() => {
    if (open) setError('');
  }, [open, user?.id]);
  if (!user) return null;
  const locking = user.isActive;
  async function confirm() {
    if (!user || isSelf || mutation.isPending) return;
    setError('');
    try {
      await mutation.mutateAsync({
        id: user.id,
        dto: { isActive: !user.isActive },
      });
      toast.success(locking ? 'Đã khóa tài khoản.' : 'Đã mở khóa tài khoản.');
      onSuccess?.();
      onOpenChange(false);
    } catch (err) {
      setError(
        parseApiError(err, 'Không thể cập nhật trạng thái tài khoản.').message,
      );
    }
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!mutation.isPending) onOpenChange(next);
      }}
    >
      <DialogContent showCloseButton={!mutation.isPending}>
        <DialogHeader>
          <DialogTitle>
            {locking ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
          </DialogTitle>
          <DialogDescription>
            Bạn có muốn {locking ? 'khóa' : 'mở khóa'} tài khoản{' '}
            {user.fullName || user.username} (@{user.username})?
            {locking
              ? ' Tài khoản sẽ bị chặn đăng nhập.'
              : ' Thao tác này sẽ cho phép tài khoản đăng nhập trở lại.'}
          </DialogDescription>
        </DialogHeader>
        {isSelf && (
          <p role="alert" className="text-sm text-destructive">
            Không thể thay đổi trạng thái tài khoản đang đăng nhập.
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button
            variant="outline"
            disabled={mutation.isPending}
            onClick={() => onOpenChange(false)}
          >
            Hủy
          </Button>
          <Button
            variant={locking ? 'destructive' : 'primary'}
            disabled={mutation.isPending || isSelf}
            onClick={confirm}
            className="gap-1.5"
          >
            {mutation.isPending && <Loader2 className="size-4 animate-spin" />}
            {locking ? 'Xác nhận & Khóa tài khoản' : 'Xác nhận & Mở khóa tài khoản'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
