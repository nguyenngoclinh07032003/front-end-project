import { useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { Briefcase, ShieldAlert, Users } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Container } from '@/components/common/container';
import { PositionsPanel } from './components/positions-panel';
import { UserTable } from './components/user-table';

export function UsersPage() {
  const { can, isAdmin, hasRole } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const canViewUsers = can('users:view') || hasRole('admin') || isAdmin;
  const canViewPositions = can('positions:view') || hasRole('admin') || isAdmin;

  // Determine initial tab from URL param or first available permission
  const paramTab = searchParams.get('tab');
  const defaultTab =
    paramTab === 'positions' && canViewPositions
      ? 'positions'
      : canViewUsers
        ? 'users'
        : canViewPositions
          ? 'positions'
          : 'users';

  const [currentTab, setCurrentTab] = useState<'users' | 'positions'>(
    defaultTab,
  );

  const handleTabChange = (val: string) => {
    const tab = val as 'users' | 'positions';
    setCurrentTab(tab);
    setSearchParams((prev) => {
      const p = new URLSearchParams(prev);
      p.set('tab', tab);
      return p;
    });
  };

  if (!canViewUsers && !canViewPositions) {
    return (
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text="Nhân sự" />
            <ToolbarDescription>
              Quản lý tài khoản nhân viên, phân quyền và chức vụ hệ thống.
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
              Bạn không có quyền (<code>users:view</code> hoặc{' '}
              <code>positions:view</code>) để xem thông tin nhân sự hoặc chức
              vụ. Vui lòng liên hệ quản trị viên hệ thống để được cấp quyền.
            </p>
          </CardContent>
        </Card>
      </Container>
    );
  }

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text="Quản lý Nhân sự" />
          <ToolbarDescription>
            Quản lý tài khoản nhân viên, hồ sơ cá nhân, phân quyền và danh mục
            chức vụ công tác.
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>

      {canViewUsers && canViewPositions ? (
        <Tabs
          value={currentTab}
          onValueChange={handleTabChange}
          className="w-full flex flex-col gap-4"
        >
          <TabsList variant="line" size="md" className="border-b border-border">
            <TabsTrigger
              value="users"
              className="gap-2 text-xs font-semibold py-2.5"
            >
              <Users className="size-4" />
              <span>Danh sách nhân sự</span>
            </TabsTrigger>
            <TabsTrigger
              value="positions"
              className="gap-2 text-xs font-semibold py-2.5"
            >
              <Briefcase className="size-4" />
              <span>Chức vụ / Vị trí</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="m-0 focus-visible:outline-none">
            <UserTable />
          </TabsContent>

          <TabsContent
            value="positions"
            className="m-0 focus-visible:outline-none"
          >
            <PositionsPanel
              onFilterUsersByPosition={() => {
                handleTabChange('users');
              }}
            />
          </TabsContent>
        </Tabs>
      ) : canViewUsers ? (
        <UserTable />
      ) : (
        <PositionsPanel />
      )}
    </Container>
  );
}
