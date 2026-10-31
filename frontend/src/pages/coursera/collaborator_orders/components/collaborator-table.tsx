import { useEffect, useMemo, useState } from 'react';
import {
  ColumnDef,
  getCoreRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table';
import {
  Search,
  Plus,
  RefreshCw,
  Edit,
  X,
  Phone,
  UserCheck,
  UserX,
  Loader2,
  BookOpen,
  ShieldAlert,
} from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardFooter, CardTable } from '@/components/ui/card';
import { useMinDelay } from '@/hooks/use-min-delay';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { useCollaborators } from '../api';
import { useAuth } from '@/auth/context/auth-context';
import {
  CollaboratorFilterParams,
  CollaboratorItem,
} from '../types';
import { CollaboratorDialog } from './collaborator-dialog';
import { CollaboratorTableSkeleton } from './collaborator-table-skeleton';

interface Props {
  canManage?: boolean;
}

function formatDate(dateString?: string | null): string {
  if (!dateString) return '—';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    }).format(d);
  } catch {
    return dateString;
  }
}

export function CollaboratorTable({ canManage: canManageProp }: Props) {
  const { can, isAdmin, hasRole } = useAuth();
  const canManage =
    canManageProp ??
    (can('collaborators:manage') || hasRole('admin') || isAdmin);
  const canViewCollaborators =
    can('collaborators:view') || hasRole('admin') || isAdmin;
  const canViewOrders =
    can('collaborator_orders:view') || hasRole('admin') || isAdmin;

  // Pagination & Sorting State
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  });

  const [sorting, setSorting] = useState<SortingState>([]);

  // Search input with 350ms debounce
  const [searchInputValue, setSearchInputValue] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchInputValue.trim();
      setDebouncedSearch(trimmed);
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInputValue]);

  // Filter States
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Dialog State
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedCollaborator, setSelectedCollaborator] = useState<CollaboratorItem | null>(null);

  const handleResetFilters = () => {
    setSearchInputValue('');
    setDebouncedSearch('');
    setStatusFilter('all');
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  };

  // Build query params
  const queryParams = useMemo(() => {
    const params: CollaboratorFilterParams = {
      page: pagination.pageIndex + 1,
      limit: pagination.pageSize,
    };

    if (debouncedSearch.trim()) {
      params.search = debouncedSearch.trim();
    }

    if (statusFilter === 'active') {
      params.isActive = true;
    } else if (statusFilter === 'inactive') {
      params.isActive = false;
    }

    if (sorting.length > 0) {
      const sortField = sorting[0].id;
      if (sortField === 'full_name' || sortField === 'fullName') {
        params.sortBy = 'full_name';
      } else if (sortField === 'created_at' || sortField === 'createdAt') {
        params.sortBy = 'created_at';
      } else if (sortField === 'updated_at' || sortField === 'updatedAt') {
        params.sortBy = 'updated_at';
      }
      params.order = sorting[0].desc ? 'desc' : 'asc';
    }

    return params;
  }, [pagination.pageIndex, pagination.pageSize, debouncedSearch, statusFilter, sorting]);

  // Fetch API
  const {
    data,
    isLoading: isQueryLoading,
    isFetching,
    refetch,
  } = useCollaborators(queryParams, { enabled: canViewCollaborators });

  const { showInitialSkeleton, isTableLoading } = useMinDelay({
    isLoading: isQueryLoading,
    isFetching,
    hasData: !!data,
    triggerKey: queryParams,
    options: {
      initialDelay: 800,
      subsequentDelay: 650,
    },
  });

  const items = useMemo(() => {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (Array.isArray((data as any).items)) return (data as any).items;
    if (Array.isArray((data as any).data)) return (data as any).data;
    return [];
  }, [data]);

  const meta = (data as any)?.meta;

  const handleEdit = (collaborator: CollaboratorItem) => {
    setSelectedCollaborator(collaborator);
    setDialogOpen(true);
  };

  const handleCreate = () => {
    setSelectedCollaborator(null);
    setDialogOpen(true);
  };

  const headerClass =
    'font-bold text-foreground text-xs uppercase tracking-wider select-none';

  // Columns definition
  const columns = useMemo<ColumnDef<CollaboratorItem>[]>(
    () => [
      {
        id: 'full_name',
        accessorFn: (row) => row.fullName,
        header: ({ column }) => (
          <DataGridColumnHeader
            title="Collaborator"
            column={column}
            className={headerClass}
            visibility={false}
          />
        ),
        cell: ({ row }) => {
          const c = row.original;
          return (
            <div className="flex items-center gap-2.5 py-1">
              <div className="size-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                {c.fullName.charAt(0).toUpperCase()}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-semibold text-xs text-foreground truncate">
                  {c.fullName}
                </span>
                <span className="text-[11px] text-muted-foreground font-mono">
                  ID: #{c.id}
                </span>
              </div>
            </div>
          );
        },
        enableSorting: true,
        size: 220,
        meta: {
          headerClassName: 'min-w-[200px]',
          cellClassName: 'min-w-[200px]',
          skeleton: (
            <div className="flex items-center gap-2.5 py-1">
              <Skeleton className="size-8 rounded-full shrink-0" />
              <div className="flex flex-col gap-1">
                <Skeleton className="h-3.5 w-28 rounded" />
                <Skeleton className="h-2.5 w-16 rounded" />
              </div>
            </div>
          ),
        },
      },
      {
        id: 'phone',
        accessorFn: (row) => row.phone,
        header: ({ column }) => (
          <DataGridColumnHeader
            title="Phone Number"
            column={column}
            className={headerClass}
            visibility={false}
          />
        ),
        cell: ({ row }) => {
          const phone = row.original.phone;
          return phone ? (
            <div className="flex items-center gap-1.5 py-1">
              <Phone className="size-3 text-muted-foreground shrink-0" />
              <span className="font-mono text-xs text-foreground">{phone}</span>
            </div>
          ) : (
            <span className="text-muted-foreground/50 text-xs italic">—</span>
          );
        },
        enableSorting: false,
        size: 150,
        meta: {
          headerClassName: 'min-w-[150px]',
          cellClassName: 'min-w-[150px]',
          skeleton: (
            <div className="flex items-center gap-1.5 py-1">
              <Skeleton className="size-3 rounded-full shrink-0" />
              <Skeleton className="h-3.5 w-20 rounded" />
            </div>
          ),
        },
      },
      {
        id: 'note',
        accessorFn: (row) => row.note,
        header: ({ column }) => (
          <DataGridColumnHeader
            title="Note"
            column={column}
            className={headerClass}
            visibility={false}
          />
        ),
        cell: ({ row }) => {
          const note = row.original.note;
          return note ? (
            <span
              className="text-xs text-muted-foreground line-clamp-2 max-w-md py-1"
              title={note}
            >
              {note}
            </span>
          ) : (
            <span className="text-muted-foreground/50 text-xs italic">—</span>
          );
        },
        enableSorting: false,
        size: 240,
        meta: {
          headerClassName: 'min-w-[220px]',
          cellClassName: 'min-w-[220px]',
          skeleton: <Skeleton className="h-3.5 w-48 rounded" />,
        },
      },
      {
        id: 'isActive',
        header: () => (
          <span className="font-bold text-foreground text-xs uppercase tracking-wider select-none text-center block w-full">
            Status
          </span>
        ),
        cell: ({ row }) => {
          const active = row.original.isActive;
          return (
            <div className="flex justify-center">
              {active ? (
                <Badge
                  variant="success"
                  appearance="light"
                  size="sm"
                  className="gap-1 font-medium whitespace-nowrap text-[11px] px-2"
                >
                  <UserCheck className="size-3" />
                  Active
                </Badge>
              ) : (
                <Badge
                  variant="secondary"
                  size="sm"
                  className="gap-1 text-muted-foreground bg-muted font-medium whitespace-nowrap text-[11px] px-2"
                >
                  <UserX className="size-3" />
                  Inactive
                </Badge>
              )}
            </div>
          );
        },
        enableSorting: false,
        size: 110,
        meta: {
          headerClassName: 'w-[110px] min-w-[105px] max-w-[115px] text-center',
          cellClassName: 'w-[110px] min-w-[105px] max-w-[115px] text-center',
          skeleton: <Skeleton className="h-5 w-20 rounded-full mx-auto" />,
        },
      },
      {
        id: 'created_at',
        accessorFn: (row) => row.createdAt,
        header: () => (
          <span className="font-bold text-foreground text-xs uppercase tracking-wider select-none text-center block w-full">
            Created At
          </span>
        ),
        cell: ({ row }) => (
          <div className="text-center font-mono text-xs text-muted-foreground">
            {formatDate(row.original.createdAt)}
          </div>
        ),
        enableSorting: true,
        size: 130,
        meta: {
          headerClassName: 'w-[130px] min-w-[120px] max-w-[140px] text-center',
          cellClassName: 'w-[130px] min-w-[120px] max-w-[140px] text-center',
          skeleton: <Skeleton className="h-4 w-20 rounded mx-auto" />,
        },
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          if (!canManage && !canViewOrders) {
            return (
              <span className="text-center block text-muted-foreground/40">
                —
              </span>
            );
          }
          return (
            <div className="flex items-center justify-center gap-1">
              {canViewOrders && (
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs px-2 gap-1 text-primary hover:text-primary hover:bg-primary/10 cursor-pointer"
                  title="View orders referred by this collaborator"
                >
                  <Link
                    to={`/coursera/collaborator-orders?collaboratorId=${row.original.id}`}
                  >
                    <BookOpen className="size-3" />
                    <span>View Orders</span>
                  </Link>
                </Button>
              )}
              {canManage && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleEdit(row.original)}
                  className="h-7 text-xs px-2 gap-1 text-muted-foreground hover:text-foreground cursor-pointer"
                  title="Edit details"
                >
                  <Edit className="size-3" />
                  <span>Edit</span>
                </Button>
              )}
            </div>
          );
        },
        enableSorting: false,
        size: 140,
        meta: {
          headerClassName: 'w-[140px] min-w-[130px] max-w-[150px] text-center',
          cellClassName: 'w-[140px] min-w-[130px] max-w-[150px] text-center',
          skeleton: (
            <div className="flex justify-center gap-1">
              <Skeleton className="h-7 w-16 rounded" />
              <Skeleton className="h-7 w-12 rounded" />
            </div>
          ),
        },
      },
    ],
    [canManage, canViewOrders],
  );

  const table = useReactTable({
    columns,
    data: items,
    pageCount: meta?.totalPages || -1,
    getRowId: (row) => String(row.id),
    state: {
      pagination,
      sorting,
    },
    manualPagination: true,
    manualSorting: true,
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
  });

  const hasActiveFilters = Boolean(
    debouncedSearch || statusFilter !== 'all',
  );

  if (!canViewCollaborators) {
    return (
      <Card className="border border-destructive/20 bg-destructive/5">
        <div className="flex flex-col items-center justify-center py-12 text-center p-6">
          <ShieldAlert className="size-12 text-destructive mb-3" />
          <h3 className="text-base font-semibold text-foreground mb-1">
            Access Denied
          </h3>
          <p className="text-xs text-muted-foreground max-w-md">
            You do not have the required permission (<code>collaborators:view</code>) to view collaborators. Please contact an administrator for assistance.
          </p>
        </div>
      </Card>
    );
  }

  if (showInitialSkeleton) {
    return <CollaboratorTableSkeleton />;
  }

  return (
    <DataGrid
      table={table}
      recordCount={meta?.total ?? items.length}
      isLoading={isTableLoading}
      emptyMessage="No collaborators found"
      tableLayout={{
        cellBorder: true,
        rowBorder: true,
        headerBorder: true,
        headerBackground: true,
      }}
      tableClassNames={{
        headerRow:
          'font-bold text-foreground text-xs uppercase tracking-wider bg-muted',
      }}
    >
      <Card className="border border-border shadow-xs overflow-hidden">
        {/* Card Header: Search + Filter on the Left, Actions on the Right */}
        <div className="p-5 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-card w-full">
          {/* Left: Search Input + Status Filter + Clear Button */}
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            {/* Search Input */}
            <div className="relative w-full sm:w-72">
              {isTableLoading || searchInputValue !== debouncedSearch ? (
                <Loader2 className="size-4 text-primary animate-spin absolute start-3 top-1/2 -translate-y-1/2" />
              ) : (
                <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
              )}
              <Input
                placeholder="Search by name or phone..."
                className="ps-9 h-9 text-xs bg-background w-full"
                value={searchInputValue}
                onChange={(e) => setSearchInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const trimmed = searchInputValue.trim();
                    setDebouncedSearch(trimmed);
                    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                  }
                }}
              />
              {searchInputValue.length > 0 && (
                <Button
                  mode="icon"
                  variant="ghost"
                  className="absolute end-1 top-1/2 -translate-y-1/2 h-7 w-7 text-muted-foreground hover:text-foreground"
                  onClick={() => {
                    setSearchInputValue('');
                    setDebouncedSearch('');
                    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
                  }}
                >
                  <X className="size-3.5" />
                </Button>
              )}
            </div>

            {/* Status Filter */}
            <div className="w-44">
              <Select
                value={statusFilter}
                onValueChange={(val: any) => {
                  setStatusFilter(val);
                  setPagination((p) => ({ ...p, pageIndex: 0 }));
                }}
              >
                <SelectTrigger className="h-9 text-xs bg-background">
                  <SelectValue placeholder="Partnership Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Clear Filter Button */}
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="h-9 text-xs text-muted-foreground hover:text-foreground gap-1 px-2.5"
              >
                <X className="size-3.5" />
                Clear filters
              </Button>
            )}
          </div>

          {/* Right: Actions Toolbar */}
          <div className="flex items-center gap-2 shrink-0 self-end lg:self-auto">
            <Button
              variant="outline"
              size="sm"
              className="h-9 text-xs gap-1.5 px-3"
              onClick={() => refetch()}
              disabled={isTableLoading}
              title="Refresh list"
            >
              <RefreshCw
                className={`size-3.5 ${isTableLoading ? 'animate-spin' : ''}`}
              />
              Refresh
            </Button>

            {canManage && (
              <Button
                variant="primary"
                size="sm"
                className="h-9 text-xs gap-1.5 px-3.5 font-semibold"
                onClick={handleCreate}
                title="Add Collaborator"
              >
                <Plus className="size-3.5" />
                Add Collaborator
              </Button>
            )}
          </div>
        </div>

        {/* DataGrid Table */}
        <CardTable>
          <ScrollArea>
            <DataGridTable />
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardTable>

        {/* Pagination Footer identical to UserTable */}
        {meta && meta.total > 0 && (
          <CardFooter className="py-3 px-6 border-t border-border">
            <DataGridPagination sizes={[10, 20, 50, 100]} />
          </CardFooter>
        )}
      </Card>

      {/* Create / Edit Dialog */}
      <CollaboratorDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        collaborator={selectedCollaborator}
      />
    </DataGrid>
  );
}
