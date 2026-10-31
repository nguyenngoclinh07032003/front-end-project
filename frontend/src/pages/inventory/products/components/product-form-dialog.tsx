import { useEffect, useState } from 'react';
import { Loader2, Pencil, Save, Settings2, Tag } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  useCreateInventoryProduct,
  useUpdateInventoryProduct,
} from '../../api';
import { PRODUCT_KIND, entries } from '../../constants';
import type {
  CreateProductDto,
  InventoryProduct,
  ProductKind,
  ProductSetupInput,
  UpdateProductDto,
} from '../../types';
import {
  ApiErrorBanner,
  LockedField,
  LockedFieldsNote,
} from '../../components/common';

interface SetupForm {
  hasMembers: boolean;
  defaultSlots: string;
  requiresHotmail: boolean;
  hasExternalUid: boolean;
  hasStoragePlan: boolean;
  hasProfiles: boolean;
  defaultDurationMonths: string;
  note: string;
}

const SETUP_FLAGS: {
  key: keyof Pick<
    SetupForm,
    'requiresHotmail' | 'hasStoragePlan' | 'hasProfiles' | 'hasMembers' | 'hasExternalUid'
  >;
  label: string;
  effect: string;
}[] = [
  {
    key: 'requiresHotmail',
    label: 'Cần email Hotmail nguồn',
    effect: 'Form nhập hàng bắt buộc chọn email',
  },
  {
    key: 'hasStoragePlan',
    label: 'Có gói dung lượng',
    effect: 'Hiện gợi ý ghi dung lượng',
  },
  {
    key: 'hasProfiles',
    label: 'Có profile / PIN',
    effect: 'Hiện gợi ý ghi profile/PIN',
  },
  { key: 'hasMembers', label: 'Có thành viên (ghế)', effect: 'Family / Team' },
  { key: 'hasExternalUid', label: 'Có UID bên ngoài', effect: '' },
];

function setupToForm(p: InventoryProduct | null): SetupForm {
  const s = p?.setup;
  return {
    hasMembers: s?.hasMembers ?? false,
    defaultSlots: s?.defaultSlots != null ? String(s.defaultSlots) : '',
    requiresHotmail: s?.requiresHotmail ?? false,
    hasExternalUid: s?.hasExternalUid ?? false,
    hasStoragePlan: s?.hasStoragePlan ?? false,
    hasProfiles: s?.hasProfiles ?? false,
    defaultDurationMonths:
      s?.defaultDurationMonths != null ? String(s.defaultDurationMonths) : '',
    note: s?.note ?? '',
  };
}

function formToSetup(f: SetupForm): ProductSetupInput {
  return {
    hasMembers: f.hasMembers,
    defaultSlots: f.defaultSlots ? Number(f.defaultSlots) : null,
    requiresHotmail: f.requiresHotmail,
    hasExternalUid: f.hasExternalUid,
    hasStoragePlan: f.hasStoragePlan,
    hasProfiles: f.hasProfiles,
    defaultDurationMonths: f.defaultDurationMonths
      ? Number(f.defaultDurationMonths)
      : null,
    note: f.note.trim() || null,
  };
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: InventoryProduct | null;
}

