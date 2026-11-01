import { useEffect, useState } from 'react';
import {
  ChevronDown,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  MailPlus,
  Pencil,
  Save,
  Trash2,
  Undo2,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { cn } from '@/lib/utils';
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
  useCreateInventoryIdentity,
  useUpdateInventoryIdentity,
} from '../../api';
import { IDENTITY_PROVIDER, IDENTITY_STATUS, entries } from '../../constants';
import type {
  CreateIdentityDto,
  CredentialField,
  IdentityProvider,
  IdentityStatus,
  InventoryIdentity,
  UpdateIdentityDto,
} from '../../types';
import {
  ApiErrorBanner,
  LockedField,
  LockedFieldsNote,
} from '../../components/common';

const SECRET_FIELDS: { key: CredentialField; label: string; multiline?: boolean }[] = [
  { key: 'password', label: 'Mật khẩu' },
  { key: 'totpSecret', label: 'TOTP secret (2FA)' },
  { key: 'recoveryCode', label: 'Mã khôi phục' },
  { key: 'refreshToken', label: 'Refresh token', multiline: true },
  { key: 'sessionToken', label: 'Session token', multiline: true },
];

/** In edit mode each secret is: keep (empty) · replace (typed) · clear (null). */
type SecretState = { value: string; clear: boolean };
type Secrets = Record<CredentialField, SecretState>;

const emptySecrets = (): Secrets =>
  Object.fromEntries(
    SECRET_FIELDS.map((f) => [f.key, { value: '', clear: false }]),
  ) as Secrets;

function guessProvider(email: string): IdentityProvider | null {
  const domain = email.split('@')[1]?.toLowerCase() ?? '';
  if (!domain) return null;
  if (domain === 'gmail.com' || domain === 'googlemail.com') return 'gmail';
  if (domain.startsWith('hotmail.')) return 'hotmail';
  if (domain.startsWith('outlook.') || domain.startsWith('live.')) return 'outlook';
  if (domain.endsWith('.edu') || domain.includes('.edu.')) return 'edu';
  return null;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  identity: InventoryIdentity | null;
}

