import { Card, CardFooter, CardTable } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function ShiftTableSkeleton() {
  return (
    <Card className="border border-border shadow-xs">
      {/* Header Toolbar Skeleton */}
      <div className="p-5 border-b border-border flex flex-col gap-3.5 bg-card w-full">
        <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Left: Search input */}
          <Skeleton className="h-9 w-full sm:w-80 rounded-md" />

          {/* Right: Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <Skeleton className="h-9 w-24 rounded-md" />
            <Skeleton className="h-9 w-36 rounded-md" />
          </div>
        </div>

        {/* Filters Row */}
        <div className="w-full flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <div className="flex items-center gap-2">
            <Skeleton className="h-8.5 w-36 sm:w-44 rounded-md" />
          </div>
          <Skeleton className="h-5 w-24 rounded-md" />
        </div>
      </div>

      {/* Table Skeleton */}
      <CardTable>
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted">
                <th className="py-2.5 px-4 min-w-[90px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                  Mã ca
                </th>
                <th className="py-2.5 px-4 min-w-[170px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                  Tên ca
                </th>
                <th className="py-2.5 px-4 min-w-[210px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                  Khung giờ
                </th>
                <th className="py-2.5 px-4 min-w-[120px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                  Thời lượng
                </th>
                <th className="py-2.5 px-4 min-w-[90px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider text-center">
                  Thứ tự
                </th>
                <th className="py-2.5 px-4 min-w-[130px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider text-center">
                  Lượt chấm công
                </th>
                <th className="py-2.5 px-4 min-w-[120px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                  Trạng thái
                </th>
                <th className="py-2.5 px-4 min-w-[80px] max-w-[90px] text-center font-bold text-foreground text-xs uppercase tracking-wider">
                  <span className="sr-only">Thao tác</span>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {Array.from({ length: 5 }).map((_, index) => (
                <tr key={index} className="hover:bg-muted/30">
                  <td className="py-3 px-4 min-w-[90px] border-e border-border">
                    <Skeleton className="h-5 w-12 rounded" />
                  </td>
                  <td className="py-3 px-4 min-w-[170px] border-e border-border">
                    <div className="flex flex-col gap-1">
                      <Skeleton className="h-4 w-28 rounded" />
                      <Skeleton className="h-3 w-16 rounded" />
                    </div>
                  </td>
                  <td className="py-3 px-4 min-w-[210px] border-e border-border">
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-4 w-24 rounded" />
                      <Skeleton className="h-4 w-16 rounded-full" />
                    </div>
                  </td>
                  <td className="py-3 px-4 min-w-[120px] border-e border-border">
                    <Skeleton className="h-4 w-16 rounded" />
                  </td>
                  <td className="py-3 px-4 min-w-[90px] border-e border-border text-center">
                    <Skeleton className="h-4 w-8 mx-auto rounded" />
                  </td>
                  <td className="py-3 px-4 min-w-[130px] border-e border-border text-center">
                    <Skeleton className="h-5 w-16 mx-auto rounded-full" />
                  </td>
                  <td className="py-3 px-4 min-w-[120px] border-e border-border">
                    <Skeleton className="h-5 w-20 rounded-full" />
                  </td>
                  <td className="py-3 px-4 min-w-[80px] max-w-[90px]">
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
        <Skeleton className="h-4 w-28 rounded" />
        <Skeleton className="h-4 w-20 rounded" />
      </CardFooter>
    </Card>
  );
}
