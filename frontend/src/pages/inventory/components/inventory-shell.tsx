import { ReactNode } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import {
  AlarmClock,
  Boxes,
  LucideIcon,
  MailCheck,
  ShieldAlert,
  Tags,
} from 'lucide-react';
import { NavLink } from 'react-router';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Container } from '@/components/common/container';
import { INVENTORY_PERMS, INVENTORY_ROUTES } from '../constants';

interface NavEntry {
  to: string;
  label: string;
  icon: LucideIcon;
  permission: string;
}

const NAV: NavEntry[] = [
  {
    to: INVENTORY_ROUTES.items,
    label: 'Nhập hàng',
    icon: Boxes,
    permission: INVENTORY_PERMS.view,
  },
  {
    to: INVENTORY_ROUTES.expiring,
    label: 'Sắp hết hạn',
    icon: AlarmClock,
    permission: INVENTORY_PERMS.view,
  },
  {
    to: INVENTORY_ROUTES.identities,
    label: 'Tài khoản nguồn',
    icon: MailCheck,
    permission: INVENTORY_PERMS.view,
  },
  {
    to: INVENTORY_ROUTES.products,
    label: 'Danh mục mặt hàng',
    icon: Tags,
    permission: INVENTORY_PERMS.productsView,
  },
];

/**
 * Sub-navigation between the inventory screens. These are separate routes on
 * purpose — products / identities / items are never merged into one screen.
 * Each link only shows if the actor can open that screen.
 */
function InventoryNav() {
  const { can } = useAuth();
  const visible = NAV.filter((n) => can(n.permission));
  if (visible.length <= 1) return null;

  return (
    <nav
      aria-label="Điều hướng kho hàng"
      className="flex items-center gap-1 overflow-x-auto rounded-xl border border-border bg-muted/40 p-1"
    >
      {visible.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            cn(
              'group inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-all',
              isActive
                ? 'bg-background text-foreground shadow-xs ring-1 ring-border'
                : 'text-muted-foreground hover:bg-background/60 hover:text-foreground',
            )
          }
        >
          {({ isActive }) => (
            <>
              <Icon
                className={cn(
                  'size-3.5 transition-colors',
                  isActive ? 'text-primary' : 'group-hover:text-primary/70',
                )}
              />
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

interface ShellProps {
  title: string;
  description: ReactNode;
  /** Permission required to see the page body. */
  permission: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function InventoryShell({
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

      <InventoryNav />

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
