import { useMemo, useState } from 'react';
import {
  Card,
  CardContent,
} from '@/components/ui/card';
import { extractApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertCircle,
  Calendar,
  Coins,
  Filter,
  History,
  Info,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sun,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Link } from 'react-router';
import { useShiftRatesCurrent } from '../../api';
import { useAuth } from '@/auth/context/auth-context';
import { SalaryUser } from '../../common/types';
import {
  formatSalaryDate,
  formatVndCurrency,
  getTodayIsoDate,
} from '../../common/formatters';
import { AsOfToolbar } from '../../common/components/as-of-toolbar';
import { ConfigTableSkeleton } from '../../common/components/config-table-skeleton';
import {
  HistoryItem,
  SalaryHistoryDialog,
} from '../../common/components/salary-history-dialog';
import { ShiftRateCurrentRow, ShiftRateItem } from '../types';
import { ShiftRateFormDialog } from './shift-rate-form-dialog';
import { ShiftRateDeleteDialog } from './shift-rate-delete-dialog';

export function ShiftRateTable() {
  const { can } = useAuth();
  const canManage = can('salary.config.manage');

  // Filters state
  const [asOf, setAsOf] = useState<string>(getTodayIsoDate());
  const [includeInactive, setIncludeInactive] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [onlyMissingRates, setOnlyMissingRates] = useState<boolean>(false);

  // Modals state
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingItem, setEditingItem] = useState<ShiftRateItem | null>(null);
  const [targetUser, setTargetUser] = useState<SalaryUser | null>(null);
  const [targetDayType, setTargetDayType] = useState<'weekday' | 'sunday' | undefined>(undefined);
  const [formInitialDate, setFormInitialDate] = useState<string | undefined>(undefined);

  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState<ShiftRateItem | null>(null);
  const [deletingUser, setDeletingUser] = useState<SalaryUser | null>(null);
  const [deletingUserHistory, setDeletingUserHistory] = useState<ShiftRateItem[]>([]);

  // History modal state
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [historyUser, setHistoryUser] = useState<SalaryUser | null>(null);

  // Fetch current shift rates
  const {
    data: rawData = [],
    isLoading: isQueryLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useShiftRatesCurrent({ asOf, includeInactive });

  const isLoading = isQueryLoading;

  const dataList: ShiftRateCurrentRow[] = useMemo(() => {
    if (Array.isArray(rawData)) return rawData;
    return (rawData as any)?.items || (rawData as any)?.data || [];
  }, [rawData]);

  // Filter and search
  const filteredData = useMemo(() => {
    let result = [...dataList];

    if (onlyMissingRates) {
      result = result.filter(
        (row) => row.weekday === null || row.sunday === null,
      );
    }

    if (searchTerm.trim()) {
      const lower = searchTerm.toLowerCase().trim();
      result = result.filter(
        (row) =>
          row.user.fullName.toLowerCase().includes(lower) ||
          row.user.username.toLowerCase().includes(lower) ||
          (row.user.employeeCode &&
            row.user.employeeCode.toLowerCase().includes(lower)),
      );
    }

    return result;
  }, [dataList, onlyMissingRates, searchTerm]);

  // States logic
  const chuaKhoiTao = useMemo(() => {
    if (dataList.length === 0) return false;
    return dataList.every((r) => r.weekday === null && r.sunday === null);
  }, [dataList]);

  // Count missing rates
  const missingCount = useMemo(() => {
    return dataList.filter((r) => r.weekday === null || r.sunday === null).length;
  }, [dataList]);

  const thieuSot = !chuaKhoiTao && missingCount > 0;

  // Open Create Modal
  const handleOpenCreate = (user?: SalaryUser, dayType?: 'weekday' | 'sunday') => {
    setFormMode('create');
    setTargetUser(user || null);
    setTargetDayType(dayType);
    setEditingItem(null);
    setFormInitialDate(undefined);
    setFormModalOpen(true);
  };

  // Open Edit Modal ("Sửa lỗi nhập")
  const handleOpenEdit = (item: ShiftRateItem, user: SalaryUser) => {
    setFormMode('edit');
    setEditingItem(item);
    setTargetUser(user);
    setTargetDayType(item.dayType);
    setFormModalOpen(true);
  };

  // Open Delete Modal
  const handleOpenDelete = (item: ShiftRateItem, user: SalaryUser, allHistory?: ShiftRateItem[]) => {
    setDeletingItem(item);
    setDeletingUser(user);
    setDeletingUserHistory(allHistory || []);
    setDeleteModalOpen(true);
  };

  // Open History Modal
  const handleOpenHistory = (user: SalaryUser) => {
    setHistoryUser(user);
    setHistoryModalOpen(true);
  };

  // 1. Loading state
  if (isLoading) {
    return (
      <div className="space-y-4">
        <AsOfToolbar
          asOf={asOf}
          onAsOfChange={setAsOf}
          includeInactive={includeInactive}
          onIncludeInactiveChange={setIncludeInactive}
          search={searchTerm}
          onSearchChange={setSearchTerm}
          isRefreshing={isFetching}
          onRefresh={() => void refetch()}
          onAddNew={() => handleOpenCreate()}
          canManage={canManage}
          addNewButtonText="Thêm mức mới từ ngày..."
        />
        <Card className="border border-border">
          <CardContent className="p-0">
            <ConfigTableSkeleton columnsCount={5} rowsCount={8} onlyTable />
          </CardContent>
        </Card>
      </div>
    );
  }

  // 1.5. Error state
  if (isError) {
    return (
      <div className="space-y-4">
        <AsOfToolbar
          asOf={asOf}
          onAsOfChange={setAsOf}
          includeInactive={includeInactive}
          onIncludeInactiveChange={setIncludeInactive}
          search={searchTerm}
          onSearchChange={setSearchTerm}
          isRefreshing={isFetching}
          onRefresh={() => void refetch()}
          onAddNew={() => handleOpenCreate()}
          canManage={canManage}
          addNewButtonText="Thêm mức mới từ ngày..."
        />
        <Card className="border border-destructive/20 bg-destructive/5">
          <CardContent className="p-12 text-center flex flex-col items-center justify-center gap-3">
            <div className="size-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
              <AlertCircle className="size-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-foreground">
                Không thể tải dữ liệu đơn giá ca
              </h3>
              <p className="text-xs text-muted-foreground max-w-md">
                {extractApiErrorMessage(
                  error,
                  'Đã xảy ra lỗi khi kết nối tới máy chủ. Vui lòng thử lại.',
                )}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void refetch()}
              className="text-xs gap-1.5 mt-2"
            >
              <RefreshCw className="size-3.5" />
              <span>Thử lại</span>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // 2. State 2: Không có nhân viên nào trong hệ thống
  if (dataList.length === 0) {
    return (
      <div className="space-y-4">
        <AsOfToolbar
          asOf={asOf}
          onAsOfChange={setAsOf}
          includeInactive={includeInactive}
          onIncludeInactiveChange={setIncludeInactive}
          search={searchTerm}
          onSearchChange={setSearchTerm}
          isRefreshing={isFetching}
          onRefresh={() => void refetch()}
          onAddNew={() => handleOpenCreate()}
          canManage={canManage}
          addNewButtonText="Thêm đơn giá"
        />
        <Card className="border border-border">
          <CardContent className="p-12 text-center flex flex-col items-center justify-center gap-3">
            <Users className="size-10 text-muted-foreground/40" />
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-foreground">
                Chưa có nhân viên nào trong hệ thống
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm">
                Bạn cần thêm nhân sự vào hệ thống trước khi có thể cấu hình đơn giá ca.
              </p>
            </div>
            <Button asChild size="sm" className="text-xs gap-1.5 mt-2">
              <Link to="/users">
                <UserPlus className="size-3.5" />
                <span>Quản lý nhân sự</span>
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // 3. Main render
  const today = getTodayIsoDate();
  const isViewingPast = Boolean(asOf && asOf !== today);

  return (
    <div className="w-full">
      <Card className="border border-border shadow-xs overflow-hidden">
        {/* Unified Card Header */}
        <div className="p-4 border-b border-border flex items-center justify-between gap-3 bg-card min-h-[72px]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-7 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold text-xs shrink-0">
              1
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-foreground truncate">
                  Đơn giá ca làm việc
                </h3>
                <Badge variant="outline" className="text-[10px] py-0 px-1 font-mono text-muted-foreground shrink-0">
                  {filteredData.length} nhân sự
                </Badge>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="size-3.5 text-muted-foreground hover:text-foreground cursor-pointer shrink-0" />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-xs max-w-xs">
                    Đơn giá tính cho từng CA làm việc (không phải ngày công). Cột Ngày thường và Chủ nhật đối chiếu song song.
                  </TooltipContent>
                </Tooltip>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                Đơn giá ca ngày thường và chủ nhật theo từng nhân viên
              </p>
            </div>
          </div>

          {canManage && (
            <Button
              size="sm"
              onClick={() => handleOpenCreate()}
              className="h-8 px-3 gap-1.5 text-xs font-medium shrink-0"
            >
              <Plus className="size-3.5" />
              <span>Thêm đơn giá</span>
            </Button>
          )}
        </div>

        {/* Compact Integrated Filter Strip */}
        <div className="px-4 py-2 bg-muted/20 border-b border-border flex items-center justify-between gap-2.5 min-h-[46px]">
          {/* Left: Date & Inactive Toggle */}
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Calendar className="size-3 text-amber-500" />
              <span className="font-medium text-[11px]">Mốc:</span>
              <DatePicker
                value={asOf}
                onChange={(v) => v && setAsOf(v)}
                variant="sm"
                className="w-32 text-xs bg-background"
              />
            </div>

            <div className="flex items-center gap-1.5 pl-2 border-l border-border/70">
              <Switch
                id="shiftRateInactive"
                checked={includeInactive}
                onCheckedChange={setIncludeInactive}
                className="scale-75"
              />
              <Label
                htmlFor="shiftRateInactive"
                className="text-[11px] text-muted-foreground cursor-pointer select-none"
              >
                Hiện đã nghỉ
              </Label>
            </div>
          </div>

          {/* Right: Search, Filter toggle & Refresh */}
          <div className="flex items-center gap-1.5">
            {thieuSot && (
              <Button
                type="button"
                variant={onlyMissingRates ? 'destructive' : 'outline'}
                size="sm"
                onClick={() => setOnlyMissingRates((prev) => !prev)}
                className={`h-7 px-2 text-[11px] gap-1 shrink-0 ${
                  onlyMissingRates
                    ? 'bg-destructive text-destructive-foreground'
                    : 'border-destructive/30 text-destructive hover:bg-destructive/10'
                }`}
              >
                <Filter className="size-3" />
                <span>{onlyMissingRates ? 'Hiện tất cả' : `Thiếu (${missingCount})`}</span>
              </Button>
            )}

            <div className="relative w-36 sm:w-44">
              <Search className="size-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Tìm nhân viên..."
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
              onClick={() => void refetch()}
              disabled={isFetching}
              className="size-7 text-muted-foreground hover:text-foreground"
              title="Làm mới"
            >
              <RefreshCw className={`size-3 ${isFetching ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        {/* Warning if viewing past date */}
        {isViewingPast && (
          <div className="px-4 py-1.5 bg-amber-500/10 border-b border-amber-500/20 text-amber-900 dark:text-amber-200 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <History className="size-3.5 text-amber-600 shrink-0" />
              <span>Đang xem tại ngày <strong>{formatSalaryDate(asOf)}</strong></span>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setAsOf(today)}
              className="h-5 px-1.5 text-[11px] text-amber-900 dark:text-amber-200 hover:bg-amber-500/20"
            >
              Về hôm nay
            </Button>
          </div>
        )}

        {/* Warning if unconfigured rates */}
        {chuaKhoiTao && (
          <div className="px-4 py-2 bg-primary/5 border-b border-primary/20 text-xs text-foreground flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Coins className="size-3.5 text-primary shrink-0" />
              <span>Chưa ai được đặt đơn giá ca. Mọi ca chấm công sẽ tính 0 ₫ cho tới khi có đơn giá.</span>
            </div>
            {canManage && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleOpenCreate()}
                className="h-6 px-2 text-xs text-primary font-medium hover:bg-primary/10"
              >
                + Đặt mức đầu tiên
              </Button>
            )}
          </div>
        )}

        {/* Table Content */}
        <CardContent className="p-0">
          {filteredData.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
              <Users className="size-8 text-muted-foreground/50" />
              <p className="text-sm font-medium text-foreground">Không tìm thấy nhân sự phù hợp</p>
              <p className="text-xs max-w-sm text-muted-foreground">
                {searchTerm.trim()
                  ? `Không có nhân sự nào khớp với từ khóa "${searchTerm}".`
                  : onlyMissingRates
                    ? 'Tất cả nhân sự trong hệ thống đều đã được cấu hình đủ đơn giá ca.'
                    : 'Không có dữ liệu nhân sự phù hợp bộ lọc hiện tại.'}
              </p>
              {(searchTerm.trim() || onlyMissingRates) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchTerm('');
                    setOnlyMissingRates(false);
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
                    <th className="py-2.5 px-4 w-52">Nhân viên</th>
                    <th className="py-2.5 px-4 w-36 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <Coins className="size-3.5 text-primary" />
                        <span>Ngày thường</span>
                      </div>
                    </th>
                    <th className="py-2.5 px-4 w-36 text-center">
                      <div className="flex items-center justify-center gap-1.5 text-amber-600 dark:text-amber-400">
                        <Sun className="size-3.5" />
                        <span>Chủ nhật</span>
                      </div>
                    </th>
                    <th className="py-2.5 px-4 w-40">Hiệu lực</th>
                    <th className="py-2.5 px-4 w-24 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredData.map((row) => {
                    const weekday = row.weekday;
                    const sunday = row.sunday;
                    const isUserInactive = (row.user as any)?.status === 'inactive';

                    return (
                      <tr
                        key={row.user.id}
                        className="hover:bg-muted/30 transition-colors group cursor-pointer"
                        onClick={() => handleOpenHistory(row.user)}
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

                        {/* 2. Weekday Rate */}
                        <td className="py-3 px-4 text-center">
                          {weekday ? (
                            <div className="flex flex-col items-center">
                              <span className="font-mono font-bold text-foreground text-xs">
                                {formatVndCurrency(typeof weekday === 'object' ? weekday.ratePerCa : weekday)}/ca
                              </span>
                              {typeof weekday === 'object' && weekday.note && (
                                <span className="text-[10px] text-muted-foreground truncate max-w-[150px]" title={weekday.note}>
                                  {weekday.note}
                                </span>
                              )}
                            </div>
                          ) : row.effective?.weekday != null ? (
                            <div className="flex flex-col items-center">
                              <span className="font-mono text-muted-foreground text-xs">
                                {formatVndCurrency(row.effective.weekday)}/ca
                              </span>
                              <span className="text-[9px] text-muted-foreground italic">
                                (theo chức vụ)
                              </span>
                            </div>
                          ) : (
                            <Badge
                              variant="destructive"
                              className="text-[10px] font-semibold bg-destructive/15 text-destructive border-destructive/30"
                            >
                              ⚠ Chưa đặt
                            </Badge>
                          )}
                        </td>

                        {/* 3. Sunday Rate */}
                        <td className="py-3 px-4 text-center">
                          {sunday ? (
                            <div className="flex flex-col items-center">
                              <span className="font-mono font-bold text-amber-600 dark:text-amber-400 text-xs">
                                {formatVndCurrency(typeof sunday === 'object' ? sunday.ratePerCa : sunday)}/ca
                              </span>
                              {typeof sunday === 'object' && sunday.note && (
                                <span className="text-[10px] text-muted-foreground truncate max-w-[150px]" title={sunday.note}>
                                  {sunday.note}
                                </span>
                              )}
                            </div>
                          ) : row.effective?.sunday != null ? (
                            <div className="flex flex-col items-center">
                              <span className="font-mono text-muted-foreground text-xs">
                                {formatVndCurrency(row.effective.sunday)}/ca
                              </span>
                              <span className="text-[9px] text-muted-foreground italic">
                                (theo chức vụ)
                              </span>
                            </div>
                          ) : (
                            <Badge
                              variant="destructive"
                              className="text-[10px] font-semibold bg-destructive/15 text-destructive border-destructive/30"
                            >
                              ⚠ Chưa đặt
                            </Badge>
                          )}
                        </td>

                        {/* 4. Effective Date */}
                        <td className="py-3 px-4 text-muted-foreground">
                          {weekday && sunday && weekday.effectiveDate === sunday.effectiveDate ? (
                            <span className="font-mono text-xs text-foreground font-medium flex items-center gap-1">
                              <Calendar className="size-3 text-muted-foreground" />
                              {formatSalaryDate(weekday.effectiveDate)}
                            </span>
                          ) : (
                            <div className="space-y-0.5 text-[11px] font-mono">
                              {weekday && (
                                <div className="text-muted-foreground">
                                  Thường: <span className="text-foreground font-medium">{formatSalaryDate(weekday.effectiveDate)}</span>
                                </div>
                              )}
                              {sunday && (
                                <div className="text-muted-foreground">
                                  CN: <span className="text-amber-600 dark:text-amber-400 font-medium">{formatSalaryDate(sunday.effectiveDate)}</span>
                                </div>
                              )}
                              {!weekday && !sunday && '—'}
                            </div>
                          )}
                        </td>

                        {/* 5. Actions */}
                        <td
                          className="py-3 px-4 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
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
                            <DropdownMenuContent align="end" className="w-48 text-xs">
                              <DropdownMenuItem
                                onClick={() => handleOpenHistory(row.user)}
                                className="gap-2 cursor-pointer"
                              >
                                <History className="size-3.5 text-primary" />
                                <span>Xem lịch sử áp dụng</span>
                              </DropdownMenuItem>

                              {canManage && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => handleOpenCreate(row.user)}
                                    className="gap-2 cursor-pointer font-medium"
                                  >
                                    <Plus className="size-3.5 text-primary" />
                                    <span>Thêm mức mới từ ngày...</span>
                                  </DropdownMenuItem>

                                  {weekday && (
                                    <DropdownMenuItem
                                      onClick={() => handleOpenEdit(weekday, row.user)}
                                      className="gap-2 cursor-pointer"
                                    >
                                      <Pencil className="size-3.5 text-amber-500" />
                                      <span>Sửa lỗi nhập (Ngày thường)</span>
                                    </DropdownMenuItem>
                                  )}

                                  {sunday && (
                                    <DropdownMenuItem
                                      onClick={() => handleOpenEdit(sunday, row.user)}
                                      className="gap-2 cursor-pointer"
                                    >
                                      <Pencil className="size-3.5 text-amber-500" />
                                      <span>Sửa lỗi nhập (Chủ nhật)</span>
                                    </DropdownMenuItem>
                                  )}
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
        <div className="py-2.5 px-4 border-t border-border flex justify-between items-center text-xs text-muted-foreground bg-card">
          <div>
            Hiển thị <span className="font-semibold text-foreground">{filteredData.length}</span> nhân sự
          </div>
          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="inline-block size-1.5 rounded-full bg-emerald-500" />
            <span>Tự động áp dụng khi tính ca</span>
          </div>
        </div>
      </Card>

      {/* Modal: Form (Create / Edit) */}
      <ShiftRateFormDialog
        open={formModalOpen}
        onOpenChange={setFormModalOpen}
        mode={formMode}
        editingItem={editingItem}
        targetUser={targetUser}
        defaultDayType={targetDayType}
        initialEffectiveDate={formInitialDate}
      />

      {/* Modal: Delete */}
      <ShiftRateDeleteDialog
        open={deleteModalOpen}
        onOpenChange={setDeleteModalOpen}
        item={deletingItem}
        user={deletingUser}
        allHistoryForType={deletingUserHistory}
        onOpenAddModalWithDate={(suggestedDate) => {
          setFormMode('create');
          setTargetUser(deletingUser);
          setTargetDayType(deletingItem?.dayType);
          setEditingItem(null);
          setFormInitialDate(suggestedDate);
          setFormModalOpen(true);
        }}
      />

      {/* Modal: History */}
      <SalaryHistoryDialog
        open={historyModalOpen}
        onOpenChange={setHistoryModalOpen}
        user={historyUser}
        title="Lịch sử đơn giá ca"
        resource="shiftRates"
        canManage={canManage}
        onAddNewRate={(u) => handleOpenCreate(u)}
        onEditItem={(item, u) =>
          handleOpenEdit(
            {
              id: item.id,
              ratePerCa: item.ratePerCa || '0',
              dayType: (item.dayType as any) || 'weekday',
              effectiveDate: item.effectiveDate,
              note: item.note,
              createdAt: item.createdAt,
              user: u,
            },
            u,
          )
        }
        onDeleteItem={(item, u, allHistory) => {
          const shiftItem: ShiftRateItem = {
            id: item.id,
            ratePerCa: item.ratePerCa || '0',
            dayType: (item.dayType as any) || 'weekday',
            effectiveDate: item.effectiveDate,
            note: item.note,
            createdAt: item.createdAt,
            user: u,
          };
          const typedHistory: ShiftRateItem[] = allHistory.map((h) => ({
            id: h.id,
            ratePerCa: h.ratePerCa || '0',
            dayType: (h.dayType as any) || 'weekday',
            effectiveDate: h.effectiveDate,
            note: h.note,
            createdAt: h.createdAt,
            user: u,
          }));
          handleOpenDelete(shiftItem, u, typedHistory);
        }}
        renderValueBadge={(item: HistoryItem) => {
          const isSunday = item.dayType === 'sunday';
          return (
            <div className="flex items-center gap-1.5">
              <Badge
                variant="outline"
                className={`text-[10px] font-semibold ${
                  isSunday
                    ? 'border-amber-500/40 text-amber-600 dark:text-amber-400 bg-amber-500/10'
                    : 'border-blue-500/40 text-blue-600 dark:text-blue-400 bg-blue-500/10'
                }`}
              >
                {isSunday ? 'Chủ nhật' : 'Ngày thường'}
              </Badge>
              <span className="font-mono font-bold text-xs text-foreground">
                {formatVndCurrency(item.ratePerCa)}/ca
              </span>
            </div>
          );
        }}
      />
    </div>
  );
}
