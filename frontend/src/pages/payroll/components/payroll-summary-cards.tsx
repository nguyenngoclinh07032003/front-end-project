import {
  Coins,
  CreditCard,
  Users,
  Wallet,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { PayrollTotals } from '../utils/payroll-calc';
import { formatVnd } from '../utils/payroll-formatters';

interface PayrollSummaryCardsProps {
  totals: PayrollTotals;
  employeeCount: number;
  closedCount?: number;
  isClosedMode?: boolean;
}

export function PayrollSummaryCards({
  totals,
  employeeCount,
  closedCount = 0,
  isClosedMode = false,
}: PayrollSummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {/* 1. Tổng thực nhận (Quan trọng nhất) */}
      <Card className="border border-emerald-500/30 bg-emerald-500/[0.03] shadow-xs relative overflow-hidden">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Tổng thực nhận
            </span>
            <div className="text-xl sm:text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
              {formatVnd(totals.totalActualReceived)}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Số tiền cần chi trả sau trừ tạm ứng & phạt
            </p>
          </div>
          <div className="size-11 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Wallet className="size-5" />
          </div>
        </CardContent>
      </Card>

      {/* 2. Tổng thu nhập (Lương ca + Thưởng + Phụ cấp + Hoa hồng) */}
      <Card className="border border-border shadow-xs">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Tổng thu nhập gộp
            </span>
            <div className="text-xl sm:text-2xl font-bold font-mono text-foreground">
              {formatVnd(totals.totalIncome)}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Tiền ca ({formatVnd(totals.totalShiftPay)}) + Thưởng & Hoa hồng
            </p>
          </div>
          <div className="size-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Coins className="size-5" />
          </div>
        </CardContent>
      </Card>

      {/* 3. Tạm ứng & Tiền phạt */}
      <Card className="border border-border shadow-xs">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Tạm ứng & Tiền phạt
            </span>
            <div className="text-xl sm:text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">
              {formatVnd(totals.totalAdvance)}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Tạm ứng: {formatVnd(totals.totalAdvance)} · Phạt: {formatVnd(totals.totalFine)}
            </p>
          </div>
          <div className="size-11 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <CreditCard className="size-5" />
          </div>
        </CardContent>
      </Card>

      {/* 4. Quy mô nhân sự & Trạng thái */}
      <Card className="border border-border shadow-xs">
        <CardContent className="p-4 flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
              Quy mô nhân sự
            </span>
            <div className="text-xl sm:text-2xl font-bold text-foreground">
              {employeeCount} <span className="text-xs font-normal text-muted-foreground">nhân viên</span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {isClosedMode
                ? 'Kỳ đã chốt toàn bộ'
                : `Đã chốt ${closedCount}/${employeeCount} người`}
            </p>
          </div>
          <div className="size-11 rounded-xl bg-muted text-muted-foreground flex items-center justify-center shrink-0">
            <Users className="size-5" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
