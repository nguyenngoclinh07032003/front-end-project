import { useEffect, useMemo, useState } from 'react';
import { Loader2, Pencil, Save, Tag } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import {
  ApiErrorBanner,
  LockedField,
  LockedFieldsNote,
} from '@/pages/inventory/components/common';
import { useGptTypes, useUpdateGptAccount } from '../api';
import { CodexBadge } from '../shared';
import type { GptAccount, UpdateGptAccountDto } from '../types';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: GptAccount | null;
}

export function GptAccountFormDialog({
  open,
  onOpenChange,
  account,
}: Props) {
  const update = useUpdateGptAccount();
  const { data: types = [] } = useGptTypes({ enabled: open });

  const [gptTypeId, setGptTypeId] = useState('');
  const [orderCode, setOrderCode] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [apiError, setApiError] = useState<string | null>(null);

  const hasType = Boolean(account?.type);

  useEffect(() => {
    if (!open || !account) return;
    setGptTypeId(account.type ? String(account.type.id) : '');
    setOrderCode(account.externalOrderCode ?? '');
    setNote(account.note ?? '');
    setErrors({});
    setApiError(null);
  }, [open, account]);

  // Show active types, plus the current one even if it was hidden later.
  const typeOptions = useMemo(
    () => types.filter((t) => t.isActive || t.id === account?.type?.id),
    [types, account?.type?.id],
  );
  const selectedType = types.find((t) => String(t.id) === gptTypeId) ?? null;
  const busy = update.isPending;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account) return;

    setApiError(null);
    const errs: Record<string, string> = {};
    if (!gptTypeId) errs.gptTypeId = 'Vui lòng chọn loại GPT';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const body = {
      gptTypeId: Number(gptTypeId),
      externalOrderCode: orderCode.trim() || null,
      note: note.trim() || null,
    };

    try {
      const dto: UpdateGptAccountDto = {};
      if (body.gptTypeId !== account.type?.id) dto.gptTypeId = body.gptTypeId;
      if (body.externalOrderCode !== (account.externalOrderCode ?? null))
        dto.externalOrderCode = body.externalOrderCode;
      if (body.note !== (account.note ?? null)) dto.note = body.note;

      if (Object.keys(dto).length === 0) {
        toast.info('Bạn chưa thay đổi gì.');
        return;
      }

      await update.mutateAsync({ id: account.id, dto });
      toast.success(
        hasType
          ? `Đã cập nhật tài khoản ${account.item.code}`
          : `Đã gán loại cho tài khoản ${account.item.code}`,
      );
      onOpenChange(false);
    } catch (err) {
      const e = parseApiError(err);
      if (e.code === 'GPT_ACCOUNT_TYPE_TOO_SMALL') {
        setErrors({ gptTypeId: e.message });
        return;
      }
      if (e.code === 'GPT_ACCOUNT_NO_TYPE') {
        setErrors({ gptTypeId: e.message });
        return;
      }
      setApiError(e.message);
    }
  };

  if (!account) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] max-w-lg flex-col">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle className="flex items-center gap-2 text-base">
            {hasType ? (
              <>
                <Pencil className="size-4 text-primary" /> Sửa tài khoản{' '}
                <span className="font-mono">{account.item.code}</span>
              </>
            ) : (
              <>
                <Tag className="size-4 text-primary" /> Gán loại tài khoản{' '}
                <span className="font-mono">{account.item.code}</span>
              </>
            )}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {hasType
              ? 'Thay đổi loại GPT, mã đơn hoặc ghi chú của tài khoản.'
              : 'Chọn loại GPT để thiết lập số chỗ và bắt đầu bán cho khách.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="contents">
          <DialogBody className="flex-1 space-y-4 overflow-y-auto py-4">
            <ApiErrorBanner message={apiError} />

            <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-3">
              <LockedField label="Món hàng nhập">
                {account.item.code}
                {account.item.identity && ` · ${account.item.identity.email}`}
              </LockedField>
              <LockedFieldsNote />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gpt-type" className="text-xs font-semibold">
                Loại GPT <span className="text-destructive">*</span>
              </Label>
              <Select value={gptTypeId} onValueChange={setGptTypeId}>
                <SelectTrigger
                  id="gpt-type"
                  className="h-9 text-xs"
                  aria-invalid={!!errors.gptTypeId || undefined}
                >
                  <SelectValue placeholder="Chọn loại GPT…" />
                </SelectTrigger>
                <SelectContent>
                  {typeOptions.map((t) => (
                    <SelectItem key={t.id} value={String(t.id)}>
                      <span className="inline-flex items-center gap-2">
                        <span className="text-xs">{t.name}</span>
                        <span className="text-[10px] text-muted-foreground">
                          {t.maxSlots} chỗ
                        </span>
                        {t.hasCodex && <CodexBadge />}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.gptTypeId ? (
                <p className="text-[11px] text-destructive">{errors.gptTypeId}</p>
              ) : (
                selectedType && (
                  <p className="text-[11px] text-muted-foreground">
                    Tối đa <strong>{selectedType.maxSlots}</strong> chỗ.
                  </p>
                )
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gpt-order" className="text-xs font-semibold">
                Mã đơn bên ngoài
              </Label>
              <Input
                id="gpt-order"
                value={orderCode}
                onChange={(e) => setOrderCode(e.target.value)}
                placeholder="VD: mã đơn workspace Business"
                className="h-9 font-mono text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gpt-note" className="text-xs font-semibold">
                Ghi chú
              </Label>
              <Textarea
                id="gpt-note"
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
              {hasType ? 'Lưu thay đổi' : 'Gán loại'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
