import { useCallback, useMemo } from 'react';
import { Link, useLocation } from 'react-router';
import { MenuConfig, MenuItem } from '@/config/types';
import { MENU_SIDEBAR } from '@/config/menu.config';
import { selectMenuSource } from '@/lib/menu-source';
import { useDynamicMenu } from '@/hooks/use-dynamic-menu';
import { useMenu } from '@/hooks/use-menu';
import { useAuth } from '@/auth/context/auth-context';
import { PERMISSIONS } from '@/config/permissions';
import {
  AccordionMenu,
  AccordionMenuGroup,
  AccordionMenuItem,
  AccordionMenuLabel,
  AccordionMenuSeparator,
  AccordionMenuSub,
  AccordionMenuSubContent,
  AccordionMenuSubTrigger,
} from '@/components/ui/accordion-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { UniversalIcon } from './universal-icon';
import { Button } from '@/components/ui/button';
import { AlertCircle, RefreshCw, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

function getBadgeClassName(variant?: string) {
  switch (variant) {
    case 'destructive':
      return 'bg-destructive/10 text-destructive';
    case 'success':
      return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400';
    case 'warning':
      return 'bg-amber-500/10 text-amber-600 dark:text-amber-400';
    case 'info':
      return 'bg-sky-500/10 text-sky-600 dark:text-sky-400';
    case 'secondary':
      return 'bg-secondary text-secondary-foreground';
    default:
      return 'bg-primary/10 text-primary';
  }
}

/**
 * Resolves and normalizes the target path for a menu item.
 * Guarantees leading slash, removes trailing slashes, and maps legacy/synonym
 * paths for "Yêu cầu dịch vụ" to /admin/orders.
 */
function resolveMenuPath(item: MenuItem): string {
  if (item.isExternal && item.path) return item.path;

  const rawPath = item.path?.trim();
  const lowerKey = (item.key || '').toLowerCase();
  const lowerTitle = (item.title || '').toLowerCase();

  // If item corresponds to Orders / Service Requests
  if (
    lowerKey === 'orders' ||
    lowerKey === 'requests' ||
    lowerKey === 'service_requests' ||
    lowerKey === 'service-requests' ||
    lowerTitle.includes('yêu cầu dịch vụ') ||
    lowerTitle.includes('đơn dịch vụ') ||
    lowerTitle.includes('quản lý đơn')
  ) {
    return '/admin/orders';
  }

  // If item corresponds to Payments / Cash Handovers / Receivables
  if (
    lowerKey === 'payments' ||
    lowerKey === 'cash_handovers' ||
    lowerKey === 'receivables' ||
    lowerKey === 'handovers' ||
    lowerTitle.includes('thanh toán') ||
    lowerTitle.includes('bàn giao tiền') ||
    lowerTitle.includes('công nợ')
  ) {
    if (lowerTitle.includes('công nợ') || lowerKey === 'receivables') {
      return '/admin/payments?tab=receivables';
    }
    if (lowerTitle.includes('bàn giao') || lowerKey === 'cash_handovers' || lowerKey === 'handovers') {
      return '/admin/payments?tab=handovers';
    }
    return '/admin/payments';
  }

  // If item corresponds to Warranty Management
  if (
    lowerKey === 'warranty_management' ||
    lowerKey === 'warranties' ||
    lowerKey === 'warranty' ||
    lowerTitle.includes('quản lý bảo hành')
  ) {
    return '/warranties';
  }

  if (!rawPath) return '#';
  if (rawPath.startsWith('http://') || rawPath.startsWith('https://')) return rawPath;

  let p = rawPath;
  if (!p.startsWith('/')) p = `/${p}`;
  if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);

  // Normalize any requests/orders variants
  const lowerP = p.toLowerCase();
  if (
    lowerP === '/orders' ||
    lowerP === '/requests' ||
    lowerP === '/service-requests' ||
    lowerP === '/office/requests' ||
    lowerP === '/admin/requests' ||
    lowerP === '/admin/service-requests' ||
    lowerP === '/admin/office/requests' ||
    lowerP === '/office-requests' ||
    lowerP === '/admin/office-requests'
  ) {
    return '/admin/orders';
  }

  // Normalize payments variants
  if (
    lowerP === '/payments' ||
    lowerP === '/thanh-toan' ||
    lowerP === '/admin/thanh-toan'
  ) {
    return '/admin/payments';
  }
  if (
    lowerP === '/handovers' ||
    lowerP === '/admin/handovers' ||
    lowerP === '/cash-handovers' ||
    lowerP === '/admin/cash-handovers'
  ) {
    return '/admin/payments?tab=handovers';
  }
  if (
    lowerP === '/receivables' ||
    lowerP === '/admin/receivables'
  ) {
    return '/admin/payments?tab=receivables';
  }

  // Normalize shifts and violations to attendance tabs
  if (lowerP === '/attendance/shifts' || lowerP === '/shifts') {
    return '/attendance?tab=shifts';
  }
  if (lowerP === '/violations') {
    return '/attendance?tab=violations';
  }

  return p;
}

