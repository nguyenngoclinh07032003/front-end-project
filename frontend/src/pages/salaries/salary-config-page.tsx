import { useEffect, useMemo } from 'react';
import { useLocation } from 'react-router';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarHeading,
  ToolbarPageTitle,
  ToolbarDescription,
} from '@/partials/common/toolbar';
import { useAuth } from '@/auth/context/auth-context';
import {
  Award,
  Calendar,
  CalendarDays,
  Coins,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ShiftRateTable } from './shift_rates/components/shift-rate-table';
import { AttendancePeriodsTable } from '../attendance_record/attendance_periods/components/attendance-periods-table';
import { useAttendancePeriods } from '../attendance_record/attendance_periods/api';
import { AttendanceBonusItem, formatBonusAmount } from './attendance_bonuses/types';
import { useAttendanceBonuses } from './api';
import { formatSalaryDate } from './common/formatters';
import { EmployeeSalaryPolicyTable } from './components/employee-salary-policy-table';

export type SalaryConfigTab =
  | 'periods'
  | 'attendance-bonuses'
  | 'shift-rates'
  | 'allowances';

interface SalaryConfigPageProps {
  defaultTab?: SalaryConfigTab;
}

export function SalaryConfigPage({ defaultTab }: SalaryConfigPageProps) {
  const { can, isAdmin, hasRole } = useAuth();
  const location = useLocation();

  const canViewPeriods =
    can('attendance_config:view') || hasRole('admin') || isAdmin;
  const canViewBonuses =
    can('attendance_config:view') || hasRole('admin') || isAdmin;
  const canViewShiftRates =
    can('shift_rates:view') || hasRole('admin') || isAdmin;
  const canViewAllowances =
    can('allowances:view') || hasRole('admin') || isAdmin;

  const hasAnyPermission =
    canViewPeriods || canViewBonuses || canViewShiftRates || canViewAllowances;

  // Fetch summary data for live KPI cards
  const currentYear = new Date().getFullYear();
  const { data: periods = [] } = useAttendancePeriods(currentYear, {
    enabled: canViewPeriods,
  });

  const { data: rawBonuses = [] } = useAttendanceBonuses({
    enabled: canViewBonuses,
  });

  const bonusItems: AttendanceBonusItem[] = useMemo(() => {
    if (Array.isArray(rawBonuses)) return rawBonuses;
    return (rawBonuses as any)?.items || (rawBonuses as any)?.data || [];
  }, [rawBonuses]);

  // Unique employees with exceptions
  const uniqueExceptionUsers = useMemo(() => {
    const userIds = new Set<number>();
    bonusItems.forEach((b) => userIds.add(b.user.id));
    return userIds.size;
  }, [bonusItems]);

  const latestPeriod = periods.length > 0 ? periods[0] : null;

  // Auto-scroll to section if requested
  useEffect(() => {
    let targetId: string | null = null;
    if (
      location.pathname.includes('/attendance-bonuses') ||
      defaultTab === 'attendance-bonuses' ||
      location.pathname.includes('/allowances') ||
      defaultTab === 'allowances'
    ) {
      targetId = 'section-employee-policies';
    } else if (location.pathname.includes('/periods') || defaultTab === 'periods') {
      targetId = 'section-periods';
    } else if (location.pathname.includes('/shift-rates') || defaultTab === 'shift-rates') {
      targetId = 'section-shift-rates';
    }

    if (targetId) {
      setTimeout(() => {
        const el = document.getElementById(targetId!);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 150);
    }
  }, [location.pathname, defaultTab]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (!hasAnyPermission) {
    return (
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text="Cấu hình lương" />
            <ToolbarDescription>
              Cấu hình các tham số và định mức tính lương toàn công ty.
            </ToolbarDescription>
          </ToolbarHeading>
        </Toolbar>

        <Card className="border border-border">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <div className="size-16 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-4">
              <ShieldAlert className="size-8" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-1">
              Truy cập bị từ chối
            </h3>
            <p className="text-sm text-muted-foreground max-w-md">
              Bạn không có quyền xem các cấu hình lương và tham số kỳ lương. Vui lòng liên hệ Quản trị viên để được cấp quyền.
            </p>
          </CardContent>
        </Card>
      </Container>
    );
  }

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      {/* 1. Header Toolbar */}
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text="Cấu hình lương" />
          <ToolbarDescription>
            Bảng điều khiển tập trung toàn bộ định mức và chính sách tính lương: Tham số chung của công ty & Chính sách theo nhân sự.
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>

      {/* 2. Live KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* KPI 1: Kỳ tính lương đang mở */}
        <Card className="border border-border/80 bg-card shadow-2xs hover:border-blue-500/30 transition-colors">
          <CardContent className="p-3.5 flex items-center gap-3">
            <div className="size-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Calendar className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] font-medium text-muted-foreground block truncate">
                Kỳ tính lương gần nhất
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-sm font-bold text-foreground truncate">
                  {latestPeriod ? `Tháng ${latestPeriod.payMonth}/${latestPeriod.payYear}` : 'Chưa có'}
                </span>
                {latestPeriod && (
                  <Badge variant="outline" className="text-[9px] py-0 px-1 font-mono bg-blue-500/5 text-blue-600 border-blue-500/20">
                    {latestPeriod.payrollCount > 0 ? 'Đã chốt' : 'Đang mở'}
                  </Badge>
                )}
              </div>
              <span className="text-[10px] text-muted-foreground block truncate mt-0.5 font-mono">
                {latestPeriod ? `${formatSalaryDate(latestPeriod.periodStart)} → ${formatSalaryDate(latestPeriod.periodEnd)}` : 'Chưa cấu hình'}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* KPI 2: Mức thưởng chuyên cần chung */}
        <Card className="border border-border/80 bg-card shadow-2xs hover:border-amber-500/30 transition-colors">
          <CardContent className="p-3.5 flex items-center gap-3">
            <div className="size-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Award className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] font-medium text-muted-foreground block truncate">
                Thưởng chuyên cần chung
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-sm font-bold font-mono text-foreground truncate">
                  {latestPeriod ? formatBonusAmount(latestPeriod.bonusAmount) : '—'}
                </span>
                {latestPeriod && (
                  <Badge variant="outline" className="text-[9px] py-0 px-1 font-medium bg-amber-500/5 text-amber-600 border-amber-500/20">
                    Toàn cty
                  </Badge>
                )}
              </div>
              <span className="text-[10px] text-muted-foreground block truncate mt-0.5">
                {latestPeriod ? `Đủ ≥ ${latestPeriod.minShiftsForBonus} ca quy định` : 'Chưa thiết lập'}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* KPI 3: Ngoại lệ chuyên cần */}
        <Card className="border border-border/80 bg-card shadow-2xs hover:border-emerald-500/30 transition-colors">
          <CardContent className="p-3.5 flex items-center gap-3">
            <div className="size-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Sparkles className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] font-medium text-muted-foreground block truncate">
                Ngoại lệ thưởng riêng
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-sm font-bold text-foreground">
                  {uniqueExceptionUsers} nhân sự
                </span>
                <Badge
                  variant="outline"
                  className={`text-[9px] py-0 px-1 font-medium ${
                    uniqueExceptionUsers > 0
                      ? 'bg-emerald-500/5 text-emerald-600 border-emerald-500/20'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {uniqueExceptionUsers > 0 ? 'Mức riêng' : 'Ăn mức chung'}
                </Badge>
              </div>
              <span className="text-[10px] text-muted-foreground block truncate mt-0.5">
                {uniqueExceptionUsers === 0
                  ? 'Cả công ty ăn mức chung'
                  : 'Ghi đè mức chung của kỳ'}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* KPI 4: Định mức phụ cấp & đơn giá */}
        <Card className="border border-border/80 bg-card shadow-2xs hover:border-purple-500/30 transition-colors">
          <CardContent className="p-3.5 flex items-center gap-3">
            <div className="size-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
              <Coins className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] font-medium text-muted-foreground block truncate">
                Đơn giá ca & Phụ cấp
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-sm font-bold text-foreground">
                  Tự động theo ca
                </span>
              </div>
              <span className="text-[10px] text-muted-foreground block truncate mt-0.5">
                Ca thường, Chủ nhật & Vi phạm
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 3. Quick Navigation Pills Bar */}
      <div className="sticky top-0 z-20 -mx-4 px-4 py-2 bg-background/90 backdrop-blur-md border-y border-border/60 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-muted-foreground mr-1">
            Đi nhanh:
          </span>

          {canViewPeriods && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => scrollToSection('section-periods')}
              className="h-6.5 text-[11px] px-2.5 gap-1.5 rounded-full hover:bg-blue-500/10 hover:text-blue-600 hover:border-blue-500/30"
            >
              <CalendarDays className="size-3 text-blue-500" />
              <span>1. Tham số chung</span>
            </Button>
          )}

          {canViewShiftRates && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => scrollToSection('section-shift-rates')}
              className="h-6.5 text-[11px] px-2.5 gap-1.5 rounded-full hover:bg-amber-500/10 hover:text-amber-600 hover:border-amber-500/30"
            >
              <Coins className="size-3 text-amber-500" />
              <span>2. Đơn giá ca</span>
            </Button>
          )}

          {(canViewAllowances || canViewBonuses) && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => scrollToSection('section-employee-policies')}
              className="h-6.5 text-[11px] px-2.5 gap-1.5 rounded-full hover:bg-emerald-500/10 hover:text-emerald-600 hover:border-emerald-500/30"
            >
              <Users className="size-3 text-emerald-500" />
              <span>3. Phụ cấp & Thưởng riêng</span>
            </Button>
          )}
        </div>

        <div className="hidden md:flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          <span>Bố cục: Hàng 1 (Tham số chung) · Hàng 2 (Chính sách nhân sự: 2 cột)</span>
        </div>
      </div>

      {/* ========================================================
          ROW 1: THAM SỐ CHUNG TOÀN CÔNG TY (FULL WIDTH)
         ======================================================== */}
      {canViewPeriods && (
        <div id="section-periods" className="scroll-mt-16 flex flex-col gap-3">
          {/* Section Header */}
          <div className="flex items-center justify-between pb-2 border-b-2 border-blue-500/30">
            <div className="flex items-center gap-2">
              <div className="size-6 rounded-md bg-blue-500 text-white flex items-center justify-center font-bold text-xs shadow-2xs">
                A
              </div>
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                  Tham số chung toàn công ty
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  Quy chuẩn chu kỳ tính công, mốc chốt & mức thưởng chuyên cần áp dụng chung toàn công ty
                </p>
              </div>
            </div>
            <Badge variant="outline" className="text-[10px] bg-blue-500/5 text-blue-600 border-blue-500/20 hidden sm:inline-flex">
              Quy mô công ty
            </Badge>
          </div>

          <AttendancePeriodsTable />
        </div>
      )}

      {/* ========================================================
          ROW 2: CHÍNH SÁCH THEO NHÂN SỰ (2 COLUMNS)
         ======================================================== */}
      {(canViewShiftRates || canViewAllowances || canViewBonuses) && (
        <div className="flex flex-col gap-3 pt-2">
          {/* Section Header */}
          <div className="flex items-center justify-between pb-2 border-b-2 border-emerald-500/30">
            <div className="flex items-center gap-2">
              <div className="size-6 rounded-md bg-emerald-500 text-white flex items-center justify-center font-bold text-xs shadow-2xs">
                B
              </div>
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                  Chính sách theo nhân sự
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  Đơn giá ca làm việc, Phụ cấp trách nhiệm & Ngoại lệ thưởng chuyên cần riêng theo từng người
                </p>
              </div>
            </div>
            <Badge variant="outline" className="text-[10px] bg-emerald-500/5 text-emerald-600 border-emerald-500/20 hidden sm:inline-flex">
              Từng nhân sự
            </Badge>
          </div>

          {/* 2-Column Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start pb-12">
            {/* Cột 1: Đơn giá ca làm việc */}
            {canViewShiftRates && (
              <div id="section-shift-rates" className="scroll-mt-16 min-w-0">
                <ShiftRateTable />
              </div>
            )}

            {/* Cột 2: Chính sách & Định mức theo nhân sự */}
            {(canViewAllowances || canViewBonuses) && (
              <div id="section-employee-policies" className="scroll-mt-16 min-w-0">
                <EmployeeSalaryPolicyTable />
              </div>
            )}
          </div>
        </div>
      )}
    </Container>
  );
}
