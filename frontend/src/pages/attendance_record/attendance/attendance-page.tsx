import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarHeading,
  ToolbarPageTitle,
  ToolbarDescription,
} from '@/partials/common/toolbar';
import { useAuth } from '@/auth/context/auth-context';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import {
  AlertTriangle,
  Building2,
  CalendarCog,
  ShieldCheck,
  User,
} from 'lucide-react';
import { AttendanceGrid } from './components/attendance-grid';
import { AttendanceApprovalsTable } from './components/attendance-approvals-table';
import { ShiftsTab } from '../shifts/components/shifts-tab';
import { ViolationsTab } from '../violations/components/violations-tab';

export type AttendanceTab =
  | 'company'
  | 'me'
  | 'approvals'
  | 'shifts'
  | 'violations';

/**
 * "Bảng chấm công" — mounted at `/attendance`.
 * Unified page providing:
 * 1. "Toàn công ty" (`company`): requires `attendance.read.all`.
 * 2. "Công của tôi" (`me`): requires `attendance.clock.own`.
 * 3. "Duyệt ca" (`approvals`): requires `attendance.review`.
 * 4. "Ca làm việc" (`shifts`): requires `attendance.config.manage`.
 * 5. "Vi phạm" (`violations`): requires `violation.read` or `attendance.clock.own`.
 */
