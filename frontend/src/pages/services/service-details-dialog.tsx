import { useRef, useState } from 'react';
import {
  AlertCircle,
  Ban,
  Banknote,
  CalendarCheck2,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  Image as ImageIcon,
  ListChecks,
  Pencil,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  Wrench,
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
import { ServiceProcedureDialog } from './service-procedure-dialog';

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
  const [procedureDialogOpen, setProcedureDialogOpen] = useState(false);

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
        <SheetContent
          side="right"
          className="flex w-full flex-col overflow-hidden p-0 sm:max-w-2xl"
        >
          <SheetHeader className="shrink-0 border-b border-border/70 px-6 pt-5 pb-4">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Wrench className="size-5" />
              </div>
              <div className="min-w-0">
                <SheetTitle className="text-base font-semibold text-foreground">
                  Chi tiết dịch vụ
                </SheetTitle>
                <SheetDescription className="mt-0.5 text-xs text-muted-foreground">
                  Thông tin đơn giá, bảo hành, thư viện ảnh và quy trình thực hiện chuẩn.
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>
          <SheetBody className="flex-1 overflow-y-auto px-6 py-5">

          {detail.isPending ? (
            <div className="space-y-4">
              <Skeleton className="h-24 w-full rounded-xl" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <Skeleton className="h-18 rounded-xl" />
                <Skeleton className="h-18 rounded-xl" />
                <Skeleton className="h-18 rounded-xl" />
                <Skeleton className="h-18 rounded-xl" />
              </div>
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-36 w-full rounded-xl" />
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
                {/* Hero Summary Card */}
                <div className="rounded-xl border border-border/80 bg-muted/20 p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                          #{item.service_id}
                        </span>
                        <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                          {item.category?.category_name ?? 'Chưa phân loại'}
                        </span>
                        {item.category?.is_active === false && (
                          <span className="text-[11px] font-medium text-destructive">
                            (Loại đã ngừng)
                          </span>
                        )}
                      </div>
                      <h3 className="break-words text-base font-semibold text-foreground">
                        {item.service_name}
                      </h3>
                    </div>
                    <Badge
                      variant={item.is_active ? 'success' : 'secondary'}
                      appearance="light"
                      className="shrink-0"
                    >
                      {item.is_active ? 'Đang cung cấp' : 'Ngừng cung cấp'}
                    </Badge>
                  </div>

                  {item.category?.is_active === false && (
                    <div className="flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
                      <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                      <span>
                        Loại dịch vụ đã ngừng cung cấp nên dịch vụ này hiện đang ẩn khỏi danh mục công khai.
                      </span>
                    </div>
                  )}
                </div>

                {/* 4 KPI Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-xl border border-border/70 bg-card p-3">
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <Banknote className="size-3.5 text-primary" />
                      <span>Giá cơ bản</span>
                    </div>
                    <p className="mt-1.5 font-mono text-sm font-bold text-primary">
                      {currency.format(Number(item.base_price))}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border/70 bg-card p-3">
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <ShieldCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Bảo hành</span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold">
                      {item.warranty_days ? (
                        <span className="text-emerald-600 dark:text-emerald-400">
                          {item.warranty_days} ngày
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-muted-foreground">
                          Không bảo hành
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-border/70 bg-card p-3">
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <CalendarCheck2 className="size-3.5 text-sky-600 dark:text-sky-400" />
                      <span>Lượt đặt</span>
                    </div>
                    <p className="mt-1.5 font-mono text-sm font-semibold text-foreground">
                      {item.booking_count}{' '}
                      <span className="font-sans text-xs font-normal text-muted-foreground">
                        lượt
                      </span>
                    </p>
                  </div>

                  <div className="rounded-xl border border-border/70 bg-card p-3">
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <Star className="size-3.5 text-amber-500" />
                      <span>Đánh giá</span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-1 text-sm font-semibold">
                      {item.rating.count === 0 || item.rating.average === null ? (
                        <span className="text-xs font-normal text-muted-foreground">
                          Chưa có
                        </span>
                      ) : (
                        <>
                          <span className="font-mono text-amber-600 dark:text-amber-400">
                            {item.rating.average}
                          </span>
                          <Star className="size-3.5 fill-amber-400 text-amber-400" />
                          <span className="text-[11px] font-normal text-muted-foreground">
                            ({item.rating.count})
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Mô tả */}
                <div className="rounded-xl border border-border/70 bg-muted/15 p-3.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <FileText className="size-3.5 text-muted-foreground" />
                    <span>Mô tả chi tiết</span>
                  </div>
                  <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-muted-foreground">
                    {item.description || 'Chưa có mô tả cho dịch vụ này.'}
                  </p>
                </div>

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
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ListChecks className="size-4 text-primary" />
                      <h4 className="font-medium text-sm">
                        Quy trình thực hiện chuẩn tại nhà ({procedureQuery.data?.steps.length ?? 0} bước)
                      </h4>
                    </div>
                    {canManageServices && item && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setProcedureDialogOpen(true)}
                        className="h-8 text-xs gap-1.5"
                      >
                        <ListChecks className="size-3.5 text-primary" />
                        {(procedureQuery.data?.steps.length ?? 0) > 0
                          ? 'Chỉnh sửa quy trình'
                          : 'Soạn quy trình'}
                      </Button>
                    )}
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
                                  className="text-[10px] bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25"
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
                                  className="text-[10px] bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25 flex items-center gap-1"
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
          <SheetFooter className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/20 px-6 py-3.5">
            <div className="flex flex-wrap items-center gap-2">
              {item && canManageServices && onEdit && (
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 text-xs h-8 bg-background"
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
                  className={`gap-1.5 text-xs h-8 ${item.is_active ? 'bg-background text-destructive hover:bg-destructive/10 border-destructive/30' : ''}`}
                  onClick={() => {
                    onClose();
                    onToggleStatus();
                  }}
                >
                  <Ban className="size-3.5" />{' '}
                  {item.is_active ? 'Ngừng cung cấp' : 'Cung cấp lại'}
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
      {item && canManageServices && (
        <ServiceProcedureDialog
          open={procedureDialogOpen}
          onOpenChange={setProcedureDialogOpen}
          serviceId={item.service_id}
          serviceName={item.service_name}
          isServiceActive={Boolean(item.is_active)}
          initialSteps={procedureQuery.data?.steps}
          isHiddenLoadUnavailable={
            !item.is_active && procedureQuery.isError && !procedureQuery.data
          }
        />
      )}
    </>
  );
}
