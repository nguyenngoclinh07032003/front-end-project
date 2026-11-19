import { useAuth } from '@/auth/context/auth-context';
import { Container } from '@/components/common/container';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { RefreshCw, LayoutDashboard, Shield, AlertCircle } from 'lucide-react';
import { useDashboard } from './api/dashboard.api';
import { QueueCards } from './components/queue-cards';
import { OperationsCard } from './components/operations-card';
import { TechniciansCard } from './components/technicians-card';
import { OverdueJobsCard } from './components/overdue-jobs-card';
import { AccountsCard } from './components/accounts-card';
import { RecentActivityCard } from './components/recent-activity-card';

export function Dashboards() {
  const { user } = useAuth();
  const { data, isLoading, isError, refetch, isFetching } = useDashboard();

  const blocks = data?.blocks || {};
  const hasAnyBlock = Object.keys(blocks).length > 0;

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      {/* 1. Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border/60">
        <div>
          <div className="flex items-center gap-2">
            <LayoutDashboard className="size-5 text-primary" />
            <h1 className="text-xl font-bold text-foreground">
              Bảng Điều Khiển Tổng Quan
            </h1>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Xin chào,{' '}
            <span className="font-semibold text-foreground">
              {user?.full_name || user?.username || 'Nhân viên'}
            </span>{' '}
            • Chúc bạn một ngày làm việc hiệu quả
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {data?.generated_at && (
            <span className="text-[11px] text-muted-foreground font-mono hidden md:inline">
              Dữ liệu lúc:{' '}
              {new Date(data.generated_at).toLocaleTimeString('vi-VN')}
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="h-8 text-xs gap-1.5"
          >
            <RefreshCw
              className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`}
            />
            Làm mới
          </Button>
        </div>
      </div>

      {/* 2. Loading State */}
      {isLoading && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 space-y-4">
              <Skeleton className="h-72 rounded-xl" />
              <Skeleton className="h-48 rounded-xl" />
            </div>
            <div className="lg:col-span-4 space-y-4">
              <Skeleton className="h-60 rounded-xl" />
              <Skeleton className="h-60 rounded-xl" />
            </div>
          </div>
        </div>
      )}

      {/* 3. Error State */}
      {isError && !isLoading && (
        <Card className="border border-destructive/30 bg-destructive/5">
          <CardContent className="p-6 flex flex-col items-center justify-center text-center gap-2">
            <AlertCircle className="size-8 text-destructive" />
            <h3 className="text-sm font-semibold text-foreground">
              Không thể tải dữ liệu bảng điều khiển
            </h3>
            <p className="text-xs text-muted-foreground max-w-sm">
              Đã xảy ra sự cố khi kết nối tới hệ thống. Vui lòng thử lại sau.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
              className="mt-2 text-xs"
            >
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
                  <CardContent className="p-8 text-center space-y-2">
                    <Shield className="size-10 text-primary/40 mx-auto" />
                    <h3 className="text-sm font-semibold text-foreground">
                      Chào mừng đến với Cổng Vận Hành HRMSS
                    </h3>
                    <p className="text-xs text-muted-foreground max-w-md mx-auto">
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
