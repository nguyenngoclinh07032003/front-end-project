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
import { ShiftsTab } from './components/shifts-tab';

export function ShiftsPage() {
  const { can } = useAuth();
  const canViewShifts =
    can('attendance.config.manage') ||
    can('attendance.read.all') ||
    can('request.read.all');

  if (!canViewShifts) {
    return (
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text="Ca làm việc" />
            <ToolbarDescription>
              Quản lý danh mục ca làm việc, lịch ca thợ và quy định chấm công.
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
              Bạn không có quyền để xem ca làm việc.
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
            Theo dõi, xếp ca làm việc cho kỹ thuật viên theo ngày và quản lý danh mục ca mẫu nền tảng.
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>

      <ShiftsTab />
    </Container>
  );
}
