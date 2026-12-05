import { Skeleton } from '@/components/ui/skeleton';
import { TableCell, TableRow } from '@/components/ui/table';

export interface TableSkeletonRowsProps {
  columns: number;
  rows?: number;
}

export function TableSkeletonRows({
  columns,
  rows = 6,
}: TableSkeletonRowsProps) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rowIdx) => (
        <TableRow key={rowIdx} className="hover:bg-transparent">
          {Array.from({ length: columns }).map((__, colIdx) => (
            <TableCell key={colIdx} className="py-3.5">
              <Skeleton
                className={
                  colIdx === 0
                    ? 'h-4 w-24'
                    : colIdx === columns - 1
                      ? 'ms-auto h-4 w-16'
                      : 'h-4 w-full max-w-[160px]'
                }
              />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}
