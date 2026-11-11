import { useAuth } from '@/auth/context/auth-context';
import { Loader2 } from 'lucide-react';
import type { AccountListItem } from '@/schemas/resource.schemas';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { queryKeys } from '@/lib/query-keys';
import { usePermission } from '@/hooks/use-permission';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { adminCustomersApi } from '../admin-customers.api';
import { customerStatusTarget } from '../customer-status';

export function CustomerStatusDialog({
  account,
  status,
  onClose,
  onSuccess,
}: {
  account: AccountListItem;
  status: 'LOCKED' | 'ACTIVE';
  onClose: () => void;
  onSuccess: () => void;
}) {
  const { user, isAdmin, hasRole } = useAuth();
  const { canLockUser, canUnlockOrEditUser } = usePermission();
  const client = useQueryClient();
  const mutation = useMutation({
    mutationFn: () => {
      const target = customerStatusTarget(account, {
        currentUserId: user?.id,
        isAdmin,
        isManager: hasRole('MANAGER'),
        canLock: canLockUser,
        canUnlock: canUnlockOrEditUser,
      });
      if (target !== status)
        throw Error(
          'Bạn không có quyền thực hiện thao tác này hoặc trạng thái tài khoản đã thay đổi.',
        );
      return adminCustomersApi.updateStatus(account.user_id, status);
    },
    retry: false,
    meta: { handleErrorLocally: true },
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.customers.all }),
        client.invalidateQueries({ queryKey: queryKeys.accounts.all }),
        client.invalidateQueries({ queryKey: queryKeys.users.all }),
      ]);
      toast.success(
        status === 'LOCKED'
          ? 'Đã khóa tài khoản khách hàng.'
          : 'Đã mở khóa tài khoản khách hàng.',
      );
      onSuccess();
      onClose();
    },
  });
  const locking = status === 'LOCKED';
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) onClose();
      }}
    >
      <DialogContent showCloseButton={!mutation.isPending}>
        <DialogHeader>
          <DialogTitle>
            {locking ? 'Khóa' : 'Mở khóa'} tài khoản khách hàng
          </DialogTitle>
          <DialogDescription>
            Xác nhận {locking ? 'khóa' : 'mở khóa'} tài khoản “
            {account.full_name || account.username}” (@{account.username})?{' '}
            {locking
              ? 'Tài khoản sẽ mất quyền đăng nhập và các phiên hiện tại bị thu hồi. Hồ sơ và lịch sử đơn hàng vẫn được giữ.'
              : 'Tài khoản sẽ được phép đăng nhập trở lại.'}
          </DialogDescription>
        </DialogHeader>
        {mutation.error && (
          <p role="alert" className="mb-4 text-sm text-destructive">
            {parseApiError(mutation.error).message}
          </p>
        )}
        <DialogFooter>
          <Button
            variant="outline"
            disabled={mutation.isPending}
            onClick={onClose}
          >
            Hủy
          </Button>
          <Button
            variant={locking ? 'destructive' : 'primary'}
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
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
