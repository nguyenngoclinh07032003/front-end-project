import { useAuth } from '@/auth/context/auth-context';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { ShieldAlert } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Container } from '@/components/common/container';
import { UserTable } from './components/user-table';

export function UsersPage() {
  const { can, isAdmin, hasRole } = useAuth();
  const canViewUsers =
    isAdmin || hasRole('MANAGER') || can('user.read.all') || can('users:view');

  if (!canViewUsers) {
    return (
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text="Nhân sự" />
            <ToolbarDescription>
              Quản lý tài khoản nhân viên, hồ sơ cá nhân và phân quyền.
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
              Bạn không có quyền xem thông tin nhân sự. Vui lòng liên hệ quản
              trị viên hệ thống để được cấp quyền.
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
            Quản lý tài khoản nhân viên, hồ sơ cá nhân và phân quyền.
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>

      <UserTable />
    </Container>
  );
}
