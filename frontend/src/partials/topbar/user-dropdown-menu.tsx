import { ReactNode, useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import { ChangePasswordDialog } from '@/pages/user_profile/components/change-password-dialog';
import { KeyRound, LogOut, Moon, UserCircle } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Link } from 'react-router';
import { mediaUrl } from '@/lib/media';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';

export function UserDropdownMenu({ trigger }: { trigger: ReactNode }) {
  const { logout, user, profile, roles } = useAuth();
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const { theme, setTheme } = useTheme();

  // Use display data from currentUser
  const displayName =
    profile?.fullName ||
    user?.fullName ||
    user?.fullname ||
    (user?.first_name && user?.last_name
      ? `${user.first_name} ${user.last_name}`
      : user?.username || 'Người dùng');

  const displayEmail = profile?.email || user?.email || '';
  const displayAvatar =
    mediaUrl(user?.avatar || profile?.avatar || (profile as any)?.avatarUrl) ||
    toAbsoluteUrl('/media/avatars/blank.png');

  const handleThemeToggle = (checked: boolean) => {
    setTheme(checked ? 'dark' : 'light');
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
        <DropdownMenuContent
          className="w-64"
          side="bottom"
          align="end"
          onCloseAutoFocus={(event) => {
            if (passwordDialogOpen) event.preventDefault();
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-3">
            <div className="flex items-center gap-2">
              {!user ? (
                <>
                  <Skeleton className="size-9 rounded-full" />
                  <div className="flex flex-col gap-1">
                    <Skeleton className="h-4 w-24 rounded" />
                    <Skeleton className="h-3 w-32 rounded" />
                  </div>
                </>
              ) : (
                <>
                  <img
                    className="size-9 rounded-full border-2 border-green-500"
                    src={displayAvatar}
                    alt="User avatar"
                  />
                  <div className="flex flex-col min-w-0">
                    <Link
                      to="/account/profile"
                      className="text-sm text-mono hover:text-primary font-semibold truncate"
                    >
                      {displayName}
                    </Link>
                    {displayEmail && (
                      <a
                        href={`mailto:${displayEmail}`}
                        className="text-xs text-muted-foreground hover:text-primary truncate"
                      >
                        {displayEmail}
                      </a>
                    )}
                  </div>
                </>
              )}
            </div>
            {roles.length > 0 && (
              <Badge variant="primary" appearance="light" size="sm">
                {roles.join(', ')}
              </Badge>
            )}
          </div>

          <DropdownMenuSeparator />

          {/* Menu Items */}
          <DropdownMenuItem asChild>
            <Link
              to="/account/profile"
              className="flex items-center gap-2 cursor-pointer"
            >
              <UserCircle />
              Hồ sơ cá nhân
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem
            onSelect={() => setPasswordDialogOpen(true)}
            className="flex items-center gap-2 cursor-pointer"
          >
            <KeyRound />
            Đổi mật khẩu
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          {/* Footer */}
          <DropdownMenuItem
            className="flex items-center gap-2"
            onSelect={(event) => event.preventDefault()}
          >
            <Moon />
            <div className="flex items-center gap-2 justify-between grow">
              Giao diện tối
              <Switch
                size="sm"
                checked={theme === 'dark'}
                onCheckedChange={handleThemeToggle}
              />
            </div>
          </DropdownMenuItem>
          <div className="p-2 mt-1">
            <Button
              variant="outline"
              size="sm"
              className="w-full gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/20"
              onClick={logout}
            >
              <LogOut className="size-3.5" />
              Đăng xuất
            </Button>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
      {passwordDialogOpen && (
        <ChangePasswordDialog
          open={passwordDialogOpen}
          onOpenChange={setPasswordDialogOpen}
        />
      )}
    </>
  );
}
