import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarHeading,
  ToolbarPageTitle,
  ToolbarDescription,
} from '@/partials/common/toolbar';
import { useAuth } from '@/auth/context/auth-context';
import { ShieldAlert } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { ShiftTable } from './components/shift-table';

export function ShiftsPage() {
  const { can, isAdmin, hasRole } = useAuth();
  const canViewShifts = can('attendance.config.manage') || hasRole('admin') || isAdmin;

  if (!canViewShifts) {
    return (
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text="Ca làm việc" />
            <ToolbarDescription>
              Quản lý danh mục ca làm việc, khung giờ và quy định chấm công.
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
              Bạn không có quyền (<code>shifts:view</code>) để xem danh mục ca làm
              việc. Vui lòng liên hệ quản trị viên hệ thống để được cấp quyền.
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
          <ToolbarPageTitle text="Quản lý Ca làm việc" />
          <ToolbarDescription>
            Khai báo danh mục ca làm việc nền tảng, thiết lập khung giờ và theo dõi lịch sử chấm công theo ca.
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>

      <ShiftTable />
    </Container>
  );
}
