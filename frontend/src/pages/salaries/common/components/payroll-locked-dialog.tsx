import { Link } from 'react-router';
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
import {
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  Lock,
  Plus,
  ShieldAlert,
} from 'lucide-react';
import { PayrollLockDetails } from '../types';
import { formatSalaryDate, getNextDayIsoDate } from '../formatters';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actionType?: 'create' | 'update' | 'delete';
  itemTitle?: string; // e.g. "mức lương cơ bản", "đơn giá ca", "mức phụ cấp trách nhiệm"
  actionLabel?: string; // Alias for flexibility
  resourceName?: string; // Alias for flexibility
  details: PayrollLockDetails | null;
  onAddNewRate?: (suggestedDate: string) => void;
}

export function PayrollLockedDialog({
  open,
  onOpenChange,
  actionType,
  itemTitle,
  actionLabel,
  resourceName,
  details,
  onAddNewRate,
}: Props) {
  if (!details) return null;

  const resolvedActionType =
    actionType ||
    (actionLabel?.toLowerCase().includes('xóa')
      ? 'delete'
      : actionLabel?.toLowerCase().includes('thêm')
        ? 'create'
        : 'update');

  const resolvedItemTitle = itemTitle || resourceName || 'tham số lương';

  const actionVerb =
    resolvedActionType === 'create'
      ? 'thêm mới'
      : resolvedActionType === 'delete'
        ? 'xóa'
        : 'chỉnh sửa';

  const effectiveFormatted = formatSalaryDate(details.effectiveDate);
  const earliestAllowedAfterFormatted = formatSalaryDate(details.earliestAllowedAfter);
  const suggestedNextDate = details.earliestAllowedAfter
    ? getNextDayIsoDate(details.earliestAllowedAfter)
    : '';

  const hasUnconfiguredPeriod = details.blockingPeriods?.some(
    (p) => p.fromPeriodConfig === false,
  );

  const handleOpenAddForm = () => {
    onOpenChange(false);
    if (onAddNewRate && suggestedNextDate) {
      onAddNewRate(suggestedNextDate);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Lock className="size-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold text-foreground">
                Không {actionVerb} được {resolvedItemTitle}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Dữ liệu đã nằm trong kỳ lương đã chốt và chi trả cho nhân viên
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="space-y-4 py-2 text-xs leading-relaxed">
          {/* 1. Thông báo mức ngày hiệu lực */}
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 space-y-2 text-amber-950 dark:text-amber-200">
            <div className="flex items-start gap-2 font-medium">
              <AlertTriangle className="size-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Không thể {actionVerb} {resolvedItemTitle}{' '}
                {details.effectiveDate && (
                  <>có hiệu lực từ ngày <strong>{effectiveFormatted}</strong></>
                )}.
              </span>
            </div>

            {/* 2. Chi tiết các kỳ lương đã chốt phủ lên ngày đó */}
            {details.blockingPeriods && details.blockingPeriods.length > 0 && (
              <div className="pt-1 border-t border-amber-500/20 text-xs">
                <p className="font-semibold text-foreground/90 mb-1">
                  Đã có {details.blockingCount || details.blockingPeriods.length} kỳ lương chốt theo con số này:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  {details.blockingPeriods.map((bp, i) => (
                    <li key={i}>
                      Kỳ lương <strong>{bp.payMonth}/{bp.payYear}</strong> (kết thúc{' '}
                      {formatSalaryDate(bp.periodEnd)}) — số tiền đã nằm trên phiếu lương thực tế.
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* 3. Lối đi tiếp: Thêm một mức mới sau earliestAllowedAfter */}
          {details.earliestAllowedAfter && (
            <div className="rounded-lg border border-primary/20 bg-primary/5 p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-primary">
                <Plus className="size-4" />
                <span>Giải pháp xử lý: Thêm một mức mới</span>
              </div>
              <p className="text-muted-foreground">
                Để thay đổi giá trị từ thời điểm này về sau, vui lòng <strong>thêm một mức mới</strong> với ngày hiệu lực sau ngày{' '}
                <strong className="text-foreground">{earliestAllowedAfterFormatted}</strong> (gợi ý từ ngày{' '}
                <strong className="text-primary">{formatSalaryDate(suggestedNextDate)}</strong>).
              </p>
            </div>
          )}

          {/* 4. Cảnh báo nếu có kỳ chưa cấu hình chính thức (fromPeriodConfig === false) */}
          {hasUnconfiguredPeriod && (
            <div className="rounded-md border border-border bg-muted/40 p-3 text-[11px] text-muted-foreground flex items-start justify-between gap-2">
              <div className="flex items-start gap-1.5">
                <ShieldAlert className="size-3.5 text-muted-foreground shrink-0 mt-0.5" />
                <span>
                  Một số kỳ lương chưa được cấu hình trong <strong>Kỳ tính lương</strong>, nên hệ thống tạm ước lượng ngày kết thúc là cuối tháng. Hãy cấu hình kỳ đó để có mốc chính xác.
                </span>
              </div>
              <Link
                to="/salaries/config/periods"
                className="text-primary hover:underline font-medium inline-flex items-center gap-0.5 shrink-0"
                onClick={() => onOpenChange(false)}
              >
                Cấu hình <ExternalLink className="size-3" />
              </Link>
            </div>
          )}
        </DialogBody>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Đóng
          </Button>

          {onAddNewRate && suggestedNextDate && (
            <Button
              type="button"
              onClick={handleOpenAddForm}
              className="gap-1.5 font-medium"
            >
              <span>Thêm mức mới từ {formatSalaryDate(suggestedNextDate)}</span>
              <ArrowRight className="size-4" />
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
