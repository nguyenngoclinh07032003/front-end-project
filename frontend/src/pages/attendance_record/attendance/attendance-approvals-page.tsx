import { useNavigate } from 'react-router';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarHeading,
  ToolbarPageTitle,
  ToolbarDescription,
} from '@/partials/common/toolbar';
import { useAuth } from '@/auth/context/auth-context';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { AttendanceApprovalsTable } from './components/attendance-approvals-table';

export function AttendanceApprovalsPage() {
  const navigate = useNavigate();
  const { can, isAdmin, hasRole } = useAuth();
  const canApprove = can('attendance:approve') || hasRole('admin') || isAdmin;

  if (!canApprove) {
    return (
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text="Duyệt ca làm việc" />
            <ToolbarDescription>
              Kiểm tra và phê duyệt các ca chấm công của nhân viên.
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
              Bạn không có quyền (<code>attendance:approve</code>) để duyệt hoặc từ
              chối ca làm việc. Vui lòng liên hệ quản trị viên hệ thống để được cấp quyền.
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
          <ToolbarPageTitle text="Duyệt ca làm việc" />
          <ToolbarDescription>
            Kiểm tra và phê duyệt các ca chấm công của nhân viên đang chờ duyệt trong toàn hệ thống.
          </ToolbarDescription>
        </ToolbarHeading>

        <Button
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={() => navigate('/attendance')}
        >
          <ArrowLeft className="size-4" />
          <span>Về bảng chấm công</span>
        </Button>
      </Toolbar>

      <AttendanceApprovalsTable />
    </Container>
  );
}
