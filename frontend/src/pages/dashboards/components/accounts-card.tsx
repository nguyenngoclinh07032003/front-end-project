import { Link } from 'react-router';
import { formatRoleName } from '@/pages/roles/types';
import { ArrowUpRight, UserCheck, Users, UserX } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { DashboardAccountsBlock } from '../types/dashboard.types';

interface AccountsCardProps {
  accounts?: DashboardAccountsBlock;
}

function getStatusMeta(statusKey: string) {
  const normalized = statusKey.toUpperCase();
  if (normalized === 'ACTIVE') {
    return {
      label: 'Đang hoạt động',
      isActive: true,
      badgeClass:
        'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
    };
  }
  if (normalized === 'LOCKED' || normalized === 'SUSPENDED') {
    return {
      label: 'Tạm khóa',
      isActive: false,
      badgeClass: 'border-destructive/25 bg-destructive/10 text-destructive',
    };
  }
  if (normalized === 'INACTIVE' || normalized === 'DISABLED') {
    return {
      label: 'Ngưng hoạt động',
      isActive: false,
      badgeClass:
        'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400',
    };
  }
  return {
    label: statusKey,
    isActive: normalized.includes('ACTIVE'),
    badgeClass: 'border-border/60 bg-muted/40 text-foreground',
  };
}

export function AccountsCard({ accounts }: AccountsCardProps) {
  if (!accounts) return null;

  const total = accounts.total ?? 0;
  const byRole = accounts.by_role || {};
  const byStatus = accounts.by_status || {};

  return (
    <Card className="border border-border/80 shadow-xs">
      <CardHeader className="px-5 py-4 border-b border-border/60">
        <div className="flex items-center justify-between gap-2 w-full">
          <div>
            <CardTitle className="text-sm font-bold text-foreground flex items-center gap-2">
              <Users className="size-4 text-primary" />
              <span>
                Tài khoản Hệ thống{' '}
                <span className="font-mono tabular-nums">({total})</span>
              </span>
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Phân bổ người dùng theo vai trò và trạng thái kích hoạt
            </CardDescription>
          </div>
          <Link
            to="/admin/employees"
            className="text-xs text-primary hover:underline flex items-center gap-1 font-medium shrink-0"
          >
            Nhân sự
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </CardHeader>

      <CardContent className="p-5 space-y-4">
        {/* Vai trò */}
        <div className="space-y-2">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
            Phân loại theo vai trò
          </span>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(byRole).map(([role, count]) => (
              <div
                key={role}
                className="rounded-lg border border-border/60 bg-muted/20 px-3 py-2 flex items-center justify-between gap-2"
              >
                <span
                  className="text-xs font-medium text-foreground truncate"
                  title={role}
                >
                  {formatRoleName(role)}
                </span>
                <span className="font-mono font-bold text-xs text-primary tabular-nums shrink-0">
                  {count}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Trạng thái */}
        <div className="space-y-2 pt-1 border-t border-border/50">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
            Trạng thái kích hoạt
          </span>
          <div className="flex flex-wrap gap-2">
            {Object.entries(byStatus).map(([st, count]) => {
              const meta = getStatusMeta(st);
              return (
                <span
                  key={st}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border tabular-nums',
                    meta.badgeClass,
                  )}
                >
                  {meta.isActive ? (
                    <UserCheck className="size-3 shrink-0" />
                  ) : (
                    <UserX className="size-3 shrink-0" />
                  )}
                  <span>{meta.label}:</span>
                  <strong className="font-mono font-bold">{count}</strong>
                </span>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
