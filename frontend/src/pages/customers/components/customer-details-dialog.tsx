import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList, Lock, Trash2, Unlock } from 'lucide-react';
import { parseApiError } from '@/lib/api-error';
import { queryKeys } from '@/lib/query-keys';
import { usePermission } from '@/hooks/use-permission';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import type { AccountListItem } from '@/schemas/resource.schemas';
import { adminCustomersApi } from '../admin-customers.api';

const dateFormat = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'short',
  timeStyle: 'short',
});
function formatTime(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : dateFormat.format(date);
}

export function CustomerDetailsDialog({
  id,
  onClose,
  onToggleStatus,
  onDeleteAccount,
  canLock,
  canUnlock,
  canDelete,
}: {
  id: string;
  onClose: () => void;
  onToggleStatus?: (account: AccountListItem, status: 'LOCKED' | 'ACTIVE') => void;
  onDeleteAccount?: (account: AccountListItem) => void;
  canLock?: boolean;
  canUnlock?: boolean;
  canDelete?: boolean;
}) {
  const navigate = useNavigate();
  const { canReadCustomers } = usePermission();
  const detail = useQuery({
    queryKey: queryKeys.customers.detail(id),
    queryFn: ({ signal }) => adminCustomersApi.detail(id, signal),
    enabled: canReadCustomers,
    retry: false,
    staleTime: 0,
    meta: { handleErrorLocally: true },
  });
  const profile = detail.data?.profile;
  const account: AccountListItem | undefined = detail.data?.account
    ? {
        ...detail.data.account,
        full_name: profile?.full_name ?? null,
        phone: profile?.phone ?? null,
      }
    : undefined;
  const labels = {
    ACTIVE: 'Hoạt động',
    LOCKED: 'Đã khóa',
    INACTIVE: 'Không hoạt động',
  };
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent side="right" className="w-full sm:max-w-xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Chi tiết khách hàng</SheetTitle>
          <SheetDescription>
            Thông tin tài khoản và hồ sơ mới nhất từ máy chủ. Thời gian hiển thị
            theo giờ Việt Nam.
          </SheetDescription>
        </SheetHeader>
        <SheetBody className="py-4">
          {!canReadCustomers ? (
            <p role="alert" className="text-sm text-destructive">
              Bạn chưa có quyền xem khách hàng.
            </p>
          ) : detail.isPending ? (
            <p
              role="status"
              className="py-6 text-center text-sm text-muted-foreground"
            >
              Đang tải thông tin…
            </p>
          ) : detail.error ? (
            <div className="space-y-3">
              <p role="alert" className="text-sm text-destructive">
                {parseApiError(detail.error).message}
              </p>
              <Button
                variant="outline"
                disabled={detail.isFetching}
                onClick={() => void detail.refetch()}
              >
                Thử lại
              </Button>
            </div>
          ) : (
            account && (
              <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                {[
                  ['Mã tài khoản', account.user_id],
                  ['Họ và tên', profile?.full_name || account.username],
                  ['Tên đăng nhập', account.username],
                  ['Email', account.email || '—'],
                  ['Số điện thoại', profile?.phone || '—'],
                  ['Vai trò', account.role.role_name],
                  [
                    'Đăng nhập gần nhất',
                    account.last_login_at
                      ? formatTime(account.last_login_at)
                      : 'Chưa đăng nhập',
                  ],
                  ['Ngày tạo', formatTime(account.created_at)],
                  ['Cập nhật gần nhất', formatTime(account.updated_at)],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="mt-1 break-words font-medium">{value}</dd>
                  </div>
                ))}
                <div>
                  <dt className="text-muted-foreground">Trạng thái</dt>
                  <dd className="mt-1">
                    <Badge
                      variant={
                        account.account_status === 'ACTIVE'
                          ? 'success'
                          : 'secondary'
                      }
                      appearance="light"
                    >
                      {labels[account.account_status]}
                    </Badge>
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">Địa chỉ</dt>
                  <dd className="mt-1 whitespace-pre-wrap break-words">
                    {profile?.address || '—'}
                  </dd>
                </div>
              </dl>
            )
          )}
        </SheetBody>
        <SheetFooter className="mt-auto border-t border-border p-6 pt-3 flex flex-wrap gap-2 justify-start sm:justify-start">
          {account && (
            <Button
              variant="outline"
              size="sm"
              className="text-xs h-8 gap-1.5 text-primary border-primary/30 hover:bg-primary/10"
              onClick={() => {
                navigate(`/admin/orders?customer_id=${account.user_id}`);
                onClose();
              }}
            >
              <ClipboardList className="size-3.5" /> Lịch sử dịch vụ
            </Button>
          )}

          {account && onToggleStatus && (
            account.account_status === 'ACTIVE' && canLock ? (
              <Button
                variant="outline"
                size="sm"
                className="text-destructive hover:bg-destructive/10 border-destructive/30 text-xs h-8"
                onClick={() => {
                  onToggleStatus(account, 'LOCKED');
                  onClose();
                }}
              >
                <Lock className="size-3.5 mr-1.5" /> Khóa tài khoản
              </Button>
            ) : account.account_status === 'LOCKED' && canUnlock ? (
              <Button
                variant="primary"
                size="sm"
                className="text-xs h-8"
                onClick={() => {
                  onToggleStatus(account, 'ACTIVE');
                  onClose();
                }}
              >
                <Unlock className="size-3.5 mr-1.5" /> Mở khóa tài khoản
              </Button>
            ) : null
          )}

          {account && onDeleteAccount && canDelete && (
            <Button
              variant="outline"
              size="sm"
              className="text-destructive hover:bg-destructive/10 border-destructive/30 text-xs h-8"
              onClick={() => {
                onDeleteAccount(account);
                onClose();
              }}
            >
              <Trash2 className="size-3.5 mr-1.5" /> Xóa vĩnh viễn
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
