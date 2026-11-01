import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarHeading,
  ToolbarPageTitle,
  ToolbarDescription,
} from '@/partials/common/toolbar';
import { useAuth } from '@/auth/context/auth-context';
import { Card, CardContent } from '@/components/ui/card';
import { ShieldAlert } from 'lucide-react';
import { AttendanceBonusTable } from './components/attendance-bonus-table';

export function AttendanceBonusPage() {
  const { can, isAdmin, hasRole } = useAuth();
  const canView = can('attendance_config:view') || hasRole('admin') || isAdmin;

  if (!canView) {
    return (
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text="Thưởng chuyên cần riêng" />
            <ToolbarDescription>
              Danh sách ngoại lệ mức thưởng chuyên cần riêng cho từng nhân sự.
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
              Bạn không có quyền (<code>attendance_config:view</code>) để xem danh
              sách ngoại lệ mức thưởng chuyên cần riêng. Vui lòng liên hệ Quản trị viên
              để được cấp quyền.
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
          <ToolbarPageTitle text="Thưởng chuyên cần riêng" />
          <ToolbarDescription>
            Thiết lập danh sách ngoại lệ mức thưởng chuyên cần cho từng nhân sự
            (ghi đè mức thưởng chung của kỳ tính lương).
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>

      <AttendanceBonusTable />
    </Container>
  );
}
