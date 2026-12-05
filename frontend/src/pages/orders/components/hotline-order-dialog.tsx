import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Loader2,
  MapPin,
  Phone,
  PhoneCall,
  User,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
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
import { useAllServicesQuery } from '@/pages/services/api/services.queries';
import { CreateHotlineRequestPayload, PaymentMethod } from '../types/order.types';
import { formatVnd } from './orders-table';

interface HotlineOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: CreateHotlineRequestPayload) => Promise<void>;
  isLoading?: boolean;
}

const formatDateString = (d: Date) => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getTodayDateString = () => formatDateString(new Date());

const getMaxDateString = () => {
  const d = new Date();
  d.setDate(d.getDate() + 6);
  return formatDateString(d);
};

const getDefaultBookingSlot = () => {
  const now = new Date();
  const target = new Date(now.getTime() + 60 * 60 * 1000);
  const mins = target.getMinutes();
  const roundedMins = Math.ceil(mins / 15) * 15;
  target.setMinutes(roundedMins, 0, 0);

  const h = target.getHours();
  if (h < 8) {
    return { date: formatDateString(now), start: '09:00', end: '11:00' };
  }
  if (h > 19 || (h === 19 && target.getMinutes() > 0)) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return { date: formatDateString(tomorrow), start: '09:00', end: '11:00' };
  }
  const start = `${String(h).padStart(2, '0')}:${String(target.getMinutes()).padStart(2, '0')}`;
  const endH = Math.min(h + 2, 20);
  const endM = endH === 20 ? 0 : target.getMinutes();
  const end = `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`;
  return { date: formatDateString(target), start, end };
};

function toIsoDateTime(dateStr: string, timeStr: string): string {
  try {
    const d = new Date(`${dateStr}T${timeStr}:00`);
    if (!isNaN(d.getTime())) {
      return d.toISOString();
    }
  } catch {}
  return `${dateStr}T${timeStr}:00.000Z`;
}

const EMPTY_SERVICES: never[] = [];

