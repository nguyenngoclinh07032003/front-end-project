import type { Table } from '@tanstack/react-table';
import { Card, CardFooter, CardTable } from '@/components/ui/card';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';

interface EmployeeTableSkeletonProps<TData extends object> {
  table: Table<TData>;
  canCreate: boolean;
  showBulkActions: boolean;
  showResetFilters: boolean;
}

export function EmployeeTableSkeleton<TData extends object>({
  table,
  canCreate,
  showBulkActions,
  showResetFilters,
}: EmployeeTableSkeletonProps<TData>) {
  return (
    <div aria-busy="true" aria-label="Đang tải danh sách nhân viên">
      <span role="status" className="sr-only">
        Đang tải danh sách nhân viên…
      </span>
      <div inert>
        <DataGrid
          table={table}
          recordCount={0}
          isLoading
          tableLayout={{
            cellBorder: true,
            rowBorder: true,
            headerBorder: true,
            headerBackground: true,
          }}
          tableClassNames={{
            headerRow: 'text-xs uppercase tracking-wider bg-muted',
            bodyRow: '[&>td]:p-4',
          }}
        >
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
              <div className="flex flex-wrap items-center gap-3">
                <Skeleton className="h-8.5 w-72 max-w-full rounded-md" />
                <div className="flex flex-wrap items-center gap-3">
                  <Skeleton className="h-8.5 w-44 rounded-md" />
                  <Skeleton className="h-8.5 w-48 rounded-md" />
                  <Skeleton className="h-8.5 w-36 rounded-md" />
                  {showResetFilters && (
                    <Skeleton className="h-8.5 w-28 rounded-md" />
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Skeleton className="h-8.5 w-28 rounded-md" />
                {canCreate && (
                  <Skeleton className="h-8.5 w-44 rounded-md" />
                )}
              </div>
            </div>

            {showBulkActions && (
              <div className="flex flex-wrap items-center gap-2 border-b border-border p-3 text-xs">
                <Skeleton className="h-4 w-20 rounded" />
                <Skeleton className="h-8 w-40 rounded-md" />
                <Skeleton className="h-8 w-20 rounded-md" />
                <Skeleton className="h-8 w-28 rounded-md" />
                <Skeleton className="h-8 w-32 rounded-md" />
                <Skeleton className="h-4 w-56 rounded" />
              </div>
            )}

            <CardTable>
              <ScrollArea>
                {/* Reuse the live columns so labels, widths and selection match. */}
                <DataGridTable />
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            </CardTable>

            <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t p-4 text-xs text-muted-foreground">
              <div className="flex flex-wrap items-center gap-3">
                <Skeleton className="h-4 w-20 rounded" />
                <span>Số dòng trên mỗi trang</span>
                <Skeleton className="h-8 w-[70px] rounded-md" />
              </div>
              <div className="flex items-center gap-3">
                <Skeleton className="h-8 w-16 rounded-md" />
                <Skeleton className="h-4 w-24 rounded" />
                <Skeleton className="h-8 w-14 rounded-md" />
              </div>
            </CardFooter>
          </Card>
        </DataGrid>
      </div>
    </div>
  );
}
