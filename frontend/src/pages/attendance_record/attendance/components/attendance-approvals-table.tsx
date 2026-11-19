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
  MapPin,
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
import { AttendanceMap } from './attendance-map';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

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

  // Filters & Batch options
  const [outsideOnly, setOutsideOnly] = useState(false);
  const [includeOutsideInBatch, setIncludeOutsideInBatch] = useState(false);

  // Map dialog state
  const [mapLocationTarget, setMapLocationTarget] = useState<{
    latitude: number;
    longitude: number;
    accuracy?: number | null;
    shiftName: string;
    userName: string;
  } | null>(null);

  // Query Backend (GET /attendance/pending)
  const {
    data: pendingList = [] as PendingApprovalItem[],
    isLoading,
    isFetching,
    refetch,
  } = usePendingApprovals({ outsideOnly: outsideOnly ? true : undefined });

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
    triggerKey: { pendingList, outsideOnly },
    options: {
      initialDelay: 500,
      subsequentDelay: 350,
    },
  });

  // Filter list by search query and outsideOnly
  const filteredList = useMemo(() => {
    let list = pendingList;
    if (outsideOnly) {
      list = list.filter((item) => Boolean(item.checkIn?.outsideOfficeArea));
    }
    if (!search.trim()) return list;
    const q = search.trim().toLowerCase();
    return list.filter(
      (item) =>
        item.user.fullName.toLowerCase().includes(q) ||
        (item.user.username && item.user.username.toLowerCase().includes(q)) ||
        item.shift.shiftName.toLowerCase().includes(q) ||
        item.shift.shiftCode.toLowerCase().includes(q) ||
        item.date.includes(q),
    );
  }, [pendingList, search, outsideOnly]);

  // Single Approve
  const handleApprove = async (item: PendingApprovalItem) => {
    const entryId = item.entryId ?? item.shift.entryId ?? item.shift.shiftId!;
    setProcessingId(entryId);
    try {
      await approveMutation.mutateAsync({
        attendanceId: item.attendanceId,
        entryId,
      });
      toast.success(`Đã duyệt ca "${item.shift.shiftName}" của ${item.user.fullName}.`);
    } catch (err: any) {
      const code = err?.response?.data?.code;
      if (code === 'CANNOT_REVIEW_OWN') {
        toast.error('Không thể tự duyệt ca của mình.');
      } else {
        toast.error(err?.response?.data?.message || 'Có lỗi xảy ra khi duyệt ca.');
      }
    } finally {
      setProcessingId(null);
    }
  };

  // Batch Approve All
  const isBatchApproving = approveBatchMutation.isPending;
  const handleApproveAll = async () => {
    if (filteredList.length === 0 || isBatchApproving) return;

    // Filter items: skip own shifts, and skip outside shifts unless user ticked includeOutsideInBatch
    const eligibleItems = filteredList.filter((item) => {
      if (currentUser?.id && item.user.id === currentUser.id) return false;
      if (item.checkIn?.outsideOfficeArea && !includeOutsideInBatch) return false;
      return true;
    });

    if (eligibleItems.length === 0) {
      toast.warning(
        'Không có ca nào thỏa điều kiện duyệt hàng loạt (các ca của bạn hoặc ca ngoài văn phòng bị bỏ qua).',
      );
      return;
    }

    const { successCount, total } = await approveBatchMutation.mutateAsync(eligibleItems);
    toast.success(`Đã duyệt thành công ${successCount}/${total} ca làm việc.`);
  };

  if (showInitialSkeleton) {
    return <AttendanceApprovalsSkeleton />;
  }

  return (
    <Card className="border border-border shadow-xs overflow-hidden">
      {/* Header Toolbar */}
      <div className="p-4 sm:p-5 border-b border-border flex flex-col gap-3.5 bg-card w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
          <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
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
                    <span>Duyệt tất cả đang lọc</span>
                  </>
                )}
              </Button>
            )}
          </div>
        </div>

        {/* Filter & Batch options */}
        <div className="flex items-center justify-between flex-wrap gap-3 pt-1 text-xs text-muted-foreground">
          <div className="flex items-center gap-4 flex-wrap">
            {/* Quick filter: Chỉ ca ngoài văn phòng */}
            <label className="flex items-center gap-1.5 cursor-pointer select-none hover:text-foreground">
              <input
                type="checkbox"
                checked={outsideOnly}
                onChange={(e) => setOutsideOnly(e.target.checked)}
                className="rounded border-border text-primary focus:ring-primary size-3.5"
              />
              <span className="font-medium text-amber-700 dark:text-amber-400">
                Chỉ ca ngoài văn phòng
              </span>
            </label>

            {/* Checkbox: Gồm cả ca ngoài văn phòng trong Duyệt tất cả */}
            <label className="flex items-center gap-1.5 cursor-pointer select-none hover:text-foreground">
              <input
                type="checkbox"
                checked={includeOutsideInBatch}
                onChange={(e) => setIncludeOutsideInBatch(e.target.checked)}
                className="rounded border-border text-primary focus:ring-primary size-3.5"
              />
              <span>Duyệt tất cả: gồm cả ca ngoài văn phòng</span>
            </label>
          </div>

          <span className="text-[11px]">
            Đang lọc: <strong>{filteredList.length}</strong> ca
          </span>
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
                <th className="py-2.5 px-4 min-w-[180px] border-e border-border">
                  Nhân viên
                </th>
                <th className="py-2.5 px-4 min-w-[150px] border-e border-border">
                  Ca làm việc
                </th>
                <th className="py-2.5 px-4 min-w-[130px] border-e border-border">
                  Khung giờ
                </th>
                <th className="py-2.5 px-4 min-w-[110px] border-e border-border">
                  Giờ vào
                </th>
                <th className="py-2.5 px-4 min-w-[160px] border-e border-border">
                  Vị trí vào ca
                </th>
                <th className="py-2.5 px-4 min-w-[120px] border-e border-border">
                  Hình thức
                </th>
                <th className="py-2.5 px-4 min-w-[160px] text-center">
                  Quyết định duyệt
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center text-muted-foreground">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <ShieldCheck className="size-8 text-emerald-500/50" />
                      <span className="text-sm font-medium">
                        {search || outsideOnly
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
                filteredList.map((item) => {
                  const entryId = item.entryId ?? item.shift.entryId ?? item.shift.shiftId!;
                  const isProcessing = processingId === entryId;
                  const isOwnShift = Boolean(currentUser?.id && item.user.id === currentUser.id);
                  const isOutside = Boolean(item.checkIn?.outsideOfficeArea);

                  return (
                    <tr key={`${item.attendanceId}-${entryId}`} className="hover:bg-muted/30">
                      {/* Ngày làm việc */}
                      <td className="py-3 px-4 border-e border-border font-mono">
                        <div className="flex flex-col">
                          <span className="font-semibold text-foreground">{item.date}</span>
                          <span className="text-[10px] text-muted-foreground">
                            {item.dayType === 'sunday' ? 'Chủ nhật' : 'Ngày thường'}
                          </span>
                        </div>
                      </td>

                      {/* Nhân viên */}
                      <td className="py-3 px-4 border-e border-border">
                        <div className="flex items-center gap-2.5">
                          <div className="size-7 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                            {item.user.fullName.charAt(0) || (item.user.username ? item.user.username.charAt(0) : 'U')}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-semibold text-foreground truncate">
                              {item.user.fullName}
                            </span>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              {item.user.positionName ? (
                                <span className="text-primary font-sans font-medium">{item.user.positionName} · </span>
                              ) : null}
                              {item.user.employeeCode ? `${item.user.employeeCode}` : item.user.username ? `@${item.user.username}` : ''}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Ca làm việc */}
                      <td className="py-3 px-4 border-e border-border">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-foreground">
                            {item.shift.shiftName}
                          </span>
                          <Badge variant="outline" size="xs" className="font-mono text-[9px]">
                            {item.shift.shiftCode}
                          </Badge>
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

                      {/* Vị trí vào ca */}
                      <td className="py-3 px-4 border-e border-border">
                        {item.checkIn ? (
                          <div className="flex flex-col gap-1 text-[11px]">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {isOutside && (
                                <Badge
                                  variant="outline"
                                  size="xs"
                                  className="text-[10px] bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/40"
                                >
                                  Ngoài VP
                                </Badge>
                              )}
                              {item.checkIn.distanceM !== null && item.checkIn.distanceM !== undefined && (
                                <span className="text-muted-foreground font-mono">
                                  ~{item.checkIn.distanceM}m
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-5 px-1.5 text-[10px] text-primary gap-1"
                                onClick={() =>
                                  setMapLocationTarget({
                                    latitude: item.checkIn!.latitude,
                                    longitude: item.checkIn!.longitude,
                                    accuracy: item.checkIn!.accuracyM,
                                    shiftName: item.shift.shiftName,
                                    userName: item.user.fullName,
                                  })
                                }
                              >
                                <MapPin className="size-2.5" />
                                <span>Xem bản đồ</span>
                              </Button>
                            </div>

                            {item.checkIn.note && (
                              <span
                                className="text-[10px] italic text-muted-foreground truncate max-w-[150px]"
                                title={item.checkIn.note}
                              >
                                "{item.checkIn.note}"
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-[11px]">—</span>
                        )}
                      </td>

                      {/* Hình thức */}
                      <td className="py-3 px-4 border-e border-border">
                        {item.shift.source === 'self' || item.source === 'self' ? (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <User className="size-3 text-primary" />
                            <span>Tự chấm</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <ShieldCheck className="size-3 text-amber-500" />
                            <span>Quản lý ghi</span>
                          </span>
                        )}
                      </td>

                      {/* Thao tác Duyệt / Từ chối */}
                      <td className="py-3 px-4">
                        {isOwnShift ? (
                          <div className="flex items-center justify-center">
                            <Badge
                              variant="secondary"
                              size="xs"
                              className="text-[10px] bg-muted text-muted-foreground"
                            >
                              Không thể tự duyệt ca mình
                            </Badge>
                          </div>
                        ) : (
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
                                  entryId,
                                  shiftId: item.shift.shiftId ?? undefined,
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
                        )}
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

      {/* Map Location Viewer Dialog */}
      <Dialog
        open={Boolean(mapLocationTarget)}
        onOpenChange={(o) => {
          if (!o) setMapLocationTarget(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-semibold flex items-center gap-1.5">
              <MapPin className="size-4 text-primary" />
              <span>Vị trí vào ca: {mapLocationTarget?.shiftName} ({mapLocationTarget?.userName})</span>
            </DialogTitle>
          </DialogHeader>
          <div className="py-2">
            {mapLocationTarget && (
              <AttendanceMap
                userLocation={{
                  latitude: mapLocationTarget.latitude,
                  longitude: mapLocationTarget.longitude,
                  accuracy: mapLocationTarget.accuracy ?? undefined,
                }}
                className="h-64 w-full rounded-lg border border-border"
              />
            )}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setMapLocationTarget(null)}
            >
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
