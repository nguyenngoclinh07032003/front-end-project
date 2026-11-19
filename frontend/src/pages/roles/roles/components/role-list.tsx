import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardHeader,
  CardHeading,
  CardTitle,
  CardToolbar,
} from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Shield,
  ShieldCheck,
  Plus,
  Search,
  Users,
  Key,
  X,
} from 'lucide-react';
import { formatRoleName, RoleItem } from '../types';

interface Props {
  roles: RoleItem[];
  selectedRoleId: number | null;
  onSelectRole: (roleId: number) => void;
  onAddRole: () => void;
  canManage: boolean;
  isLoading?: boolean;
}

export function RoleList({
  roles,
  selectedRoleId,
  onSelectRole,
  onAddRole,
  canManage,
  isLoading,
}: Props) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredRoles = roles.filter((role: any) => {
    const term = searchTerm.toLowerCase().trim();
    if (!term) return true;
    const name = (role.role_name || role.name || '').toLowerCase();
    const code = (role.role_code || role.code || '').toLowerCase();
    const desc = (role.description || '').toLowerCase();
    return name.includes(term) || code.includes(term) || desc.includes(term);
  });

  return (
    <Card className="border border-border h-full flex flex-col">
      <CardHeader className="py-2.5 px-3.5 border-b border-border flex items-center justify-between shrink-0">
        <CardHeading className="flex items-center gap-2">
          <Shield className="size-4 text-primary" />
          <CardTitle className="text-sm font-bold text-foreground">
            Vai trò
          </CardTitle>
          <Badge variant="secondary" size="xs" className="font-mono">
            {roles.length}
          </Badge>
        </CardHeading>

        {canManage && (
          <CardToolbar>
            <Button
              size="sm"
              onClick={onAddRole}
              className="h-7 text-xs gap-1 px-2"
            >
              <Plus className="size-3" />
              Thêm vai trò
            </Button>
          </CardToolbar>
        )}
      </CardHeader>

      {/* Search Filter Input Bar */}
      <div className="p-2.5 border-b border-border bg-muted/10">
        <div className="relative">
          <Search className="size-3.5 text-muted-foreground absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm vai trò..."
            className="h-7 text-xs ps-8 pe-7 bg-background"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              className="absolute end-2 top-1/2 -translate-y-1/2 p-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3" />
            </button>
          )}
        </div>
      </div>

      <ScrollArea className="flex-1 min-h-0">
        <div className="p-2 space-y-1.5">
        {isLoading ? (
          <div className="space-y-2 py-1">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="p-2.5 rounded-lg border border-border/60 space-y-1.5"
              >
                <div className="flex justify-between items-center">
                  <Skeleton className="h-3.5 w-24 rounded" />
                  <Skeleton className="h-3.5 w-10 rounded" />
                </div>
                <Skeleton className="h-2.5 w-36 rounded" />
                <div className="flex gap-2 pt-0.5">
                  <Skeleton className="h-3 w-12 rounded" />
                  <Skeleton className="h-3 w-14 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredRoles.length === 0 ? (
          <div className="py-6 text-center text-xs text-muted-foreground">
            {searchTerm ? (
              <p>Không có vai trò khớp &quot;{searchTerm}&quot;</p>
            ) : (
              <p>Chưa có vai trò nào.</p>
            )}
          </div>
        ) : (
          filteredRoles.map((role: any) => {
            const isSelected = String(role.id) === String(selectedRoleId);
            const roleName = role.role_name || formatRoleName(role.name || role.role_code);
            const roleCode = role.role_code || role.name || role.code;
            const isSystem = role.is_system ?? role.isSystem;
            const userCount = role.user_count ?? role.userCount ?? 0;
            const permCount = role.permission_count ?? role.permissionCount ?? (role.permission_ids?.length || 0);

            return (
              <div
                key={role.id}
                onClick={() => onSelectRole(role.id)}
                className={`p-2.5 rounded-lg border transition-all cursor-pointer select-none text-xs flex flex-col gap-1.5 ${
                  isSelected
                    ? 'bg-primary/10 border-primary text-foreground font-medium'
                    : 'bg-card hover:bg-muted/40 border-border text-foreground'
                }`}
              >
                <div className="flex items-start justify-between gap-1.5">
                  <div className="flex flex-col min-w-0">
                    <span className="font-semibold text-foreground text-xs leading-snug truncate">
                      {roleName}
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground truncate">
                      @{roleCode}
                    </span>
                  </div>

                  {isSystem && (
                    <Badge
                      variant="primary"
                      appearance="light"
                      size="xs"
                      className="gap-0.5 shrink-0 text-[10px] py-0 px-1 font-medium"
                    >
                      <ShieldCheck className="size-2.5" />
                      Hệ thống
                    </Badge>
                  )}
                </div>

                {role.description && (
                  <p className="text-[11px] text-muted-foreground line-clamp-1 leading-normal">
                    {role.description}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-0.5 text-[10px]">
                  <span
                    className="inline-flex items-center gap-1 text-muted-foreground"
                    title={`${userCount} người dùng đang gắn vai trò này`}
                  >
                    <Users className="size-2.5" />
                    <strong className="text-foreground font-medium font-mono">
                      {userCount}
                    </strong>{' '}
                    người
                  </span>
                  <span className="text-muted-foreground/40">•</span>
                  <span
                    className="inline-flex items-center gap-1 text-muted-foreground"
                    title={`${permCount} quyền được phân bổ`}
                  >
                    <Key className="size-2.5" />
                    <strong className="text-foreground font-medium font-mono">
                      {permCount}
                    </strong>{' '}
                    quyền
                  </span>
                </div>
              </div>
            );
          })
        )}
        </div>
      </ScrollArea>
    </Card>
  );
}
