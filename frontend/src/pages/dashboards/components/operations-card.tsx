import { useMemo, useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  TrendingUp,
  CheckCircle,
  PlusCircle,
  AlertCircle,
  ShoppingBag,
  Banknote,
  Info,
} from 'lucide-react';
import type { DashboardOperationsBlock } from '../types/dashboard.types';

interface OperationsCardProps {
  operations?: DashboardOperationsBlock;
}

const chartConfig = {
  created: {
    label: 'Tạo mới',
    color: 'hsl(199 89% 48%)',
  },
  completed: {
    label: 'Hoàn thành',
    color: 'hsl(160 84% 39%)',
  },
  cancelled: {
    label: 'Hủy',
    color: 'hsl(0 84% 60%)',
  },
} satisfies ChartConfig;

type MetricFilter = 'all' | 'created' | 'completed' | 'cancelled';

function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

function formatShortDate(dateStr: string): string {
  const parts = dateStr.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}` : dateStr;
}

function formatFullDate(dateStr: string): string {
  const parts = dateStr.split('-');
  return parts.length === 3 ? `Ngày ${parts[2]}/${parts[1]}/${parts[0]}` : dateStr;
}

export function OperationsCard({ operations }: OperationsCardProps) {
  const dailyData = useMemo(
    () =>
      (operations?.daily || []).map((d) => ({
        date: d.date,
        created: d.created ?? 0,
        completed: d.completed ?? 0,
        cancelled: d.cancelled ?? 0,
      })),
    [operations?.daily],
  );

  const [timeRange, setTimeRange] = useState<'all' | '7d' | '5d' | '3d'>('all');
  const [activeMetric, setActiveMetric] = useState<MetricFilter>('all');

  const filteredData = useMemo(() => {
    if (dailyData.length === 0) return [];
    if (timeRange === '3d') return dailyData.slice(-3);
    if (timeRange === '5d') return dailyData.slice(-5);
    if (timeRange === '7d') return dailyData.slice(-7);
    return dailyData;
  }, [dailyData, timeRange]);

  if (!operations) return null;

  const todayCreated = operations.today?.created ?? 0;
  const todayCompleted = operations.today?.completed ?? 0;
  const last7Created = operations.last_7_days?.created ?? 0;
  const last7Completed = operations.last_7_days?.completed ?? 0;
  const last7Cancelled = operations.last_7_days?.cancelled ?? 0;
  const openTotal = operations.open_now?.total ?? 0;
  const completionRate7d =
    last7Created > 0
      ? Math.min(100, Math.round((last7Completed / last7Created) * 100))
      : 100;

  return (
    <Card className="border border-border/80 shadow-xs">
      <CardHeader className="px-5 py-4 border-b border-border/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 w-full">
          <div>
            <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
              <TrendingUp className="size-4 text-primary" />
              Chỉ số Vận hành Dịch vụ
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Thống kê sản lượng đơn hàng hôm nay và diễn biến theo ngày
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-muted-foreground">Đang xử lý:</span>
            <span className="text-xs font-bold font-mono px-2.5 py-1 rounded-full bg-primary/10 text-primary tabular-nums">
              {openTotal} đơn
            </span>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-5 space-y-4">
        {/* KPI Mini Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] font-medium text-muted-foreground">
                Đơn tạo hôm nay
              </span>
              <div className="size-6 rounded-md bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <PlusCircle className="size-3.5" />
              </div>
            </div>
            <div className="text-2xl font-bold font-mono text-foreground tabular-nums">
              {todayCreated}
            </div>
          </div>

          <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] font-medium text-muted-foreground">
                Hoàn thành hôm nay
              </span>
              <div className="size-6 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle className="size-3.5" />
              </div>
            </div>
            <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
              {todayCompleted}
            </div>
          </div>

          <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] font-medium text-muted-foreground">
                Tổng 7 ngày qua
              </span>
              <div className="size-6 rounded-md bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <ShoppingBag className="size-3.5" />
              </div>
            </div>
            <div className="text-2xl font-bold font-mono text-foreground tabular-nums">
              {last7Created}
            </div>
            <span className="text-[10px] text-muted-foreground block tabular-nums">
              Xong: <strong className="text-emerald-600 dark:text-emerald-400">{last7Completed}</strong> • Hủy:{' '}
              <strong className="text-rose-600 dark:text-rose-400">{last7Cancelled}</strong>
            </span>
          </div>

          <div className="rounded-xl border border-border/60 bg-muted/20 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] font-medium text-muted-foreground">
                Tỷ lệ hoàn thành (7 ngày)
              </span>
              <div className="size-6 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <AlertCircle className="size-3.5" />
              </div>
            </div>
            <div className="text-2xl font-bold font-mono text-foreground tabular-nums">
              {completionRate7d}%
            </div>
            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${completionRate7d}%` }}
              />
            </div>
          </div>
        </div>

        {/* Revenue Mini Strip (chỉ hiển thị khi operations.revenue != null) */}
        {operations.revenue != null && (
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="size-6 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Banknote className="size-3.5" />
                </div>
                <span className="text-xs font-semibold text-foreground">
                  Doanh thu hóa đơn hoàn tất
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                <Info className="size-3 shrink-0" />
                Tính theo giá trị hóa đơn đơn hoàn tất (công nợ xem ở trang Công nợ)
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-lg border border-border/60 bg-background px-3.5 py-2.5 flex items-baseline justify-between gap-2">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Hôm nay
                </span>
                <span className="text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatVnd(operations.revenue.today ?? 0)}
                </span>
              </div>
              <div className="rounded-lg border border-border/60 bg-background px-3.5 py-2.5 flex items-baseline justify-between gap-2">
                <span className="text-[11px] font-medium text-muted-foreground">
                  7 ngày qua
                </span>
                <span className="text-lg font-bold font-mono text-foreground tabular-nums">
                  {formatVnd(operations.revenue.last_7_days ?? 0)}
                </span>
              </div>
            </div>

            {(operations.revenue.orders_missing_amount ?? 0) > 0 && (
              <p className="text-[11px] text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                <AlertCircle className="size-3.5 shrink-0" />
                <span>
                  Doanh thu chưa gồm{' '}
                  <strong>{operations.revenue.orders_missing_amount}</strong> đơn
                  cũ chưa được điền số tiền.
                </span>
              </p>
            )}
          </div>
        )}

        {/* shadcn Area Chart - Interactive */}
        {dailyData.length > 0 && (
          <div className="rounded-xl border border-border/70 bg-card/50 pt-3 pb-2 px-3 sm:px-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-border/50 pb-3">
              <div>
                <h4 className="text-xs font-semibold text-foreground">
                  Biểu đồ sản lượng đơn hàng theo ngày
                </h4>
                <p className="text-[11px] text-muted-foreground">
                  Di chuột vào biểu đồ để xem chi tiết từng ngày
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Interactive series toggle */}
                <div className="inline-flex items-center rounded-lg border border-border/70 bg-muted/30 p-0.5 text-[11px]">
                  {(
                    [
                      { key: 'all', label: 'Tất cả' },
                      { key: 'created', label: 'Tạo mới' },
                      { key: 'completed', label: 'Hoàn thành' },
                      { key: 'cancelled', label: 'Hủy' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setActiveMetric(item.key)}
                      className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                        activeMetric === item.key
                          ? 'bg-background text-foreground shadow-2xs'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {/* Interactive time-range select */}
                {dailyData.length > 3 && (
                  <Select
                    value={timeRange}
                    onValueChange={(v) => setTimeRange(v as 'all' | '7d' | '5d' | '3d')}
                  >
                    <SelectTrigger
                      className="h-7 w-[138px] rounded-lg text-xs"
                      aria-label="Chọn khoảng thời gian"
                    >
                      <SelectValue placeholder="Toàn kỳ" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      <SelectItem value="all" className="rounded-lg text-xs">
                        Toàn bộ ({dailyData.length} ngày)
                      </SelectItem>
                      {dailyData.length > 7 && (
                        <SelectItem value="7d" className="rounded-lg text-xs">
                          7 ngày gần nhất
                        </SelectItem>
                      )}
                      {dailyData.length > 5 && (
                        <SelectItem value="5d" className="rounded-lg text-xs">
                          5 ngày gần nhất
                        </SelectItem>
                      )}
                      <SelectItem value="3d" className="rounded-lg text-xs">
                        3 ngày gần nhất
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>

            <ChartContainer
              config={chartConfig}
              className="aspect-auto h-[250px] w-full"
            >
              <AreaChart
                data={filteredData}
                margin={{ top: 10, right: 10, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="fillCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor="var(--color-created)"
                      stopOpacity={0.75}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--color-created)"
                      stopOpacity={0.05}
                    />
                  </linearGradient>
                  <linearGradient id="fillCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor="var(--color-completed)"
                      stopOpacity={0.75}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--color-completed)"
                      stopOpacity={0.05}
                    />
                  </linearGradient>
                  <linearGradient id="fillCancelled" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor="var(--color-cancelled)"
                      stopOpacity={0.65}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--color-cancelled)"
                      stopOpacity={0.05}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={20}
                  tickFormatter={(value) => formatShortDate(String(value))}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <ChartTooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      labelFormatter={(value) => formatFullDate(String(value))}
                      indicator="dot"
                    />
                  }
                />
                {(activeMetric === 'all' || activeMetric === 'cancelled') && (
                  <Area
                    dataKey="cancelled"
                    type="monotone"
                    fill="url(#fillCancelled)"
                    stroke="var(--color-cancelled)"
                    strokeWidth={2}
                  />
                )}
                {(activeMetric === 'all' || activeMetric === 'completed') && (
                  <Area
                    dataKey="completed"
                    type="monotone"
                    fill="url(#fillCompleted)"
                    stroke="var(--color-completed)"
                    strokeWidth={2}
                  />
                )}
                {(activeMetric === 'all' || activeMetric === 'created') && (
                  <Area
                    dataKey="created"
                    type="monotone"
                    fill="url(#fillCreated)"
                    stroke="var(--color-created)"
                    strokeWidth={2}
                  />
                )}
                <ChartLegend content={<ChartLegendContent />} />
              </AreaChart>
            </ChartContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
