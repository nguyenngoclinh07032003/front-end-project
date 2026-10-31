import { useEffect, useState } from 'react';
import { Loader2, Save, UserPlus, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useCreateShopCustomer, useUpdateShopCustomer } from '../api';
import type { ShopCustomer, UpdateShopCustomerDto } from '../types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null → create */
  customer: ShopCustomer | null;
}

export function CustomerFormDialog({ open, onOpenChange, customer }: Props) {
  const isEdit = customer !== null;
  const create = useCreateShopCustomer();
  const update = useUpdateShopCustomer();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [contact, setContact] = useState('');
  const [note, setNote] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setFullName(customer?.fullName ?? '');
    setPhone(customer?.phone ?? '');
    setContact(customer?.contact ?? '');
    setNote(customer?.note ?? '');
    setIsActive(customer?.isActive ?? true);
    setErrors({});
    setApiError(null);
  }, [open, customer]);

  const busy = create.isPending || update.isPending;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);
    const next: Record<string, string> = {};
    if (!fullName.trim()) next.fullName = 'Nhập tên khách';
    if (phone.trim() && !/^[0-9+\s.-]{6,20}$/.test(phone.trim()))
      next.phone = 'Số điện thoại không hợp lệ';
    setErrors(next);
    if (Object.keys(next).length) return;

    const body = {
      fullName: fullName.trim(),
      // Empty phone → null: many customers may have no phone (no uniqueness clash).
      phone: phone.trim() || null,
      contact: contact.trim() || null,
      note: note.trim() || null,
      isActive,
    };

    try {
      if (isEdit && customer) {
        const dto: UpdateShopCustomerDto = {};
        if (body.fullName !== customer.fullName) dto.fullName = body.fullName;
        if (body.phone !== (customer.phone ?? null)) dto.phone = body.phone;
        if (body.contact !== (customer.contact ?? null)) dto.contact = body.contact;
        if (body.note !== (customer.note ?? null)) dto.note = body.note;
        if (body.isActive !== customer.isActive) dto.isActive = body.isActive;
        if (Object.keys(dto).length === 0) {
          toast.info('Bạn chưa thay đổi gì.');
          return;
        }
        await update.mutateAsync({ id: customer.id, dto });
        toast.success(`Đã cập nhật khách ${body.fullName}`);
      } else {
        await create.mutateAsync(body);
        toast.success(`Đã thêm khách ${body.fullName}`);
      }
      onOpenChange(false);
    } catch (err) {
      const e = parseApiError(err);
      if (e.code === 'DUPLICATE_RESOURCE' || e.details?.fields?.includes('phone')) {
        setErrors({ phone: 'Số điện thoại này đã thuộc về một khách khác.' });
        return;
      }
      setApiError(e.message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle className="flex items-center gap-2 text-base">
            {isEdit ? (
              <>
                <UserRound className="size-4 text-primary" /> Sửa khách hàng
              </>
            ) : (
              <>
                <UserPlus className="size-4 text-primary" /> Thêm khách hàng
              </>
            )}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Khách mua hàng của shop. Có thể để trống SĐT nếu khách chỉ để lại
            tên Facebook / Zalo.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="contents">
          <DialogBody className="space-y-4 py-4">
            {apiError && (
              <div className="rounded-lg border border-destructive/25 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {apiError}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="customer-name" className="text-xs font-semibold">
                Tên khách <span className="text-destructive">*</span>
              </Label>
              <Input
                id="customer-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="VD: Nguyễn Văn A"
                className="h-9 text-xs"
                aria-invalid={!!errors.fullName || undefined}
              />
              {errors.fullName && (
                <p className="text-[11px] text-destructive">{errors.fullName}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="customer-phone" className="text-xs font-semibold">
                  Số điện thoại{' '}
                  <span className="font-normal text-muted-foreground">(tuỳ chọn)</span>
                </Label>
                <Input
                  id="customer-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0988 000 111"
                  inputMode="tel"
                  className="h-9 font-mono text-xs"
                  aria-invalid={!!errors.phone || undefined}
                />
                {errors.phone ? (
                  <p className="text-[11px] text-destructive">{errors.phone}</p>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    Không được trùng với khách khác.
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="customer-contact" className="text-xs font-semibold">
                  Liên hệ khác
                </Label>
                <Input
                  id="customer-contact"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="zalo: 0988…, fb: …"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="customer-note" className="text-xs font-semibold">
                Ghi chú
              </Label>
              <Textarea
                id="customer-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="resize-none text-xs"
                placeholder="Khách quen, hay mua gói 129…"
              />
            </div>

            {isEdit && (
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2.5 text-xs">
                <span>
                  <span className="font-semibold">Đang hoạt động</span>
                  <span className="block text-[11px] text-muted-foreground">
                    Tắt để ẩn khách khỏi ô chọn khi bán hàng. Lịch sử vẫn giữ.
                  </span>
                </span>
                <Switch checked={isActive} onCheckedChange={setIsActive} />
              </label>
            )}
          </DialogBody>

          <DialogFooter className="border-t border-border pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-xs"
              disabled={busy}
              onClick={() => onOpenChange(false)}
            >
              Huỷ
            </Button>
            <Button type="submit" size="sm" className="gap-1.5 text-xs" disabled={busy}>
              {busy ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              {isEdit ? 'Lưu thay đổi' : 'Thêm khách'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
