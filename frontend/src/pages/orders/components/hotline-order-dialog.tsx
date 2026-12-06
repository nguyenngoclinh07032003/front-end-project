import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  CalendarClock,
  Check,
  FileText,
  Landmark,
  Loader2,
  MapPin,
  Phone,
  PhoneCall,
  ShieldAlert,
  User,
  Wrench,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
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

const getTomorrowDateString = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return formatDateString(d);
};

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

const QUICK_SLOTS = [
  { label: 'Sáng 09:00–11:00', start: '09:00', end: '11:00' },
  { label: 'Trưa 13:30–15:30', start: '13:30', end: '15:30' },
  { label: 'Chiều 16:00–18:00', start: '16:00', end: '18:00' },
] as const;

function normalizePhoneInput(raw: string): string {
  return raw.replace(/[\s.\-()]/g, '').trim();
}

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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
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
      setFieldErrors({});
    }
  }, [open, services.length, selectedServiceId]);

  const activeServiceId =
    selectedServiceId || (services.length > 0 ? String(services[0].service_id) : '');
  const selectedService = services.find(
    (s) => String(s.service_id) === activeServiceId,
  );

  const resetForm = () => {
    setPhone('');
    setName('');
    setAddress('');
    setProblem('');
    setAllowNonWorkingDay(false);
    setAllowOutsideWindow(false);
    setFieldErrors({});
  };

  const handleStartTimeChange = (nextStart: string) => {
    setStartTime(nextStart);
    if (fieldErrors.time) {
      setFieldErrors((prev) => ({ ...prev, time: '' }));
    }
    const [h, m] = nextStart.split(':').map(Number);
    if (!isNaN(h) && !isNaN(m) && nextStart >= endTime) {
      const nextEndH = Math.min(h + 2, 20);
      const nextEndM = nextEndH === 20 ? 0 : m;
      setEndTime(
        `${String(nextEndH).padStart(2, '0')}:${String(nextEndM).padStart(2, '0')}`,
      );
    }
  };

  const handleSubmit = async () => {
    const cleanPhone = normalizePhoneInput(phone);
    const cleanName = name.replace(/\s+/g, ' ').trim();
    const cleanAddress = address.replace(/\s+/g, ' ').trim();

    const errors: Record<string, string> = {};
    if (!cleanPhone) {
      errors.phone = 'Vui lòng nhập số điện thoại khách hàng.';
    } else if (!/^\+?[0-9]{9,15}$/.test(cleanPhone)) {
      errors.phone = 'Số điện thoại không hợp lệ (9–15 chữ số).';
    }
    if (!cleanName) {
      errors.name = 'Vui lòng nhập họ tên khách hàng.';
    }
    if (!cleanAddress) {
      errors.address = 'Vui lòng nhập địa chỉ sửa chữa chi tiết.';
    }
    if (!activeServiceId) {
      errors.service = 'Vui lòng chọn dịch vụ cho khách hàng.';
    }
    if (startTime && endTime && endTime <= startTime) {
      errors.time = 'Giờ kết thúc dự kiến phải sau giờ bắt đầu.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      toast.error(Object.values(errors)[0]);
      return;
    }

    setFieldErrors({});

    const payload: CreateHotlineRequestPayload = {
      customer: {
        name: cleanName,
        phone: cleanPhone,
      },
      new_address: {
        address_text: cleanAddress,
        contact_name: cleanName,
        contact_phone: cleanPhone,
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
      resetForm();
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
      resetForm();
    } catch (err: unknown) {
      const parsed = parseApiError(err);
      toast.error(parsed.message || 'Có lỗi xảy ra khi đặt lịch đặc cách.');
    }
  };

  const minDate = getTodayDateString();
  const tomorrowDate = getTomorrowDateString();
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
        <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="px-6 pt-5 pb-4 border-b border-border/70 shrink-0">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <PhoneCall className="size-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-base font-semibold text-foreground">
                  Đặt đơn hộ khách hàng gọi Hotline
                </DialogTitle>
                <DialogDescription className="mt-0.5 text-xs text-muted-foreground">
                  Hệ thống tự động tra cứu hồ sơ khách hàng theo số điện thoại và phân bổ kỹ thuật viên phù hợp.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 text-xs">
            {/* Section 1: Thông tin khách hàng */}
            <div className="space-y-3.5 rounded-xl border border-border/70 bg-muted/20 p-4">
              <div className="flex items-center gap-2 border-b border-border/60 pb-2">
                <User className="size-3.5 text-primary" />
                <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
                  1. Thông tin khách hàng
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label htmlFor="hotline-phone" className="text-xs font-medium">
                    Số điện thoại <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Phone className="pointer-events-none size-3.5 absolute start-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="hotline-phone"
                      inputMode="tel"
                      autoFocus
                      placeholder="VD: 0987654321 hoặc +84..."
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (fieldErrors.phone) {
                          setFieldErrors((prev) => ({ ...prev, phone: '' }));
                        }
                      }}
                      onBlur={() => setPhone((prev) => normalizePhoneInput(prev))}
                      disabled={isLoading}
                      className={`h-9 bg-background text-xs ps-8 font-mono ${
                        fieldErrors.phone
                          ? 'border-destructive focus-visible:ring-destructive/30'
                          : ''
                      }`}
                    />
                  </div>
                  {fieldErrors.phone && (
                    <span className="text-[11px] text-destructive">
                      {fieldErrors.phone}
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="hotline-name" className="text-xs font-medium">
                    Tên khách hàng <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <User className="pointer-events-none size-3.5 absolute start-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="hotline-name"
                      placeholder="VD: Cô Lan, Anh Tuấn..."
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (fieldErrors.name) {
                          setFieldErrors((prev) => ({ ...prev, name: '' }));
                        }
                      }}
                      disabled={isLoading}
                      className={`h-9 bg-background text-xs ps-8 ${
                        fieldErrors.name
                          ? 'border-destructive focus-visible:ring-destructive/30'
                          : ''
                      }`}
                    />
                  </div>
                  {fieldErrors.name && (
                    <span className="text-[11px] text-destructive">
                      {fieldErrors.name}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="hotline-address" className="text-xs font-medium">
                  Địa chỉ sửa chữa chi tiết <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <MapPin className="pointer-events-none size-3.5 absolute start-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="hotline-address"
                    placeholder="Số nhà, ngõ/đường, Phường/Xã, Quận/Huyện..."
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      if (fieldErrors.address) {
                        setFieldErrors((prev) => ({ ...prev, address: '' }));
                      }
                    }}
                    disabled={isLoading}
                    className={`h-9 bg-background text-xs ps-8 ${
                      fieldErrors.address
                        ? 'border-destructive focus-visible:ring-destructive/30'
                        : ''
                    }`}
                  />
                </div>
                {fieldErrors.address && (
                  <span className="text-[11px] text-destructive">
                    {fieldErrors.address}
                  </span>
                )}
              </div>
            </div>

            {/* Section 2: Dịch vụ & Lịch hẹn */}
            <div className="space-y-3.5 rounded-xl border border-border/70 bg-muted/20 p-4">
              <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
                <div className="flex items-center gap-2">
                  <Wrench className="size-3.5 text-primary" />
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
                    2. Dịch vụ &amp; Lịch hẹn
                  </h3>
                </div>
                {selectedService && Number(selectedService.base_price) > 0 && (
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-primary">
                    Giá tham khảo: {formatVnd(Number(selectedService.base_price))}
                  </span>
                )}
              </div>

              {/* Service select */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">
                  Dịch vụ yêu cầu <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={activeServiceId}
                  onValueChange={(val) => {
                    setSelectedServiceId(val);
                    if (fieldErrors.service) {
                      setFieldErrors((prev) => ({ ...prev, service: '' }));
                    }
                  }}
                  disabled={isLoadingServices || isLoading}
                >
                  <SelectTrigger className="h-9 bg-background text-xs">
                    <SelectValue
                      placeholder={
                        isLoadingServices
                          ? 'Đang tải danh sách dịch vụ...'
                          : 'Chọn dịch vụ'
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
                          {s.service_name}{' '}
                          {Number(s.base_price) > 0
                            ? `(${formatVnd(Number(s.base_price))})`
                            : ''}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
                {fieldErrors.service && (
                  <span className="text-[11px] text-destructive">
                    {fieldErrors.service}
                  </span>
                )}
              </div>

              {/* Quick day & slot presets */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="flex items-center gap-1 text-[11px] text-muted-foreground me-1">
                  <CalendarClock className="size-3" />
                  Chọn nhanh:
                </span>
                <button
                  type="button"
                  onClick={() => setPreferredDate(minDate)}
                  disabled={isLoading}
                  className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    preferredDate === minDate
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-background text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Hôm nay
                </button>
                <button
                  type="button"
                  onClick={() => setPreferredDate(tomorrowDate)}
                  disabled={isLoading}
                  className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    preferredDate === tomorrowDate
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-background text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Ngày mai
                </button>
                <span className="mx-0.5 h-3.5 w-px bg-border" />
                {QUICK_SLOTS.map((slot) => {
                  const active = startTime === slot.start && endTime === slot.end;
                  return (
                    <button
                      key={slot.label}
                      type="button"
                      onClick={() => {
                        setStartTime(slot.start);
                        setEndTime(slot.end);
                        if (fieldErrors.time) {
                          setFieldErrors((prev) => ({ ...prev, time: '' }));
                        }
                      }}
                      disabled={isLoading}
                      className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {slot.label}
                    </button>
                  );
                })}
              </div>

              {/* Schedule time inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Ngày hẹn</Label>
                  <Input
                    type="date"
                    value={preferredDate}
                    min={minDate}
                    max={maxDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    disabled={isLoading}
                    className="h-9 bg-background text-xs cursor-pointer font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Giờ bắt đầu</Label>
                  <Input
                    type="time"
                    value={startTime}
                    min="08:00"
                    max="20:00"
                    onChange={(e) => handleStartTimeChange(e.target.value)}
                    disabled={isLoading}
                    className="h-9 bg-background text-xs font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Giờ kết thúc dự kiến</Label>
                  <Input
                    type="time"
                    value={endTime}
                    min="08:00"
                    max="20:00"
                    onChange={(e) => {
                      setEndTime(e.target.value);
                      if (fieldErrors.time) {
                        setFieldErrors((prev) => ({ ...prev, time: '' }));
                      }
                    }}
                    disabled={isLoading}
                    className={`h-9 bg-background text-xs font-mono ${
                      fieldErrors.time
                        ? 'border-destructive focus-visible:ring-destructive/30'
                        : ''
                    }`}
                  />
                </div>
              </div>

              {fieldErrors.time && (
                <p className="text-[11px] text-destructive">{fieldErrors.time}</p>
              )}

              {bookingWarning && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                  <span>{bookingWarning}</span>
                </div>
              )}

              {/* Quyền đặc cách của Văn phòng */}
              <div className="rounded-lg border border-amber-500/25 bg-amber-500/5 p-3 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                  <ShieldAlert className="size-3.5 shrink-0" />
                  <span>Quyền đặc cách Văn phòng</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                  <label className="flex items-center gap-2 cursor-pointer text-foreground/90">
                    <Checkbox
                      checked={allowNonWorkingDay}
                      onCheckedChange={(v) => setAllowNonWorkingDay(Boolean(v))}
                      disabled={isLoading}
                    />
                    <span>Cho phép đặt Chủ nhật / Ngày lễ</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-foreground/90">
                    <Checkbox
                      checked={allowOutsideWindow}
                      onCheckedChange={(v) => setAllowOutsideWindow(Boolean(v))}
                      disabled={isLoading}
                    />
                    <span>Vượt khung giờ chuẩn (&lt;45p, ngoài 08–20h, &gt;7 ngày)</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Section 3: Sự cố & Hình thức thanh toán */}
            <div className="space-y-3.5 rounded-xl border border-border/70 bg-muted/20 p-4">
              <div className="flex items-center gap-2 border-b border-border/60 pb-2">
                <FileText className="size-3.5 text-primary" />
                <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
                  3. Ghi chú sự cố &amp; Thanh toán
                </h3>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="hotline-problem" className="text-xs font-medium">
                  Mô tả sự cố &amp; Dặn dò của khách{' '}
                  <span className="font-normal text-muted-foreground">(Tùy chọn)</span>
                </Label>
                <Textarea
                  id="hotline-problem"
                  placeholder="Hiện tượng hư hỏng, tiếng ồn, lưu ý khi tới nhà..."
                  value={problem}
                  onChange={(e) => setProblem(e.target.value)}
                  disabled={isLoading}
                  rows={2}
                  className="bg-background text-xs resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium">
                  Hình thức thanh toán mong muốn
                </Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => setPaymentMethod('CASH')}
                    className={`flex items-center justify-between gap-2.5 rounded-xl border p-3 text-start transition-all cursor-pointer ${
                      paymentMethod === 'CASH'
                        ? 'border-primary bg-primary/10 text-foreground shadow-2xs'
                        : 'border-border bg-background text-muted-foreground hover:bg-muted/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
                          paymentMethod === 'CASH'
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        <Banknote className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-foreground">
                          Tiền mặt
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate">
                          Thanh toán khi thợ sửa xong
                        </div>
                      </div>
                    </div>
                    {paymentMethod === 'CASH' && (
                      <Check className="size-4 shrink-0 text-primary" />
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => setPaymentMethod('BANK_TRANSFER')}
                    className={`flex items-center justify-between gap-2.5 rounded-xl border p-3 text-start transition-all cursor-pointer ${
                      paymentMethod === 'BANK_TRANSFER'
                        ? 'border-primary bg-primary/10 text-foreground shadow-2xs'
                        : 'border-border bg-background text-muted-foreground hover:bg-muted/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
                          paymentMethod === 'BANK_TRANSFER'
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        <Landmark className="size-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-foreground">
                          Chuyển khoản VietQR
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate">
                          Quét mã / chuyển khoản ngân hàng
                        </div>
                      </div>
                    </div>
                    {paymentMethod === 'BANK_TRANSFER' && (
                      <Check className="size-4 shrink-0 text-primary" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="flex items-center justify-end gap-2 border-t border-border/70 bg-muted/20 px-6 py-3.5 shrink-0">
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
              className="gap-1.5 bg-primary text-primary-foreground font-medium"
            >
              {isLoading ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  Đang tạo đơn...
                </>
              ) : (
                <>
                  <PhoneCall className="size-3.5" />
                  Tạo đơn &amp; Tự động gán thợ
                </>
              )}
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
            <AlertDialogCancel
              onClick={() =>
                setHolidayWarning({
                  open: false,
                  title: '',
                  message: '',
                  pendingPayload: null,
                })
              }
            >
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

