import { useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { usePermission } from '@/hooks/use-permission';
import { parseApiError } from '@/lib/api-error';
import { mediaUrl } from '@/lib/media';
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
  useServiceDetailQuery,
  useServiceImageMutation,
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
}: {
  id: string | number;
  onClose: () => void;
}) {
  const { canManageServices } = usePermission();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | number | null>(
    null,
  );

  const detail = useServiceDetailQuery(id);
  const item = detail.data;

  const imageMutations = useServiceImageMutation(id);

  function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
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
        toast.error(`File "${file.name}" không hợp lệ. Chỉ nhận JPEG, PNG, WebP`);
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
    imageMutations.setPrimary.mutate(imageId, {
      onSuccess: () => {
        toast.success('Đã đặt làm ảnh đại diện');
      },
      onError: (err) => {
        toast.error(parseApiError(err).message);
      },
    });
  }

  function handleReorder(imageId: string | number, currentOrder: number, delta: number) {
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
    if (!deleteTargetId) return;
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
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Chi tiết dịch vụ</DialogTitle>
            <DialogDescription>
              Xem thông tin chi tiết và thư viện ảnh của dịch vụ.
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
                          Loại dịch vụ đã ngừng cung cấp. Dịch vụ đang ẩn khỏi danh
                          mục công khai.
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
                      {item.rating.count === 0 || item.rating.average === null ? (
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
                                        handleReorder(img.image_id, img.sort_order, -1)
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
                                        handleReorder(img.image_id, img.sort_order, 1)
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
                                    onClick={() => setDeleteTargetId(img.image_id)}
                                  >
                                    <Trash2 className="size-3" />
                                  </Button>
                                </div>

                                {!img.is_primary && (
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    className="w-full text-xs h-7"
                                    disabled={imageMutations.setPrimary.isPending}
                                    onClick={() => handleSetPrimary(img.image_id)}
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
                Bạn có chắc chắn muốn xóa ảnh này khỏi dịch vụ? File ảnh sẽ bị xóa
                vĩnh viễn khỏi hệ thống.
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