export function IdentityFormDialog({ open, onOpenChange, identity }: Props) {
  const isEdit = identity !== null;
  const create = useCreateInventoryIdentity();
  const update = useUpdateInventoryIdentity();

  const [email, setEmail] = useState('');
  const [provider, setProvider] = useState<IdentityProvider>('gmail');
  const [providerTouched, setProviderTouched] = useState(false);
  const [status, setStatus] = useState<IdentityStatus>('alive');
  const [clientId, setClientId] = useState('');
  const [note, setNote] = useState('');
  const [secrets, setSecrets] = useState<Secrets>(emptySecrets);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setEmail(identity?.email ?? '');
    setProvider(identity?.provider ?? 'gmail');
    setProviderTouched(isEdit);
    setStatus(identity?.status ?? 'alive');
    setClientId(identity?.clientId ?? '');
    setNote(identity?.note ?? '');
    setSecrets(emptySecrets());
    setShowAdvanced(false);
    setEmailError(null);
    setApiError(null);
  }, [open, identity, isEdit]);

  const busy = create.isPending || update.isPending;

  const setSecret = (key: CredentialField, patch: Partial<SecretState>) =>
    setSecrets((s) => ({ ...s, [key]: { ...s[key], ...patch } }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);
    setEmailError(null);

    try {
      if (!isEdit) {
        const trimmed = email.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
          setEmailError('Email không hợp lệ');
          return;
        }
        const dto: CreateIdentityDto = {
          email: trimmed,
          provider,
          status,
          clientId: clientId.trim() || null,
          note: note.trim() || null,
        };
        for (const f of SECRET_FIELDS) {
          const v = secrets[f.key].value;
          if (v) dto[f.key] = v; // plaintext — backend encrypts
        }
        await create.mutateAsync(dto);
        toast.success(`Đã thêm ${trimmed}`);
      } else if (identity) {
        const dto: UpdateIdentityDto = {};
        if (provider !== identity.provider) dto.provider = provider;
        if (status !== identity.status) dto.status = status;
        if ((clientId.trim() || null) !== identity.clientId)
          dto.clientId = clientId.trim() || null;
        if ((note.trim() || null) !== identity.note) dto.note = note.trim() || null;
        for (const f of SECRET_FIELDS) {
          const s = secrets[f.key];
          if (s.clear) dto[f.key] = null;
          else if (s.value) dto[f.key] = s.value;
        }
        if (Object.keys(dto).length === 0) {
          toast.info('Bạn chưa thay đổi gì.');
          return;
        }
        await update.mutateAsync({ id: identity.id, dto });
        toast.success(
          dto.password !== undefined && identity.itemCount > 1
            ? `Đã đổi mật khẩu — áp dụng cho cả ${identity.itemCount} gói dùng email này`
            : 'Đã cập nhật tài khoản',
        );
      }
      onOpenChange(false);
    } catch (err) {
      const e = parseApiError(err);
      if (e.code === 'DUPLICATE_RESOURCE' || e.details?.fields?.includes('email')) {
        setEmailError(e.message);
        return;
      }
      setApiError(e.message);
    }
  };

  const primary = SECRET_FIELDS.slice(0, 1);
  const advanced = SECRET_FIELDS.slice(1);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] max-w-xl flex-col">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle className="flex items-center gap-2 text-base">
            {isEdit ? (
              <>
                <Pencil className="size-4 text-primary" /> Sửa tài khoản nguồn
              </>
            ) : (
              <>
                <MailPlus className="size-4 text-primary" /> Thêm tài khoản
                nguồn
              </>
            )}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Email + mật khẩu của tài khoản đem bán. Mật khẩu được mã hoá ở máy
            chủ trước khi lưu.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="contents" autoComplete="off">
          <DialogBody className="flex-1 space-y-4 overflow-y-auto py-4">
            <ApiErrorBanner message={apiError} />

            {isEdit && identity ? (
              <div className="space-y-2">
                <LockedField label="Email">{identity.email}</LockedField>
                <LockedFieldsNote />
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="idt-email" className="text-xs font-semibold">
                  Email <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="idt-email"
                  type="email"
                  autoFocus
                  value={email}
                  aria-invalid={!!emailError || undefined}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    const g = guessProvider(e.target.value);
                    if (g && !providerTouched) setProvider(g);
                  }}
                  placeholder="abc@gmail.com"
                  className="h-9 font-mono text-xs"
                />
                {emailError ? (
                  <p className="text-[11px] text-destructive">{emailError}</p>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    Email không sửa được sau khi tạo.
                  </p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="idt-provider" className="text-xs font-semibold">
                  Nhà cung cấp
                </Label>
                <Select
                  value={provider}
                  onValueChange={(v) => {
                    setProvider(v as IdentityProvider);
                    setProviderTouched(true);
                  }}
                >
                  <SelectTrigger id="idt-provider" className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {entries(IDENTITY_PROVIDER).map(([k, m]) => (
                      <SelectItem key={k} value={k}>
                        {m.hint ?? m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="idt-status" className="text-xs font-semibold">
                  Tình trạng
                </Label>
                <Select
                  value={status}
                  onValueChange={(v) => setStatus(v as IdentityStatus)}
                >
                  <SelectTrigger id="idt-status" className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {entries(IDENTITY_STATUS).map(([k, m]) => (
                      <SelectItem key={k} value={k}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* ── Secrets ── */}
            <div className="space-y-3 rounded-lg border border-amber-500/25 bg-amber-500/[0.04] p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold">
                <KeyRound className="size-3.5 text-amber-500" />
                Thông tin đăng nhập
              </div>
              {isEdit && (
                <p className="text-[11px] text-muted-foreground">
                  Để trống = giữ nguyên. Giá trị hiện tại không hiển thị ở đây —
                  mở chi tiết để xem.
                  {identity && identity.itemCount > 1 && (
                    <>
                      {' '}
                      Đổi mật khẩu sẽ áp dụng cho cả{' '}
                      <strong>{identity.itemCount} gói</strong> dùng email này.
                    </>
                  )}
                </p>
              )}

              {primary.map((f) => (
                <SecretInput
                  key={f.key}
                  field={f}
                  state={secrets[f.key]}
                  isEdit={isEdit}
                  onChange={(p) => setSecret(f.key, p)}
                />
              ))}

              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
              >
                <ChevronDown
                  className={cn(
                    'size-3.5 transition-transform',
                    showAdvanced && 'rotate-180',
                  )}
                />
                2FA, mã khôi phục, token
              </button>
              {showAdvanced &&
                advanced.map((f) => (
                  <SecretInput
                    key={f.key}
                    field={f}
                    state={secrets[f.key]}
                    isEdit={isEdit}
                    onChange={(p) => setSecret(f.key, p)}
                  />
                ))}
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="idt-client" className="text-xs font-semibold">
                  Client ID{' '}
                  <span className="font-normal text-muted-foreground">
                    (tuỳ chọn)
                  </span>
                </Label>
                <Input
                  id="idt-client"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="h-9 font-mono text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="idt-note" className="text-xs font-semibold">
                  Ghi chú
                </Label>
                <Textarea
                  id="idt-note"
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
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
              {isEdit ? 'Lưu thay đổi' : 'Thêm tài khoản'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SecretInput({
  field,
  state,
  isEdit,
  onChange,
}: {
  field: (typeof SECRET_FIELDS)[number];
  state: SecretState;
  isEdit: boolean;
  onChange: (p: Partial<SecretState>) => void;
}) {
  const [show, setShow] = useState(false);
  const id = `idt-secret-${field.key}`;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <Label htmlFor={id} className="text-[11px] font-medium">
          {field.label}
        </Label>
        {isEdit && (
          <button
            type="button"
            onClick={() => onChange({ clear: !state.clear, value: '' })}
            className={cn(
              'flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium',
              state.clear
                ? 'bg-destructive/10 text-destructive'
                : 'text-muted-foreground hover:text-destructive',
            )}
          >
            {state.clear ? (
              <>
                <Undo2 className="size-3" /> Huỷ xoá
              </>
            ) : (
              <>
                <Trash2 className="size-3" /> Xoá giá trị
              </>
            )}
          </button>
        )}
      </div>
      {state.clear ? (
        <div className="rounded-md border border-dashed border-destructive/40 bg-destructive/5 px-3 py-2 text-[11px] text-destructive">
          Sẽ xoá {field.label.toLowerCase()} khỏi tài khoản này khi lưu.
        </div>
      ) : (
        <div className="relative">
          <Input
            id={id}
            // `new-password` stops browsers from autofilling the ADMIN's own login
            autoComplete="new-password"
            type={show || field.multiline ? 'text' : 'password'}
            value={state.value}
            onChange={(e) => onChange({ value: e.target.value })}
            placeholder={isEdit ? 'Để trống = giữ nguyên' : ''}
            className="h-9 pr-9 font-mono text-xs"
          />
          {!field.multiline && (
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-label={show ? 'Ẩn' : 'Hiện'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {show ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
