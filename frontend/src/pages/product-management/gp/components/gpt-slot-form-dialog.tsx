import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Loader2,
  Save,
  ShoppingCart,
  UserRound,
  Zap,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { parseApiError } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DatePicker } from '@/components/ui/date-picker';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  CustomerPick,
  ShopCustomerPicker,
} from '@/pages/customers/components/customer-picker';
import { ApiErrorBanner } from '@/pages/inventory/components/common';
import { formatDateOnly, todayDateOnly } from '@/pages/inventory/utils';
import {
  useAddGptSlot,
  useGptAccounts,
  useGptTypes,
  useRefreshGptAccount,
  useUpdateGptSlot,
} from '../api';
import {
  SLOT_KIND,
  SalePriceInput,
  salePriceFromApi,
  salePriceToDto,
  slotCustomerName,
} from '../shared';
import type {
  CreateGptSlotDto,
  GptAccount,
  GptSlot,
  GptSlotKind,
} from '../types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: GptAccount;
  /** null → sell a new slot */
  slot: GptSlot | null;
}

type CustomerMode = 'profile' | 'quick';

interface Candidate {
  slotId: number;
  slotNo: number;
  accountId: number;
  accountCode: string;
  customerLabel: string;
  soldAt: string | null;
  kind: GptSlotKind;
  matches: boolean;
}

