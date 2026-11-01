import { useEffect, useState } from 'react';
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
import { ApiErrorBanner } from '@/pages/inventory/components/common';
import { useDeleteGptAccount } from '../api';
import type { GptAccount } from '../types';

/** Deleting an account deletes ALL its slots — the dialog states the count. */
export function GptAccountDeleteDialog({
  account,
  onOpenChange,
  onDeleted,
}: {
  account: GptAccount | null;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}) {
  const remove = useDeleteGptAccount();
  const [apiError, setApiError] = useState<string | null>(null);
  useEffect(() => setApiError(null), [account]);

  if (!account) return null;
  const n = account.usedSlots;

  const handle = async () => {
    try {
      await remove.mutateAsync(account.id);
      toast.success(`Đã xoá tài khoản ${account.item.code}`);
      onOpenChange(false);
      onDeleted?.();
    } catch (err) {
      setApiError(parseApiError(err).message);
    }
  };

  return (
    <Dialog open={!!account} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <Trash2 className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base">
                Xoá tài khoản {account.item.code}
                {n > 0 ? ` và ${n} lượt đã bán?` : '?'}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {account.item.identity?.email ?? 'Chưa gắn email'}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <DialogBody className="space-y-3 py-3 text-xs">
          <ApiErrorBanner message={apiError} />
          {n > 0 && (
            <div className="rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-destructive">
              <strong>{n} lượt đã bán</strong> của tài khoản này sẽ bị xoá theo
              và không khôi phục được.
            </div>
          )}
          <p className="text-muted-foreground">
            Món hàng nhập <strong>{account.item.code}</strong> ở màn Nhập hàng
            vẫn giữ nguyên — chỉ xoá phần bán hàng.
          </p>
        </DialogBody>
        <DialogFooter>
          <Button
            variant="outline"
            size="sm"
            className="text-xs"
            onClick={() => onOpenChange(false)}
            disabled={remove.isPending}
          >
            Huỷ
          </Button>
          <Button
            variant="destructive"
            size="sm"
            className="gap-1.5 text-xs"
            onClick={handle}
            disabled={remove.isPending}
          >
            {remove.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Trash2 className="size-3.5" />
            )}
            Xoá{n > 0 ? ` cả ${n} lượt` : ''}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
