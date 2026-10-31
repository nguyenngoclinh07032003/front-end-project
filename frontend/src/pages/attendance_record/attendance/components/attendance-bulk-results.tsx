import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Loader2,
  MinusCircle,
  RefreshCw,
  Square,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  BulkEmployeeSummary,
  BulkExecutionProgress,
  BulkTaskItem,
} from './attendance-bulk-types';

interface AttendanceBulkResultsProps {
  tasks: BulkTaskItem[];
  progress: BulkExecutionProgress;
  onStop: () => void;
  onRetryErrors: () => void;
  onClose: () => void;
}

export function AttendanceBulkResults({
  tasks,
  progress,
  onStop,
  onRetryErrors,
  onClose,
}: AttendanceBulkResultsProps) {
  // State for collapsible employee rows
  const [expandedUserIds, setExpandedUserIds] = useState<Set<number>>(new Set());

  const toggleExpand = (userId: number) => {
    setExpandedUserIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) {
        next.delete(userId);
      } else {
        next.add(userId);
      }
      return next;
    });
  };

  // Group tasks by employee
  const employeeSummaries: BulkEmployeeSummary[] = useMemo(() => {
    const map = new Map<number, BulkEmployeeSummary>();

    for (const task of tasks) {
      let summary = map.get(task.userId);
      if (!summary) {
        summary = {
          userId: task.userId,
          userName: task.userName,
          userCode: task.userCode,
          successCount: 0,
          skipCount: 0,
          errorCount: 0,
          tasks: [],
        };
        map.set(task.userId, summary);
      }

      summary.tasks.push(task);
      if (task.status === 'success') summary.successCount++;
      else if (task.status === 'skipped') summary.skipCount++;
      else if (task.status === 'error') summary.errorCount++;
    }

    return Array.from(map.values());
  }, [tasks]);

  const percentage =
    progress.total > 0
      ? Math.round((progress.completed / progress.total) * 100)
      : 0;

  const hasErrors = progress.error > 0;

  return (
    <div className="flex flex-col flex-1 min-h-0 space-y-4">
      {/* 1. Progress Header & Bar (When running) */}
      {progress.isRunning && (
        <div className="p-4 rounded-xl border border-primary/20 bg-primary/[0.03] space-y-3 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Loader2 className="size-4 animate-spin text-primary" />
              <span className="text-xs font-semibold text-foreground">
                Đang ghi nhận công hàng loạt ({progress.completed}/{progress.total} lượt)
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-primary">
              {percentage}%
            </span>
          </div>

          <Progress value={percentage} className="h-2" />

          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="truncate max-w-[360px]">
              {progress.currentTaskDescription || 'Đang xử lý queue...'}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onStop}
              className="text-destructive hover:bg-destructive/10 border-destructive/30 gap-1.5 h-6 text-[11px] px-2.5"
            >
              <Square className="size-3 fill-current" />
              <span>Dừng lại</span>
            </Button>
          </div>
        </div>
      )}

      {/* 2. Finished Banner / Summary (When finished or stopped) */}
      {progress.isFinished && (
        <div className="grid grid-cols-3 gap-3 shrink-0">
          <Card className="border border-emerald-500/20 bg-emerald-500/5 shadow-2xs">
            <CardContent className="p-3 text-center">
              <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                {progress.success}
              </div>
              <div className="text-[11px] text-muted-foreground flex items-center justify-center gap-1">
                <CheckCircle2 className="size-3 text-emerald-500" />
                <span>Thành công</span>
              </div>
            </CardContent>
          </Card>

          <Card className="border border-border bg-muted/20 shadow-2xs">
            <CardContent className="p-3 text-center">
              <div className="text-lg font-bold text-muted-foreground font-mono">
                {progress.skipped}
              </div>
              <div className="text-[11px] text-muted-foreground flex items-center justify-center gap-1">
                <MinusCircle className="size-3 text-muted-foreground" />
                <span>Bỏ qua</span>
              </div>
            </CardContent>
          </Card>

          <Card
            className={`shadow-2xs border ${
              progress.error > 0
                ? 'border-destructive/30 bg-destructive/5'
                : 'border-border bg-card'
            }`}
          >
            <CardContent className="p-3 text-center">
              <div
                className={`text-lg font-bold font-mono ${
                  progress.error > 0 ? 'text-destructive' : 'text-muted-foreground'
                }`}
              >
                {progress.error}
              </div>
              <div className="text-[11px] text-muted-foreground flex items-center justify-center gap-1">
                <XCircle
                  className={`size-3 ${
                    progress.error > 0 ? 'text-destructive' : 'text-muted-foreground'
                  }`}
                />
                <span>Lỗi</span>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 3. Grouped Result Table */}
      <div className="rounded-lg border border-border overflow-hidden bg-card flex-1 min-h-0 flex flex-col">
        <div className="bg-muted/40 px-3 py-2 border-b border-border flex items-center justify-between text-[11px] font-semibold text-muted-foreground uppercase tracking-wider shrink-0">
          <span>Kết quả theo nhân viên</span>
          <span>{employeeSummaries.length} nhân viên</span>
        </div>

        <div className="max-h-60 overflow-y-auto divide-y divide-border flex-1">
          {employeeSummaries.map((emp) => {
            const isExpanded = expandedUserIds.has(emp.userId);

            return (
              <div key={emp.userId} className="text-xs">
                {/* Employee Row */}
                <div
                  onClick={() => toggleExpand(emp.userId)}
                  className="flex items-center justify-between p-2.5 hover:bg-muted/30 cursor-pointer transition-colors select-none"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">
                      {isExpanded ? (
                        <ChevronDown className="size-4 text-primary" />
                      ) : (
                        <ChevronRight className="size-4" />
                      )}
                    </span>
                    <div>
                      <span className="font-semibold text-foreground">
                        {emp.userName}
                      </span>
                      {emp.userCode && (
                        <span className="text-[10px] text-muted-foreground font-mono ml-1.5">
                          ({emp.userCode})
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] font-mono">
                    {emp.successCount > 0 && (
                      <Badge
                        variant="secondary"
                        className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10px] px-1.5 py-0"
                      >
                        ✓ {emp.successCount}
                      </Badge>
                    )}
                    {emp.skipCount > 0 && (
                      <Badge
                        variant="outline"
                        className="text-muted-foreground border-border text-[10px] px-1.5 py-0"
                      >
                        - {emp.skipCount} bỏ qua
                      </Badge>
                    )}
                    {emp.errorCount > 0 && (
                      <Badge
                        variant="destructive"
                        className="bg-destructive/10 text-destructive border border-destructive/20 text-[10px] px-1.5 py-0"
                      >
                        ✗ {emp.errorCount} lỗi
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Collapsible Details */}
                {isExpanded && (
                  <div className="bg-muted/20 border-t border-border/60 p-2 pl-8 space-y-1.5 text-[11px]">
                    {emp.tasks.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between py-1 border-b border-border/30 last:border-none"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-foreground font-medium">
                            {t.date}
                          </span>
                          <span className="text-muted-foreground text-[10px]">
                            ({t.shiftNames.join(', ') || '0 ca'})
                          </span>
                        </div>

                        <div>
                          {t.status === 'success' && (
                            <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
                              <CheckCircle2 className="size-3" />
                              Đã ghi nhận (chờ duyệt)
                            </span>
                          )}
                          {t.status === 'skipped' && (
                            <span className="text-muted-foreground flex items-center gap-1 italic">
                              <MinusCircle className="size-3" />
                              Bỏ qua: {t.skipReason}
                            </span>
                          )}
                          {t.status === 'error' && (
                            <span className="text-destructive flex items-center gap-1 font-medium">
                              <XCircle className="size-3" />
                              {t.errorMessage || 'Lỗi ghi nhận'}
                            </span>
                          )}
                          {t.status === 'running' && (
                            <span className="text-primary flex items-center gap-1">
                              <Loader2 className="size-3 animate-spin" />
                              Đang ghi...
                            </span>
                          )}
                          {t.status === 'pending' && (
                            <span className="text-muted-foreground flex items-center gap-1">
                              <Clock className="size-3" />
                              Đang chờ
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Action Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-border shrink-0">
        <div>
          {hasErrors && progress.isFinished && (
            <span className="text-[11px] text-destructive">
              Có {progress.error} lượt ghi gặp lỗi. Bạn có thể bấm "Thử lại các ngày lỗi".
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {hasErrors && progress.isFinished && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetryErrors}
              className="gap-1.5 text-xs text-primary border-primary/30 hover:bg-primary/5"
            >
              <RefreshCw className="size-3.5" />
              <span>Thử lại các ngày lỗi ({progress.error})</span>
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            onClick={onClose}
            disabled={progress.isRunning}
            className="text-xs"
          >
            Đóng
          </Button>
        </div>
      </div>
    </div>
  );
}
