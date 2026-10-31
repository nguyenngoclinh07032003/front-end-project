import { useMemo, useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  ExternalLink,
  Link2Off,
  Loader2,
  Mail,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Tag,
  Trash2,
  Undo2,
  UserRound,
  Users,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { parseApiError } from '@/lib/api-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { INVENTORY_PERMS, INVENTORY_ROUTES } from '@/pages/inventory/constants';
import { ItemStatusBadge } from '@/pages/inventory/components/badges';
import { daysUntil, formatDateOnly } from '@/pages/inventory/utils';
import { ProductManagementShell } from '../components/product-management-shell';
import { GPT_PRODUCT_CODE, productMgmtRoute } from '../constants';
import {
  useBulkGptSlots,
  useGptAccount,
  useGptAccounts,
  useGptTypes,
  useRefreshGptAccount,
  useRemoveGptSlot,
} from './api';
import { GptAccountDeleteDialog } from './components/gpt-account-delete-dialog';
import { GptAccountFormDialog } from './components/gpt-account-form-dialog';
import { GptSlotFormDialog } from './components/gpt-slot-form-dialog';
import {
  CodexBadge,
  SlotKindBadge,
  SlotUsageBar,
  SoldPriceDisplay,
  slotCustomerName,
} from './shared';
import type { GptAccount, GptSlot } from './types';

export function GptAccountDetailPage() {
  const { id: idParam } = useParams();
  const id = Number(idParam) || null;
  const navigate = useNavigate();
  const { data: account, isLoading, isFetching, error, refetch } =
    useGptAccount(id);

  return (
    <ProductManagementShell
      title={account ? `Tài khoản ${account.item.code}` : 'Tài khoản GPT Plus'}
      description="Thông tin tài khoản và các chỗ đã bán. Ngày nhập, hạn và trạng thái món hàng sửa ở màn Nhập hàng."
      permission={INVENTORY_PERMS.view}
      actions={
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5 text-xs"
          onClick={() => navigate(productMgmtRoute(GPT_PRODUCT_CODE))}
        >
          <ArrowLeft className="size-3.5" /> Danh sách
        </Button>
      }
    >
      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-24 text-xs text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Đang tải tài khoản…
        </div>
      ) : !account ? (
        <Card>
          <CardContent className="py-16 text-center text-sm text-muted-foreground">
            {error ? parseApiError(error).message : 'Không tìm thấy tài khoản.'}
          </CardContent>
        </Card>
      ) : (
        <AccountDetail
          account={account}
          refreshing={isFetching}
          onRefresh={() => refetch()}
        />
      )}
    </ProductManagementShell>
  );
}

