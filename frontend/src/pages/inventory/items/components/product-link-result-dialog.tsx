import { AlertCircle, CheckCircle2, ChevronRight, Info, Loader2 } from 'lucide-react';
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
import { ScrollArea } from '@/components/ui/scroll-area';
import type { ProductLinkBulkResponse } from '../../types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  result: ProductLinkBulkResponse | null;
  onContinueRemaining?: () => void;
  isContinuing?: boolean;
}

export function ProductLinkResultDialog({
  open,
  onOpenChange,
  result,
  onContinueRemaining,
  isContinuing,
}: Props) {
  if (!result) return null;

  const hasFailed = result.failed && result.failed.length > 0;
  const hasRemaining = result.remaining > 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(val) => {
        if (!isContinuing) onOpenChange(val);
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle className="flex items-center gap-2 text-base">
            <CheckCircle2 className="size-5 text-emerald-500" />
            Kết quả liên kết hàng loạt
          </DialogTitle>
          <DialogDescription className="text-xs">
            Tổng yêu cầu: <strong>{result.requested}</strong> món
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4 py-3 text-xs">
          {/* Summary grid */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-2.5 text-center">
              <span className="block text-[11px] text-muted-foreground">Đã liên kết</span>
              <span className="font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">
                {result.created}
              </span>
            </div>
            <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-2.5 text-center">
              <span className="block text-[11px] text-muted-foreground">Đã nối trước đó</span>
              <span className="font-mono text-lg font-bold text-blue-600 dark:text-blue-400">
                {result.alreadyLinked}
              </span>
            </div>
            <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-2.5 text-center">
              <span className="block text-[11px] text-muted-foreground">Không thành công</span>
              <span className="font-mono text-lg font-bold text-destructive">
                {result.failed?.length ?? 0}
              </span>
            </div>
            <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-2.5 text-center">
              <span className="block text-[11px] text-muted-foreground">Chưa xử lý</span>
              <span className="font-mono text-lg font-bold text-amber-600 dark:text-amber-400">
                {result.remaining}
              </span>
            </div>
          </div>

          {/* Text summary */}
          <p className="text-xs leading-relaxed text-muted-foreground">
            Đã liên kết <strong>{result.created}</strong> món.
            {result.alreadyLinked > 0 && (
              <> <strong>{result.alreadyLinked}</strong> món đã liên kết từ trước.</>
            )}
            {hasFailed && (
              <> <strong className="text-destructive">{result.failed.length}</strong> món không liên kết được.</>
            )}
          </p>

          {/* Failed items list */}
          {hasFailed && (
            <div className="space-y-1.5 rounded-lg border border-destructive/25 bg-destructive/5 p-3">
              <div className="flex items-center gap-1.5 font-semibold text-destructive">
                <AlertCircle className="size-4 shrink-0" />
                <span>Chi tiết các món không liên kết được:</span>
              </div>
              <ScrollArea className="max-h-40">
                <div className="space-y-1 pr-3 pt-1">
                  {result.failed.map((f, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 border-b border-destructive/10 pb-1 text-[11px] last:border-0"
                    >
                      <span className="shrink-0 font-mono font-bold text-foreground">
                        {f.itemCode ?? `#${f.itemId}`}
                      </span>
                      <span className="text-muted-foreground">{f.message}</span>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          )}

          {/* Remaining banner */}
          {hasRemaining && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-amber-800 dark:text-amber-300">
              <Info className="mt-0.5 size-4 shrink-0" />
              <div className="space-y-1">
                <p className="font-semibold">
                  Chưa xong: Còn {result.remaining} món chưa xử lý
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Hệ thống xử lý tối đa 200 món mỗi lần. Bạn hãy bấm tiếp tục để nối lô tiếp theo.
                </p>
              </div>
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
            disabled={isContinuing}
          >
            Đóng
          </Button>

          {hasRemaining && onContinueRemaining && (
            <Button
              type="button"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={onContinueRemaining}
              disabled={isContinuing}
            >
              {isContinuing ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <ChevronRight className="size-3.5" />
              )}
              Nối tiếp {Math.min(result.remaining, 200)} món
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
