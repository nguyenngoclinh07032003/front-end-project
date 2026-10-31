import { ReactNode, useState } from 'react';
import { AlertTriangle, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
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
import { Input } from '@/components/ui/input';
import { ApiError, isNotFoundError, parseApiError } from '@/lib/api-error';

/**
 * Alternative action offered when deletion is rejected for a business reason
 * (e.g. USER_HAS_DATA → "Deactivate instead").
 */
export interface ConfirmDeleteFallback {
  /** Return true if this error should switch the dialog to the fallback panel */
  when: (error: ApiError) => boolean;
  title: ReactNode;
  description?: ReactNode;
  actionLabel: string;
  actionIcon?: ReactNode;
  onAction: () => Promise<unknown>;
  successMessage: string;
}

export interface ConfirmDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;

  title: ReactNode;
  subtitle?: ReactNode;
  /** Body: summary of the record being deleted */
  children?: ReactNode;
  /** Red warning box under the body (defaults to an "irreversible" notice) */
  warning?: ReactNode;

  confirmLabel?: string;
  cancelLabel?: string;
  /** If set, the user must type this exact text to enable the confirm button */
  confirmText?: string;

  /** Performs the deletion — typically `deleteMutation.mutateAsync(id)` */
  onConfirm: () => Promise<unknown>;
  successMessage: string;
  /** Custom messages keyed by backend error `code` or HTTP status */
  errorMessages?: Partial<Record<string | number, string>>;
  notFoundMessage?: string;
  fallback?: ConfirmDeleteFallback;
  onSuccess?: () => void;
}

export function ConfirmDeleteDialog({
  open,
  onOpenChange,
  title,
  subtitle,
  children,
  warning = 'Thao tác này không thể hoàn tác.',
  confirmLabel = 'Xác nhận xóa',
  cancelLabel = 'Hủy',
  confirmText,
  onConfirm,
  successMessage,
  errorMessages,
  notFoundMessage = 'Bản ghi không tồn tại hoặc đã bị xóa trước đó.',
  fallback,
  onSuccess,
}: ConfirmDeleteDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRunningFallback, setIsRunningFallback] = useState(false);
  const [typedText, setTypedText] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);

  const isBusy = isDeleting || isRunningFallback;
  const isTypedConfirmed = !confirmText || typedText.trim() === confirmText;

  const handleOpenChange = (next: boolean) => {
    if (isBusy) return;
    if (!next) {
      setTypedText('');
      setErrorMessage(null);
      setFallbackReason(null);
    }
    onOpenChange(next);
  };

  const finish = () => {
    onSuccess?.();
    setIsDeleting(false);
    setIsRunningFallback(false);
    handleOpenChange(false);
  };

  const handleConfirm = async () => {
    setIsDeleting(true);
    setErrorMessage(null);

    try {
      await onConfirm();
      toast.success(successMessage);
      finish();
      return;
    } catch (err) {
      const error = parseApiError(err);

      if (fallback?.when(error)) {
        setFallbackReason(error.message);
      } else if (isNotFoundError(error)) {
        toast.error(notFoundMessage);
        finish();
        return;
      } else {
        setErrorMessage(
          (error.code && errorMessages?.[error.code]) ||
            (error.status && errorMessages?.[error.status]) ||
            error.message,
        );
      }
    }

    setIsDeleting(false);
  };

  const handleFallback = async () => {
    if (!fallback) return;
    setIsRunningFallback(true);

    try {
      await fallback.onAction();
      toast.success(fallback.successMessage);
      finish();
    } catch (err) {
      toast.error(parseApiError(err).message);
      setIsRunningFallback(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
              <Trash2 className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-foreground">
                {title}
              </DialogTitle>
              {subtitle && (
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  {subtitle}
                </DialogDescription>
              )}
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="space-y-3.5 py-2 text-xs">
          {fallbackReason && fallback ? (
            <div className="p-4 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-950 dark:text-amber-200 flex flex-col gap-3">
              <div className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300 text-sm">
                <AlertTriangle className="size-5 shrink-0 text-amber-600" />
                {fallback.title}
              </div>
              <p className="leading-relaxed">{fallbackReason}</p>
              {fallback.description && (
                <p className="text-muted-foreground leading-relaxed">
                  {fallback.description}
                </p>
              )}
              <Button
                size="sm"
                variant="destructive"
                onClick={handleFallback}
                disabled={isRunningFallback}
                className="gap-1.5 h-8 text-xs self-end"
              >
                {isRunningFallback ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  fallback.actionIcon
                )}
                {fallback.actionLabel}
              </Button>
            </div>
          ) : (
            <>
              {children}

              {warning && (
                <div className="flex items-start gap-2 text-[11px] text-destructive bg-destructive/5 border border-destructive/15 rounded p-2.5 leading-relaxed">
                  <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                  <span>{warning}</span>
                </div>
              )}

              {confirmText && (
                <div className="flex flex-col gap-2">
                  <span className="text-muted-foreground">
                    Nhập{' '}
                    <strong className="font-mono text-foreground select-all">
                      {confirmText}
                    </strong>{' '}
                    để xác nhận:
                  </span>
                  <Input
                    value={typedText}
                    onChange={(e) => setTypedText(e.target.value)}
                    placeholder={confirmText}
                    className="font-mono text-xs h-9"
                    disabled={isDeleting}
                    autoFocus
                  />
                </div>
              )}

              {errorMessage && (
                <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive">
                  {errorMessage}
                </div>
              )}
            </>
          )}
        </DialogBody>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isBusy}
          >
            {fallbackReason ? 'Đóng' : cancelLabel}
          </Button>

          {!fallbackReason && (
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirm}
              disabled={isBusy || !isTypedConfirmed}
              className="font-medium gap-2"
            >
              {isDeleting && <Loader2 className="size-4 animate-spin" />}
              {isDeleting ? 'Đang xóa...' : confirmLabel}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