export function SidebarMenuSkeleton() {
  return (
    <div className="flex flex-col gap-4 w-full py-1">
      {/* Group 1: Dashboards */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2.5 px-3 py-2">
          <Skeleton className="size-4 rounded shrink-0" />
          <Skeleton className="h-4 w-24 rounded" />
          <Skeleton className="size-3 rounded ms-auto" />
        </div>
      </div>

      <div className="border-t border-border/40 mx-2 my-1" />

      {/* Group 2: Management */}
      <div className="flex flex-col gap-1">
        <div className="px-3 py-1">
          <Skeleton className="h-3 w-16 rounded" />
        </div>
        <div className="flex items-center gap-2.5 px-3 py-2">
          <Skeleton className="size-4 rounded shrink-0" />
          <Skeleton className="h-4 w-28 rounded" />
          <Skeleton className="size-3 rounded ms-auto" />
        </div>
        <div className="ps-8 flex flex-col gap-1.5 py-1">
          <Skeleton className="h-3.5 w-20 rounded" />
          <Skeleton className="h-3.5 w-24 rounded" />
        </div>
      </div>

      <div className="border-t border-border/40 mx-2 my-1" />

      {/* Group 3: System */}
      <div className="flex flex-col gap-1">
        <div className="px-3 py-1">
          <Skeleton className="h-3 w-20 rounded" />
        </div>
        <div className="flex items-center gap-2.5 px-3 py-2">
          <Skeleton className="size-4 rounded shrink-0" />
          <Skeleton className="h-4 w-32 rounded" />
        </div>
        <div className="flex items-center gap-2.5 px-3 py-2">
          <Skeleton className="size-4 rounded shrink-0" />
          <Skeleton className="h-4 w-24 rounded" />
        </div>
        <div className="flex items-center gap-2.5 px-3 py-2">
          <Skeleton className="size-4 rounded shrink-0" />
          <Skeleton className="h-4 w-28 rounded" />
        </div>
      </div>
    </div>
  );
}

export function SidebarMenu({ items }: { items?: MenuConfig }) {
  const { can } = useAuth();
  const { source, menuItems, isLoading, isError, error, refetch } = useDynamicMenu();
  const { pathname } = useLocation();
  const { isActive } = useMenu(pathname);

  const isItemPermitted = useCallback(
    (item: MenuItem): boolean => {
      // 1. Heading hoặc separator: giữ lại để kiểm tra ngữ cảnh sau
      if (item.heading || item.separator) return true;

      // 2. Nếu có children, kiểm tra quyền của bản thân (nếu có) và ít nhất 1 con được phép
      if (item.children && item.children.length > 0) {
        if (item.permission && !can(item.permission)) {
          return false;
        }
        return item.children.some(isItemPermitted);
      }

      // 3. Leaf item: kiểm tra theo đường dẫn targetPath đã chuẩn hóa
      const targetPath = resolveMenuPath(item);

      // Quyền cấu hình từ dynamic menu (nếu có)
      const itemPerm = item.permission;
      if (itemPerm && !can(itemPerm)) {
        return false;
      }

      // Yêu cầu dịch vụ: chỉ hiển thị khi có REQUEST_READ_ALL
      if (targetPath === '/admin/orders') {
        return can(PERMISSIONS.REQUEST_READ_ALL);
      }

      // Quản lý thanh toán & Bàn giao tiền mặt: chỉ hiển thị khi có REQUEST_READ_ALL
      const lowerKey = (item.key || '').toLowerCase();
      const lowerTitle = (item.title || '').toLowerCase();
      if (
        targetPath === '/admin/payments' ||
        targetPath.startsWith('/admin/payments') ||
        targetPath === '/admin/handovers' ||
        lowerKey === 'payments' ||
        lowerKey === 'cash_handovers' ||
        lowerKey === 'receivables' ||
        lowerTitle.includes('thanh toán') ||
        lowerTitle.includes('bàn giao tiền') ||
        lowerTitle.includes('công nợ')
      ) {
        return can(PERMISSIONS.REQUEST_READ_ALL);
      }

      // Điều phối & Lịch hẹn: chỉ hiển thị khi có REQUEST_MANAGE
      if (targetPath === '/admin/technicians') {
        return can(PERMISSIONS.REQUEST_MANAGE);
      }

      // Quản lý bảo hành: chỉ hiển thị khi có REQUEST_MANAGE
      if (
        targetPath === '/warranties' ||
        targetPath === '/admin/warranties' ||
        targetPath.startsWith('/warranties') ||
        targetPath.startsWith('/admin/warranties') ||
        lowerKey === 'warranty_management' ||
        lowerKey === 'warranties' ||
        lowerKey === 'warranty' ||
        lowerTitle.includes('quản lý bảo hành')
      ) {
        return can(PERMISSIONS.REQUEST_MANAGE);
      }

      // Báo cáo: chỉ hiển thị khi có REPORT_READ
      if (targetPath === '/admin/reports') {
        return can(PERMISSIONS.REPORT_READ);
      }

      // Quản lý menu: chỉ hiển thị khi có MENU_MANAGE
      if (targetPath === '/admin/menus') {
        return can(PERMISSIONS.MENU_MANAGE);
      }

      // Match the role page route guard.
      if (targetPath === '/admin/roles') {
        return can(PERMISSIONS.ROLE_READ);
      }

      // Quản lý nhân viên: chỉ hiển thị khi có USER_READ_ALL
      if ((targetPath === '/admin/users' || targetPath === '/admin/employees')) {
        return can(PERMISSIONS.USER_READ_ALL);
      }

      // Quản lý khách hàng: chỉ hiển thị khi có CUSTOMER_READ
      if (targetPath === '/admin/customers') {
        return can(PERMISSIONS.CUSTOMER_READ);
      }

      if (targetPath === '/admin/services') {
        return can(PERMISSIONS.SERVICE_READ) || can(PERMISSIONS.SERVICE_MANAGE) || can(PERMISSIONS.CATEGORY_READ) || can(PERMISSIONS.CATEGORY_MANAGE);
      }
      if (targetPath === '/admin/service-categories') {
        return can(PERMISSIONS.CATEGORY_READ) || can(PERMISSIONS.CATEGORY_MANAGE);
      }
      if (targetPath === '/admin/activity-logs') return can(PERMISSIONS.ACCOUNT_READ);

      // Chấm công của tôi
      if (targetPath === '/attendance/me' || item.key === 'attendance_me') {
        return can(PERMISSIONS.ATTENDANCE_CLOCK_OWN);
      }

      // Bảng chấm công
      if (
        targetPath === '/attendance' ||
        item.key === 'attendance_all' ||
        item.key === 'attendance' ||
        item.key === 'attendance_board'
      ) {
        return (
          can(PERMISSIONS.ATTENDANCE_CLOCK_OWN) ||
          can(PERMISSIONS.ATTENDANCE_READ_ALL)
        );
      }

      // Ca làm việc văn phòng
      if (
        targetPath === '/attendance/shifts' ||
        targetPath.startsWith('/attendance?tab=shifts') ||
        targetPath === '/attendance/shift-templates' ||
        item.key === 'attendance_shifts' ||
        item.key === 'attendance_shift_templates'
      ) {
        return can(PERMISSIONS.ATTENDANCE_CONFIG_MANAGE);
      }

      // Vi phạm
      if (
        targetPath === '/violations' ||
        targetPath.startsWith('/attendance?tab=violations') ||
        item.key === 'violations'
      ) {
        return (
          can(PERMISSIONS.ATTENDANCE_CLOCK_OWN) ||
          can(PERMISSIONS.VIOLATION_READ)
        );
      }

      // Lịch ca thợ
      if (
        targetPath === '/admin/schedule' ||
        item.key === 'technician_schedule'
      ) {
        return (
          can(PERMISSIONS.REQUEST_READ_ALL) || can(PERMISSIONS.REQUEST_MANAGE)
        );
      }

      // Cấu hình lương
      if (
        targetPath.startsWith('/salaries') ||
        item.key === 'salary_config'
      ) {
        return can(PERMISSIONS.SALARY_CONFIG_READ);
      }

      // Bảng lương
      if (
        targetPath.startsWith('/payroll') ||
        item.key === 'payroll'
      ) {
        return can(PERMISSIONS.PAYROLL_READ);
      }

      return true;
    },
    [can],
  );

  const filterMenuTree = useCallback(
    (menuList: MenuItem[]): MenuItem[] => {
      return menuList
        .map((item) => {
          if (!isItemPermitted(item)) return null;
          if (item.children && item.children.length > 0) {
            const visibleChildren = filterMenuTree(item.children);
            if (visibleChildren.length === 0) return null;
            return { ...item, children: visibleChildren };
          }
          return item;
        })
        .filter((item): item is MenuItem => item !== null)
        .filter((item, idx, arr) => {
          // Loại bỏ heading nếu không có mục nào sau nó thuộc nhóm
          if (item.heading) {
            const nextItem = arr[idx + 1];
            if (!nextItem || nextItem.heading || nextItem.separator) {
              return false;
            }
          }
          // Loại bỏ separator thừa liên tiếp hoặc ở cuối
          if (item.separator) {
            const prevItem = arr[idx - 1];
            const nextItem = arr[idx + 1];
            if (!prevItem || !nextItem || nextItem.separator || nextItem.heading) {
              return false;
            }
          }
          return true;
        });
    },
    [isItemPermitted],
  );

  const rawItems = selectMenuSource(items, source, menuItems, MENU_SIDEBAR);
  const currentItems = useMemo(
    () => filterMenuTree(rawItems),
    [rawItems, filterMenuTree],
  );

  // If dynamic menu is loading and no explicit items were passed, show skeleton
  if (!items && isLoading) {
    return <SidebarMenuSkeleton />;
  }

  const errorStatus = (error as { response?: { status?: number } } | null)?.response?.status;
  // Permission/session failures must not display a previously cached menu.
  if (!items && isError && (!source || errorStatus === 401 || errorStatus === 403)) {
    return (
      <div className="flex flex-col items-center justify-center p-4 text-center gap-2">
        <AlertCircle className="size-6 text-destructive" />
        <span className="text-xs text-muted-foreground">Không tải được menu</span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          className="h-7 text-xs flex items-center gap-1.5"
        >
          <RefreshCw className="size-3" />
          Thử lại
        </Button>
      </div>
    );
  }

  // If empty menu (e.g. user has no permissions like TECHNICIAN/OFFICE_STAFF)
  if (!items && currentItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-6 text-center gap-2 text-muted-foreground">
        <ShieldAlert className="size-8 text-muted-foreground/60" />
        <p className="text-xs font-medium">Không có mục menu khả dụng cho tài khoản này</p>
      </div>
    );
  }

  const renderMenuItem = (item: MenuItem, index: number) => {
    // 1. Separator
    if (item.separator) {
      return <AccordionMenuSeparator key={`sep-${index}`} />;
    }

    // 2. Heading
    if (item.heading) {
      return (
        <AccordionMenuLabel key={`heading-${index}`}>
          {item.heading}
        </AccordionMenuLabel>
      );
    }

    // 3. Parent Submenu (with children)
    if (item.children && item.children.length > 0) {
      const itemKey = item.key || item.title || `sub-${index}`;
      return (
        <AccordionMenuSub key={itemKey} value={itemKey}>
          <AccordionMenuSubTrigger>
            {item.icon && (
              <UniversalIcon icon={item.icon} className="size-4 shrink-0" />
            )}
            <span className="truncate">{item.title}</span>
            {item.badge && (
              <span
                className={cn(
                  'ms-auto rounded px-1.5 py-0.5 text-xs font-semibold',
                  getBadgeClassName(item.badgeVariant),
                )}
              >
                {item.badge}
              </span>
            )}
          </AccordionMenuSubTrigger>
          <AccordionMenuSubContent
            type="multiple"
            parentValue={itemKey}
            collapsible
          >
            {item.children.map((child, childIdx) =>
              renderMenuItem(child, childIdx),
            )}
          </AccordionMenuSubContent>
        </AccordionMenuSub>
      );
    }

    // 4. Leaf item (Link or External Link)
    const targetPath = resolveMenuPath(item);
    const itemKey = item.key || targetPath || `item-${index}`;
    const active = targetPath !== '#' ? isActive(targetPath) : false;

    if (item.isExternal && targetPath !== '#') {
      return (
        <AccordionMenuItem key={itemKey} value={targetPath} asChild>
          <a
            href={targetPath}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center gap-2"
          >
            {item.icon && (
              <UniversalIcon icon={item.icon} className="size-4 shrink-0" />
            )}
            <span className="truncate">{item.title}</span>
            {item.badge && (
              <span
                className={cn(
                  'ms-auto rounded px-1.5 py-0.5 text-xs font-semibold',
                  getBadgeClassName(item.badgeVariant),
                )}
              >
                {item.badge}
              </span>
            )}
          </a>
        </AccordionMenuItem>
      );
    }

    return (
      <AccordionMenuItem key={itemKey} value={targetPath || itemKey} asChild>
        <Link
          to={targetPath}
          className="flex w-full items-center gap-2"
          data-active={active || undefined}
        >
          {item.icon && (
            <UniversalIcon icon={item.icon} className="size-4 shrink-0" />
          )}
          <span className="truncate">{item.title}</span>
          {item.badge && (
            <span
              className={cn(
                'ms-auto rounded px-1.5 py-0.5 text-xs font-semibold',
                getBadgeClassName(item.badgeVariant),
              )}
            >
              {item.badge}
            </span>
          )}
        </Link>
      </AccordionMenuItem>
    );
  };

  return (
    <AccordionMenu
      type="multiple"
      selectedValue={pathname}
      matchPath={isActive}
      className="w-full"
    >
      {source === 'static' && (
        <p role="status" className="px-3 py-2 text-xs text-muted-foreground">Đang dùng menu dự phòng: API menu chưa khả dụng.</p>
      )}
      {isError && source && (
        <Button variant="outline" size="sm" onClick={() => void refetch()}>Không cập nhật được menu. Thử lại</Button>
      )}
      <AccordionMenuGroup>
        {currentItems.map((item, idx) => renderMenuItem(item, idx))}
      </AccordionMenuGroup>
    </AccordionMenu>
  );
}
