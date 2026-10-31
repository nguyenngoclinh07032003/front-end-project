import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/auth/context/auth-context';
import {
  ColumnDef,
  getCoreRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table';
import {
  AlertTriangle,
  Check,
  Copy,
  Edit,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Search,
  User,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useUserOptions } from '@/hooks/use-user-options';
import { useSubjectOptions } from '@/pages/coursera/subjects/api';
import { useCustomerOrders, useUpdateCustomerOrder } from '../api';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';
import { useDebounce } from '@/hooks/use-debounce';
import { useMinDelay } from '@/hooks/use-min-delay';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardFooter,
  CardHeader,
  CardTable,
  CardToolbar,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  CredentialStatus,
  CustomerOrderItem,
  CustomerOrderSortBy,
  formatCurrencyVND,
  SubjectOption,
} from '../types';
import { CustomerOrderFormDialog } from './customer-order-form-dialog';
import { CustomerOrderImportDialog } from './customer-order-import-dialog';
import { CustomerOrderTableSkeleton } from './customer-order-table-skeleton';

/**
 * Account cell with quick copy button on hover
 */
function AccountCell({ account }: { account: string }) {
  const { isCopied, copyToClipboard } = useCopyToClipboard({
    onCopy: () => toast.success('Account copied to clipboard'),
  });

  return (
    <div className="flex items-center gap-1.5 font-mono text-xs text-foreground group">
      <span className="truncate max-w-[240px]" title={account}>
        {account}
      </span>
      <button
        type="button"
        onClick={() => copyToClipboard(account)}
        className="opacity-0 group-hover:opacity-100 size-5 flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-all cursor-pointer shrink-0"
        title="Copy account"
      >
        {isCopied ? (
          <Check className="size-3 text-emerald-500" />
        ) : (
          <Copy className="size-3" />
        )}
      </button>
    </div>
  );
}

/**
 * Secure Password cell handling:
 * 1. Missing key in order.account (no permission) -> check hasPassword
 * 2. Decryption error (passwordError: true)
 * 3. Empty / null / hasPassword: false
 * 4. Masked with toggle reveal and copy
 */
