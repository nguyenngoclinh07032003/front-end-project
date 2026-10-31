import { useEffect } from 'react';
import { Link2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useInventoryItems } from '../../api';
import type { InventoryProduct } from '../../types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: InventoryProduct | null;
  onConfirm: (productId: number) => void;
  isPending: boolean;
}

export function ProductLinkAllDialog({
  open,
  onOpenChange,
  product,
  onConfirm,
  isPending,
}: Props) {
  // Query unassigned count for this product specifically:
  // GET /inventory/items?productId=3&unassigned=true&limit=1
  const { data, isLoading, refetch } = useInventoryItems(
    {
      productId: product?.id ?? 0,
      unassigned: true,
      limit: 1,
    },
    { enabled: open && !!product },
  );

  useEffect(() => {
    if (open && product) {
      refetch();
    }
  }, [open, product, refetch]);

  if (!product) return null;

  const total = data?.meta?.total ?? 0;
  const canLink = !isLoading && total > 0;
  const batchCount = Math.min(total, 200);

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (!isPending) onOpenChange(val);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader className="border-b border-border pb-3">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Link2 className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base">
                Nối hết {product.name} ({product.code})
              </DialogTitle>
              <DialogDescription className="text-xs">
                Liên kết tất cả món hàng chưa gán sang Quản lý mặt hàng
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="space-y-3 py-3 text-xs leading-relaxed">
          {isLoading ? (
            <div className="flex items-center gap-2 py-6 text-muted-foreground">
              <Loader2 className="size-4 animate-spin text-primary" />
              <span>Đang kiểm tra số lượng món chưa liên kết…</span>
            </div>
          ) : total === 0 ? (
            <p className="text-muted-foreground">
              Hiện tại không có món nào thuộc mặt hàng <strong>{product.name}</strong>{' '}
              chưa liên kết trong kho.
            </p>
          ) : (
            <div className="space-y-3">
              <div className="rounded-lg border border-primary/25 bg-primary/5 p-3.5">
                <p className="text-sm font-semibold text-foreground">
                  Nối {total} món {product.name} chưa liên kết?
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Hệ thống sẽ liên kết các món này sang Quản lý mặt hàng. Bạn vẫn ở lại trang Nhập hàng và có thể xem kết quả chi tiết.
                </p>
              </div>
              {total > 200 && (
                <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 p-2.5 text-[11px] text-amber-700 dark:text-amber-400">
                  Mỗi lần gọi API xử lý tối đa <strong>200 món</strong>. Đợt này sẽ nối trước{' '}
                  <strong>200 món</strong>, sau đó bạn có thể bấm tiếp tục để nối nốt{' '}
                  <strong>{total - 200} món</strong> còn lại.
                </div>
              )}
            </div>
          )}
        </DialogBody>

        <DialogFooter className="border-t border-border pt-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-xs"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Huỷ
          </Button>
          <Button
            type="button"
            size="sm"
            className="gap-1.5 text-xs"
            disabled={!canLink || isPending}
            onClick={() => onConfirm(product.id)}
          >
            {isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Link2 className="size-3.5" />
            )}
            {isLoading
              ? 'Đang kiểm tra…'
              : total === 0
                ? 'Không có món để nối'
                : `Nối ${batchCount} món ${product.code}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
