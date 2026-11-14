import { ExternalLink, FileCheck, Loader2 } from 'lucide-react';
import { parseApiError } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useReceiptImage } from '../api/orders.queries';

interface ReceiptViewerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  attachmentId: number | null;
}

export function ReceiptViewerDialog({
  open,
  onOpenChange,
  attachmentId,
}: ReceiptViewerDialogProps) {
  const {
    data: imageUrl,
    isLoading,
    error,
    refetch,
    isFetching,
  } = useReceiptImage(attachmentId, open);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden">
        <DialogHeader className="p-4 pb-2 border-b border-border">
          <DialogTitle className="text-sm font-semibold flex items-center gap-2">
            <FileCheck className="size-4 text-primary" />
            Biên lai Hóa đơn Linh kiện Mua ngoài
          </DialogTitle>
          <DialogDescription className="text-xs">
            Ảnh chụp hóa đơn do KTV tải lên để đối soát chi phí phát sinh (Mã
            đính kèm #{attachmentId}).
          </DialogDescription>
        </DialogHeader>

        <div className="p-4 flex flex-col items-center justify-center min-h-[300px] bg-muted/20">
          {isLoading ? (
            <div className="flex flex-col items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-6 animate-spin text-primary" />
              Đang tải ảnh biên lai...
            </div>
          ) : error ? (
            <div role="alert" className="space-y-3 text-center text-sm">
              <p className="text-destructive">
                Không tải được biên lai: {parseApiError(error).message}
              </p>
              <Button
                variant="outline"
                disabled={isFetching}
                onClick={() => void refetch()}
              >
                Thử lại
              </Button>
            </div>
          ) : imageUrl ? (
            <div className="relative group w-full flex items-center justify-center">
              <img
                src={imageUrl}
                alt="Biên lai linh kiện mua ngoài"
                className="max-h-[400px] w-auto max-w-full rounded-lg shadow-xs object-contain border border-border"
              />
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Không tìm thấy ảnh biên lai
            </p>
          )}
        </div>

        <DialogFooter className="p-3 border-t border-border bg-muted/10 gap-2">
          {imageUrl && !error && (
            <Button
              variant="outline"
              size="sm"
              className="text-xs gap-1"
              onClick={() => window.open(imageUrl, '_blank')}
            >
              <ExternalLink className="size-3.5" />
              Mở ảnh gốc
            </Button>
          )}
          <Button
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-xs"
          >
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
