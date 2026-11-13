import { useState } from 'react';
import {
  Calendar,
  Clock,
  Loader2,
  MapPin,
  Phone,
  PhoneCall,
  User,
  Wrench,
} from 'lucide-react';
import { toast } from 'sonner';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { CreateHotlineRequestPayload, PaymentMethod } from '../types/order.types';

interface HotlineOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: CreateHotlineRequestPayload) => Promise<void>;
  isLoading?: boolean;
}

const DEMO_SERVICES = [
  { id: 101, name: 'Bảo dưỡng & nạp gas điều hòa Daikin Inverter' },
  { id: 102, name: 'Sửa tủ lạnh không đông đá / kêu to' },
  { id: 103, name: 'Sửa máy giặt báo lỗi không xả nước / rung lắc' },
  { id: 104, name: 'Bảo dưỡng bình nóng lạnh & thay thanh magie' },
  { id: 105, name: 'Sửa hệ thống điện chập cháy / nhảy aptomat tổng' },
  { id: 106, name: 'Dò tìm rò rỉ và thông tắc đường ống nước' },
];

export function HotlineOrderDialog({
  open,
  onOpenChange,
  onSubmit,
  isLoading = false,
}: HotlineOrderDialogProps) {
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState<string>('101');
  const [preferredDate, setPreferredDate] = useState('2026-11-14');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('11:00');
  const [problem, setProblem] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');

  const handleSubmit = async () => {
    if (!phone.trim()) {
      toast.error('Vui lòng nhập số điện thoại khách hàng.');
      return;
    }
    if (!name.trim()) {
      toast.error('Vui lòng nhập họ tên khách hàng.');
      return;
    }
    if (!address.trim()) {
      toast.error('Vui lòng nhập địa chỉ sửa chữa.');
      return;
    }

    const payload: CreateHotlineRequestPayload = {
      customer: {
        name: name.trim(),
        phone: phone.trim(),
      },
      new_address: {
        address_text: address.trim(),
        contact_name: name.trim(),
        contact_phone: phone.trim(),
      },
      preferred_time: `${preferredDate}T${startTime}:00.000Z`,
      preferred_time_end: `${preferredDate}T${endTime}:00.000Z`,
      items: [
        {
          service_id: Number(selectedServiceId),
          qty: 1,
        },
      ],
      problem_description: problem.trim() || undefined,
      preferred_payment_method: paymentMethod,
    };

    try {
      await onSubmit(payload);
      toast.success('Đã tạo đơn dịch vụ qua Hotline thành công!');
      onOpenChange(false);
      // Reset form
      setPhone('');
      setName('');
      setAddress('');
      setProblem('');
    } catch (err: any) {
      toast.error(err?.message || 'Có lỗi xảy ra khi tạo đơn Hotline.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] flex flex-col p-0">
        <DialogHeader className="p-5 pb-3 border-b border-border bg-muted/10">
          <DialogTitle className="text-base font-semibold flex items-center gap-2">
            <PhoneCall className="size-5 text-primary" />
            Đặt Đơn Hộ Khách Hàng Gọi Hotline
          </DialogTitle>
          <DialogDescription className="text-xs">
            Hệ thống tự động tra cứu khách hàng theo SĐT (0... hoặc +84...) và tự gán thợ phù hợp.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {/* Customer info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cust-phone" className="text-xs font-semibold">
                Số điện thoại khách <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Phone className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="cust-phone"
                  placeholder="Nhập 098... hoặc +84..."
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-9 text-xs pl-8 font-mono"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cust-name" className="text-xs font-semibold">
                Tên khách hàng <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <User className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="cust-name"
                  placeholder="Bà Lan, Anh Tuấn..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-9 text-xs pl-8"
                />
              </div>
            </div>
          </div>

          {/* Address */}
          <div className="space-y-1.5">
            <Label htmlFor="cust-address" className="text-xs font-semibold">
              Địa chỉ sửa chữa chi tiết <span className="text-destructive">*</span>
            </Label>
            <div className="relative">
              <MapPin className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="cust-address"
                placeholder="Số nhà, tên đường, Quận/Huyện, Hà Nội..."
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="h-9 text-xs pl-8"
              />
            </div>
          </div>

          {/* Service select */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">
              Dịch vụ yêu cầu <span className="text-destructive">*</span>
            </Label>
            <Select value={selectedServiceId} onValueChange={setSelectedServiceId}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Chọn dịch vụ" />
              </SelectTrigger>
              <SelectContent>
                {DEMO_SERVICES.map((s) => (
                  <SelectItem key={s.id} value={String(s.id)} className="text-xs">
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Schedule time */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Ngày hẹn</Label>
              <Input
                type="date"
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="h-9 text-xs cursor-pointer font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Giờ bắt đầu</Label>
              <Input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="h-9 text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Giờ kết thúc dự kiến</Label>
              <Input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="h-9 text-xs font-mono"
              />
            </div>
          </div>

          {/* Problem description */}
          <div className="space-y-1.5">
            <Label htmlFor="cust-problem" className="text-xs font-semibold">
              Mô tả sự cố & Dặn dò của khách
            </Label>
            <Textarea
              id="cust-problem"
              placeholder="Hiện tượng hư hỏng, tiếng ồn, có người ở nhà khung giờ nào..."
              value={problem}
              onChange={(e) => setProblem(e.target.value)}
              className="text-xs min-h-[60px]"
            />
          </div>

          {/* Payment method */}
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Hình thức thanh toán mong muốn</Label>
            <Select value={paymentMethod} onValueChange={(v) => setPaymentMethod(v as any)}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Hình thức thanh toán" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CASH" className="text-xs">
                  💵 Tiền mặt khi thợ sửa xong
                </SelectItem>
                <SelectItem value="BANK_TRANSFER" className="text-xs">
                  🏦 Chuyển khoản VietQR / Ngân hàng
                </SelectItem>
              </SelectContent>
            </Select>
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
            disabled={isLoading}
            className="gap-1.5 bg-primary text-primary-foreground"
          >
            {isLoading && <Loader2 className="size-3.5 animate-spin" />}
            Tạo đơn & Tự động gán thợ
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

