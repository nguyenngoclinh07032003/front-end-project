import { Calendar, Coins, User } from 'lucide-react';
import { ConfirmDeleteDialog } from '@/components/common/confirm-delete-dialog';
import { useDeleteViolation } from '../api';
import { ViolationItem, formatViolationDate, formatVndCurrency } from '../types';

interface Props {
  violation: ViolationItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function ViolationDeleteDialog({
  violation,
  open,
  onOpenChange,
  onSuccess,
}: Props) {
  const deleteMutation = useDeleteViolation();

  if (!violation) return null;

  return (
    <ConfirmDeleteDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Xác nhận xóa vi phạm"
      subtitle="Biên bản xử lý kỷ luật và tiền phạt"
      warning="Thao tác này không thể hoàn tác. Tiền phạt này sẽ không còn bị trừ vào kỳ tính lương của nhân sự."
      onConfirm={() => deleteMutation.mutateAsync(violation.id)}
      successMessage={`Đã xóa vi phạm của nhân viên "${violation.user.fullName}" thành công.`}
      notFoundMessage="Bản ghi vi phạm không tồn tại hoặc đã bị xóa trước đó."
      errorMessages={{
        403: 'Bạn không có quyền (violation.manage) để xóa bản ghi vi phạm.',
        422: 'Vi phạm thuộc kỳ đã chốt lương, không thể xóa.',
      }}
      onSuccess={onSuccess}
    >
      <p className="text-muted-foreground leading-relaxed">
        Bạn có chắc chắn muốn xóa bản ghi vi phạm của nhân viên{' '}
        <strong className="text-foreground font-semibold">
          {violation.user.fullName}
        </strong>{' '}
        không?
      </p>

      <div className="rounded-lg border border-border bg-muted/40 p-3.5 space-y-2">
        <div className="flex items-center justify-between text-foreground">
          <span className="flex items-center gap-1.5 text-muted-foreground font-medium">
            <User className="size-3.5" /> Nhân viên:
          </span>
          <span className="font-semibold">
            {violation.user.fullName} ({violation.user.username})
          </span>
        </div>

        <div className="flex items-center justify-between text-foreground">
          <span className="flex items-center gap-1.5 text-muted-foreground font-medium">
            <Calendar className="size-3.5" /> Ngày vi phạm:
          </span>
          <span className="font-mono">{formatViolationDate(violation.date)}</span>
        </div>

        <div className="flex items-center justify-between text-foreground">
          <span className="flex items-center gap-1.5 text-muted-foreground font-medium">
            <Coins className="size-3.5" /> Tiền phạt:
          </span>
          <span className="font-mono font-bold text-destructive">
            {formatVndCurrency(violation.fineAmount)}
          </span>
        </div>

        <div className="pt-2 border-t border-border/60 text-muted-foreground">
          <span className="font-medium text-foreground">Mô tả:</span>{' '}
          <span className="italic">"{violation.description}"</span>
        </div>
      </div>
    </ConfirmDeleteDialog>
  );
}