export function ProductFormDialog({ open, onOpenChange, product }: Props) {
  const isEdit = product !== null;
  const create = useCreateInventoryProduct();
  const update = useUpdateInventoryProduct();

  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [kind, setKind] = useState<ProductKind>('standalone');
  const [isSellable, setIsSellable] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [sortOrder, setSortOrder] = useState('');
  const [setup, setSetup] = useState<SetupForm>(setupToForm(null));
  const [setupDirty, setSetupDirty] = useState(false);
  const [errors, setErrors] = useState<{ code?: string; name?: string }>({});
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setCode(product?.code ?? '');
    setName(product?.name ?? '');
    setKind(product?.kind ?? 'standalone');
    setIsSellable(product?.isSellable ?? true);
    setIsActive(product?.isActive ?? true);
    setSortOrder(product ? String(product.sortOrder) : '');
    setSetup(setupToForm(product));
    setSetupDirty(false);
    setErrors({});
    setApiError(null);
  }, [open, product]);

  const patchSetup = (p: Partial<SetupForm>) => {
    setSetup((s) => ({ ...s, ...p }));
    setSetupDirty(true);
  };

  const busy = create.isPending || update.isPending;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);
    const errs: typeof errors = {};
    if (!isEdit && !/^[A-Z]+$/.test(code))
      errs.code = 'Chỉ gồm chữ cái in hoa (VD: GP, CCT) — phải khớp tiền tố mã món hàng.';
    if (!name.trim()) errs.name = 'Nhập tên mặt hàng';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    try {
      if (!isEdit) {
        const dto: CreateProductDto = {
          code,
          name: name.trim(),
          kind,
          isSellable,
          ...(sortOrder ? { sortOrder: Number(sortOrder) } : {}),
          ...(setupDirty ? { setup: formToSetup(setup) } : {}),
        };
        await create.mutateAsync(dto);
        toast.success(`Đã thêm mặt hàng ${code}`);
      } else if (product) {
        const dto: UpdateProductDto = {};
        if (name.trim() !== product.name) dto.name = name.trim();
        if (kind !== product.kind) dto.kind = kind;
        if (isSellable !== product.isSellable) dto.isSellable = isSellable;
        if (isActive !== product.isActive) dto.isActive = isActive;
        if (sortOrder && Number(sortOrder) !== product.sortOrder)
          dto.sortOrder = Number(sortOrder);
        // Only send setup if touched — first save creates it when it was null.
        if (setupDirty) dto.setup = formToSetup(setup);
        if (Object.keys(dto).length === 0) {
          toast.info('Bạn chưa thay đổi gì.');
          return;
        }
        await update.mutateAsync({ id: product.id, dto });
        toast.success(`Đã cập nhật ${product.code}`);
      }
      onOpenChange(false);
    } catch (err) {
      const e = parseApiError(err);
      if (e.code === 'DUPLICATE_RESOURCE' || e.details?.fields?.includes('code')) {
        setErrors({ code: e.message });
        return;
      }
      setApiError(e.message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] max-w-2xl flex-col">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle className="flex items-center gap-2 text-base">
            {isEdit ? (
              <>
                <Pencil className="size-4 text-primary" /> Sửa mặt hàng
              </>
            ) : (
              <>
                <Tag className="size-4 text-primary" /> Thêm mặt hàng
              </>
            )}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Danh mục dùng để phân loại món hàng. Cấu hình bên dưới quyết định
            form nhập hàng hiện những ô nào.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="contents">
          <DialogBody className="flex-1 space-y-4 overflow-y-auto py-4">
            <ApiErrorBanner message={apiError} />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[160px_1fr]">
              {isEdit && product ? (
                <LockedField label="Mã">{product.code}</LockedField>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="prd-code" className="text-xs font-semibold">
                    Mã <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="prd-code"
                    autoFocus
                    value={code}
                    aria-invalid={!!errors.code || undefined}
                    onChange={(e) =>
                      setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))
                    }
                    placeholder="GP"
                    className="h-9 font-mono text-xs font-bold uppercase"
                  />
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="prd-name" className="text-xs font-semibold">
                  Tên mặt hàng <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="prd-name"
                  value={name}
                  aria-invalid={!!errors.name || undefined}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="GPT PLUS"
                  className="h-9 text-xs"
                />
              </div>
            </div>
            {errors.code && (
              <p className="-mt-2 text-[11px] text-destructive">{errors.code}</p>
            )}
            {errors.name && (
              <p className="-mt-2 text-[11px] text-destructive">{errors.name}</p>
            )}
            {isEdit && <LockedFieldsNote />}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_120px]">
              <div className="space-y-1.5">
                <Label htmlFor="prd-kind" className="text-xs font-semibold">
                  Kiểu bán
                </Label>
                <Select value={kind} onValueChange={(v) => setKind(v as ProductKind)}>
                  <SelectTrigger id="prd-kind" className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {entries(PRODUCT_KIND).map(([k, m]) => (
                      <SelectItem key={k} value={k}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prd-sort" className="text-xs font-semibold">
                  Thứ tự
                </Label>
                <Input
                  id="prd-sort"
                  inputMode="numeric"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value.replace(/\D/g, ''))}
                  className="h-9 font-mono text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <ToggleRow
                id="prd-sellable"
                label="Bán được"
                hint="Tắt cho hàng nguyên liệu"
                checked={isSellable}
                onChange={setIsSellable}
              />
              {isEdit && (
                <ToggleRow
                  id="prd-active"
                  label="Đang bật"
                  hint="Tắt để ẩn khỏi form nhập hàng"
                  checked={isActive}
                  onChange={setIsActive}
                />
              )}
            </div>

            {/* ── Setup ── */}
            <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold">
                  <Settings2 className="size-3.5 text-primary" /> Cấu hình nhập
                  hàng
                </span>
                {isEdit && product?.setup === null && (
                  <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                    Chưa có — sửa và lưu sẽ tạo mới
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SETUP_FLAGS.map((f) => (
                  <label
                    key={f.key}
                    className="flex cursor-pointer items-start gap-2.5 rounded-md border border-border bg-background p-2.5 transition-colors hover:border-primary/40"
                  >
                    <Switch
                      size="sm"
                      checked={setup[f.key]}
                      onCheckedChange={(c) => patchSetup({ [f.key]: c })}
                      className="mt-0.5"
                    />
                    <span className="text-xs">
                      <span className="block font-medium">{f.label}</span>
                      {f.effect && (
                        <span className="text-[10px] text-muted-foreground">
                          {f.effect}
                        </span>
                      )}
                    </span>
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="prd-months" className="text-xs font-medium">
                    Thời hạn mặc định (tháng)
                  </Label>
                  <Input
                    id="prd-months"
                    inputMode="numeric"
                    value={setup.defaultDurationMonths}
                    onChange={(e) =>
                      patchSetup({
                        defaultDurationMonths: e.target.value.replace(/\D/g, ''),
                      })
                    }
                    placeholder="12"
                    className="h-9 font-mono text-xs"
                  />
                </div>
                {setup.hasMembers && (
                  <div className="space-y-1.5">
                    <Label htmlFor="prd-slots" className="text-xs font-medium">
                      Số ghế mặc định
                    </Label>
                    <Input
                      id="prd-slots"
                      inputMode="numeric"
                      value={setup.defaultSlots}
                      onChange={(e) =>
                        patchSetup({ defaultSlots: e.target.value.replace(/\D/g, '') })
                      }
                      placeholder="5"
                      className="h-9 font-mono text-xs"
                    />
                  </div>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prd-setup-note" className="text-xs font-medium">
                  Ghi chú cấu hình
                </Label>
                <Textarea
                  id="prd-setup-note"
                  rows={2}
                  value={setup.note}
                  onChange={(e) => patchSetup({ note: e.target.value })}
                  className="resize-none text-xs"
                />
              </div>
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
              {busy ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Save className="size-3.5" />
              )}
              {isEdit ? 'Lưu thay đổi' : 'Thêm mặt hàng'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ToggleRow({
  id,
  label,
  hint,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label
      htmlFor={id}
      className="flex flex-1 cursor-pointer items-center gap-2.5 rounded-md border border-border px-3 py-2"
    >
      <Switch id={id} size="sm" checked={checked} onCheckedChange={onChange} />
      <span className="text-xs">
        <span className="block font-medium">{label}</span>
        <span className="text-[10px] text-muted-foreground">{hint}</span>
      </span>
    </label>
  );
}
