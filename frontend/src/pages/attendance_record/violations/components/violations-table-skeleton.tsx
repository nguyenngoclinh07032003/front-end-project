import { Card, CardFooter, CardTable } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function ViolationsTableSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      {/* Summary KPI Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Total Violations Card */}
        <Card className="border border-border p-4.5 bg-card">
          <div className="flex items-center justify-between">
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-28 rounded" />
              <Skeleton className="h-7 w-16 rounded" />
            </div>
            <Skeleton className="size-11 rounded-lg" />
          </div>
        </Card>

        {/* Total Fine Amount Card */}
        <Card className="border border-border p-4.5 bg-card">
          <div className="flex items-center justify-between">
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-28 rounded" />
              <Skeleton className="h-7 w-32 rounded" />
            </div>
            <Skeleton className="size-11 rounded-lg" />
          </div>
        </Card>

        {/* Status / Tip Card */}
        <Card className="hidden lg:flex border border-border p-4.5 bg-card items-center">
          <div className="space-y-2 w-full">
            <Skeleton className="h-4 w-36 rounded" />
            <Skeleton className="h-3 w-48 rounded" />
          </div>
        </Card>
      </div>

      {/* Main Table Card Skeleton */}
      <Card className="border border-border shadow-xs overflow-hidden">
        {/* Toolbar Skeleton */}
        <div className="p-5 border-b border-border flex flex-col gap-3.5 bg-card w-full">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Left: Date range and quick filters */}
            <div className="flex items-center gap-2 flex-wrap">
              <Skeleton className="h-8.5 w-32 rounded-md" />
              <Skeleton className="h-8.5 w-32 rounded-md" />
              <div className="flex items-center gap-1.5">
                <Skeleton className="h-8 w-20 rounded-md" />
                <Skeleton className="h-8 w-28 rounded-md" />
                <Skeleton className="h-8 w-16 rounded-md" />
              </div>
            </div>

            {/* Right: Employee filter & Actions */}
            <div className="flex items-center gap-2 shrink-0">
              <Skeleton className="h-8.5 w-44 rounded-md" />
              <Skeleton className="h-8.5 w-24 rounded-md" />
              <Skeleton className="h-8.5 w-32 rounded-md" />
            </div>
          </div>
        </div>

        {/* Table Skeleton */}
        <CardTable>
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-muted">
                  <th className="py-2.5 px-4 min-w-[120px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                    Ngày vi phạm
                  </th>
                  <th className="py-2.5 px-4 min-w-[180px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                    Nhân viên
                  </th>
                  <th className="py-2.5 px-4 min-w-[260px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                    Lý do / Mô tả
                  </th>
                  <th className="py-2.5 px-4 min-w-[140px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider text-right">
                    Tiền phạt
                  </th>
                  <th className="py-2.5 px-4 min-w-[150px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                    Người ghi
                  </th>
                  <th className="py-2.5 px-4 min-w-[140px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                    Thời gian ghi
                  </th>
                  <th className="py-2.5 px-4 min-w-[90px] text-center font-bold text-foreground text-xs uppercase tracking-wider">
                    <span className="sr-only">Thao tác</span>
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx} className="hover:bg-muted/30">
                    {/* Ngày vi phạm */}
                    <td className="py-3 px-4 min-w-[120px] border-e border-border">
                      <Skeleton className="h-4 w-20 rounded" />
                    </td>

                    {/* Nhân viên */}
                    <td className="py-3 px-4 min-w-[180px] border-e border-border">
                      <div className="flex items-center gap-2.5">
                        <Skeleton className="size-7 rounded-full" />
                        <div className="flex flex-col gap-1">
                          <Skeleton className="h-4 w-24 rounded" />
                          <Skeleton className="h-3 w-14 rounded" />
                        </div>
                      </div>
                    </td>

                    {/* Mô tả */}
                    <td className="py-3 px-4 min-w-[260px] border-e border-border">
                      <Skeleton className="h-4 w-48 rounded" />
                    </td>

                    {/* Tiền phạt */}
                    <td className="py-3 px-4 min-w-[140px] border-e border-border text-right">
                      <Skeleton className="h-5 w-20 ms-auto rounded" />
                    </td>

                    {/* Người ghi */}
                    <td className="py-3 px-4 min-w-[150px] border-e border-border">
                      <Skeleton className="h-4 w-24 rounded" />
                    </td>

                    {/* Thời gian ghi */}
                    <td className="py-3 px-4 min-w-[140px] border-e border-border">
                      <Skeleton className="h-3.5 w-24 rounded" />
                    </td>

                    {/* Thao tác */}
                    <td className="py-3 px-4 min-w-[90px] text-center">
                      <div className="flex justify-center gap-1">
                        <Skeleton className="size-7 rounded" />
                        <Skeleton className="size-7 rounded" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardTable>

        {/* Footer Skeleton */}
        <CardFooter className="py-3 px-6 border-t border-border flex justify-between items-center">
          <Skeleton className="h-4 w-32 rounded" />
          <Skeleton className="h-4 w-40 rounded" />
        </CardFooter>
      </Card>
    </div>
  );
}
