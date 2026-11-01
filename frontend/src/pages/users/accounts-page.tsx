import { useAuth } from '@/auth/context/auth-context';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { Container } from '@/components/common/container';
import { AccountUserTable } from './components/account-user-table';

export function AccountsPage() {
  const { can, isAdmin } = useAuth();
  const canView = can('user.read.all') || can('users:view') || isAdmin;
  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text="Tài khoản người dùng" />
          <ToolbarDescription>
            Danh sách tài khoản, thông tin liên hệ, vai trò và trạng thái truy
            cập.
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>
      {canView ? (
        <AccountUserTable />
      ) : (
        <p role="alert" className="text-sm text-destructive">
          Bạn không có quyền xem tài khoản người dùng.
        </p>
      )}
    </Container>
  );
}
