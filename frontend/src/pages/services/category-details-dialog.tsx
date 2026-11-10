import { useQuery } from '@tanstack/react-query';
import { parseApiError } from '@/lib/api-error';
import { queryKeys } from '@/lib/query-keys';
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
import { servicesApi } from './api/services.api';
import { CategoryIcon } from './category-icon';

const currency = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});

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
            Thông tin loại dịch vụ và các dịch vụ trực thuộc từ máy chủ.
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
            <div className="space-y-4">
              <dl className="space-y-4 text-sm">
                <div>
                  <dt className="text-muted-foreground">Mã loại dịch vụ</dt>
                  <dd className="mt-1 font-mono">{item.category_id}</dd>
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
                    <Badge
                      variant={item.is_active ? 'success' : 'secondary'}
                      appearance="light"
                    >
                      {item.is_active ? 'Đang cung cấp' : 'Ngừng cung cấp'}
                    </Badge>
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Mô tả</dt>
                  <dd className="mt-1 whitespace-pre-wrap break-words text-muted-foreground">
                    {item.description || 'Chưa có mô tả'}
                  </dd>
                </div>
              </dl>

              {/* Danh sách dịch vụ thuộc danh mục */}
              <div className="space-y-3 border-t pt-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-sm">
                    Dịch vụ thuộc loại này ({item.services?.length ?? 0})
                  </h4>
                </div>
                {!item.services || item.services.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Chưa có dịch vụ nào thuộc loại này.
                  </p>
                ) : (
                  <div className="divide-y rounded-md border">
                    {item.services.map((svc) => (
                      <div
                        key={svc.service_id}
                        className="flex items-center justify-between p-2.5 text-xs"
                      >
                        <div className="space-y-0.5">
                          <p className="font-medium">{svc.service_name}</p>
                          <p className="text-muted-foreground">
                            {currency.format(Number(svc.base_price))}
                          </p>
                        </div>
                        <Badge
                          variant={svc.is_active ? 'success' : 'secondary'}
                          appearance="light"
                        >
                          {svc.is_active ? 'Đang cung cấp' : 'Ngừng cung cấp'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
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