export function GptSlotFormDialog({ open, onOpenChange, account, slot }: Props) {
  const isEdit = slot !== null;
  const add = useAddGptSlot();
  const update = useUpdateGptSlot();
  const refresh = useRefreshGptAccount();
  const { data: types = [] } = useGptTypes({ enabled: open });
  const defaultPrice = salePriceFromApi(
    account.type
      ? (types.find((t) => t.id === account.type?.id)?.defaultSalePrice ??
         account.type.defaultSalePrice)
      : null,
  );

  const [kind, setKind] = useState<GptSlotKind>('sold');
  const [mode, setMode] = useState<CustomerMode>('profile');
  const [customer, setCustomer] = useState<CustomerPick | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [price, setPrice] = useState('');
  const [soldAt, setSoldAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [warrantyUntil, setWarrantyUntil] = useState('');
  const [note, setNote] = useState('');
  const [replacesSlotId, setReplacesSlotId] = useState('');
  const [noOrigin, setNoOrigin] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setKind(slot?.kind ?? 'sold');
    setMode(slot && !slot.customer && slot.customerName ? 'quick' : 'profile');
    setCustomer(slot?.customer ?? null);
    setCustomerName(slot?.customer ? '' : (slot?.customerName ?? ''));
    setCustomerEmail(slot?.customerEmail ?? '');
    setPrice(slot ? salePriceFromApi(slot.soldPrice) : defaultPrice);
    setSoldAt(slot ? (slot.soldAt ?? '') : todayDateOnly());
    setExpiresAt(slot?.expiresAt ?? '');
    setWarrantyUntil(slot?.warrantyUntil ?? '');
    setNote(slot?.note ?? '');
    setReplacesSlotId(slot?.replacesSlotId ? String(slot.replacesSlotId) : '');
    setNoOrigin(slot?.kind === 'warranty' && !slot.replacesSlotId);
    setShowAll(false);
    setErrors({});
    setApiError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, slot]);

  // Types may load after the dialog opens — fill the suggested SALE price then
  // (create only, still editable, never touches a value the user typed).
  useEffect(() => {
    if (!open || isEdit || !defaultPrice) return;
    setPrice((p) => (p === '' && kind === 'sold' ? defaultPrice : p));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultPrice]);

  const changeKind = (k: GptSlotKind) => {
    setKind(k);
    setErrors((e) => ({ ...e, replacesSlotId: '' }));
    if (k !== 'warranty') {
      // Server rejects replacesSlotId with any other kind.
      setReplacesSlotId('');
      setNoOrigin(false);
    }
    if (k === 'gift' || k === 'warranty') setPrice('0');
    else if (price === '0') setPrice(defaultPrice);
  };

  // ── Warranty origin lookup: scan recent accounts for this customer's slots ──
  const lookupEnabled = open && kind === 'warranty';
  const { data: lookup, isFetching: lookupLoading } = useGptAccounts(
    { page: 1, limit: 100 },
    { enabled: lookupEnabled },
  );

  const candidates = useMemo<Candidate[]>(() => {
    if (!lookupEnabled) return [];
    const accounts = [...(lookup?.items ?? [])];
    if (!accounts.some((a) => a.id === account.id)) accounts.push(account);
    const name = (mode === 'quick' ? customerName : customer?.fullName ?? '')
      .trim()
      .toLowerCase();
    const email = customerEmail.trim().toLowerCase();
    const list: Candidate[] = [];
    for (const a of accounts) {
      for (const s of a.slots ?? []) {
        if (slot && s.id === slot.id) continue;
        const sName = (slotCustomerName(s) ?? '').toLowerCase();
        const matches =
          (customer && s.customer?.id === customer.id) ||
          (!!email && (s.customerEmail ?? '').toLowerCase() === email) ||
          (!!name && sName === name);
        list.push({
          slotId: s.id,
          slotNo: s.slotNo,
          accountId: a.id,
          accountCode: a.item.code,
          customerLabel: slotCustomerName(s) ?? s.customerEmail ?? 'Chưa rõ khách',
          soldAt: s.soldAt,
          kind: s.kind,
          matches: !!matches,
        });
      }
    }
    // Matching first, then paid slots, then newest
    return list.sort(
      (x, y) =>
        Number(y.matches) - Number(x.matches) ||
        Number(y.kind === 'sold') - Number(x.kind === 'sold') ||
        (y.soldAt ?? '').localeCompare(x.soldAt ?? ''),
    );
  }, [lookupEnabled, lookup, account, slot, mode, customer, customerName, customerEmail]);

  const matching = candidates.filter((c) => c.matches);
  const shown = showAll || matching.length === 0 ? candidates : matching;

  // Prefill: the customer's paid slot on ANOTHER account is almost always the origin.
  useEffect(() => {
    if (!lookupEnabled || replacesSlotId || noOrigin) return;
    const best =
      matching.find((c) => c.kind === 'sold' && c.accountId !== account.id) ??
      matching[0];
    if (best) setReplacesSlotId(String(best.slotId));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lookupEnabled, matching.length, customer?.id]);

  const accountExpires = account.item.expiresAt;
  const outlivesAccount =
    !!expiresAt && !!accountExpires && expiresAt > accountExpires;
  const busy = add.isPending || update.isPending;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);
    const errs: Record<string, string> = {};
    if (soldAt && expiresAt && expiresAt < soldAt)
      errs.expiresAt = 'Ngày hết hạn phải sau ngày bán.';
    if (soldAt && warrantyUntil && warrantyUntil < soldAt)
      errs.warrantyUntil = 'Hạn bảo hành phải sau ngày bán.';
    if (kind === 'warranty' && !replacesSlotId && !noOrigin)
      errs.replacesSlotId =
        'Chọn chỗ gốc khách đã trả tiền — hoặc tick "đơn cũ, không có chỗ gốc".';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const useProfile = mode === 'profile';
    const dto: CreateGptSlotDto = {
      kind,
      customerId: useProfile ? (customer?.id ?? null) : null,
      customerName: useProfile ? null : customerName.trim() || null,
      customerEmail: customerEmail.trim() || null,
      soldPrice: salePriceToDto(price),
      soldAt: soldAt || null,
      expiresAt: expiresAt || null,
      warrantyUntil: warrantyUntil || null,
      note: note.trim() || null,
    };
    if (kind === 'warranty') {
      dto.replacesSlotId = replacesSlotId ? Number(replacesSlotId) : null;
    } else if (isEdit && slot?.replacesSlotId) {
      // Kind changed away from warranty → link must be cleared explicitly.
      dto.replacesSlotId = null;
    }
    if (!isEdit) {
      // Don't send nulls on create for fields the user never touched.
      (Object.keys(dto) as (keyof CreateGptSlotDto)[]).forEach((k) => {
        if (dto[k] === null) delete dto[k];
      });
    }

    try {
      if (isEdit && slot) {
        await update.mutateAsync({ id: account.id, slotId: slot.id, dto });
        toast.success(`Đã cập nhật chỗ #${slot.slotNo}`);
      } else {
        const updated = await add.mutateAsync({ id: account.id, dto });
        const newest = [...updated.slots].sort((a, b) => b.id - a.id)[0];
        toast.success(
          newest
            ? `Đã bán chỗ #${newest.slotNo} trên ${updated.item.code}`
            : `Đã bán một chỗ trên ${updated.item.code}`,
        );
      }
      onOpenChange(false);
    } catch (err) {
      const e = parseApiError(err);
      switch (e.code) {
        case 'GPT_SLOT_LIMIT_REACHED':
          await refresh(account.id);
          setApiError(`${e.message} — đã tải lại số chỗ mới nhất.`);
          return;
        case 'GPT_SLOT_TAKEN':
          await refresh(account.id);
          setApiError(`${e.message} Bấm lưu lại để thử tiếp.`);
          return;
        case 'GPT_SLOT_BAD_CUSTOMER':
          setErrors({ customer: e.message });
          return;
        case 'GPT_SLOT_BAD_DATES':
          setErrors({ expiresAt: e.message });
          return;
        case 'GPT_SLOT_BAD_KIND':
          setErrors({ kind: e.message });
          return;
        case 'GPT_SLOT_REPLACES_NOT_ALLOWED':
        case 'GPT_SLOT_BAD_REPLACES':
          setErrors({ replacesSlotId: e.message });
          return;
        default:
          setApiError(e.message);
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] max-w-2xl flex-col">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle className="flex items-center gap-2 text-base">
            <ShoppingCart className="size-4 text-primary" />
            {isEdit ? `Sửa chỗ #${slot?.slotNo}` : 'Bán một chỗ'}
            <span className="font-mono text-sm text-muted-foreground">
              · {account.item.code}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            {isEdit
              ? 'Sửa thông tin lượt bán này.'
              : `Còn ${account.freeSlots}/${account.maxSlots} chỗ trống.`}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="contents">
          <DialogBody className="flex-1 space-y-4 overflow-y-auto py-4">
            <ApiErrorBanner message={apiError} />

            {/* ── Kind ── */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Loại chỗ</Label>
              <div role="radiogroup" className="grid grid-cols-3 gap-2">
                {(Object.keys(SLOT_KIND) as GptSlotKind[]).map((k) => {
                  const meta = SLOT_KIND[k];
                  const Icon = meta.icon;
                  const active = kind === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => changeKind(k)}
                      className={cn(
                        'flex flex-col items-start gap-0.5 rounded-lg border p-2.5 text-left transition-all',
                        active
                          ? cn(meta.className, 'ring-2 ring-current/20')
                          : 'border-border hover:border-primary/30',
                      )}
                    >
                      <span className="flex items-center gap-1.5 text-xs font-semibold">
                        <Icon className="size-3.5" /> {meta.label}
                      </span>
                      <span className="text-[10px] leading-snug opacity-80">
                        {meta.hint}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ── Customer (two valid paths, or none) ── */}
            <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-3">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Khách hàng</Label>
                <div className="inline-flex rounded-md border border-border bg-background p-0.5">
                  {(
                    [
                      ['profile', 'Chọn từ hồ sơ', UserRound],
                      ['quick', 'Gõ nhanh tên', Zap],
                    ] as const
                  ).map(([m, label, Icon]) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMode(m)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors',
                        mode === m
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      <Icon className="size-3" /> {label}
                    </button>
                  ))}
                </div>
              </div>
              {mode === 'profile' ? (
                <ShopCustomerPicker
                  id="slot-customer"
                  value={customer}
                  onChange={setCustomer}
                  invalid={!!errors.customer}
                />
              ) : (
                <Input
                  id="slot-customer-name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Tên khách / tên Facebook…"
                  className="h-9 text-xs"
                />
              )}
              {errors.customer ? (
                <p className="text-[11px] text-destructive">{errors.customer}</p>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  Để trống cũng được — ghi nhận “chỗ này đã share” khi chưa kịp
                  hỏi tên.
                </p>
              )}
              <div className="space-y-1.5 pt-1">
                <Label htmlFor="slot-email" className="text-xs">
                  Email khách dùng
                </Label>
                <Input
                  id="slot-email"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="khach@gmail.com"
                  className="h-9 font-mono text-xs"
                />
              </div>
            </div>

            {/* ── Warranty origin ── */}
            {kind === 'warranty' && (
              <div className="space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="slot-replaces" className="text-xs font-semibold text-amber-800 dark:text-amber-200">
                    Bảo hành cho chỗ cũ nào? <span className="text-destructive">*</span>
                  </Label>
                  {matching.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowAll((v) => !v)}
                      className="text-[11px] font-medium text-primary hover:underline"
                    >
                      {showAll ? 'Chỉ chỗ của khách này' : 'Xem mọi chỗ'}
                    </button>
                  )}
                </div>
                <Select
                  value={replacesSlotId}
                  onValueChange={(v) => {
                    setReplacesSlotId(v);
                    setNoOrigin(false);
                  }}
                  disabled={noOrigin}
                >
                  <SelectTrigger
                    id="slot-replaces"
                    className="h-9 bg-background text-xs"
                    aria-invalid={!!errors.replacesSlotId || undefined}
                  >
                    <SelectValue
                      placeholder={
                        lookupLoading ? 'Đang tra chỗ cũ…' : 'Chọn chỗ gốc khách đã trả tiền'
                      }
                    />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {shown.map((c) => (
                      <SelectItem key={c.slotId} value={String(c.slotId)}>
                        <span className="inline-flex items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-primary">
                            {c.accountCode} #{c.slotNo}
                          </span>
                          <span className="truncate">{c.customerLabel}</span>
                          {c.soldAt && (
                            <span className="text-[10px] text-muted-foreground">
                              {formatDateOnly(c.soldAt)}
                            </span>
                          )}
                          {c.kind !== 'sold' && (
                            <span className="text-[10px] text-muted-foreground">
                              ({SLOT_KIND[c.kind].label})
                            </span>
                          )}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.replacesSlotId ? (
                  <p className="text-[11px] text-destructive">{errors.replacesSlotId}</p>
                ) : (
                  <p className="text-[11px] text-amber-800/80 dark:text-amber-200/80">
                    {matching.length > 0
                      ? `Tìm thấy ${matching.length} chỗ của khách này — đã chọn sẵn chỗ có trả tiền.`
                      : 'Không thấy chỗ nào khớp khách này trong 100 tài khoản gần nhất. Chọn tay bên dưới.'}{' '}
                    Thiếu đường nối này thì khoản tiền khách đã trả sẽ mất dấu.
                  </p>
                )}
                <label className="flex cursor-pointer items-center gap-2 text-[11px] text-muted-foreground">
                  <Checkbox
                    checked={noOrigin}
                    onCheckedChange={(v) => {
                      setNoOrigin(v === true);
                      if (v === true) setReplacesSlotId('');
                    }}
                  />
                  Đơn bán từ trước khi có hệ thống — không có chỗ gốc để nối
                </label>
              </div>
            )}

            {/* ── Price ── */}
            <div className="space-y-1.5">
              <Label htmlFor="slot-price" className="text-xs font-semibold">
                Giá bán
              </Label>
              <SalePriceInput id="slot-price" value={price} onChange={setPrice} />
              {kind === 'sold' && defaultPrice && price !== defaultPrice && (
                <button
                  type="button"
                  className="px-1 text-[11px] text-primary hover:underline"
                  onClick={() => setPrice(defaultPrice)}
                >
                  Dùng giá gợi ý của loại ({Number(defaultPrice).toLocaleString('vi-VN')} ₫)
                </button>
              )}
            </div>

            {/* ── Dates: three different deadlines ── */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="slot-sold-at" className="text-xs font-semibold">
                  Ngày bán
                </Label>
                <DatePicker
                  id="slot-sold-at"
                  value={soldAt}
                  onChange={setSoldAt}
                  clearable
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="slot-expires" className="text-xs font-semibold">
                  Khách dùng tới
                </Label>
                <DatePicker
                  id="slot-expires"
                  value={expiresAt}
                  onChange={setExpiresAt}
                  min={soldAt || undefined}
                  clearable
                  invalid={!!errors.expiresAt}
                  className="h-9 text-xs"
                />
                {errors.expiresAt && (
                  <p className="text-[11px] text-destructive">{errors.expiresAt}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="slot-warranty" className="text-xs font-semibold">
                  Shop bảo hành tới
                </Label>
                <DatePicker
                  id="slot-warranty"
                  value={warrantyUntil}
                  onChange={setWarrantyUntil}
                  min={soldAt || undefined}
                  clearable
                  invalid={!!errors.warrantyUntil}
                  className="h-9 text-xs"
                />
                {errors.warrantyUntil && (
                  <p className="text-[11px] text-destructive">{errors.warrantyUntil}</p>
                )}
              </div>
            </div>
            {outlivesAccount && (
              <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                <span>
                  Khách dùng tới <strong>{formatDateOnly(expiresAt)}</strong> nhưng
                  tài khoản hết hạn <strong>{formatDateOnly(accountExpires)}</strong>.
                  Vẫn lưu được (nếu sẽ gia hạn acc), nhưng nếu không gia hạn thì
                  chắc chắn phải đền.
                </span>
              </div>
            )}
            {!accountExpires && (
              <p className="text-[11px] text-muted-foreground">
                Tài khoản chưa có hạn ở màn Nhập hàng — không kiểm tra được hạn
                khách có vượt hạn acc hay không.
              </p>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="slot-note" className="text-xs font-semibold">
                Ghi chú
              </Label>
              <Textarea
                id="slot-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="resize-none text-xs"
              />
            </div>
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
              {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
              {isEdit ? 'Lưu thay đổi' : 'Bán chỗ này'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
