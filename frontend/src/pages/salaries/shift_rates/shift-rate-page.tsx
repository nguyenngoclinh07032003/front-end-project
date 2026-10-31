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
import { ShiftRateTable } from './components/shift-rate-table';

export function ShiftRatePage() {
  const { can, isAdmin, hasRole } = useAuth();
  const canView = can('shift_rates:view') || hasRole('admin') || isAdmin;

  if (!canView) {
    return (
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text="Đơn giá ca" />
            <ToolbarDescription>
              Cấu hình các mốc đơn giá cho từng ca làm việc theo ngày thường và chủ nhật.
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
              Bạn không có quyền (<code>shift_rates:view</code>) để xem thông tin đơn giá ca. Vui lòng liên hệ Quản trị viên để được phân quyền.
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
          <ToolbarPageTitle text="Cấu hình Đơn giá ca" />
          <ToolbarDescription>
            Thiết lập đơn giá tính cho từng <strong>CA làm việc</strong> (ngày thường và chủ nhật) theo các mốc thời gian hiệu lực.
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>

      <ShiftRateTable />
    </Container>
  );
}
