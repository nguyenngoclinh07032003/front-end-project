import { useMemo, useState } from 'react';
import {
  Card,
  CardFooter,
  CardTable,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Edit,
  Info,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '@/auth/context/auth-context';
import { useMinDelay } from '@/hooks/use-min-delay';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

import {
  AttendancePeriod,
  formatPeriodDate,
  formatPeriodMonth,
  formatVndCurrency,
} from '../types';
import { AttendancePeriodsTableSkeleton } from './attendance-periods-table-skeleton';
import { AttendancePeriodFormDialog } from './attendance-period-form-dialog';
import { AttendancePeriodDeleteDialog } from './attendance-period-delete-dialog';
import { useAttendancePeriods } from '../api';

export function AttendancePeriodsTable() {
  const { can, isAdmin, hasRole } = useAuth();
  const canManage = can('attendance.config.manage') || hasRole('admin') || isAdmin;

  // Year filter (default to current year, e.g. 2026)
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

  // Search filter
  const [search, setSearch] = useState('');

  // Dialog States
  const [formPeriod, setFormPeriod] = useState<AttendancePeriod | null>(null);
  const [cloneSourcePeriod, setCloneSourcePeriod] = useState<AttendancePeriod | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deletePeriod, setDeletePeriod] = useState<AttendancePeriod | null>(null);

  // TanStack Query: GET /attendance/periods?year=YYYY
  const {
    data: periods = [],
    isLoading,
    isFetching,
    refetch,
  } = useAttendancePeriods(selectedYear);

  // Min-delay handling for polished UX
  const { showInitialSkeleton, isTableLoading } = useMinDelay({
    isLoading,
    isFetching,
    hasData: periods.length > 0,
    triggerKey: [periods, selectedYear],
    options: {
      initialDelay: 600,
      subsequentDelay: 400,
    },
  });

  // Latest period in current dataset (sorted newest first)
  const latestPeriod = useMemo(() => {
    if (!periods || periods.length === 0) return null;
    return [...periods].sort((a, b) => {
      if (a.payYear !== b.payYear) return b.payYear - a.payYear;
      return b.payMonth - a.payMonth;
    })[0];
  }, [periods]);

  // Filter and sort periods (newest month on top)
  const filteredPeriods = useMemo(() => {
    let result = [...periods];

    // Sort descending by payYear, then payMonth
    result.sort((a, b) => {
      if (a.payYear !== b.payYear) return b.payYear - a.payYear;
      return b.payMonth - a.payMonth;
    });

    // Search query (matches month number, year, or note)
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter((p) => {
        const monthStr = `tháng ${p.payMonth}`;
        const monthNum = String(p.payMonth);
        const noteStr = p.note?.toLowerCase() || '';
        const creatorStr = p.createdBy?.fullName?.toLowerCase() || '';
        return (
          monthStr.includes(q) ||
          monthNum === q ||
          noteStr.includes(q) ||
          creatorStr.includes(q)
        );
      });
    }

    return result;
  }, [periods, search]);

  // Year choices for dropdown
  const yearOptions = useMemo(() => {
    const current = new Date().getFullYear();
    const years = [];
    for (let y = current - 2; y <= current + 3; y++) {
      years.push(y);
    }
    return years;
  }, []);

  if (showInitialSkeleton) {
    return <AttendancePeriodsTableSkeleton />;
  }

  return (
    <TooltipProvider delayDuration={200}>
      <Card className="border border-border shadow-xs overflow-hidden">
        {/* Unified Card Header */}
        <div className="p-4 border-b border-border flex items-center justify-between gap-3 bg-card flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="size-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs shrink-0">
              1
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  Chu kỳ tính lương & Thưởng chung
                </h3>
                <Badge variant="outline" className="text-[10px] py-0 px-1 font-mono text-muted-foreground">
                  {filteredPeriods.length} kỳ
                </Badge>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="size-3.5 text-muted-foreground hover:text-foreground cursor-pointer" />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-xs max-w-xs">
                    Mức thưởng chuyên cần CHUNG toàn công ty. Nhân sự có mức riêng sẽ ghi đè con số này.
                  </TooltipContent>
                </Tooltip>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Thiết lập chu kỳ tính công, mốc chốt và thưởng chuyên cần toàn công ty
              </p>
            </div>
          </div>

          {/* Action button */}
          <div className="shrink-0">
            {canManage ? (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setFormPeriod(null);
                  setCloneSourcePeriod(null);
                  setIsFormOpen(true);
                }}
                className="h-8 px-3 gap-1.5 text-xs font-medium"
              >
                <Plus className="size-3.5" />
                <span>Tạo kỳ</span>
              </Button>
            ) : (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span>
                    <Button
                      type="button"
                      size="sm"
                      disabled
                      className="h-8 px-3 gap-1.5 text-xs font-medium opacity-60 cursor-not-allowed"
                    >
                      <Plus className="size-3.5" />
                      <span>Tạo kỳ</span>
                    </Button>
                  </span>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs max-w-xs">
                  Cần quyền quản lý kỳ lương để tạo kỳ mới.
                </TooltipContent>
              </Tooltip>
            )}
          </div>
        </div>

        {/* Compact Filter Strip */}
        <div className="px-4 py-2 bg-muted/20 border-b border-border flex items-center justify-between gap-2.5 flex-wrap">
          {/* Year Selector */}
          <div className="flex items-center gap-1 rounded-md border border-border p-0.5 bg-background">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-6 text-muted-foreground hover:text-foreground"
              onClick={() => setSelectedYear((prev) => prev - 1)}
              title="Năm trước"
            >
              <ChevronLeft className="size-3" />
            </Button>

            <Select
              value={String(selectedYear)}
              onValueChange={(val) => setSelectedYear(Number(val))}
            >
              <SelectTrigger className="h-6 border-none bg-transparent shadow-none font-semibold text-xs px-1.5 min-w-[85px] focus:ring-0">
                <SelectValue placeholder="Chọn năm" />
              </SelectTrigger>
              <SelectContent>
                {yearOptions.map((y) => (
                  <SelectItem key={y} value={String(y)} className="text-xs">
                    Năm {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-6 text-muted-foreground hover:text-foreground"
              onClick={() => setSelectedYear((prev) => prev + 1)}
              title="Năm tiếp theo"
            >
              <ChevronRight className="size-3" />
            </Button>
          </div>

          {/* Search & Refresh */}
          <div className="flex items-center gap-1.5">
            <div className="relative w-36 sm:w-44">
              <Search className="size-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Tìm theo tháng, ghi chú..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-7 pl-7 pr-6 text-xs bg-background"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => void refetch()}
              disabled={isTableLoading}
              className="size-7 text-muted-foreground hover:text-foreground"
              title="Làm mới"
            >
              <RefreshCw
                className={`size-3 ${isTableLoading ? 'animate-spin text-primary' : ''}`}
              />
            </Button>
          </div>
        </div>

        {/* Table Content */}
        <CardTable>
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-muted">
                  <th className="py-2.5 px-4 min-w-[130px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                    Kỳ
                  </th>
                  <th className="py-2.5 px-4 min-w-[210px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                    Khoảng thời gian
                  </th>
                  <th className="py-2.5 px-4 min-w-[130px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider text-center">
                    Ca tối thiểu
                  </th>
                  <th className="py-2.5 px-4 min-w-[140px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider text-center">
                    Mức thưởng
                  </th>
                  <th className="py-2.5 px-4 min-w-[130px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider text-center">
                    Vi phạm tối đa
                  </th>
                  <th className="py-2.5 px-4 min-w-[110px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider text-center">
                    Chủ nhật (CN)
                  </th>
                  <th className="py-2.5 px-4 min-w-[130px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider text-center">
                    Bảng lương
                  </th>
                  <th className="py-2.5 px-4 min-w-[160px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                    Ghi chú
                  </th>
                  <th className="py-2.5 px-4 min-w-[110px] text-center font-bold text-foreground text-xs uppercase tracking-wider">
                    Thao tác
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {filteredPeriods.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <div className="size-10 rounded-full bg-muted flex items-center justify-center">
                          <Calendar className="size-5 text-muted-foreground" />
                        </div>
                        <p className="font-medium text-foreground">
                          {search.trim()
                            ? 'Không tìm thấy kỳ tính lương phù hợp với từ khóa'
                            : `Chưa có kỳ tính lương nào trong năm ${selectedYear}`}
                        </p>
                        <p className="text-xs text-muted-foreground max-w-sm">
                          {search.trim()
                            ? 'Vui lòng thử tìm kiếm với từ khóa khác hoặc xóa bộ lọc.'
                            : canManage
                              ? 'Bấm nút "Tạo kỳ mới" ở góc trên để thiết lập kỳ tính lương đầu tiên cho năm này.'
                              : 'Vui lòng liên hệ Kế toán trưởng hoặc Quản trị viên để khởi tạo kỳ tính lương.'}
                        </p>
                        {canManage && !search.trim() && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              setFormPeriod(null);
                              setCloneSourcePeriod(null);
                              setIsFormOpen(true);
                            }}
                            className="mt-2 text-xs"
                          >
                            <Plus className="size-3.5 mr-1" />
                            Tạo kỳ Tháng {new Date().getMonth() + 1}/{selectedYear}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredPeriods.map((period) => {
                    const hasPayroll = (period.payrollCount || 0) > 0;

                    return (
                      <tr
                        key={period.id}
                        className="hover:bg-muted/40 transition-colors group"
                      >
                        {/* 1. Kỳ */}
                        <td className="py-3 px-4 min-w-[130px] border-e border-border font-semibold text-foreground">
                          <div className="flex items-center gap-2">
                            <Badge
                              variant="outline"
                              className="font-bold bg-primary/5 text-primary border-primary/20 text-xs px-2 py-0.5"
                            >
                              {formatPeriodMonth(period.payMonth, period.payYear)}
                            </Badge>
                          </div>
                        </td>

                        {/* 2. Khoảng thời gian */}
                        <td className="py-3 px-4 min-w-[210px] border-e border-border">
                          <div className="flex flex-col gap-0.5">
                            <span className="font-mono font-medium text-foreground text-xs">
                              {formatPeriodDate(period.periodStart)} –{' '}
                              {formatPeriodDate(period.periodEnd)}
                            </span>
                            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                              <Clock className="size-3 text-muted-foreground shrink-0" />
                              Chu kỳ chốt công tháng {period.payMonth}
                            </span>
                          </div>
                        </td>

                        {/* 3. Ca tối thiểu (clarified: ca, not days) */}
                        <td className="py-3 px-4 min-w-[130px] border-e border-border text-center">
                          <Badge
                            variant="secondary"
                            className="font-semibold text-xs px-2 py-0.5 bg-muted text-foreground"
                          >
                            {period.minShiftsForBonus} ca
                          </Badge>
                        </td>

                        {/* 4. Mức thưởng (formatted currency) */}
                        <td className="py-3 px-4 min-w-[140px] border-e border-border text-center">
                          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-xs">
                            {formatVndCurrency(period.bonusAmount)}
                          </span>
                        </td>

                        {/* 5. Vi phạm tối đa (clarified: so lan, not fine amount) */}
                        <td className="py-3 px-4 min-w-[130px] border-e border-border text-center">
                          <Badge
                            variant="outline"
                            className="font-medium text-xs px-2 py-0.5 border-amber-500/30 text-amber-700 dark:text-amber-400 bg-amber-500/5"
                          >
                            {period.maxErrorsForAllowance} lần
                          </Badge>
                        </td>

                        {/* 6. Ca chủ nhật */}
                        <td className="py-3 px-4 min-w-[110px] border-e border-border text-center">
                          {period.countSundayInBonus ? (
                            <Badge
                              variant="outline"
                              className="text-[11px] font-medium border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10"
                            >
                              ✓ Tính CN
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              className="text-[11px] font-normal text-muted-foreground border-border bg-muted/30"
                            >
                              Không tính
                            </Badge>
                          )}
                        </td>

                        {/* 7. Bảng lương (payrollCount) */}
                        <td className="py-3 px-4 min-w-[130px] border-e border-border text-center">
                          {hasPayroll ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 cursor-help">
                                  <Lock className="size-3 shrink-0" />
                                  {period.payrollCount} dòng
                                </span>
                              </TooltipTrigger>
                              <TooltipContent side="top" className="text-xs max-w-xs">
                                Đã có {period.payrollCount} dòng bảng lương chốt theo kỳ này. Tham số đã sinh ra tiền thật. Nút xoá bị khoá.
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            <span className="text-muted-foreground font-mono">—</span>
                          )}
                        </td>

                        {/* 8. Ghi chú */}
                        <td className="py-3 px-4 min-w-[160px] border-e border-border">
                          {period.note ? (
                            <span className="text-xs text-foreground/80 line-clamp-1" title={period.note}>
                              {period.note}
                            </span>
                          ) : (
                            <span className="text-muted-foreground italic text-[11px]">
                              Không có
                            </span>
                          )}
                        </td>

                        {/* 9. Thao tác */}
                        <td className="py-3 px-4 min-w-[110px]">
                          <div className="flex items-center justify-center gap-1">
                            {/* Sao chép kỳ */}
                            {canManage && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-7 text-muted-foreground hover:text-primary"
                                    onClick={() => {
                                      setCloneSourcePeriod(period);
                                      setFormPeriod(null);
                                      setIsFormOpen(true);
                                    }}
                                  >
                                    <Copy className="size-3.5" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent side="top" className="text-xs">
                                  Sao chép tham số sang kỳ mới
                                </TooltipContent>
                              </Tooltip>
                            )}

                            {/* Sửa kỳ */}
                            {canManage ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className={`size-7 ${
                                      hasPayroll
                                        ? 'text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                                        : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                    onClick={() => {
                                      setCloneSourcePeriod(null);
                                      setFormPeriod(period);
                                      setIsFormOpen(true);
                                    }}
                                  >
                                    <Edit className="size-3.5" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent side="top" className="text-xs">
                                  {hasPayroll
                                    ? 'Sửa kỳ đã chốt lương (Cần xác nhận cảnh báo)'
                                    : 'Chỉnh sửa kỳ tính lương'}
                                </TooltipContent>
                              </Tooltip>
                            ) : null}

                            {/* Xoá kỳ */}
                            {canManage ? (
                              hasPayroll ? (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <span>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        disabled
                                        className="size-7 text-muted-foreground/40 cursor-not-allowed"
                                      >
                                        <Trash2 className="size-3.5" />
                                      </Button>
                                    </span>
                                  </TooltipTrigger>
                                  <TooltipContent side="top" className="text-xs max-w-xs text-destructive">
                                    Không thể xóa: Kỳ đã có {period.payrollCount} dòng bảng lương chốt.
                                  </TooltipContent>
                                </Tooltip>
                              ) : (
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      className="size-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                      onClick={() => setDeletePeriod(period)}
                                    >
                                      <Trash2 className="size-3.5" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent side="top" className="text-xs">
                                    Xóa kỳ tính lương
                                  </TooltipContent>
                                </Tooltip>
                              )
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardTable>

        {/* Card Footer */}
        <CardFooter className="py-3 px-6 border-t border-border flex justify-between items-center text-xs text-muted-foreground">
          <div>
            Hiển thị <span className="font-semibold text-foreground">{filteredPeriods.length}</span> kỳ trong năm{' '}
            <span className="font-semibold text-foreground">{selectedYear}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="inline-block size-2 rounded-full bg-emerald-500" />
            <span>Dữ liệu đồng bộ trực tiếp với máy chủ</span>
          </div>
        </CardFooter>
      </Card>

      {/* Form Dialog (Create / Edit / Clone) */}
      <AttendancePeriodFormDialog
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
        period={formPeriod}
        cloneSource={cloneSourcePeriod}
        latestPeriod={latestPeriod}
      />

      {/* Delete Dialog */}
      <AttendancePeriodDeleteDialog
        open={Boolean(deletePeriod)}
        onOpenChange={(open) => !open && setDeletePeriod(null)}
        period={deletePeriod}
      />
    </TooltipProvider>
  );
}
