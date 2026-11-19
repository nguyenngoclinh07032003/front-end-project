import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Users, Phone, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router';
import type { DashboardTechniciansBlock } from '../types/dashboard.types';

interface TechniciansCardProps {
  technicians?: DashboardTechniciansBlock;
}

export function TechniciansCard({ technicians }: TechniciansCardProps) {
  if (!technicians) return null;

  const list = technicians.top_by_active_jobs || [];

  return (
    <Card className="border border-border/80 shadow-sm flex flex-col justify-between">
      <CardHeader className="p-4 pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Users className="size-4 text-primary" />
            Top Kỹ thuật viên Đang Nhận Việc
          </CardTitle>
          <Link
            to="/admin/technicians"
            className="text-xs text-primary hover:underline flex items-center gap-1 font-medium"
          >
            Điều phối
            <ArrowUpRight className="size-3" />
          </Link>
        </div>
        <CardDescription className="text-xs">
          5 kỹ thuật viên đang phụ trách số lượng việc nhiều nhất lúc này
        </CardDescription>
      </CardHeader>

      <CardContent className="p-4 pt-2">
        {list.length === 0 ? (
          <p className="text-xs text-muted-foreground py-6 text-center">
            Hiện không có kỹ thuật viên nào đang nhận việc.
          </p>
        ) : (
          <div className="divide-y divide-border/60">
            {list.map((tech, idx) => {
              const name = tech.full_name || tech.technician_name || 'Kỹ thuật viên';
              const activeCount = tech.active_jobs_count ?? tech.active_jobs ?? 0;
              return (
                <div key={idx} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="size-6 rounded-full bg-primary/10 text-primary font-mono text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="text-xs font-semibold text-foreground">{name}</div>
                      {tech.phone && (
                        <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                          <Phone className="size-2.5" />
                          {tech.phone}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    <span
                      className={`text-xs font-bold font-mono px-2 py-0.5 rounded-full ${
                        activeCount >= 3
                          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                          : 'bg-muted text-foreground'
                      }`}
                    >
                      {activeCount} việc
                    </span>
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
