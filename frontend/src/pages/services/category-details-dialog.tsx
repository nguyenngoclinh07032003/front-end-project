import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  Ban,
  FolderTree,
  Palette,
  Pencil,
  Wrench,
} from 'lucide-react';
import { parseApiError } from '@/lib/api-error';
import { queryKeys } from '@/lib/query-keys';
import { usePermission } from '@/hooks/use-permission';
import { EmptyState } from '@/components/common/empty-state';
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
import { Skeleton } from '@/components/ui/skeleton';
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
  const activeServicesCount = (item?.services ?? []).filter((s) => s.is_active).length;

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side="right"
        className="flex w-full flex-col overflow-hidden p-0 sm:max-w-lg"
      >
        <SheetHeader className="shrink-0 border-b border-border/70 px-6 pt-5 pb-4">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FolderTree className="size-5" />
            </div>
            <div className="min-w-0">
              <SheetTitle className="text-base font-semibold text-foreground">
                Chi tiết loại dịch vụ
              </SheetTitle>
              <SheetDescription className="mt-0.5 text-xs text-muted-foreground">
                Thông tin hiển thị và danh sách dịch vụ thuộc nhóm này.
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <SheetBody className="flex-1 overflow-y-auto px-6 py-5">
          {detail.isPending ? (
            <div className="space-y-4">
              <Skeleton className="h-32 w-full rounded-xl" />
              <Skeleton className="h-10 w-44 rounded-lg" />
              <div className="space-y-2">
                <Skeleton className="h-14 w-full rounded-xl" />
                <Skeleton className="h-14 w-full rounded-xl" />
                <Skeleton className="h-14 w-full rounded-xl" />
              </div>
            </div>
          ) : detail.error ? (
            <div className="flex flex-col items-start gap-3 rounded-xl border border-destructive/25 bg-destructive/10 p-4">
              <div className="flex items-center gap-2 text-sm text-destructive">
                <AlertCircle className="size-4 shrink-0" />
                <p role="alert">{parseApiError(detail.error).message}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={detail.isFetching}
                onClick={() => void detail.refetch()}
              >
                Thử lại
              </Button>
            </div>
          ) : (
            item && (
              <div className="space-y-5">
                {/* Hero Identity Card */}
                <div className="rounded-xl border border-border/80 bg-muted/20 p-4 space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <CategoryIcon
                        name={item.type_icon || item.icon}
                        color={item.color_icon}
                        className="inline-flex size-12 shrink-0 items-center justify-center rounded-xl"
                        iconClassName="size-6"
                      />
                      <div className="min-w-0">
                        <span className="inline-block rounded-md border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                          #{item.category_id}
                        </span>
                        <h3 className="mt-1 break-words text-base font-semibold text-foreground">
                          {item.category_name}
                        </h3>
                      </div>
                    </div>
                    <Badge
                      variant={item.is_active ? 'success' : 'secondary'}
                      appearance="light"
                      className="shrink-0"
                    >
                      {item.is_active ? 'Đang cung cấp' : 'Ngừng cung cấp'}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 border-t border-border/60 pt-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Palette className="size-3.5" />
                      <span>Màu hiển thị:</span>
                      <span
                        className="inline-block size-3.5 rounded-full border border-border"
                        style={{
                          backgroundColor:
                            item.color_icon && /^#[0-9a-f]{6}$/i.test(item.color_icon)
                              ? item.color_icon
                              : '#2563eb',
                        }}
                      />
                      <span className="font-mono font-medium text-foreground">
                        {item.color_icon || 'Mặc định'}
                      </span>
                    </span>
                  </div>

                  <p className="whitespace-pre-wrap break-words border-t border-border/60 pt-3 text-xs leading-relaxed text-muted-foreground">
                    {item.description || 'Chưa có mô tả cho loại dịch vụ này.'}
                  </p>
                </div>

                {/* Danh sách dịch vụ thuộc danh mục */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Wrench className="size-4 text-primary" />
                      <h4 className="text-sm font-semibold text-foreground">
                        Dịch vụ thuộc loại này ({item.services?.length ?? 0})
                      </h4>
                    </div>
                    {(item.services?.length ?? 0) > 0 && (
                      <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        {activeServicesCount} đang cung cấp
                      </span>
                    )}
                  </div>

                  {!item.services || item.services.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border">
                      <EmptyState
                        compact
                        icon={<Wrench className="size-4" />}
                        title="Chưa có dịch vụ trực thuộc"
                        description="Thêm dịch vụ mới và gán vào loại dịch vụ này để hiển thị tại đây."
                      />
                    </div>
                  ) : (
                    <div className="divide-y divide-border/70 overflow-hidden rounded-xl border border-border/80 bg-card">
                      {item.services.map((svc) => (
                        <div
                          key={svc.service_id}
                          className="flex items-center justify-between gap-3 px-3.5 py-3 text-xs transition-colors hover:bg-muted/40"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <p className="truncate font-medium text-foreground">
                              {svc.service_name}
                            </p>
                            <p className="font-mono text-xs font-semibold text-primary">
                              {currency.format(Number(svc.base_price))}
                            </p>
                          </div>
                          <Badge
                            variant={svc.is_active ? 'success' : 'secondary'}
                            appearance="light"
                            className="shrink-0"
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

        <SheetFooter className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/20 px-6 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {item && canManageCategories && onEdit && (
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs h-8 bg-background"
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
                className={`gap-1.5 text-xs h-8 ${item.is_active ? 'bg-background text-destructive hover:bg-destructive/10 border-destructive/30' : ''}`}
                onClick={() => {
                  onClose();
                  onToggleStatus();
                }}
              >
                <Ban className="size-3.5" />{' '}
                {item.is_active ? 'Ngừng cung cấp' : 'Bật cung cấp'}
              </Button>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs bg-background"
            onClick={onClose}
          >
            Đóng
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
