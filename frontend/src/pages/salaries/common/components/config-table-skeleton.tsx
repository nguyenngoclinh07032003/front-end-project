import { Card, CardFooter, CardTable } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface Props {
  columnsCount?: number;
  rowsCount?: number;
  onlyTable?: boolean;
}

export function ConfigTableSkeleton({
  columnsCount = 5,
  rowsCount = 6,
  onlyTable = false,
}: Props) {
  const tableContent = (
    <div className="w-full overflow-x-auto">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-border bg-muted/40">
            <th className="py-2.5 px-4 min-w-[200px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
              Nhân viên
            </th>
            {Array.from({ length: Math.max(1, columnsCount - 2) }).map((_, i) => (
              <th
                key={i}
                className="py-2.5 px-4 min-w-[150px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider"
              >
                <Skeleton className="h-4 w-24 rounded" />
              </th>
            ))}
            <th className="py-2.5 px-4 min-w-[100px] text-center font-bold text-foreground text-xs uppercase tracking-wider">
              <span className="sr-only">Thao tác</span>
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-border">
          {Array.from({ length: rowsCount }).map((_, rowIdx) => (
            <tr key={rowIdx} className="hover:bg-muted/30">
              {/* User */}
              <td className="py-3 px-4 min-w-[200px] border-e border-border">
                <div className="flex items-center gap-2.5">
                  <Skeleton className="size-8 rounded-full" />
                  <div className="flex flex-col gap-1">
                    <Skeleton className="h-4 w-28 rounded" />
                    <Skeleton className="h-3 w-16 rounded" />
                  </div>
                </div>
              </td>

              {/* Middle columns */}
              {Array.from({ length: Math.max(1, columnsCount - 2) }).map((_, colIdx) => (
                <td
                  key={colIdx}
                  className="py-3 px-4 min-w-[150px] border-e border-border"
                >
                  <Skeleton className="h-4.5 w-24 rounded" />
                </td>
              ))}

              {/* Actions */}
              <td className="py-3 px-4 min-w-[100px] text-center">
                <div className="flex justify-center gap-1">
                  <Skeleton className="size-7 rounded" />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  if (onlyTable) {
    return tableContent;
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar Skeleton */}
      <div className="p-4 border border-border rounded-lg bg-card flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-44 rounded-md" />
          <Skeleton className="h-8 w-48 rounded-md" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-48 rounded-md" />
          <Skeleton className="h-8 w-9 rounded-md" />
          <Skeleton className="h-8 w-36 rounded-md" />
        </div>
      </div>

      {/* Table Card Skeleton */}
      <Card className="border border-border shadow-xs overflow-hidden">
        <CardTable>{tableContent}</CardTable>

        <CardFooter className="py-3 px-6 border-t border-border flex justify-between items-center">
          <Skeleton className="h-4 w-32 rounded" />
          <Skeleton className="h-4 w-40 rounded" />
        </CardFooter>
      </Card>
    </div>
  );
}