function PasswordCell({ order }: { order: CustomerOrderItem }) {
  const [revealed, setRevealed] = useState(false);
  const { isCopied, copyToClipboard } = useCopyToClipboard({
    onCopy: () => toast.success('Password copied to clipboard'),
  });

  const account = order.account;

  // 1. User lacks customer_orders:view_credential permission
  if (!account || !('password' in account)) {
    if (account?.hasPassword) {
      return (
        <span
          className="inline-flex items-center gap-1 text-muted-foreground text-[11px] font-medium"
          title="Password stored in system"
        >
          <Lock className="size-3 text-primary/70" />
          <span>Has password</span>
        </span>
      );
    }
    return (
      <span className="text-muted-foreground/60 italic text-[11px]">None</span>
    );
  }

  // 2. Decryption error on server
  if (account.password === null && account.passwordError) {
    return (
      <Badge
        variant="destructive"
        className="text-[10px] py-0 px-1.5 font-normal cursor-help"
        title="Cannot decrypt saved password, contact admin"
      >
        Decryption error
      </Badge>
    );
  }

  // 3. Empty password or hasPassword false
  if (!account.password || account.hasPassword === false) {
    return (
      <span className="text-muted-foreground/60 italic text-[11px]">None</span>
    );
  }

  // 4. Masked password with reveal & copy
  return (
    <div className="flex items-center gap-1 font-mono text-xs">
      <span className="select-all">
        {revealed ? account.password : '••••••••'}
      </span>
      <button
        type="button"
        onClick={() => setRevealed(!revealed)}
        className="size-5 flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
        title={revealed ? 'Hide password' : 'Show password'}
      >
        {revealed ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
      </button>
      <button
        type="button"
        onClick={() => copyToClipboard(account.password || '')}
        className="size-5 flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
        title="Copy password"
      >
        {isCopied ? (
          <Check className="size-3 text-emerald-500" />
        ) : (
          <Copy className="size-3" />
        )}
      </button>
    </div>
  );
}

/**
 * Note cell with quick in-place popover editor
 */
function NoteCell({
  order,
  canUpdate,
  onSaved,
}: {
  order: CustomerOrderItem;
  canUpdate: boolean;
  onSaved?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [noteText, setNoteText] = useState(order.note || '');
  const updateMutation = useUpdateCustomerOrder();
  const isSaving = updateMutation.isPending;

  useEffect(() => {
    setNoteText(order.note || '');
  }, [order.note, isOpen]);

  const handleSave = async () => {
    try {
      await updateMutation.mutateAsync({
        id: order.id,
        dto: { note: noteText.trim() || null },
      });
      toast.success(`Note updated for order #${order.id}`);
      setIsOpen(false);
      onSaved?.();
    } catch {
      toast.error('Failed to update note.');
    }
  };

  if (!canUpdate) {
    return order.note ? (
      <span
        className="text-xs text-foreground truncate max-w-[170px] block"
        title={order.note}
      >
        {order.note}
      </span>
    ) : (
      <span className="text-muted-foreground/40 text-xs italic">—</span>
    );
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <div
          className="flex items-center gap-1.5 py-1 px-2 rounded-md max-w-[180px] cursor-pointer hover:bg-muted/70 transition-colors group select-none"
          title={order.note || 'Click to add note'}
        >
          {order.note ? (
            <span className="truncate text-xs text-foreground font-normal">
              {order.note}
            </span>
          ) : (
            <span className="text-muted-foreground/50 text-[11px] italic">
              + Note...
            </span>
          )}
          <Edit3 className="size-3 text-muted-foreground opacity-0 group-hover:opacity-100 shrink-0 transition-opacity ml-auto" />
        </div>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-3 space-y-2.5" align="start">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-foreground">
            Note for order #{order.id}
          </span>
          <span className="text-[10px] text-muted-foreground font-mono truncate max-w-[120px]">
            {order.account?.customerName || order.customerName || 'Customer'}
          </span>
        </div>
        <Textarea
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          placeholder="Enter order note..."
          className="text-xs min-h-[70px] resize-none"
          autoFocus
        />
        <div className="flex items-center justify-end gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 text-xs px-2"
            onClick={() => setIsOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-7 text-xs px-2.5 gap-1"
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving && <Loader2 className="size-3 animate-spin" />}
            Save
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function ToggleStatusCell({
  checked,
  disabled,
  title,
  checkedColor,
  onToggle,
}: {
  checked: boolean;
  disabled?: boolean;
  title: string;
  checkedColor?: string;
  onToggle: (checked: boolean) => Promise<void>;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [currentChecked, setCurrentChecked] = useState(checked);

  useEffect(() => {
    setCurrentChecked(checked);
  }, [checked]);

  const handleChange = async (val: boolean) => {
    if (disabled || isLoading) return;
    setCurrentChecked(val);
    setIsLoading(true);
    try {
      await onToggle(val);
    } catch {
      setCurrentChecked(checked);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center">
      {isLoading ? (
        <Loader2 className="size-4 animate-spin text-primary" />
      ) : (
        <Checkbox
          checked={currentChecked}
          disabled={disabled}
          onCheckedChange={(c) => handleChange(Boolean(c))}
          size="sm"
          title={title}
          className={`cursor-pointer ${checkedColor || ''}`}
        />
      )}
    </div>
  );
}

interface CustomerOrderTableProps {
  filterAccountId?: number | null;
  onClearAccountFilter?: () => void;
}

export function CustomerOrderTable({
  filterAccountId,
  onClearAccountFilter,
}: CustomerOrderTableProps) {
  const { can, isAdmin } = useAuth();
  const { mutateAsync: updateOrder } = useUpdateCustomerOrder();

  const canCreate = can('customer_orders:create') || isAdmin;
  const canUpdate = can('customer_orders:update') || isAdmin;
  const canManage = canUpdate;
  const canViewUsers = can('users:view') || isAdmin;

  // Dialog states
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editOrder, setEditOrder] = useState<CustomerOrderItem | null>(null);

  // Pagination & Sorting state
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  });

  const [sorting, setSorting] = useState<SortingState>([
    { id: 'created_at', desc: true },
  ]);

  // Search input with 350ms debounce
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput.trim(), 350);

  // Filter states
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [assignedUserFilter, setAssignedUserFilter] = useState<string>('all');
  const [completedFilter, setCompletedFilter] = useState<string>('all');
  const [certificateFilter, setCertificateFilter] = useState<string>('all');
  const [paidFilter, setPaidFilter] = useState<string>('all');
  const [credentialStatusFilter, setCredentialStatusFilter] =
    useState<string>('all');

  // Reset pageIndex on filter change
  useEffect(() => {
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, [
    debouncedSearch,
    courseFilter,
    assignedUserFilter,
    completedFilter,
    certificateFilter,
    paidFilter,
    credentialStatusFilter,
    filterAccountId,
  ]);

  // Fetch subjects for course filter dropdown (shared cache)
  const { subjects: subjectItems } = useSubjectOptions();
  const subjects: SubjectOption[] = subjectItems;

  // Fetch assignees for assignee filter dropdown
  const { users: assignees } = useUserOptions({ enabled: canViewUsers });

  // Construct query parameters
  const queryParams = useMemo(() => {
    const params: Record<string, any> = {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
    };

    // Filter by specific account if passed
    if (filterAccountId) {
      params.accountId = filterAccountId;
    }

    // Search query
    if (debouncedSearch) {
      params.search = debouncedSearch;
    }

    // Sorting (ONLY price, created_at, updated_at allowed per Section 2.4)
    if (sorting.length > 0) {
      const field = sorting[0].id;
      const validSortMap: Record<string, CustomerOrderSortBy> = {
        price: 'price',
        created_at: 'created_at',
        createdAt: 'created_at',
        updated_at: 'updated_at',
        updatedAt: 'updated_at',
      };
      if (validSortMap[field]) {
        params.sortBy = validSortMap[field];
        params.order = sorting[0].desc ? 'desc' : 'asc';
      }
    } else {
      params.sortBy = 'created_at';
      params.order = 'desc';
    }

    // Filters
    if (courseFilter !== 'all') {
      params.courseId = Number(courseFilter);
    }
    if (assignedUserFilter !== 'all') {
      params.assignedUserId = Number(assignedUserFilter);
    }
    if (completedFilter !== 'all') {
      params.isCompleted = completedFilter === 'true';
    }
    if (certificateFilter !== 'all') {
      params.hasCertificate = certificateFilter === 'true';
    }
    if (paidFilter !== 'all') {
      params.isPaid = paidFilter === 'true';
    }
    if (credentialStatusFilter !== 'all') {
      params.credentialStatus = credentialStatusFilter as CredentialStatus;
    }

    return params;
  }, [
    pagination.pageIndex,
    pagination.pageSize,
    filterAccountId,
    debouncedSearch,
    sorting,
    courseFilter,
    assignedUserFilter,
    completedFilter,
    certificateFilter,
    paidFilter,
    credentialStatusFilter,
  ]);

  // Main Data Query - Note: NO POLLING
  const { data, isLoading, isFetching, refetch } = useCustomerOrders(queryParams);

  // Minimum duration skeleton handling (initial load: 800ms, search/filter: 650ms)
  const { showInitialSkeleton, isTableLoading } = useMinDelay({
    isLoading,
    isFetching,
    hasData: !!data,
    triggerKey: queryParams,
    options: {
      initialDelay: 800,
      subsequentDelay: 650,
    },
  });

  const items = data?.items || [];
  const totalCount = data?.pagination?.total || 0;
  const pageCount = data?.pagination?.totalPages || 1;

  // Has active filters check
  const hasActiveFilters =
    Boolean(debouncedSearch) ||
    courseFilter !== 'all' ||
    assignedUserFilter !== 'all' ||
    completedFilter !== 'all' ||
    certificateFilter !== 'all' ||
    paidFilter !== 'all' ||
    credentialStatusFilter !== 'all' ||
    Boolean(filterAccountId);

  const handleResetFilters = () => {
    setSearchInput('');
    setCourseFilter('all');
    setAssignedUserFilter('all');
    setCompletedFilter('all');
    setCertificateFilter('all');
    setPaidFilter('all');
    setCredentialStatusFilter('all');
    if (onClearAccountFilter) onClearAccountFilter();
    setPagination((p) => ({ ...p, pageIndex: 0 }));
  };

  // Define Columns
  const columns = useMemo<ColumnDef<CustomerOrderItem>[]>(() => {
    return [
      // 1. Sequential # Column
      {
        id: 'row_number',
        header: '#',
        size: 50,
        enableSorting: false,
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground text-center block w-full">
            {pagination.pageIndex * pagination.pageSize + row.index + 1}
          </span>
        ),
      },

      // 2. Course Code (Centered)
      {
        id: 'course_code',
        accessorKey: 'courseCode',
        enableSorting: false,
        size: 130,
        minSize: 110,
        header: () => (
          <span className="text-center block w-full">Course Code</span>
        ),
        cell: ({ row }) => (
          <div className="flex justify-center">
            <Badge
              variant="secondary"
              className="font-mono text-xs font-semibold py-0.5 px-2 bg-primary/10 text-primary border-primary/20"
            >
              {row.original.courseCode}
            </Badge>
          </div>
        ),
      },

      // 3. Coursera Account with credential status chip
      {
        id: 'coursera_account',
        enableSorting: false,
        size: 260,
        minSize: 220,
        header: () => <span>Account</span>,
        cell: ({ row }) => {
          const account = row.original.account;
          const email =
            account?.courseraAccount || row.original.courseraAccount || '—';
          const customerName =
            account?.customerName || row.original.customerName;
          const status = account?.credentialStatus;

          return (
            <div className="flex flex-col gap-1">
              <AccountCell account={email} />
              {customerName && (
                <span
                  className="text-[11px] text-muted-foreground truncate max-w-[240px]"
                  title={customerName}
                >
                  {customerName}
                </span>
              )}
              {status && status !== 'unverified' && (
                <div className="flex items-center gap-1">
                  {status === 'ok' && (
                    <Badge
                      variant="secondary"
                      className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-[10px] py-0 px-1.5 gap-1 font-normal w-fit"
                      title={
                        account?.credentialCheckedByName
                          ? `Login OK (by ${account.credentialCheckedByName})`
                          : 'Login OK'
                      }
                    >
                      <Check className="size-2.5" /> OK
                    </Badge>
                  )}
                  {status === 'invalid' && (
                    <Badge
                      variant="destructive"
                      className="text-[10px] py-0 px-1.5 gap-1 font-normal w-fit"
                      title="Invalid password, contact customer"
                    >
                      <AlertTriangle className="size-2.5" /> Wrong pass
                    </Badge>
                  )}
                </div>
              )}
            </div>
          );
        },
      },

      // 4. Password (Secure Cell reading from order.account)
      {
        id: 'password',
        enableSorting: false,
        size: 140,
        minSize: 120,
        header: () => <span>Password</span>,
        cell: ({ row }) => <PasswordCell order={row.original} />,
      },

      // 5. Price (Sortable & keeps string format)
      {
        id: 'price',
        accessorKey: 'price',
        size: 120,
        minSize: 100,
        header: ({ column }) => (
          <div className="flex justify-end w-full">
            <DataGridColumnHeader
              column={column}
              title="Price"
              className="text-right"
            />
          </div>
        ),
        cell: ({ row }) => (
          <div className="text-right font-mono font-semibold text-xs text-foreground pr-2">
            {formatCurrencyVND(row.original.price)}
          </div>
        ),
      },

      // 6. Assigned User
      {
        id: 'assigned_user',
        accessorKey: 'assignedUserName',
        enableSorting: false,
        size: 180,
        minSize: 150,
        header: () => <span>Assignee</span>,
        cell: ({ row }) =>
          row.original.assignedUserName ? (
            <div className="flex items-center gap-1.5 text-xs">
              <span className="size-5 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center text-[10px] shrink-0">
                {row.original.assignedUserName.charAt(0).toUpperCase()}
              </span>
              <span className="font-medium text-foreground truncate max-w-[170px]">
                {row.original.assignedUserName}
              </span>
            </div>
          ) : (
            <span className="text-muted-foreground/60 italic text-[11px]">
              Unassigned
            </span>
          ),
      },

      // 7. Completed Checkbox
      {
        id: 'is_completed',
        accessorKey: 'isCompleted',
        enableSorting: false,
        size: 95,
        minSize: 85,
        header: () => (
          <span className="text-center block w-full">Completed</span>
        ),
        cell: ({ row }) => (
          <ToggleStatusCell
            checked={Boolean(row.original.isCompleted)}
            disabled={!canManage}
            title={
              row.original.isCompleted
                ? 'Completed (Click to uncheck)'
                : 'Not completed (Click to check)'
            }
            checkedColor="data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
            onToggle={async (newVal) => {
              try {
                await updateOrder({
                  id: row.original.id,
                  dto: { isCompleted: newVal },
                });
                toast.success(
                  `Order #${row.original.id} marked as ${newVal ? 'completed' : 'incomplete'}`,
                );
              } catch {
                toast.error('Failed to update completion status.');
                throw new Error();
              }
            }}
          />
        ),
      },

      // 8. Certificate Checkbox
      {
        id: 'has_certificate',
        accessorKey: 'hasCertificate',
        enableSorting: false,
        size: 95,
        minSize: 85,
        header: () => (
          <span className="text-center block w-full">Certificate</span>
        ),
        cell: ({ row }) => (
          <ToggleStatusCell
            checked={Boolean(row.original.hasCertificate)}
            disabled={!canManage}
            title={
              row.original.hasCertificate
                ? 'Certificate issued (Click to uncheck)'
                : 'No certificate (Click to check)'
            }
            checkedColor="data-[state=checked]:bg-purple-600 data-[state=checked]:border-purple-600"
            onToggle={async (newVal) => {
              try {
                await updateOrder({
                  id: row.original.id,
                  dto: { hasCertificate: newVal },
                });
                toast.success(
                  `Order #${row.original.id} certificate ${newVal ? 'marked' : 'unmarked'}`,
                );
              } catch {
                toast.error('Failed to update certificate status.');
                throw new Error();
              }
            }}
          />
        ),
      },

      // 9. Paid Checkbox
      {
        id: 'is_paid',
        accessorKey: 'isPaid',
        enableSorting: false,
        size: 85,
        minSize: 75,
        header: () => <span className="text-center block w-full">Paid</span>,
        cell: ({ row }) => (
          <ToggleStatusCell
            checked={Boolean(row.original.isPaid)}
            disabled={!canManage}
            title={
              row.original.isPaid
                ? 'Paid (Click to mark unpaid)'
                : 'Unpaid (Click to mark paid)'
            }
            checkedColor="data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
            onToggle={async (newVal) => {
              try {
                await updateOrder({
                  id: row.original.id,
                  dto: { isPaid: newVal },
                });
                toast.success(
                  `Order #${row.original.id} marked as ${newVal ? 'paid' : 'unpaid'}`,
                );
              } catch {
                toast.error('Failed to update payment status.');
                throw new Error();
              }
            }}
          />
        ),
      },

      // 10. Note Column
      {
        id: 'note',
        accessorKey: 'note',
        enableSorting: false,
        size: 190,
        minSize: 150,
        header: () => <span>Note</span>,
        cell: ({ row }) => (
          <NoteCell order={row.original} canUpdate={canUpdate} />
        ),
      },

      // 11. Actions (Edit only, NO DELETE!)
      {
        id: 'actions',
        size: 60,
        enableSorting: false,
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) =>
          canUpdate && (
            <div className="flex items-center justify-center">
              <Button
                variant="ghost"
                size="sm"
                className="size-7 p-0 text-muted-foreground hover:text-foreground"
                onClick={() => setEditOrder(row.original)}
                title="Edit order"
              >
                <Edit className="size-3.5" />
              </Button>
            </div>
          ),
      },
    ];
  }, [pagination.pageIndex, pagination.pageSize, canUpdate, updateOrder]);

  // TanStack Table Instance
  const table = useReactTable({
    data: items,
    columns,
    state: {
      pagination,
      sorting,
    },
    pageCount,
    manualPagination: true,
    manualSorting: true,
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
  });

  const handleRefresh = async () => {
    await refetch();
    toast.success('Order list refreshed.');
  };

  if (showInitialSkeleton) {
    return <CustomerOrderTableSkeleton />;
  }

  return (
    <>
      {/* Active Account Filter Banner (If filtered by account) */}
      {filterAccountId && (
        <div className="flex items-center justify-between p-3 px-4 bg-primary/10 border border-primary/20 rounded-xl text-xs text-primary mb-3">
          <div className="flex items-center gap-2">
            <User className="size-4 shrink-0" />
            <span>
              Filtering courses for account{' '}
              <strong className="font-semibold">#{filterAccountId}</strong>
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearAccountFilter}
            className="h-7 text-xs px-2.5 text-primary hover:bg-primary/20 gap-1"
          >
            <X className="size-3.5" />
            <span>View all orders</span>
          </Button>
        </div>
      )}

      <Card className="border border-border shadow-xs">
        {/* Card Header Toolbar & Filters */}
        <CardHeader className="py-4 px-5 border-b border-border flex flex-col gap-3 items-stretch w-full">
          {/* Top Row: Search & Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
            {/* Search Input (350ms debounce) */}
            <div className="relative w-full sm:w-80">
              {isTableLoading || searchInput !== debouncedSearch ? (
                <Loader2 className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-primary animate-spin" />
              ) : (
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
              )}
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                  }
                }}
                placeholder="Search by customer name or email..."
                className="h-9 pl-9 pr-8 text-xs bg-background"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {/* Action Buttons */}
            <CardToolbar className="flex items-center gap-2 self-end sm:self-auto shrink-0">
              {canCreate && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setImportOpen(true)}
                    className="h-9 gap-1.5 text-xs"
                  >
                    <FileSpreadsheet className="size-4 text-emerald-600 dark:text-emerald-400" />
                    <span>Import Excel</span>
                  </Button>

                  <Button
                    size="sm"
                    onClick={() => setCreateOpen(true)}
                    className="h-9 gap-1.5 text-xs"
                  >
                    <Plus className="size-4" />
                    <span>Create Order</span>
                  </Button>
                </>
              )}

              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={isTableLoading}
                className="h-9 px-2.5 text-xs"
                title="Refresh data"
              >
                <RefreshCw
                  className={`size-3.5 ${isTableLoading ? 'animate-spin' : ''}`}
                />
              </Button>
            </CardToolbar>
          </div>

          {/* Bottom Row: Secondary Filters & Record Count */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-border/50 w-full">
            <div className="flex flex-wrap items-center gap-2">
              {/* Course Filter */}
              <Select value={courseFilter} onValueChange={setCourseFilter}>
                <SelectTrigger className="h-8 text-xs w-[130px] bg-background">
                  <SelectValue placeholder="Course: All" />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  <SelectItem value="all">Course: All</SelectItem>
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      <span className="font-mono">{s.code}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Credential Status Filter */}
              <Select
                value={credentialStatusFilter}
                onValueChange={setCredentialStatusFilter}
              >
                <SelectTrigger className="h-8 text-xs w-[145px] bg-background">
                  <SelectValue placeholder="Login: All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Login: All</SelectItem>
                  <SelectItem value="ok">Login OK</SelectItem>
                  <SelectItem value="invalid">
                    Wrong password (Stuck)
                  </SelectItem>
                  <SelectItem value="unverified">Unverified</SelectItem>
                </SelectContent>
              </Select>

              {/* Quick Toggle Button for Stalled Orders (credentialStatus = invalid) */}
              <Button
                type="button"
                variant={
                  credentialStatusFilter === 'invalid'
                    ? 'destructive'
                    : 'outline'
                }
                size="sm"
                onClick={() =>
                  setCredentialStatusFilter((prev) =>
                    prev === 'invalid' ? 'all' : 'invalid',
                  )
                }
                className="h-8 text-xs px-2.5 gap-1.5 font-medium cursor-pointer"
              >
                <AlertTriangle className="size-3.5" />
                <span>Stuck Orders</span>
              </Button>

              {/* Assignee Filter (if canViewUsers) */}
              {canViewUsers && (
                <Select
                  value={assignedUserFilter}
                  onValueChange={setAssignedUserFilter}
                >
                  <SelectTrigger className="h-8 text-xs w-36 bg-background">
                    <SelectValue placeholder="Assignee: All" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    <SelectItem value="all">Assignee: All</SelectItem>
                    {assignees.map((u) => (
                      <SelectItem key={u.id} value={String(u.id)}>
                        {u.fullName || u.username}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              {/* Completed Filter */}
              <Select
                value={completedFilter}
                onValueChange={setCompletedFilter}
              >
                <SelectTrigger className="h-8 text-xs w-[130px] bg-background">
                  <SelectValue placeholder="Progress: All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Progress: All</SelectItem>
                  <SelectItem value="true">Completed</SelectItem>
                  <SelectItem value="false">In Progress</SelectItem>
                </SelectContent>
              </Select>

              {/* Certificate Filter */}
              <Select
                value={certificateFilter}
                onValueChange={setCertificateFilter}
              >
                <SelectTrigger className="h-8 text-xs w-[135px] bg-background">
                  <SelectValue placeholder="Certificate: All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Certificate: All</SelectItem>
                  <SelectItem value="true">Has Certificate</SelectItem>
                  <SelectItem value="false">No Certificate</SelectItem>
                </SelectContent>
              </Select>

              {/* Paid Filter */}
              <Select value={paidFilter} onValueChange={setPaidFilter}>
                <SelectTrigger className="h-8 text-xs w-[120px] bg-background">
                  <SelectValue placeholder="Paid: All" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Paid: All</SelectItem>
                  <SelectItem value="true">Paid</SelectItem>
                  <SelectItem value="false">Unpaid</SelectItem>
                </SelectContent>
              </Select>

              {/* Reset Filters Button */}
              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="size-3 mr-1" />
                  Reset filters
                </Button>
              )}
            </div>

            {/* Total record count right-aligned */}
            <span className="text-[11px] text-muted-foreground font-medium shrink-0 ml-auto">
              Found <strong className="text-foreground">{totalCount}</strong>{' '}
              orders
            </span>
          </div>
        </CardHeader>

        {/* DataGrid Table */}
        <CardTable>
          <DataGrid
            table={table}
            recordCount={totalCount}
            isLoading={isTableLoading}
            emptyMessage="No orders found"
          >
            <div className="w-full overflow-x-auto">
              <DataGridTable />
            </div>
            <CardFooter className="py-3 px-5 border-t border-border flex items-center justify-between">
              <DataGridPagination />
            </CardFooter>
          </DataGrid>
        </CardTable>
      </Card>

      {/* Create & Edit Dialog */}
      <CustomerOrderFormDialog
        open={createOpen || Boolean(editOrder)}
        onOpenChange={(open) => {
          if (!open) {
            setCreateOpen(false);
            setEditOrder(null);
          }
        }}
        order={editOrder}
      />

      {/* 2-Step Import Dialog */}
      <CustomerOrderImportDialog open={importOpen} onOpenChange={setImportOpen} />
    </>
  );
}
