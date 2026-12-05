import { useMemo, useState } from 'react';
import {
  Card,
  CardContent,
} from '@/components/ui/card';
import { extractApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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
  ChevronDown,
  ChevronUp,
  History,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Undo2,
  Users,
} from 'lucide-react';
import { useAuth } from '@/auth/context/auth-context';
import { useAttendanceBonuses } from '../../api';
import { useAttendancePeriods } from '@/pages/attendance_record/attendance_periods/api';
import { formatSalaryDate } from '../../common/formatters';
import {
  AttendanceBonusItem,
  formatBonusAmount,
  isZeroBonus,
  UserBonusGroup,
} from '../types';
import { AttendanceBonusTableSkeleton } from './attendance-bonus-table-skeleton';
import { AttendanceBonusFormDialog } from './attendance-bonus-form-dialog';
import { AttendanceBonusDeleteDialog } from './attendance-bonus-delete-dialog';

export function AttendanceBonusTable() {
  const { can } = useAuth();
  const canManage = can('salary.config.manage');

  // Search filter
  const [searchTerm, setSearchTerm] = useState('');

  // Expanded employee history state
  const [expandedUserIds, setExpandedUserIds] = useState<Set<number>>(new Set());

  // Dialogs state
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'new_rate' | 'edit'>('create');
  const [editingItem, setEditingItem] = useState<AttendanceBonusItem | null>(null);
  const [targetUser, setTargetUser] = useState<any | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState<AttendanceBonusItem | null>(null);

  // 1. Fetch current general bonus from attendance periods for context
  const currentYear = new Date().getFullYear();
  const { data: periods = [] } = useAttendancePeriods(currentYear, {
    staleTime: 5 * 60 * 1000,
  });

  const latestPeriod = useMemo(() => {
    if (!periods || periods.length === 0) return null;
    return periods[0];
  }, [periods]);

  const currentGeneralBonus = latestPeriod?.bonusAmount || '500000.00';

  // 2. Fetch attendance bonus exceptions list (NO query params besides optional userId)
  const {
    data: rawData = [],
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useAttendanceBonuses();

  const items: AttendanceBonusItem[] = useMemo(() => {
    if (Array.isArray(rawData)) return rawData;
    return (rawData as any)?.items || (rawData as any)?.data || [];
  }, [rawData]);

  // Group items by user and sort by effectiveDate desc
  const userGroups: UserBonusGroup[] = useMemo(() => {
    const groupMap = new Map<number, AttendanceBonusItem[]>();

    items.forEach((item) => {
      const uId = item.user.id;
      if (!groupMap.has(uId)) {
        groupMap.set(uId, []);
      }
      groupMap.get(uId)!.push(item);
    });

    const groups: UserBonusGroup[] = [];

    groupMap.forEach((userItems, userId) => {
      // Sort newest effectiveDate first
      userItems.sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate));

      const activeItem = userItems[0];
      const historyItems = userItems.slice(1);

      groups.push({
        userId,
        user: activeItem.user,
        activeItem,
        historyItems,
        allCount: userItems.length,
      });
    });

    // Sort groups alphabetically by user fullName
    groups.sort((a, b) => a.user.fullName.localeCompare(b.user.fullName, 'vi'));

    return groups;
  }, [items]);

  // Filtered by search term
  const filteredGroups = useMemo(() => {
    if (!searchTerm.trim()) return userGroups;
    const term = searchTerm.toLowerCase().trim();
    return userGroups.filter((g) => {
      const nameMatch = g.user.fullName.toLowerCase().includes(term);
      const userMatch = g.user.username.toLowerCase().includes(term);
      const noteMatch = g.activeItem.note?.toLowerCase().includes(term);
      return nameMatch || userMatch || noteMatch;
    });
  }, [userGroups, searchTerm]);

  // Toggle user history expanded
  const toggleExpand = (userId: number) => {
    setExpandedUserIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) {
        next.delete(userId);
      } else {
        next.add(userId);
      }
      return next;
    });
  };

  // Open Form Handlers
  const handleOpenCreate = () => {
    setFormMode('create');
    setEditingItem(null);
    setTargetUser(null);
    setFormOpen(true);
  };

  const handleOpenNewRate = (user: any) => {
    setFormMode('new_rate');
    setEditingItem(null);
    setTargetUser(user);
    setFormOpen(true);
  };

  const handleOpenEdit = (item: AttendanceBonusItem) => {
    setFormMode('edit');
    setEditingItem(item);
    setTargetUser(item.user);
    setFormOpen(true);
  };

  const handleOpenDelete = (item: AttendanceBonusItem) => {
    setDeletingItem(item);
    setDeleteOpen(true);
  };

  // Four explicit states handling:
  // 1. Loading
  if (isLoading) {
    return <AttendanceBonusTableSkeleton />;
  }

  // 2. Error
  if (isError) {
    return (
      <Card className="border border-destructive/20 bg-destructive/5">
        <CardContent className="flex flex-col items-center justify-center p-10 text-center">
          <div className="size-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-3">
            <AlertCircle className="size-6" />
          </div>
          <h3 className="text-base font-semibold text-foreground mb-1">
            Không thể tải danh sách mức thưởng riêng
          </h3>
          <p className="text-xs text-muted-foreground max-w-md mb-4">
            {extractApiErrorMessage(
              error,
              'Đã xảy ra lỗi khi kết nối tới máy chủ. Vui lòng kiểm tra lại đường truyền và thử lại.',
            )}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="gap-2"
          >
            <RefreshCw className="size-3.5" />
            <span>Thử lại</span>
          </Button>
        </CardContent>
      </Card>
    );
  }

  // 3. Genuine Empty State (Educational guidance, neutral tone, compact layout)
  if (items.length === 0) {
    return (
      <Card className="border border-border shadow-xs overflow-hidden">
        {/* Unified Card Header */}
        <div className="p-4 border-b border-border flex items-center justify-between gap-3 bg-card flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="size-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">
              3
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  Ngoại lệ thưởng chuyên cần riêng
                </h3>
                <Badge variant="outline" className="text-[10px] py-0 px-1 font-mono text-muted-foreground">
                  0 ngoại lệ
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Mức riêng ghi đè mức chung của kỳ ({formatBonusAmount(currentGeneralBonus)})
              </p>
            </div>
          </div>

          {canManage && (
            <Button
              size="sm"
              onClick={handleOpenCreate}
              className="h-8 px-3 gap-1.5 text-xs font-medium shrink-0"
            >
              <Plus className="size-3.5" />
              <span>+ Thêm ngoại lệ</span>
            </Button>
          )}
        </div>

        <CardContent className="flex flex-col items-center justify-center p-7 text-center max-w-sm mx-auto">
          <div className="size-10 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-2.5">
            <Users className="size-5" />
          </div>
          <h4 className="text-xs font-semibold text-foreground mb-1">
            Chưa có nhân sự nào hưởng mức thưởng riêng
          </h4>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Toàn bộ nhân viên công ty đang áp dụng <strong>mức thưởng chung</strong> ({formatBonusAmount(currentGeneralBonus)}). Chỉ thêm ngoại lệ cho người hưởng mức khác hoặc không được thưởng.
          </p>
        </CardContent>

        <AttendanceBonusFormDialog
          open={formOpen}
          onOpenChange={setFormOpen}
          mode={formMode}
          editingItem={editingItem}
          targetUser={targetUser}
          currentGeneralBonus={currentGeneralBonus}
          suggestedPeriodStart={latestPeriod?.periodStart}
        />
      </Card>
    );
  }

  // 4. Data State
  return (
    <div className="w-full">
      <Card className="border border-border shadow-xs overflow-hidden">
      {/* Unified Card Header */}
      <div className="p-4 border-b border-border flex items-center justify-between gap-3 bg-card flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="size-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">
            3
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold text-foreground">
                Ngoại lệ thưởng chuyên cần riêng
              </h3>
              <Badge variant="outline" className="text-[10px] py-0 px-1 font-mono text-muted-foreground">
                {userGroups.length} nhân sự
              </Badge>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Mức riêng ghi đè mức chung của kỳ ({formatBonusAmount(currentGeneralBonus)})
            </p>
          </div>
        </div>

        {canManage && (
          <Button
            size="sm"
            onClick={handleOpenCreate}
            className="h-8 px-3 gap-1.5 text-xs font-medium shrink-0"
          >
            <Plus className="size-3.5" />
            <span>+ Thêm ngoại lệ</span>
          </Button>
        )}
      </div>

      {/* Filter strip */}
      <div className="px-4 py-2 bg-muted/20 border-b border-border flex items-center justify-between gap-2.5 flex-wrap">
        <span className="text-[11px] text-muted-foreground">
          Ghi đè khi chốt bảng lương
        </span>

        <div className="flex items-center gap-1.5">
          <div className="relative w-36 sm:w-44">
            <Search className="size-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <Input
              type="text"
              placeholder="Tìm nhân sự, ghi chú..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-7 pl-7 pr-2 text-xs bg-background"
            />
          </div>

          <Button
            variant="outline"
            size="icon"
            onClick={() => refetch()}
            disabled={isFetching}
            className="size-7 text-muted-foreground hover:text-foreground"
            title="Làm mới"
          >
            <RefreshCw className={`size-3 ${isFetching ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

        {/* Content list */}
        <CardContent className="p-0">
          {filteredGroups.length === 0 ? (
            <div className="p-8 text-center text-xs text-muted-foreground">
              Không tìm thấy nhân sự nào khớp với từ khóa &ldquo;{searchTerm}&rdquo;.
            </div>
          ) : (
            <div className="divide-y divide-border/60">
              {filteredGroups.map((group) => {
                const isExpanded = expandedUserIds.has(group.userId);
                const active = group.activeItem;
                const isZero = isZeroBonus(active.bonusAmount);

                return (
                  <div
                    key={group.userId}
                    className="p-4 sm:p-5 hover:bg-muted/15 transition-colors space-y-3"
                  >
                    {/* Main Employee Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      {/* Employee Info */}
                      <div className="flex items-start sm:items-center gap-3">
                        <div className="size-10 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-sm shrink-0 border border-primary/20">
                          {group.user.fullName.charAt(0)}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-foreground">
                              {group.user.fullName}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              @{group.user.username}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mt-0.5">
                            <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                              <Calendar className="size-3 text-muted-foreground/70" />
                              Hiệu lực từ: {formatSalaryDate(active.effectiveDate)}
                            </span>
                            {active.note && (
                              <>
                                <span>·</span>
                                <span className="italic max-w-sm truncate" title={active.note}>
                                  &ldquo;{active.note}&rdquo;
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Applied Bonus Amount & Actions */}
                      <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 pl-13 sm:pl-0">
                        {/* Amount */}
                        <div className="flex flex-col items-start sm:items-end">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`font-mono text-base font-semibold ${
                                isZero ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'
                              }`}
                            >
                              {formatBonusAmount(active.bonusAmount)}
                            </span>
                            {isZero ? (
                              <Badge
                                variant="outline"
                                className="text-[10px] text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/25"
                              >
                                Không thưởng
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25"
                              >
                                Mức riêng
                              </Badge>
                            )}
                          </div>
                          <span className="text-[10px] text-muted-foreground">
                            Đang áp dụng
                          </span>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-1.5">
                          {/* Primary button: Thêm mức mới (cho kỳ sau) */}
                          {canManage && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenNewRate(group.user)}
                              className="h-8 gap-1 text-xs"
                              title="Thêm mức mới cho kỳ tiếp theo"
                            >
                              <Plus className="size-3" />
                              <span className="hidden sm:inline">Thêm mức mới</span>
                            </Button>
                          )}

                          {/* Secondary Dropdown Menu (Sửa lỗi gõ, Bỏ mức riêng) */}
                          {canManage && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                                >
                                  <MoreHorizontal className="size-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-48 text-xs">
                                <DropdownMenuItem
                                  onClick={() => handleOpenEdit(active)}
                                  className="gap-2 cursor-pointer"
                                >
                                  <Pencil className="size-3.5 text-muted-foreground" />
                                  <span>Sửa lỗi gõ dòng này</span>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => handleOpenDelete(active)}
                                  className="gap-2 text-destructive focus:text-destructive cursor-pointer"
                                >
                                  <Undo2 className="size-3.5" />
                                  <span>Bỏ mức riêng</span>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}

                          {/* Expand History Button (if more than 1 record) */}
                          {group.historyItems.length > 0 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleExpand(group.userId)}
                              className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground gap-1"
                              title="Xem lịch sử các mức thưởng trước"
                            >
                              <History className="size-3.5" />
                              <span className="text-[11px] font-mono">
                                +{group.historyItems.length}
                              </span>
                              {isExpanded ? (
                                <ChevronUp className="size-3" />
                              ) : (
                                <ChevronDown className="size-3" />
                              )}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Historical Records (Collapsible) */}
                    {isExpanded && group.historyItems.length > 0 && (
                      <div className="pl-13 pt-1 space-y-1.5 border-t border-border/40">
                        <div className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5 pt-2">
                          <History className="size-3" />
                          <span>Lịch sử các mức thưởng trước đây:</span>
                        </div>
                        <div className="bg-muted/30 rounded-md border border-border/50 divide-y divide-border/40">
                          {group.historyItems.map((hist) => {
                            const isHistZero = isZeroBonus(hist.bonusAmount);
                            return (
                              <div
                                key={hist.id}
                                className="p-2.5 flex items-center justify-between text-xs"
                              >
                                <div className="space-y-0.5">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono font-medium text-foreground">
                                      {formatBonusAmount(hist.bonusAmount)}
                                    </span>
                                    {isHistZero && (
                                      <Badge
                                        variant="outline"
                                        className="text-[9px] py-0 px-1 text-amber-600 bg-amber-500/10 border-amber-500/20"
                                      >
                                        Không thưởng
                                      </Badge>
                                    )}
                                    <span className="text-[11px] text-muted-foreground font-mono">
                                      (Từ {formatSalaryDate(hist.effectiveDate)})
                                    </span>
                                  </div>
                                  {hist.note && (
                                    <p className="text-[11px] text-muted-foreground italic">
                                      Ghi chú: {hist.note}
                                    </p>
                                  )}
                                </div>

                                {canManage && (
                                  <div className="flex items-center gap-1">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleOpenEdit(hist)}
                                      className="h-6 px-1.5 text-[11px] text-muted-foreground hover:text-foreground"
                                      title="Sửa lỗi gõ dòng lịch sử này"
                                    >
                                      <Pencil className="size-3" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => handleOpenDelete(hist)}
                                      className="h-6 px-1.5 text-[11px] text-destructive hover:text-destructive hover:bg-destructive/10"
                                      title="Bỏ dòng này"
                                    >
                                      <Undo2 className="size-3" />
                                    </Button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Form Dialog */}
      <AttendanceBonusFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        mode={formMode}
        editingItem={editingItem}
        targetUser={targetUser}
        currentGeneralBonus={currentGeneralBonus}
        suggestedPeriodStart={latestPeriod?.periodStart}
      />

      {/* Delete Dialog */}
      <AttendanceBonusDeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        item={deletingItem}
        currentGeneralBonus={currentGeneralBonus}
      />
    </div>
  );
}
