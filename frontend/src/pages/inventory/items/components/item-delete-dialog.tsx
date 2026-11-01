import { useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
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
import { useDeleteInventoryItem } from '../../api';
import type { InventoryItem } from '../../types';
import { ApiErrorBanner } from '../../components/common';
import { CostPriceDisplay } from '../../components/cost-price';
import { ItemStatusBadge } from '../../components/badges';
import { formatDateOnly } from '../../utils';

export function ItemDeleteDialog({
  item,
  onOpenChange,
}: {
  item: InventoryItem | null;
  onOpenChange: (open: boolean) => void;
}) {
  const del = useDeleteInventoryItem();
  const [apiError, setApiError] = useState<string | null>(null);

  const close = (v: boolean) => {
    if (!v) setApiError(null);
    onOpenChange(v);
  };

  const handleDelete = async () => {
    if (!item) return;
    setApiError(null);
    try {
      await del.mutateAsync(item.id);
      toast.success(`Đã xoá ${item.code}`);
      close(false);
    } catch (err) {
      setApiError(parseApiError(err).message);
    }
  };

  return (
    <Dialog open={item !== null} onOpenChange={close}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <Trash2 className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base">Xoá món hàng?</DialogTitle>
              <DialogDescription className="text-xs">
                Bản ghi nhập hàng này sẽ bị xoá vĩnh viễn.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        {item && (
          <DialogBody className="space-y-3 py-3 text-xs">
            <ApiErrorBanner message={apiError} />
            <div className="grid grid-cols-[110px_1fr] gap-y-2 rounded-lg border border-border bg-muted/30 p-3">
              <span className="text-muted-foreground">Mã</span>
              <span className="font-mono font-bold">{item.code}</span>
              <span className="text-muted-foreground">Mặt hàng</span>
              <span>{item.product.name}</span>
              <span className="text-muted-foreground">Nội dung</span>
              <span className={`truncate ${item.title ? '' : 'font-mono'}`}>
                {item.title ?? item.identity?.email ?? '—'}
              </span>
              <span className="text-muted-foreground">Ngày nhập</span>
              <span>{formatDateOnly(item.purchasedAt) || '—'}</span>
              <span className="text-muted-foreground">Giá vốn</span>
              <span>
                <CostPriceDisplay value={item.costPrice} />
              </span>
              <span className="text-muted-foreground">Trạng thái</span>
              <span>
                <ItemStatusBadge status={item.status} />
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Nếu chỉ là hàng đã hỏng / hết hạn, nên đổi <em>trạng thái</em>{' '}
              thay vì xoá để giữ lịch sử nhập.
            </p>
          </DialogBody>
        )}
        <DialogFooter>
          <Button
            variant="outline"
            size="sm"
            className="text-xs"
            onClick={() => close(false)}
            disabled={del.isPending}
          >
            Huỷ
          </Button>
          <Button
            variant="destructive"
            size="sm"
            className="gap-1.5 text-xs"
            onClick={handleDelete}
            disabled={del.isPending}
          >
            {del.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Trash2 className="size-3.5" />
            )}
            Xoá
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
