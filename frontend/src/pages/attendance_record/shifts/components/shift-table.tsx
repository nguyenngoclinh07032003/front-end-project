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
  CalendarCheck,
  Clock,
  Edit,
  Loader2,
  Moon,
  Plus,
  Power,
  PowerOff,
  RefreshCw,
  Search,
  SunMedium,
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

import { Shift, formatShiftDuration, formatShiftTime } from '../types';
import { ShiftTableSkeleton } from './shift-table-skeleton';
import { ShiftFormDialog } from './shift-form-dialog';
import { ShiftDeleteDialog } from './shift-delete-dialog';
import { ShiftStatusDialog } from './shift-status-dialog';
import { useShifts } from '../api';

export function ShiftTable() {
  const { can, isAdmin, hasRole } = useAuth();
  const canManage = can('attendance.config.manage') || hasRole('admin') || isAdmin;

  // Dialog States
  const [formShift, setFormShift] = useState<Shift | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deleteShift, setDeleteShift] = useState<Shift | null>(null);
  const [statusShift, setStatusShift] = useState<Shift | null>(null);

  // Search & Filter States
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Query Backend API (GET /shifts)
  const {
    data: shifts = [],
    isLoading,
    isFetching,
    refetch,
  } = useShifts();

  // Min-delay handling for polished UX
  const { showInitialSkeleton, isTableLoading } = useMinDelay({
    isLoading,
    isFetching,
    hasData: shifts.length > 0,
    triggerKey: shifts,
    options: {
      initialDelay: 600,
      subsequentDelay: 400,
    },
  });

  // Filter shifts locally (backend returns all shifts, sorted by sortOrder)
  const filteredShifts = useMemo(() => {
    let result = [...shifts];

    // Status filter
    if (statusFilter === 'active') {
      result = result.filter((s) => s.isActive);
    } else if (statusFilter === 'inactive') {
      result = result.filter((s) => !s.isActive);
    }

    // Search query (matches code or name)
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter(
        (s) =>
          s.code.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.startTime.toLowerCase().includes(q) ||
          s.endTime.toLowerCase().includes(q),
      );
    }

    return result;
  }, [shifts, statusFilter, search]);

  if (showInitialSkeleton) {
    return <ShiftTableSkeleton />;
  }

  return (
    <TooltipProvider delayDuration={200}>
      <Card className="border border-border shadow-xs overflow-hidden">
        {/* Card Header with Search & Filters */}
        <div className="p-5 border-b border-border flex flex-col gap-3.5 bg-card w-full">
          <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative w-full sm:w-80">
              {isTableLoading ? (
                <Loader2 className="size-4 text-primary animate-spin absolute start-3 top-1/2 -translate-y-1/2" />
              ) : (
                <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
              )}
              <Input
                placeholder="Tìm theo tên hoặc mã ca..."
                className="ps-9 h-9 text-xs bg-background w-full"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search.length > 0 && (
                <Button
                  mode="icon"
                  variant="ghost"
                  className="absolute end-1 top-1/2 -translate-y-1/2 h-7 w-7 text-muted-foreground hover:text-foreground"
                  onClick={() => setSearch('')}
                >
                  <X className="size-3.5" />
                </Button>
              )}
            </div>

            {/* Actions Toolbar */}
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
              <Button
                variant="outline"
                size="sm"
                className="h-9 text-xs gap-1.5 px-3"
                onClick={() => refetch()}
                disabled={isTableLoading}
                title="Tải lại danh sách"
              >
                <RefreshCw
                  className={`size-3.5 ${isTableLoading ? 'animate-spin' : ''}`}
                />
                Tải lại
              </Button>

              {canManage && (
                <Button
                  variant="primary"
                  size="sm"
                  className="h-9 text-xs gap-1.5 px-3.5"
                  onClick={() => {
                    setFormShift(null);
                    setIsFormOpen(true);
                  }}
                >
                  <Plus className="size-4" />
                  <span>Thêm ca làm việc</span>
                </Button>
              )}
            </div>
          </div>

          {/* Row 2: Status Filter & Summary */}
          <div className="w-full flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <div className="flex items-center gap-2">
              <Select
                value={statusFilter}
                onValueChange={(val: any) => setStatusFilter(val)}
              >
                <SelectTrigger className="h-8.5 text-xs w-44 bg-background">
                  <SelectValue placeholder="Trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả trạng thái</SelectItem>
                  <SelectItem value="active">Đang áp dụng</SelectItem>
                  <SelectItem value="inactive">Đã tắt</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="text-xs text-muted-foreground">
              Tổng số:{' '}
              <strong className="text-foreground font-semibold">
                {filteredShifts.length}
              </strong>{' '}
              ca làm việc
            </div>
          </div>
        </div>

        {/* Table Content */}
        <CardTable>
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-muted font-bold text-foreground text-xs uppercase tracking-wider select-none">
                  <th className="py-2.5 px-4 min-w-[90px] border-e border-border">
                    Mã ca
                  </th>
                  <th className="py-2.5 px-4 min-w-[170px] border-e border-border">
                    Tên ca
                  </th>
                  <th className="py-2.5 px-4 min-w-[210px] border-e border-border">
                    Khung giờ
                  </th>
                  <th className="py-2.5 px-4 min-w-[120px] border-e border-border">
                    Thời lượng
                  </th>
                  <th className="py-2.5 px-4 min-w-[90px] border-e border-border text-center">
                    Thứ tự
                  </th>
                  <th className="py-2.5 px-4 min-w-[130px] border-e border-border text-center">
                    Lượt chấm công
                  </th>
                  <th className="py-2.5 px-4 min-w-[120px] border-e border-border">
                    Trạng thái
                  </th>
                  <th className="py-2.5 px-4 min-w-[100px] max-w-[110px] text-center">
                    Thao tác
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {filteredShifts.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-muted-foreground">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Clock className="size-8 text-muted-foreground/40" />
                        <span className="text-sm font-medium">
                          {search || statusFilter !== 'all'
                            ? 'Không tìm thấy ca làm việc phù hợp bộ lọc'
                            : 'Chưa có ca làm việc nào trong hệ thống'}
                        </span>
                        {canManage && !search && statusFilter === 'all' && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="mt-2 text-xs gap-1.5"
                            onClick={() => {
                              setFormShift(null);
                              setIsFormOpen(true);
                            }}
                          >
                            <Plus className="size-3.5" />
                            Tạo ca đầu tiên
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredShifts.map((shift) => (
                    <tr
                      key={shift.id}
                      className={`hover:bg-muted/30 transition-colors ${
                        !shift.isActive ? 'bg-muted/15 opacity-80' : ''
                      }`}
                    >
                      {/* Mã ca (code) */}
                      <td className="py-3 px-4 min-w-[90px] border-e border-border">
                        <Badge
                          variant="outline"
                          size="sm"
                          className="font-mono text-xs font-semibold bg-background"
                        >
                          {shift.code}
                        </Badge>
                      </td>

                      {/* Tên ca (name) */}
                      <td className="py-3 px-4 min-w-[170px] border-e border-border">
                        <div className="flex flex-col">
                          <span
                            onClick={() => {
                              if (canManage) {
                                setFormShift(shift);
                                setIsFormOpen(true);
                              }
                            }}
                            className={`font-semibold text-foreground text-xs ${
                              canManage
                                ? 'hover:text-primary transition-colors cursor-pointer'
                                : ''
                            }`}
                            title={canManage ? 'Click để chỉnh sửa ca' : undefined}
                          >
                            {shift.name}
                          </span>
                          <span className="text-[10px] text-muted-foreground font-mono">
                            ID: #{shift.id}
                          </span>
                        </div>
                      </td>

                      {/* Khung giờ & Qua đêm */}
                      <td className="py-3 px-4 min-w-[210px] border-e border-border">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-medium text-foreground">
                            {formatShiftTime(shift.startTime)} → {formatShiftTime(shift.endTime)}
                          </span>

                          {shift.crossesMidnight ? (
                            <Badge
                              variant="secondary"
                              size="xs"
                              className="text-[10px] gap-1 bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30"
                              title="Ca làm việc qua đêm (vượt qua mốc 00:00)"
                            >
                              <Moon className="size-2.5 text-indigo-500" />
                              <span>Qua đêm</span>
                            </Badge>
                          ) : (
                            <Badge
                              variant="outline"
                              size="xs"
                              className="text-[10px] gap-1 text-muted-foreground border-border/80"
                            >
                              <SunMedium className="size-2.5 text-amber-500" />
                              <span>Trong ngày</span>
                            </Badge>
                          )}
                        </div>
                      </td>

                      {/* Thời lượng (dùng durationMinutes từ backend, tuyệt đối KHÔNG tự trừ) */}
                      <td className="py-3 px-4 min-w-[120px] border-e border-border font-medium text-xs text-foreground">
                        <span>{formatShiftDuration(shift.durationMinutes)}</span>
                      </td>

                      {/* Thứ tự (sortOrder) */}
                      <td className="py-3 px-4 min-w-[90px] border-e border-border text-center font-mono text-xs text-muted-foreground">
                        {shift.sortOrder}
                      </td>

                      {/* Lượt chấm công (attendanceCount) */}
                      <td className="py-3 px-4 min-w-[130px] border-e border-border text-center">
                        {shift.attendanceCount > 0 ? (
                          <Badge
                            variant="outline"
                            size="sm"
                            className="font-medium text-xs gap-1 bg-muted/40 border-border"
                          >
                            <CalendarCheck className="size-3 text-primary shrink-0" />
                            <span>{shift.attendanceCount}</span>
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground/60 text-xs italic">
                            0 lượt
                          </span>
                        )}
                      </td>

                      {/* Trạng thái hoạt động */}
                      <td className="py-3 px-4 min-w-[120px] border-e border-border">
                        {shift.isActive ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 whitespace-nowrap">
                            <span className="size-1.5 rounded-full bg-emerald-500" />
                            Đang áp dụng
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground border border-border whitespace-nowrap">
                            <span className="size-1.5 rounded-full bg-muted-foreground/60" />
                            Đã tắt
                          </span>
                        )}
                      </td>

                      {/* Thao tác (Nút Tắt nổi bật hơn nút Xoá) */}
                      <td className="py-3 px-4 min-w-[100px] max-w-[110px]">
                        {canManage ? (
                          <div className="flex items-center justify-center gap-1">
                            {/* Nút Bật/Tắt ca làm việc (Quick Toggle) */}
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className={`size-7 p-0 ${
                                    shift.isActive
                                      ? 'text-amber-600 hover:text-amber-700 hover:bg-amber-500/15'
                                      : 'text-emerald-600 hover:text-emerald-700 hover:bg-emerald-500/15'
                                  }`}
                                  onClick={() => setStatusShift(shift)}
                                >
                                  {shift.isActive ? (
                                    <PowerOff className="size-3.5" />
                                  ) : (
                                    <Power className="size-3.5" />
                                  )}
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent side="top">
                                {shift.isActive
                                  ? 'Tắt ca làm việc (ẩn khỏi chấm công)'
                                  : 'Kích hoạt lại ca làm việc'}
                              </TooltipContent>
                            </Tooltip>

                            {/* Nút Chỉnh sửa */}
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="size-7 p-0 text-muted-foreground hover:text-foreground"
                                  onClick={() => {
                                    setFormShift(shift);
                                    setIsFormOpen(true);
                                  }}
                                >
                                  <Edit className="size-3.5" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent side="top">
                                Chỉnh sửa thông tin ca
                              </TooltipContent>
                            </Tooltip>

                            {/* Nút Xóa (Disabled khi attendanceCount > 0 kèm tooltip) */}
                            {shift.attendanceCount > 0 ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className="inline-block cursor-not-allowed">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      disabled
                                      className="size-7 p-0 text-muted-foreground/30 pointer-events-none"
                                    >
                                      <Trash2 className="size-3.5" />
                                    </Button>
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent side="top" className="max-w-xs text-xs">
                                  Không thể xóa ca vì đã có {shift.attendanceCount} dòng chấm
                                  công. Vui lòng tắt ca thay vì xóa.
                                </TooltipContent>
                              </Tooltip>
                            ) : (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="size-7 p-0 text-destructive/70 hover:text-destructive hover:bg-destructive/10"
                                    onClick={() => setDeleteShift(shift)}
                                  >
                                    <Trash2 className="size-3.5" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent side="top">
                                  Xóa ca làm việc này
                                </TooltipContent>
                              </Tooltip>
                            )}
                          </div>
                        ) : (
                          <div className="text-center text-muted-foreground/40 text-xs">
                            —
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardTable>

        {/* Footer info */}
        <CardFooter className="py-3 px-6 border-t border-border flex justify-between items-center text-xs text-muted-foreground">
          <span>
            Hiển thị {filteredShifts.length} / {shifts.length} ca làm việc
          </span>
          <span className="font-mono text-[11px]">
            Sắp xếp theo thứ tự hiển thị (sortOrder)
          </span>
        </CardFooter>

        {/* Form Dialog */}
        <ShiftFormDialog
          shift={formShift}
          open={isFormOpen}
          onOpenChange={setIsFormOpen}
        />

        {/* Delete Dialog */}
        <ShiftDeleteDialog
          shift={deleteShift}
          open={Boolean(deleteShift)}
          onOpenChange={(open) => !open && setDeleteShift(null)}
        />

        {/* Status Toggle Dialog */}
        <ShiftStatusDialog
          shift={statusShift}
          open={Boolean(statusShift)}
          onOpenChange={(open) => !open && setStatusShift(null)}
        />
      </Card>
    </TooltipProvider>
  );
}
