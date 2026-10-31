import { useMemo, useState } from 'react';
import {
  Card,
  CardContent,
} from '@/components/ui/card';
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
  Award,
  Calendar,
  Filter,
  History,
  Info,
  MinusCircle,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Link } from 'react-router';
import { useAllowancesCurrent } from '../../api';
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
import { AllowanceCurrentRow, AllowanceItem } from '../types';
import { AllowanceFormDialog } from './allowance-form-dialog';
import { AllowanceDeleteDialog } from './allowance-delete-dialog';

export function AllowanceTable() {
  const { can, isAdmin, hasRole } = useAuth();
  const canManage = can('allowances:manage') || hasRole('admin') || isAdmin;

  // Filters state
  const [asOf, setAsOf] = useState<string>(getTodayIsoDate());
  const [includeInactive, setIncludeInactive] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showAllUsers, setShowAllUsers] = useState<boolean>(false); // Default: only show users who have allowances

  // Modals state
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'stop' | 'edit'>('create');
  const [editingItem, setEditingItem] = useState<AllowanceItem | null>(null);
  const [targetUser, setTargetUser] = useState<SalaryUser | null>(null);
  const [formInitialDate, setFormInitialDate] = useState<string | undefined>(undefined);

  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState<AllowanceItem | null>(null);
  const [deletingUser, setDeletingUser] = useState<SalaryUser | null>(null);
  const [deletingUserHistory, setDeletingUserHistory] = useState<AllowanceItem[]>([]);

  // History modal state
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [historyUser, setHistoryUser] = useState<SalaryUser | null>(null);

  // Fetch current allowances
  const {
    data: rawData = [],
    isLoading: isQueryLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useAllowancesCurrent({ asOf, includeInactive });

  const isLoading = isQueryLoading;

  const dataList: AllowanceCurrentRow[] = useMemo(() => {
    if (Array.isArray(rawData)) return rawData;
    return (rawData as any)?.items || (rawData as any)?.data || [];
  }, [rawData]);

  // Filter and search
  const filteredData = useMemo(() => {
    let result = [...dataList];

    // Filter by has allowance (default is only showing people with allowance amount > 0)
    if (!showAllUsers) {
      result = result.filter(
        (row) => row.current !== null && Number(row.current.amount) > 0,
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
  }, [dataList, showAllUsers, searchTerm]);

  // Total active allowances count
  const activeAllowanceCount = useMemo(() => {
    return dataList.filter(
      (r) => r.current !== null && Number(r.current.amount) > 0,
    ).length;
  }, [dataList]);

  // Open Create Modal
  const handleOpenCreate = (user?: SalaryUser) => {
    setFormMode('create');
    setTargetUser(user || null);
    setEditingItem(null);
    setFormInitialDate(undefined);
    setFormModalOpen(true);
  };

  // Open Stop Allowance Modal ("Ngừng phụ cấp từ ngày...")
  const handleOpenStop = (user: SalaryUser) => {
    setFormMode('stop');
    setTargetUser(user);
    setEditingItem(null);
    setFormInitialDate(undefined);
    setFormModalOpen(true);
  };

  // Open Edit Modal ("Sửa lỗi nhập")
  const handleOpenEdit = (item: AllowanceItem, user: SalaryUser) => {
    setFormMode('edit');
    setEditingItem(item);
    setTargetUser(user);
    setFormModalOpen(true);
  };

  // Open Delete Modal
  const handleOpenDelete = (item: AllowanceItem, user: SalaryUser, allHistory?: AllowanceItem[]) => {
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
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          isFetching={isFetching}
          onRefresh={() => void refetch()}
          onAddNew={canManage ? () => handleOpenCreate() : undefined}
          addNewLabel="Thêm mức mới từ ngày..."
          searchPlaceholder="Tìm theo tên hoặc mã nhân viên..."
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
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          isFetching={isFetching}
          onRefresh={() => void refetch()}
          onAddNew={canManage ? () => handleOpenCreate() : undefined}
          addNewLabel="Thêm mức mới từ ngày..."
          searchPlaceholder="Tìm theo tên hoặc mã nhân viên..."
        />
        <Card className="border border-destructive/20 bg-destructive/5">
          <CardContent className="p-12 text-center flex flex-col items-center justify-center gap-3">
            <div className="size-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
              <AlertCircle className="size-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-foreground">
                Không thể tải dữ liệu phụ cấp trách nhiệm
              </h3>
              <p className="text-xs text-muted-foreground max-w-md">
                {(error as any)?.response?.data?.message ||
                  (error as any)?.message ||
                  'Đã xảy ra lỗi khi kết nối tới máy chủ. Vui lòng thử lại.'}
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
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          isFetching={isFetching}
          onRefresh={() => void refetch()}
          onAddNew={canManage ? () => handleOpenCreate() : undefined}
          addNewLabel="Thêm phụ cấp"
          searchPlaceholder="Tìm theo tên hoặc mã nhân viên..."
        />
        <Card className="border border-border">
          <CardContent className="p-12 text-center flex flex-col items-center justify-center gap-3">
            <Users className="size-10 text-muted-foreground/40" />
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-foreground">
                Chưa có nhân viên nào trong hệ thống
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm">
                Hệ thống chưa có dữ liệu nhân sự để cấu hình phụ cấp trách nhiệm.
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
        <div className="p-4 border-b border-border flex items-center justify-between gap-3 bg-card flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="size-7 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold text-xs shrink-0">
              4
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  Phụ cấp trách nhiệm
                </h3>
                <Badge variant="outline" className="text-[10px] py-0 px-1 font-mono text-muted-foreground">
                  {filteredData.length < rawData.length ? `${filteredData.length}/${rawData.length}` : `${filteredData.length}`} nhân sự
                </Badge>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="size-3.5 text-muted-foreground hover:text-foreground cursor-pointer" />
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-xs max-w-xs">
                    Mức phụ cấp trách nhiệm được hưởng nếu số lần vi phạm trong kỳ không vượt maxErrorsForAllowance đã cấu hình tại Kỳ tính lương.
                  </TooltipContent>
                </Tooltip>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Định mức phụ cấp theo nhân sự đối chiếu với chỉ tiêu vi phạm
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
              <span>Thêm phụ cấp</span>
            </Button>
          )}
        </div>

        {/* Compact Integrated Filter Strip */}
        <div className="px-4 py-2 bg-muted/20 border-b border-border flex items-center justify-between gap-2.5 flex-wrap">
          {/* Left: Date & Inactive Toggle */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Calendar className="size-3 text-purple-500" />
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
                id="allowanceInactive"
                checked={includeInactive}
                onCheckedChange={setIncludeInactive}
                className="scale-75"
              />
              <Label
                htmlFor="allowanceInactive"
                className="text-[11px] text-muted-foreground cursor-pointer select-none"
              >
                Hiện đã nghỉ
              </Label>
            </div>
          </div>

          {/* Right: Search, Filter toggle & Refresh */}
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant={showAllUsers ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setShowAllUsers((prev) => !prev)}
              className="h-7 px-2 text-[11px] gap-1 shrink-0"
            >
              <Filter className="size-3" />
              <span>{showAllUsers ? 'Tất cả' : 'Có phụ cấp'}</span>
            </Button>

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

        {/* Table Content */}
        <CardContent className="p-0">
          {filteredData.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-3">
              <Award className="size-10 text-muted-foreground/40" />
              <div className="space-y-1">
                <p className="text-base font-semibold text-foreground">
                  Chưa ai được phân bổ phụ cấp trách nhiệm
                </p>
                <p className="text-xs text-muted-foreground max-w-md mx-auto leading-relaxed">
                  {searchTerm.trim()
                    ? `Không tìm thấy nhân sự nào khớp với từ khóa "${searchTerm}".`
                    : 'Phụ cấp chỉ đặt cho một số vị trí. Nếu công ty chưa có khoản này thì không cần làm gì.'}
                </p>
              </div>

              <div className="flex items-center gap-2 pt-2 flex-wrap justify-center">
                {canManage && (
                  <Button
                    size="sm"
                    onClick={() => handleOpenCreate()}
                    className="text-xs gap-1.5 font-medium"
                  >
                    <Plus className="size-3.5" />
                    <span>Thêm mức mới từ ngày…</span>
                  </Button>
                )}
                {!showAllUsers && !searchTerm.trim() && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowAllUsers(true)}
                    className="text-xs gap-1.5"
                  >
                    <Filter className="size-3.5" />
                    <span>Hiện tất cả ({rawData.length} nhân sự)</span>
                  </Button>
                )}
                {searchTerm.trim() && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSearchTerm('')}
                    className="text-xs"
                  >
                    Xóa tìm kiếm
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-border bg-muted/40 font-medium text-muted-foreground">
                    <th className="py-2.5 px-4 w-60">Nhân viên</th>
                    <th className="py-2.5 px-4 w-44">Mức phụ cấp</th>
                    <th className="py-2.5 px-4 w-40">Từ ngày hiệu lực</th>
                    <th className="py-2.5 px-4">Ghi chú</th>
                    <th className="py-2.5 px-4 w-36">Người đặt</th>
                    <th className="py-2.5 px-4 w-28 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredData.map((row) => {
                    const current = row.current;
                    const isUserInactive = (row.user as any)?.status === 'inactive';
                    const hasAllowance = current !== null && Number(current.amount) > 0;
                    const isZeroAllowance = current !== null && Number(current.amount) === 0;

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
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-foreground truncate">
                                  {row.user.fullName}
                                </span>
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

                        {/* 2. Amount */}
                        <td className="py-3 px-4">
                          {hasAllowance ? (
                            <span className="font-mono font-bold text-foreground text-xs">
                              {formatVndCurrency(current.amount)}
                            </span>
                          ) : isZeroAllowance ? (
                            <Badge
                              variant="outline"
                              className="text-[10px] text-muted-foreground border-border bg-muted/30"
                            >
                              0 ₫ (Đã ngừng)
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground font-mono font-normal">
                              —
                            </span>
                          )}
                        </td>

                        {/* 3. Effective Date */}
                        <td className="py-3 px-4 text-muted-foreground">
                          {current ? (
                            <span className="font-mono text-xs text-foreground font-medium flex items-center gap-1">
                              <Calendar className="size-3 text-muted-foreground" />
                              {formatSalaryDate(current.effectiveDate)}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>

                        {/* 4. Note */}
                        <td className="py-3 px-4 text-muted-foreground">
                          {current?.note ? (
                            <span className="truncate block max-w-xs text-[11px]" title={current.note}>
                              {current.note}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/50">—</span>
                          )}
                        </td>

                        {/* 5. Created By */}
                        <td className="py-3 px-4 text-muted-foreground">
                          {current?.createdBy?.fullName ? (
                            <span className="truncate block max-w-[130px] text-[11px]">
                              {current.createdBy.fullName}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>

                        {/* 6. Actions */}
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
                            <DropdownMenuContent align="end" className="w-52 text-xs">
                              <DropdownMenuItem
                                onClick={() => handleOpenHistory(row.user)}
                                className="gap-2 cursor-pointer"
                              >
                                <History className="size-3.5 text-primary" />
                                <span>Xem lịch sử phụ cấp</span>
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

                                  {hasAllowance && (
                                    <DropdownMenuItem
                                      onClick={() => handleOpenStop(row.user)}
                                      className="gap-2 cursor-pointer text-destructive focus:text-destructive"
                                    >
                                      <MinusCircle className="size-3.5" />
                                      <span>Ngừng phụ cấp từ ngày...</span>
                                    </DropdownMenuItem>
                                  )}

                                  {current && (
                                    <DropdownMenuItem
                                      onClick={() => handleOpenEdit(current, row.user)}
                                      className="gap-2 cursor-pointer"
                                    >
                                      <Pencil className="size-3.5 text-amber-500" />
                                      <span>Sửa lỗi nhập</span>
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
            <span className="text-muted-foreground ml-1">({activeAllowanceCount} đang hưởng)</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="inline-block size-1.5 rounded-full bg-purple-500" />
            <span>Đối chiếu chỉ tiêu vi phạm khi chốt lương</span>
          </div>
        </div>
      </Card>

      {/* Modal: Form (Create / Stop / Edit) */}
      <AllowanceFormDialog
        open={formModalOpen}
        onOpenChange={setFormModalOpen}
        mode={formMode}
        editingItem={editingItem}
        targetUser={targetUser}
        initialEffectiveDate={formInitialDate}
      />

      {/* Modal: Delete */}
      <AllowanceDeleteDialog
        open={deleteModalOpen}
        onOpenChange={setDeleteModalOpen}
        item={deletingItem}
        user={deletingUser}
        allHistory={deletingUserHistory}
        onOpenAddModalWithDate={(suggestedDate) => {
          setFormMode('create');
          setTargetUser(deletingUser);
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
        title="Lịch sử phụ cấp trách nhiệm"
        resource="allowances"
        canManage={canManage}
        onAddNewRate={(u) => handleOpenCreate(u)}
        onEditItem={(item, u) =>
          handleOpenEdit(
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
          handleOpenDelete(allowanceItem, u, typedHistory);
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
    </div>
  );
}
