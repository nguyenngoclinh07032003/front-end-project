import { useState } from 'react';
import { EyeOff, Info, Loader2, Trash2 } from 'lucide-react';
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
import { AdminMenuItem } from '../types';

interface Props {
  item: AdminMenuItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirmDelete: (item: AdminMenuItem) => Promise<void>;
  onSwitchToDeactivate: (item: AdminMenuItem) => Promise<void>;
}

export function MenuDeleteDialog({
  item,
  open,
  onOpenChange,
  onConfirmDelete,
  onSwitchToDeactivate,
}: Props) {
  const [submittingAction, setSubmittingAction] = useState<
    'delete' | 'hide' | null
  >(null);

  if (!item) return null;

  const isBusy = submittingAction !== null;

  const handleConfirm = async () => {
    setSubmittingAction('delete');
    try {
      await onConfirmDelete(item);
      onOpenChange(false);
    } finally {
      setSubmittingAction(null);
    }
  };

  const handleDeactivate = async () => {
    setSubmittingAction('hide');
    try {
      await onSwitchToDeactivate(item);
      onOpenChange(false);
    } finally {
      setSubmittingAction(null);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isBusy) onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="max-w-md flex flex-col max-h-[90vh] p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border/60 shrink-0">
          <div className="flex items-start gap-3">
            <div className="size-10 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
              <Trash2 className="size-5" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base font-bold text-destructive">
                Xóa mục menu
              </DialogTitle>
              <DialogDescription className="text-xs mt-0.5">
                Bạn có chắc chắn muốn xóa vĩnh viễn mục{' '}
                <strong className="text-foreground">
                  &ldquo;{item.title || item.key}&rdquo;
                </strong>
                ? Thao tác này không thể hoàn tác.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="px-6 py-4 text-xs space-y-3">
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-muted/40 border border-border text-muted-foreground leading-relaxed">
            <Info className="size-4 text-primary shrink-0 mt-0.5" />
            <span>
              Nếu bạn chỉ muốn tạm ẩn mục này khỏi thanh bên mà vẫn giữ lại cấu
              hình, hãy chọn{' '}
              <strong className="text-foreground">Chỉ ẩn khỏi menu</strong> thay
              vì xóa vĩnh viễn.
            </span>
          </div>
        </DialogBody>

        <DialogFooter className="px-6 py-3.5 border-t border-border/60 bg-muted/20 shrink-0 flex flex-wrap items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 text-xs"
            onClick={() => onOpenChange(false)}
            disabled={isBusy}
          >
            Hủy
          </Button>
          {item.isActive && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="h-9 text-xs gap-1.5"
              onClick={handleDeactivate}
              disabled={isBusy}
            >
              {submittingAction === 'hide' ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <EyeOff className="size-3.5" />
              )}
              Chỉ ẩn khỏi menu
            </Button>
          )}
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="h-9 text-xs gap-1.5"
            onClick={handleConfirm}
            disabled={isBusy}
          >
            {submittingAction === 'delete' ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Trash2 className="size-3.5" />
            )}
            Xóa vĩnh viễn
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
