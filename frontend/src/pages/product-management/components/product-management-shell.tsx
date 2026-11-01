import { ReactNode } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { ShieldAlert } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Container } from '@/components/common/container';

interface ShellProps {
  title: string;
  description: ReactNode;
  /** Permission required to see the page body. */
  permission: string;
  actions?: ReactNode;
  children: ReactNode;
}

/**
 * Page frame for "Quản lý mặt hàng". Intentionally has NO Kho hàng sub-nav —
 * this page is not part of the inventory screens.
 */
export function ProductManagementShell({
  title,
  description,
  permission,
  actions,
  children,
}: ShellProps) {
  const { can } = useAuth();
  const allowed = can(permission);

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text={title} />
          <ToolbarDescription>{description}</ToolbarDescription>
        </ToolbarHeading>
        {allowed && actions && <ToolbarActions>{actions}</ToolbarActions>}
      </Toolbar>

      {allowed ? (
        children
      ) : (
        <Card className="border border-destructive/20 bg-destructive/5">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <ShieldAlert className="mb-3 size-12 text-destructive" />
            <h2 className="mb-1 text-base font-semibold text-foreground">
              Không có quyền truy cập
            </h2>
            <p className="max-w-md text-xs text-muted-foreground">
              Bạn cần quyền <code className="font-mono">{permission}</code> để
              xem màn hình này. Liên hệ quản trị viên để được gán ở màn hình
              Phân quyền.
            </p>
          </CardContent>
        </Card>
      )}
    </Container>
  );
}
