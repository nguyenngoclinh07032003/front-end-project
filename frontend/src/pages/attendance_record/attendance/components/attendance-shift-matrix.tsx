import { useMemo } from 'react';
import {
  Copy,
  Lock,
  Minus,
  Trash2,
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Shift, formatShiftTime } from '@/pages/attendance_record/shifts';
import { AttendanceDayData, UserOption } from './attendance-bulk-types';
import { isDateSunday, parseLocalDateStr } from './attendance-bulk-utils';

interface AttendanceShiftMatrixProps {
  users: UserOption[];
  dates: string[];
  activeShifts: Shift[];
  matrix: Record<string, number[]>; // key: `${userId}_${date}` -> shiftIds[]
  onToggleCellShift: (userId: number, date: string, shiftId: number) => void;
  onCopyRow: (userId: number) => void;
  onClearRow: (userId: number) => void;
  onApplyCol: (date: string, shiftId: number) => void;
  onClearCol: (date: string) => void;
  existingAttendanceMap: Map<string, AttendanceDayData>;
}

// Day of week labels in Vietnamese
const DAY_NAMES = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export function AttendanceShiftMatrix({
  users,
  dates,
  activeShifts,
  matrix,
  onToggleCellShift,
  onCopyRow,
  onClearRow,
  onApplyCol,
  onClearCol,
  existingAttendanceMap,
}: AttendanceShiftMatrixProps) {
  // Format column header info
  const dateHeaders = useMemo(() => {
    return dates.map((dateStr) => {
      const date = parseLocalDateStr(dateStr);
      const dayOfWeek = DAY_NAMES[date.getDay()];
      const isSunday = date.getDay() === 0;
      const parts = dateStr.split('-');
      const formattedDate = `${parts[2]}/${parts[1]}`;

      return {
        dateStr,
        dayOfWeek,
        formattedDate,
        isSunday,
      };
    });
  }, [dates]);

  return (
    <div className="rounded-lg border border-border overflow-hidden bg-card shadow-xs">
      <div className="w-full overflow-x-auto max-h-[50vh]">
        <table className="w-full border-collapse text-left text-xs">
          {/* Header row with dates */}
          <thead className="sticky top-0 z-10 bg-muted/90 backdrop-blur-xs border-b border-border shadow-2xs">
            <tr>
              {/* Employee Column Header */}
              <th className="py-2.5 px-3 min-w-[170px] max-w-[200px] border-r border-border font-semibold text-foreground select-none sticky left-0 z-20 bg-muted/95 backdrop-blur-xs">
                <div className="flex items-center justify-between">
                  <span>Nhân viên ({users.length})</span>
                  <span className="text-[10px] text-muted-foreground font-normal">
                    {dates.length} ngày
                  </span>
                </div>
              </th>

              {/* Date Columns */}
              {dateHeaders.map((dh) => (
                <th
                  key={dh.dateStr}
                  className={`py-2 px-2.5 min-w-[125px] border-r border-border/60 text-center select-none ${
                    dh.isSunday ? 'bg-amber-500/10' : ''
                  }`}
                >
                  <div className="flex flex-col items-center justify-center gap-0.5">
                    <div className="flex items-center gap-1">
                      <span
                        className={`font-semibold text-xs ${
                          dh.isSunday
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-foreground'
                        }`}
                      >
                        {dh.dayOfWeek}
                      </span>
                      <span className="text-[11px] text-muted-foreground font-mono">
                        {dh.formattedDate}
                      </span>
                    </div>

                    {/* Quick Column Actions */}
                    <div className="flex items-center gap-1 mt-0.5">
                      {activeShifts.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => onApplyCol(dh.dateStr, s.id)}
                          className="text-[9px] font-mono font-bold px-1 py-0.2 rounded hover:bg-primary/20 text-muted-foreground hover:text-primary transition-colors"
                          title={`Gán ca ${s.name} cho tất cả nhân viên trong ngày ${dh.formattedDate}`}
                        >
                          +{s.code || s.name.charAt(0)}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => onClearCol(dh.dateStr)}
                        className="text-[9px] p-0.5 rounded hover:bg-destructive/15 text-muted-foreground hover:text-destructive transition-colors ml-0.5"
                        title={`Xóa chọn ca toàn bộ ngày ${dh.formattedDate}`}
                      >
                        <Minus className="size-2.5" />
                      </button>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>

          {/* Matrix body: 1 row per employee */}
          <tbody className="divide-y divide-border">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-muted/30 transition-colors">
                {/* Employee Info Cell (Sticky left) */}
                <td className="py-2.5 px-3 min-w-[170px] max-w-[200px] border-r border-border sticky left-0 z-10 bg-card/95 backdrop-blur-xs">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex flex-col min-w-0">
                      <span className="font-semibold text-foreground text-xs truncate">
                        {u.fullName}
                      </span>
                      <span className="text-[10px] text-muted-foreground font-mono truncate">
                        {u.employeeCode ? u.employeeCode : `@${u.username}`}
                      </span>
                    </div>

                    {/* Quick Row Actions */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onCopyRow(u.id)}
                        className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-primary transition-colors"
                        title="Sao chép ca ngày đầu tiên sang các ngày còn lại"
                      >
                        <Copy className="size-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onClearRow(u.id)}
                        className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-destructive transition-colors"
                        title="Xóa tất cả ca đã chọn cho nhân viên này"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  </div>
                </td>

                {/* Day Cells for this Employee */}
                {dates.map((dateStr) => {
                  const cellKey = `${u.id}_${dateStr}`;
                  const selectedShiftIds = matrix[cellKey] || [];
                  const existingDay = existingAttendanceMap.get(cellKey);
                  const isLocked = Boolean(existingDay?.isLocked);
                  const isDayOff = Boolean(existingDay?.isDayOff);
                  const existingShifts = existingDay?.shifts || [];
                  const isSunday = isDateSunday(dateStr);

                  return (
                    <td
                      key={dateStr}
                      className={`py-2 px-2 border-r border-border/50 align-top ${
                        isSunday ? 'bg-amber-500/[0.03]' : ''
                      }`}
                    >
                      {/* Locked date indicator */}
                      {isLocked ? (
                        <div className="h-full flex items-center justify-center p-1.5 rounded bg-muted/60 text-muted-foreground text-[10px] gap-1 select-none">
                          <Lock className="size-3" />
                          <span>Đã chốt</span>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-1">
                          {/* Shift selection buttons */}
                          <div className="flex items-center justify-center gap-1 flex-wrap">
                            {activeShifts.map((s) => {
                              const isSelected = selectedShiftIds.includes(s.id);
                              const alreadyHasShift = existingShifts.some(
                                (es) => es.shiftId === s.id,
                              );

                              return (
                                <TooltipProvider key={s.id} delayDuration={150}>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onToggleCellShift(u.id, dateStr, s.id)
                                        }
                                        className={`size-6 rounded font-mono text-[11px] font-bold transition-all flex items-center justify-center cursor-pointer select-none ${
                                          alreadyHasShift
                                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                                            : isSelected
                                              ? 'bg-primary text-primary-foreground shadow-xs scale-105 ring-1 ring-primary'
                                              : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground border border-border/60'
                                        }`}
                                      >
                                        {s.code || s.name.charAt(0)}
                                      </button>
                                    </TooltipTrigger>
                                    <TooltipContent className="text-xs">
                                      <div className="font-semibold">{s.name}</div>
                                      <div className="text-[10px] text-muted-foreground font-mono">
                                        {formatShiftTime(s.startTime)} – {formatShiftTime(s.endTime)}
                                      </div>
                                      {alreadyHasShift && (
                                        <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                                          ✓ Đã có ca trên hệ thống
                                        </div>
                                      )}
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              );
                            })}
                          </div>

                          {/* Day off tag indicator */}
                          {isDayOff && (
                            <div className="text-[9px] text-amber-600 dark:text-amber-400 text-center font-medium">
                              (Nghỉ)
                            </div>
                          )}

                          {/* Existing shifts note */}
                          {existingShifts.length > 0 && selectedShiftIds.length === 0 && (
                            <div className="text-[9px] text-muted-foreground text-center font-mono truncate">
                              {existingShifts.map((es) => es.shiftCode).join(',')} đã ghi
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
