import { Card, CardFooter, CardTable } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function AttendanceApprovalsSkeleton() {
  return (
    <Card className="border border-border shadow-xs">
      <div className="p-4 sm:p-5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card">
        <Skeleton className="h-9 w-full sm:w-80 rounded-md" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-28 rounded-md" />
          <Skeleton className="h-9 w-32 rounded-md" />
        </div>
      </div>

      <CardTable>
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted">
                <th className="py-2.5 px-4 min-w-[110px] border-e border-border">
                  <Skeleton className="h-4 w-16 rounded" />
                </th>
                <th className="py-2.5 px-4 min-w-[180px] border-e border-border">
                  <Skeleton className="h-4 w-28 rounded" />
                </th>
                <th className="py-2.5 px-4 min-w-[160px] border-e border-border">
                  <Skeleton className="h-4 w-24 rounded" />
                </th>
                <th className="py-2.5 px-4 min-w-[150px] border-e border-border">
                  <Skeleton className="h-4 w-20 rounded" />
                </th>
                <th className="py-2.5 px-4 min-w-[120px] border-e border-border">
                  <Skeleton className="h-4 w-20 rounded" />
                </th>
                <th className="py-2.5 px-4 min-w-[130px] border-e border-border">
                  <Skeleton className="h-4 w-24 rounded" />
                </th>
                <th className="py-2.5 px-4 min-w-[160px] text-center">
                  <Skeleton className="h-4 w-20 mx-auto rounded" />
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="hover:bg-muted/30">
                  <td className="py-3 px-4 border-e border-border">
                    <Skeleton className="h-4 w-20 rounded" />
                  </td>
                  <td className="py-3 px-4 border-e border-border">
                    <div className="flex items-center gap-2">
                      <Skeleton className="size-7 rounded-full shrink-0" />
                      <div className="flex flex-col gap-1">
                        <Skeleton className="h-3.5 w-24 rounded" />
                        <Skeleton className="h-3 w-16 rounded" />
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 border-e border-border">
                    <Skeleton className="h-4 w-20 rounded" />
                  </td>
                  <td className="py-3 px-4 border-e border-border">
                    <Skeleton className="h-4 w-24 rounded" />
                  </td>
                  <td className="py-3 px-4 border-e border-border">
                    <Skeleton className="h-4 w-12 rounded" />
                  </td>
                  <td className="py-3 px-4 border-e border-border">
                    <Skeleton className="h-5 w-20 rounded-full" />
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-center gap-2">
                      <Skeleton className="h-7 w-16 rounded-md" />
                      <Skeleton className="h-7 w-16 rounded-md" />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardTable>

      <CardFooter className="py-3 px-5 border-t border-border flex justify-between items-center text-xs text-muted-foreground">
        <Skeleton className="h-4 w-32 rounded" />
        <Skeleton className="h-4 w-24 rounded" />
      </CardFooter>
    </Card>
  );
}
