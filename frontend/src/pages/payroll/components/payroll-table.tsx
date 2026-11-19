import { useMemo } from 'react';
import {
  Check,
  MessageSquare,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardTable } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { QuickMoneyInput } from '@/components/ui/quick-money-input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import {
  PayrollClosedRow,
  PayrollPeriod,
  PayrollPreviewRow,
  PayrollViewMode,
} from '../types';
import {
  calculateColumnTotals,
  calculateRowPreview,
} from '../utils/payroll-calc';
import {
  formatShifts,
  formatVnd,
} from '../utils/payroll-formatters';
import { PayrollWarningBadge } from './payroll-warning-badge';

interface PayrollTableProps {
  mode: PayrollViewMode;
  period?: PayrollPeriod | null;
  rows: (PayrollPreviewRow | PayrollClosedRow)[];
  selectedUserIds: Set<number>;
  onToggleSelectUser: (userId: number) => void;
  onToggleSelectAll: () => void;
  manualInputs: Record<
    number,
    { advance: number; commissionBonus: number; note?: string }
  >;
  onManualInputChange: (
    userId: number,
    field: 'advance' | 'commissionBonus' | 'note',
    val: any,
  ) => void;
}

export function PayrollTable({
  mode,
  period,
  rows,
  selectedUserIds,
  onToggleSelectUser,
  onToggleSelectAll,
  manualInputs,
  onManualInputChange,
}: PayrollTableProps) {
  const isPreviewMode = mode === 'preview';

  // Determine selectable rows (only non-closed rows in preview mode)
  const eligibleRows = useMemo(() => {
    if (!isPreviewMode) return [];
    return rows.filter((r) => {
      const isAlreadyClosed = 'alreadyClosed' in r && Boolean(r.alreadyClosed);
      return !isAlreadyClosed;
    });
  }, [rows, isPreviewMode]);

  const isAllSelected =
    eligibleRows.length > 0 &&
    eligibleRows.every((r) => selectedUserIds.has(r.user.id));
  const isSomeSelected =
    eligibleRows.some((r) => selectedUserIds.has(r.user.id)) && !isAllSelected;

  // Compute column totals taking manual inputs into account
  const columnTotals = useMemo(() => {
    return calculateColumnTotals(rows, manualInputs);
  }, [rows, manualInputs]);

  return (
    <Card className="border border-border shadow-xs overflow-hidden">
      <CardTable>
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider select-none">
                {/* Checkbox */}
                {isPreviewMode && (
                  <th className="py-3 px-3 w-10 text-center">
                    <Checkbox
                      checked={
                        isAllSelected
                          ? true
                          : isSomeSelected
                            ? 'indeterminate'
                            : false
                      }
                      onCheckedChange={onToggleSelectAll}
                      disabled={eligibleRows.length === 0}
                      aria-label="Chọn tất cả để chốt"
                      className="size-4"
                    />
                  </th>
                )}

                {/* Nhân sự */}
                <th className="py-3 px-4 min-w-[180px] border-r border-border/40">
                  Nhân viên
                </th>

                {/* Chức vụ */}
                <th className="py-3 px-3 min-w-[130px] border-r border-border/40">
                  Chức vụ
                </th>

                {/* Ngày thường */}
                <th className="py-3 px-3 min-w-[140px] text-right">
                  Ca thường
                </th>

                {/* Chủ nhật */}
                <th className="py-3 px-3 min-w-[140px] text-right">
                  Ca Chủ nhật
                </th>

                {/* Tổng tiền ca */}
                <th className="py-3 px-3 min-w-[130px] text-right bg-muted/20 font-bold text-foreground">
                  Tiền ca
                </th>

                {/* Vi phạm */}
                <th className="py-3 px-3 min-w-[120px] text-right">
                  Vi phạm / Phạt
                </th>

                {/* Thưởng chuyên cần */}
                <th className="py-3 px-3 min-w-[140px] text-right">
                  Thưởng CC
                </th>

                {/* Phụ cấp trách nhiệm */}
                <th className="py-3 px-3 min-w-[160px] text-right">
                  Phụ cấp TN
                </th>

                {/* Hoa hồng (Nhập tay) */}
                <th className="py-3 px-3 min-w-[130px] text-right bg-amber-500/[0.03]">
                  Hoa hồng {isPreviewMode && <span className="text-amber-600 font-bold">*</span>}
                </th>

                {/* Tạm ứng (Nhập tay) */}
                <th className="py-3 px-3 min-w-[130px] text-right bg-amber-500/[0.03]">
                  Tạm ứng {isPreviewMode && <span className="text-amber-600 font-bold">*</span>}
                </th>

                {/* Tổng thu nhập */}
                <th className="py-3 px-3 min-w-[130px] text-right font-medium">
                  Tổng thu nhập
                </th>

                {/* Thực nhận */}
                <th className="py-3 px-4 min-w-[150px] text-right bg-emerald-500/[0.05] font-bold text-emerald-700 dark:text-emerald-400">
                  Thực nhận
                </th>

                {/* Cảnh báo / Trạng thái */}
                <th className="py-3 px-4 min-w-[170px] text-center border-l border-border/40">
                  Trạng thái & Cảnh báo
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {rows.map((row) => {
                const isPreviewRow = 'alreadyClosed' in row;
                const isClosed = isPreviewRow
                  ? Boolean((row as PayrollPreviewRow).alreadyClosed)
                  : true;
                const isSelected = selectedUserIds.has(row.user.id);
                const manual = manualInputs[row.user.id];

                // Active manual inputs or fallback to server values
                const currentAdvance =
                  manual !== undefined
                    ? manual.advance
                    : Number(row.advance || '0');
                const currentCommission =
                  manual !== undefined
                    ? manual.commissionBonus
                    : Number(row.commissionBonus || '0');
                const currentNote =
                  manual?.note !== undefined ? manual.note : row.note || '';

                // Live recalculate preview if manual input exists
                let displayIncome = row.totalIncome;
                let displayActual = row.actualReceived;

                if (isPreviewMode && isPreviewRow && !isClosed) {
                  const preview = calculateRowPreview(
                    row as PayrollPreviewRow,
                    currentAdvance,
                    currentCommission,
                  );
                  displayIncome = preview.totalIncome;
                  displayActual = preview.actualReceived;
                }

                // Check allowance reduction
                const allowanceRate = (row as any).allowanceRate;
                const respAllowance = row.responsibilityAllowance;
                const isAllowanceReduced =
                  allowanceRate !== null &&
                  allowanceRate !== undefined &&
                  allowanceRate !== respAllowance;

                const warnings = (row as any).warnings || [];

                return (
                  <tr
                    key={row.user.id}
                    className={`transition-colors hover:bg-muted/30 ${
                      isSelected ? 'bg-primary/[0.03]' : ''
                    } ${isClosed ? 'opacity-85' : ''}`}
                  >
                    {/* Checkbox */}
                    {isPreviewMode && (
                      <td className="py-3 px-3 text-center">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => onToggleSelectUser(row.user.id)}
                          disabled={isClosed}
                          aria-label={`Chọn ${row.user.fullName}`}
                          className="size-4"
                        />
                      </td>
                    )}

                    {/* Nhân viên */}
                    <td className="py-3 px-4 border-r border-border/40">
                      <div className="flex items-center gap-2.5">
                        <div className="size-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                          {row.user.fullName?.charAt(0) || 'U'}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="font-semibold text-foreground truncate max-w-[150px]">
                            {row.user.fullName}
                          </span>
                          <span className="text-[11px] text-muted-foreground font-mono truncate">
                            @{row.user.username}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Chức vụ */}
                    <td className="py-3 px-3 border-r border-border/40">
                      {row.position ? (
                        <Badge
                          variant="outline"
                          size="xs"
                          className="font-medium text-[11px] bg-primary/5 text-primary border-primary/20"
                        >
                          {row.position.name}
                        </Badge>
                      ) : (
                        <span className="text-[11px] text-muted-foreground italic">
                          Chưa có
                        </span>
                      )}
                    </td>

                    {/* Ca thường (Số ca + Đơn giá + Thành tiền) */}
                    <td className="py-3 px-3 text-right">
                      <div className="flex flex-col items-end">
                        <span className="font-semibold">
                          {formatShifts(row.totalWeekdayShifts)}
                        </span>
                        {isPreviewRow && (
                          <span className="text-[10px] text-muted-foreground font-mono flex items-center justify-end gap-1">
                            <span>× {formatVnd((row as PayrollPreviewRow).weekdayRate)}</span>
                            {(row as PayrollPreviewRow).rateSource?.weekday && (
                              <span className="text-[9px] italic">
                                ({(row as PayrollPreviewRow).rateSource?.weekday === 'USER' ? 'mức riêng' : (row as PayrollPreviewRow).rateSource?.weekday === 'POSITION' ? 'theo chức vụ' : ''})
                              </span>
                            )}
                          </span>
                        )}
                        <span className="text-[11px] font-mono text-foreground/80">
                          = {formatVnd(row.weekdayPay)}
                        </span>
                      </div>
                    </td>

                    {/* Ca Chủ nhật (Số ca + Đơn giá + Thành tiền) */}
                    <td className="py-3 px-3 text-right">
                      <div className="flex flex-col items-end">
                        <span className="font-semibold">
                          {formatShifts(row.totalSundayShifts)}
                        </span>
                        {isPreviewRow && (
                          <span className="text-[10px] text-muted-foreground font-mono flex items-center justify-end gap-1">
                            <span>× {formatVnd((row as PayrollPreviewRow).sundayRate)}</span>
                            {(row as PayrollPreviewRow).rateSource?.sunday && (
                              <span className="text-[9px] italic">
                                ({(row as PayrollPreviewRow).rateSource?.sunday === 'USER' ? 'mức riêng' : (row as PayrollPreviewRow).rateSource?.sunday === 'POSITION' ? 'theo chức vụ' : ''})
                              </span>
                            )}
                          </span>
                        )}
                        <span className="text-[11px] font-mono text-foreground/80">
                          = {formatVnd(row.sundayPay)}
                        </span>
                      </div>
                    </td>

                    {/* Tổng tiền ca */}
                    <td className="py-3 px-3 text-right bg-muted/20 font-bold font-mono text-foreground">
                      {formatVnd(row.totalShiftPay)}
                    </td>

                    {/* Vi phạm & Tiền phạt */}
                    <td className="py-3 px-3 text-right">
                      <div className="flex flex-col items-end">
                        <span className="text-muted-foreground">
                          {row.violationCount > 0 ? (
                            <span className="text-destructive font-medium">
                              {row.violationCount} lỗi
                            </span>
                          ) : (
                            '0 lỗi'
                          )}
                        </span>
                        <span className="font-mono text-[11px] text-destructive">
                          -{formatVnd(row.totalFine)}
                        </span>
                      </div>
                    </td>

                    {/* Thưởng chuyên cần */}
                    <td className="py-3 px-3 text-right">
                      {(() => {
                        const previewRow = isPreviewMode ? (row as PayrollPreviewRow) : null;
                        const override = previewRow?.attendanceBonusOverride;
                        const minShifts = period?.minShiftsForBonus ?? 24;
                        const isOverrideNonZero =
                          override !== undefined &&
                          override !== null &&
                          override !== '0.00' &&
                          override !== '0';
                        const isZeroBonusVal =
                          row.attendanceBonus === '0.00' || row.attendanceBonus === '0';
                        const isOverrideButInsufficient =
                          isOverrideNonZero && isZeroBonusVal;

                        return (
                          <div className="flex flex-col items-end gap-0.5">
                            {/* Shift line */}
                            {isOverrideButInsufficient ? (
                              <TooltipProvider delayDuration={150}>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <span className="text-[10px] text-amber-600 dark:text-amber-400 font-medium cursor-help">
                                      {formatShifts(row.bonusShifts)}/{minShifts} ca — chưa đủ điều kiện
                                    </span>
                                  </TooltipTrigger>
                                  <TooltipContent className="max-w-xs text-xs">
                                    Có mức riêng {formatVnd(override)} nhưng chưa đủ {minShifts} ca
                                    trong kỳ nên thực nhận 0 ₫.
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            ) : (
                              <span className="text-[11px] text-muted-foreground">
                                {formatShifts(row.bonusShifts)}
                              </span>
                            )}

                            {/* Amount line */}
                            <span className="font-mono text-foreground font-medium">
                              +{formatVnd(row.attendanceBonus)}
                            </span>

                            {/* Source note line (Draft mode only) */}
                            {isPreviewMode && override !== undefined && (
                              <div className="mt-0.5">
                                {override === null ? (
                                  <span className="text-[9px] text-muted-foreground/60">
                                    mức chung
                                  </span>
                                ) : override === '0.00' || override === '0' ? (
                                  <Badge
                                    variant="outline"
                                    className="text-[9px] py-0 px-1 font-medium text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/25"
                                  >
                                    mức riêng: không thưởng
                                  </Badge>
                                ) : isOverrideButInsufficient ? (
                                  <Badge
                                    variant="outline"
                                    className="text-[9px] py-0 px-1 font-medium text-muted-foreground bg-muted/40 border-border"
                                  >
                                    mức riêng ({formatVnd(override)})
                                  </Badge>
                                ) : (
                                  <Badge
                                    variant="outline"
                                    className="text-[9px] py-0 px-1 font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25"
                                  >
                                    mức riêng
                                  </Badge>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </td>

                    {/* Phụ cấp trách nhiệm */}
                    <td className="py-3 px-3 text-right">
                      <div className="flex flex-col items-end">
                        {isAllowanceReduced ? (
                          <TooltipProvider delayDuration={150}>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div className="flex flex-col items-end cursor-help">
                                  <div className="text-[11px] font-mono text-muted-foreground line-through">
                                    {formatVnd(allowanceRate)}
                                  </div>
                                  <div className="font-mono font-semibold text-destructive">
                                    → {formatVnd(respAllowance)}
                                  </div>
                                </div>
                              </TooltipTrigger>
                              <TooltipContent className="max-w-xs text-xs">
                                Bị cắt phụ cấp do có {row.violationCount} lần vi phạm
                                (giới hạn tối đa của kỳ là{' '}
                                {period?.maxErrorsForAllowance ?? 3} lần).
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        ) : (
                          <span className="font-mono text-foreground">
                            {formatVnd(respAllowance)}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Hoa hồng (Nhập tay) */}
                    <td className="py-3 px-3 text-right bg-amber-500/[0.03]">
                      {isPreviewMode && !isClosed ? (
                        <div className="flex items-center justify-end gap-1">
                          <QuickMoneyInput
                            value={currentCommission === 0 ? '' : currentCommission}
                            placeholder="0"
                            onChange={(val) => {
                              onManualInputChange(row.user.id, 'commissionBonus', val || 0);
                            }}
                            className="h-8 w-24 text-right text-xs font-mono px-2"
                            hideUnit={true}
                            showHelper={false}
                          />
                        </div>
                      ) : (
                        <span className="font-mono text-foreground">
                          {formatVnd(currentCommission)}
                        </span>
                      )}
                    </td>

                    {/* Tạm ứng (Nhập tay) & Note */}
                    <td className="py-3 px-3 text-right bg-amber-500/[0.03]">
                      <div className="flex items-center justify-end gap-1">
                        {isPreviewMode && !isClosed ? (
                          <>
                            <QuickMoneyInput
                              value={currentAdvance === 0 ? '' : currentAdvance}
                              placeholder="0"
                              onChange={(val) => {
                                onManualInputChange(row.user.id, 'advance', val || 0);
                              }}
                              className="h-8 w-24 text-right text-xs font-mono px-2"
                              hideUnit={true}
                              showHelper={false}
                            />
                            {/* Note popover */}
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className={`size-7 shrink-0 ${
                                    currentNote
                                      ? 'text-primary'
                                      : 'text-muted-foreground/60'
                                  }`}
                                  title="Ghi chú dòng chốt"
                                >
                                  <MessageSquare className="size-3.5" />
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-64 p-3 space-y-2">
                                <span className="text-xs font-semibold">
                                  Ghi chú cho {row.user.fullName}
                                </span>
                                <Input
                                  placeholder="VD: Thưởng dự án X, tạm ứng lần 2..."
                                  value={currentNote}
                                  onChange={(e) =>
                                    onManualInputChange(
                                      row.user.id,
                                      'note',
                                      e.target.value,
                                    )
                                  }
                                  className="text-xs"
                                  maxLength={500}
                                />
                              </PopoverContent>
                            </Popover>
                          </>
                        ) : (
                          <div className="flex items-center justify-end gap-1">
                            <span className="font-mono text-foreground">
                              {formatVnd(currentAdvance)}
                            </span>
                            {currentNote && (
                              <TooltipProvider delayDuration={150}>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <MessageSquare className="size-3 text-muted-foreground cursor-help" />
                                  </TooltipTrigger>
                                  <TooltipContent className="text-xs">
                                    {currentNote}
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            )}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Tổng thu nhập */}
                    <td className="py-3 px-3 text-right font-mono font-semibold text-foreground">
                      {formatVnd(displayIncome)}
                    </td>

                    {/* Thực nhận */}
                    <td className="py-3 px-4 text-right bg-emerald-500/[0.05] font-mono font-bold text-sm text-emerald-700 dark:text-emerald-400">
                      {formatVnd(displayActual)}
                    </td>

                    {/* Trạng thái & Cảnh báo */}
                    <td className="py-3 px-4 text-center border-l border-border/40">
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        {isClosed && (
                          <Badge
                            variant="secondary"
                            className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[11px] font-medium"
                          >
                            <Check className="size-3 mr-1" />
                            Đã chốt
                          </Badge>
                        )}

                        {warnings.map((code: any) => (
                          <PayrollWarningBadge key={code} code={code} />
                        ))}

                        {!isClosed && warnings.length === 0 && (
                          <Badge
                            variant="outline"
                            className="text-[11px] text-muted-foreground font-normal border-dashed"
                          >
                            Hợp lệ
                          </Badge>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>

            {/* Total Footer Row */}
            <tfoot>
              <tr className="border-t-2 border-border bg-muted/60 font-semibold text-xs text-foreground">
                {isPreviewMode && <td className="py-3.5 px-3"></td>}
                <td className="py-3.5 px-4 border-r border-border/40">
                  TỔNG CỘNG ({columnTotals.count} người)
                </td>
                <td className="py-3.5 px-3 border-r border-border/40"></td>
                <td className="py-3.5 px-3 text-right font-mono">
                  {formatShifts(columnTotals.totalWeekdayShifts)}
                </td>
                <td className="py-3.5 px-3 text-right font-mono">
                  {formatShifts(columnTotals.totalSundayShifts)}
                </td>
                <td className="py-3.5 px-3 text-right bg-muted/30 font-mono font-bold">
                  {formatVnd(columnTotals.totalShiftPay)}
                </td>
                <td className="py-3.5 px-3 text-right font-mono text-destructive">
                  -{formatVnd(columnTotals.totalFine)}
                </td>
                <td className="py-3.5 px-3 text-right font-mono text-foreground">
                  +{formatVnd(columnTotals.totalAttendanceBonus)}
                </td>
                <td className="py-3.5 px-3 text-right font-mono text-foreground">
                  {formatVnd(columnTotals.totalResponsibilityAllowance)}
                </td>
                <td className="py-3.5 px-3 text-right font-mono text-foreground bg-amber-500/[0.04]">
                  {formatVnd(columnTotals.totalCommissionBonus)}
                </td>
                <td className="py-3.5 px-3 text-right font-mono text-foreground bg-amber-500/[0.04]">
                  {formatVnd(columnTotals.totalAdvance)}
                </td>
                <td className="py-3.5 px-3 text-right font-mono font-bold text-foreground">
                  {formatVnd(columnTotals.totalIncome)}
                </td>
                <td className="py-3.5 px-4 text-right bg-emerald-500/10 font-mono font-bold text-sm text-emerald-700 dark:text-emerald-400">
                  {formatVnd(columnTotals.totalActualReceived)}
                </td>
                <td className="py-3.5 px-4 text-center border-l border-border/40 text-muted-foreground text-[11px] font-normal">
                  —
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </CardTable>
    </Card>
  );
}
