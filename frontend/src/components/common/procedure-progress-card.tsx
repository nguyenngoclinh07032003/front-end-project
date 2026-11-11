import { CheckCircle2, Clock, SkipForward } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { RequestProcedure } from '@/schemas/request.schemas';

export function ProcedureProgressCard({
  procedure,
}: {
  procedure: RequestProcedure;
}) {
  if (!procedure) return null;

  return (
    <div className="rounded-xl border bg-card p-4 space-y-4">
      {/* Header Tiến độ */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h4 className="font-semibold text-sm text-foreground">
            Tiến độ thực hiện quy trình
          </h4>
          <p className="text-xs text-muted-foreground">
            Đã hoàn thành {procedure.done_steps}/{procedure.total_steps} bước (
            {procedure.progress_percent}%)
          </p>
        </div>

        {procedure.current_step && (
          <Badge
            variant="outline"
            className="bg-primary/10 text-primary border-primary/25 text-xs py-1 px-2.5"
          >
            Đang thực hiện: {procedure.current_step.title}
          </Badge>
        )}
      </div>

      {/* Thanh Progress */}
      <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
        <div
          className="bg-primary h-full transition-all duration-300"
          style={{ width: `${Math.min(100, procedure.progress_percent)}%` }}
        />
      </div>

      {/* Danh sách dịch vụ & các bước */}
      <div className="space-y-4 pt-2">
        {procedure.services.map((svc) => (
          <div key={String(svc.request_service_id)} className="space-y-2">
            <h5 className="font-semibold text-xs text-primary uppercase tracking-wide">
              {svc.service_name}
            </h5>

            <div className="space-y-2">
              {svc.steps.map((step) => {
                const isDone = step.status === 'DONE';
                const isSkipped = step.status === 'SKIPPED';
                const isPending = step.status === 'PENDING';

                return (
                  <div
                    key={String(step.step_id)}
                    className={`rounded-lg border p-3 text-xs transition-colors ${
                      isDone
                        ? 'border-emerald-500/25 bg-emerald-500/5'
                        : isSkipped
                          ? 'border-amber-500/25 bg-amber-500/5'
                          : 'border-border bg-muted/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        {isDone ? (
                          <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                        ) : isSkipped ? (
                          <SkipForward className="size-4 text-amber-600 shrink-0" />
                        ) : (
                          <Clock className="size-4 text-muted-foreground shrink-0" />
                        )}
                        <span className="font-semibold text-foreground">
                          Bước {step.step_no}: {step.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {isDone ? (
                          <Badge
                            variant="outline"
                            className="text-[10px] bg-emerald-500/10 text-emerald-600 border-emerald-500/25"
                          >
                            Hoàn thành
                          </Badge>
                        ) : isSkipped ? (
                          <Badge
                            variant="outline"
                            className="text-[10px] bg-amber-500/10 text-amber-600 border-amber-500/25"
                          >
                            Bỏ qua
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="text-[10px] bg-muted text-muted-foreground border-border"
                          >
                            Chờ thực hiện
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Hạng mục đã tick */}
                    {step.checked_items && step.checked_items.length > 0 && (
                      <div className="mt-2 ps-6 space-y-0.5 text-muted-foreground text-[11px]">
                        <p className="font-medium text-foreground">
                          Đã kiểm tra ({step.checked_items.length} mục):
                        </p>
                        <ul className="list-disc ps-4">
                          {step.checked_items.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Chỉ số đo thực tế */}
                    {step.measurements &&
                      Object.keys(step.measurements).length > 0 && (
                        <div className="mt-2 ps-6 flex flex-wrap gap-2 text-[11px]">
                          {Object.entries(step.measurements).map(
                            ([key, val]) => {
                              const measureDef = step.measures?.find(
                                (m) => m.key === key,
                              );
                              return (
                                <span
                                  key={key}
                                  className="inline-flex items-center gap-1 bg-background border px-2 py-0.5 rounded font-mono"
                                >
                                  <span>{measureDef?.label || key}:</span>
                                  <strong className="text-foreground">
                                    {val} {measureDef?.unit || ''}
                                  </strong>
                                </span>
                              );
                            },
                          )}
                        </div>
                      )}

                    {/* Ghi chú */}
                    {step.note && (
                      <p className="mt-1.5 ps-6 text-[11px] italic text-muted-foreground">
                        Ghi chú: {step.note}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

