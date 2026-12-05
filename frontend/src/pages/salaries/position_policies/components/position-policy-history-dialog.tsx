import { useState } from 'react';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ConfirmDeleteDialog } from '@/components/common/confirm-delete-dialog';
import { History, Loader2, Plus, Trash2 } from 'lucide-react';
import { usePositionPolicyHistory, useDeletePositionPolicy } from '../api';
import { formatSalaryDate, formatSalaryDateTime } from '../../common/formatters';
import type { PositionCurrentPolicyRow, PositionPolicy } from '../types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  positionRow: PositionCurrentPolicyRow | null;
  onAddNew: () => void;
}

function formatVnd(val?: number | null): string {
  if (val === null || val === undefined) return '—';
  return `${new Intl.NumberFormat('vi-VN').format(val)} ₫`;
}

export function PositionPolicyHistoryDialog({
  open,
  onOpenChange,
  positionRow,
  onAddNew,
}: Props) {
  const { data: history = [], isLoading, refetch } = usePositionPolicyHistory(
    positionRow?.position.id,
    { enabled: open && Boolean(positionRow) },
  );

  const deleteMutation = useDeletePositionPolicy();
  const [policyToDelete, setPolicyToDelete] = useState<PositionPolicy | null>(null);

  if (!positionRow) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="size-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <History className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-semibold text-foreground">
                  Lịch sử chính sách lương chức vụ
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                  <span>Chức vụ: <strong>{positionRow.position.name}</strong></span>
                  <Badge variant="outline" size="xs">{positionRow.position.roleCode}</Badge>
                </DialogDescription>
              </div>
            </div>

            <Button
              type="button"
              size="sm"
              variant="outline"
              className="gap-1 text-xs"
              onClick={() => {
                onOpenChange(false);
                onAddNew();
              }}
            >
              <Plus className="size-3" />
              <span>Đặt mức mới</span>
            </Button>
          </div>
        </DialogHeader>

        <DialogBody className="space-y-3 py-2 overflow-y-auto flex-1">
          {isLoading ? (
            <div className="flex items-center justify-center py-10 text-xs text-muted-foreground gap-2">
              <Loader2 className="size-4 animate-spin text-primary" />
              <span>Đang tải lịch sử chính sách...</span>
            </div>
          ) : history.length === 0 ? (
            <div className="p-8 text-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
              Chưa có bản ghi lịch sử chính sách nào cho chức vụ này.
            </div>
          ) : (
            <div className="space-y-2">
              {history.map((item, idx) => (
                <div
                  key={item.id}
                  className={`p-3 rounded-lg border text-xs space-y-2 transition-colors ${
                    idx === 0
                      ? 'border-primary/40 bg-primary/[0.03]'
                      : 'border-border bg-card'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">
                        Hiệu lực từ: {formatSalaryDate(item.effectiveDate)}
                      </span>
                      {idx === 0 && (
                        <Badge variant="secondary" size="xs" className="text-[9px] bg-primary/10 text-primary">
                          Đang áp dụng
                        </Badge>
                      )}
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="size-6 p-0 text-muted-foreground hover:text-destructive"
                      disabled={deleteMutation.isPending}
                      onClick={() => setPolicyToDelete(item)}
                      title="Xóa bản ghi này"
                    >
                      <Trash2 className="size-3" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 border-t border-border/50 text-[11px]">
                    <div>
                      <span className="text-muted-foreground block">Ngày thường:</span>
                      <strong className="font-mono text-foreground">{formatVnd(item.weekdayRate)}</strong>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Chủ nhật:</span>
                      <strong className="font-mono text-foreground">{formatVnd(item.sundayRate)}</strong>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Phụ cấp:</span>
                      <strong className="font-mono text-foreground">{formatVnd(item.allowance)}</strong>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Thưởng CC:</span>
                      <strong className="font-mono text-foreground">
                        {item.attendanceBonus !== null ? formatVnd(item.attendanceBonus) : 'Theo kỳ'}
                      </strong>
                    </div>
                  </div>

                  {item.note && (
                    <div className="text-[11px] text-muted-foreground bg-muted/40 p-1.5 rounded italic">
                      "{item.note}"
                    </div>
                  )}

                  {item.createdAt && (
                    <div className="text-[10px] text-muted-foreground font-mono text-right">
                      Tạo lúc: {formatSalaryDateTime(item.createdAt)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </DialogBody>

        <DialogFooter className="pt-2 border-t border-border">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>

      <ConfirmDeleteDialog
        open={Boolean(policyToDelete)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setPolicyToDelete(null);
        }}
        title="Xóa bản ghi chính sách lương"
        subtitle={`Chức vụ: ${positionRow.position.name}`}
        warning="Bản ghi đã bị chốt trong bảng lương sẽ không thể xóa. Thao tác này không thể hoàn tác."
        successMessage="Đã xóa bản ghi chính sách."
        onConfirm={async () => {
          if (!policyToDelete) return;
          await deleteMutation.mutateAsync(policyToDelete.id);
        }}
        onSuccess={() => {
          void refetch();
        }}
      >
        <p className="text-foreground">
          Bạn có chắc muốn xóa bản ghi chính sách có hiệu lực từ{' '}
          <strong>
            {policyToDelete ? formatSalaryDate(policyToDelete.effectiveDate) : ''}
          </strong>
          ?
        </p>
      </ConfirmDeleteDialog>
    </Dialog>
  );
}
