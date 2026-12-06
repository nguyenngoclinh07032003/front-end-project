import { useAuth } from '@/auth/context/auth-context';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import {
  AlertCircle,
  Clock,
  LayoutDashboard,
  RefreshCw,
  Shield,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Container } from '@/components/common/container';
import { useDashboard } from './api/dashboard.api';
import { AccountsCard } from './components/accounts-card';
import { OperationsCard } from './components/operations-card';
import { OverdueJobsCard } from './components/overdue-jobs-card';
import { QueueCards } from './components/queue-cards';
import { RecentActivityCard } from './components/recent-activity-card';
import { TechniciansCard } from './components/technicians-card';

function getVietnameseTodayLabel(): string {
  const formatted = new Date().toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function Dashboards() {
  const { user } = useAuth();
  const { data, isLoading, isError, refetch, isFetching } = useDashboard();

  const blocks = data?.blocks || {};
  const hasAnyBlock = Object.keys(blocks).length > 0;
  const todayLabel = getVietnameseTodayLabel();

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-4">
      {/* 1. Header Toolbar */}
      <Toolbar>
        <ToolbarHeading>
          <div className="flex items-center gap-2">
            <LayoutDashboard className="size-5 text-primary" />
            <ToolbarPageTitle text="Bảng Điều Khiển Tổng Quan" />
          </div>
          <ToolbarDescription>
            Xin chào,{' '}
            <span className="font-semibold text-foreground">
              {user?.fullName || user?.username || 'Nhân viên'}
            </span>{' '}
            • {todayLabel}
          </ToolbarDescription>
        </ToolbarHeading>

        <ToolbarActions>
          {data?.generated_at && (
            <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] text-muted-foreground font-mono bg-muted/50 border border-border/60 rounded-lg px-2.5 h-9 tabular-nums">
              <Clock className="size-3 text-muted-foreground" />
              Cập nhật lúc{' '}
              {new Date(data.generated_at).toLocaleTimeString('vi-VN')}
            </span>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="h-9 text-xs gap-1.5"
          >
            <RefreshCw
              className={cn('size-3.5', isFetching && 'animate-spin')}
            />
            Làm mới
          </Button>
        </ToolbarActions>
      </Toolbar>

      {/* 2. Loading State */}
      {isLoading && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 xl:col-span-8 space-y-5">
              <Skeleton className="h-[420px] rounded-xl" />
              <Skeleton className="h-52 rounded-xl" />
            </div>
            <div className="lg:col-span-5 xl:col-span-4 space-y-5">
              <Skeleton className="h-64 rounded-xl" />
              <Skeleton className="h-52 rounded-xl" />
              <Skeleton className="h-64 rounded-xl" />
            </div>
          </div>
        </div>
      )}

      {/* 3. Error State */}
      {isError && !isLoading && (
        <Card className="border border-destructive/30 bg-destructive/5">
          <CardContent className="p-10 flex flex-col items-center justify-center text-center gap-2.5">
            <div className="size-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
              <AlertCircle className="size-6" />
            </div>
            <h3 className="text-sm font-bold text-foreground">
              Không thể tải dữ liệu bảng điều khiển
            </h3>
            <p className="text-xs text-muted-foreground max-w-sm">
              Đã xảy ra sự cố khi kết nối tới hệ thống. Vui lòng thử lại sau.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
              className="mt-1 h-9 text-xs gap-1.5"
            >
              <RefreshCw className="size-3.5" />
              Thử lại
            </Button>
          </CardContent>
        </Card>
      )}

      {/* 4. Loaded Content */}
      {!isLoading && !isError && (
        <div className="space-y-5">
          {/* Office Queue Bar (Quyền request.manage) */}
          {blocks.office_queue && <QueueCards queue={blocks.office_queue} />}

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Column (8 cols): Operations & Overdue */}
            <div className="lg:col-span-7 xl:col-span-8 space-y-5">
              {blocks.operations && (
                <OperationsCard operations={blocks.operations} />
              )}
              {blocks.overdue_jobs && (
                <OverdueJobsCard overdueJobs={blocks.overdue_jobs} />
              )}

              {!blocks.operations && !blocks.overdue_jobs && !hasAnyBlock && (
                <Card className="border border-border/80">
                  <CardContent className="p-10 text-center space-y-2.5">
                    <div className="size-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
                      <Shield className="size-7" />
                    </div>
                    <h3 className="text-sm font-bold text-foreground">
                      Chào mừng đến với Cổng Vận Hành HRMSS
                    </h3>
                    <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                      Bạn đã đăng nhập thành công vào hệ thống. Sử dụng menu bên
                      trái để truy cập các chức năng được phân quyền.
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Right Column (4 cols / 5 cols): Technicians, Accounts & Activity */}
            <div className="lg:col-span-5 xl:col-span-4 space-y-5">
              {blocks.technicians && (
                <TechniciansCard technicians={blocks.technicians} />
              )}
              {blocks.accounts && <AccountsCard accounts={blocks.accounts} />}
              {blocks.recent_activity && (
                <RecentActivityCard activities={blocks.recent_activity} />
              )}
            </div>
          </div>
        </div>
      )}
    </Container>
  );
}
