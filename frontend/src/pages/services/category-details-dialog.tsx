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
import { CategoryIcon } from './category-icon';

export function CategoryDetailsDialog({
  id,
  onClose,
}: {
  id: string | number;
  onClose: () => void;
}) {
  const detail = useQuery({
    queryKey: queryKeys.serviceCategories.detail(id),
    queryFn: () => servicesApi.categoryDetail(id),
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
          <DialogTitle>Chi tiết loại dịch vụ</DialogTitle>
          <DialogDescription>
            Thông tin loại dịch vụ từ máy chủ.
          </DialogDescription>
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
                <dt className="text-muted-foreground">Mã loại dịch vụ</dt>
                <dd className="mt-1">{item.category_id}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Tên loại dịch vụ</dt>
                <dd className="mt-1 flex items-center gap-3 break-words font-medium">
                  <CategoryIcon
                    name={item.type_icon || item.icon}
                    color={item.color_icon}
                  />
                  {item.category_name}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Màu icon</dt>
                <dd className="mt-1 font-mono">
                  {item.color_icon || 'Màu mặc định'}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Trạng thái</dt>
                <dd className="mt-1">
                  {item.is_active ? 'Đang cung cấp' : 'Ngừng cung cấp'}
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
