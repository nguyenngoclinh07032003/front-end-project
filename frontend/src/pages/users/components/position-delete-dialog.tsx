import { useState } from 'react';
import { isNotFoundError, parseApiError } from '@/lib/api-error';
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
import { AlertTriangle, Loader2, Trash2, Users } from 'lucide-react';
import { Position } from '../types';
import { useDeletePosition } from '../api';

interface Props {
  position: Position | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  onViewUsersWithPosition?: (positionName: string) => void;
}

export function PositionDeleteDialog({
  position,
  open,
  onOpenChange,
  onSuccess,
  onViewUsersWithPosition,
}: Props) {
  const deleteMutation = useDeletePosition();
  const isDeleting = deleteMutation.isPending;
  const [inUseError, setInUseError] = useState<{
    userCount: number;
    commissionRuleCount?: number;
  } | null>(null);

  const handleClose = (newOpen: boolean) => {
    if (!newOpen) {
      setInUseError(null);
    }
    onOpenChange(newOpen);
  };

  const handleDelete = async () => {
    if (!position) return;

    setInUseError(null);

    try {
      // DELETE returns 204 No Content
      await deleteMutation.mutateAsync(position.id);
      toast.success(`Đã xóa chức vụ "${position.name}" thành công`);
      handleClose(false);
      onSuccess?.();
    } catch (err) {
      const error = parseApiError(err, 'Có lỗi xảy ra khi xóa chức vụ.');

      if (error.code === 'POSITION_IN_USE' || error.status === 422) {
        const details = error.details as
          | { userCount?: number; commissionRuleCount?: number }
          | undefined;
        setInUseError({
          userCount: details?.userCount ?? position.userCount ?? 1,
          commissionRuleCount: details?.commissionRuleCount ?? 0,
        });
        toast.error(
          error.message ||
            'Không thể xóa chức vụ đang được phân công cho nhân viên.',
        );
      } else if (isNotFoundError(error)) {
        toast.error('Chức vụ không tồn tại hoặc đã bị xóa trước đó.');
        handleClose(false);
        onSuccess?.();
      } else if (error.status === 403) {
        toast.error('Bạn không có quyền thực hiện thao tác này.');
      } else {
        toast.error(error.message);
      }
    }
  };

  if (!position) return null;

  const hasUsers = (position.userCount || 0) > 0 || Boolean(inUseError);
  const userCount = inUseError?.userCount ?? position.userCount ?? 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
              <Trash2 className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-foreground">
                Xóa chức vụ
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Hành động này không thể hoàn tác sau khi thực hiện.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="space-y-3 py-2">
          {hasUsers ? (
            <div className="p-3.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200 text-xs space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-semibold block mb-0.5">
                    Không thể xóa chức vụ này!
                  </strong>
                  <p className="text-muted-foreground text-[11px] leading-relaxed">
                    Hiện đang có{' '}
                    <strong className="text-foreground">{userCount} nhân viên</strong>{' '}
                    đang giữ chức vụ <strong>"{position.name}"</strong>. Vui lòng
                    chuyển họ sang chức vụ khác trước khi thực hiện xóa.
                  </p>
                </div>
              </div>

              {onViewUsersWithPosition && (
                <div className="pt-1 flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs gap-1.5 border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20"
                    onClick={() => {
                      handleClose(false);
                      onViewUsersWithPosition(position.name);
                    }}
                  >
                    <Users className="size-3.5" />
                    <span>Xem {userCount} nhân viên</span>
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground leading-relaxed">
              Bạn có chắc chắn muốn xóa chức vụ{' '}
              <strong className="text-foreground font-semibold">
                "{position.name}"
              </strong>{' '}
              khỏi hệ thống?
            </p>
          )}
        </DialogBody>

        <DialogFooter className="flex items-center justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleClose(false)}
            disabled={isDeleting}
          >
            {hasUsers ? 'Đóng' : 'Hủy'}
          </Button>
          {!hasUsers && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              disabled={isDeleting}
              className="gap-1.5"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Đang xóa...</span>
                </>
              ) : (
                <>
                  <Trash2 className="size-3.5" />
                  <span>Xác nhận xóa</span>
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
