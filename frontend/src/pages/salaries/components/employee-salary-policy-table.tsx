import { useMemo, useState } from 'react';
import {
  Card,
  CardContent,
} from '@/components/ui/card';
import { extractApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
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
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertCircle,
  Award,
  Filter,
  History,
  Info,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Undo2,
  Users,
  X,
} from 'lucide-react';
import { useAllowancesCurrent, useAttendanceBonuses } from '../api';
import { useAttendancePeriods } from '@/pages/attendance_record/attendance_periods/api';
import { useAuth } from '@/auth/context/auth-context';
import { SalaryUser } from '../common/types';
import {
  formatSalaryDate,
  formatVndCurrency,
  getTodayIsoDate,
} from '../common/formatters';
import { AllowanceCurrentRow, AllowanceItem } from '../allowances/types';
import { AttendanceBonusItem, formatBonusAmount, isZeroBonus } from '../attendance_bonuses/types';
import { AllowanceFormDialog } from '../allowances/components/allowance-form-dialog';
import { AllowanceDeleteDialog } from '../allowances/components/allowance-delete-dialog';
import { SalaryHistoryDialog, HistoryItem } from '../common/components/salary-history-dialog';
import { AttendanceBonusFormDialog } from '../attendance_bonuses/components/attendance-bonus-form-dialog';
import { AttendanceBonusDeleteDialog } from '../attendance_bonuses/components/attendance-bonus-delete-dialog';
import { ConfigTableSkeleton } from '../common/components/config-table-skeleton';

type FilterTab = 'all' | 'has_allowance' | 'has_bonus_override';

