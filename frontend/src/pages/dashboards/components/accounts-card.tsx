import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Shield, UserCheck, UserX, Users } from 'lucide-react';
import { Link } from 'react-router';
import type { DashboardAccountsBlock } from '../types/dashboard.types';

interface AccountsCardProps {
  accounts?: DashboardAccountsBlock;
}

export function AccountsCard({ accounts }: AccountsCardProps) {
  if (!accounts) return null;

  const total = accounts.total ?? 0;
  const byRole = accounts.by_role || {};
  const byStatus = accounts.by_status || {};

  return (
    <Card className="border border-border/80 shadow-sm">
      <CardHeader className="p-4 pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Users className="size-4 text-primary" />
            Tài khoản Hệ thống ({total})
          </CardTitle>
          <Link
            to="/admin/users"
            className="text-xs text-primary hover:underline font-medium"
          >
            Quản trị nhân sự
          </Link>
        </div>
        <CardDescription className="text-xs">
          Phân bổ người dùng theo vai trò và trạng thái tài khoản
        </CardDescription>
      </CardHeader>

      <CardContent className="p-4 pt-2 space-y-4">
        {/* Vai trò */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Phân loại theo vai trò
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {Object.entries(byRole).map(([role, count]) => (
              <div
                key={role}
                className="rounded-lg border border-border/60 bg-muted/20 p-2.5 flex items-center justify-between"
              >
                <span className="text-xs font-medium text-foreground">{role}</span>
                <span className="font-mono font-bold text-xs text-primary">{count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Trạng thái */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Trạng thái kích hoạt
          </span>
          <div className="flex flex-wrap gap-2">
            {Object.entries(byStatus).map(([st, count]) => (
              <span
                key={st}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-medium border border-border/60 bg-card"
              >
                {st.toLowerCase().includes('active') ? (
                  <UserCheck className="size-3 text-emerald-500" />
                ) : (
                  <UserX className="size-3 text-destructive" />
                )}
                <span className="text-foreground">{st}:</span>
                <span className="font-bold">{count}</span>
              </span>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
