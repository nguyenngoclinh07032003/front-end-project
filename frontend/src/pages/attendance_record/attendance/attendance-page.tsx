import { useState, useEffect, useMemo } from 'react';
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
import { Building2, LogIn, ShieldCheck, User } from 'lucide-react';
import { AttendanceGrid } from './components/attendance-grid';
import { AttendanceApprovalsTable } from './components/attendance-approvals-table';
import { CheckInDialog } from './components/check-in-dialog';

export type AttendanceTab = 'company' | 'me' | 'approvals';

/**
 * "Bảng chấm công" — mounted at `/attendance`.
 * Unified page providing:
 * 1. "Toàn công ty" (`company`): requires `attendance.read.all`.
 * 2. "Công của tôi" (`me`): requires `attendance.clock.own`.
 * 3. "Duyệt ca" (`approvals`): requires `attendance.review`.
 */
export function AttendancePage() {
  const { can } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const canViewCompany = can('attendance.read.all');
  const canClockOwn = can('attendance.clock.own');
  const canApprove = can('attendance.review');

  // List of tabs this user is permitted to see
  const availableTabs = useMemo(() => {
    const tabs: { id: AttendanceTab; label: string; icon: typeof Building2 }[] = [];
    if (canViewCompany) {
      tabs.push({ id: 'company', label: 'Toàn công ty', icon: Building2 });
    }
    if (canClockOwn) {
      tabs.push({ id: 'me', label: 'Công của tôi', icon: User });
    }
    if (canApprove) {
      tabs.push({ id: 'approvals', label: 'Duyệt ca', icon: ShieldCheck });
    }
    return tabs;
  }, [canViewCompany, canClockOwn, canApprove]);

  const paramTab = searchParams.get('tab');

  // Handle redirects for deprecated tabs
  useEffect(() => {
    if (paramTab === 'periods') {
      navigate('/salaries/config/periods', { replace: true });
    }
  }, [paramTab, navigate]);

  // Determine initial valid tab based on permissions
  const getValidTab = (requested: string | null): AttendanceTab => {
    if (requested && availableTabs.some((t) => t.id === requested)) {
      return requested as AttendanceTab;
    }
    return availableTabs[0]?.id || 'me';
  };

  const [activeTab, setActiveTab] = useState<AttendanceTab>(() => getValidTab(paramTab));

  // Sync state if URL searchParam changes or permissions change
  useEffect(() => {
    const valid = getValidTab(paramTab);
    setActiveTab(valid);
  }, [paramTab, availableTabs]);

  const handleTabChange = (val: string) => {
    const nextTab = val as AttendanceTab;
    setActiveTab(nextTab);
    setSearchParams((prev) => {
      const p = new URLSearchParams(prev);
      p.set('tab', nextTab);
      return p;
    });
  };

  const [checkInOpen, setCheckInOpen] = useState(false);

  // Dynamic Toolbar heading & description
  const pageTitle =
    activeTab === 'approvals'
      ? 'Duyệt ca làm việc'
      : activeTab === 'company'
      ? 'Chấm công toàn công ty'
      : 'Bảng chấm công';

  const pageDescription =
    activeTab === 'approvals'
      ? 'Kiểm tra và phê duyệt các ca chấm công của nhân viên đang chờ duyệt trong toàn hệ thống.'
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
          {/* Check-In Action Button - Only when has attendance.clock.own */}
          {canClockOwn && (
            <Button
              variant="primary"
              size="sm"
              className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
              onClick={() => setCheckInOpen(true)}
            >
              <LogIn className="size-4" />
              <span>Vào ca ngay</span>
            </Button>
          )}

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
          <TabsList variant="line" size="md" className="border-b border-border">
            {availableTabs.map((tab) => {
              const IconComp = tab.icon;
              return (
                <TabsTrigger
                  key={tab.id}
                  value={tab.id}
                  className="gap-2 text-xs font-semibold py-2.5"
                >
                  <IconComp className="size-4" />
                  <span>{tab.label}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>

          {canViewCompany && (
            <TabsContent value="company" className="m-0 focus-visible:outline-none">
              <AttendanceGrid
                mode="company"
                isActive={activeTab === 'company'}
                onNavigateToApprovals={() => handleTabChange('approvals')}
              />
            </TabsContent>
          )}

          {canClockOwn && (
            <TabsContent value="me" className="m-0 focus-visible:outline-none">
              <AttendanceGrid
                mode="me"
                isActive={activeTab === 'me'}
              />
            </TabsContent>
          )}

          {canApprove && (
            <TabsContent value="approvals" className="m-0 focus-visible:outline-none">
              <AttendanceApprovalsTable isActive={activeTab === 'approvals'} />
            </TabsContent>
          )}
        </Tabs>
      ) : availableTabs.length === 1 ? (
        /* Only 1 tab available - render directly without tab header */
        availableTabs[0].id === 'company' ? (
          <AttendanceGrid mode="company" isActive={true} />
        ) : availableTabs[0].id === 'approvals' ? (
          <AttendanceApprovalsTable isActive={true} />
        ) : (
          <AttendanceGrid mode="me" isActive={true} />
        )
      ) : null}

      {/* Global Check-in Dialog */}
      {canClockOwn && (
        <CheckInDialog open={checkInOpen} onOpenChange={setCheckInOpen} />
      )}
    </Container>
  );
}
