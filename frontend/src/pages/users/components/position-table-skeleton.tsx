import { Card, CardTable } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function PositionTableSkeleton(
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _props: {
    canSeeSalary?: boolean;
  } = {},
) {
  return (
    <Card className="border border-border shadow-xs">
      {/* Header Skeleton */}
      <div className="p-4 sm:p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card w-full">
        <Skeleton className="h-9 w-full sm:w-72 rounded-md" />
        <div className="flex items-center gap-2 shrink-0">
          <Skeleton className="h-9 w-32 rounded-md" />
        </div>
      </div>

      {/* Table Skeleton */}
      <CardTable>
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="py-2.5 px-3 w-12 text-center font-bold text-foreground text-xs uppercase tracking-wider">
                  #
                </th>
                <th className="py-2.5 px-4 min-w-[180px] font-bold text-foreground text-xs uppercase tracking-wider">
                  Chức vụ
                </th>
                <th className="py-2.5 px-4 min-w-[200px] font-bold text-foreground text-xs uppercase tracking-wider">
                  Mô tả
                </th>
                <th className="py-2.5 px-4 min-w-[120px] text-center font-bold text-foreground text-xs uppercase tracking-wider">
                  Số nhân viên
                </th>
                <th className="py-2.5 px-4 min-w-[100px] text-center font-bold text-foreground text-xs uppercase tracking-wider">
                  <span className="sr-only">Hành động</span>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {Array.from({ length: 5 }).map((_, index) => (
                <tr key={index} className="hover:bg-muted/10">
                  <td className="py-3 px-3 text-center">
                    <Skeleton className="h-4 w-4 mx-auto rounded" />
                  </td>
                  <td className="py-3 px-4">
                    <Skeleton className="h-4 w-32 rounded mb-1" />
                  </td>
                  <td className="py-3 px-4">
                    <Skeleton className="h-4 w-48 rounded" />
                  </td>
                  <td className="py-3 px-4 text-center">
                    <Skeleton className="h-5 w-16 mx-auto rounded-full" />
                  </td>
                  <td className="py-3 px-4 text-center">
                    <div className="flex items-center justify-center gap-1">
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
    </Card>
  );
}
