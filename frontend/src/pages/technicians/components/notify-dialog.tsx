import { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MessageSquare,
  Send,
  Smartphone,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Appointment } from '../types/dispatch.types';

interface NotifyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment: Appointment | null;
  onConfirmNotify: (params: {
    appointmentId: string;
    channels: ('PUSH' | 'SMS' | 'ZALO')[];
  }) => Promise<void>;
  isLoading?: boolean;
}

export function NotifyDialog({
  open,
  onOpenChange,
  appointment,
  onConfirmNotify,
  isLoading = false,
}: NotifyDialogProps) {
  const [pushChannel, setPushChannel] = useState(true);
  const [smsChannel, setSmsChannel] = useState(true);
  const [zaloChannel, setZaloChannel] = useState(false);

  if (!appointment) return null;

  const handleSubmit = async () => {
    const channels: ('PUSH' | 'SMS' | 'ZALO')[] = [];
    if (pushChannel) channels.push('PUSH');
    if (smsChannel) channels.push('SMS');
    if (zaloChannel) channels.push('ZALO');

    if (channels.length === 0) {
      toast.error('Vui lòng chọn ít nhất một kênh gửi thông báo.');
      return;
    }

    try {
      await onConfirmNotify({
        appointmentId: appointment.id,
        channels,
      });
      toast.success(
        `Đã gửi thông báo phân công cho KTV ${appointment.assignedTechnicianName} thành công!`,
      );
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err?.message || 'Có lỗi xảy ra khi gửi thông báo.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg flex flex-col p-0">
        <DialogHeader className="p-5 pb-3 border-b border-border">
          <DialogTitle className="text-base font-semibold flex items-center gap-2">
            <Bell className="size-5 text-primary" />
            Gửi Thông báo Phân công
          </DialogTitle>
          <DialogDescription className="text-xs">
            Hệ thống gửi tin phân công chi tiết tới Kỹ thuật viên và tin xác nhận cho Khách hàng.
          </DialogDescription>
        </DialogHeader>

        <div className="p-5 space-y-4 text-xs">
          {/* Target Info */}
          <div className="rounded-xl border border-border bg-muted/30 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold text-primary">
                {appointment.requestCode}
              </span>
              <span className="text-muted-foreground font-mono">
                {appointment.appointmentDate} • {appointment.timeSlot.start} - {appointment.timeSlot.end}
              </span>
            </div>

            <div className="flex items-center justify-between border-t border-border/60 pt-2">
              <span className="text-muted-foreground">KTV Phụ trách:</span>
              <span className="font-semibold text-foreground">
                {appointment.assignedTechnicianName}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Khách hàng:</span>
              <span className="font-medium text-foreground">
                {appointment.customer.name} ({appointment.customer.phone})
              </span>
            </div>
          </div>

          {/* Delivery Channels */}
          <div className="space-y-2.5">
            <Label className="text-xs font-semibold">Chọn Kênh thông báo</Label>

            <div className="space-y-2">
              <div className="flex items-center space-x-2.5 rounded-lg border border-border p-3 cursor-pointer hover:bg-muted/30">
                <Checkbox
                  id="ch-push"
                  checked={pushChannel}
                  onCheckedChange={(c) => setPushChannel(Boolean(c))}
                />
                <label htmlFor="ch-push" className="flex items-center justify-between w-full cursor-pointer">
                  <div className="flex items-center gap-2">
                    <Smartphone className="size-4 text-primary" />
                    <div>
                      <div className="font-medium text-foreground">Thông báo đẩy App Kỹ thuật viên (Push)</div>
                      <div className="text-[11px] text-muted-foreground">KTV nhận chuông và popup nhiệm vụ mới</div>
                    </div>
                  </div>
                  <Badge variant="outline" className="text-[10px] bg-emerald-500/10 text-emerald-600">
                    Khuyên dùng
                  </Badge>
                </label>
              </div>

              <div className="flex items-center space-x-2.5 rounded-lg border border-border p-3 cursor-pointer hover:bg-muted/30">
                <Checkbox
                  id="ch-sms"
                  checked={smsChannel}
                  onCheckedChange={(c) => setSmsChannel(Boolean(c))}
                />
                <label htmlFor="ch-sms" className="flex items-center justify-between w-full cursor-pointer">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="size-4 text-sky-500" />
                    <div>
                      <div className="font-medium text-foreground">Tin nhắn SMS Brandname</div>
                      <div className="text-[11px] text-muted-foreground">Gửi SMS chi tiết địa chỉ và số điện thoại khách</div>
                    </div>
                  </div>
                </label>
              </div>

              <div className="flex items-center space-x-2.5 rounded-lg border border-border p-3 cursor-pointer hover:bg-muted/30">
                <Checkbox
                  id="ch-zalo"
                  checked={zaloChannel}
                  onCheckedChange={(c) => setZaloChannel(Boolean(c))}
                />
                <label htmlFor="ch-zalo" className="flex items-center justify-between w-full cursor-pointer">
                  <div className="flex items-center gap-2">
                    <Send className="size-4 text-blue-500" />
                    <div>
                      <div className="font-medium text-foreground">Zalo ZNS Official Account</div>
                      <div className="text-[11px] text-muted-foreground">Gửi thông báo có mẫu xác nhận tiếp nhận đơn</div>
                    </div>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Message Preview */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Nội dung tin nhắn xem trước:</Label>
            <div className="rounded-lg bg-muted/60 p-3 font-mono text-[11px] text-foreground leading-relaxed border border-border/80">
              [HRMSS] Phân công đơn {appointment.requestCode}. Dịch vụ: {appointment.service.name}. Khách: {appointment.customer.name} ({appointment.customer.phone}) tại {appointment.customer.address}, {appointment.customer.district}. Thời gian: {appointment.timeSlot.start} ngày {appointment.appointmentDate}. Vui lòng mở App xác nhận.
            </div>
          </div>
        </div>

        <DialogFooter className="p-4 border-t border-border bg-muted/20 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Hủy
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleSubmit}
            disabled={isLoading || (!pushChannel && !smsChannel && !zaloChannel)}
            className="gap-1.5"
          >
            {isLoading ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Send className="size-3.5" />
            )}
            Gửi Thông báo Ngay
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

