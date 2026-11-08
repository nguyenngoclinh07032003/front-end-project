import { useQuery } from '@tanstack/react-query';
import { parseApiError } from '@/lib/api-error';
import { queryKeys } from '@/lib/query-keys';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { servicesApi } from './api/services.api';

const currency = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});
export function ServiceDetailsDialog({
  id,
  onClose,
}: {
  id: string | number;
  onClose: () => void;
}) {
  const detail = useQuery({
    queryKey: queryKeys.services.detail(id),
    queryFn: () => servicesApi.detail(id),
    retry: false,
    meta: { handleErrorLocally: true },
  });
  const item = detail.data;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Chi tiết dịch vụ</DialogTitle>
          <DialogDescription>Thông tin dịch vụ từ máy chủ.</DialogDescription>
        </DialogHeader>
        {detail.isPending ? (
          <p role="status" className="py-6 text-sm text-muted-foreground">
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
          item && (
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="text-muted-foreground">Mã dịch vụ</dt>
                <dd className="mt-1">{item.service_id}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Tên dịch vụ</dt>
                <dd className="mt-1 break-words font-medium">
                  {item.service_name}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Loại dịch vụ</dt>
                <dd className="mt-1 break-words">{item.category_name}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Giá cơ bản</dt>
                <dd className="mt-1 font-medium">
                  {currency.format(Number(item.base_price))}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Trạng thái</dt>
                <dd className="mt-1">
                  {item.is_active ? 'Đang cung cấp' : 'Ngừng cung cấp'}
                  {item.category_is_active === false && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Loại dịch vụ đã ngừng cung cấp. Dịch vụ đang ẩn khỏi danh
                      mục công khai.
                    </p>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Mô tả</dt>
                <dd className="mt-1 whitespace-pre-wrap break-words">
                  {item.description || 'Chưa có mô tả'}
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