function AccountDetail({
  account,
  refreshing,
  onRefresh,
}: {
  account: GptAccount;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const { can } = useAuth();
  const canUpdateAccount = can(INVENTORY_PERMS.update);
  const canDeleteAccount = can(INVENTORY_PERMS.delete);
  const canManageSlots = can(INVENTORY_PERMS.slotsManage);
  const navigate = useNavigate();
  const { data: types = [] } = useGptTypes();
  const hasType = Boolean(account.type);
  const typeName = account.type
    ? (account.type.name ??
       types.find((t) => t.id === account.type?.id)?.name ??
       account.type.code)
    : 'Chưa phân loại';

  const [editOpen, setEditOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<GptAccount | null>(null);
  const [slotForm, setSlotForm] = useState<{ slot: GptSlot | null } | null>(null);
  const [revoking, setRevoking] = useState<GptSlot | null>(null);

  const slots = useMemo(
    () => [...account.slots].sort((a, b) => a.slotNo - b.slotNo),
    [account.slots],
  );

  // Resolve "Bảo hành cho chỗ #N ở GPxxx" for origins on OTHER accounts.
  const needsLookup = slots.some(
    (s) =>
      s.replacesSlotId &&
      !s.replacesSlot &&
      !account.slots.some((x) => x.id === s.replacesSlotId),
  );
  const { data: lookup } = useGptAccounts(
    { page: 1, limit: 100 },
    { enabled: needsLookup },
  );
  const originLabel = (s: GptSlot): string | null => {
    if (!s.replacesSlotId) return null;
    if (s.replacesSlot?.itemCode)
      return `#${s.replacesSlot.slotNo} ở ${s.replacesSlot.itemCode}`;
    const local = account.slots.find((x) => x.id === s.replacesSlotId);
    if (local) return `#${local.slotNo} ở ${account.item.code}`;
    for (const a of lookup?.items ?? []) {
      const hit = a.slots?.find((x) => x.id === s.replacesSlotId);
      if (hit) return `#${hit.slotNo} ở ${a.item.code}`;
    }
    return `chỗ gốc (mã ${s.replacesSlotId})`;
  };

  const exp = account.item.expiresAt;
  const expDays = daysUntil(exp);

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,380px)_1fr]">
      {/* ── TOP / LEFT: account info ── */}
      <div className="space-y-4">
        <Card className="overflow-hidden border border-border shadow-xs">
          <div className="relative bg-gradient-to-br from-primary/10 via-violet-500/5 to-transparent px-5 pb-4 pt-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="font-mono text-2xl font-bold tracking-tight text-foreground">
                  {account.item.code}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Mail className="size-3.5 shrink-0" />
                  {account.item.identity?.email ? (
                    <span className="truncate font-mono">
                      {account.item.identity.email}
                    </span>
                  ) : (
                    <Link
                      to={`/inventory/items?search=${encodeURIComponent(account.item.code)}`}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                    >
                      Gắn email ở Nhập hàng <ExternalLink className="size-3" />
                    </Link>
                  )}
                </div>
              </div>
              {(canUpdateAccount || canDeleteAccount) && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" mode="icon" size="sm" aria-label="Thao tác">
                      <MoreHorizontal className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    {canUpdateAccount && (
                      <DropdownMenuItem onClick={() => setEditOpen(true)}>
                        <Pencil className="size-4" />{' '}
                        {hasType ? 'Sửa tài khoản' : 'Gán loại tài khoản'}
                      </DropdownMenuItem>
                    )}
                    {canDeleteAccount && (
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => setDeleteTarget(account)}
                      >
                        <Trash2 className="size-4" /> Xoá tài khoản
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span
                className={cn(
                  'rounded-md px-2 py-0.5 text-xs font-semibold ring-1',
                  hasType
                    ? 'bg-background/80 text-foreground ring-border'
                    : 'border border-dashed border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 ring-transparent',
                )}
              >
                {typeName}
              </span>
              {account.type?.hasCodex && <CodexBadge />}
              {!hasType && canUpdateAccount && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-6 gap-1 px-2 text-[11px] font-medium"
                  onClick={() => setEditOpen(true)}
                >
                  <Tag className="size-3 text-primary" /> Gán loại ngay
                </Button>
              )}
            </div>
          </div>
          <CardContent className="space-y-2.5 px-5 py-4 text-xs">

            <InfoRow label="Mã đơn">
              <span className="font-mono">{account.externalOrderCode ?? '—'}</span>
            </InfoRow>
            {account.note && (
              <InfoRow label="Ghi chú">
                <span className="whitespace-pre-wrap">{account.note}</span>
              </InfoRow>
            )}
          </CardContent>
        </Card>

        {/* Read-only purchase block — edited in Nhập hàng */}
        <Card className="border border-dashed border-border bg-muted/20 shadow-none">
          <CardContent className="space-y-2.5 px-5 py-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Từ màn Nhập hàng · chỉ đọc
              </span>
              <Link
                to={`${INVENTORY_ROUTES.items}`}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
              >
                Xem ở Nhập hàng <ExternalLink className="size-3" />
              </Link>
            </div>
            <InfoRow label="Ngày nhập">
              <span className="font-mono">
                {formatDateOnly(account.item.purchasedAt) || '—'}
              </span>
            </InfoRow>
            <InfoRow label="Hạn tài khoản">
              {exp ? (
                <span
                  className={`font-mono ${
                    expDays !== null && expDays < 0
                      ? 'text-destructive'
                      : expDays !== null && expDays <= 30
                        ? 'text-amber-600 dark:text-amber-400'
                        : ''
                  }`}
                >
                  {formatDateOnly(exp)}
                  {expDays !== null && (
                    <span className="ml-1.5 font-sans text-[11px] text-muted-foreground">
                      ({expDays < 0 ? `đã quá ${-expDays} ngày` : `còn ${expDays} ngày`})
                    </span>
                  )}
                </span>
              ) : (
                '—'
              )}
            </InfoRow>
            <InfoRow label="Trạng thái">
              <ItemStatusBadge status={account.item.status} />
            </InfoRow>
            <p className="pt-1 text-[11px] text-muted-foreground">
              Giá vốn không hiển thị ở đây — xem ở màn Nhập hàng.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* ── BOTTOM / RIGHT: slots ── */}
      <Card className="border border-border shadow-xs">
        <div className="flex flex-col gap-4 border-b border-border px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="size-4 text-primary" />
              <h2 className="text-sm font-semibold text-foreground">Các chỗ đã bán</h2>
              <span className="text-[11px] text-muted-foreground">
                {!hasType ? (
                  <span className="text-amber-600 dark:text-amber-400">
                    Chưa chọn loại GPT — hãy gán loại để bắt đầu bán chỗ
                  </span>
                ) : (
                  <>
                    còn <strong className="text-foreground">{account.freeSlots}</strong> chỗ
                    trống
                  </>
                )}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-2.5"
                onClick={onRefresh}
                disabled={refreshing}
                aria-label="Tải lại"
              >
                <RefreshCw className={`size-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              </Button>
              {canManageSlots && (
                <Button
                  size="sm"
                  className="h-8 gap-1.5 text-xs"
                  disabled={!hasType || account.freeSlots === 0}
                  title={
                    !hasType
                      ? 'Chọn loại GPT trước'
                      : account.freeSlots === 0
                        ? 'Tài khoản đã hết chỗ'
                        : undefined
                  }
                  onClick={() => setSlotForm({ slot: null })}
                >
                  <ShoppingCart className="size-3.5" /> Bán một chỗ
                </Button>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1">
              {!hasType ? (
                <span className="text-xs text-muted-foreground/70">
                  Chưa có số chỗ tối đa (loại GPT chưa gán)
                </span>
              ) : (
                <SlotUsageBar used={account.usedSlots} max={account.maxSlots} />
              )}
            </div>
            {canManageSlots && (
              <div title={!hasType ? 'Chọn loại GPT trước' : undefined}>
                <BulkAdd account={account} disabled={!hasType || account.freeSlots === 0} />
              </div>
            )}
          </div>
        </div>

        <div className="divide-y divide-border">
          {!hasType ? (
            <div className="flex flex-col items-center justify-center gap-3 px-5 py-12 text-center">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <Tag className="size-6" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-foreground">
                  Tài khoản chưa được phân loại
                </p>
                <p className="max-w-md text-xs text-muted-foreground">
                  Lúc nhập kho chưa biết bán riêng hay share nhiều chỗ. Vui lòng gán loại GPT
                  để thiết lập số chỗ tối đa và bắt đầu bán chỗ cho khách.
                </p>
              </div>
              {canUpdateAccount && (
                <Button
                  size="sm"
                  className="gap-1.5 text-xs"
                  onClick={() => setEditOpen(true)}
                >
                  <Tag className="size-3.5" /> Gán loại GPT ngay
                </Button>
              )}
            </div>
          ) : (
            <>
              {slots.length === 0 && account.freeSlots === 0 && (
                <p className="px-5 py-10 text-center text-xs text-muted-foreground">
                  Tài khoản không có chỗ nào.
                </p>
              )}
              {slots.map((s) => (
                <SlotRow
                  key={s.id}
                  slot={s}
                  accountExpires={exp}
                  origin={originLabel(s)}
                  canManage={canManageSlots}
                  onEdit={() => setSlotForm({ slot: s })}
                  onRevoke={() => setRevoking(s)}
                />
              ))}
              {Array.from({ length: Math.max(0, account.freeSlots) }).map((_, i) => (
                <div
                  key={`free-${i}`}
                  className="flex items-center gap-3 px-5 py-3 text-xs text-muted-foreground"
                >
                  <span className="flex size-8 items-center justify-center rounded-lg border border-dashed border-border font-mono text-[11px]">
                    —
                  </span>
                  <span className="italic">Chỗ trống</span>
                  {canManageSlots && i === 0 && (
                    <button
                      type="button"
                      onClick={() => setSlotForm({ slot: null })}
                      className="ml-auto inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                    >
                      <Plus className="size-3" /> Bán chỗ này
                    </button>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      </Card>

      <GptAccountFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        account={account}
      />
      <GptAccountDeleteDialog
        account={deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
        onDeleted={() => navigate(productMgmtRoute(GPT_PRODUCT_CODE))}
      />
      <GptSlotFormDialog
        open={slotForm !== null}
        onOpenChange={(v) => !v && setSlotForm(null)}
        account={account}
        slot={slotForm?.slot ?? null}
      />
      <RevokeDialog
        account={account}
        slot={revoking}
        onOpenChange={(v) => !v && setRevoking(null)}
      />
    </div>
  );
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 text-right text-foreground">{children}</span>
    </div>
  );
}

function SlotRow({
  slot,
  accountExpires,
  origin,
  canManage,
  onEdit,
  onRevoke,
}: {
  slot: GptSlot;
  accountExpires: string | null;
  origin: string | null;
  canManage: boolean;
  onEdit: () => void;
  onRevoke: () => void;
}) {
  const name = slotCustomerName(slot);
  const outlives =
    !!slot.expiresAt && !!accountExpires && slot.expiresAt > accountExpires;
  const ringByKind =
    slot.kind === 'warranty'
      ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
      : slot.kind === 'gift'
        ? 'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300'
        : 'border-primary/20 bg-primary/10 text-primary';

  return (
    <div className="group flex flex-wrap items-start gap-3 px-5 py-3 transition-colors hover:bg-muted/30">
      <span
        className={`flex size-8 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold ${ringByKind}`}
        title={`Chỗ số ${slot.slotNo}`}
      >
        #{slot.slotNo}
      </span>

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <SlotKindBadge kind={slot.kind} />
          {name ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground">
              <UserRound className="size-3 text-muted-foreground" />
              {name}
              {!slot.customer && slot.customerName && (
                <span className="text-[10px] font-normal text-muted-foreground">
                  (gõ nhanh)
                </span>
              )}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <span className="text-xs italic text-muted-foreground/70">
                Chưa ghi tên khách
              </span>
              {canManage && (
                <button
                  type="button"
                  onClick={onEdit}
                  className="inline-flex items-center gap-1 rounded bg-muted/70 px-1.5 py-0.5 text-[10px] font-medium text-primary hover:bg-muted hover:underline"
                >
                  <Pencil className="size-2.5" /> Điền thông tin
                </button>
              )}
            </span>
          )}
          {slot.customer?.phone && (
            <span className="font-mono text-[11px] text-muted-foreground">
              {slot.customer.phone}
            </span>
          )}
          {slot.customerEmail && (
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
              <Mail className="size-3" />
              {slot.customerEmail}
            </span>
          )}
        </div>

        {slot.kind === 'warranty' && (
          <div className="flex items-center gap-1 text-[11px]">
            {origin ? (
              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                <ShieldCheck className="size-3" /> Bảo hành cho chỗ {origin}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <Link2Off className="size-3" /> Không nối được chỗ gốc (đã xoá
                hoặc đơn cũ)
              </span>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-muted-foreground">
          <span>
            Bán: <span className="font-mono">{formatDateOnly(slot.soldAt) || '—'}</span>
          </span>
          <span className={outlives ? 'text-amber-700 dark:text-amber-300' : ''}>
            Khách dùng tới:{' '}
            <span className="font-mono">{formatDateOnly(slot.expiresAt) || '—'}</span>
            {outlives && (
              <AlertTriangle
                className="ml-1 inline size-3"
                aria-label="Dài hơn hạn tài khoản"
              />
            )}
          </span>
          <span>
            Bảo hành tới:{' '}
            <span className="font-mono">{formatDateOnly(slot.warrantyUntil) || '—'}</span>
          </span>
        </div>
        {slot.note && (
          <p className="text-[11px] text-muted-foreground">{slot.note}</p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <SoldPriceDisplay value={slot.soldPrice} kind={slot.kind} />
        {canManage && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                mode="icon"
                size="sm"
                aria-label={`Thao tác chỗ ${slot.slotNo}`}
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem onClick={onEdit}>
                <Pencil className="size-4" /> Sửa
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={onRevoke}>
                <Undo2 className="size-4" /> Thu hồi chỗ
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </div>
  );
}

/**
 * "Thêm … chỗ đã share" — `count` is how many to ADD, not the total.
 * Partial success keeps the added part → we MUST reload the account.
 */
function BulkAdd({ account, disabled }: { account: GptAccount; disabled: boolean }) {
  const bulk = useBulkGptSlots();
  const refresh = useRefreshGptAccount();
  const [count, setCount] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(count);
    if (!Number.isInteger(n) || n < 1) return;
    try {
      const updated = await bulk.mutateAsync({ id: account.id, count: n });
      toast.success(
        `Đã thêm ${n} chỗ đã share — còn ${updated.freeSlots}/${updated.maxSlots} chỗ trống`,
      );
      setCount('');
    } catch (err) {
      const e = parseApiError(err);
      if (e.code === 'GPT_SLOT_PARTIALLY_ADDED') {
        await refresh(account.id);
        toast.warning(e.message);
        setCount('');
        return;
      }
      if (e.code === 'GPT_SLOT_LIMIT_REACHED') {
        await refresh(account.id);
      }
      toast.error(e.message);
    }
  };

  return (
    <form onSubmit={submit} className="flex items-center gap-1.5">
      <label htmlFor="gpt-bulk-count" className="text-[11px] text-muted-foreground">
        Thêm
      </label>
      <Input
        id="gpt-bulk-count"
        inputMode="numeric"
        value={count}
        onChange={(e) => setCount(e.target.value.replace(/\D/g, '').slice(0, 3))}
        placeholder={String(Math.max(1, account.freeSlots))}
        disabled={disabled || bulk.isPending}
        className="h-8 w-14 text-center font-mono text-xs"
      />
      <span className="text-[11px] text-muted-foreground">chỗ đã share</span>
      <Button
        type="submit"
        variant="outline"
        size="sm"
        className="h-8 gap-1 text-xs"
        disabled={disabled || bulk.isPending || !count}
      >
        {bulk.isPending ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <Plus className="size-3.5" />
        )}
        Thêm
      </Button>
    </form>
  );
}

function RevokeDialog({
  account,
  slot,
  onOpenChange,
}: {
  account: GptAccount;
  slot: GptSlot | null;
  onOpenChange: (open: boolean) => void;
}) {
  const remove = useRemoveGptSlot();
  if (!slot) return null;
  const name = slotCustomerName(slot);

  const handle = async () => {
    try {
      await remove.mutateAsync({ id: account.id, slotId: slot.id });
      toast.success(`Đã thu hồi chỗ #${slot.slotNo}`);
      onOpenChange(false);
    } catch (err) {
      toast.error(parseApiError(err).message);
    }
  };

  return (
    <Dialog open={!!slot} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Undo2 className="size-4 text-destructive" /> Thu hồi chỗ #{slot.slotNo}?
          </DialogTitle>
          <DialogDescription className="text-xs">
            {account.item.code} · {name ?? 'Chưa rõ khách'}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-2 py-2 text-xs text-muted-foreground">
          <p>
            Chỗ số <strong>{slot.slotNo}</strong> sẽ trống và được cấp lại cho
            lần bán sau.
          </p>
          {slot.kind !== 'warranty' && (
            <p className="flex items-start gap-1.5">
              <CalendarClock className="mt-0.5 size-3.5 shrink-0" />
              Nếu có chỗ bảo hành trỏ về chỗ này, chỗ đó vẫn giữ — chỉ mất đường
              nối.
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          <Button
            variant="outline"
            size="sm"
            className="text-xs"
            onClick={() => onOpenChange(false)}
            disabled={remove.isPending}
          >
            Huỷ
          </Button>
          <Button
            variant="destructive"
            size="sm"
            className="gap-1.5 text-xs"
            onClick={handle}
            disabled={remove.isPending}
          >
            {remove.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Undo2 className="size-3.5" />
            )}
            Thu hồi
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
