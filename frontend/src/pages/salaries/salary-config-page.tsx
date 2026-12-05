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
  Briefcase,
  Calendar,
  CalendarDays,
  Coins,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ShiftRateTable } from './shift_rates/components/shift-rate-table';
import { AttendancePeriodsTable } from '../attendance_record/attendance_periods/components/attendance-periods-table';
import { useAttendancePeriods } from '../attendance_record/attendance_periods/api';
import { formatBonusAmount } from './attendance_bonuses/types';
import { formatSalaryDate } from './common/formatters';
import { EmployeeSalaryPolicyTable } from './components/employee-salary-policy-table';
import { PositionPolicyTable } from './position_policies/components/position-policy-table';
import { usePositionCurrentPolicies } from './position_policies/api';
import { useAttendanceBonuses, useShiftRatesCurrent } from './api';

export function SalaryConfigPage() {
  const { can } = useAuth();
  const location = useLocation();

  const canReadConfig = can('salary.config.read');
  const canManageConfig = can('salary.config.manage');

  // Fetch summary data for live KPI cards
  const currentYear = new Date().getFullYear();
  const { data: periods = [] } = useAttendancePeriods(currentYear, {
    enabled: canReadConfig,
  });

  const { data: positions = [] } = usePositionCurrentPolicies(undefined, {
    enabled: canReadConfig,
  });

  const { data: shiftRates = [] } = useShiftRatesCurrent(
    { includeInactive: false },
    { enabled: canReadConfig },
  );

  const { data: bonuses = [] } = useAttendanceBonuses({
    enabled: canReadConfig,
  });

  // KPI calculations
  const latestPeriod = periods.length > 0 ? periods[0] : null;

  const totalPositions = positions.length;
  const configuredPositions = positions.filter((p) => p.policy !== null).length;

  // Number of employees with overrides (either shift rate override or bonus override)
  const usersWithOverrideCount = useMemo(() => {
    const userIds = new Set<number>();
    if (Array.isArray(shiftRates)) {
      shiftRates.forEach((r) => {
        if (r.weekday || r.sunday) userIds.add(r.user.id);
      });
    }
    if (Array.isArray(bonuses)) {
      bonuses.forEach((b) => {
        if (b.user?.id) userIds.add(b.user.id);
      });
    }
    return userIds.size;
  }, [shiftRates, bonuses]);

  // Auto-scroll to section based on route path
  useEffect(() => {
    let targetId: string | null = null;
    const p = location.pathname;

    if (p.includes('/periods')) {
      targetId = 'section-periods';
    } else if (p.includes('/positions')) {
      targetId = 'section-positions';
    } else if (p.includes('/overrides') || p.includes('/shift-rates') || p.includes('/allowances')) {
      targetId = 'section-overrides';
    }

    if (targetId) {
      setTimeout(() => {
        const el = document.getElementById(targetId!);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 150);
    }
  }, [location.pathname]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (!canReadConfig) {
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
              Bạn không có quyền (<code>salary.config.read</code>) để xem các cấu hình lương và tham số kỳ lương. Vui lòng liên hệ Quản trị viên.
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
            Bảng điều khiển thiết lập định mức lương: Kỳ công, Chính sách chức vụ & Ghi đè riêng theo nhân viên.
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>

      {/* 2. Live KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* KPI 1: Kỳ tính lương gần nhất */}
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

        {/* KPI 2: Thưởng chuyên cần chung */}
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

        {/* KPI 3: Số chức vụ đã cấu hình */}
        <Card className="border border-border/80 bg-card shadow-2xs hover:border-emerald-500/30 transition-colors">
          <CardContent className="p-3.5 flex items-center gap-3">
            <div className="size-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Briefcase className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] font-medium text-muted-foreground block truncate">
                Chức vụ đã cấu hình
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-sm font-bold text-foreground">
                  {configuredPositions} / {totalPositions}
                </span>
                <Badge
                  variant="outline"
                  className={`text-[9px] py-0 px-1 font-medium ${
                    configuredPositions === totalPositions && totalPositions > 0
                      ? 'bg-emerald-500/5 text-emerald-600 border-emerald-500/20'
                      : 'bg-amber-500/5 text-amber-600 border-amber-500/20'
                  }`}
                >
                  {configuredPositions === totalPositions && totalPositions > 0 ? 'Đầy đủ' : 'Cần bổ sung'}
                </Badge>
              </div>
              <span className="text-[10px] text-muted-foreground block truncate mt-0.5">
                {totalPositions - configuredPositions > 0
                  ? `Còn ${totalPositions - configuredPositions} chức vụ chưa có mức`
                  : 'Tất cả chức vụ đã có mức lương'}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* KPI 4: Số người có ghi đè riêng */}
        <Card className="border border-border/80 bg-card shadow-2xs hover:border-purple-500/30 transition-colors">
          <CardContent className="p-3.5 flex items-center gap-3">
            <div className="size-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
              <Coins className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[11px] font-medium text-muted-foreground block truncate">
                Số người có ghi đè riêng
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-sm font-bold text-foreground">
                  {usersWithOverrideCount} nhân sự
                </span>
                <Badge variant="outline" className="text-[9px] py-0 px-1 font-medium bg-purple-500/5 text-purple-600 border-purple-500/20">
                  Ghi đè
                </Badge>
              </div>
              <span className="text-[10px] text-muted-foreground block truncate mt-0.5">
                Mức riêng khác chính sách chức vụ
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

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => scrollToSection('section-periods')}
            className="h-6.5 text-[11px] px-2.5 gap-1.5 rounded-full hover:bg-blue-500/10 hover:text-blue-600 hover:border-blue-500/30"
          >
            <CalendarDays className="size-3 text-blue-500" />
            <span>1. Kỳ công</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => scrollToSection('section-positions')}
            className="h-6.5 text-[11px] px-2.5 gap-1.5 rounded-full hover:bg-emerald-500/10 hover:text-emerald-600 hover:border-emerald-500/30"
          >
            <Briefcase className="size-3 text-emerald-500" />
            <span>2. Chính sách chức vụ</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => scrollToSection('section-overrides')}
            className="h-6.5 text-[11px] px-2.5 gap-1.5 rounded-full hover:bg-purple-500/10 hover:text-purple-600 hover:border-purple-500/30"
          >
            <Users className="size-3 text-purple-500" />
            <span>3. Ghi đè riêng</span>
          </Button>
        </div>

        <div className="hidden md:flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="size-1.5 rounded-full bg-emerald-500" />
          <span>Thứ tự áp dụng: Ghi đè riêng → Chính sách chức vụ → 0 ₫</span>
        </div>
      </div>

      {/* ========================================================
          PHẦN 1: KỲ CÔNG (FULL WIDTH)
         ======================================================== */}
      <div id="section-periods" className="scroll-mt-16 flex flex-col gap-3">
        <div className="flex items-center justify-between pb-2 border-b-2 border-blue-500/30">
          <div className="flex items-center gap-2">
            <div className="size-6 rounded-md bg-blue-500 text-white flex items-center justify-center font-bold text-xs shadow-2xs">
              1
            </div>
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                Kỳ công (Tham số chung)
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Quy chuẩn chu kỳ tính công, khoảng ngày & mức thưởng chuyên cần áp dụng chung toàn công ty
              </p>
            </div>
          </div>
          <Badge variant="outline" className="text-[10px] bg-blue-500/5 text-blue-600 dark:text-blue-400 border-blue-500/20 hidden sm:inline-flex">
            Toàn công ty
          </Badge>
        </div>

        <AttendancePeriodsTable />
      </div>

      {/* ========================================================
          PHẦN 2: CHÍNH SÁCH THEO CHỨC VỤ (FULL WIDTH)
         ======================================================== */}
      <div id="section-positions" className="scroll-mt-16 flex flex-col gap-3 pt-2">
        <div className="flex items-center justify-between pb-2 border-b-2 border-emerald-500/30">
          <div className="flex items-center gap-2">
            <div className="size-6 rounded-md bg-emerald-500 text-white flex items-center justify-center font-bold text-xs shadow-2xs">
              2
            </div>
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                Chính sách theo chức vụ
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Đơn giá ca, phụ cấp trách nhiệm và mức thưởng chuyên cần chuẩn theo từng chức vụ
              </p>
            </div>
          </div>
          <Badge variant="outline" className="text-[10px] bg-emerald-500/5 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 hidden sm:inline-flex">
            Theo chức vụ
          </Badge>
        </div>

        <PositionPolicyTable canManage={canManageConfig} />
      </div>

      {/* ========================================================
          PHẦN 3: GHI ĐÈ RIÊNG THEO NHÂN VIÊN (2 COLUMNS)
         ======================================================== */}
      <div id="section-overrides" className="scroll-mt-16 flex flex-col gap-3 pt-2">
        <div className="flex items-center justify-between pb-2 border-b-2 border-purple-500/30">
          <div className="flex items-center gap-2">
            <div className="size-6 rounded-md bg-purple-500 text-white flex items-center justify-center font-bold text-xs shadow-2xs">
              3
            </div>
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                Ghi đè riêng theo nhân viên
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Thiết lập mức riêng cho nhân viên đặc biệt (người không ghi đè sẽ nhận giá trị theo chức vụ)
              </p>
            </div>
          </div>
          <Badge variant="outline" className="text-[10px] bg-purple-500/5 text-purple-600 border-purple-500/20 hidden sm:inline-flex">
            Ghi đè cá nhân
          </Badge>
        </div>

        {/* 2-Column Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start pb-12">
          {/* Cột 1: Đơn giá ca làm việc riêng */}
          <div className="min-w-0">
            <ShiftRateTable />
          </div>

          {/* Cột 2: Phụ cấp & Thưởng riêng */}
          <div className="min-w-0">
            <EmployeeSalaryPolicyTable />
          </div>
        </div>
      </div>
    </Container>
  );
}
