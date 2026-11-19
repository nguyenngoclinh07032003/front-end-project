import { useState, useMemo, useEffect } from 'react';
import { toast } from 'sonner';
import { Card, CardFooter, CardTable } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/auth/context/auth-context';
import { useMinDelay } from '@/hooks/use-min-delay';
import { useApproveShift, useApproveShiftsBatch, usePendingApprovals } from '../api';

import { PendingApprovalItem, formatCheckedInTime } from '../types';
import { AttendanceApprovalsSkeleton } from './attendance-approvals-skeleton';
import { AttendanceRejectDialog } from './attendance-reject-dialog';

interface AttendanceApprovalsTableProps {
  isActive?: boolean;
}

export function AttendanceApprovalsTable({ isActive }: AttendanceApprovalsTableProps = {}) {
  const { user: currentUser } = useAuth();
  const approveMutation = useApproveShift();
  const approveBatchMutation = useApproveShiftsBatch();

  const [search, setSearch] = useState('');
  const [rejectTarget, setRejectTarget] = useState<any | null>(null);
  const [processingId, setProcessingId] = useState<number | null>(null);

  // Query Backend (GET /attendance/pending)
  const {
    data: pendingList = [] as PendingApprovalItem[],
    isLoading,
    isFetching,
    refetch,
  } = usePendingApprovals();

  // Auto-refresh when tab becomes active
  useEffect(() => {
    if (isActive) {
      void refetch();
    }
  }, [isActive, refetch]);

  const { showInitialSkeleton, isTableLoading } = useMinDelay({
    isLoading,
    isFetching,
    hasData: pendingList.length > 0,
    triggerKey: pendingList,
    options: {
      initialDelay: 500,
      subsequentDelay: 350,
    },
  });

  // Filter list by search query
  const filteredList = useMemo(() => {
    if (!search.trim()) return pendingList;
    const q = search.trim().toLowerCase();
    return pendingList.filter(
      (item: any) =>
        item.user.fullName.toLowerCase().includes(q) ||
        item.user.username.toLowerCase().includes(q) ||
        item.shift.shiftName.toLowerCase().includes(q) ||
        item.shift.shiftCode.toLowerCase().includes(q) ||
        item.date.includes(q),
    );
  }, [pendingList, search]);

  // Single Approve
  const handleApprove = async (item: PendingApprovalItem) => {
    setProcessingId(item.shift.shiftId);
    try {
      await approveMutation.mutateAsync({
        attendanceId: item.attendanceId,
        shiftId: item.shift.shiftId,
      });
      toast.success(`Đã duyệt ca "${item.shift.shiftName}" của ${item.user.fullName}.`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Có lỗi xảy ra khi duyệt ca.');
    } finally {
      setProcessingId(null);
    }
  };

  // Batch Approve All
  const isBatchApproving = approveBatchMutation.isPending;
  const handleApproveAll = async () => {
    if (filteredList.length === 0 || isBatchApproving) return;

    const { successCount, total } = await approveBatchMutation.mutateAsync(filteredList);
    toast.success(`Đã duyệt thành công ${successCount}/${total} ca làm việc.`);
  };

  if (showInitialSkeleton) {
    return <AttendanceApprovalsSkeleton />;
  }

  return (
    <Card className="border border-border shadow-xs overflow-hidden">
      {/* Header Toolbar */}
      <div className="p-4 sm:p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card w-full">
        {/* Search Input */}
        <div className="relative w-full sm:w-80">
          <Search className="size-3.5 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Tìm theo nhân viên, mã ca, ngày..."
            className="ps-8 h-9 text-xs bg-background w-full"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              onClick={() => setSearch('')}
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          <Button
            variant="outline"
            size="sm"
            className="h-9 text-xs gap-1.5"
            onClick={() => refetch()}
            disabled={isTableLoading}
          >
            <RefreshCw className={`size-3.5 ${isTableLoading ? 'animate-spin' : ''}`} />
            <span>Tải lại</span>
          </Button>

          {filteredList.length > 0 && (
            <Button
              variant="primary"
              size="sm"
              className="h-9 text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
              onClick={handleApproveAll}
              disabled={isBatchApproving}
            >
              {isBatchApproving ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Đang duyệt...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-3.5" />
                  <span>Duyệt tất cả ({filteredList.length})</span>
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      {/* Table */}
      <CardTable>
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted font-bold text-foreground text-xs uppercase tracking-wider select-none">
                <th className="py-2.5 px-4 min-w-[110px] border-e border-border">
                  Ngày làm việc
                </th>
                <th className="py-2.5 px-4 min-w-[190px] border-e border-border">
                  Nhân viên
                </th>
                <th className="py-2.5 px-4 min-w-[160px] border-e border-border">
                  Ca làm việc
                </th>
                <th className="py-2.5 px-4 min-w-[150px] border-e border-border">
                  Khung giờ
                </th>
                <th className="py-2.5 px-4 min-w-[120px] border-e border-border">
                  Giờ vào thực tế
                </th>
                <th className="py-2.5 px-4 min-w-[130px] border-e border-border">
                  Hình thức
                </th>
                <th className="py-2.5 px-4 min-w-[170px] text-center">
                  Quyết định duyệt
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-14 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <ShieldCheck className="size-8 text-emerald-500/50" />
                      <span className="text-sm font-medium">
                        {search
                          ? 'Không tìm thấy ca chờ duyệt phù hợp với bộ lọc.'
                          : 'Hiện không có ca làm việc nào đang chờ duyệt!'}
                      </span>
                      <p className="text-xs text-muted-foreground/80 max-w-sm">
                        Tất cả các ca chấm công đã được xử lý xong. Khi có nhân viên chấm công mới, danh sách sẽ hiển thị tại đây.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredList.map((item: any) => {
                  const isProcessing = processingId === item.shift.shiftId;
                  const isSelfApproval =
                    item.shift.recordedBy?.id &&
                    currentUser?.id &&
                    item.shift.recordedBy.id === currentUser.id;

                  return (
                    <tr key={`${item.attendanceId}-${item.shift.shiftId}`} className="hover:bg-muted/30">
                      {/* Ngày làm việc */}
                      <td className="py-3 px-4 border-e border-border font-mono">
                        <div className="flex flex-col">
                          <span className="font-semibold text-foreground">{item.date}</span>
                          <span className="text-[10px] text-muted-foreground">
                            {item.dayType === 'sunday' ? 'Chủ nhật' : 'Ngày trong tuần'}
                          </span>
                        </div>
                      </td>

                      {/* Nhân viên */}
                      <td className="py-3 px-4 border-e border-border">
                        <div className="flex items-center gap-2.5">
                          <div className="size-7 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                            {item.user.fullName.charAt(0) || item.user.username.charAt(0)}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-semibold text-foreground truncate">
                              {item.user.fullName}
                            </span>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              {item.user.employeeCode ? `${item.user.employeeCode} · ` : ''}@
                              {item.user.username}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Ca làm việc */}
                      <td className="py-3 px-4 border-e border-border">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-foreground">
                            {item.shift.shiftName}
                          </span>
                          <Badge variant="outline" size="xs" className="font-mono text-[9px]">
                            {item.shift.shiftCode}
                          </Badge>
                          {isSelfApproval && (
                            <Badge
                              variant="secondary"
                              size="xs"
                              className="text-[9px] bg-muted text-muted-foreground"
                              title="Bạn đang duyệt ca do chính mình chấm/nhập"
                            >
                              Tự duyệt
                            </Badge>
                          )}
                        </div>
                      </td>

                      {/* Khung giờ quy định */}
                      <td className="py-3 px-4 border-e border-border font-mono text-muted-foreground">
                        {item.shift.startTime} → {item.shift.endTime}
                      </td>

                      {/* Giờ vào thực tế */}
                      <td className="py-3 px-4 border-e border-border font-mono font-medium text-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="size-3 text-muted-foreground/60" />
                          {formatCheckedInTime(item.shift.checkedInAt)}
                        </span>
                      </td>

                      {/* Hình thức */}
                      <td className="py-3 px-4 border-e border-border">
                        {item.shift.source === 'self' ? (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <User className="size-3 text-primary" />
                            <span>Tự chấm công</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <ShieldCheck className="size-3 text-amber-500" />
                            <span>Quản lý nhập</span>
                          </span>
                        )}
                      </td>

                      {/* Thao tác Duyệt / Từ chối */}
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-2">
                          <Button
                            variant="primary"
                            size="sm"
                            className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                            onClick={() => handleApprove(item)}
                            disabled={isProcessing}
                          >
                            {isProcessing ? (
                              <Loader2 className="size-3 animate-spin" />
                            ) : (
                              <CheckCircle2 className="size-3.5" />
                            )}
                            <span>Duyệt</span>
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs gap-1 border-destructive/40 text-destructive hover:bg-destructive/10"
                            onClick={() =>
                              setRejectTarget({
                                attendanceId: item.attendanceId,
                                shiftId: item.shift.shiftId,
                                shiftName: item.shift.shiftName,
                                shiftCode: item.shift.shiftCode,
                                employeeName: item.user.fullName,
                                date: item.date,
                              })
                            }
                            disabled={isProcessing}
                          >
                            <XCircle className="size-3.5" />
                            <span>Từ chối</span>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </CardTable>

      {/* Footer */}
      <CardFooter className="py-3 px-5 border-t border-border flex justify-between items-center text-xs text-muted-foreground">
        <span>
          Tổng số: <strong className="text-foreground">{filteredList.length}</strong> ca chờ duyệt
        </span>
        <span className="text-[11px]">
          Tối đa 500 bản ghi chờ duyệt gần nhất
        </span>
      </CardFooter>

      {/* Reject Dialog */}
      <AttendanceRejectDialog
        target={rejectTarget}
        open={Boolean(rejectTarget)}
        onOpenChange={(op) => !op && setRejectTarget(null)}
        onSuccess={() => setRejectTarget(null)}
      />
    </Card>
  );
}
