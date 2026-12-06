import { Link } from 'react-router';
import { ArrowUpRight, Phone, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { DashboardTechniciansBlock } from '../types/dashboard.types';

interface TechniciansCardProps {
  technicians?: DashboardTechniciansBlock;
}

export function TechniciansCard({ technicians }: TechniciansCardProps) {
  if (!technicians) return null;

  const list = technicians.top_by_active_jobs || [];
  const maxJobs = Math.max(
    1,
    ...list.map((t) => t.active_jobs_count ?? t.active_jobs ?? 0),
  );

  return (
    <Card className="border border-border/80 shadow-xs flex flex-col">
      <CardHeader className="px-5 py-4 border-b border-border/60">
        <div className="flex items-center justify-between gap-2 w-full">
          <div>
            <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
              <Users className="size-4 text-primary" />
              Kỹ thuật viên Đang Nhận Việc
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Top 5 kỹ thuật viên có khối lượng việc lớn nhất lúc này
            </CardDescription>
          </div>
          <Link
            to="/admin/technicians"
            className="text-xs text-primary hover:underline flex items-center gap-1 font-medium shrink-0"
          >
            Điều phối
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </CardHeader>

      <CardContent className="p-5">
        {list.length === 0 ? (
          <p className="text-xs text-muted-foreground py-6 text-center">
            Hiện không có kỹ thuật viên nào đang nhận việc.
          </p>
        ) : (
          <div className="space-y-3">
            {list.map((tech, idx) => {
              const name =
                tech.full_name || tech.technician_name || 'Kỹ thuật viên';
              const activeCount =
                tech.active_jobs_count ?? tech.active_jobs ?? 0;
              const pct = Math.round((activeCount / maxJobs) * 100);
              const isHighLoad = activeCount >= 3;

              return (
                <div key={idx} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={cn(
                          'size-6 rounded-full font-mono text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums',
                          idx === 0
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                            : idx === 1
                              ? 'bg-slate-500/15 text-slate-700 dark:text-slate-300'
                              : idx === 2
                                ? 'bg-orange-500/15 text-orange-700 dark:text-orange-400'
                                : 'bg-muted text-muted-foreground',
                        )}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">
                          {name}
                        </div>
                        {tech.phone && (
                          <div className="text-[11px] text-muted-foreground flex items-center gap-1 font-mono tabular-nums">
                            <Phone className="size-2.5 shrink-0" />
                            {tech.phone}
                          </div>
                        )}
                      </div>
                    </div>

                    <span
                      className={cn(
                        'text-[11px] font-bold font-mono px-2 py-0.5 rounded-full shrink-0 tabular-nums',
                        isHighLoad
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                          : 'bg-muted text-foreground',
                      )}
                    >
                      {activeCount} việc
                    </span>
                  </div>
                  <div className="h-1 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-300',
                        isHighLoad ? 'bg-amber-500' : 'bg-primary/70',
                      )}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
