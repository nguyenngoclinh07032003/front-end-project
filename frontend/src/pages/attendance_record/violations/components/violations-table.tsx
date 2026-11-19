import { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import {
  Card,
  CardFooter,
  CardTable,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  Coins,
  Edit,
  Info,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '@/auth/context/auth-context';
import { useUserOptions } from '@/hooks/use-user-options';
import { useMinDelay } from '@/hooks/use-min-delay';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

import {
  ViolationFilterParams,
  ViolationItem,
  formatViolationDate,
  formatViolationDateTime,
  formatVndCurrency,
} from '../types';
import { validateDateRange } from '../schemas';
import { useViolations } from '../api';
import { ViolationsTableSkeleton } from './violations-table-skeleton';
import { ViolationFormDialog } from './violation-form-dialog';
import { ViolationDeleteDialog } from './violation-delete-dialog';

interface Props {
  mode?: 'all' | 'me';
  scope?: 'all' | 'me';
  onAddViolation?: () => void;
  onOpenCreate?: () => void;
  isActive?: boolean;
}

const pad2 = (n: number) => n.toString().padStart(2, '0');

function getCurrentMonthRange() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const lastDay = new Date(y, m + 1, 0).getDate();
  return {
    from: `${y}-${pad2(m + 1)}-01`,
    to: `${y}-${pad2(m + 1)}-${pad2(lastDay)}`,
  };
}

export function ViolationsTable({
  mode: propMode,
  scope,
  onAddViolation,
  onOpenCreate,
  isActive: _isActive,
}: Props) {
  const mode = scope || propMode || 'all';
  const handleOpenAdd = onOpenCreate || onAddViolation;
  const navigate = useNavigate();
  const { can } = useAuth();
  const canManage = can('violation.manage');

  // Filter States: date range & employee
  const [from, setFrom] = useState<string>(() => getCurrentMonthRange().from);
  const [to, setTo] = useState<string>(() => getCurrentMonthRange().to);
  const [selectedUserId, setSelectedUserId] = useState<string>('all');

  // Dialog States
  const [formViolation, setFormViolation] = useState<ViolationItem | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [deleteViolation, setDeleteViolation] = useState<ViolationItem | null>(null);

  // Search keyword inside loaded items
  const [search, setSearch] = useState('');

  // Date range error validation (blocks query if to < from)
  const dateRangeError = useMemo(() => {
    return validateDateRange(from, to);
  }, [from, to]);

  // Shared employee list for the filter dropdown (only when in mode='all')
  const { users: usersList } = useUserOptions({ enabled: mode === 'all' });

  // mode='all' -> /violations?from=&to=&userId=
  // mode='me'  -> /violations/me?from=&to= (NO permissions needed)
  const queryParams = useMemo<ViolationFilterParams>(() => {
    const p: ViolationFilterParams = {};
    if (from && !dateRangeError) p.from = from;
    if (to && !dateRangeError) p.to = to;
    if (mode === 'all' && selectedUserId !== 'all') {
      p.userId = Number(selectedUserId);
    }
    return p;
  }, [from, to, selectedUserId, mode, dateRangeError]);

  const {
    data: responseData,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useViolations(mode, queryParams, { enabled: !dateRangeError });

  // If 403 error occurs on mode='all', redirect to /violations/me immediately
  useEffect(() => {
    if (mode === 'all' && error) {
      const err = error as any;
      if (err?.status === 403 || err?.response?.status === 403) {
        navigate('/violations/me', { replace: true });
      }
    }
  }, [mode, error, navigate]);

  const rawItems = useMemo(() => responseData?.items ?? [], [responseData]);
  const summary = responseData?.summary || { count: 0, totalFine: '0.00' };

  // Min-delay handling for smooth skeleton transitions
  const { showInitialSkeleton, isTableLoading } = useMinDelay({
    isLoading,
    isFetching,
    hasData: rawItems.length > 0,
    triggerKey: [rawItems, queryParams],
    options: {
      initialDelay: 600,
      subsequentDelay: 400,
    },
  });

  // Quick Filter: "Tháng này"
  const handleFilterCurrentMonth = () => {
    const r = getCurrentMonthRange();
    setFrom(r.from);
    setTo(r.to);
  };

  // Quick Filter: "Kỳ lương hiện tại" (common rule: 26th prev month to 25th this month)
  const handleFilterCurrentPayrollPeriod = () => {
    const now = new Date();
    const m = now.getMonth() + 1;
    const y = now.getFullYear();

    let prevMonth = m - 1;
    let prevYear = y;
    if (prevMonth === 0) {
      prevMonth = 12;
      prevYear = y - 1;
    }

    const startM = prevMonth.toString().padStart(2, '0');
    const endM = m.toString().padStart(2, '0');

    setFrom(`${prevYear}-${startM}-26`);
    setTo(`${y}-${endM}-25`);
  };

  // Quick Filter: "Tất cả"
  const handleClearFilters = () => {
    setFrom('');
    setTo('');
    setSelectedUserId('all');
    setSearch('');
  };

  // Filter items locally by search query
  const filteredItems = useMemo(() => {
    if (!search.trim()) return rawItems;
    const q = search.trim().toLowerCase();
    return rawItems.filter((item) => {
      const userFull = item.user?.fullName?.toLowerCase() || '';
      const userCode = item.user?.username?.toLowerCase() || '';
      const desc = item.description?.toLowerCase() || '';
      const rec = item.recordedBy?.fullName?.toLowerCase() || '';
      return (
        userFull.includes(q) ||
        userCode.includes(q) ||
        desc.includes(q) ||
        rec.includes(q)
      );
    });
  }, [rawItems, search]);

  if (showInitialSkeleton) {
    return <ViolationsTableSkeleton />;
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex flex-col gap-5">
        {/* KPI Summary Cards (Using summary from Backend Decimal sum) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Card 1: Số lần vi phạm */}
          <Card className="border border-border p-4.5 bg-card shadow-xs">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {mode === 'me' ? 'Số lần vi phạm của tôi' : 'Tổng số lần vi phạm'}
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold text-foreground">
                    {summary.count}
                  </span>
                  <span className="text-xs text-muted-foreground">lần</span>
                </div>
              </div>
              <div className="size-11 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <AlertTriangle className="size-5.5" />
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground mt-2 border-t border-border/60 pt-2 flex items-center gap-1">
              <Info className="size-3 shrink-0 text-amber-600" />
              <span>
                Căn cứ xét giữ phụ cấp trách nhiệm theo kỳ tính công.
              </span>
            </p>
          </Card>

          {/* Card 2: Tổng tiền phạt */}
          <Card className="border border-border p-4.5 bg-card shadow-xs">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  {mode === 'me' ? 'Tiền phạt của tôi' : 'Tổng tiền phạt'}
                </span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold font-mono text-destructive">
                    {formatVndCurrency(summary.totalFine)}
                  </span>
                </div>
              </div>
              <div className="size-11 rounded-lg bg-destructive/10 text-destructive flex items-center justify-center">
                <Coins className="size-5.5" />
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground mt-2 border-t border-border/60 pt-2">
              Khấu trừ trực tiếp vào thu nhập kỳ lương tương ứng.
            </p>
          </Card>

          {/* Card 3: Thông tin đối soát */}
          <Card className="hidden lg:flex border border-border p-4.5 bg-card shadow-xs flex-col justify-between">
            <div className="space-y-1">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                Trạng thái lọc dữ liệu
              </span>
              <p className="text-xs text-foreground font-medium">
                {from || to
                  ? `Từ ${from ? formatViolationDate(from) : 'bắt đầu'} đến ${to ? formatViolationDate(to) : 'hiện tại'}`
                  : 'Toàn bộ lịch sử vi phạm'}
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="inline-block size-2 rounded-full bg-emerald-500" />
              <span>Tổng hợp chính xác bằng Decimal từ máy chủ</span>
            </div>
          </Card>
        </div>

        {/* Main Table Card */}
        <Card className="border border-border shadow-xs overflow-hidden">
          {/* Header Toolbar with Date Range, User Filter & Search */}
          <div className="p-5 border-b border-border flex flex-col gap-3.5 bg-card w-full">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              {/* Left: Date Range Filters & Quick Buttons */}
              <div className="flex items-center gap-2 flex-wrap">
                {/* From Date */}
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-muted-foreground font-medium">Từ:</span>
                  <DatePicker
                    value={from}
                    onChange={setFrom}
                    max={to || undefined}
                    clearable
                    className="h-8 w-36 text-xs bg-card"
                  />
                </div>

                {/* To Date */}
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-muted-foreground font-medium">Đến:</span>
                  <DatePicker
                    value={to}
                    onChange={setTo}
                    min={from || undefined}
                    clearable
                    className="h-8 w-36 text-xs bg-card"
                  />
                </div>

                {/* Quick Date Presets */}
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleFilterCurrentMonth}
                    className="h-8 text-xs px-2.5"
                  >
                    Tháng này
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleFilterCurrentPayrollPeriod}
                    className="h-8 text-xs px-2.5 text-primary border-primary/20 hover:bg-primary/5"
                  >
                    Kỳ lương hiện tại
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleClearFilters}
                    className="h-8 text-xs px-2 text-muted-foreground hover:text-foreground"
                    title="Xem toàn bộ lịch sử, bỏ mọi bộ lọc"
                  >
                    Tất cả
                  </Button>
                </div>
              </div>

              {/* Right: Employee Filter (mode='all'), Search & Action Button */}
              <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap shrink-0">
                {/* Employee Filter (only in mode='all') */}
                {mode === 'all' && (
                  <div className="w-48">
                    <Select
                      value={selectedUserId}
                      onValueChange={setSelectedUserId}
                    >
                      <SelectTrigger className="h-8 text-xs bg-card">
                        <SelectValue placeholder="Tất cả nhân viên" />
                      </SelectTrigger>
                      <SelectContent className="max-h-60">
                        <SelectItem value="all" className="text-xs font-medium">
                          Tất cả nhân viên
                        </SelectItem>
                        {usersList.map((u) => (
                          <SelectItem key={u.id} value={String(u.id)} className="text-xs">
                            {u.fullName} ({u.username})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Keyword Search */}
                <div className="relative min-w-[190px]">
                  <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Tìm lý do, nhân viên..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-8 pl-8 pr-7 text-xs bg-card"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-3" />
                    </button>
                  )}
                </div>

                {/* Refresh */}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void refetch()}
                  disabled={isTableLoading}
                  className="h-8 gap-1 text-xs px-2.5"
                  title="Làm mới dữ liệu"
                >
                  <RefreshCw
                    className={`size-3.5 ${isTableLoading ? 'animate-spin text-primary' : ''}`}
                  />
                </Button>

                {/* Create Violation Button (only for managers in mode='all') */}
                {mode === 'all' && (
                  canManage ? (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        if (handleOpenAdd) {
                          handleOpenAdd();
                        } else {
                          setFormViolation(null);
                          setIsFormOpen(true);
                        }
                      }}
                      className="h-8 gap-1.5 text-xs font-medium shrink-0"
                    >
                      <Plus className="size-3.5" />
                      <span>Ghi vi phạm</span>
                    </Button>
                  ) : (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span>
                          <Button
                            type="button"
                            size="sm"
                            disabled
                            className="h-8 gap-1.5 text-xs font-medium opacity-60 cursor-not-allowed shrink-0"
                          >
                            <Plus className="size-3.5" />
                            <span>Ghi vi phạm</span>
                          </Button>
                        </span>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="text-xs max-w-xs">
                        Cần quyền <code>violations:manage</code> để ghi vi phạm mới.
                      </TooltipContent>
                    </Tooltip>
                  )
                )}
              </div>
            </div>

            {/* Date Range Error Alert */}
            {dateRangeError && (
              <div className="flex items-center gap-2 p-2.5 rounded-md border border-destructive/20 bg-destructive/5 text-xs text-destructive">
                <AlertCircle className="size-4 shrink-0" />
                <span>{dateRangeError}</span>
              </div>
            )}
          </div>

          {/* Table */}
          <CardTable>
            <div className="w-full overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted">
                    <th className="py-2.5 px-4 min-w-[120px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                      Ngày vi phạm
                    </th>
                    {mode === 'all' && (
                      <th className="py-2.5 px-4 min-w-[180px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                        Nhân viên
                      </th>
                    )}
                    <th className="py-2.5 px-4 min-w-[260px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                      Lý do & Mô tả vi phạm
                    </th>
                    <th className="py-2.5 px-4 min-w-[140px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider text-right">
                      Tiền phạt
                    </th>
                    <th className="py-2.5 px-4 min-w-[160px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                      Người ghi
                    </th>
                    <th className="py-2.5 px-4 min-w-[140px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                      Thời gian ghi
                    </th>
                    {mode === 'all' && canManage && (
                      <th className="py-2.5 px-4 min-w-[90px] text-center font-bold text-foreground text-xs uppercase tracking-wider">
                        Thao tác
                      </th>
                    )}
                  </tr>
                </thead>

                <tbody className="divide-y divide-border">
                  {filteredItems.length === 0 ? (
                    <tr>
                      <td
                        colSpan={mode === 'all' && canManage ? 7 : mode === 'all' ? 6 : 5}
                        className="py-12 text-center text-muted-foreground"
                      >
                        <div className="flex flex-col items-center justify-center gap-2">
                          <div className="size-10 rounded-full bg-muted flex items-center justify-center">
                            <Calendar className="size-5 text-muted-foreground" />
                          </div>
                          <p className="font-medium text-foreground">
                            {search.trim() || from || to || selectedUserId !== 'all'
                              ? 'Không tìm thấy vi phạm nào khớp với bộ lọc'
                              : mode === 'me'
                                ? 'Bạn chưa có ghi nhận vi phạm nào trong hệ thống.'
                                : 'Chưa có bản ghi vi phạm nào được tạo.'}
                          </p>
                          <p className="text-xs text-muted-foreground max-w-sm">
                            {mode === 'me'
                              ? 'Lịch sử kỷ luật và các khoản trừ tiền phạt cá nhân của bạn sẽ hiển thị tại đây khi phát sinh.'
                              : 'Các lỗi vi phạm quy định, đi muộn hoặc biên bản kỷ luật sẽ được tổng hợp trừ vào bảng lương tương ứng.'}
                          </p>
                          {mode === 'all' && canManage && (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => {
                                setFormViolation(null);
                                setIsFormOpen(true);
                              }}
                              className="mt-2 text-xs"
                            >
                              <Plus className="size-3.5 mr-1" />
                              Ghi vi phạm mới
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredItems.map((item) => {
                      const fineNum = Number(item.fineAmount);
                      const isZeroFine = isNaN(fineNum) || fineNum === 0;

                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-muted/40 transition-colors group"
                        >
                          {/* 1. Ngày vi phạm */}
                          <td className="py-3 px-4 min-w-[120px] border-e border-border">
                            <span className="font-mono font-medium text-foreground">
                              {formatViolationDate(item.date)}
                            </span>
                          </td>

                          {/* 2. Nhân viên (in mode='all') */}
                          {mode === 'all' && (
                            <td className="py-3 px-4 min-w-[180px] border-e border-border">
                              <div className="flex items-center gap-2">
                                <div className="size-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold shrink-0">
                                  {item.user?.fullName?.charAt(0) || 'U'}
                                </div>
                                <div className="flex flex-col">
                                  <span className="font-medium text-foreground">
                                    {item.user?.fullName}
                                  </span>
                                  <span className="text-[11px] text-muted-foreground font-mono">
                                    @{item.user?.username}
                                  </span>
                                </div>
                              </div>
                            </td>
                          )}

                          {/* 3. Lý do / Mô tả */}
                          <td className="py-3 px-4 min-w-[260px] border-e border-border">
                            <span className="text-foreground leading-relaxed">
                              {item.description}
                            </span>
                          </td>

                          {/* 4. Tiền phạt */}
                          <td className="py-3 px-4 min-w-[140px] border-e border-border text-right">
                            {isZeroFine ? (
                              <Badge
                                variant="outline"
                                className="text-[11px] font-normal text-muted-foreground border-border bg-muted/40"
                              >
                                0 ₫ (Nhắc nhở)
                              </Badge>
                            ) : (
                              <span className="font-mono font-bold text-destructive text-xs">
                                {formatVndCurrency(item.fineAmount)}
                              </span>
                            )}
                          </td>

                          {/* 5. Người ghi (Safely handles null recordedBy) */}
                          <td className="py-3 px-4 min-w-[160px] border-e border-border">
                            {item.recordedBy ? (
                              <div className="flex flex-col">
                                <span className="font-medium text-foreground">
                                  {item.recordedBy.fullName}
                                </span>
                                <span className="text-[11px] text-muted-foreground">
                                  @{item.recordedBy.username}
                                </span>
                              </div>
                            ) : (
                              <span className="text-muted-foreground italic text-[11px]">
                                — (Không rõ / Đã xóa)
                              </span>
                            )}
                          </td>

                          {/* 6. Thời gian ghi */}
                          <td className="py-3 px-4 min-w-[140px] border-e border-border">
                            <span className="text-muted-foreground text-[11px] font-mono">
                              {formatViolationDateTime(item.createdAt)}
                            </span>
                          </td>

                          {/* 7. Thao tác (chỉ hiện khi có canManage trong mode='all') */}
                          {mode === 'all' && canManage && (
                            <td className="py-3 px-4 min-w-[90px] text-center">
                              <div className="flex items-center justify-center gap-1">
                                {/* Sửa */}
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      className="size-7 text-muted-foreground hover:text-foreground"
                                      onClick={() => {
                                        setFormViolation(item);
                                        setIsFormOpen(true);
                                      }}
                                    >
                                      <Edit className="size-3.5" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent side="top" className="text-xs">
                                    Sửa vi phạm
                                  </TooltipContent>
                                </Tooltip>

                                {/* Xóa */}
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon"
                                      className="size-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                      onClick={() => setDeleteViolation(item)}
                                    >
                                      <Trash2 className="size-3.5" />
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent side="top" className="text-xs">
                                    Xóa vi phạm
                                  </TooltipContent>
                                </Tooltip>
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </CardTable>

          {/* Footer */}
          <CardFooter className="py-3 px-6 border-t border-border flex justify-between items-center text-xs text-muted-foreground">
            <div>
              Hiển thị{' '}
              <span className="font-semibold text-foreground">
                {filteredItems.length}
              </span>{' '}
              bản ghi
            </div>

            <div className="flex items-center gap-1.5">
              <span className="inline-block size-2 rounded-full bg-emerald-500" />
              <span>Dữ liệu đồng bộ trực tiếp</span>
            </div>
          </CardFooter>
        </Card>

        {/* Form Dialog — cache refresh handled by mutation hooks */}
        <ViolationFormDialog
          open={isFormOpen}
          onOpenChange={setIsFormOpen}
          violation={formViolation}
        />

        {/* Delete Dialog */}
        <ViolationDeleteDialog
          open={Boolean(deleteViolation)}
          onOpenChange={(open) => !open && setDeleteViolation(null)}
          violation={deleteViolation}
        />
      </div>
    </TooltipProvider>
  );
}
