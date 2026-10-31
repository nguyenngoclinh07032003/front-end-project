import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { useAuth } from '@/auth/context/auth-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { INVENTORY_PERMS } from '@/pages/inventory/constants';
import { ApiErrorBanner, LockedField } from '@/pages/inventory/components/common';
import { GuardedDeleteDialog } from '@/pages/inventory/components/guarded-delete-dialog';
import {
  useCreateGptType,
  useDeleteGptType,
  useGptTypes,
  useUpdateGptType,
} from '../api';
import {
  CodexBadge,
  SalePriceInput,
  salePriceFromApi,
  salePriceToDto,
} from '../shared';
import type { GptType, UpdateGptTypeDto } from '../types';
import { formatMoney } from '@/pages/inventory/utils';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Admin list of GPT types. Types are data — never hardcode their codes. */
export function GptTypesDialog({ open, onOpenChange }: Props) {
  const { can } = useAuth();
  const canManage = can(INVENTORY_PERMS.productsManage);
  const { data: types = [], isLoading } = useGptTypes({ enabled: open });
  const update = useUpdateGptType();
  const remove = useDeleteGptType();

  const [editing, setEditing] = useState<GptType | 'new' | null>(null);
  const [deleting, setDeleting] = useState<GptType | null>(null);

  useEffect(() => {
    if (!open) setEditing(null);
  }, [open]);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex max-h-[90vh] max-w-2xl flex-col">
          <DialogHeader className="border-b border-border pb-3">
            <DialogTitle className="flex items-center gap-2 text-base">
              <Layers className="size-4 text-primary" />
              {editing === null
                ? 'Loại GPT'
                : editing === 'new'
                  ? 'Thêm loại GPT'
                  : `Sửa loại ${editing.code}`}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Loại quyết định một tài khoản bán được tối đa mấy chỗ. Giá ở đây là
              giá <strong>bán ra</strong> gợi ý — không liên quan giá nhập.
            </DialogDescription>
          </DialogHeader>

          <DialogBody className="flex-1 overflow-y-auto py-4">
            {editing !== null ? (
              <GptTypeForm
                type={editing === 'new' ? null : editing}
                onDone={() => setEditing(null)}
              />
            ) : (
              <div className="space-y-2">
                {canManage && (
                  <div className="flex justify-end">
                    <Button
                      size="sm"
                      className="gap-1.5 text-xs"
                      onClick={() => setEditing('new')}
                    >
                      <Plus className="size-4" /> Thêm loại
                    </Button>
                  </div>
                )}
                {isLoading ? (
                  <div className="flex items-center justify-center gap-2 py-10 text-xs text-muted-foreground">
                    <Loader2 className="size-4 animate-spin" /> Đang tải…
                  </div>
                ) : types.length === 0 ? (
                  <p className="py-10 text-center text-xs text-muted-foreground">
                    Chưa có loại GPT nào.
                  </p>
                ) : (
                  types.map((t) => (
                    <div
                      key={t.id}
                      className={`group flex items-center gap-3 rounded-xl border border-border p-3 transition-colors hover:border-primary/30 hover:bg-primary/[0.02] ${
                        t.isActive ? '' : 'opacity-60'
                      }`}
                    >
                      <div className="flex size-10 shrink-0 flex-col items-center justify-center rounded-lg bg-gradient-to-br from-primary/15 to-violet-500/15 ring-1 ring-primary/15">
                        <span className="font-mono text-sm font-bold leading-none text-primary">
                          {t.maxSlots}
                        </span>
                        <span className="text-[9px] text-muted-foreground">chỗ</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[11px] font-bold text-primary">
                            {t.code}
                          </span>
                          <span className="truncate text-xs font-semibold text-foreground">
                            {t.name}
                          </span>
                          {t.hasCodex && <CodexBadge />}
                          {!t.isActive && (
                            <Badge variant="secondary" appearance="light" size="xs">
                              Đã ẩn
                            </Badge>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap gap-x-3 text-[11px] text-muted-foreground">
                          <span>
                            Giá bán gợi ý:{' '}
                            <strong className="font-mono text-foreground">
                              {t.defaultSalePrice
                                ? formatMoney(t.defaultSalePrice)
                                : '—'}
                            </strong>
                          </span>
                          <span>{t.accountCount} tài khoản</span>
                        </div>
                      </div>
                      {canManage && (
                        <div className="flex shrink-0 gap-1">
                          <Button
                            variant="ghost"
                            mode="icon"
                            size="sm"
                            aria-label={`Sửa ${t.code}`}
                            onClick={() => setEditing(t)}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            mode="icon"
                            size="sm"
                            aria-label={`Xoá ${t.code}`}
                            onClick={() => setDeleting(t)}
                          >
                            <Trash2 className="size-3.5 text-destructive" />
                          </Button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </DialogBody>
        </DialogContent>
      </Dialog>

      {deleting && (
        <GuardedDeleteDialog
          open={!!deleting}
          onOpenChange={(v) => !v && setDeleting(null)}
          title="Xoá loại GPT?"
          subject={
            <>
              <span className="font-mono font-bold">{deleting.code}</span> ·{' '}
              {deleting.name}
            </>
          }
          dependantCount={deleting.accountCount}
          dependantNoun="tài khoản"
          blockedCode="GPT_TYPE_IN_USE"
          fallback={{
            label: 'Ẩn loại này',
            description:
              'Loại còn tài khoản dùng nên không xoá được. Ẩn để không hiện trong ô chọn khi tạo tài khoản mới.',
            run: () =>
              update.mutateAsync({ id: deleting.id, dto: { isActive: false } }),
            successMessage: `Đã ẩn loại ${deleting.code}`,
          }}
          onDelete={() => remove.mutateAsync(deleting.id)}
          successMessage={`Đã xoá loại ${deleting.code}`}
        />
      )}
    </>
  );
}

function GptTypeForm({
  type,
  onDone,
}: {
  type: GptType | null;
  onDone: () => void;
}) {
  const isEdit = type !== null;
  const create = useCreateGptType();
  const update = useUpdateGptType();

  const [code, setCode] = useState(type?.code ?? '');
  const [name, setName] = useState(type?.name ?? '');
  const [maxSlots, setMaxSlots] = useState(type ? String(type.maxSlots) : '1');
  const [price, setPrice] = useState(salePriceFromApi(type?.defaultSalePrice));
  const [hasCodex, setHasCodex] = useState(type?.hasCodex ?? false);
  const [isActive, setIsActive] = useState(type?.isActive ?? true);
  const [sortOrder, setSortOrder] = useState(type ? String(type.sortOrder) : '');
  const [note, setNote] = useState(type?.note ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const busy = create.isPending || update.isPending;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);
    const errs: Record<string, string> = {};
    if (!isEdit && !/^[A-Z0-9_]{2,30}$/.test(code.trim()))
      errs.code = 'Chỉ chữ in hoa, số, gạch dưới (2–30 ký tự). VD: SHARE_79';
    if (!name.trim()) errs.name = 'Nhập tên loại';
    const max = Number(maxSlots);
    if (!Number.isInteger(max) || max < 1) errs.maxSlots = 'Số nguyên ≥ 1';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const body = {
      name: name.trim(),
      maxSlots: max,
      defaultSalePrice: salePriceToDto(price),
      hasCodex,
      isActive,
      note: note.trim() || null,
      ...(sortOrder !== '' ? { sortOrder: Number(sortOrder) } : {}),
    };

    try {
      if (isEdit && type) {
        const dto: UpdateGptTypeDto = body;
        await update.mutateAsync({ id: type.id, dto });
        toast.success(`Đã cập nhật loại ${type.code}`);
      } else {
        await create.mutateAsync({ code: code.trim(), ...body });
        toast.success(`Đã thêm loại ${code.trim()}`);
      }
      onDone();
    } catch (err) {
      const e = parseApiError(err);
      if (e.code === 'GPT_TYPE_SLOTS_BELOW_USAGE') {
        setErrors({ maxSlots: e.message });
        return;
      }
      if (e.code === 'DUPLICATE_RESOURCE') {
        setErrors({ code: 'Mã loại này đã tồn tại.' });
        return;
      }
      setApiError(e.message);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <button
        type="button"
        onClick={onDone}
        className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" /> Quay lại danh sách
      </button>
      <ApiErrorBanner message={apiError} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {isEdit ? (
          <LockedField label="Mã loại">{type?.code}</LockedField>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor="gpt-type-code" className="text-xs font-semibold">
              Mã loại <span className="text-destructive">*</span>
            </Label>
            <Input
              id="gpt-type-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="SHARE_79"
              className="h-9 font-mono text-xs uppercase"
              aria-invalid={!!errors.code || undefined}
            />
            {errors.code ? (
              <p className="text-[11px] text-destructive">{errors.code}</p>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                Không sửa được sau khi tạo.
              </p>
            )}
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="gpt-type-name" className="text-xs font-semibold">
            Tên <span className="text-destructive">*</span>
          </Label>
          <Input
            id="gpt-type-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Plus dùng chung – loại 79"
            className="h-9 text-xs"
            aria-invalid={!!errors.name || undefined}
          />
          {errors.name && <p className="text-[11px] text-destructive">{errors.name}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="gpt-type-max" className="text-xs font-semibold">
            Số chỗ tối đa <span className="text-destructive">*</span>
          </Label>
          <Input
            id="gpt-type-max"
            inputMode="numeric"
            value={maxSlots}
            onChange={(e) => setMaxSlots(e.target.value.replace(/\D/g, ''))}
            className="h-9 font-mono text-xs"
            aria-invalid={!!errors.maxSlots || undefined}
          />
          {errors.maxSlots && (
            <p className="text-[11px] text-destructive">{errors.maxSlots}</p>
          )}
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="gpt-type-price" className="text-xs font-semibold">
            Giá bán gợi ý (bán ra cho khách)
          </Label>
          <SalePriceInput id="gpt-type-price" value={price} onChange={setPrice} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border px-3 py-2 text-xs">
          Có Codex
          <Switch size="sm" checked={hasCodex} onCheckedChange={setHasCodex} />
        </label>
        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border px-3 py-2 text-xs">
          Đang dùng
          <Switch size="sm" checked={isActive} onCheckedChange={setIsActive} />
        </label>
        <div className="flex items-center gap-2">
          <Label htmlFor="gpt-type-sort" className="shrink-0 text-xs">
            Thứ tự
          </Label>
          <Input
            id="gpt-type-sort"
            inputMode="numeric"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value.replace(/\D/g, ''))}
            className="h-9 font-mono text-xs"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="gpt-type-note" className="text-xs font-semibold">
          Ghi chú
        </Label>
        <Textarea
          id="gpt-type-note"
          rows={2}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="resize-none text-xs"
        />
      </div>

      <div className="flex justify-end gap-2 border-t border-border pt-3">
        <Button type="button" variant="outline" size="sm" className="text-xs" onClick={onDone} disabled={busy}>
          Huỷ
        </Button>
        <Button type="submit" size="sm" className="gap-1.5 text-xs" disabled={busy}>
          {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
          {isEdit ? 'Lưu thay đổi' : 'Thêm loại'}
        </Button>
      </div>
    </form>
  );
}
