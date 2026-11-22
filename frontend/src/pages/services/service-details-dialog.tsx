import { useRef, useState } from 'react';
import {
  Ban,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  ListChecks,
  Pencil,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { mediaUrl } from '@/lib/media';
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
import {
  useServiceDetailQuery,
  useServiceImageMutation,
  useServiceProcedureQuery,
} from './api/services.queries';

const currency = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export function ServiceDetailsDialog({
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
  const { canManageServices, canReadServices } = usePermission();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | number | null>(
    null,
  );

  const detail = useServiceDetailQuery(id, canReadServices);
  const item = detail.data;
  const procedureQuery = useServiceProcedureQuery(id, canReadServices);

  const imageMutations = useServiceImageMutation(id);

  function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    if (!canManageServices) return;
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    event.target.value = '';

    const currentCount = item?.images.length ?? 0;
    const maxAllowed = Math.min(5, 10 - currentCount);

    if (currentCount >= 10) {
      toast.error('Mỗi dịch vụ tối đa 10 ảnh');
      return;
    }

    if (files.length > maxAllowed) {
      toast.error(
        `Chỉ có thể tải lên thêm tối đa ${maxAllowed} ảnh (giới hạn 10 ảnh/dịch vụ, tối đa 5 ảnh/lần)`,
      );
      return;
    }

    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast.error(
          `File "${file.name}" không hợp lệ. Chỉ nhận JPEG, PNG, WebP`,
        );
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        toast.error(`File "${file.name}" vượt quá dung lượng tối đa 5 MB`);
        return;
      }
    }

    imageMutations.upload.mutate(files, {
      onSuccess: () => {
        toast.success(`Đã tải lên ${files.length} ảnh`);
      },
      onError: (err) => {
        toast.error(parseApiError(err).message);
      },
    });
  }

  function handleSetPrimary(imageId: string | number) {
    if (!canManageServices) return;
    imageMutations.setPrimary.mutate(imageId, {
      onSuccess: () => {
        toast.success('Đã đặt làm ảnh đại diện');
      },
      onError: (err) => {
        toast.error(parseApiError(err).message);
      },
    });
  }

  function handleReorder(
    imageId: string | number,
    currentOrder: number,
    delta: number,
  ) {
    if (!canManageServices) return;
    const newOrder = Math.max(0, currentOrder + delta);
    imageMutations.reorder.mutate(
      { imageId, sort_order: newOrder },
      {
        onSuccess: () => {
          toast.success('Đã cập nhật thứ tự ảnh');
        },
        onError: (err) => {
          toast.error(parseApiError(err).message);
        },
      },
    );
  }

  function handleConfirmDelete() {
    if (!canManageServices || !deleteTargetId) return;
    imageMutations.remove.mutate(deleteTargetId, {
      onSuccess: () => {
        toast.success('Đã xóa ảnh');
        setDeleteTargetId(null);
      },
      onError: (err) => {
        toast.error(parseApiError(err).message);
      },
    });
  }

  return (
    <>
      <Sheet
        open
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Chi tiết dịch vụ</SheetTitle>
            <SheetDescription>
              Xem thông tin chi tiết và thư viện ảnh của dịch vụ.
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
              <div className="space-y-6">
                {/* Thông tin cơ bản */}
                <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-muted-foreground">Mã dịch vụ</dt>
                    <dd className="mt-1 font-mono">{item.service_id}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Loại dịch vụ</dt>
                    <dd className="mt-1 break-words font-medium">
                      {item.category?.category_name ?? 'Không xác định'}
                      {item.category?.is_active === false && (
                        <span className="ms-2 text-xs text-destructive">
                          (Đã ngừng cung cấp)
                        </span>
                      )}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-muted-foreground">Tên dịch vụ</dt>
                    <dd className="mt-1 break-words text-base font-semibold">
                      {item.service_name}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Giá cơ bản</dt>
                    <dd className="mt-1 font-medium text-primary">
                      {currency.format(Number(item.base_price))}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Bảo hành</dt>
                    <dd className="mt-1 font-medium">
                      {item.warranty_days ? (
                        <span className="text-emerald-600 font-semibold">{item.warranty_days} ngày</span>
                      ) : (
                        <span className="text-muted-foreground">Không bảo hành</span>
                      )}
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
                      {item.category?.is_active === false && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Loại dịch vụ đã ngừng cung cấp. Dịch vụ đang ẩn khỏi
                          danh mục công khai.
                        </p>
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Lượt đặt dịch vụ</dt>
                    <dd className="mt-1 font-medium">
                      {item.booking_count} lượt đặt
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Đánh giá</dt>
                    <dd className="mt-1 flex items-center gap-1 font-medium">
                      {item.rating.count === 0 ||
                      item.rating.average === null ? (
                        <span className="text-muted-foreground">
                          Chưa có đánh giá
                        </span>
                      ) : (
                        <>
                          <span className="text-amber-500 font-semibold">
                            {item.rating.average}
                          </span>
                          <Star className="size-4 fill-amber-400 text-amber-400" />
                          <span className="text-xs text-muted-foreground">
                            ({item.rating.count} đánh giá)
                          </span>
                        </>
                      )}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-muted-foreground">Mô tả</dt>
                    <dd className="mt-1 whitespace-pre-wrap break-words text-muted-foreground">
                      {item.description || 'Chưa có mô tả'}
                    </dd>
                  </div>
                </dl>

                {/* Thư viện ảnh (Gallery) */}
                <div className="space-y-3 border-t pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ImageIcon className="size-4 text-muted-foreground" />
                      <h4 className="font-medium text-sm">
                        Bộ sưu tập ảnh ({item.images.length}/10)
                      </h4>
                    </div>
                    {canManageServices && item.images.length < 10 && (
                      <div>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          className="hidden"
                          onChange={handleFileSelect}
                        />
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={imageMutations.upload.isPending}
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <Upload className="size-3.5" />
                          {imageMutations.upload.isPending
                            ? 'Đang tải lên…'
                            : 'Thêm ảnh'}
                        </Button>
                      </div>
                    )}
                  </div>

                  {item.images.length === 0 ? (
                    <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                      Dịch vụ này chưa có hình ảnh nào.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {item.images.map((img, index) => {
                        const src = mediaUrl(img.image_url) ?? '';
                        return (
                          <div
                            key={img.image_id}
                            className={`group relative overflow-hidden rounded-lg border bg-muted/20 ${
                              img.is_primary ? 'ring-2 ring-primary' : ''
                            }`}
                          >
                            <div className="aspect-video w-full overflow-hidden bg-muted">
                              <img
                                src={src}
                                alt={`Ảnh dịch vụ ${img.image_id}`}
                                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                                loading="lazy"
                              />
                            </div>

                            {/* Badge đại diện */}
                            {img.is_primary && (
                              <Badge
                                variant="primary"
                                className="absolute left-1.5 top-1.5 shadow-sm text-[10px] px-1.5 py-0.5"
                              >
                                Đại diện
                              </Badge>
                            )}

                            {/* Actions overlay for manager */}
                            {canManageServices && (
                              <div className="absolute inset-0 flex flex-col justify-between bg-black/50 p-2 opacity-0 transition-opacity group-hover:opacity-100">
                                <div className="flex items-center justify-between">
                                  <div className="flex gap-1">
                                    <Button
                                      size="sm"
                                      variant="secondary"
                                      className="size-6 p-0 text-xs"
                                      title="Tăng thứ tự hiển thị"
                                      disabled={
                                        index === 0 ||
                                        imageMutations.reorder.isPending
                                      }
                                      onClick={() =>
                                        handleReorder(
                                          img.image_id,
                                          img.sort_order,
                                          -1,
                                        )
                                      }
                                    >
                                      <ChevronUp className="size-3" />
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="secondary"
                                      className="size-6 p-0 text-xs"
                                      title="Giảm thứ tự hiển thị"
                                      disabled={
                                        index === item.images.length - 1 ||
                                        imageMutations.reorder.isPending
                                      }
                                      onClick={() =>
                                        handleReorder(
                                          img.image_id,
                                          img.sort_order,
                                          1,
                                        )
                                      }
                                    >
                                      <ChevronDown className="size-3" />
                                    </Button>
                                  </div>

                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    className="size-6 p-0"
                                    title="Xóa ảnh"
                                    disabled={imageMutations.remove.isPending}
                                    onClick={() =>
                                      setDeleteTargetId(img.image_id)
                                    }
                                  >
                                    <Trash2 className="size-3" />
                                  </Button>
                                </div>

                                {!img.is_primary && (
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    className="w-full text-xs h-7"
                                    disabled={
                                      imageMutations.setPrimary.isPending
                                    }
                                    onClick={() =>
                                      handleSetPrimary(img.image_id)
                                    }
                                  >
                                    <Check className="size-3" />
                                    Đặt làm đại diện
                                  </Button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Quy trình thực hiện chuẩn tại nhà */}
                <div className="space-y-3 border-t pt-4">
                  <div className="flex items-center gap-2">
                    <ListChecks className="size-4 text-primary" />
                    <h4 className="font-medium text-sm">
                      Quy trình thực hiện chuẩn tại nhà ({procedureQuery.data?.steps.length ?? 0} bước)
                    </h4>
                  </div>

                  {procedureQuery.isLoading ? (
                    <div className="space-y-2">
                      <Skeleton className="h-14 w-full rounded-lg" />
                      <Skeleton className="h-14 w-full rounded-lg" />
                      <Skeleton className="h-14 w-full rounded-lg" />
                    </div>
                  ) : (procedureQuery.data?.steps.length ?? 0) === 0 ? (
                    <div className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
                      Dịch vụ này chưa có cấu hình quy trình các bước thực hiện.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {procedureQuery.data?.steps.map((step) => (
                        <div
                          key={step.step_no}
                          className="rounded-lg border bg-muted/20 p-3 text-xs space-y-2 transition-colors hover:bg-muted/30"
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2">
                              <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                                {step.step_no}
                              </span>
                              <span className="font-semibold text-foreground text-xs">
                                {step.title}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {step.is_required ? (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] bg-rose-500/10 text-rose-600 border-rose-500/25"
                                >
                                  Bắt buộc
                                </Badge>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] bg-muted text-muted-foreground border-border"
                                >
                                  Tùy chọn
                                </Badge>
                              )}
                              {step.require_photo && (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] bg-sky-500/10 text-sky-600 border-sky-500/25 flex items-center gap-1"
                                >
                                  <Camera className="size-2.5" /> Chụp ảnh
                                </Badge>
                              )}
                            </div>
                          </div>

                          {/* Checklist items */}
                          {step.items && step.items.length > 0 && (
                            <div className="space-y-1 ps-7">
                              <p className="text-[11px] font-medium text-muted-foreground">
                                Các hạng mục thao tác:
                              </p>
                              <ul className="list-disc ps-4 space-y-0.5 text-muted-foreground">
                                {step.items.map((it, idx) => (
                                  <li key={idx} className="leading-relaxed">
                                    {it}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Measures */}
                          {step.measures && step.measures.length > 0 && (
                            <div className="space-y-1 ps-7 pt-1">
                              <p className="text-[11px] font-medium text-muted-foreground">
                                Chỉ số kỹ thuật cần đo:
                              </p>
                              <div className="flex flex-wrap gap-2">
                                {step.measures.map((m) => (
                                  <span
                                    key={m.key}
                                    className="inline-flex items-center gap-1 rounded bg-background px-2 py-0.5 text-[11px] font-mono border border-border"
                                  >
                                    <span>{m.label}</span>
                                    {m.unit && (
                                      <span className="text-primary font-semibold">
                                        ({m.unit})
                                      </span>
                                    )}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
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
            {item && canManageServices && onEdit && (
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs h-8"
                onClick={() => {
                  onClose();
                  onEdit();
                }}
              >
                <Pencil className="size-3.5" /> Sửa dịch vụ
              </Button>
            )}
            {item && canManageServices && onToggleStatus && (
              <Button
                variant={item.is_active ? 'outline' : 'primary'}
                size="sm"
                className={`gap-1.5 text-xs h-8 ${item.is_active ? 'text-destructive hover:bg-destructive/10 border-destructive/30' : ''}`}
                onClick={() => {
                  onClose();
                  onToggleStatus();
                }}
              >
                <Ban className="size-3.5" /> {item.is_active ? 'Ngừng cung cấp' : 'Cung cấp lại'}
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Dialog xác nhận xóa ảnh */}
      {deleteTargetId !== null && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !imageMutations.remove.isPending) {
              setDeleteTargetId(null);
            }
          }}
        >
          <DialogContent showCloseButton={!imageMutations.remove.isPending}>
            <DialogHeader>
              <DialogTitle>Xóa ảnh</DialogTitle>
              <DialogDescription>
                Bạn có chắc chắn muốn xóa ảnh này khỏi dịch vụ? File ảnh sẽ bị
                xóa vĩnh viễn khỏi hệ thống.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                disabled={imageMutations.remove.isPending}
                onClick={() => setDeleteTargetId(null)}
              >
                Hủy
              </Button>
              <Button
                variant="destructive"
                disabled={imageMutations.remove.isPending}
                onClick={handleConfirmDelete}
              >
                {imageMutations.remove.isPending ? 'Đang xóa…' : 'Xóa ảnh'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
