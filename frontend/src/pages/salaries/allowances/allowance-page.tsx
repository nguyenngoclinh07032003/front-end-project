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
import { AllowanceTable } from './components/allowance-table';

export function AllowancePage() {
  const { can, isAdmin, hasRole } = useAuth();
  const canView = can('allowances:view') || hasRole('admin') || isAdmin;

  if (!canView) {
    return (
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text="Phụ cấp trách nhiệm" />
            <ToolbarDescription>
              Cấu hình các mốc phụ cấp trách nhiệm áp dụng cho nhân sự công ty.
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
              Bạn không có quyền (<code>allowances:view</code>) để xem thông tin phụ cấp trách nhiệm. Vui lòng liên hệ Quản trị viên để được cấp quyền.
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
          <ToolbarPageTitle text="Cấu hình Phụ cấp trách nhiệm" />
          <ToolbarDescription>
            Thiết lập định mức phụ cấp trách nhiệm theo thời gian. Mức này được chi trả nếu nhân viên không vi phạm vượt quá chỉ tiêu trong kỳ chấm công.
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>

      <AllowanceTable />
    </Container>
  );
}