export function HotlineOrderDialog({
  open,
  onOpenChange,
  onSubmit,
  isLoading = false,
}: HotlineOrderDialogProps) {
  const { data: servicesData, isLoading: isLoadingServices } = useAllServicesQuery(
    { is_active: true },
    open,
  );
  const services = servicesData?.items || EMPTY_SERVICES;

  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const initialSlot = getDefaultBookingSlot();
  const [selectedServiceId, setSelectedServiceId] = useState<string>('');
  const [preferredDate, setPreferredDate] = useState(initialSlot.date);
  const [startTime, setStartTime] = useState(initialSlot.start);
  const [endTime, setEndTime] = useState(initialSlot.end);
  const [problem, setProblem] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [allowNonWorkingDay, setAllowNonWorkingDay] = useState(false);
  const [allowOutsideWindow, setAllowOutsideWindow] = useState(false);
  const [holidayWarning, setHolidayWarning] = useState<{
    open: boolean;
    title?: string;
    message: string;
    pendingPayload: CreateHotlineRequestPayload | null;
    flagToEnable?: 'allow_non_working_day' | 'allow_outside_booking_window';
  }>({
    open: false,
    title: '',
    message: '',
    pendingPayload: null,
  });

  useEffect(() => {
    if (open) {
      if (services.length > 0 && !selectedServiceId) {
        setSelectedServiceId(String(services[0].service_id));
      }
      const slot = getDefaultBookingSlot();
      setPreferredDate(slot.date);
      setStartTime(slot.start);
      setEndTime(slot.end);
    }
  }, [open, services.length, selectedServiceId]);

  const activeServiceId =
    selectedServiceId || (services.length > 0 ? String(services[0].service_id) : '');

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
    if (!activeServiceId) {
      toast.error('Vui lòng chọn dịch vụ cho khách hàng.');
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
      preferred_time: toIsoDateTime(preferredDate, startTime),
      preferred_time_end: toIsoDateTime(preferredDate, endTime),
      items: [
        {
          service_id: Number(activeServiceId),
          qty: 1,
        },
      ],
      problem_description: problem.trim() || undefined,
      preferred_payment_method: paymentMethod,
      allow_non_working_day: allowNonWorkingDay || undefined,
      allow_outside_booking_window: allowOutsideWindow || undefined,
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
      setAllowNonWorkingDay(false);
      setAllowOutsideWindow(false);
    } catch (err: unknown) {
      const parsed = parseApiError(err);
      if (
        parsed.code === 'NON_WORKING_DAY' ||
        parsed.code === 'NOT_A_WORKING_DAY'
      ) {
        setHolidayWarning({
          open: true,
          title: 'Ngày hẹn trùng ngày nghỉ / lễ',
          message:
            parsed.message ||
            'Ngày bạn chọn là ngày nghỉ (Chủ nhật hoặc Ngày lễ). Bạn có muốn áp dụng quyền đặc cách Văn phòng để tạo đơn khẩn cấp không?',
          pendingPayload: payload,
          flagToEnable: 'allow_non_working_day',
        });
        return;
      }
      if (parsed.code === 'OUTSIDE_BOOKING_WINDOW') {
        setHolidayWarning({
          open: true,
          title: 'Giờ hẹn nằm ngoài khung giờ tiếp nhận chuẩn',
          message: `${parsed.message} Với vai trò Văn phòng hỗ trợ khách, bạn có muốn áp dụng quyền đặc cách để tiếp tục đặt lịch này không?`,
          pendingPayload: payload,
          flagToEnable: 'allow_outside_booking_window',
        });
        return;
      }
      toast.error(parsed.message || 'Có lỗi xảy ra khi tạo đơn Hotline.');
    }
  };

  const handleConfirmHolidayBooking = async () => {
    if (!holidayWarning.pendingPayload) return;
    try {
      const flag = holidayWarning.flagToEnable || 'allow_outside_booking_window';
      await onSubmit({
        ...holidayWarning.pendingPayload,
        [flag]: true,
      });
      toast.success('Đã đặt đơn Hotline thành công với quyền đặc cách Văn phòng!');
      setHolidayWarning({ open: false, title: '', message: '', pendingPayload: null });
      onOpenChange(false);
      // Reset form
      setPhone('');
      setName('');
      setAddress('');
      setProblem('');
      setAllowNonWorkingDay(false);
      setAllowOutsideWindow(false);
    } catch (err: unknown) {
      const parsed = parseApiError(err);
      toast.error(parsed.message || 'Có lỗi xảy ra khi đặt lịch đặc cách.');
    }
  };

  const minDate = getTodayDateString();
  const maxDate = getMaxDateString();

  const getBookingWarning = () => {
    if (!preferredDate || !startTime) return null;
    const [h, m] = startTime.split(':').map(Number);
    if (!isNaN(h) && !isNaN(m)) {
      if (h < 8 || h > 20 || (h === 20 && m > 0)) {
        return 'Giờ hẹn ngoài khung giờ 08:00–20:00 (giờ VN). Cần bật đặc cách "Vượt khung giờ nhận lịch".';
      }
    }
    const startDateTime = new Date(`${preferredDate}T${startTime}:00`);
    const now = new Date();
    const diffMinutes = (startDateTime.getTime() - now.getTime()) / (1000 * 60);
    if (diffMinutes < 0) {
      return 'Lịch hẹn nằm trong quá khứ. Vui lòng chọn giờ trong tương lai hoặc bật đặc cách "Vượt khung giờ nhận lịch".';
    }
    if (diffMinutes < 45) {
      return 'Lịch hẹn cách hiện tại dưới 45 phút. Cần bật đặc cách "Vượt khung giờ nhận lịch".';
    }
    const maxDays = new Date();
    maxDays.setDate(maxDays.getDate() + 6);
    maxDays.setHours(23, 59, 59, 999);
    if (startDateTime > maxDays) {
      return 'Lịch hẹn xa hơn 7 ngày (tính cả hôm nay). Cần bật đặc cách "Vượt khung giờ nhận lịch".';
    }
    return null;
  };
  const bookingWarning = getBookingWarning();

  return (
    <>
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
            <Select
              value={activeServiceId}
              onValueChange={setSelectedServiceId}
              disabled={isLoadingServices || isLoading}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue
                  placeholder={
                    isLoadingServices ? 'Đang tải danh sách dịch vụ...' : 'Chọn dịch vụ'
                  }
                />
              </SelectTrigger>
              <SelectContent className="max-h-[280px]">
                {services.length === 0 ? (
                  <div className="p-3 text-center text-xs text-muted-foreground">
                    {isLoadingServices
                      ? 'Đang tải danh sách dịch vụ...'
                      : 'Không có dịch vụ khả dụng trong hệ thống'}
                  </div>
                ) : (
                  services.map((s) => (
                    <SelectItem
                      key={s.service_id}
                      value={String(s.service_id)}
                      className="text-xs"
                    >
                      {s.service_name} {Number(s.base_price) > 0 ? `(${formatVnd(Number(s.base_price))})` : ''}
                    </SelectItem>
                  ))
                )}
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
                min={minDate}
                max={maxDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="h-9 text-xs cursor-pointer font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Giờ bắt đầu</Label>
              <Input
                type="time"
                value={startTime}
                min="08:00"
                max="20:00"
                onChange={(e) => setStartTime(e.target.value)}
                className="h-9 text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Giờ kết thúc dự kiến</Label>
              <Input
                type="time"
                value={endTime}
                min="08:00"
                max="20:00"
                onChange={(e) => setEndTime(e.target.value)}
                className="h-9 text-xs font-mono"
              />
            </div>
          </div>

          {bookingWarning && (
            <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1.5 bg-amber-500/10 p-2 rounded-md border border-amber-500/20">
              <AlertTriangle className="size-3.5 shrink-0" />
              {bookingWarning}
            </p>
          )}

          {/* Quyền đặc cách của Văn phòng */}
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-2.5 space-y-2">
            <span className="font-semibold text-[11px] text-amber-800 dark:text-amber-300">
              🛡️ Quyền đặc cách của Văn phòng (Office Overrides):
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowNonWorkingDay}
                  onChange={(e) => setAllowNonWorkingDay(e.target.checked)}
                  className="rounded border-border size-3.5 text-primary"
                />
                <span>Cho phép đặt Chủ nhật / Ngày lễ</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowOutsideWindow}
                  onChange={(e) => setAllowOutsideWindow(e.target.checked)}
                  className="rounded border-border size-3.5 text-primary"
                />
                <span>Vượt khung giờ nhận lịch (&lt;45p, ngoài 08–20h, &gt;7 ngày)</span>
              </label>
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

    <AlertDialog
      open={holidayWarning.open}
      onOpenChange={(openAlert) =>
        setHolidayWarning((prev) => ({ ...prev, open: openAlert }))
      }
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <AlertTriangle className="size-5" />
            {holidayWarning.title || 'Lịch hẹn vào ngày nghỉ / ngoài khung giờ'}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            {holidayWarning.message ||
              'Lịch hẹn bạn chọn nằm ngoài quy định chuẩn. Bạn có muốn sử dụng quyền đặc cách Văn phòng để tạo đơn không?'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setHolidayWarning({ open: false, title: '', message: '', pendingPayload: null })}>
            Hủy bỏ
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirmHolidayBooking}
            className="bg-amber-600 hover:bg-amber-700 text-white"
          >
            Xác nhận áp dụng đặc cách
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>
  );
}

