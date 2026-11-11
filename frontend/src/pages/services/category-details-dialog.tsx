import { useQuery } from '@tanstack/react-query';
import { Ban, Pencil } from 'lucide-react';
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
import { servicesApi } from './api/services.api';
import { CategoryIcon } from './category-icon';

const currency = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});

export function CategoryDetailsDialog({
  id,
  onClose,
  onEdit,
  onToggleStatus,
}: {
  id: string | number;
  onClose: () => void;
  onEdit?: () => void;
  onToggleStatus?: () => void;
}) {
  const { canReadCategories, canManageCategories } = usePermission();
  const detail = useQuery({
    queryKey: queryKeys.serviceCategories.detail(String(id)),
    queryFn: ({ signal }) => servicesApi.categoryDetail(id, signal),
    enabled: canReadCategories,
    retry: false,
    meta: { handleErrorLocally: true },
  });
  const item = detail.data;
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Chi tiết loại dịch vụ</SheetTitle>
          <SheetDescription>
            Thông tin loại dịch vụ và các dịch vụ trực thuộc từ máy chủ.
          </SheetDescription>
        </SheetHeader>
        <SheetBody className="py-4">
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
        </SheetBody>
        <SheetFooter className="mt-auto border-t border-border p-6 pt-3 flex flex-wrap gap-2 justify-start sm:justify-start">
          {item && canManageCategories && onEdit && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs h-8"
              onClick={() => {
                onClose();
                onEdit();
              }}
            >
              <Pencil className="size-3.5" /> Sửa loại dịch vụ
            </Button>
          )}
          {item && canManageCategories && onToggleStatus && (
            <Button
              variant={item.is_active ? 'outline' : 'primary'}
              size="sm"
              className={`gap-1.5 text-xs h-8 ${item.is_active ? 'text-destructive hover:bg-destructive/10 border-destructive/30' : ''}`}
              onClick={() => {
                onClose();
                onToggleStatus();
              }}
            >
              <Ban className="size-3.5" /> {item.is_active ? 'Ngừng cung cấp' : 'Bật cung cấp'}
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