export function AttendancePage() {
  const { can } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const canViewCompany = can('attendance.read.all');
  const canClockOwn = can('attendance.clock.own');
  const canApprove = can('attendance.review');
  const canManageShifts = can('attendance.config.manage');
  const canViewViolations =
    can('violation.read') || can('attendance.clock.own');

  // List of tabs this user is permitted to see
  const availableTabs = useMemo(() => {
    const tabs: { id: AttendanceTab; label: string; icon: typeof Building2 }[] =
      [];
    if (canViewCompany) {
      tabs.push({ id: 'company', label: 'Toàn công ty', icon: Building2 });
    }
    if (canClockOwn) {
      tabs.push({ id: 'me', label: 'Công của tôi', icon: User });
    }
    if (canApprove) {
      tabs.push({ id: 'approvals', label: 'Duyệt ca', icon: ShieldCheck });
    }
    if (canManageShifts) {
      tabs.push({ id: 'shifts', label: 'Ca làm việc', icon: CalendarCog });
    }
    if (canViewViolations) {
      tabs.push({ id: 'violations', label: 'Vi phạm', icon: AlertTriangle });
    }
    return tabs;
  }, [
    canViewCompany,
    canClockOwn,
    canApprove,
    canManageShifts,
    canViewViolations,
  ]);

  const paramTab = searchParams.get('tab');

  // Handle redirects for deprecated tabs
  useEffect(() => {
    if (paramTab === 'periods') {
      navigate('/salaries/config/periods', { replace: true });
    }
  }, [paramTab, navigate]);

  // Determine initial valid tab based on permissions
  const getValidTab = useCallback(
    (requested: string | null): AttendanceTab => {
      if (requested && availableTabs.some((t) => t.id === requested)) {
        return requested as AttendanceTab;
      }
      return availableTabs[0]?.id || 'me';
    },
    [availableTabs],
  );

  const [activeTab, setActiveTab] = useState<AttendanceTab>(() =>
    getValidTab(paramTab),
  );

  // Sync state if URL searchParam changes or permissions change
  useEffect(() => {
    const valid = getValidTab(paramTab);
    setActiveTab(valid);
  }, [paramTab, getValidTab]);

  const handleTabChange = (val: string) => {
    const nextTab = val as AttendanceTab;
    setActiveTab(nextTab);
    setSearchParams((prev) => {
      const p = new URLSearchParams(prev);
      p.set('tab', nextTab);
      return p;
    });
  };

  // Dynamic Toolbar heading & description
  const pageTitle =
    activeTab === 'approvals'
      ? 'Duyệt ca làm việc'
      : activeTab === 'shifts'
      ? 'Quản lý Ca làm việc'
      : activeTab === 'violations'
      ? 'Quản lý Vi phạm & Kỷ luật'
      : activeTab === 'company'
      ? 'Chấm công toàn công ty'
      : 'Bảng chấm công';

  const pageDescription =
    activeTab === 'approvals'
      ? 'Kiểm tra và phê duyệt các ca chấm công của nhân viên đang chờ duyệt trong toàn hệ thống.'
      : activeTab === 'shifts'
      ? 'Khai báo danh mục ca làm việc nền tảng, thiết lập khung giờ và theo dõi lịch sử chấm công theo ca.'
      : activeTab === 'violations'
      ? 'Theo dõi biên bản kỷ luật, tiền phạt và các vi phạm quy chế chấm công của nhân sự.'
      : activeTab === 'company'
      ? 'Theo dõi ma trận chấm công toàn công ty, lịch sử vào ca và tổng hợp công tháng.'
      : 'Theo dõi lịch sử vào ca và bảng tổng hợp ngày công cá nhân của bạn.';

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text={pageTitle} />
          <ToolbarDescription>{pageDescription}</ToolbarDescription>
        </ToolbarHeading>

        <div className="flex items-center gap-2">
          {/* Quick tab switch to Approvals if canApprove and not currently on approvals tab */}
          {canApprove && activeTab !== 'approvals' && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
              onClick={() => handleTabChange('approvals')}
            >
              <ShieldCheck className="size-4" />
              <span>Duyệt ca</span>
            </Button>
          )}
        </div>
      </Toolbar>

      {/* If user has access to more than 1 tab, render Tabs wrapper */}
      {availableTabs.length > 1 ? (
        <Tabs
          value={activeTab}
          onValueChange={handleTabChange}
          className="w-full flex flex-col gap-4"
        >
          <div className="w-full overflow-x-auto">
            <TabsList
              variant="line"
              size="md"
              className="w-max min-w-full justify-start border-b border-border"
            >
              {availableTabs.map((tab) => {
                const IconComp = tab.icon;
                return (
                  <TabsTrigger
                    key={tab.id}
                    value={tab.id}
                    className="gap-2 text-xs font-semibold py-2.5 whitespace-nowrap"
                  >
                    <IconComp className="size-4" />
                    <span>{tab.label}</span>
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </div>

          {canViewCompany && (
            <TabsContent
              value="company"
              className="m-0 focus-visible:outline-none"
            >
              <AttendanceGrid
                mode="company"
                isActive={activeTab === 'company'}
                onNavigateToApprovals={() => handleTabChange('approvals')}
              />
            </TabsContent>
          )}

          {canClockOwn && (
            <TabsContent value="me" className="m-0 focus-visible:outline-none">
              <AttendanceGrid mode="me" isActive={activeTab === 'me'} />
            </TabsContent>
          )}

          {canApprove && (
            <TabsContent
              value="approvals"
              className="m-0 focus-visible:outline-none"
            >
              <AttendanceApprovalsTable isActive={activeTab === 'approvals'} />
            </TabsContent>
          )}

          {canManageShifts && (
            <TabsContent
              value="shifts"
              className="m-0 focus-visible:outline-none"
            >
              <ShiftsTab />
            </TabsContent>
          )}

          {canViewViolations && (
            <TabsContent
              value="violations"
              className="m-0 focus-visible:outline-none"
            >
              <ViolationsTab />
            </TabsContent>
          )}
        </Tabs>
      ) : availableTabs.length === 1 ? (
        /* Only 1 tab available - render directly without tab header */
        availableTabs[0].id === 'company' ? (
          <AttendanceGrid mode="company" isActive={true} />
        ) : availableTabs[0].id === 'approvals' ? (
          <AttendanceApprovalsTable isActive={true} />
        ) : availableTabs[0].id === 'shifts' ? (
          <ShiftsTab />
        ) : availableTabs[0].id === 'violations' ? (
          <ViolationsTab />
        ) : (
          <AttendanceGrid mode="me" isActive={true} />
        )
      ) : null}
    </Container>
  );
}
