import { Card, CardFooter, CardTable } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function AttendancePeriodsTableSkeleton() {
  return (
    <Card className="border border-border shadow-xs">
      {/* Header Toolbar Skeleton */}
      <div className="p-5 border-b border-border flex flex-col gap-3.5 bg-card w-full">
        <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Left: Year picker & search */}
          <div className="flex items-center gap-2 flex-wrap">
            <Skeleton className="h-9 w-32 rounded-md" />
            <Skeleton className="h-9 w-64 rounded-md" />
          </div>

          {/* Right: Refresh & Create button */}
          <div className="flex items-center gap-2 shrink-0">
            <Skeleton className="h-9 w-24 rounded-md" />
            <Skeleton className="h-9 w-36 rounded-md" />
          </div>
        </div>

        {/* Warning or tip banner skeleton */}
        <Skeleton className="h-10 w-full rounded-md" />
      </div>

      {/* Table Skeleton */}
      <CardTable>
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted">
                <th className="py-2.5 px-4 min-w-[130px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                  Kỳ lương
                </th>
                <th className="py-2.5 px-4 min-w-[210px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                  Khoảng thời gian
                </th>
                <th className="py-2.5 px-4 min-w-[130px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider text-center">
                  Ca tối thiểu
                </th>
                <th className="py-2.5 px-4 min-w-[140px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider text-right">
                  Mức thưởng
                </th>
                <th className="py-2.5 px-4 min-w-[130px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider text-center">
                  Vi phạm tối đa
                </th>
                <th className="py-2.5 px-4 min-w-[110px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider text-center">
                  Ca chủ nhật
                </th>
                <th className="py-2.5 px-4 min-w-[130px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider text-center">
                  Bảng lương
                </th>
                <th className="py-2.5 px-4 min-w-[150px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                  Ghi chú
                </th>
                <th className="py-2.5 px-4 min-w-[100px] text-center font-bold text-foreground text-xs uppercase tracking-wider">
                  <span className="sr-only">Thao tác</span>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {Array.from({ length: 5 }).map((_, index) => (
                <tr key={index} className="hover:bg-muted/30">
                  {/* Kỳ lương */}
                  <td className="py-3.5 px-4 min-w-[130px] border-e border-border">
                    <div className="flex items-center gap-2">
                      <Skeleton className="h-5 w-20 rounded" />
                    </div>
                  </td>
                  {/* Khoảng thời gian */}
                  <td className="py-3.5 px-4 min-w-[210px] border-e border-border">
                    <div className="flex flex-col gap-1">
                      <Skeleton className="h-4 w-36 rounded" />
                      <Skeleton className="h-3 w-20 rounded" />
                    </div>
                  </td>
                  {/* Ca tối thiểu */}
                  <td className="py-3.5 px-4 min-w-[130px] border-e border-border text-center">
                    <Skeleton className="h-5 w-16 mx-auto rounded-full" />
                  </td>
                  {/* Mức thưởng */}
                  <td className="py-3.5 px-4 min-w-[140px] border-e border-border text-right">
                    <Skeleton className="h-5 w-20 ms-auto rounded" />
                  </td>
                  {/* Vi phạm tối đa */}
                  <td className="py-3.5 px-4 min-w-[130px] border-e border-border text-center">
                    <Skeleton className="h-5 w-14 mx-auto rounded-full" />
                  </td>
                  {/* Ca chủ nhật */}
                  <td className="py-3.5 px-4 min-w-[110px] border-e border-border text-center">
                    <Skeleton className="h-5 w-16 mx-auto rounded-full" />
                  </td>
                  {/* Bảng lương */}
                  <td className="py-3.5 px-4 min-w-[130px] border-e border-border text-center">
                    <Skeleton className="h-5 w-20 mx-auto rounded-full" />
                  </td>
                  {/* Ghi chú */}
                  <td className="py-3.5 px-4 min-w-[150px] border-e border-border">
                    <Skeleton className="h-4 w-28 rounded" />
                  </td>
                  {/* Thao tác */}
                  <td className="py-3.5 px-4 min-w-[100px]">
                    <div className="flex justify-center gap-1.5">
                      <Skeleton className="size-7 rounded" />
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
        <Skeleton className="h-4 w-24 rounded" />
      </CardFooter>
    </Card>
  );
}
