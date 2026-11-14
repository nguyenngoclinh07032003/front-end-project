import { useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { parseApiError } from '@/lib/api-error';
import { queryKeys } from '@/lib/query-keys';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { updateUserStatuses } from '../api/user-bulk';
import { usersApi } from '../api/users.api';
import type { UserListItem, UserListResponse } from '../types';

export const isEmployee = (user: UserListItem) =>
  !(user.roles ?? []).some(
    (role) => role.name?.trim().toUpperCase() === 'CUSTOMER',
  );
export function useUserBulkSelection(
  scope: string,
  currentUserId: number | string | undefined,
  enabled: boolean,
  loading: boolean,
  showSelection: boolean = true,
  toggleShowSelection?: (value?: boolean) => void,
) {
  const [state, setState] = useState<{
    scope: string;
    items: Map<string, UserListItem>;
  }>({ scope, items: new Map() });
  const selected = useMemo(
    () =>
      state.scope === scope ? state.items : new Map<string, UserListItem>(),
    [state, scope],
  );
  const selectable = (user: UserListItem) =>
    enabled &&
    currentUserId != null &&
    String(user.id) !== String(currentUserId);
  function replace(items: UserListItem[]) {
    setState({
      scope,
      items: new Map(
        items.filter(selectable).map((item) => [String(item.id), item]),
      ),
    });
  }
  function remove(ids: string[]) {
    setState((previous) => {
      if (previous.scope !== scope) return previous;
      const next = new Map(previous.items);
      ids.forEach((id) => next.delete(id));
      return { scope, items: next };
    });
  }
  const column: ColumnDef<UserListItem> = showSelection
    ? {
        id: 'bulk_select',
        enableSorting: false,
        size: 56,
        meta: {
          headerClassName: 'w-14 text-center',
          cellClassName: 'w-14 text-center',
        },
        header: ({ table }) => {
          const rows = table
            .getRowModel()
            .rows.map((row) => row.original)
            .filter(selectable);
          return (
            <div className="flex items-center justify-center gap-1">
              <Checkbox
                aria-label="Chọn tất cả trên trang (trừ tài khoản của bạn)"
                disabled={loading || rows.length === 0}
                checked={
                  rows.length > 0 &&
                  rows.every((row) => selected.has(String(row.id)))
                    ? true
                    : rows.some((row) => selected.has(String(row.id)))
                      ? 'indeterminate'
                      : false
                }
                onCheckedChange={(checked) => {
                  setState((previous) => {
                    const next =
                      previous.scope === scope
                        ? new Map(previous.items)
                        : new Map<string, UserListItem>();
                    rows.forEach((row) => {
                      if (checked === true) next.set(String(row.id), row);
                      else next.delete(String(row.id));
                    });
                    return { scope, items: next };
                  });
                }}
              />
              {toggleShowSelection && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-5 p-0 text-muted-foreground hover:text-foreground"
                  title="Ẩn cột tích chọn"
                  onClick={() => toggleShowSelection(false)}
                >
                  <ChevronLeft className="size-3.5" />
                </Button>
              )}
            </div>
          );
        },
        cell: ({ row }) => (
          <Checkbox
            aria-label={
              selectable(row.original)
                ? 'Chọn ' + row.original.username
                : 'Không thể chọn tài khoản của bạn'
            }
            disabled={loading || !selectable(row.original)}
            checked={selected.has(String(row.original.id))}
            onCheckedChange={(checked) => {
              setState((previous) => {
                const next =
                  previous.scope === scope
                    ? new Map(previous.items)
                    : new Map<string, UserListItem>();
                if (checked === true)
                  next.set(String(row.original.id), row.original);
                else next.delete(String(row.original.id));
                return { scope, items: next };
              });
            }}
          />
        ),
      }
    : {
        id: 'bulk_select',
        enableSorting: false,
        size: 32,
        meta: {
          headerClassName: 'w-8 px-1 text-center',
          cellClassName: 'w-8 px-1 text-center',
        },
        header: () => (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-5 p-0 text-muted-foreground hover:text-foreground"
            title="Hiện cột tích chọn"
            onClick={() => toggleShowSelection?.(true)}
          >
            <ChevronRight className="size-3.5" />
          </Button>
        ),
        cell: ({ row }) => (
          <div
            className="size-full flex items-center justify-center cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              toggleShowSelection?.(true);
            }}
            title="Nhấp để hiện cột chọn"
          >
            {selected.has(String(row.original.id)) && (
              <div className="size-2 rounded-full bg-primary mx-auto" />
            )}
          </div>
        ),
      };
  return { selected, column, replace, remove, scope };
}
type Selection = ReturnType<typeof useUserBulkSelection>;
export function UserBulkActions({
  selection,
  fetchPage,
  total,
  loading,
  currentUserId,
  accept = () => true,
}: {
  selection: Selection;
  fetchPage: (page: number) => Promise<UserListResponse>;
  total: number;
  loading: boolean;
  currentUserId: number | string | undefined;
  accept?: (user: UserListItem) => boolean;
}) {
  const [selecting, setSelecting] = useState(false);
  const [error, setError] = useState('');
  const [action, setAction] = useState<{
    items: UserListItem[];
    active: boolean;
  }>();
  const scopeRef = useRef(selection.scope);
  scopeRef.current = selection.scope;
  async function all() {
    const startScope = selection.scope;
    setSelecting(true);
    setError('');
    try {
      const items: UserListItem[] = [];
      for (let page = 1; ; page++) {
        const response = await fetchPage(page);
        if (scopeRef.current !== startScope) return;
        items.push(...response.items.filter(accept));
        if (page >= response.meta.totalPages) break;
      }
      selection.replace(items);
    } catch (e) {
      setError(parseApiError(e).message);
    } finally {
      setSelecting(false);
    }
  }
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 border-b border-border p-3 text-xs">
        <span>Đã chọn {selection.selected.size}</span>
        <Button
          size="sm"
          variant="outline"
          disabled={loading || selecting || total === 0}
          onClick={() => void all()}
        >
          {selecting ? 'Đang chọn…' : 'Chọn tất cả kết quả'}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={selecting || selection.selected.size === 0}
          onClick={() => selection.replace([])}
        >
          Bỏ chọn
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={loading || selecting || selection.selected.size === 0}
          onClick={() =>
            setAction({
              items: Array.from(selection.selected.values()),
              active: false,
            })
          }
        >
          Khóa tài khoản
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={loading || selecting || selection.selected.size === 0}
          onClick={() =>
            setAction({
              items: Array.from(selection.selected.values()),
              active: true,
            })
          }
        >
          Mở khóa tài khoản
        </Button>
        <span className="text-muted-foreground">
          Không chọn tài khoản đang đăng nhập.
        </span>
        {error && (
          <p role="alert" className="w-full text-destructive">
            {error}
          </p>
        )}
      </div>
      {action && (
        <UserBulkStatusDialog
          items={action.items}
          active={action.active}
          currentUserId={currentUserId}
          onClose={() => setAction(undefined)}
          onComplete={selection.remove}
        />
      )}
    </>
  );
}
function UserBulkStatusDialog({
  items,
  active,
  currentUserId,
  onClose,
  onComplete,
}: {
  items: UserListItem[];
  active: boolean;
  currentUserId: number | string | undefined;
  onClose: () => void;
  onComplete: (ids: string[]) => void;
}) {
  const client = useQueryClient();
  const [pending, setPending] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{
    success: string[];
    failed: { user: UserListItem; message: string }[];
  }>();
  async function run() {
    setPending(true);
    try {
      const outcome = await updateUserStatuses(
        items,
        active,
        currentUserId,
        usersApi.updateStatus,
        setProgress,
      );
      setResult({
        success: outcome.success,
        failed: outcome.failed.map(({ user, error }) => ({
          user,
          message: parseApiError(error).message,
        })),
      });
      onComplete(outcome.success);
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.users.all }),
        client.invalidateQueries({ queryKey: queryKeys.accounts.all }),
      ]);
    } finally {
      setPending(false);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent
        className="max-h-[90vh] overflow-y-auto sm:max-w-lg"
        showCloseButton={!pending}
      >
        <DialogHeader>
          <DialogTitle>
            {active ? 'Mở khóa' : 'Khóa'} tài khoản hàng loạt
          </DialogTitle>
          <DialogDescription>
            Xác nhận {active ? 'mở khóa' : 'khóa'} {items.length} tài khoản đã
            chọn. Vai trò và quyền hạn của các tài khoản không thay đổi.
            {!active ? ' Các tài khoản bị khóa sẽ mất quyền đăng nhập.' : ''}
          </DialogDescription>
        </DialogHeader>
        {pending && (
          <p role="status" className="text-sm">
            Đang xử lý {progress}/{items.length}…
          </p>
        )}
        {result && (
          <div role="status" className="space-y-3 text-sm">
            <p>
              Thành công: {result.success.length}. Thất bại:{' '}
              {result.failed.length}.
            </p>
            {result.failed.length > 0 && (
              <ul className="max-h-60 list-disc space-y-2 overflow-auto ps-5 text-destructive">
                {result.failed.map(({ user, message }) => (
                  <li key={user.id}>
                    {user.fullName || user.username}: {message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <DialogFooter className="mt-5">
          <Button variant="outline" disabled={pending} onClick={onClose}>
            {result ? 'Đóng' : 'Hủy'}
          </Button>
          {!result && (
            <Button disabled={pending} onClick={() => void run()}>
              {pending ? 'Đang xử lý…' : 'Xác nhận'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
