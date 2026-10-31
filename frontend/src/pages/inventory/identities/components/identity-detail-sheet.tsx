import { useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Package,
  ScrollText,
} from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useInventoryIdentity } from '../../api';
import { INVENTORY_PERMS, INVENTORY_ROUTES } from '../../constants';
import type {
  CredentialField,
  IdentityCredential,
  InventoryIdentity,
} from '../../types';
import { formatTimestamp } from '../../utils';
import { IdentityStatusBadge, ProviderBadge } from '../../components/badges';

const CREDENTIAL_LABELS: Record<CredentialField, string> = {
  password: 'Mật khẩu',
  totpSecret: 'TOTP secret (2FA)',
  recoveryCode: 'Mã khôi phục',
  refreshToken: 'Refresh token',
  sessionToken: 'Session token',
};

/**
 * Identity detail — the ONLY place a credential can appear.
 * Opening this panel = one GET /inventory/identities/:id = one audit log row.
 */
export function IdentityDetailSheet({
  identityId,
  onOpenChange,
}: {
  identityId: number | null;
  onOpenChange: (open: boolean) => void;
}) {
  const { data, isLoading, error } = useInventoryIdentity(identityId);

  return (
    <Sheet open={identityId !== null} onOpenChange={onOpenChange}>
      <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-lg">
        <SheetHeader className="border-b border-border px-5 py-4">
          <SheetTitle className="flex items-center gap-2 text-base">
            <Mail className="size-4 text-primary" />
            Chi tiết tài khoản nguồn
          </SheetTitle>
          <SheetDescription className="text-xs">
            Email và mật khẩu của tài khoản mua về để bán — không phải người
            dùng hệ thống.
          </SheetDescription>
        </SheetHeader>

        <SheetBody className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {isLoading && (
            <div className="flex items-center justify-center gap-2 py-16 text-xs text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Đang tải…
            </div>
          )}
          {error && (
            <div className="rounded-lg border border-destructive/25 bg-destructive/10 p-3 text-xs text-destructive">
              {parseApiError(error).message}
            </div>
          )}
          {data && <DetailBody identity={data} />}
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}

function DetailBody({ identity }: { identity: InventoryIdentity }) {
  return (
    <>
      <section className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <CopyableText value={identity.email} className="text-sm font-semibold" />
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <ProviderBadge provider={identity.provider} />
              <IdentityStatusBadge status={identity.status} />
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="shrink-0 gap-1.5 text-xs">
            <Link
              to={`${INVENTORY_ROUTES.items}?identityId=${identity.id}&email=${encodeURIComponent(identity.email)}`}
            >
              <Package className="size-3.5" />
              {identity.itemCount} gói
            </Link>
          </Button>
        </div>

        <dl className="grid grid-cols-[120px_1fr] gap-y-2 rounded-lg border border-border bg-muted/30 p-3 text-xs">
          <dt className="text-muted-foreground">Client ID</dt>
          <dd className="truncate font-mono">{identity.clientId ?? '—'}</dd>
          <dt className="text-muted-foreground">Mã cũ (sheet)</dt>
          <dd className="flex flex-wrap gap-1">
            {identity.aliases.length === 0
              ? '—'
              : identity.aliases.map((a) => (
                  <span
                    key={a.id}
                    className="rounded bg-background px-1.5 py-0.5 font-mono text-[11px] ring-1 ring-border"
                    title={a.sourceTab ? `Tab ${a.sourceTab}` : undefined}
                  >
                    {a.code}
                  </span>
                ))}
          </dd>
          <dt className="text-muted-foreground">Ghi chú</dt>
          <dd className="whitespace-pre-wrap">{identity.note ?? '—'}</dd>
          <dt className="text-muted-foreground">Tạo lúc</dt>
          <dd>{formatTimestamp(identity.createdAt)}</dd>
          <dt className="text-muted-foreground">Cập nhật</dt>
          <dd>{formatTimestamp(identity.updatedAt)}</dd>
        </dl>
      </section>

      <CredentialSection identity={identity} />
    </>
  );
}

function CredentialSection({ identity }: { identity: InventoryIdentity }) {
  const { can } = useAuth();

  // Absent key = actor lacks inventory:view_credential.
  // (`credential === null` would be a different, wrong check.)
  if (!('credential' in identity) || !identity.credential) {
    return (
      <section className="flex items-start gap-3 rounded-lg border border-dashed border-border bg-muted/30 p-4">
        <Lock className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <div className="text-xs">
          <p className="font-semibold text-foreground">
            Không hiển thị thông tin đăng nhập
          </p>
          <p className="mt-0.5 text-muted-foreground">
            {can(INVENTORY_PERMS.viewCredential)
              ? 'Máy chủ không trả về thông tin đăng nhập cho tài khoản này.'
              : 'Cần quyền inventory:view_credential để đọc mật khẩu. Việc xem kho không cần quyền này.'}
          </p>
        </div>
      </section>
    );
  }

  const cred: IdentityCredential = identity.credential;
  const fields = Object.keys(CREDENTIAL_LABELS) as CredentialField[];
  // Always show password; hide optional token rows that are empty to reduce noise.
  const visible = fields.filter((f) => f === 'password' || cred[f] !== null);

  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <KeyRound className="size-3.5 text-amber-500" />
          Thông tin đăng nhập
        </h3>
        <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
          <ScrollText className="size-3" />
          Lượt xem này đã được ghi log
        </span>
      </div>
      <div className="divide-y divide-border overflow-hidden rounded-lg border border-amber-500/25 bg-amber-500/[0.03]">
        {visible.map((f) => (
          <SecretRow key={f} label={CREDENTIAL_LABELS[f]} value={cred[f]} />
        ))}
      </div>
    </section>
  );
}

function SecretRow({ label, value }: { label: string; value: string | null }) {
  const [revealed, setRevealed] = useState(false);

  return (
    <div className="flex items-center gap-3 px-3 py-2.5">
      <span className="w-32 shrink-0 text-[11px] font-medium text-muted-foreground">
        {label}
      </span>
      {value === null ? (
        // null = this account genuinely has no such secret
        <span className="text-xs italic text-muted-foreground/70">
          Không có
        </span>
      ) : (
        <>
          <span className="min-w-0 flex-1 truncate font-mono text-xs text-foreground">
            {revealed ? value : '•'.repeat(Math.min(12, value.length || 8))}
          </span>
          <button
            type="button"
            onClick={() => setRevealed((r) => !r)}
            aria-label={revealed ? `Ẩn ${label}` : `Hiện ${label}`}
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            {revealed ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
          </button>
          <CopyButton value={value} label={label} />
        </>
      )}
    </div>
  );
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={`Sao chép ${label}`}
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        toast.success(`Đã sao chép ${label.toLowerCase()}`);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      {copied ? (
        <Check className="size-3.5 text-emerald-500" />
      ) : (
        <Copy className="size-3.5" />
      )}
    </button>
  );
}

function CopyableText({ value, className }: { value: string; className?: string }) {
  return (
    <span className="group inline-flex max-w-full items-center gap-1">
      <span className={`truncate font-mono ${className ?? ''}`} title={value}>
        {value}
      </span>
      <CopyButton value={value} label="email" />
    </span>
  );
}
