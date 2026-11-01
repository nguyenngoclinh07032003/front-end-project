import { ReactNode, useEffect, useState } from 'react';
import { Loader2, ShieldAlert, Trash2 } from 'lucide-react';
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
import { ApiErrorBanner } from './common';

interface Fallback {
  /** e.g. "Ẩn mặt hàng (isActive: false)" */
  label: string;
  /** Short explanation of why this is the right move */
  description: ReactNode;
  run: () => Promise<unknown>;
  successMessage: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subject: ReactNode;
  /** Known number of dependants; > 0 shows the way out BEFORE trying. */
  dependantCount: number;
  dependantNoun: string;
  /** Backend error code meaning "blocked because others point here". */
  blockedCode: string;
  fallback: Fallback;
  onDelete: () => Promise<unknown>;
  successMessage: string;
}

/**
 * Delete confirmation for records that other rows may reference.
 * Being blocked (422 *_HAS_ITEMS) is DESIRED behaviour — the dialog states
 * the way out up front and offers it as a one-click action.
 */
export function GuardedDeleteDialog({
  open,
  onOpenChange,
  title,
  subject,
  dependantCount,
  dependantNoun,
  blockedCode,
  fallback,
  onDelete,
  successMessage,
}: Props) {
  const [blockedMessage, setBlockedMessage] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [pending, setPending] = useState<'delete' | 'fallback' | null>(null);

  useEffect(() => {
    if (open) {
      setBlockedMessage(null);
      setApiError(null);
      setPending(null);
    }
  }, [open]);

  const knownBlocked = dependantCount > 0;
  const blocked = knownBlocked || blockedMessage !== null;

  const handleDelete = async () => {
    setApiError(null);
    setPending('delete');
    try {
      await onDelete();
      toast.success(successMessage);
      onOpenChange(false);
    } catch (err) {
      const e = parseApiError(err);
      if (e.code === blockedCode) setBlockedMessage(e.message);
      else setApiError(e.message);
    } finally {
      setPending(null);
    }
  };

  const handleFallback = async () => {
    setApiError(null);
    setPending('fallback');
    try {
      await fallback.run();
      toast.success(fallback.successMessage);
      onOpenChange(false);
    } catch (err) {
      setApiError(parseApiError(err).message);
    } finally {
      setPending(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <Trash2 className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base">{title}</DialogTitle>
              <DialogDescription className="text-xs">{subject}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="space-y-3 py-3 text-xs">
          <ApiErrorBanner message={apiError} />

          {blocked ? (
            <div className="space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-amber-900 dark:text-amber-100">
              <div className="flex items-center gap-2 font-semibold">
                <ShieldAlert className="size-4 shrink-0 text-amber-500" />
                {blockedMessage ??
                  `Còn ${dependantCount} ${dependantNoun} đang trỏ vào — không xoá được.`}
              </div>
              <p className="leading-relaxed text-amber-800 dark:text-amber-200">
                {fallback.description}
              </p>
            </div>
          ) : (
            <p className="text-muted-foreground">
              Hành động này không hoàn tác được. Nếu chỉ muốn ngừng dùng, hãy
              chọn <strong>{fallback.label}</strong> để giữ lịch sử.
            </p>
          )}
        </DialogBody>

        <DialogFooter className="flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            className="text-xs"
            onClick={() => onOpenChange(false)}
            disabled={pending !== null}
          >
            Huỷ
          </Button>
          <Button
            variant={blocked ? 'primary' : 'outline'}
            size="sm"
            className="gap-1.5 text-xs"
            onClick={handleFallback}
            disabled={pending !== null}
          >
            {pending === 'fallback' && <Loader2 className="size-3.5 animate-spin" />}
            {fallback.label}
          </Button>
          {!blocked && (
            <Button
              variant="destructive"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={handleDelete}
              disabled={pending !== null}
            >
              {pending === 'delete' ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Trash2 className="size-3.5" />
              )}
              Xoá vĩnh viễn
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
