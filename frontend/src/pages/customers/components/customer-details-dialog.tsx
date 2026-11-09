import { useQuery } from '@tanstack/react-query';
import { parseApiError } from '@/lib/api-error';
import { queryKeys } from '@/lib/query-keys';
import { usePermission } from '@/hooks/use-permission';
import { Badge } from '@/components/ui/badge';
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
}: {
  id: string;
  onClose: () => void;
}) {
  const { canReadCustomers } = usePermission();
  const detail = useQuery({
    queryKey: queryKeys.customers.detail(id),
    queryFn: ({ signal }) => adminCustomersApi.detail(id, signal),
    enabled: canReadCustomers,
    retry: false,
    staleTime: 0,
    meta: { handleErrorLocally: true },
  });
  const account = detail.data?.account;
  const profile = detail.data?.profile;
  const labels = {
    ACTIVE: 'Hoạt động',
    LOCKED: 'Đã khóa',
    INACTIVE: 'Không hoạt động',
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Chi tiết khách hàng</DialogTitle>
          <DialogDescription>
            Thông tin tài khoản và hồ sơ mới nhất từ máy chủ. Thời gian hiển thị
            theo giờ Việt Nam.
          </DialogDescription>
        </DialogHeader>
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
        <DialogFooter className="mt-5">
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
