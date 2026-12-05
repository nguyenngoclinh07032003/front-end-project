import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import { PERMISSIONS } from '@/config/permissions';
import { NotificationsSheet } from '@/partials/topbar/notifications-sheet';
import { UserDropdownMenu } from '@/partials/topbar/user-dropdown-menu';
import {
  Activity,
  BarChart3,
  CalendarCheck,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  Clock,
  Contact,
  FolderTree,
  LayoutDashboard,
  LogIn,
  Menu,
  Moon,
  PanelLeft,
  PanelLeftClose,
  Search,
  Settings2,
  Shield,
  ShieldCheck,
  Sun,
  User,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { Link, useLocation, useNavigate } from 'react-router';
import { toAbsoluteUrl } from '@/lib/helpers';
import { useSettings } from '@/providers/settings-provider';
import { Button } from '@/components/ui/button';
import { CheckInDialog } from '@/pages/attendance_record/attendance/components/check-in-dialog';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { mediaUrl } from '@/lib/media';
import { getPageInfo } from '@/config/page-titles';
import { SidebarMenu } from './sidebar-menu';

export function Header() {
  const { user, profile, can } = useAuth();
  const { theme, setTheme } = useTheme();
  const { settings, storeOption } = useSettings();
  const location = useLocation();
  const navigate = useNavigate();

  const canClockOwn = can('attendance.clock.own');
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Close mobile drawer when route changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Keyboard shortcut for Cmd+K / Ctrl+K search dialog
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  const pageInfo = useMemo(
    () => getPageInfo(location.pathname),
    [location.pathname],
  );

  const isCollapsed = settings.layouts.demo1.sidebarCollapse;

  const handleToggleSidebar = () => {
    storeOption('layouts.demo1.sidebarCollapse', !isCollapsed);
  };

  const handleToggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const handleCommandNavigate = (path: string) => {
    setSearchOpen(false);
    navigate(path);
  };

  const displayName =
    user?.fullname ||
    (user?.first_name && user?.last_name
      ? `${user.first_name} ${user.last_name}`
      : user?.username || 'Người dùng');

  return (
    <>
      <header className="header fixed top-0 end-0 start-0 z-10 flex items-center justify-between border-b border-border bg-background/80 backdrop-blur-md px-4 sm:px-6 transition-[inset-inline-start] duration-300">
        {/* Header Left: Mobile Hamburger, Desktop Sidebar Collapse, Breadcrumb Text, Search Bar */}
        <div className="flex items-center gap-3 min-w-0">
          {/* Mobile Menu Drawer (< lg) */}
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                mode="icon"
                size="icon"
                className="lg:hidden size-9 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted shrink-0"
                title="Mở menu điều hướng"
              >
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="left"
              className="w-[280px] p-0 flex flex-col bg-background"
            >
              <SheetHeader className="border-b border-border px-5 h-[70px] shrink-0 flex items-center justify-between">
                <SheetTitle asChild>
                  <Link
                    to="/"
                    className="flex items-center gap-2.5"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <img
                      src={`${import.meta.env.BASE_URL}media/app/LogoHRMSS.png`}
                      alt="Logo HRMSS"
                      className="h-10 w-auto max-w-full shrink-0 object-contain dark:hidden"
                    />
                    <img
                      src={`${import.meta.env.BASE_URL}media/app/logoHRMSS_dark.png`}
                      alt="Logo HRMSS"
                      className="h-10 w-auto max-w-full shrink-0 object-contain hidden dark:block"
                    />
                  </Link>
                </SheetTitle>
                <SheetDescription className="sr-only">
                  Menu điều hướng di động
                </SheetDescription>
              </SheetHeader>
              <div className="flex grow flex-col overflow-y-auto px-3 py-4 kt-scrollable-y">
                <SidebarMenu />
              </div>
            </SheetContent>
          </Sheet>

          {/* Desktop Sidebar Collapse / Expand Toggle Button (>= lg) */}
          <Button
            variant="ghost"
            mode="icon"
            size="icon"
            className="hidden lg:flex size-9 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted shrink-0"
            onClick={handleToggleSidebar}
            title={isCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
          >
            {isCollapsed ? (
              <PanelLeft className="size-4.5" />
            ) : (
              <PanelLeftClose className="size-4.5" />
            )}
          </Button>

          {/* Breadcrumb Text (replacing horizontal navbar menu) */}
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground truncate">
            <span className="font-medium hover:text-foreground transition-colors cursor-default hidden sm:inline">
              {pageInfo.category}
            </span>
            <ChevronRight className="size-3 text-muted-foreground/40 hidden sm:inline shrink-0" />
            <span className="font-semibold text-foreground truncate">
              {pageInfo.title}
            </span>
          </div>

          {/* Quick Search Input Trigger (Desktop) */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden md:flex items-center gap-2 px-3 py-1.5 text-xs text-muted-foreground bg-muted/40 hover:bg-muted/70 hover:text-foreground rounded-lg border border-border/60 transition-all w-44 lg:w-60 justify-between ms-2 shrink-0"
            title="Tìm kiếm nhanh (Ctrl+K)"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="size-3.5 shrink-0 text-muted-foreground/80" />
              <span className="truncate">Tìm kiếm nhanh...</span>
            </span>
            <kbd className="pointer-events-none inline-flex h-4 select-none items-center gap-0.5 rounded border border-border bg-background px-1.5 font-mono text-3xs font-medium text-muted-foreground shrink-0">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Header Right: Action Icons */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* 1. Search Icon (Mobile / Compact) */}
          <Button
            variant="ghost"
            mode="icon"
            size="icon"
            onClick={() => setSearchOpen(true)}
            className="md:hidden size-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted"
            title="Tìm kiếm nhanh (Ctrl+K)"
          >
            <Search className="size-4.5" />
          </Button>

          {/* Quick Check-in Button */}
          {canClockOwn && (
            <Button
              size="sm"
              className="h-8 gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs shadow-xs px-2.5 sm:px-3 rounded-lg transition-colors shrink-0"
              onClick={() => setCheckInOpen(true)}
              title="Vào ca ngay"
            >
              <LogIn className="size-3.5" />
              <span className="hidden sm:inline">Vào ca ngay</span>
            </Button>
          )}

          {/* Notifications Sheet (Realtime & Dynamic Badge) */}
          <NotificationsSheet />

          {/* Theme Toggle (Sun / Moon) */}
          <Button
            variant="ghost"
            mode="icon"
            size="icon"
            onClick={handleToggleTheme}
            className="size-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted"
            title={
              theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'
            }
          >
            {theme === 'dark' ? (
              <Sun className="size-4.5 text-amber-500" />
            ) : (
              <Moon className="size-4.5" />
            )}
          </Button>

          {/* Vertical Separator */}
          <div className="h-5 w-px bg-border/60 mx-1 hidden sm:block" />

          {/* 6. User Profile Dropdown */}
          <UserDropdownMenu
            trigger={
              <div
                className="cursor-pointer flex items-center gap-2 p-0.5 rounded-full hover:ring-2 hover:ring-primary/20 transition-all"
                title={displayName}
              >
                <div className="relative">
                  <img
                    src={
                      mediaUrl(
                        user?.avatar ||
                          profile?.avatar ||
                          (profile as { avatarUrl?: string })?.avatarUrl,
                      ) || toAbsoluteUrl('/media/avatars/blank.png')
                    }
                    alt={displayName}
                    className="size-8.5 rounded-full object-cover border border-border"
                  />
                  <span className="absolute bottom-0 end-0 size-2.5 rounded-full bg-emerald-500 ring-2 ring-background" />
                </div>
              </div>
            }
          />
        </div>
      </header>

      {/* Global Quick Search Command Dialog (Cmd+K / Ctrl+K) */}
      <CommandDialog open={searchOpen} onOpenChange={setSearchOpen}>
        <CommandInput placeholder="Tìm nhanh trang, chức năng hoặc thao tác..." />
        <CommandList>
          <CommandEmpty>Không tìm thấy kết quả phù hợp.</CommandEmpty>
          <CommandGroup heading="Điều hướng nhanh">
            <CommandItem
              onSelect={() => handleCommandNavigate('/')}
              className="cursor-pointer"
            >
              <LayoutDashboard className="size-4 me-2 text-muted-foreground" />
              <span>Tổng quan (Dashboard)</span>
            </CommandItem>
            {can(PERMISSIONS.REQUEST_READ_ALL) && (
              <CommandItem
                onSelect={() => handleCommandNavigate('/admin/orders')}
                className="cursor-pointer"
              >
                <ClipboardList className="size-4 me-2 text-muted-foreground" />
                <span>Yêu cầu dịch vụ</span>
              </CommandItem>
            )}
            {can(PERMISSIONS.REQUEST_MANAGE) && (
              <CommandItem
                onSelect={() => handleCommandNavigate('/admin/technicians')}
                className="cursor-pointer"
              >
                <CalendarCheck className="size-4 me-2 text-muted-foreground" />
                <span>Điều phối & Lịch hẹn</span>
              </CommandItem>
            )}
            {(can(PERMISSIONS.REQUEST_READ_ALL) || can(PERMISSIONS.REQUEST_MANAGE)) && (
              <CommandItem
                onSelect={() => handleCommandNavigate('/admin/schedule')}
                className="cursor-pointer"
              >
                <Clock className="size-4 me-2 text-muted-foreground" />
                <span>Lịch đội thợ &amp; Ca trực</span>
              </CommandItem>
            )}
            {can(PERMISSIONS.REQUEST_MANAGE) && (
              <CommandItem
                onSelect={() => handleCommandNavigate('/admin/warranties')}
                className="cursor-pointer"
              >
                <ShieldCheck className="size-4 me-2 text-muted-foreground" />
                <span>Quản lý bảo hành</span>
              </CommandItem>
            )}
            {can(PERMISSIONS.REQUEST_READ_ALL) && (
              <CommandItem
                onSelect={() => handleCommandNavigate('/admin/payments')}
                className="cursor-pointer"
              >
                <Wallet className="size-4 me-2 text-muted-foreground" />
                <span>Quản lý thanh toán & Công nợ</span>
              </CommandItem>
            )}
            {can(PERMISSIONS.REPORT_READ) && (
              <CommandItem
                onSelect={() => handleCommandNavigate('/admin/reports')}
                className="cursor-pointer"
              >
                <BarChart3 className="size-4 me-2 text-muted-foreground" />
                <span>Báo cáo vận hành</span>
              </CommandItem>
            )}
            {(can(PERMISSIONS.SERVICE_READ) || can(PERMISSIONS.SERVICE_MANAGE)) && (
              <CommandItem
                onSelect={() => handleCommandNavigate('/admin/services')}
                className="cursor-pointer"
              >
                <Wrench className="size-4 me-2 text-muted-foreground" />
                <span>Quản lý dịch vụ</span>
              </CommandItem>
            )}
            {can(PERMISSIONS.ATTENDANCE_CLOCK_OWN) && (
              <CommandItem
                onSelect={() => handleCommandNavigate('/attendance/me')}
                className="cursor-pointer"
              >
                <Clock className="size-4 me-2 text-muted-foreground" />
                <span>Chấm công cá nhân</span>
              </CommandItem>
            )}
            {(can(PERMISSIONS.ATTENDANCE_CLOCK_OWN) || can(PERMISSIONS.ATTENDANCE_READ_ALL)) && (
              <CommandItem
                onSelect={() => handleCommandNavigate('/attendance')}
                className="cursor-pointer"
              >
                <CalendarDays className="size-4 me-2 text-muted-foreground" />
                <span>Bảng chấm công</span>
              </CommandItem>
            )}
            {can(PERMISSIONS.SALARY_CONFIG_READ) && (
              <CommandItem
                onSelect={() => handleCommandNavigate('/salaries/config')}
                className="cursor-pointer"
              >
                <Settings2 className="size-4 me-2 text-muted-foreground" />
                <span>Cấu hình lương</span>
              </CommandItem>
            )}
            {can(PERMISSIONS.PAYROLL_READ) && (
              <CommandItem
                onSelect={() => handleCommandNavigate('/payroll')}
                className="cursor-pointer"
              >
                <Wallet className="size-4 me-2 text-muted-foreground" />
                <span>Bảng lương</span>
              </CommandItem>
            )}
            {can(PERMISSIONS.CUSTOMER_READ) && (
              <CommandItem
                onSelect={() => handleCommandNavigate('/admin/customers')}
                className="cursor-pointer"
              >
                <Contact className="size-4 me-2 text-muted-foreground" />
                <span>Quản lý khách hàng</span>
              </CommandItem>
            )}
            {can(PERMISSIONS.USER_READ_ALL) && (
              <CommandItem
                onSelect={() => handleCommandNavigate('/admin/employees')}
                className="cursor-pointer"
              >
                <Users className="size-4 me-2 text-muted-foreground" />
                <span>Quản lý nhân viên</span>
              </CommandItem>
            )}
            {can(PERMISSIONS.ROLE_READ) && (
              <CommandItem
                onSelect={() => handleCommandNavigate('/admin/roles')}
                className="cursor-pointer"
              >
                <Shield className="size-4 me-2 text-muted-foreground" />
                <span>Quản lý vai trò & phân quyền</span>
              </CommandItem>
            )}
            {can(PERMISSIONS.MENU_MANAGE) && (
              <CommandItem
                onSelect={() => handleCommandNavigate('/admin/menus')}
                className="cursor-pointer"
              >
                <FolderTree className="size-4 me-2 text-muted-foreground" />
                <span>Quản lý menu</span>
              </CommandItem>
            )}
            {can(PERMISSIONS.ACCOUNT_READ) && (
              <CommandItem
                onSelect={() => handleCommandNavigate('/admin/activity-logs')}
                className="cursor-pointer"
              >
                <Activity className="size-4 me-2 text-muted-foreground" />
                <span>Nhật ký hệ thống</span>
              </CommandItem>
            )}
            <CommandItem
              onSelect={() => handleCommandNavigate('/account/profile')}
              className="cursor-pointer"
            >
              <User className="size-4 me-2 text-muted-foreground" />
              <span>Hồ sơ cá nhân</span>
            </CommandItem>
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Thao tác nhanh">
            {canClockOwn && (
              <CommandItem
                onSelect={() => {
                  setSearchOpen(false);
                  setCheckInOpen(true);
                }}
                className="cursor-pointer"
              >
                <LogIn className="size-4 me-2 text-emerald-500" />
                <span>Vào ca ngay (Chấm công)</span>
              </CommandItem>
            )}
            <CommandItem
              onSelect={() => {
                handleToggleTheme();
                setSearchOpen(false);
              }}
              className="cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="size-4 me-2 text-amber-500" />
              ) : (
                <Moon className="size-4 me-2 text-muted-foreground" />
              )}
              <span>
                Đổi giao diện ({theme === 'dark' ? 'Chuyển sang Sáng' : 'Chuyển sang Tối'})
              </span>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                handleToggleSidebar();
                setSearchOpen(false);
              }}
              className="cursor-pointer"
            >
              {isCollapsed ? (
                <PanelLeft className="size-4 me-2 text-muted-foreground" />
              ) : (
                <PanelLeftClose className="size-4 me-2 text-muted-foreground" />
              )}
              <span>
                {isCollapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
              </span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>

      {/* Global Check-in Dialog */}
      {canClockOwn && (
        <CheckInDialog open={checkInOpen} onOpenChange={setCheckInOpen} />
      )}
    </>
  );
}
