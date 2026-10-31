import { Calendar, CheckCircle2, FileText, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { PayrollPeriod, PayrollViewMode } from '../types';
import { formatDateVi, formatVnd } from '../utils/payroll-formatters';

interface PayrollPeriodBannerProps {
  period?: PayrollPeriod | null;
  mode: PayrollViewMode;
  closedCount?: number;
  totalRows?: number;
}

export function PayrollPeriodBanner({
  period,
  mode,
  closedCount = 0,
  totalRows = 0,
}: PayrollPeriodBannerProps) {
  if (!period) return null;

  const bonusAmountFormatted = formatVnd(period.bonusAmount);

  return (
    <div className="relative overflow-hidden rounded-xl border border-primary/20 bg-gradient-to-r from-primary/5 via-primary/[0.02] to-background p-4 shadow-xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Period Dates & Rules */}
        <div className="flex items-start sm:items-center gap-3">
          <div className="size-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
            <Calendar className="size-5" />
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-foreground tracking-tight">
                Kỳ {formatDateVi(period.periodStart)} – {formatDateVi(period.periodEnd)}
              </span>
              <span className="text-muted-foreground hidden sm:inline">·</span>
              <span className="text-xs text-muted-foreground">
                (Tháng {period.payMonth}/{period.payYear})
              </span>

              {mode === 'preview' ? (
                <Badge
                  variant="outline"
                  className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 text-[11px] font-medium"
                >
                  <FileText className="size-3 mr-1" />
                  Bản nháp xem trước (Draft)
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[11px] font-medium"
                >
                  <CheckCircle2 className="size-3 mr-1" />
                  Kỳ lương đã chốt
                </Badge>
              )}
            </div>

            {/* Clear Rules Summary */}
            <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 leading-relaxed">
              <span className="inline-flex items-center gap-1">
                <Sparkles className="size-3 text-amber-500" />
                Đủ <strong>{period.minShiftsForBonus} ca</strong> được thưởng <strong>mức chung</strong>{' '}
                <strong className="text-foreground">{bonusAmountFormatted}</strong>
              </span>
              <span className="text-muted-foreground/60">·</span>
              <span>
                Quá <strong>{period.maxErrorsForAllowance} lần</strong> vi phạm mất phụ cấp
              </span>
              <span className="text-muted-foreground/60">·</span>
              <span>
                Ca Chủ nhật {period.countSundayInBonus ? 'CÓ' : 'KHÔNG'} tính vào số ca xét thưởng
              </span>
            </div>
          </div>
        </div>

        {/* Quick status counters */}
        <div className="flex items-center gap-2 self-start lg:self-center shrink-0">
          {mode === 'preview' && totalRows > 0 && (
            <div className="text-xs text-muted-foreground bg-card border border-border px-3 py-1.5 rounded-md shadow-2xs">
              Đã chốt: <strong className="text-foreground">{closedCount}</strong> / {totalRows} người
            </div>
          )}
          {mode === 'closed' && (
            <div className="text-xs text-muted-foreground bg-card border border-border px-3 py-1.5 rounded-md shadow-2xs">
              Tổng số người đã chốt:{' '}
              <strong className="text-emerald-600 dark:text-emerald-400 font-semibold">
                {totalRows}
              </strong>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
