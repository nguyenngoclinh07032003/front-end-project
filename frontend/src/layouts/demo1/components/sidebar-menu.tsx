import { Link, useLocation } from 'react-router';
import { MenuConfig, MenuItem } from '@/config/types';
import { useDynamicMenu } from '@/hooks/use-dynamic-menu';
import { useMenu } from '@/hooks/use-menu';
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
  const { menuItems, isLoading, isError, refetch } = useDynamicMenu();
  const { pathname } = useLocation();
  const { isActive } = useMenu(pathname);

  // If dynamic menu is loading and no explicit items were passed, show skeleton
  if (!items && isLoading) {
    return <SidebarMenuSkeleton />;
  }

  // If menu fetch failed
  if (!items && isError) {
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

  const currentItems = items || menuItems;

  // If empty menu (e.g. user has no permissions like TECHNICIAN/OFFICE_STAFF)
  if (!items && currentItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-6 text-center gap-2 text-muted-foreground">
        <ShieldAlert className="size-8 text-muted-foreground/60" />
        <p className="text-xs font-medium">Bạn chưa được cấp quyền quản trị</p>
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
      <AccordionMenuGroup>
        {currentItems.map((item, idx) => renderMenuItem(item, idx))}
      </AccordionMenuGroup>
    </AccordionMenu>
  );
}
