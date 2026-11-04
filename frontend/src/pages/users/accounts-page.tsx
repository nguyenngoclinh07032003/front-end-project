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
  const canViewAccounts = isAdmin || can('user.read.all');
  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text="Tài khoản người dùng" />
          <ToolbarDescription>
            Xem danh sách, chi tiết tài khoản; tạo, cập nhật và khóa/mở khóa tài
            khoản.
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>
      {canViewAccounts ? (
        <AccountUserTable />
      ) : (
        <p role="alert" className="text-sm text-destructive">
          Bạn chưa có quyền xem danh sách tài khoản (user.read.all).
        </p>
      )}
    </Container>
  );
}
