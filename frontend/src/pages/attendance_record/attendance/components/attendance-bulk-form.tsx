import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCheck,
  Info,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Shift } from '@/pages/attendance_record/shifts';
import { toast } from 'sonner';
import { AttendanceDayData, UserOption } from './attendance-bulk-types';
import {
  fetchExistingAttendanceForMonths,
  formatLocalDateStr,
  getDatesRange,
  getUniqueMonthsYears,
} from './attendance-bulk-utils';
import { AttendanceShiftMatrix } from './attendance-shift-matrix';

interface AttendanceBulkFormProps {
  users: UserOption[];
  activeShifts: Shift[];
  isLoadingShifts: boolean;
  onStartBulk: (config: {
    matrix: Record<string, number[]>;
    startDate: string;
    endDate: string;
    note?: string;
  }) => void;
  onCancel: () => void;
  isPreparing?: boolean;
}

export function AttendanceBulkForm({
  users,
  activeShifts,
  isLoadingShifts: _isLoadingShifts,
  onStartBulk,
  onCancel,
  isPreparing = false,
}: AttendanceBulkFormProps) {
  // Default range: 7 days starting from today
  const today = new Date();
  const nextWeek = new Date();
  nextWeek.setDate(today.getDate() + 6);

  const [startDate, setStartDate] = useState<string>(formatLocalDateStr(today));
  const [endDate, setEndDate] = useState<string>(formatLocalDateStr(nextWeek));

  // Selected users to include in the matrix (defaults to all users)
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);

  // Matrix data: key = `${userId}_${dateStr}` -> shiftIds[]
  const [matrix, setMatrix] = useState<Record<string, number[]>>({});

  // Quick Template Shift for "Gán nhanh cho ô trống"
  const [quickShiftId, setQuickShiftId] = useState<string>('');

  // Note
  const [note, setNote] = useState<string>('');

  // Existing attendance data prefetch
  const [existingMap, setExistingMap] = useState<Map<string, AttendanceDayData>>(
    new Map(),
  );
  const [isLoadingExisting, setIsLoadingExisting] = useState<boolean>(false);

  // Initialize selectedUserIds when users load
  useEffect(() => {
    if (users.length > 0 && selectedUserIds.length === 0) {
      setSelectedUserIds(users.map((u) => u.id));
    }
  }, [users]);

  // Set default quickShiftId when activeShifts load
  useEffect(() => {
    if (activeShifts.length > 0 && !quickShiftId) {
      setQuickShiftId(String(activeShifts[0].id));
    }
  }, [activeShifts, quickShiftId]);

  // Dates in the selected range
  const dates = useMemo(() => {
    return getDatesRange(startDate, endDate);
  }, [startDate, endDate]);

  // Prefetch existing attendance when dates change
  useEffect(() => {
    if (dates.length === 0) return;

    const monthsYears = getUniqueMonthsYears(dates);
    setIsLoadingExisting(true);

    fetchExistingAttendanceForMonths(monthsYears)
      .then((map) => setExistingMap(map))
      .catch((err) => console.warn('Failed to prefetch existing attendance:', err))
      .finally(() => setIsLoadingExisting(false));
  }, [dates]);

  // Users currently included in matrix
  const matrixUsers = useMemo(() => {
    const set = new Set(selectedUserIds);
    return users.filter((u) => set.has(u.id));
  }, [users, selectedUserIds]);

  // Quick date preset handlers
  const handleSetQuickRange = (type: 'today' | '3days' | 'week' | 'nextWeek') => {
    const now = new Date();
    const s = new Date(now);
    const e = new Date(now);

    if (type === 'today') {
      // 1 day
    } else if (type === '3days') {
      e.setDate(s.getDate() + 2);
    } else if (type === 'week') {
      e.setDate(s.getDate() + 6);
    } else if (type === 'nextWeek') {
      s.setDate(now.getDate() + 7);
      e.setDate(s.getDate() + 6);
    }

    setStartDate(formatLocalDateStr(s));
    setEndDate(formatLocalDateStr(e));
  };

  // Matrix cell toggle
  const handleToggleCellShift = (
    userId: number,
    dateStr: string,
    shiftId: number,
  ) => {
    const key = `${userId}_${dateStr}`;
    setMatrix((prev) => {
      const current = prev[key] || [];
      if (current.includes(shiftId)) {
        const next = current.filter((id) => id !== shiftId);
        if (next.length === 0) {
          const copy = { ...prev };
          delete copy[key];
          return copy;
        }
        return { ...prev, [key]: next };
      }
      if (current.length >= 6) {
        toast.warning('Tối đa 6 ca làm việc trong một ngày.');
        return prev;
      }
      return { ...prev, [key]: [...current, shiftId] };
    });
  };

  // Copy row: Take shifts from first day and apply to all days for this user
  const handleCopyRow = (userId: number) => {
    if (dates.length <= 1) return;
    const firstDate = dates[0];
    const firstKey = `${userId}_${firstDate}`;
    const shiftsToCopy = matrix[firstKey] || [];

    if (shiftsToCopy.length === 0) {
      toast.info('Hãy chọn ca ở ngày đầu tiên trước khi sao chép.');
      return;
    }

    setMatrix((prev) => {
      const next = { ...prev };
      for (const d of dates) {
        const key = `${userId}_${d}`;
        const existing = existingMap.get(key);
        if (!existing?.isLocked) {
          next[key] = [...shiftsToCopy];
        }
      }
      return next;
    });

    toast.success('Đã sao chép ca cho cả tuần của nhân viên.');
  };

  // Clear row
  const handleClearRow = (userId: number) => {
    setMatrix((prev) => {
      const next = { ...prev };
      for (const d of dates) {
        delete next[`${userId}_${d}`];
      }
      return next;
    });
  };

  // Apply shift to all employees on a specific date (column)
  const handleApplyCol = (dateStr: string, shiftId: number) => {
    setMatrix((prev) => {
      const next = { ...prev };
      for (const u of matrixUsers) {
        const key = `${u.id}_${dateStr}`;
        const existing = existingMap.get(key);
        if (!existing?.isLocked) {
          const cur = next[key] || [];
          if (!cur.includes(shiftId) && cur.length < 6) {
            next[key] = [...cur, shiftId];
          }
        }
      }
      return next;
    });
  };

  // Clear column
  const handleClearCol = (dateStr: string) => {
    setMatrix((prev) => {
      const next = { ...prev };
      for (const u of matrixUsers) {
        delete next[`${u.id}_${dateStr}`];
      }
      return next;
    });
  };

  // Apply template shift to all empty cells
  const handleApplyToEmptyCells = () => {
    const sId = Number(quickShiftId);
    if (!sId) {
      toast.warning('Vui lòng chọn một ca làm việc mẫu.');
      return;
    }

    let addedCount = 0;
    setMatrix((prev) => {
      const next = { ...prev };
      for (const u of matrixUsers) {
        for (const d of dates) {
          const key = `${u.id}_${d}`;
          const existing = existingMap.get(key);
          if (!existing?.isLocked && (!next[key] || next[key].length === 0)) {
            next[key] = [sId];
            addedCount++;
          }
        }
      }
      return next;
    });

    if (addedCount > 0) {
      toast.success(`Đã gán ca cho ${addedCount} ô trống.`);
    } else {
      toast.info('Không có ô trống nào cần gán.');
    }
  };

  // Clear entire matrix
  const handleClearAllMatrix = () => {
    setMatrix({});
    toast.info('Đã xóa toàn bộ ca đã xếp trong ma trận.');
  };

  // Calculate realtime statistics from matrix
  const { totalRequests, totalShiftEntries, uniqueEmployeesCount } = useMemo(() => {
    let reqCount = 0;
    let shiftCount = 0;
    const activeUserSet = new Set<number>();

    for (const [key, shiftIds] of Object.entries(matrix)) {
      if (shiftIds && shiftIds.length > 0) {
        reqCount++;
        shiftCount += shiftIds.length;
        const [uId] = key.split('_');
        activeUserSet.add(Number(uId));
      }
    }

    return {
      totalRequests: reqCount,
      totalShiftEntries: shiftCount,
      uniqueEmployeesCount: activeUserSet.size,
    };
  }, [matrix]);

  const REQUEST_THRESHOLD = 200;
  const isOverThreshold = totalRequests > REQUEST_THRESHOLD;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (totalRequests === 0) {
      toast.error('Chưa có ca làm việc nào được chọn trong bảng ma trận.');
      return;
    }

    if (isOverThreshold) {
      toast.error(
        `Số lượng request (${totalRequests}) vượt ngưỡng an toàn (${REQUEST_THRESHOLD}). Vui lòng giảm bớt ngày hoặc số ca.`,
      );
      return;
    }

    onStartBulk({
      matrix,
      startDate,
      endDate,
      note: note.trim() || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 space-y-3">
      {/* 1. Toolbar & Controls */}
      <div className="p-3 rounded-lg border border-border bg-muted/20 space-y-2.5 shrink-0">
        {/* Date Range Selection & Quick Presets */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <Calendar className="size-4 text-primary shrink-0" />
            <span className="text-xs font-semibold text-foreground">Khoảng ngày:</span>
            <DatePicker
              value={startDate}
              onChange={(v) => v && setStartDate(v)}
              className="h-8 w-34 text-xs"
            />
            <span className="text-xs text-muted-foreground">→</span>
            <DatePicker
              value={endDate}
              min={startDate}
              onChange={(v) => v && setEndDate(v)}
              className="h-8 w-34 text-xs"
            />
          </div>

          {/* Quick Range Presets */}
          <div className="flex items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => handleSetQuickRange('today')}
              className="px-2 py-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground text-[11px] font-medium transition-colors"
            >
              Hôm nay
            </button>
            <span className="text-muted-foreground/30">·</span>
            <button
              type="button"
              onClick={() => handleSetQuickRange('3days')}
              className="px-2 py-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground text-[11px] font-medium transition-colors"
            >
              3 ngày
            </button>
            <span className="text-muted-foreground/30">·</span>
            <button
              type="button"
              onClick={() => handleSetQuickRange('week')}
              className="px-2 py-1 rounded bg-card border border-border text-foreground font-semibold text-[11px] shadow-2xs"
            >
              7 ngày (Tuần này)
            </button>
            <span className="text-muted-foreground/30">·</span>
            <button
              type="button"
              onClick={() => handleSetQuickRange('nextWeek')}
              className="px-2 py-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground text-[11px] font-medium transition-colors"
            >
              Tuần sau
            </button>
          </div>
        </div>

        {/* Global Quick-Assign Tools Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/50 text-xs">
          <div className="flex items-center gap-2">
            <Sparkles className="size-3.5 text-amber-500 shrink-0" />
            <span className="font-semibold text-[11px] text-foreground">
              Công cụ gán nhanh:
            </span>

            {/* Template Shift Select */}
            <Select value={quickShiftId} onValueChange={setQuickShiftId}>
              <SelectTrigger className="h-7.5 w-32 text-xs font-medium">
                <SelectValue placeholder="Chọn ca mẫu" />
              </SelectTrigger>
              <SelectContent>
                {activeShifts.map((s) => (
                  <SelectItem key={s.id} value={String(s.id)} className="text-xs">
                    {s.name} ({s.code || s.name.charAt(0)})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleApplyToEmptyCells}
              className="h-7.5 text-xs gap-1 shadow-2xs"
            >
              <Plus className="size-3" />
              <span>Gán vào các ô trống</span>
            </Button>
          </div>

          {/* Clear Actions */}
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClearAllMatrix}
              className="h-7.5 text-[11px] text-muted-foreground hover:text-destructive gap-1"
            >
              <Trash2 className="size-3" />
              <span>Xóa tất cả</span>
            </Button>
          </div>
        </div>
      </div>

      {/* 2. Central Shift Matrix Table */}
      <div className="space-y-1.5 flex-1 min-h-0 flex flex-col">
        <div className="flex items-center justify-between text-xs px-0.5">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">
              Bảng ma trận phân ca:
            </span>
            <span className="text-[11px] text-muted-foreground">
              (Click trực tiếp vào nút [S], [C], [T] trên từng ô để gán ca cho từng người vào từng ngày)
            </span>
          </div>

          {isLoadingExisting && (
            <div className="flex items-center gap-1.5 text-primary text-[11px]">
              <Loader2 className="size-3 animate-spin" />
              <span>Đang kiểm tra ca hiện có...</span>
            </div>
          )}
        </div>

        {/* Matrix Component */}
        <AttendanceShiftMatrix
          users={matrixUsers}
          dates={dates}
          activeShifts={activeShifts}
          matrix={matrix}
          onToggleCellShift={handleToggleCellShift}
          onCopyRow={handleCopyRow}
          onClearRow={handleClearRow}
          onApplyCol={handleApplyCol}
          onClearCol={handleClearCol}
          existingAttendanceMap={existingMap}
        />
      </div>

      {/* 3. Note & Realtime Summary */}
      <div className="space-y-2 shrink-0">
        {/* Note input */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-foreground shrink-0">
            Ghi chú:
          </span>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ghi chú chung áp dụng cho các lượt ghi nhận (tùy chọn)..."
            className="h-8 text-xs"
            maxLength={1000}
          />
        </div>

        {/* Realtime Summary Card */}
        <div
          className={`p-2.5 rounded-lg border text-xs leading-relaxed flex items-center justify-between ${
            isOverThreshold
              ? 'border-destructive/40 bg-destructive/5 text-destructive'
              : 'border-primary/20 bg-primary/5 text-foreground'
          }`}
        >
          <div className="flex items-center gap-2">
            <Info className="size-4 shrink-0 text-primary" />
            <span className="font-mono text-[11px]">
              Đã xếp <strong>{totalShiftEntries} ca</strong> cho{' '}
              <strong>{uniqueEmployeesCount} nhân viên</strong> (
              <strong>{totalRequests} lượt ghi nhận</strong>).
            </span>
          </div>

          {isOverThreshold && (
            <span className="text-destructive font-semibold text-[11px]">
              Vượt ngưỡng tối đa ({REQUEST_THRESHOLD} request). Vui lòng giảm bớt ngày.
            </span>
          )}
        </div>
      </div>

      {/* 4. Footer Actions */}
      <div className="flex items-center justify-end gap-2 pt-2 border-t border-border shrink-0">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onCancel}
          className="text-xs"
        >
          Hủy
        </Button>
        <Button
          type="submit"
          size="sm"
          disabled={totalRequests === 0 || isOverThreshold || isPreparing}
          className="gap-1.5 text-xs shadow-xs"
        >
          {isPreparing ? (
            <>
              <Loader2 className="size-3.5 animate-spin" />
              <span>Đang kiểm tra...</span>
            </>
          ) : (
            <>
              <CheckCheck className="size-3.5" />
              <span>Bắt đầu ghi nhận ({totalRequests} request)</span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
