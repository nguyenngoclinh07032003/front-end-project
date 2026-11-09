import { useState, type FormEvent } from 'react';
import { useAuth } from '@/auth/context/auth-context';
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
import { Input } from '@/components/ui/input';
import { adminCustomersApi } from '../admin-customers.api';
import { canDeleteCustomer, customerStatusTarget } from '../customer-status';

export function CustomerDeleteDialog({
  account,
  onClose,
  onSuccess,
  onRequestLock,
}: {
  account: AccountListItem;
  onClose: () => void;
  onSuccess: () => void;
  onRequestLock: () => void;
}) {
  const { user, isAdmin, hasRole } = useAuth();
  const { canDeleteAccount, canLockUser, canUnlockOrEditUser } =
    usePermission();
  const client = useQueryClient();
  const [confirmation, setConfirmation] = useState('');
  const allowed = canDeleteCustomer(account, {
    currentUserId: user?.id,
    isAdmin,
    canDelete: canDeleteAccount,
  });
  const canLock =
    customerStatusTarget(account, {
      currentUserId: user?.id,
      isAdmin,
      isManager: hasRole('MANAGER'),
      canLock: canLockUser,
      canUnlock: canUnlockOrEditUser,
    }) === 'LOCKED';
  const mutation = useMutation({
    mutationFn: () => {
      if (!allowed || confirmation !== account.username)
        throw Error(
          'Bạn chưa có quyền xóa hoặc tên đăng nhập xác nhận chưa khớp.',
        );
      return adminCustomersApi.remove(account.user_id);
    },
    retry: false,
    meta: { handleErrorLocally: true },
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.customers.all }),
        client.invalidateQueries({ queryKey: queryKeys.accounts.all }),
        client.invalidateQueries({ queryKey: queryKeys.users.all }),
        client.invalidateQueries({ queryKey: queryKeys.roles.all }),
      ]);
      toast.success('Đã xóa vĩnh viễn tài khoản khách hàng.');
      onSuccess();
      onClose();
    },
  });
  const error = mutation.error ? parseApiError(mutation.error) : null;
  const inUse = error?.code === 'ACCOUNT_IN_USE';
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      allowed &&
      confirmation === account.username &&
      !mutation.isPending &&
      !inUse
    )
      mutation.mutate();
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) onClose();
      }}
    >
      <DialogContent showCloseButton={!mutation.isPending}>
        <DialogHeader>
          <DialogTitle>Xóa vĩnh viễn tài khoản khách hàng</DialogTitle>
          <DialogDescription>
            Tài khoản “{account.full_name || account.username}” (@
            {account.username}) và hồ sơ sẽ bị xóa vĩnh viễn, không thể hoàn
            tác. Nếu còn dữ liệu liên quan, hệ thống sẽ từ chối xóa.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <label
            className="block space-y-2 text-sm"
            htmlFor="delete-customer-username"
          >
            <span>
              Nhập chính xác{' '}
              <strong className="select-all font-mono">
                {account.username}
              </strong>{' '}
              để xác nhận:
            </span>
            <Input
              id="delete-customer-username"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="off"
              disabled={mutation.isPending || inUse}
            />
          </label>
          {!allowed && (
            <p role="alert" className="text-sm text-destructive">
              Bạn không có quyền xóa tài khoản này.
            </p>
          )}
          {error && (
            <div role="alert" className="space-y-3 text-sm text-destructive">
              <p>
                {inUse
                  ? 'Không thể xóa vì tài khoản còn dữ liệu liên quan. Bạn có thể khóa tài khoản để chặn đăng nhập và giữ lại lịch sử.'
                  : error.message}
              </p>
              {inUse && canLock && (
                <Button type="button" variant="outline" onClick={onRequestLock}>
                  Chuyển sang khóa tài khoản
                </Button>
              )}
            </div>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={mutation.isPending}
              onClick={onClose}
            >
              {inUse ? 'Đóng' : 'Hủy'}
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={
                !allowed ||
                confirmation !== account.username ||
                mutation.isPending ||
                inUse
              }
            >
              {mutation.isPending ? 'Đang xóa…' : 'Xóa vĩnh viễn'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
