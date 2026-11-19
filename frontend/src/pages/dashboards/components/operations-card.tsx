import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  CartesianGrid,
} from 'recharts';
import { TrendingUp, CheckCircle, PlusCircle, AlertCircle, ShoppingBag } from 'lucide-react';
import type { DashboardOperationsBlock } from '../types/dashboard.types';

interface OperationsCardProps {
  operations?: DashboardOperationsBlock;
}

export function OperationsCard({ operations }: OperationsCardProps) {
  if (!operations) return null;

  const todayCreated = operations.today?.created ?? 0;
  const todayCompleted = operations.today?.completed ?? 0;
  const last7Created = operations.last_7_days?.created ?? 0;
  const last7Completed = operations.last_7_days?.completed ?? 0;
  const last7Cancelled = operations.last_7_days?.cancelled ?? 0;
  const openTotal = operations.open_now?.total ?? 0;

  const chartData = (operations.daily || []).map((d) => {
    // format YYYY-MM-DD to DD/MM
    const parts = d.date.split('-');
    const label = parts.length === 3 ? `${parts[2]}/${parts[1]}` : d.date;
    return {
      date: label,
      'Tạo mới': d.created ?? 0,
      'Hoàn thành': d.completed ?? 0,
      'Hủy': d.cancelled ?? 0,
    };
  });

  return (
    <Card className="border border-border/80 shadow-sm">
      <CardHeader className="p-4 pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
              <TrendingUp className="size-4 text-primary" />
              Chỉ số Vận hành Dịch vụ (Operations)
            </CardTitle>
            <CardDescription className="text-xs">
              Thống kê sản lượng đơn hàng hôm nay và diễn biến 7 ngày qua
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Đang xử lý lúc này:</span>
            <span className="text-xs font-bold font-mono px-2 py-0.5 rounded-full bg-primary/10 text-primary">
              {openTotal} đơn
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 space-y-4">
        {/* KPI Mini Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-xl border border-border/60 bg-muted/20 p-3 space-y-1">
            <span className="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <PlusCircle className="size-3.5 text-sky-500" />
              Đơn tạo hôm nay
            </span>
            <div className="text-xl font-bold font-mono text-foreground">
              {todayCreated}
            </div>
          </div>

          <div className="rounded-xl border border-border/60 bg-muted/20 p-3 space-y-1">
            <span className="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <CheckCircle className="size-3.5 text-emerald-500" />
              Hoàn thành hôm nay
            </span>
            <div className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
              {todayCompleted}
            </div>
          </div>

          <div className="rounded-xl border border-border/60 bg-muted/20 p-3 space-y-1">
            <span className="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <ShoppingBag className="size-3.5 text-indigo-500" />
              Tổng 7 ngày qua
            </span>
            <div className="text-xl font-bold font-mono text-foreground">
              {last7Created}
            </div>
            <span className="text-[10px] text-muted-foreground block">
              Xong: {last7Completed} • Hủy: {last7Cancelled}
            </span>
          </div>

          <div className="rounded-xl border border-border/60 bg-muted/20 p-3 space-y-1">
            <span className="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <AlertCircle className="size-3.5 text-amber-500" />
              Tỷ lệ hoàn thành (7d)
            </span>
            <div className="text-xl font-bold font-mono text-foreground">
              {last7Created > 0
                ? `${Math.round((last7Completed / last7Created) * 100)}%`
                : '100%'}
            </div>
          </div>
        </div>

        {/* 7-Day Chart */}
        {chartData.length > 0 && (
          <div className="space-y-2 pt-2">
            <div className="text-xs font-semibold text-foreground">
              Biểu đồ sản lượng đơn hàng 7 ngày gần nhất
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border/40" vertical={false} />
                  <XAxis dataKey="date" tickLine={false} tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tickLine={false} tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--card))',
                      borderColor: 'hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="Tạo mới" fill="#0284c7" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Hoàn thành" fill="#10b981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Hủy" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