export function EmployeeSalaryPolicyTable() {
  const { can } = useAuth();
  const canManage = can('salary.config.manage');

  // Filters state
  const [asOf] = useState<string>(getTodayIsoDate());
  const [includeInactive, setIncludeInactive] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterTab, setFilterTab] = useState<FilterTab>('all');

  // Allowance Modals
  const [allowanceFormOpen, setAllowanceFormOpen] = useState(false);
  const [allowanceFormMode, setAllowanceFormMode] = useState<'create' | 'stop' | 'edit'>('create');
  const [editingAllowance, setEditingAllowance] = useState<AllowanceItem | null>(null);
  const [allowanceTargetUser, setAllowanceTargetUser] = useState<SalaryUser | null>(null);

  const [allowanceDeleteOpen, setAllowanceDeleteOpen] = useState(false);
  const [deletingAllowance, setDeletingAllowance] = useState<AllowanceItem | null>(null);
  const [deletingAllowanceUser, setDeletingAllowanceUser] = useState<SalaryUser | null>(null);
  const [deletingAllowanceHistory, setDeletingAllowanceHistory] = useState<AllowanceItem[]>([]);

  const [allowanceHistoryOpen, setAllowanceHistoryOpen] = useState(false);
  const [allowanceHistoryUser, setAllowanceHistoryUser] = useState<SalaryUser | null>(null);

  // Bonus Exception Modals
  const [bonusFormOpen, setBonusFormOpen] = useState(false);
  const [bonusFormMode, setBonusFormMode] = useState<'create' | 'new_rate' | 'edit'>('create');
  const [editingBonus, setEditingBonus] = useState<AttendanceBonusItem | null>(null);
  const [bonusTargetUser, setBonusTargetUser] = useState<SalaryUser | null>(null);

  const [bonusDeleteOpen, setBonusDeleteOpen] = useState(false);
  const [deletingBonus, setDeletingBonus] = useState<AttendanceBonusItem | null>(null);

  // 1. Fetch General Bonus from latest Attendance Period
  const currentYear = new Date().getFullYear();
  const { data: periods = [] } = useAttendancePeriods(currentYear, {
    staleTime: 5 * 60 * 1000,
  });

  const latestPeriod = useMemo(() => {
    if (!periods || periods.length === 0) return null;
    return periods[0];
  }, [periods]);

  const currentGeneralBonus = latestPeriod?.bonusAmount || '500000.00';

  // 2. Fetch Allowance current list
  const {
    data: rawAllowances = [],
    isLoading: isAllowancesLoading,
    isFetching: isAllowancesFetching,
    isError: isAllowancesError,
    error: allowancesError,
    refetch: refetchAllowances,
  } = useAllowancesCurrent({ asOf, includeInactive });

  const allowanceList: AllowanceCurrentRow[] = useMemo(() => {
    if (Array.isArray(rawAllowances)) return rawAllowances;
    return (rawAllowances as any)?.items || (rawAllowances as any)?.data || [];
  }, [rawAllowances]);

  // 3. Fetch Attendance Bonus Exceptions list
  const {
    data: rawBonuses = [],
    isLoading: isBonusesLoading,
    isFetching: isBonusesFetching,
    refetch: refetchBonuses,
  } = useAttendanceBonuses();

  const bonusList: AttendanceBonusItem[] = useMemo(() => {
    if (Array.isArray(rawBonuses)) return rawBonuses;
    return (rawBonuses as any)?.items || (rawBonuses as any)?.data || [];
  }, [rawBonuses]);

  // Group bonus exceptions by userId
  const bonusByUserId = useMemo(() => {
    const map = new Map<number, AttendanceBonusItem>();
    // Sort oldest to newest, so last item inserted is the newest effectiveDate
    const sorted = [...bonusList].sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate));
    sorted.forEach((item) => {
      // If effectiveDate <= asOf
      if (!asOf || item.effectiveDate <= asOf) {
        map.set(item.user.id, item);
      }
    });
    return map;
  }, [bonusList, asOf]);

  const isLoading = isAllowancesLoading || isBonusesLoading;
  const isFetching = isAllowancesFetching || isBonusesFetching;

  const handleRefetchAll = () => {
    void refetchAllowances();
    void refetchBonuses();
  };

  // Combined and filtered data
  const combinedRows = useMemo(() => {
    return allowanceList.map((row) => {
      const activeBonus = bonusByUserId.get(row.user.id) || null;
      const hasAllowance = Boolean(row.current && Number(row.current.amount) > 0);
      const hasBonusOverride = Boolean(activeBonus);

      return {
        user: row.user,
        allowance: row.current,
        historyCount: row.historyCount,
        attendanceBonus: activeBonus,
        hasAllowance,
        hasBonusOverride,
        allowanceEffective: row.effective,
      };
    });
  }, [allowanceList, bonusByUserId]);

  const filteredRows = useMemo(() => {
    let result = combinedRows;

    // Filter by tab
    if (filterTab === 'has_allowance') {
      result = result.filter((r) => r.hasAllowance);
    } else if (filterTab === 'has_bonus_override') {
      result = result.filter((r) => r.hasBonusOverride);
    }

    // Filter by search
    if (searchTerm.trim()) {
      const lower = searchTerm.toLowerCase().trim();
      result = result.filter(
        (r) =>
          r.user.fullName.toLowerCase().includes(lower) ||
          r.user.username.toLowerCase().includes(lower) ||
          (r.user.employeeCode && r.user.employeeCode.toLowerCase().includes(lower)),
      );
    }

    return result;
  }, [combinedRows, filterTab, searchTerm]);

  // Counts
  const totalUsers = combinedRows.length;
  const withAllowanceCount = useMemo(() => combinedRows.filter((r) => r.hasAllowance).length, [combinedRows]);
  const withBonusOverrideCount = useMemo(() => combinedRows.filter((r) => r.hasBonusOverride).length, [combinedRows]);

  // Handlers for Allowance
  const handleOpenCreateAllowance = (user?: SalaryUser) => {
    setAllowanceFormMode('create');
    setAllowanceTargetUser(user || null);
    setEditingAllowance(null);
    setAllowanceFormOpen(true);
  };

  const handleOpenEditAllowance = (item: AllowanceItem, user: SalaryUser) => {
    setAllowanceFormMode('edit');
    setEditingAllowance(item);
    setAllowanceTargetUser(user);
    setAllowanceFormOpen(true);
  };

  const handleOpenDeleteAllowance = (item: AllowanceItem, user: SalaryUser, allHistory?: AllowanceItem[]) => {
    setDeletingAllowance(item);
    setDeletingAllowanceUser(user);
    setDeletingAllowanceHistory(allHistory || []);
    setAllowanceDeleteOpen(true);
  };

  const handleOpenAllowanceHistory = (user: SalaryUser) => {
    setAllowanceHistoryUser(user);
    setAllowanceHistoryOpen(true);
  };

  // Handlers for Bonus
  const handleOpenCreateBonus = (user?: SalaryUser) => {
    setBonusFormMode('create');
    setBonusTargetUser(user || null);
    setEditingBonus(null);
    setBonusFormOpen(true);
  };

  const handleOpenEditBonus = (item: AttendanceBonusItem) => {
    setBonusFormMode('edit');
    setEditingBonus(item);
    setBonusTargetUser(item.user);
    setBonusFormOpen(true);
  };

  const handleOpenDeleteBonus = (item: AttendanceBonusItem) => {
    setDeletingBonus(item);
    setBonusDeleteOpen(true);
  };

  if (isLoading) {
    return (
      <Card className="border border-border shadow-xs overflow-hidden">
        <div className="p-4 border-b border-border bg-card">
          <div className="h-6 w-48 bg-muted animate-pulse rounded" />
        </div>
        <CardContent className="p-0">
          <ConfigTableSkeleton columnsCount={4} rowsCount={6} onlyTable />
        </CardContent>
      </Card>
    );
  }

  if (isAllowancesError) {
    return (
      <Card className="border border-destructive/20 bg-destructive/5">
        <CardContent className="p-10 text-center flex flex-col items-center justify-center gap-3">
          <AlertCircle className="size-8 text-destructive" />
          <h3 className="text-sm font-semibold text-foreground">
            Không thể tải dữ liệu chính sách nhân sự
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm">
            {extractApiErrorMessage(allowancesError, 'Lỗi kết nối máy chủ.')}
          </p>
          <Button variant="outline" size="sm" onClick={handleRefetchAll} className="text-xs gap-1.5 mt-2">
            <RefreshCw className="size-3" />
            <span>Thử lại</span>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <TooltipProvider delayDuration={200}>
      <Card className="border border-border shadow-xs overflow-hidden">
        {/* Unified Card Header */}
        <div className="p-4 border-b border-border flex items-center justify-between gap-3 bg-card min-h-[72px]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">
              2
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-foreground truncate">
                  Chính sách & Định mức theo nhân sự
                </h3>
                <Badge variant="outline" className="text-[10px] py-0 px-1 font-mono text-muted-foreground shrink-0">
                  {filteredRows.length} / {totalUsers} nhân sự
                </Badge>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="size-3.5 text-muted-foreground hover:text-foreground cursor-pointer shrink-0" />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-xs max-w-xs">
                    Quản lý tập trung cả Phụ cấp trách nhiệm và Mức thưởng chuyên cần riêng (ghi đè mức chung {formatBonusAmount(currentGeneralBonus)}).
                  </TooltipContent>
                </Tooltip>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                Phụ cấp trách nhiệm & thưởng chuyên cần riêng
              </p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 shrink-0">
            {canManage && (
              <>
                <Button
                  size="sm"
                  onClick={() => handleOpenCreateAllowance()}
                  className="h-8 px-2.5 gap-1.5 text-xs font-medium shrink-0"
                >
                  <Plus className="size-3.5" />
                  <span>Thêm phụ cấp</span>
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenCreateBonus()}
                  className="h-8 px-2.5 gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 shrink-0"
                >
                  <Sparkles className="size-3.5" />
                  <span>Thêm thưởng riêng</span>
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Compact Integrated Filter Strip */}
        <div className="px-4 py-2 bg-muted/20 border-b border-border flex items-center justify-between gap-2.5 min-h-[46px]">
          {/* Left: Inactive Toggle */}
          <div className="flex items-center gap-2">
            <Switch
              id="policyInactive"
              checked={includeInactive}
              onCheckedChange={setIncludeInactive}
              className="scale-75"
            />
            <Label
              htmlFor="policyInactive"
              className="text-[11px] text-muted-foreground cursor-pointer select-none"
            >
              Hiện đã nghỉ
            </Label>
          </div>

          {/* Right: Quick Filter Dropdown, Search & Refresh */}
          <div className="flex items-center gap-1.5">
            <Select value={filterTab} onValueChange={(val) => setFilterTab(val as any)}>
              <SelectTrigger className="h-7 w-[140px] text-xs bg-background shrink-0">
                <div className="flex items-center gap-1.5 truncate">
                  <Filter className="size-3 text-muted-foreground shrink-0" />
                  <SelectValue />
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">
                  Tất cả ({totalUsers})
                </SelectItem>
                <SelectItem value="has_allowance" className="text-xs">
                  Có phụ cấp ({withAllowanceCount})
                </SelectItem>
                <SelectItem value="has_bonus_override" className="text-xs">
                  Có thưởng riêng ({withBonusOverrideCount})
                </SelectItem>
              </SelectContent>
            </Select>

            <div className="relative w-36 sm:w-44">
              <Search className="size-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Tìm nhân sự..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="h-7 pl-7 pr-6 text-xs bg-background"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={handleRefetchAll}
              disabled={isFetching}
              className="size-7 text-muted-foreground hover:text-foreground shrink-0"
              title="Làm mới"
            >
              <RefreshCw className={`size-3 ${isFetching ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        {/* Table Content */}
        <CardContent className="p-0">
          {filteredRows.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
              <Users className="size-8 text-muted-foreground/50" />
              <p className="text-sm font-medium text-foreground">Không tìm thấy nhân sự phù hợp</p>
              <p className="text-xs max-w-sm text-muted-foreground">
                {searchTerm.trim()
                  ? `Không có nhân sự nào khớp với từ khóa "${searchTerm}".`
                  : filterTab !== 'all'
                    ? 'Không có nhân sự nào khớp với bộ lọc chính sách hiện tại.'
                    : 'Chưa có dữ liệu nhân sự trong hệ thống.'}
              </p>
              {(searchTerm.trim() || filterTab !== 'all') && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchTerm('');
                    setFilterTab('all');
                  }}
                  className="text-xs mt-2"
                >
                  Xóa bộ lọc
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/40 font-medium text-muted-foreground">
                    <th className="py-2.5 px-4 min-w-[200px]">Nhân viên</th>
                    <th className="py-2.5 px-4 min-w-[180px] text-center">
                      <div className="flex items-center justify-center gap-1.5 text-purple-600 dark:text-purple-400">
                        <Award className="size-3.5" />
                        <span>Phụ cấp trách nhiệm</span>
                      </div>
                    </th>
                    <th className="py-2.5 px-4 min-w-[220px] text-center">
                      <div className="flex items-center justify-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                        <Sparkles className="size-3.5" />
                        <span>Thưởng chuyên cần</span>
                      </div>
                    </th>
                    <th className="py-2.5 px-4 w-24 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredRows.map((row) => {
                    const allowance = row.allowance;
                    const hasAllowance = row.hasAllowance;
                    const bonus = row.attendanceBonus;
                    const hasOverride = row.hasBonusOverride;
                    const isUserInactive = (row.user as any)?.status === 'inactive';

                    return (
                      <tr
                        key={row.user.id}
                        className="hover:bg-muted/30 transition-colors group"
                      >
                        {/* 1. Employee */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="size-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                              {row.user.fullName.charAt(0)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-semibold text-foreground truncate">
                                  {row.user.fullName}
                                </span>
                                {row.user.positionName && (
                                  <Badge variant="outline" size="xs" className="text-[10px] bg-primary/5 text-primary border-primary/20">
                                    {row.user.positionName}
                                  </Badge>
                                )}
                                {isUserInactive && (
                                  <Badge
                                    variant="outline"
                                    className="text-[9px] px-1 py-0 border-muted-foreground/30 text-muted-foreground"
                                  >
                                    Đã khóa
                                  </Badge>
                                )}
                              </div>
                              <span className="text-[11px] text-muted-foreground font-mono">
                                {row.user.username}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* 2. Phụ cấp trách nhiệm */}
                        <td className="py-3 px-4 text-center">
                          {hasAllowance && allowance ? (
                            <div className="flex flex-col items-center">
                              <span className="font-mono font-bold text-foreground text-xs">
                                {formatVndCurrency(allowance.amount)}
                              </span>
                              <div className="flex items-center justify-center gap-1 text-[10px] text-muted-foreground mt-0.5 font-mono">
                                <span>Từ {formatSalaryDate(allowance.effectiveDate)}</span>
                                {allowance.note && (
                                  <>
                                    <span>·</span>
                                    <span className="truncate max-w-[120px]" title={allowance.note}>
                                      {allowance.note}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          ) : row.allowanceEffective?.value != null ? (
                            <div className="flex flex-col items-center">
                              <span className="font-mono text-muted-foreground text-xs">
                                {formatVndCurrency(row.allowanceEffective.value)}
                              </span>
                              <span className="text-[9px] text-muted-foreground italic">
                                (theo chức vụ)
                              </span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground font-mono text-[11px]">—</span>
                          )}
                        </td>

                        {/* 3. Thưởng chuyên cần */}
                        <td className="py-3 px-4 text-center">
                          {hasOverride && bonus ? (
                            <div className="flex flex-col items-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <span
                                  className={`font-mono font-bold text-xs ${
                                    isZeroBonus(bonus.bonusAmount)
                                      ? 'text-amber-600 dark:text-amber-400'
                                      : 'text-emerald-600 dark:text-emerald-400'
                                  }`}
                                >
                                  {formatBonusAmount(bonus.bonusAmount)}
                                </span>
                                {isZeroBonus(bonus.bonusAmount) ? (
                                  <Badge
                                    variant="outline"
                                    className="text-[9px] py-0 px-1 text-amber-600 bg-amber-500/10 border-amber-500/25"
                                  >
                                    Không thưởng
                                  </Badge>
                                ) : (
                                  <Badge
                                    variant="outline"
                                    className="text-[9px] py-0 px-1 text-emerald-600 bg-emerald-500/10 border-emerald-500/25"
                                  >
                                    Mức riêng
                                  </Badge>
                                )}
                              </div>
                              <span className="text-[10px] text-muted-foreground font-mono mt-0.5">
                                Từ {formatSalaryDate(bonus.effectiveDate)}
                                {bonus.note && ` · ${bonus.note}`}
                              </span>
                            </div>
                          ) : (
                            <div className="flex justify-center">
                              <Badge
                                variant="outline"
                                className="text-[10px] font-normal py-0 px-1.5 text-muted-foreground bg-muted/20 border-border"
                              >
                                Ăn mức chung ({formatBonusAmount(currentGeneralBonus)})
                              </Badge>
                            </div>
                          )}
                        </td>

                        {/* 4. Thao tác */}
                        <td className="py-3 px-4 text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="size-7 text-muted-foreground hover:text-foreground"
                              >
                                <MoreHorizontal className="size-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52 text-xs">
                              {/* Phụ cấp group */}
                              <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground py-1">
                                Phụ cấp trách nhiệm
                              </DropdownMenuLabel>
                              {canManage && (
                                <DropdownMenuItem
                                  onClick={() => handleOpenCreateAllowance(row.user)}
                                  className="gap-2 cursor-pointer"
                                >
                                  <Plus className="size-3.5 text-purple-500" />
                                  <span>{hasAllowance ? 'Đổi mức phụ cấp...' : 'Đặt mức phụ cấp...'}</span>
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem
                                onClick={() => handleOpenAllowanceHistory(row.user)}
                                className="gap-2 cursor-pointer"
                              >
                                <History className="size-3.5 text-muted-foreground" />
                                <span>Lịch sử phụ cấp{row.historyCount !== undefined ? ` (${row.historyCount})` : ''}</span>
                              </DropdownMenuItem>

                              {hasAllowance && allowance && canManage && (
                                <DropdownMenuItem
                                  onClick={() => handleOpenDeleteAllowance(allowance, row.user)}
                                  className="gap-2 text-destructive focus:text-destructive cursor-pointer"
                                >
                                  <Undo2 className="size-3.5" />
                                  <span>Bỏ phụ cấp (về 0 ₫)</span>
                                </DropdownMenuItem>
                              )}

                              <DropdownMenuSeparator />

                              {/* Thưởng riêng group */}
                              <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-muted-foreground py-1">
                                Thưởng chuyên cần
                              </DropdownMenuLabel>
                              {canManage && (
                                <DropdownMenuItem
                                  onClick={() => handleOpenCreateBonus(row.user)}
                                  className="gap-2 cursor-pointer"
                                >
                                  <Sparkles className="size-3.5 text-emerald-500" />
                                  <span>{hasOverride ? 'Đổi mức thưởng riêng...' : 'Đặt mức thưởng riêng...'}</span>
                                </DropdownMenuItem>
                              )}

                              {hasOverride && bonus && canManage && (
                                <>
                                  <DropdownMenuItem
                                    onClick={() => handleOpenEditBonus(bonus)}
                                    className="gap-2 cursor-pointer"
                                  >
                                    <Pencil className="size-3.5 text-muted-foreground" />
                                    <span>Sửa lỗi gõ mức riêng</span>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => handleOpenDeleteBonus(bonus)}
                                    className="gap-2 text-destructive focus:text-destructive cursor-pointer"
                                  >
                                    <Undo2 className="size-3.5" />
                                    <span>Trả về mức chung</span>
                                  </DropdownMenuItem>
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>

        {/* Card Footer */}
        <div className="py-2.5 px-4 border-t border-border flex justify-between items-center text-xs text-muted-foreground bg-card flex-wrap gap-2">
          <div>
            Hiển thị <span className="font-semibold text-foreground">{filteredRows.length}</span> nhân sự
            <span className="text-muted-foreground ml-1.5">
              ({withAllowanceCount} người có phụ cấp · {withBonusOverrideCount} người có mức thưởng riêng)
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="inline-block size-1.5 rounded-full bg-emerald-500" />
            <span>Đối chiếu tự động khi tính bảng lương</span>
          </div>
        </div>
      </Card>

      {/* Allowance Modals */}
      <AllowanceFormDialog
        open={allowanceFormOpen}
        onOpenChange={setAllowanceFormOpen}
        mode={allowanceFormMode}
        editingItem={editingAllowance}
        targetUser={allowanceTargetUser}
      />

      <AllowanceDeleteDialog
        open={allowanceDeleteOpen}
        onOpenChange={setAllowanceDeleteOpen}
        item={deletingAllowance}
        user={deletingAllowanceUser}
        allHistory={deletingAllowanceHistory}
      />

      <SalaryHistoryDialog
        open={allowanceHistoryOpen}
        onOpenChange={setAllowanceHistoryOpen}
        user={allowanceHistoryUser}
        title="Lịch sử phụ cấp trách nhiệm"
        resource="allowances"
        canManage={canManage}
        onAddNewRate={(u) => handleOpenCreateAllowance(u)}
        onEditItem={(item, u) =>
          handleOpenEditAllowance(
            {
              id: item.id,
              amount: item.amount || '0',
              effectiveDate: item.effectiveDate,
              note: item.note,
              createdAt: item.createdAt,
              user: u,
            },
            u,
          )
        }
        onDeleteItem={(item, u, allHistory) => {
          const allowanceItem: AllowanceItem = {
            id: item.id,
            amount: item.amount || '0',
            effectiveDate: item.effectiveDate,
            note: item.note,
            createdAt: item.createdAt,
            user: u,
          };
          const typedHistory: AllowanceItem[] = allHistory.map((h) => ({
            id: h.id,
            amount: h.amount || '0',
            effectiveDate: h.effectiveDate,
            note: h.note,
            createdAt: h.createdAt,
            user: u,
          }));
          handleOpenDeleteAllowance(allowanceItem, u, typedHistory);
        }}
        renderValueBadge={(item: HistoryItem) => {
          const isZero = Number(item.amount) === 0;
          return isZero ? (
            <Badge variant="outline" className="text-[10px] text-muted-foreground bg-muted/40">
              0 ₫ (Ngừng phụ cấp)
            </Badge>
          ) : (
            <span className="font-mono font-bold text-xs text-foreground">
              {formatVndCurrency(item.amount)}
            </span>
          );
        }}
      />

      {/* Bonus Exception Modals */}
      <AttendanceBonusFormDialog
        open={bonusFormOpen}
        onOpenChange={setBonusFormOpen}
        mode={bonusFormMode}
        editingItem={editingBonus}
        targetUser={bonusTargetUser}
        currentGeneralBonus={currentGeneralBonus}
        suggestedPeriodStart={latestPeriod?.periodStart}
      />

      <AttendanceBonusDeleteDialog
        open={bonusDeleteOpen}
        onOpenChange={setBonusDeleteOpen}
        item={deletingBonus}
        currentGeneralBonus={currentGeneralBonus}
      />
    </TooltipProvider>
  );
}
