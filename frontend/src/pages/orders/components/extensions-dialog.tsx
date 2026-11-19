import { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  HelpCircle,
  Hourglass,
  Loader2,
  RefreshCw,
  User,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  useExtensionDecisionMutation,
  useExtensionsList,
} from '../api/extensions.queries';
import type { ExtensionItem, ExtensionStatus } from '../types/extension.types';

interface ExtensionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenOrderDetail?: (orderId: number) => void;
}

export function ExtensionsDialog({
  open,
  onOpenChange,
  onOpenOrderDetail,
}: ExtensionsDialogProps) {
  const [statusTab, setStatusTab] = useState<ExtensionStatus>('PENDING');
  const [page, setPage] = useState(1);

  // Decision Modal state
  const [decisionItem, setDecisionItem] = useState<ExtensionItem | null>(null);
  const [decisionType, setDecisionType] = useState<'APPROVED' | 'REJECTED' | null>(null);
  const [scheduledEndInput, setScheduledEndInput] = useState('');
  const [decisionNote, setDecisionNote] = useState('');

  const { data, isLoading, isError, refetch, isFetching } = useExtensionsList(
    { status: statusTab, page, limit: 15 },
    { enabled: open },
  );

  const decisionMutation = useExtensionDecisionMutation();

  const items = data?.items || [];
  const pagination = data?.pagination;

  const handleOpenApprove = (item: ExtensionItem) => {
    setDecisionItem(item);
    setDecisionType('APPROVED');
    // Pre-fill proposed_end or fallback
    const defaultEnd = item.extension.proposed_end
      ? new Date(item.extension.proposed_end).toISOString().slice(0, 16)
      : '';
    setScheduledEndInput(defaultEnd);
    setDecisionNote('Đồng ý gia hạn');
  };

  const handleOpenReject = (item: ExtensionItem) => {
    setDecisionItem(item);
    setDecisionType('REJECTED');
    setScheduledEndInput('');
    setDecisionNote('');
  };

  const handleCloseDecisionModal = () => {
    setDecisionItem(null);
    setDecisionType(null);
    setScheduledEndInput('');
    setDecisionNote('');
  };

  const handleSubmitDecision = async () => {
    if (!decisionItem || !decisionType) return;

    if (decisionType === 'REJECTED') {
      if (!decisionNote.trim() || decisionNote.trim().length < 5) {
        return;
      }
      await decisionMutation.mutateAsync({
        requestId: decisionItem.request_id,
        payload: {
          decision: 'REJECTED',
          note: decisionNote.trim(),
        },
      });
      handleCloseDecisionModal();
      return;
    }

    // APPROVED: scheduled_end optional if proposed_end exists
    let finalEnd: string | undefined = undefined;
    if (scheduledEndInput) {
      finalEnd = new Date(scheduledEndInput).toISOString();
    } else if (decisionItem.extension.proposed_end) {
      finalEnd = decisionItem.extension.proposed_end;
    }

    if (!finalEnd) {
      return;
    }

    await decisionMutation.mutateAsync({
      requestId: decisionItem.request_id,
      payload: {
        decision: 'APPROVED',
        scheduled_end: finalEnd,
        note: decisionNote.trim() || undefined,
      },
    });
    handleCloseDecisionModal();
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[85vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="p-5 pb-3 border-b border-border/80 bg-muted/20">
            <div className="flex items-center justify-between gap-3">
              <div>
                <DialogTitle className="text-base font-semibold flex items-center gap-2">
                  <Hourglass className="size-4 text-primary" />
                  Đề nghị gia hạn thời gian sửa chữa từ Kỹ thuật viên
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Theo dõi và phê duyệt đề xuất kéo dài giờ kết thúc khi thợ gặp trở ngại trong quá trình xử lý đơn.
                </DialogDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                disabled={isFetching}
                className="h-8 text-xs gap-1.5 shrink-0"
              >
                <RefreshCw className={`size-3.5 ${isFetching ? 'animate-spin' : ''}`} />
                Làm mới
              </Button>
            </div>

            {/* Filter Tabs */}
            <div className="pt-2">
              <Tabs
                value={statusTab}
                onValueChange={(val) => {
                  setStatusTab(val as ExtensionStatus);
                  setPage(1);
                }}
              >
                <TabsList className="h-8 p-0.5 bg-muted/60">
                  <TabsTrigger value="PENDING" className="text-xs h-7 px-3">
                    Chờ duyệt
                  </TabsTrigger>
                  <TabsTrigger value="APPROVED" className="text-xs h-7 px-3">
                    Đã duyệt
                  </TabsTrigger>
                  <TabsTrigger value="REJECTED" className="text-xs h-7 px-3">
                    Đã từ chối
                  </TabsTrigger>
                  <TabsTrigger value="ALL" className="text-xs h-7 px-3">
                    Tất cả
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </DialogHeader>

          {/* Table Content */}
          <div className="flex-1 overflow-auto p-4">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center p-12 text-muted-foreground gap-2">
                <Loader2 className="size-6 animate-spin text-primary" />
                <span className="text-xs">Đang tải danh sách đề nghị gia hạn...</span>
              </div>
            ) : isError ? (
              <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-xs flex flex-col gap-1.5">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertCircle className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>Chưa tải được danh sách đề nghị gia hạn</span>
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground pl-6">
                  Endpoint <code>/office/requests/extensions</code> thuộc tính năng ngày 18/11/2026 chưa được deploy trên máy chủ VPS backend (máy chủ đang trả về mã 400). Sau khi backend deploy bản mới, tính năng sẽ tự động hoạt động bình thường.
                </p>
              </div>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground">
                <HelpCircle className="size-10 mb-2 opacity-40" />
                <p className="text-sm font-semibold text-foreground">Không có đề nghị nào</p>
                <p className="text-xs mt-1">
                  {statusTab === 'PENDING'
                    ? 'Hiện tại không có thợ nào gửi yêu cầu xin gia hạn đang chờ duyệt.'
                    : 'Không tìm thấy bản ghi đề nghị gia hạn nào trong trạng thái này.'}
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-border/80 overflow-hidden">
                <Table className="text-xs">
                  <TableHeader className="bg-muted/40">
                    <TableRow>
                      <TableHead className="font-semibold">Mã đơn & Lượt đến</TableHead>
                      <TableHead className="font-semibold">Kỹ thuật viên</TableHead>
                      <TableHead className="font-semibold">Khung giờ hiện tại</TableHead>
                      <TableHead className="font-semibold">Đề xuất & Lý do</TableHead>
                      <TableHead className="font-semibold">Trạng thái</TableHead>
                      <TableHead className="text-right font-semibold">Thao tác</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item) => {
                      const isPending = item.extension.status === 'PENDING';
                      const isApproved = item.extension.status === 'APPROVED';

                      return (
                        <TableRow key={`${item.request_id}-${item.visit_id}`}>
                          <TableCell>
                            <div className="flex flex-col">
                              <button
                                type="button"
                                className="font-semibold text-primary hover:underline text-left"
                                onClick={() => {
                                  onOpenChange(false);
                                  onOpenOrderDetail?.(item.request_id);
                                }}
                              >
                                {item.request_code}
                              </button>
                              <span className="text-[10px] text-muted-foreground font-mono">
                                Lượt #{item.visit_number} ({item.visit_status})
                              </span>
                            </div>
                          </TableCell>

                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <User className="size-3 text-muted-foreground" />
                              <span className="font-medium">{item.technician?.full_name}</span>
                              {item.technician?.employee_code && (
                                <span className="text-[10px] text-muted-foreground font-mono">
                                  ({item.technician.employee_code})
                                </span>
                              )}
                            </div>
                          </TableCell>

                          <TableCell>
                            <div className="flex flex-col text-[11px] font-mono text-muted-foreground">
                              <span>Bắt đầu: {new Date(item.scheduled_start).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</span>
                              <span>Kết thúc: {new Date(item.scheduled_end).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</span>
                            </div>
                          </TableCell>

                          <TableCell className="max-w-[240px]">
                            <div className="space-y-0.5">
                              {item.extension.proposed_end && (
                                <div className="text-[11px] font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1">
                                  <Clock className="size-3" />
                                  <span>Xin đến: {new Date(item.extension.proposed_end).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</span>
                                </div>
                              )}
                              <p className="text-muted-foreground italic truncate" title={item.extension.reason}>
                                "{item.extension.reason}"
                              </p>
                              {item.extension.decision_notes && (
                                <p className="text-[10px] text-destructive font-mono mt-0.5" title={item.extension.decision_notes}>
                                  Lý do từ chối: {item.extension.decision_notes}
                                </p>
                              )}
                            </div>
                          </TableCell>

                          <TableCell>
                            {isPending ? (
                              <Badge variant="outline" className="text-[10px] bg-amber-500/10 text-amber-600 border-amber-500/30">
                                Chờ duyệt
                              </Badge>
                            ) : isApproved ? (
                              <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600 border-emerald-500/30">
                                Đã duyệt
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="text-[10px] bg-destructive/10 text-destructive border-destructive/30">
                                Đã từ chối
                              </Badge>
                            )}
                          </TableCell>

                          <TableCell className="text-right">
                            {isPending ? (
                              <div className="flex items-center justify-end gap-1.5">
                                <Button
                                  size="sm"
                                  className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium"
                                  onClick={() => handleOpenApprove(item)}
                                >
                                  Duyệt
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-7 text-xs text-destructive border-destructive/30 hover:bg-destructive/10"
                                  onClick={() => handleOpenReject(item)}
                                >
                                  Từ chối
                                </Button>
                              </div>
                            ) : (
                              <span className="text-[10px] text-muted-foreground font-mono">
                                {item.extension.decided_at
                                  ? new Date(item.extension.decided_at).toLocaleDateString('vi-VN')
                                  : '—'}
                              </span>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>

          <DialogFooter className="p-3 border-t border-border/80 bg-muted/10 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              {pagination ? `Tổng cộng ${pagination.total} đề nghị gia hạn` : ''}
            </span>
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} className="text-xs">
              Đóng
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Decision Sub-Modal */}
      {decisionItem && (
        <Dialog open={Boolean(decisionItem)} onOpenChange={(o) => !o && handleCloseDecisionModal()}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-sm font-semibold flex items-center gap-1.5">
                {decisionType === 'APPROVED' ? (
                  <>
                    <CheckCircle2 className="size-4 text-emerald-600" />
                    Phê duyệt Gia hạn thời gian sửa chữa
                  </>
                ) : (
                  <>
                    <XCircle className="size-4 text-destructive" />
                    Từ chối Đề nghị gia hạn
                  </>
                )}
              </DialogTitle>
              <DialogDescription className="text-xs">
                Đơn hàng: <strong>{decisionItem.request_code}</strong> — KTV:{' '}
                <strong>{decisionItem.technician?.full_name}</strong>
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3.5 py-2 text-xs">
              <div className="p-2.5 rounded-lg bg-muted/40 border border-border/60 space-y-1">
                <span className="font-semibold text-foreground">Lý do thợ xin gia hạn:</span>
                <p className="text-muted-foreground italic">"{decisionItem.extension.reason}"</p>
                {decisionItem.extension.proposed_end && (
                  <p className="text-[11px] text-primary">
                    Giờ thợ mong muốn: {new Date(decisionItem.extension.proposed_end).toLocaleString('vi-VN')}
                  </p>
                )}
              </div>

              {decisionType === 'APPROVED' ? (
                <>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Giờ kết thúc mới được duyệt *</Label>
                    <Input
                      type="datetime-local"
                      value={scheduledEndInput}
                      onChange={(e) => setScheduledEndInput(e.target.value)}
                      className="text-xs h-9 font-mono"
                    />
                    <span className="text-[10px] text-muted-foreground">
                      Lịch kết thúc mới phải sau thời gian hiện tại và sau giờ kết thúc cũ.
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Ghi chú duyệt (tùy chọn)</Label>
                    <Input
                      placeholder="VD: Đồng ý hỗ trợ gia hạn ca..."
                      value={decisionNote}
                      onChange={(e) => setDecisionNote(e.target.value)}
                      className="text-xs h-8"
                    />
                  </div>
                </>
              ) : (
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">
                    Lý do từ chối * (bắt buộc tối thiểu 5 ký tự)
                  </Label>
                  <Textarea
                    placeholder="VD: Khách hàng không đồng ý chờ thêm / Điều chuyển thợ khác..."
                    value={decisionNote}
                    onChange={(e) => setDecisionNote(e.target.value)}
                    className="text-xs min-h-[80px]"
                  />
                  {decisionNote.trim().length > 0 && decisionNote.trim().length < 5 && (
                    <span className="text-[10px] text-destructive">Lý do từ chối phải có ít nhất 5 ký tự.</span>
                  )}
                </div>
              )}
            </div>

            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCloseDecisionModal}
                disabled={decisionMutation.isPending}
                className="text-xs"
              >
                Hủy bỏ
              </Button>
              <Button
                size="sm"
                disabled={
                  decisionMutation.isPending ||
                  (decisionType === 'REJECTED' && decisionNote.trim().length < 5) ||
                  (decisionType === 'APPROVED' && !scheduledEndInput && !decisionItem.extension.proposed_end)
                }
                onClick={handleSubmitDecision}
                className={`text-xs gap-1.5 font-medium ${
                  decisionType === 'APPROVED'
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-destructive hover:bg-destructive/90 text-white'
                }`}
              >
                {decisionMutation.isPending && <Loader2 className="size-3 animate-spin" />}
                {decisionType === 'APPROVED' ? 'Xác nhận Duyệt' : 'Xác nhận Từ chối'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
