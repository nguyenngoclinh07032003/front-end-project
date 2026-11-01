import { Card, CardFooter, CardTable } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function AttendanceGridSkeleton() {
  return (
    <Card className="border border-border shadow-xs">
      {/* Toolbar Skeleton */}
      <div className="p-4 sm:p-5 border-b border-border flex flex-col gap-3.5 bg-card w-full">
        <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Month / Year Navigator */}
          <div className="flex items-center gap-2">
            <Skeleton className="size-8 rounded-md" />
            <Skeleton className="h-8 w-36 rounded-md" />
            <Skeleton className="size-8 rounded-md" />
            <Skeleton className="h-8 w-20 rounded-md" />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <Skeleton className="h-8.5 w-24 rounded-md" />
            <Skeleton className="h-8.5 w-32 rounded-md" />
          </div>
        </div>

        {/* Filter controls row */}
        <div className="w-full flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-44 rounded-md" />
            <Skeleton className="h-8 w-36 rounded-md" />
          </div>
          <Skeleton className="h-5 w-48 rounded-md" />
        </div>
      </div>

      {/* Grid Skeleton */}
      <CardTable>
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted">
                {/* Employee header */}
                <th className="py-2.5 px-3 min-w-[180px] border-e border-border sticky left-0 bg-muted z-10">
                  <Skeleton className="h-4 w-24 rounded" />
                </th>

                {/* 15 Sample day headers */}
                {Array.from({ length: 15 }).map((_, i) => (
                  <th
                    key={i}
                    className="py-1.5 px-1 min-w-[52px] max-w-[52px] text-center border-e border-border font-mono"
                  >
                    <div className="flex flex-col items-center gap-0.5">
                      <Skeleton className="h-3 w-5 rounded" />
                      <Skeleton className="h-3.5 w-4 rounded" />
                    </div>
                  </th>
                ))}

                {/* Summary Headers */}
                <th className="py-2 px-2.5 min-w-[65px] text-center border-e border-border bg-muted">
                  <Skeleton className="h-3 w-10 mx-auto rounded" />
                </th>
                <th className="py-2 px-2.5 min-w-[65px] text-center border-e border-border bg-muted">
                  <Skeleton className="h-3 w-10 mx-auto rounded" />
                </th>
                <th className="py-2 px-2.5 min-w-[65px] text-center bg-muted">
                  <Skeleton className="h-3 w-10 mx-auto rounded" />
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {Array.from({ length: 5 }).map((_, rIdx) => (
                <tr key={rIdx} className="hover:bg-muted/30">
                  {/* Sticky employee cell */}
                  <td className="py-2.5 px-3 min-w-[180px] border-e border-border sticky left-0 bg-background z-10">
                    <div className="flex items-center gap-2.5">
                      <Skeleton className="size-7 rounded-full shrink-0" />
                      <div className="flex flex-col gap-1 min-w-0">
                        <Skeleton className="h-3.5 w-24 rounded" />
                        <Skeleton className="h-3 w-14 rounded" />
                      </div>
                    </div>
                  </td>

                  {/* Sample day cells */}
                  {Array.from({ length: 15 }).map((_, cIdx) => (
                    <td
                      key={cIdx}
                      className="py-2 px-1 min-w-[52px] max-w-[52px] text-center border-e border-border"
                    >
                      {cIdx % 3 === 0 ? (
                        <Skeleton className="h-5 w-9 mx-auto rounded" />
                      ) : cIdx % 5 === 0 ? (
                        <Skeleton className="h-5 w-9 mx-auto rounded-full" />
                      ) : (
                        <div className="h-5" />
                      )}
                    </td>
                  ))}

                  {/* Summary counts */}
                  <td className="py-2 px-2.5 text-center border-e border-border">
                    <Skeleton className="h-4 w-6 mx-auto rounded" />
                  </td>
                  <td className="py-2 px-2.5 text-center border-e border-border">
                    <Skeleton className="h-4 w-6 mx-auto rounded" />
                  </td>
                  <td className="py-2 px-2.5 text-center">
                    <Skeleton className="h-4 w-6 mx-auto rounded" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardTable>

      <CardFooter className="py-3 px-5 border-t border-border flex justify-between items-center text-xs text-muted-foreground">
        <Skeleton className="h-4 w-36 rounded" />
        <Skeleton className="h-4 w-28 rounded" />
      </CardFooter>
    </Card>
  );
}
