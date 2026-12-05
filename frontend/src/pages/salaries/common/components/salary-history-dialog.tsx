import { useMemo } from 'react';
import {
  AlertCircle,
  Calendar,
  History,
  Info,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useSalaryHistory, type SalaryHistoryResource } from '../../api';
import { Badge } from '@/components/ui/badge';
import { extractApiErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  formatSalaryDate,
  formatSalaryDateTime,
} from '../formatters';
import { SalaryUser } from '../types';

export interface HistoryItem {
  id: number;
  effectiveDate: string;
  note?: string | null;
  createdAt: string;
  createdBy?: { id: number; username: string; fullName: string } | null;
  // Specific fields based on type
  ratePerCa?: string;
  dayType?: 'weekday' | 'sunday';
  amount?: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: SalaryUser | null;
  title: string; // e.g. "Lịch sử lương cơ bản", "Lịch sử đơn giá ca", "Lịch sử phụ cấp"
  /** Which salary config this history belongs to (drives URL + cache key) */
  resource: SalaryHistoryResource;
  canManage: boolean;
  onAddNewRate: (user: SalaryUser) => void;
  onEditItem: (item: HistoryItem, user: SalaryUser) => void;
  onDeleteItem: (
    item: HistoryItem,
    user: SalaryUser,
    allItems: HistoryItem[],
  ) => void;
  renderValueBadge: (item: HistoryItem) => React.ReactNode;
}

export function SalaryHistoryDialog({
  open,
  onOpenChange,
  user,
  title,
  resource,
  canManage,
  onAddNewRate,
  onEditItem,
  onDeleteItem,
  renderValueBadge,
}: Props) {
  // Query historical records for this specific user
  const {
    data: historyData = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useSalaryHistory(resource, user?.id, { enabled: open });

  const rawList: HistoryItem[] = useMemo(() => {
    // Some endpoints wrap the list ({ items } / { data })
    const raw = historyData as unknown;
    if (Array.isArray(raw)) return raw as HistoryItem[];
    const wrapped = raw as { items?: HistoryItem[]; data?: HistoryItem[] };
    return wrapped?.items || wrapped?.data || [];
  }, [historyData]);

  // Sort descending: newest effectiveDate first
  const sortedHistory = useMemo(() => {
    return [...rawList].sort((a, b) => {
      return (b.effectiveDate || '').localeCompare(a.effectiveDate || '');
    });
  }, [rawList]);

  if (!user) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader className="pb-3 border-b border-border">
          <div className="flex items-center justify-between pr-6">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                {user.fullName.charAt(0)}
              </div>
              <div>
                <DialogTitle className="text-base font-semibold text-foreground">
                  {title} — {user.fullName}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Mã nhân viên:{' '}
                  <span className="font-mono font-medium">{user.username}</span>
                </DialogDescription>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void refetch()}
                disabled={isFetching}
                className="h-8 px-2.5 text-xs"
                title="Tải lại lịch sử"
              >
                <RefreshCw
                  className={`size-3.5 ${isFetching ? 'animate-spin text-primary' : ''}`}
                />
              </Button>

              {canManage && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    onOpenChange(false);
                    onAddNewRate(user);
                  }}
                  className="h-8 gap-1.5 text-xs font-medium"
                >
                  <Plus className="size-3.5" />
                  <span>Thêm mức mới</span>
                </Button>
              )}
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="flex-1 overflow-y-auto py-3 space-y-4">
          <div className="p-3 rounded-lg border border-border/80 bg-muted/30 text-xs text-muted-foreground flex items-start gap-2">
            <Info className="size-4 text-primary shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong>Nguyên tắc bảng lịch sử:</strong> Mỗi con số tương ứng với
              một mốc thời gian bắt đầu áp dụng. Mức đang áp dụng hiện tại được
              tính dựa trên ngày hiệu lực gần nhất so với mốc thời gian truy
              vấn.
            </div>
          </div>

          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-muted-foreground">
              <Loader2 className="size-6 animate-spin text-primary" />
              <p className="text-xs">Đang tải dòng thời gian lịch sử...</p>
            </div>
          ) : isError ? (
            <div className="py-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
              <div className="size-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
                <AlertCircle className="size-5" />
              </div>
              <p className="font-semibold text-foreground text-sm">
                Không thể tải lịch sử
              </p>
              <p className="text-xs text-muted-foreground max-w-sm">
                {extractApiErrorMessage(
                  error,
                  'Đã xảy ra lỗi khi tải dữ liệu lịch sử từ máy chủ.',
                )}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void refetch()}
                className="mt-2 text-xs gap-1.5"
              >
                <RefreshCw className="size-3.5" />
                <span>Thử lại</span>
              </Button>
            </div>
          ) : sortedHistory.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground flex flex-col items-center justify-center gap-2">
              <History className="size-8 text-muted-foreground/50" />
              <p className="font-medium text-foreground text-sm">
                Chưa có bản ghi lịch sử nào
              </p>
              <p className="text-xs max-w-sm">
                Nhân viên này chưa từng được cấu hình mức tham số nào trong hệ
                thống.
              </p>
            </div>
          ) : (
            <div className="relative pl-6 border-l-2 border-border/80 space-y-4 my-2">
              {sortedHistory.map((item, idx) => {
                const isLatest = idx === 0;

                return (
                  <div key={item.id} className="relative group">
                    {/* Timeline dot */}
                    <div
                      className={`absolute -left-[31px] top-1.5 size-3.5 rounded-full border-2 border-background transition-colors ${
                        isLatest
                          ? 'bg-primary ring-4 ring-primary/20'
                          : 'bg-muted-foreground/60'
                      }`}
                    />

                    {/* Timeline card */}
                    <div className="rounded-lg border border-border p-3.5 bg-card hover:border-primary/40 transition-colors shadow-2xs space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-bold text-xs text-foreground flex items-center gap-1">
                            <Calendar className="size-3.5 text-primary" />
                            Từ ngày: {formatSalaryDate(item.effectiveDate)}
                          </span>

                          {isLatest && (
                            <Badge
                              variant="outline"
                              className="text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                            >
                              Mới nhất
                            </Badge>
                          )}
                        </div>

                        {/* Value badge */}
                        <div className="flex items-center gap-2">
                          {renderValueBadge(item)}

                          {/* Action Dropdown */}
                          {canManage && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="size-7 text-muted-foreground hover:text-foreground"
                                >
                                  <MoreHorizontal className="size-3.5" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                align="end"
                                className="w-40 text-xs"
                              >
                                <DropdownMenuItem
                                  onClick={() => {
                                    onOpenChange(false);
                                    onEditItem(item, user);
                                  }}
                                  className="gap-2 cursor-pointer"
                                >
                                  <Pencil className="size-3.5 text-primary" />
                                  <span>Sửa lỗi nhập</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    onOpenChange(false);
                                    onDeleteItem(item, user, sortedHistory);
                                  }}
                                  className="gap-2 text-destructive focus:text-destructive cursor-pointer"
                                >
                                  <Trash2 className="size-3.5" />
                                  <span>Xóa mức này</span>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </div>

                      {/* Note */}
                      {item.note && (
                        <p className="text-xs text-foreground/80 italic bg-muted/40 p-2 rounded border border-border/50">
                          Ghi chú: {item.note}
                        </p>
                      )}

                      {/* Metadata */}
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/50">
                        <span>
                          Người tạo: {item.createdBy?.fullName || '—'}
                        </span>
                        <span className="font-mono">
                          Tạo lúc: {formatSalaryDateTime(item.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
