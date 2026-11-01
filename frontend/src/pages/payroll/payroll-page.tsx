import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  FileCheck,
  Lock,
  MoreHorizontal,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/auth/context/auth-context';
import { toast } from 'sonner';

import {
  PayrollClosedRow,
  PayrollCloseRequest,
  PayrollCloseRowRequest,
  PayrollPeriod,
  PayrollPreviewRow,
  PayrollUiState,
  PayrollViewMode,
} from './types';
import {
  payrollApi,
  useClosePayroll,
  usePayrollPreview,
  useUnlockPayroll,
} from './api';
import { calculateColumnTotals } from './utils/payroll-calc';
import { PayrollSkeleton } from './components/payroll-skeleton';
import { PayrollPeriodBanner } from './components/payroll-period-banner';
import { PayrollSummaryCards } from './components/payroll-summary-cards';
import { PayrollTable } from './components/payroll-table';
import { PayrollCloseDialog } from './components/payroll-close-dialog';
import { PayrollUnlockDialog } from './components/payroll-unlock-dialog';
import { EmptyStateType, PayrollEmptyState } from './components/payroll-empty-state';

export function PayrollPage() {
  const { can, isAdmin, hasRole } = useAuth();
  const { mutateAsync: runPreview } = usePayrollPreview();
  const closeMutation = useClosePayroll();
  const unlockMutation = useUnlockPayroll();

  // Permission checks
  const canView = can('payroll:view') || hasRole('admin') || isAdmin;
  const canManage = can('payroll:manage') || hasRole('admin') || isAdmin;
  const canUnlock = can('payroll:unlock') || hasRole('admin') || isAdmin;

  // Selected Period State (Defaults to current month/year)
  const today = new Date();
  const [payMonth, setPayMonth] = useState<number>(today.getMonth() + 1);
  const [payYear, setPayYear] = useState<number>(today.getFullYear());

  // View Mode: 'preview' (bản nháp) vs 'closed' (bảng đã chốt)
  const [mode, setMode] = useState<PayrollViewMode>('preview');

  // UI State: 'loading' | 'error' | 'empty' | 'data'
  const [uiState, setUiState] = useState<PayrollUiState>('loading');
  const [emptyType, setEmptyType] = useState<EmptyStateType>('NO_CLOSED_RECORDS');
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Data State
  const [period, setPeriod] = useState<PayrollPeriod | null>(null);
  const [previewRows, setPreviewRows] = useState<PayrollPreviewRow[]>([]);
  const [closedRows, setClosedRows] = useState<PayrollClosedRow[]>([]);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Manual Adjustments in Preview Mode: userId -> { advance, commissionBonus, note }
  const [manualInputs, setManualInputs] = useState<
    Record<number, { advance: number; commissionBonus: number; note?: string }>
  >({});

  // Row Selections for Closing
  const [selectedUserIds, setSelectedUserIds] = useState<Set<number>>(new Set());

  // Dialogs State
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [unlockDialogOpen, setUnlockDialogOpen] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);

  // Month options (1..12) & Year options (2024..2030)
  const monthOptions = Array.from({ length: 12 }, (_, i) => i + 1);
  const currentYear = today.getFullYear();
  const yearOptions = [
    currentYear - 2,
    currentYear - 1,
    currentYear,
    currentYear + 1,
    currentYear + 2,
  ];

  /**
   * Fetch Closed Payroll: GET /payroll?payMonth=&payYear=
   * Strict query parameters: ONLY payMonth, payYear, userId
   */
  const fetchClosedPayroll = useCallback(
    async (m = payMonth, y = payYear, showLoading = true) => {
      if (!canView) return;

      if (showLoading) {
        setUiState('loading');
      }

      try {
        const queryParams = {
          payMonth: m,
          payYear: y,
        };

        const response = await payrollApi.closed(queryParams);

        const rows = Array.isArray(response) ? response : [];
        setClosedRows(rows);
        setMode('closed');

        if (rows.length > 0) {
          setUiState('data');
        } else {
          setEmptyType('NO_CLOSED_RECORDS');
          setUiState('empty');
        }
      } catch (err: any) {
        console.error('Error fetching closed payroll:', err);
        const status = err?.response?.status;
        const code = err?.response?.data?.code;
        const msg = err?.response?.data?.message || err?.message;

        if (status === 422 && code === 'PAYROLL_PERIOD_NOT_CONFIGURED') {
          setEmptyType('PERIOD_NOT_CONFIGURED');
          setUiState('empty');
        } else {
          setErrorMessage(msg || 'Lỗi khi tải bảng lương đã chốt.');
          setUiState('error');
        }
      }
    },
    [canView, payMonth, payYear],
  );

  /**
   * Run Draft Payroll: POST /payroll/preview
   * POST but returns 200, creates NO database records.
   */
  const handleRunPreview = useCallback(
    async (m = payMonth, y = payYear) => {
      if (!canView) return;

      setUiState('loading');
      setIsActionLoading(true);

      try {
        const payload = { payMonth: m, payYear: y };
        const response = await runPreview(payload);

        const periodData = response?.period;
        const rows = response?.rows || [];

        setPeriod(periodData || null);
        setPreviewRows(rows);
        setMode('preview');

        // Auto-select all eligible employees who are not already closed
        const eligibleIds = new Set<number>();
        rows.forEach((r) => {
          if (!r.alreadyClosed) {
            eligibleIds.add(r.user.id);
          }
        });
        setSelectedUserIds(eligibleIds);

        // Check empty states
        if (rows.length === 0) {
          setEmptyType('NO_ELIGIBLE_USERS');
          setUiState('empty');
        } else {
          // Check if all users are missing rates
          const missingWeekdayCount = rows.filter((r) =>
            r.warnings?.includes('NO_WEEKDAY_RATE'),
          ).length;
          if (missingWeekdayCount === rows.length && rows.length > 0) {
            // Keep data view but user can also see empty advice if zero pay
            setUiState('data');
          } else {
            setUiState('data');
          }
        }
      } catch (err: any) {
        console.error('Error running payroll preview:', err);
        const status = err?.response?.status;
        const code = err?.response?.data?.code;
        const msg = err?.response?.data?.message || err?.message;

        if (status === 422 && code === 'PAYROLL_PERIOD_NOT_CONFIGURED') {
          setEmptyType('PERIOD_NOT_CONFIGURED');
          setUiState('empty');
        } else {
          setErrorMessage(
            msg || 'Không thể tính nháp bảng lương. Vui lòng thử lại sau.',
          );
          setUiState('error');
        }
      } finally {
        setIsActionLoading(false);
      }
    },
    [canView, payMonth, payYear, runPreview],
  );

  // Initial load: Check for closed records in the current period
  useEffect(() => {
    fetchClosedPayroll(payMonth, payYear);
  }, [fetchClosedPayroll, payMonth, payYear]);

  // Handle month/year changes
  const handleMonthChange = (newMonth: string) => {
    const m = Number(newMonth);
    setPayMonth(m);
    setManualInputs({});
    setSelectedUserIds(new Set());
  };

  const handleYearChange = (newYear: string) => {
    const y = Number(newYear);
    setPayYear(y);
    setManualInputs({});
    setSelectedUserIds(new Set());
  };

  // Manual input handler
  const handleManualInputChange = (
    userId: number,
    field: 'advance' | 'commissionBonus' | 'note',
    val: any,
  ) => {
    setManualInputs((prev) => {
      const existing = prev[userId] || {
        advance: 0,
        commissionBonus: 0,
        note: '',
      };
      return {
        ...prev,
        [userId]: {
          ...existing,
          [field]: val,
        },
      };
    });
  };

  // Selection handlers
  const handleToggleSelectUser = (userId: number) => {
    setSelectedUserIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) {
        next.delete(userId);
      } else {
        next.add(userId);
      }
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    const eligibleRows = previewRows.filter((r) => !r.alreadyClosed);
    const allSelected =
      eligibleRows.length > 0 &&
      eligibleRows.every((r) => selectedUserIds.has(r.user.id));

    if (allSelected) {
      setSelectedUserIds(new Set());
    } else {
      setSelectedUserIds(new Set(eligibleRows.map((r) => r.user.id)));
    }
  };

  // Close Payroll Handler: POST /payroll/close
  const handleConfirmClose = async (rowsToClose: PayrollCloseRowRequest[]) => {
    const payload: PayrollCloseRequest = {
      payMonth,
      payYear,
      rows: rowsToClose,
    };

    try {
      const response = await closeMutation.mutateAsync(payload);

      const closedCount = response?.closed?.length || 0;
      const skippedCount = response?.skipped?.length || 0;

      if (skippedCount > 0) {
        toast.info(
          `Đã chốt thành công ${closedCount} người. Bỏ qua ${skippedCount} người vì đã có bảng lương kỳ này.`,
          { duration: 5000 },
        );
      } else {
        toast.success(`Đã chốt thành công ${closedCount} dòng bảng lương!`);
      }

      // Reload closed payroll to ensure server truth
      setManualInputs({});
      await fetchClosedPayroll(payMonth, payYear);
    } catch (err: any) {
      console.error('Error closing payroll:', err);
      const status = err?.response?.status;
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Không thể chốt bảng lương.';

      if (status === 409) {
        toast.error('Kỳ lương này đã được chốt toàn bộ trước đó.');
      } else {
        toast.error(msg);
      }
      throw err;
    }
  };

  // Unlock Payroll Handler: POST /payroll/unlock
  const handleConfirmUnlock = async (reason: string) => {
    try {
      const response = await unlockMutation.mutateAsync({
        payMonth,
        payYear,
        reason,
      });

      toast.success(
        `Đã hủy chốt kỳ ${response.payMonth}/${response.payYear}. Đã xóa ${response.deletedCount} dòng và mở khóa ${response.unlockedDays} ngày công!`,
        { duration: 6000 },
      );

      // Reset to draft view
      setClosedRows([]);
      setPeriod(null);
      setEmptyType('NO_CLOSED_RECORDS');
      setUiState('empty');
    } catch (err: any) {
      console.error('Error unlocking payroll:', err);
      throw err;
    }
  };

  // Filtered rows by search term
  const displayedRows = useMemo(() => {
    const currentRows = mode === 'preview' ? previewRows : closedRows;
    if (!searchQuery.trim()) return currentRows;

    const query = searchQuery.trim().toLowerCase();
    return currentRows.filter((r) => {
      const name = r.user?.fullName?.toLowerCase() || '';
      const username = r.user?.username?.toLowerCase() || '';
      return name.includes(query) || username.includes(query);
    });
  }, [mode, previewRows, closedRows, searchQuery]);

  // Compute overall summary totals
  const overallTotals = useMemo(() => {
    const rows = mode === 'preview' ? previewRows : closedRows;
    return calculateColumnTotals(rows, manualInputs);
  }, [mode, previewRows, closedRows, manualInputs]);

  // Selected rows for close modal
  const selectedRowsForClose = useMemo(() => {
    return previewRows.filter((r) => selectedUserIds.has(r.user.id));
  }, [previewRows, selectedUserIds]);

  // Count closed in preview
  const closedCountInPreview = useMemo(() => {
    return previewRows.filter((r) => r.alreadyClosed).length;
  }, [previewRows]);

  // Permission Guard
  if (!canView) {
    return (
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text="Bảng lương" />
            <ToolbarDescription>
              Soát xét và chốt bảng lương chu kỳ toàn công ty.
            </ToolbarDescription>
          </ToolbarHeading>
        </Toolbar>

        <Card className="border border-border">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <div className="size-16 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-4">
              <ShieldAlert className="size-8" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-1">
              Truy cập bị từ chối
            </h3>
            <p className="text-sm text-muted-foreground max-w-md">
              Bạn không có quyền (<code>payroll:view</code>) để xem bảng lương. Vui
              lòng liên hệ Quản trị viên để được cấp quyền.
            </p>
          </CardContent>
        </Card>
      </Container>
    );
  }

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      {/* 1. Header Toolbar */}
      <Toolbar>
        <ToolbarHeading>
          <div className="flex items-center gap-3">
            <ToolbarPageTitle text="Bảng lương" />
            {mode === 'preview' ? (
              <Badge
                variant="outline"
                className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 text-xs font-semibold"
              >
                Chế độ Soát nháp
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-xs font-semibold"
              >
                Bảng đã chốt
              </Badge>
            )}
          </div>
          <ToolbarDescription>
            Quy trình 3 bước: <strong>Tính nháp</strong> → <strong>Kế toán soát</strong> →{' '}
            <strong>Chốt kỳ</strong>.
          </ToolbarDescription>
        </ToolbarHeading>

        <ToolbarActions>
          {/* Month Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground hidden sm:inline">
              Kỳ lương:
            </span>
            <Select value={String(payMonth)} onValueChange={handleMonthChange}>
              <SelectTrigger className="h-9 w-28 text-xs font-medium">
                <SelectValue placeholder="Chọn tháng" />
              </SelectTrigger>
              <SelectContent>
                {monthOptions.map((m) => (
                  <SelectItem key={m} value={String(m)} className="text-xs">
                    Tháng {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Year Selector */}
            <Select value={String(payYear)} onValueChange={handleYearChange}>
              <SelectTrigger className="h-9 w-24 text-xs font-medium font-mono">
                <SelectValue placeholder="Chọn năm" />
              </SelectTrigger>
              <SelectContent>
                {yearOptions.map((y) => (
                  <SelectItem key={y} value={String(y)} className="text-xs font-mono">
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Action: Run Preview (Tính nháp) */}
          <Button
            onClick={() => handleRunPreview()}
            disabled={isActionLoading}
            className="gap-2 text-xs shadow-xs"
          >
            <Calculator className="size-4" />
            <span>Tính nháp</span>
          </Button>

          {/* Action: Switch to Closed (if not currently in closed mode) */}
          {mode === 'preview' && (
            <Button
              variant="outline"
              onClick={() => fetchClosedPayroll(payMonth, payYear)}
              disabled={isActionLoading}
              className="gap-2 text-xs"
            >
              <Lock className="size-3.5" />
              <span>Xem bảng đã chốt</span>
            </Button>
          )}

          {/* Dangerous Unlock Option Menu (Only for closed period and payroll:unlock permission) */}
          {canUnlock && mode === 'closed' && closedRows.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="icon"
                  variant="outline"
                  className="size-9 text-muted-foreground hover:text-destructive hover:border-destructive/30"
                  title="Tùy chọn quản trị kỳ"
                >
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 text-xs">
                <DropdownMenuItem
                  onClick={() => setUnlockDialogOpen(true)}
                  className="text-destructive focus:bg-destructive/10 focus:text-destructive cursor-pointer gap-2"
                >
                  <Trash2 className="size-4" />
                  <span>Hủy chốt kỳ {payMonth}/{payYear}...</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </ToolbarActions>
      </Toolbar>

      {/* 2. Main Content based on UI State */}
      {uiState === 'loading' && <PayrollSkeleton />}

      {uiState === 'error' && (
        <PayrollEmptyState
          type="GENERIC_ERROR"
          errorMessage={errorMessage}
          onRetry={() => {
            if (mode === 'preview') {
              handleRunPreview();
            } else {
              fetchClosedPayroll(payMonth, payYear);
            }
          }}
        />
      )}

      {uiState === 'empty' && (
        <PayrollEmptyState
          type={emptyType}
          payMonth={payMonth}
          payYear={payYear}
          onPreviewClick={() => handleRunPreview()}
        />
      )}

      {uiState === 'data' && (
        <div className="flex flex-col gap-5">
          {/* Period Rule Banner */}
          <PayrollPeriodBanner
            period={period}
            mode={mode}
            closedCount={closedCountInPreview}
            totalRows={mode === 'preview' ? previewRows.length : closedRows.length}
          />

          {/* Summary Metric Cards */}
          <PayrollSummaryCards
            totals={overallTotals}
            employeeCount={mode === 'preview' ? previewRows.length : closedRows.length}
            closedCount={closedCountInPreview}
            isClosedMode={mode === 'closed'}
          />

          {/* Search & Actions Bar */}
          <div className="p-3.5 rounded-lg border border-border bg-card flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
            <div className="relative w-full sm:w-80">
              <Search className="size-4 text-muted-foreground absolute left-3 top-2.5" />
              <Input
                placeholder="Tìm nhân viên theo tên hoặc username..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 text-xs"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              {/* Refresh / Re-preview Button */}
              {mode === 'preview' ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleRunPreview()}
                  className="gap-1.5 text-xs text-muted-foreground"
                  title="Tính nháp lại với ca mới nhất từ máy chủ"
                >
                  <RefreshCw className="size-3.5" />
                  <span>Tính nháp lại</span>
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fetchClosedPayroll(payMonth, payYear)}
                  className="gap-1.5 text-xs text-muted-foreground"
                >
                  <RefreshCw className="size-3.5" />
                  <span>Tải lại dữ liệu</span>
                </Button>
              )}

              {/* Close Action Button (Only in Preview Mode) */}
              {mode === 'preview' && canManage && (
                <Button
                  size="sm"
                  onClick={() => setCloseDialogOpen(true)}
                  disabled={selectedUserIds.size === 0}
                  className="gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                >
                  <FileCheck className="size-4" />
                  <span>Chốt {selectedUserIds.size} dòng đã chọn</span>
                </Button>
              )}
            </div>
          </div>

          {/* Table */}
          {displayedRows.length === 0 ? (
            <PayrollEmptyState type="NO_SEARCH_RESULTS" />
          ) : (
            <PayrollTable
              mode={mode}
              period={period}
              rows={displayedRows}
              selectedUserIds={selectedUserIds}
              onToggleSelectUser={handleToggleSelectUser}
              onToggleSelectAll={handleToggleSelectAll}
              manualInputs={manualInputs}
              onManualInputChange={handleManualInputChange}
            />
          )}

          {/* Bottom Floating/Sticky Action Bar for Quick Close in Preview */}
          {mode === 'preview' && canManage && selectedUserIds.size > 0 && (
            <div className="sticky bottom-4 z-20 flex items-center justify-between p-4 rounded-xl border border-emerald-500/40 bg-card/95 backdrop-blur-md shadow-lg">
              <div className="flex items-center gap-3">
                <div className="size-9 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-sm">
                  {selectedUserIds.size}
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-foreground">
                    Đã chọn {selectedUserIds.size} nhân viên để chốt
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Các ngày công sẽ được khóa lại và ghi vào cơ sở dữ liệu.
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedUserIds(new Set())}
                  className="text-xs"
                >
                  Bỏ chọn tất cả
                </Button>
                <Button
                  size="sm"
                  onClick={() => setCloseDialogOpen(true)}
                  className="gap-2 text-xs bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                >
                  <FileCheck className="size-4" />
                  <span>Chốt {selectedUserIds.size} dòng đã chọn</span>
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Close Confirmation Dialog */}
      <PayrollCloseDialog
        open={closeDialogOpen}
        onOpenChange={setCloseDialogOpen}
        period={period}
        selectedRows={selectedRowsForClose}
        manualInputs={manualInputs}
        onConfirmClose={handleConfirmClose}
      />

      {/* Unlock Confirmation Dialog */}
      <PayrollUnlockDialog
        open={unlockDialogOpen}
        onOpenChange={setUnlockDialogOpen}
        payMonth={payMonth}
        payYear={payYear}
        closedRowCount={closedRows.length}
        onConfirmUnlock={handleConfirmUnlock}
      />
    </Container>
  );
}
