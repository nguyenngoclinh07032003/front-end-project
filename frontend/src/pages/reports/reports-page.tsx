import { useState, useMemo } from 'react';
import { Container } from '@/components/common/container';
import { EmptyState } from '@/components/common/empty-state';
import { ErrorBoundary } from '@/components/common/error-boundary';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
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
import {
  Banknote,
  BarChart3,
  Calendar,
  TrendingUp,
  Users,
  Clock,
  AlertCircle,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Star,
  Info,
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  useReportsSummary,
  useReportsTechnicians,
  useReportsJobs,
} from './api/reports.api';
import { OrderDetailDialog } from '@/pages/orders/components/order-detail-dialog';
import { ReceiptViewerDialog } from '@/pages/orders/components/receipt-viewer-dialog';
import { officeOrdersApi } from '@/pages/orders/api/orders.api';
import type { OfficeRequestItem } from '@/pages/orders/types/order.types';

function formatDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatShortDate(dateStr: string): string {
  const parts = dateStr.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}` : dateStr;
}

function formatFullDate(dateStr: string): string {
  const parts = dateStr.split('-');
  return parts.length === 3 ? `Ngày ${parts[2]}/${parts[1]}/${parts[0]}` : dateStr;
}

function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

function formatCompactVnd(value: number): string {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)}tỷ`;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}tr`;
  if (value >= 1_000) return `${Math.round(value / 1_000)}k`;
  return String(value);
}

const reportChartConfig = {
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

const revenueChartConfig = {
  amount: {
    label: 'Doanh thu (VND)',
    color: 'hsl(160 84% 39%)',
  },
} satisfies ChartConfig;

type ReportMetricFilter = 'all' | 'created' | 'completed' | 'cancelled';

export function ReportsPage() {
  const [receiptId, setReceiptId] = useState<number | null>(null);
  const [chartTimeRange, setChartTimeRange] = useState<'all' | '30d' | '14d' | '7d'>('all');
  const [chartMetric, setChartMetric] = useState<ReportMetricFilter>('all');
  const [chartMode, setChartMode] = useState<'orders' | 'revenue'>('orders');
  // Default: 30 days ago to today
  const defaultTo = useMemo(() => formatDateInput(new Date()), []);
  const defaultFrom = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return formatDateInput(d);
  }, []);

  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(defaultTo);
  const [activeTab, setActiveTab] = useState('summary');
  const [jobView, setJobView] = useState<'OPEN' | 'PENDING' | 'OVERDUE' | 'FOLLOW_UP'>('OPEN');
  const [jobPage, setJobPage] = useState(1);

  // Detail dialog state
  const [detailOrder, setDetailOrder] = useState<OfficeRequestItem | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [loadingDetailId, setLoadingDetailId] = useState<number | null>(null);

  // Validate range <= 366 days
  const rangeError = useMemo(() => {
    if (!from || !to) return 'Vui lòng chọn đầy đủ ngày bắt đầu và kết thúc';
    const startDate = new Date(from);
    const endDate = new Date(to);
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      return 'Định dạng ngày không hợp lệ (YYYY-MM-DD)';
    }
    if (startDate > endDate) {
      return 'Ngày bắt đầu không được lớn hơn ngày kết thúc';
    }
    const diffDays = Math.ceil(
      Math.abs(endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24),
    );
    if (diffDays > 366) {
      return 'Khoảng thời gian báo cáo không được vượt quá 366 ngày';
    }
    return null;
  }, [from, to]);

  const isValidRange = !rangeError;

  // Queries
  const summaryQuery = useReportsSummary(from, to, isValidRange && activeTab === 'summary');
  const techQuery = useReportsTechnicians(from, to, isValidRange && activeTab === 'technicians');
  const jobsQuery = useReportsJobs(
    { view: jobView, page: jobPage, limit: 15 },
    activeTab === 'jobs',
  );

  const handleOpenDetail = async (requestId: number) => {
    try {
      setLoadingDetailId(requestId);
      const order = await officeOrdersApi.detail(requestId);
      setDetailOrder(order);
      setDetailOpen(true);
    } catch {
      // ignore
    } finally {
      setLoadingDetailId(null);
    }
  };

  const setPreset = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);
    setTo(formatDateInput(end));
    setFrom(formatDateInput(start));
  };

  const chartData = useMemo(
    () =>
      (summaryQuery.data?.daily || []).map((d) => ({
        date: d.date,
        created: d.created ?? 0,
        completed: d.completed ?? 0,
        cancelled: d.cancelled ?? 0,
      })),
    [summaryQuery.data?.daily],
  );

  const filteredChartData = useMemo(() => {
    if (chartData.length === 0) return [];
    if (chartTimeRange === '7d') return chartData.slice(-7);
    if (chartTimeRange === '14d') return chartData.slice(-14);
    if (chartTimeRange === '30d') return chartData.slice(-30);
    return chartData;
  }, [chartData, chartTimeRange]);

  const revenueSummary = summaryQuery.data?.revenue ?? null;
  const revenueDailyData = useMemo(
    () =>
      (revenueSummary?.daily || []).map((d) => ({
        date: d.date,
        amount: d.amount ?? 0,
      })),
    [revenueSummary?.daily],
  );
  const filteredRevenueData = useMemo(() => {
    if (revenueDailyData.length === 0) return [];
    if (chartTimeRange === '7d') return revenueDailyData.slice(-7);
    if (chartTimeRange === '14d') return revenueDailyData.slice(-14);
    if (chartTimeRange === '30d') return revenueDailyData.slice(-30);
    return revenueDailyData;
  }, [revenueDailyData, chartTimeRange]);

  // Calculate metrics defensively
  const totalCreated = summaryQuery.data?.requests?.created ?? 0;
  const totalCompleted = summaryQuery.data?.requests?.completed ?? 0;
  const totalCancelled = summaryQuery.data?.requests?.cancelled ?? 0;
  const completionRateNum =
    totalCreated > 0 ? Math.round((totalCompleted / totalCreated) * 100) : 100;
  const completionRate = `${completionRateNum}%`;
  const isAnyFetching =
    summaryQuery.isFetching || techQuery.isFetching || jobsQuery.isFetching;

  const formatRequestTypeLabel = (code: string) => {
    switch (code.toUpperCase()) {
      case 'STANDARD':
        return 'Dịch vụ tiêu chuẩn';
      case 'WARRANTY':
        return 'Yêu cầu bảo hành';
      case 'REWORK':
        return 'Đơn khắc phục (72h)';
      default:
        return code;
    }
  };

  const formatSourceLabel = (code: string) => {
    switch (code.toUpperCase()) {
      case 'HOTLINE':
        return 'Tổng đài (Hotline)';
      case 'APP':
        return 'Ứng dụng khách hàng';
      case 'REWORK':
        return 'Đơn khắc phục';
      case 'WEB':
        return 'Cổng web';
      default:
        return code;
    }
  };

  const techniciansList = techQuery.data?.items || [];
  const jobsList = jobsQuery.data?.items || [];
  const jobsPagination = jobsQuery.data?.pagination;
  const totalPages = jobsPagination?.totalPages || 1;

  return (
    <ErrorBoundary fallbackTitle="Không thể tải trang Báo cáo">
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        {/* Header */}
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text="Báo cáo vận hành" />
            <ToolbarDescription>
              Theo dõi sản lượng đơn dịch vụ, năng suất kỹ thuật viên và trạng thái xử lý công việc theo kỳ.
            </ToolbarDescription>
          </ToolbarHeading>

          {/* Date Filter Bar */}
          <ToolbarActions>
            <div className="flex items-center gap-1.5 rounded-lg border border-border bg-card p-1 text-xs shadow-2xs">
              <Calendar className="ms-1.5 size-3.5 text-primary shrink-0" />
              <Input
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="h-7 w-[124px] border-0 bg-transparent p-1 font-mono text-xs focus-visible:ring-0"
              />
              <span className="font-mono text-muted-foreground">→</span>
              <Input
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="h-7 w-[124px] border-0 bg-transparent p-1 font-mono text-xs focus-visible:ring-0"
              />
            </div>

            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPreset(7)}
                className="h-9 px-2.5 text-xs"
              >
                7 ngày
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPreset(30)}
                className="h-9 px-2.5 text-xs"
              >
                30 ngày
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  void summaryQuery.refetch();
                  void techQuery.refetch();
                  void jobsQuery.refetch();
                }}
                disabled={isAnyFetching}
                className="h-9 gap-1.5 px-2.5 text-xs"
                title="Làm mới dữ liệu"
              >
                <RefreshCw className={`size-3.5 ${isAnyFetching ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Làm mới</span>
              </Button>
            </div>
          </ToolbarActions>
        </Toolbar>

        {/* Date Validation Alert */}
        {rangeError && (
          <div className="p-3 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive text-xs flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            <span>{rangeError}</span>
          </div>
        )}

        {/* Main Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="h-10 rounded-xl border border-border/70 bg-muted/50 p-1">
            <TabsTrigger value="summary" className="text-xs gap-1.5 px-3">
              <TrendingUp className="size-3.5" />
              Tổng quan vận hành
            </TabsTrigger>
            <TabsTrigger value="technicians" className="text-xs gap-1.5 px-3">
              <Users className="size-3.5" />
              Năng suất thợ
            </TabsTrigger>
            <TabsTrigger value="jobs" className="text-xs gap-1.5 px-3">
              <Clock className="size-3.5" />
              Giám sát công việc
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: SUMMARY */}
          <TabsContent value="summary" className="space-y-4">
            {summaryQuery.isLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-24 rounded-xl" />
                ))}
              </div>
            ) : summaryQuery.data ? (
              <>
                {/* KPI Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
                  <Card className="border border-border/70 shadow-xs">
                    <CardContent className="p-4 flex items-center justify-between gap-2">
                      <div className="space-y-1">
                        <span className="text-xs font-medium text-muted-foreground">
                          Tổng đơn tạo trong kỳ
                        </span>
                        <div className="text-2xl font-bold font-mono tabular-nums text-foreground">
                          {totalCreated}
                        </div>
                      </div>
                      <div className="size-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <TrendingUp className="size-5" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border border-border/70 shadow-xs">
                    <CardContent className="p-4 flex items-center justify-between gap-2">
                      <div className="space-y-1">
                        <span className="text-xs font-medium text-muted-foreground">
                          Hoàn thành nghiệm thu
                        </span>
                        <div className="text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                          {totalCompleted}
                        </div>
                      </div>
                      <div className="size-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="size-5" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border border-border/70 shadow-xs">
                    <CardContent className="p-4 flex items-center justify-between gap-2">
                      <div className="space-y-1">
                        <span className="text-xs font-medium text-muted-foreground">
                          Đơn hủy trong kỳ
                        </span>
                        <div className="text-2xl font-bold font-mono tabular-nums text-destructive">
                          {totalCancelled}
                        </div>
                      </div>
                      <div className="size-10 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
                        <XCircle className="size-5" />
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="border border-border/70 shadow-xs">
                    <CardContent className="p-4 flex items-center justify-between gap-2">
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <span className="text-xs font-medium text-muted-foreground">
                          Tỷ lệ hoàn thành
                        </span>
                        <div className="text-2xl font-bold font-mono tabular-nums text-foreground">
                          {completionRate}
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all"
                            style={{ width: `${Math.min(100, completionRateNum)}%` }}
                          />
                        </div>
                      </div>
                      <div className="size-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                        <BarChart3 className="size-5" />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Revenue Summary Banner Card */}
                {revenueSummary && (
                  <Card className="border border-emerald-500/25 bg-emerald-500/5 shadow-xs">
                    <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="size-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                          <Banknote className="size-5" />
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-semibold text-foreground">
                              Doanh thu hóa đơn trong kỳ
                            </span>
                            <Badge
                              variant="outline"
                              className="text-[10px] font-mono bg-background/80 tabular-nums"
                            >
                              {revenueSummary.orders_counted} đơn hoàn tất
                            </Badge>
                          </div>
                          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                            {formatVnd(revenueSummary.total)}
                          </div>
                          <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                            <Info className="size-3 shrink-0" />
                            Tính theo tổng số tiền cuối hóa đơn của các đơn hoàn tất theo ngày hoàn tất (không phải tiền đã thu).
                          </p>
                        </div>
                      </div>

                      {revenueSummary.orders_missing_amount > 0 && (
                        <div className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/25 text-xs text-amber-800 dark:text-amber-300 shrink-0">
                          <AlertCircle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                          <span>
                            Doanh thu chưa gồm{' '}
                            <strong className="font-semibold">
                              {revenueSummary.orders_missing_amount}
                            </strong>{' '}
                            đơn cũ
                          </span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Chart & Breakdowns */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <Card className="lg:col-span-8 border border-border/80">
                    <CardHeader className="p-4 pb-3 border-b border-border/50">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div>
                          <CardTitle className="text-sm font-semibold">
                            {chartMode === 'revenue'
                              ? `Diễn biến doanh thu hàng ngày (${summaryQuery.data.period?.from} → ${summaryQuery.data.period?.to})`
                              : `Diễn biến sản lượng hàng ngày (${summaryQuery.data.period?.from} → ${summaryQuery.data.period?.to})`}
                          </CardTitle>
                          <CardDescription className="text-[11px]">
                            {chartMode === 'revenue'
                              ? 'Tổng giá trị hóa đơn của các đơn hoàn tất theo từng ngày (VND)'
                              : 'Di chuột vào biểu đồ để xem chi tiết số lượng đơn từng ngày'}
                          </CardDescription>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {revenueSummary && (
                            <div className="inline-flex items-center rounded-lg border border-border/70 bg-muted/30 p-0.5 text-[11px]">
                              <button
                                type="button"
                                onClick={() => setChartMode('orders')}
                                className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                                  chartMode === 'orders'
                                    ? 'bg-background text-foreground shadow-2xs'
                                    : 'text-muted-foreground hover:text-foreground'
                                }`}
                              >
                                Sản lượng
                              </button>
                              <button
                                type="button"
                                onClick={() => setChartMode('revenue')}
                                className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                                  chartMode === 'revenue'
                                    ? 'bg-background text-emerald-600 dark:text-emerald-400 shadow-2xs'
                                    : 'text-muted-foreground hover:text-foreground'
                                }`}
                              >
                                Doanh thu
                              </button>
                            </div>
                          )}

                          {chartMode === 'orders' && (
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
                                  onClick={() => setChartMetric(item.key)}
                                  className={`px-2 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                                    chartMetric === item.key
                                      ? 'bg-background text-foreground shadow-2xs'
                                      : 'text-muted-foreground hover:text-foreground'
                                  }`}
                                >
                                  {item.label}
                                </button>
                              ))}
                            </div>
                          )}

                          {chartData.length > 7 && (
                            <Select
                              value={chartTimeRange}
                              onValueChange={(v) =>
                                setChartTimeRange(v as 'all' | '30d' | '14d' | '7d')
                              }
                            >
                              <SelectTrigger
                                className="h-7 w-[140px] rounded-lg text-xs"
                                aria-label="Chọn khoảng hiển thị"
                              >
                                <SelectValue placeholder="Toàn kỳ" />
                              </SelectTrigger>
                              <SelectContent className="rounded-xl">
                                <SelectItem value="all" className="rounded-lg text-xs">
                                  Toàn kỳ ({chartData.length} ngày)
                                </SelectItem>
                                {chartData.length > 30 && (
                                  <SelectItem value="30d" className="rounded-lg text-xs">
                                    30 ngày gần nhất
                                  </SelectItem>
                                )}
                                {chartData.length > 14 && (
                                  <SelectItem value="14d" className="rounded-lg text-xs">
                                    14 ngày gần nhất
                                  </SelectItem>
                                )}
                                <SelectItem value="7d" className="rounded-lg text-xs">
                                  7 ngày gần nhất
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          )}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-4 pt-3">
                      {chartMode === 'revenue' && revenueSummary ? (
                        <ChartContainer
                          config={revenueChartConfig}
                          className="aspect-auto h-72 w-full"
                        >
                          <AreaChart
                            data={filteredRevenueData}
                            margin={{ top: 10, right: 10, left: 4, bottom: 0 }}
                          >
                            <defs>
                              <linearGradient id="reportFillRevenue" x1="0" y1="0" x2="0" y2="1">
                                <stop
                                  offset="5%"
                                  stopColor="var(--color-amount)"
                                  stopOpacity={0.7}
                                />
                                <stop
                                  offset="95%"
                                  stopColor="var(--color-amount)"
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
                              minTickGap={24}
                              tickFormatter={(value) => formatShortDate(String(value))}
                            />
                            <YAxis
                              tickLine={false}
                              axisLine={false}
                              tickMargin={8}
                              tickFormatter={(value) => formatCompactVnd(Number(value))}
                            />
                            <ChartTooltip
                              cursor={false}
                              content={
                                <ChartTooltipContent
                                  labelFormatter={(value) => formatFullDate(String(value))}
                                  formatter={(value) => formatVnd(Number(value))}
                                  indicator="dot"
                                />
                              }
                            />
                            <Area
                              dataKey="amount"
                              type="monotone"
                              fill="url(#reportFillRevenue)"
                              stroke="var(--color-amount)"
                              strokeWidth={2}
                            />
                            <ChartLegend content={<ChartLegendContent />} />
                          </AreaChart>
                        </ChartContainer>
                      ) : (
                        <ChartContainer
                          config={reportChartConfig}
                          className="aspect-auto h-72 w-full"
                        >
                        <AreaChart
                          data={filteredChartData}
                          margin={{ top: 10, right: 10, left: -16, bottom: 0 }}
                        >
                          <defs>
                            <linearGradient id="reportFillCreated" x1="0" y1="0" x2="0" y2="1">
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
                            <linearGradient id="reportFillCompleted" x1="0" y1="0" x2="0" y2="1">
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
                            <linearGradient id="reportFillCancelled" x1="0" y1="0" x2="0" y2="1">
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
                            minTickGap={24}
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
                          {(chartMetric === 'all' || chartMetric === 'cancelled') && (
                            <Area
                              dataKey="cancelled"
                              type="monotone"
                              fill="url(#reportFillCancelled)"
                              stroke="var(--color-cancelled)"
                              strokeWidth={2}
                            />
                          )}
                          {(chartMetric === 'all' || chartMetric === 'completed') && (
                            <Area
                              dataKey="completed"
                              type="monotone"
                              fill="url(#reportFillCompleted)"
                              stroke="var(--color-completed)"
                              strokeWidth={2}
                            />
                          )}
                          {(chartMetric === 'all' || chartMetric === 'created') && (
                            <Area
                              dataKey="created"
                              type="monotone"
                              fill="url(#reportFillCreated)"
                              stroke="var(--color-created)"
                              strokeWidth={2}
                            />
                          )}
                          <ChartLegend content={<ChartLegendContent />} />
                        </AreaChart>
                      </ChartContainer>
                      )}
                    </CardContent>
                  </Card>

                  <div className="lg:col-span-4 space-y-4">
                    {/* By Type */}
                    <Card className="border border-border/80 shadow-xs">
                      <CardHeader className="p-4 pb-2.5 border-b border-border/50">
                        <CardTitle className="text-xs font-semibold uppercase tracking-wide text-foreground">
                          Theo loại yêu cầu
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 pt-3 space-y-3">
                        {summaryQuery.data.requests?.by_type &&
                        Object.keys(summaryQuery.data.requests.by_type).length > 0 ? (
                          (() => {
                            const entries = Object.entries(summaryQuery.data.requests.by_type);
                            const sum = entries.reduce((acc, [, val]) => acc + Number(val || 0), 0);
                            return entries.map(([k, v]) => {
                              const count = Number(v || 0);
                              const pct = sum > 0 ? Math.round((count / sum) * 100) : 0;
                              return (
                                <div key={k} className="space-y-1">
                                  <div className="flex items-center justify-between text-xs">
                                    <span className="text-foreground/90 font-medium">
                                      {formatRequestTypeLabel(k)}
                                    </span>
                                    <span className="font-mono font-semibold text-foreground">
                                      {count}{' '}
                                      <span className="text-[11px] font-normal text-muted-foreground">
                                        ({pct}%)
                                      </span>
                                    </span>
                                  </div>
                                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                    <div
                                      className="h-full rounded-full bg-primary transition-all"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </div>
                              );
                            });
                          })()
                        ) : (
                          <p className="text-xs text-muted-foreground text-center py-3">
                            Chưa có dữ liệu
                          </p>
                        )}
                      </CardContent>
                    </Card>

                    {/* By Source */}
                    <Card className="border border-border/80 shadow-xs">
                      <CardHeader className="p-4 pb-2.5 border-b border-border/50">
                        <CardTitle className="text-xs font-semibold uppercase tracking-wide text-foreground">
                          Theo kênh tiếp nhận
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="p-4 pt-3 space-y-3">
                        {summaryQuery.data.requests?.by_source &&
                        Object.keys(summaryQuery.data.requests.by_source).length > 0 ? (
                          (() => {
                            const entries = Object.entries(summaryQuery.data.requests.by_source);
                            const sum = entries.reduce((acc, [, val]) => acc + Number(val || 0), 0);
                            return entries.map(([k, v]) => {
                              const count = Number(v || 0);
                              const pct = sum > 0 ? Math.round((count / sum) * 100) : 0;
                              return (
                                <div key={k} className="space-y-1">
                                  <div className="flex items-center justify-between text-xs">
                                    <span className="text-foreground/90 font-medium">
                                      {formatSourceLabel(k)}
                                    </span>
                                    <span className="font-mono font-semibold text-foreground">
                                      {count}{' '}
                                      <span className="text-[11px] font-normal text-muted-foreground">
                                        ({pct}%)
                                      </span>
                                    </span>
                                  </div>
                                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                    <div
                                      className="h-full rounded-full bg-sky-500 transition-all"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </div>
                              );
                            });
                          })()
                        ) : (
                          <p className="text-xs text-muted-foreground text-center py-3">
                            Chưa có dữ liệu
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-xs text-muted-foreground text-center py-8">
                Không có dữ liệu báo cáo cho khoảng thời gian này.
              </p>
            )}
          </TabsContent>

          {/* TAB 2: TECHNICIANS */}
          <TabsContent value="technicians" className="space-y-4">
            <Card className="border border-border/80">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-sm font-semibold">
                  Năng suất & Khối lượng Công việc Kỹ thuật viên
                </CardTitle>
                <CardDescription className="text-xs">
                  Tổng hợp số đơn hoàn thành, đơn đang phụ trách, vi phạm đến muộn và đánh giá trung bình của từng thợ trong kỳ
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {techQuery.isLoading ? (
                  <div className="p-4 space-y-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-10 w-full" />
                    ))}
                  </div>
                ) : techniciansList.length === 0 ? (
                  <EmptyState
                    icon={<Users className="size-5" />}
                    title="Chưa có dữ liệu năng suất kỹ thuật viên"
                    description="Không ghi nhận dữ liệu công việc nào trong khoảng thời gian đã chọn."
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-border bg-muted/40 text-muted-foreground text-[11px]">
                          <th className="py-2.5 px-4 text-left font-semibold">Kỹ thuật viên</th>
                          <th className="py-2.5 px-4 text-right font-semibold">Đã hoàn thành</th>
                          <th className="py-2.5 px-4 text-right font-semibold">Đang phụ trách</th>
                          <th className="py-2.5 px-4 text-right font-semibold">Đến muộn</th>
                          <th className="py-2.5 px-4 text-right font-semibold">Đánh giá TB</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {techniciansList.map((t) => (
                          <tr key={t.technician_id} className="hover:bg-muted/30 transition-colors">
                            <td className="py-3 px-4">
                              <div className="font-semibold text-foreground">{t.full_name}</div>
                              {t.employee_code && (
                                <span className="text-[10px] text-muted-foreground font-mono">
                                  Mã: {t.employee_code}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                              {t.completed ?? 0}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-primary">
                              {t.active_jobs ?? 0}
                            </td>
                            <td
                              className={`py-3 px-4 text-right font-mono font-medium ${
                                (t.late_arrivals ?? 0) > 0
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-muted-foreground'
                              }`}
                            >
                              {t.late_arrivals ?? 0}
                            </td>
                            <td className="py-3 px-4 text-right font-mono">
                              {t.rating_average !== null && t.rating_average !== undefined ? (
                                <span className="inline-flex items-center justify-end gap-1">
                                  <Star className="size-3.5 fill-amber-400 text-amber-400" />
                                  <span className="font-semibold text-foreground">
                                    {Number(t.rating_average).toFixed(1)}
                                  </span>
                                  <span className="text-[11px] text-muted-foreground">
                                    ({t.review_count ?? 0})
                                  </span>
                                </span>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 3: JOBS VIEW */}
          <TabsContent value="jobs" className="space-y-4">
            <Card className="border border-border/80">
              <CardHeader className="p-4 pb-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-sm font-semibold">
                      Giám sát công việc vận hành
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Nhấn vào từng dòng để xem chi tiết đơn đang mở, chờ xử lý, quá giờ hẹn hoặc cần tái khám
                    </CardDescription>
                  </div>

                  {/* Sub View Buttons */}
                  <div className="flex flex-wrap items-center gap-1 bg-muted/50 p-1 rounded-lg border border-border/60">
                    {(['OPEN', 'PENDING', 'OVERDUE', 'FOLLOW_UP'] as const).map((v) => (
                      <Button
                        key={v}
                        size="sm"
                        variant={jobView === v ? 'primary' : 'ghost'}
                        onClick={() => {
                          setJobView(v);
                          setJobPage(1);
                        }}
                        className="h-7 text-xs px-2.5"
                      >
                        {v === 'OPEN' && 'Đang mở'}
                        {v === 'PENDING' && 'Chờ xử lý'}
                        {v === 'OVERDUE' && 'Quá hạn'}
                        {v === 'FOLLOW_UP' && 'Tái khám'}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-0">
                {jobsQuery.isLoading ? (
                  <div className="p-4 space-y-2">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <Skeleton key={i} className="h-10 w-full" />
                    ))}
                  </div>
                ) : jobsList.length === 0 ? (
                  <p className="text-xs text-muted-foreground text-center py-8">
                    Không có công việc nào trong danh mục này.
                  </p>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-border bg-muted/30 text-muted-foreground text-[11px]">
                            <th className="py-2.5 px-4 text-left font-semibold">Mã đơn</th>
                            <th className="py-2.5 px-4 text-left font-semibold">Khách hàng & Địa chỉ</th>
                            <th className="py-2.5 px-4 text-left font-semibold">Thợ phụ trách</th>
                            <th className="py-2.5 px-4 text-left font-semibold">Hẹn lúc</th>
                            {jobView === 'OVERDUE' && (
                              <th className="py-2.5 px-4 text-right font-semibold text-destructive">
                                Quá giờ (phút)
                              </th>
                            )}
                            <th className="py-2.5 px-4 text-center font-semibold">Trạng thái</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60">
                          {jobsList.map((job) => {
                            const isLoadingRow = loadingDetailId === job.request_id;
                            return (
                            <tr
                              key={job.request_id}
                              onClick={() => {
                                if (!isLoadingRow) void handleOpenDetail(job.request_id);
                              }}
                              title="Nhấn để xem chi tiết đơn hàng"
                              className={`group cursor-pointer transition-colors hover:bg-muted/40 ${
                                isLoadingRow ? 'opacity-60 pointer-events-none' : ''
                              }`}
                            >
                              <td className="py-2.5 px-4 font-mono font-bold text-primary group-hover:underline">
                                <span className="inline-flex items-center gap-1.5">
                                  {isLoadingRow && (
                                    <RefreshCw className="size-3 animate-spin text-muted-foreground" />
                                  )}
                                  {job.request_code || `#${job.request_id}`}
                                </span>
                              </td>
                              <td className="py-2.5 px-4">
                                <div className="font-semibold text-foreground">{job.contact_name}</div>
                                {job.address_text && (
                                  <span className="text-[10px] text-muted-foreground flex items-center gap-1 line-clamp-1 max-w-[240px]">
                                    <MapPin className="size-2.5 shrink-0" />
                                    {job.address_text}
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-4">
                                {job.technician?.full_name ? (
                                  <div>
                                    <span className="font-medium text-foreground">{job.technician.full_name}</span>
                                    {job.technician.employee_code && (
                                      <span className="text-[10px] text-muted-foreground font-mono block">
                                        Mã: {job.technician.employee_code}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-[11px] text-muted-foreground italic">Chưa phân công</span>
                                )}
                              </td>
                              <td className="py-2.5 px-4 font-mono text-[11px] text-muted-foreground">
                                {job.preferred_time || job.appointment_start
                                  ? new Date(job.preferred_time || job.appointment_start!).toLocaleString('vi-VN')
                                  : 'Linh hoạt'}
                              </td>
                              {jobView === 'OVERDUE' && (
                                <td className="py-2.5 px-4 text-right font-mono font-bold text-destructive">
                                  {job.overdue_minutes !== null && job.overdue_minutes !== undefined
                                    ? `+${job.overdue_minutes}m`
                                    : '—'}
                                </td>
                              )}
                              <td className="py-2.5 px-4 text-center">
                                <Badge variant="outline" className="text-[10px]">
                                  {job.request_status}
                                </Badge>
                              </td>
                            </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                      <div className="flex items-center justify-between p-3 border-t border-border/60 text-xs">
                        <span className="text-muted-foreground">
                          Trang {jobPage} / {totalPages} (Tổng: {jobsPagination?.total ?? 0} công việc)
                        </span>
                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={jobPage <= 1}
                            onClick={() => setJobPage((p) => Math.max(1, p - 1))}
                            className="h-7 text-xs px-2"
                          >
                            <ChevronLeft className="size-3.5" />
                            Trước
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={jobPage >= totalPages}
                            onClick={() => setJobPage((p) => Math.min(totalPages, p + 1))}
                            className="h-7 text-xs px-2"
                          >
                            Sau
                            <ChevronRight className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <ReceiptViewerDialog
          open={receiptId !== null}
          attachmentId={receiptId}
          onOpenChange={(open) => {
            if (!open) setReceiptId(null);
          }}
        />
        {/* Order Detail Modal */}
        {detailOrder && (
          <OrderDetailDialog
            order={detailOrder}
            open={detailOpen}
            onOpenChange={setDetailOpen}
            onOpenReceiptViewer={setReceiptId}
            onOpenCancel={() => {}}
            onOpenPayment={() => {}}
            onOpenAcceptance={() => {}}
            onOpenRework={() => {}}
          />
        )}
      </Container>
    </ErrorBoundary>
  );
}
