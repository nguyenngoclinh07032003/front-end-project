import { useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Info, Loader2, PackagePlus, Pencil, Save, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { z } from 'zod';
import { parseApiError } from '@/lib/api-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
  useCreateInventoryItem,
  useInventoryProducts,
  useNextItemCode,
  useUpdateInventoryItem,
} from '../../api';
import { ITEM_STATUS, entries } from '../../constants';
import type {
  CreateItemDto,
  InventoryItem,
  ItemIdentityRef,
  ItemStatus,
  UpdateItemDto,
} from '../../types';
import { stripProductPrefix, todayDateOnly } from '../../utils';
import {
  CostPriceInput,
  CostPriceValue,
  costPriceToDto,
  costPriceValueFromApi,
} from '../../components/cost-price';
import {
  ApiErrorBanner,
  LockedField,
  LockedFieldsNote,
} from '../../components/common';
import { IdentityPicker } from '../../components/identity-picker';

const schema = z.object({
  productId: z.number().int(),
  /** Part AFTER the product prefix. Optional in create mode when auto-generating. */
  codeSuffix: z.string(),
  identity: z.custom<ItemIdentityRef | null>(),
  /** "Nội dung" — required when product.setup.hasIdentity === false. */
  title: z.string().max(255, 'Tối đa 255 ký tự'),
  purchasedAt: z.string(),
  durationMonths: z.string().regex(/^\d*$/, 'Chỉ nhập số tháng (số nguyên)'),
  durationLabel: z.string().max(50, 'Tối đa 50 ký tự'),
  expiresAt: z.string(),
  costPrice: z.custom<CostPriceValue>(),
  status: z.custom<ItemStatus>(),
  note: z.string().max(1000, 'Tối đa 1000 ký tự'),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null → create mode */
  item: InventoryItem | null;
  /** Pre-select a product in create mode */
  defaultProductId?: number;
}

const durationLabelFor = (months: number) =>
  months > 0 && months % 12 === 0 ? `${months / 12} năm` : `${months} tháng`;

export function ItemFormDialog({
  open,
  onOpenChange,
  item,
  defaultProductId,
}: Props) {
  const isEdit = item !== null;
  const createItem = useCreateInventoryItem();
  const updateItem = useUpdateInventoryItem();
  const { data: products = [], isLoading: productsLoading } =
    useInventoryProducts({ enabled: open });
  const codeInputRef = useRef<HTMLInputElement | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isManualCode, setIsManualCode] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: emptyValues(defaultProductId),
  });
  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    clearErrors,
    watch,
    formState: { errors, isSubmitting, dirtyFields },
  } = form;

  useEffect(() => {
    if (!open) return;
    setApiError(null);
    setIsManualCode(false);
    reset(item ? valuesFromItem(item) : emptyValues(defaultProductId));
  }, [open, item, defaultProductId, reset]);

  const productId = watch('productId');
  const product = useMemo(
    () => products.find((p) => p.id === productId) ?? null,
    [products, productId],
  );
  const setup = product?.setup ?? null;
  const prefix = isEdit ? '' : (product?.code ?? '');

  // Next code query for display preview only (Gợi ý ≠ giữ chỗ)
  const { data: nextCodeRaw, isFetching: isLoadingNextCode } = useNextItemCode(
    !isEdit && productId ? productId : null,
    { enabled: open && !isEdit && Boolean(productId) },
  );
  // Never show a stale suggestion (e.g. reopening right after a save, or a
  // cached value from another product) while a fresh one is being fetched.
  const nextCodeData = isLoadingNextCode ? undefined : nextCodeRaw;

  // Prefill duration from setup when the product changes (create only, and
  // only if the user hasn't typed their own value).
  useEffect(() => {
    if (isEdit || !setup?.defaultDurationMonths) return;
    if (!dirtyFields.durationMonths) {
      setValue('durationMonths', String(setup.defaultDurationMonths));
    }
    if (!dirtyFields.durationLabel) {
      setValue('durationLabel', durationLabelFor(setup.defaultDurationMonths));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEdit, product?.id]);

  // Products default to having an identity; only an explicit `false`
  // (CDK, ĐƠN KHÁC) hides the email picker. Never hardcode a list of kinds.
  const hasIdentity = setup?.hasIdentity !== false;
  const titlePlaceholder = hasIdentity
    ? 'Để trống thì hiện email'
    : product?.kind === 'code'
      ? 'Key gì, dùng cho đâu?'
      : 'Trả cho ai, vì sao mất tiền?';

  // Re-run the identity decision whenever the product changes: switching to
  // a no-identity product must DROP any email already picked so it is never sent.
  useEffect(() => {
    if (!hasIdentity) {
      setValue('identity', null);
      clearErrors('identity');
    } else {
      clearErrors('title');
    }
  }, [hasIdentity, setValue, clearErrors]);

  const onSubmit = async (v: FormValues) => {
    setApiError(null);

    // ── client-side checks that need context ──
    let hasError = false;
    if (!isEdit) {
      if (!v.productId) {
        setError('productId', { message: 'Chọn mặt hàng' });
        hasError = true;
      }
      if (isManualCode) {
        const trimmedSuffix = v.codeSuffix?.trim() ?? '';
        if (!trimmedSuffix) {
          setError('codeSuffix', { message: 'Nhập phần số của mã hoặc dùng mã tự động' });
          hasError = true;
        } else if (/^[A-Za-z]/.test(trimmedSuffix) || /\s/.test(trimmedSuffix)) {
          setError('codeSuffix', {
            message: `Phần chữ của mã phải đúng bằng '${prefix}'. Chỉ gõ phần sau (VD: 396).`,
          });
          hasError = true;
        }
      }
    }
    if (hasIdentity && setup?.requiresHotmail && !v.identity) {
      setError('identity', {
        message: 'Mặt hàng này bắt buộc chọn email nguồn.',
      });
      hasError = true;
    }
    if (!hasIdentity && !v.title.trim()) {
      setError('title', {
        message:
          product?.kind === 'code'
            ? 'Nhập nội dung: key gì, dùng cho đâu.'
            : 'Nhập nội dung: trả cho ai, vì sao mất tiền.',
      });
      hasError = true;
    }
    if (v.costPrice.mode === 'priced' && !v.costPrice.amount) {
      setError('costPrice', {
        message: 'Nhập số tiền, hoặc chọn "Chưa biết giá".',
      });
      hasError = true;
    }
    if (hasError) return;

    const common = {
      // No-identity products must never carry an identityId.
      identityId: hasIdentity ? (v.identity?.id ?? null) : null,
      title: v.title.trim() || null,
      purchasedAt: v.purchasedAt || null,
      durationMonths: v.durationMonths ? Number(v.durationMonths) : null,
      durationLabel: v.durationLabel.trim() || null,
      costPrice: costPriceToDto(v.costPrice),
      status: v.status,
      note: v.note.trim() || null,
    };

    try {
      if (isEdit && item) {
        const dto: UpdateItemDto = diffItem(item, {
          ...common,
          expiresAt: v.expiresAt || null,
        });
        if (Object.keys(dto).length === 0) {
          toast.info('Bạn chưa thay đổi gì.');
          return;
        }
        await updateItem.mutateAsync({ id: item.id, dto });
        toast.success(`Đã cập nhật ${item.code}`);
      } else {
        const trimmedSuffix = v.codeSuffix?.trim() ?? '';
        const manualCode =
          isManualCode && trimmedSuffix ? `${prefix}${trimmedSuffix}` : undefined;

        const { identityId, ...rest } = common;
        const dto: CreateItemDto = {
          productId: v.productId,
          ...(manualCode ? { code: manualCode } : {}),
          ...rest,
          // Omit identityId entirely when the product has no identity.
          ...(hasIdentity ? { identityId } : {}),
          // Only send expiresAt when the user explicitly set it.
          ...(v.expiresAt ? { expiresAt: v.expiresAt } : {}),
        };
        const created = await createItem.mutateAsync(dto);
        toast.success(`Đã nhập ${created.code} vào kho`);
      }
      onOpenChange(false);
    } catch (err) {
      const e = parseApiError(err);
      // `code` decides BEHAVIOUR; `message` is shown verbatim.
      // Code errors only make sense when the user typed the code themselves —
      // in auto mode we never send `code`, the server generates it on save.
      if (
        isManualCode &&
        (e.code === 'INVENTORY_ITEM_CODE_PREFIX_MISMATCH' ||
          e.code === 'DUPLICATE_RESOURCE' ||
          e.details?.fields?.includes('code'))
      ) {
        setError('codeSuffix', { message: e.message });
        setTimeout(() => codeInputRef.current?.focus(), 50);
        return;
      }
      if (e.code === 'INVENTORY_ITEM_TITLE_REQUIRED') {
        setError('title', { message: e.message });
        return;
      }
      if (e.code === 'INVENTORY_ITEM_IDENTITY_NOT_ALLOWED') {
        setValue('identity', null);
        setApiError(e.message);
        return;
      }
      setApiError(e.message);
    }
  };

  const busy = isSubmitting;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] max-w-2xl flex-col">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle className="flex items-center gap-2 text-base">
            {isEdit ? (
              <>
                <Pencil className="size-4 text-primary" /> Sửa món hàng{' '}
                <span className="font-mono">{item?.code}</span>
              </>
            ) : (
              <>
                <PackagePlus className="size-4 text-primary" /> Nhập hàng vào
                kho
              </>
            )}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {isEdit
              ? 'Cập nhật thông tin của một lần nhập. Mã và mặt hàng không đổi được.'
              : 'Mỗi dòng là một lần nhập về. Chọn mặt hàng — mã sẽ tự có tiền tố.'}
          </DialogDescription>
        </DialogHeader>

        <form
          id="inventory-item-form"
          onSubmit={handleSubmit(onSubmit)}
          className="contents"
        >
          <DialogBody className="flex-1 space-y-4 overflow-y-auto py-4">
            <ApiErrorBanner message={apiError} />

            {/* ── Identity of the record ── */}
            {isEdit && item ? (
              <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <LockedField label="Mã món hàng">{item.code}</LockedField>
                  <LockedField label="Mặt hàng">
                    {item.product.code} · {item.product.name}
                  </LockedField>
                </div>
                <LockedFieldsNote />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="item-product" className="text-xs font-semibold">
                    Mặt hàng <span className="text-destructive">*</span>
                  </Label>
                  <Controller
                    control={control}
                    name="productId"
                    render={({ field }) => (
                      <Select
                        value={field.value ? String(field.value) : ''}
                        onValueChange={(val) => field.onChange(Number(val))}
                        disabled={productsLoading}
                      >
                        <SelectTrigger
                          id="item-product"
                          className="h-9 text-xs"
                          aria-invalid={!!errors.productId || undefined}
                        >
                          <SelectValue
                            placeholder={
                              productsLoading ? 'Đang tải…' : 'Chọn mặt hàng'
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {products.map((p) => (
                            <SelectItem key={p.id} value={String(p.id)}>
                              <span className="inline-flex items-center gap-2">
                                <span className="w-10 font-mono text-[11px] font-bold text-primary">
                                  {p.code}
                                </span>
                                {p.name}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {errors.productId && (
                    <p className="text-[11px] text-destructive">
                      {errors.productId.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="item-code" className="text-xs font-semibold">
                      Mã món hàng
                    </Label>
                    {prefix && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsManualCode((prev) => {
                            const next = !prev;
                            if (!next) {
                              setValue('codeSuffix', '');
                              clearErrors('codeSuffix');
                            }
                            return next;
                          });
                        }}
                        className="text-[11px] font-medium text-primary transition-colors hover:underline"
                      >
                        {isManualCode ? 'Dùng mã tự động' : 'Tự nhập mã'}
                      </button>
                    )}
                  </div>

                  {!isManualCode ? (
                    <>
                      <div className="flex h-9 items-center justify-between rounded-md border border-dashed border-input bg-muted/30 px-3 text-xs">
                        <div className="flex items-center gap-2">
                          <Sparkles className="size-3.5 text-primary shrink-0" />
                          <span className="font-mono text-muted-foreground">
                            {isLoadingNextCode ? (
                              <span className="inline-flex items-center gap-1.5">
                                <Loader2 className="size-3 animate-spin" /> Đang lấy mã gợi ý…
                              </span>
                            ) : nextCodeData?.code ? (
                              <>
                                Dự kiến:{' '}
                                <strong className="font-bold text-foreground">
                                  {nextCodeData.code}
                                </strong>
                              </>
                            ) : prefix ? (
                              'Tự động cấp mã khi lưu'
                            ) : (
                              'Chọn mặt hàng trước'
                            )}
                          </span>
                        </div>
                        <Badge
                          variant="outline"
                          className="border-primary/30 bg-primary/5 text-[10px] text-primary"
                        >
                          Tự động cấp
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {nextCodeData?.code ? (
                          <>
                            Để trống, hệ thống tự cấp mã — dự kiến{' '}
                            <strong className="font-mono font-semibold text-foreground">
                              {nextCodeData.code}
                            </strong>
                            .
                          </>
                        ) : (
                          'Để trống, hệ thống tự cấp mã khi lưu.'
                        )}
                      </p>
                    </>
                  ) : (
                    <>
                      <div
                        className={`flex h-9 items-stretch overflow-hidden rounded-md border bg-background shadow-xs focus-within:ring-[3px] focus-within:ring-ring/30 ${
                          errors.codeSuffix
                            ? 'border-destructive/60'
                            : 'border-input focus-within:border-ring'
                        }`}
                      >
                        <span
                          className={`flex min-w-12 items-center justify-center border-r border-input px-2.5 font-mono text-xs font-bold ${
                            prefix
                              ? 'bg-primary/10 text-primary'
                              : 'bg-muted text-muted-foreground'
                          }`}
                          title="Tiền tố = mã mặt hàng (tự điền)"
                        >
                          {prefix || '—'}
                        </span>
                        {(() => {
                          const { ref, onChange, ...rest } = register('codeSuffix');
                          return (
                            <input
                              id="item-code"
                              autoComplete="off"
                              disabled={!prefix}
                              placeholder={
                                nextCodeData?.code
                                  ? stripProductPrefix(nextCodeData.code, prefix)
                                  : prefix
                                    ? '396'
                                    : 'Chọn mặt hàng trước'
                              }
                              className="min-w-0 flex-1 bg-transparent px-2.5 font-mono text-xs uppercase outline-none placeholder:normal-case placeholder:text-muted-foreground/70 disabled:cursor-not-allowed"
                              ref={(el) => {
                                ref(el);
                                codeInputRef.current = el;
                              }}
                              onChange={(e) => {
                                // Accept pasted full codes ("GP396") → keep suffix only
                                e.target.value = stripProductPrefix(
                                  e.target.value,
                                  prefix,
                                );
                                onChange(e);
                              }}
                              {...rest}
                            />
                          );
                        })()}
                      </div>
                      {errors.codeSuffix ? (
                        <p className="text-[11px] text-destructive">
                          {errors.codeSuffix.message}
                        </p>
                      ) : (
                        prefix && (
                          <p className="text-[11px] text-muted-foreground">
                            Chỉ gõ phần số. Mã đầy đủ:{' '}
                            <strong className="font-mono text-foreground">
                              {prefix}
                              {watch('codeSuffix') || '…'}
                            </strong>
                          </p>
                        )
                      )}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* ── Source email (hidden for products without an identity) ── */}
            {hasIdentity && (
            <div className="space-y-1.5">
              <Label htmlFor="item-identity" className="text-xs font-semibold">
                Email / tài khoản nguồn{' '}
                {setup?.requiresHotmail ? (
                  <span className="text-destructive">*</span>
                ) : (
                  <span className="font-normal text-muted-foreground">
                    (tuỳ chọn)
                  </span>
                )}
              </Label>
              <Controller
                control={control}
                name="identity"
                render={({ field }) => (
                  <IdentityPicker
                    id="item-identity"
                    value={field.value}
                    onChange={field.onChange}
                    provider={setup?.requiresHotmail ? 'hotmail' : undefined}
                    invalid={!!errors.identity}
                  />
                )}
              />
              {errors.identity ? (
                <p className="text-[11px] text-destructive">
                  {errors.identity.message as string}
                </p>
              ) : (
                setup?.requiresHotmail && (
                  <p className="text-[11px] text-muted-foreground">
                    Mặt hàng này cần một email Hotmail nguồn — danh sách đã lọc
                    sẵn Hotmail.
                  </p>
                )
              )}
            </div>
            )}

            {/* ── Nội dung (title) ── */}
            <div className="space-y-1.5">
              <Label htmlFor="item-title" className="text-xs font-semibold">
                Nội dung{' '}
                {hasIdentity ? (
                  <span className="font-normal text-muted-foreground">
                    (tuỳ chọn)
                  </span>
                ) : (
                  <span className="text-destructive">*</span>
                )}
              </Label>
              <Input
                id="item-title"
                placeholder={titlePlaceholder}
                className="h-9 text-xs"
                aria-invalid={!!errors.title || undefined}
                {...register('title')}
              />
              {errors.title ? (
                <p className="text-[11px] text-destructive">
                  {errors.title.message}
                </p>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  {hasIdentity
                    ? 'Hiển thị ở cột “Nội dung” của bảng. Để trống thì bảng lấy email nguồn.'
                    : 'Mặt hàng này không gắn email — nội dung chính là thứ để nhận ra dòng này.'}
                </p>
              )}
            </div>

            {/* ── Dates & duration ── */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="item-purchased" className="text-xs font-semibold">
                  Ngày nhập
                </Label>
                <Controller
                  control={control}
                  name="purchasedAt"
                  render={({ field }) => (
                    <DatePicker
                      id="item-purchased"
                      value={field.value}
                      onChange={field.onChange}
                      clearable
                      className="h-9 text-xs"
                    />
                  )}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="item-months" className="text-xs font-semibold">
                  Thời hạn (tháng)
                </Label>
                <Input
                  id="item-months"
                  inputMode="numeric"
                  placeholder="12"
                  className="h-9 font-mono text-xs"
                  {...register('durationMonths', {
                    onChange: (e) => {
                      const m = Number(e.target.value);
                      if (m > 0 && !dirtyFields.durationLabel) {
                        setValue('durationLabel', durationLabelFor(m));
                      }
                    },
                  })}
                />
                {errors.durationMonths && (
                  <p className="text-[11px] text-destructive">
                    {errors.durationMonths.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="item-dlabel" className="text-xs font-semibold">
                  Nhãn thời hạn
                </Label>
                <Input
                  id="item-dlabel"
                  placeholder="1 năm"
                  className="h-9 text-xs"
                  {...register('durationLabel')}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="item-expires" className="text-xs font-semibold">
                  Hạn sử dụng
                </Label>
                <Controller
                  control={control}
                  name="expiresAt"
                  render={({ field }) => (
                    <DatePicker
                      id="item-expires"
                      value={field.value}
                      onChange={field.onChange}
                      clearable
                      placeholder="Để trống nếu chưa biết"
                      className="h-9 text-xs"
                    />
                  )}
                />
                <p className="text-[11px] text-muted-foreground">
                  Hàng không có hạn sẽ không hiện ở màn “Sắp hết hạn”.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="item-status" className="text-xs font-semibold">
                  Trạng thái
                </Label>
                <Controller
                  control={control}
                  name="status"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="item-status" className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {entries(ITEM_STATUS).map(([k, m]) => (
                          <SelectItem key={k} value={k}>
                            {m.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>

            {/* ── Cost ── */}
            <div className="space-y-1.5 rounded-lg border border-border bg-muted/20 p-3">
              <Label htmlFor="item-cost" className="text-xs font-semibold">
                Giá vốn (đồng)
              </Label>
              <Controller
                control={control}
                name="costPrice"
                render={({ field }) => (
                  <CostPriceInput
                    id="item-cost"
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.costPrice?.message as string | undefined}
                  />
                )}
              />
            </div>

            {/* ── Note (+ setup-driven hints) ── */}
            <div className="space-y-1.5">
              <Label htmlFor="item-note" className="text-xs font-semibold">
                Ghi chú
              </Label>
              {(setup?.hasStoragePlan || setup?.hasProfiles) && (
                <div className="flex items-start gap-2 rounded-md border border-blue-500/20 bg-blue-500/5 p-2 text-[11px] text-blue-700 dark:text-blue-300">
                  <Info className="mt-0.5 size-3.5 shrink-0" />
                  <span>
                    {setup?.hasStoragePlan && (
                      <>
                        Mặt hàng này có <strong>gói dung lượng</strong>.{' '}
                      </>
                    )}
                    {setup?.hasProfiles && (
                      <>
                        Mặt hàng này có <strong>profile / PIN</strong>.{' '}
                      </>
                    )}
                    API chưa có trường riêng — tạm ghi vào ghi chú.
                  </span>
                </div>
              )}
              <Textarea
                id="item-note"
                rows={2}
                className="resize-none text-xs"
                placeholder={
                  setup?.hasStoragePlan
                    ? 'VD: Gói 2TB'
                    : setup?.hasProfiles
                      ? 'VD: Profile 3 — PIN 1234'
                      : 'Ghi chú thêm…'
                }
                {...register('note')}
              />
              {errors.note && (
                <p className="text-[11px] text-destructive">
                  {errors.note.message}
                </p>
              )}
            </div>
          </DialogBody>

          <DialogFooter className="border-t border-border pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => onOpenChange(false)}
              className="text-xs"
            >
              Huỷ
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={busy}
              className="gap-1.5 text-xs"
            >
              {busy ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : isEdit ? (
                <Save className="size-3.5" />
              ) : (
                <PackagePlus className="size-3.5" />
              )}
              {isEdit ? 'Lưu thay đổi' : 'Nhập vào kho'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── helpers ─────────────────────────────────────────────────────────────

function emptyValues(defaultProductId?: number): FormValues {
  return {
    productId: defaultProductId ?? 0,
    codeSuffix: '',
    identity: null,
    title: '',
    purchasedAt: todayDateOnly(),
    durationMonths: '',
    durationLabel: '',
    expiresAt: '',
    costPrice: { mode: 'priced', amount: '' },
    status: 'in_stock',
    note: '',
  };
}

function valuesFromItem(item: InventoryItem): FormValues {
  return {
    productId: item.product.id,
    codeSuffix: '',
    identity: item.identity,
    title: item.title ?? '',
    purchasedAt: item.purchasedAt ?? '',
    durationMonths:
      item.durationMonths !== null ? String(item.durationMonths) : '',
    durationLabel: item.durationLabel ?? '',
    expiresAt: item.expiresAt ?? '',
    costPrice: costPriceValueFromApi(item.costPrice),
    status: item.status,
    note: item.note ?? '',
  };
}

/** Only send fields that actually changed. Money compared by state+amount, not float. */
function diffItem(
  item: InventoryItem,
  next: Required<UpdateItemDto>,
): UpdateItemDto {
  const dto: UpdateItemDto = {};
  if ((item.identity?.id ?? null) !== next.identityId)
    dto.identityId = next.identityId;
  if ((item.title ?? null) !== next.title) dto.title = next.title;
  if ((item.purchasedAt ?? null) !== next.purchasedAt)
    dto.purchasedAt = next.purchasedAt;
  if ((item.durationMonths ?? null) !== next.durationMonths)
    dto.durationMonths = next.durationMonths;
  if ((item.durationLabel ?? null) !== next.durationLabel)
    dto.durationLabel = next.durationLabel;
  if ((item.expiresAt ?? null) !== next.expiresAt) dto.expiresAt = next.expiresAt;
  if (costPriceToDto(costPriceValueFromApi(item.costPrice)) !== next.costPrice)
    dto.costPrice = next.costPrice;
  if (item.status !== next.status) dto.status = next.status;
  if ((item.note ?? null) !== next.note) dto.note = next.note;
  return dto;
}
