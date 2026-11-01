import { ReactNode } from 'react';
import { Lock, PackageOpen, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * Read-only display of an immutable identity field (product code, identity
 * email, item code/product). These are the record's IDENTITY — editing them in
 * place would silently move one thing's history onto another.
 */
export function LockedField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <span className="text-xs font-semibold text-foreground">{label}</span>
      <div className="flex min-h-9 items-center gap-2 rounded-md border border-dashed border-border bg-muted/40 px-3 py-2 text-xs">
        <Lock className="size-3.5 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1 truncate font-mono font-semibold text-foreground">
          {children}
        </div>
      </div>
    </div>
  );
}

export function LockedFieldsNote() {
  return (
    <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
      <Lock className="size-3 shrink-0" />
      Không sửa được vì đây là danh tính của bản ghi. Nhập sai thì xoá rồi tạo
      lại.
    </p>
  );
}

/**
 * Empty state with two flavours:
 * - `filtered`: there IS data, but filters hide it → offer reset.
 * - otherwise: the store is genuinely empty → explain + primary action.
 */
export function InventoryEmptyState({
  filtered,
  title,
  description,
  action,
  onResetFilters,
}: {
  filtered: boolean;
  title: string;
  description: ReactNode;
  action?: ReactNode;
  onResetFilters?: () => void;
}) {
  if (filtered) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-14 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-muted">
          <SearchX className="size-6 text-muted-foreground" />
        </div>
        <p className="text-sm font-semibold text-foreground">
          Không có kết quả khớp bộ lọc
        </p>
        <p className="max-w-sm text-xs text-muted-foreground">
          Thử bỏ bớt điều kiện lọc hoặc đổi từ khoá tìm kiếm.
        </p>
        {onResetFilters && (
          <Button
            variant="outline"
            size="sm"
            className="mt-1 text-xs"
            onClick={onResetFilters}
          >
            Xoá bộ lọc
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-center justify-center gap-3 overflow-hidden py-16 text-center">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,var(--color-primary)_0%,transparent_60%)] opacity-[0.06]"
      />
      <div className="relative flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/15 to-violet-500/15 ring-1 ring-primary/20">
        <PackageOpen className="size-8 text-primary" />
      </div>
      <p className="relative text-base font-semibold text-foreground">
        {title}
      </p>
      <div className="relative max-w-md text-xs leading-relaxed text-muted-foreground">
        {description}
      </div>
      {action && <div className="relative mt-1">{action}</div>}
    </div>
  );
}

/** Inline API error banner — shows backend `message` verbatim (already Vietnamese). */
export function ApiErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="rounded-lg border border-destructive/25 bg-destructive/10 px-3 py-2 text-xs text-destructive"
    >
      {message}
    </div>
  );
}
