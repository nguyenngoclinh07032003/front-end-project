import { Card, CardContent, CardTable } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function PayrollSkeleton() {
  return (
    <div className="flex flex-col gap-5 animate-pulse">
      {/* Banner Skeleton */}
      <div className="p-4 rounded-xl border border-border bg-card/60 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <Skeleton className="size-9 rounded-lg" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-72 rounded" />
            <Skeleton className="h-3 w-96 rounded" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
      </div>

      {/* Summary Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="border border-border/80 shadow-xs">
            <CardContent className="p-4 flex items-center justify-between">
              <div className="space-y-2">
                <Skeleton className="h-3 w-20 rounded" />
                <Skeleton className="h-6 w-32 rounded" />
                <Skeleton className="h-3 w-28 rounded" />
              </div>
              <Skeleton className="size-10 rounded-xl" />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Action and Search Toolbar Skeleton */}
      <div className="p-3.5 rounded-lg border border-border bg-card flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <Skeleton className="h-9 w-64 rounded-md" />
          <Skeleton className="h-9 w-32 rounded-md" />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Skeleton className="h-9 w-32 rounded-md" />
          <Skeleton className="h-9 w-28 rounded-md" />
        </div>
      </div>

      {/* Main Table Skeleton */}
      <Card className="border border-border shadow-xs overflow-hidden">
        <CardTable>
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="py-3 px-4 w-10 text-center">
                    <Skeleton className="size-4 rounded mx-auto" />
                  </th>
                  <th className="py-3 px-4 min-w-[180px]">
                    <Skeleton className="h-4 w-24 rounded" />
                  </th>
                  <th className="py-3 px-4 min-w-[140px]">
                    <Skeleton className="h-4 w-20 rounded" />
                  </th>
                  <th className="py-3 px-4 min-w-[140px]">
                    <Skeleton className="h-4 w-20 rounded" />
                  </th>
                  <th className="py-3 px-4 min-w-[120px]">
                    <Skeleton className="h-4 w-18 rounded" />
                  </th>
                  <th className="py-3 px-4 min-w-[130px]">
                    <Skeleton className="h-4 w-24 rounded" />
                  </th>
                  <th className="py-3 px-4 min-w-[130px]">
                    <Skeleton className="h-4 w-24 rounded" />
                  </th>
                  <th className="py-3 px-4 min-w-[160px]">
                    <Skeleton className="h-4 w-28 rounded" />
                  </th>
                  <th className="py-3 px-4 min-w-[130px]">
                    <Skeleton className="h-4 w-20 rounded" />
                  </th>
                  <th className="py-3 px-4 min-w-[130px]">
                    <Skeleton className="h-4 w-20 rounded" />
                  </th>
                  <th className="py-3 px-4 min-w-[140px] text-right">
                    <Skeleton className="h-4 w-24 rounded ml-auto" />
                  </th>
                  <th className="py-3 px-4 min-w-[110px] text-center">
                    <Skeleton className="h-4 w-16 rounded mx-auto" />
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={idx} className="hover:bg-muted/20">
                    <td className="py-3.5 px-4 text-center">
                      <Skeleton className="size-4 rounded mx-auto" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <Skeleton className="size-8 rounded-full shrink-0" />
                        <div className="space-y-1">
                          <Skeleton className="h-3.5 w-28 rounded" />
                          <Skeleton className="h-2.5 w-16 rounded" />
                        </div>
                      </div>
                    </td>
                    {Array.from({ length: 9 }).map((_, cIdx) => (
                      <td key={cIdx} className="py-3.5 px-4">
                        <Skeleton className="h-4 w-20 rounded" />
                      </td>
                    ))}
                    <td className="py-3.5 px-4 text-center">
                      <Skeleton className="h-5 w-16 rounded-full mx-auto" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardTable>
      </Card>
    </div>
  );
}
