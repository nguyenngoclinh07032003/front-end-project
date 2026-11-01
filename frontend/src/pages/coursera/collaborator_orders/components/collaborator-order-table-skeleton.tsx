import {
  Card,
  CardFooter,
  CardHeader,
  CardTable,
  CardToolbar,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function CollaboratorOrderTableSkeleton() {
  return (
    <Card className="border border-border shadow-xs">
      {/* Header Skeleton */}
      <CardHeader className="py-4 px-5 border-b border-border flex flex-col gap-3 items-stretch w-full">
        {/* Top Row: Collaborator & Search & Action Buttons */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 w-full">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <Skeleton className="h-9 w-[200px] rounded-md shrink-0" />
            <Skeleton className="h-9 w-full sm:w-80 rounded-md" />
          </div>
          <CardToolbar className="flex items-center gap-2 self-end lg:self-auto shrink-0">
            <Skeleton className="h-9 w-28 rounded-md" />
            <Skeleton className="h-9 w-32 rounded-md" />
            <Skeleton className="h-9 w-9 rounded-md" />
          </CardToolbar>
        </div>

        {/* Bottom Row: Secondary Filters & Record Count */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-border/50 w-full">
          <div className="flex flex-wrap items-center gap-2">
            {/* Course Filter */}
            <Skeleton className="h-8 w-[130px] rounded-md" />
            {/* Credential Status Filter */}
            <Skeleton className="h-8 w-[145px] rounded-md" />
            {/* Quick Toggle Button */}
            <Skeleton className="h-8 w-36 rounded-md" />
            {/* Assignee Filter */}
            <Skeleton className="h-8 w-36 rounded-md" />
            {/* Completed Filter */}
            <Skeleton className="h-8 w-[130px] rounded-md" />
            {/* Certificate Filter */}
            <Skeleton className="h-8 w-[135px] rounded-md" />
            {/* Paid Filter */}
            <Skeleton className="h-8 w-[140px] rounded-md" />
          </div>
          <Skeleton className="h-4 w-24 rounded-md ml-auto" />
        </div>
      </CardHeader>

      {/* Table Skeleton */}
      <CardTable>
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/60">
                <th className="py-3 px-3 w-12 text-center border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                  #
                </th>
                <th className="py-3 px-4 min-w-[150px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                  Collaborator
                </th>
                <th className="py-3 px-3 min-w-[90px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                  Course Code
                </th>
                <th className="py-3 px-4 min-w-[180px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                  Account
                </th>
                <th className="py-3 px-3 min-w-[140px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                  Password
                </th>
                <th className="py-3 px-4 min-w-[120px] text-right border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                  Price
                </th>
                <th className="py-3 px-3 min-w-[130px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                  Assignee
                </th>
                <th className="py-3 px-3 w-24 text-center border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                  Completed
                </th>
                <th className="py-3 px-3 w-24 text-center border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                  Certificate
                </th>
                <th className="py-3 px-3 w-28 text-center border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                  Payment
                </th>
                <th className="py-3 px-3 min-w-[130px] border-e border-border font-bold text-foreground text-xs uppercase tracking-wider">
                  Note
                </th>
                <th className="py-3 px-3 w-14 text-center font-bold text-foreground text-xs uppercase tracking-wider">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {Array.from({ length: 8 }).map((_, index) => (
                <tr key={index} className="hover:bg-muted/30">
                  <td className="py-3.5 px-3 text-center border-e border-border">
                    <Skeleton className="h-4 w-5 mx-auto rounded" />
                  </td>
                  {/* Collaborator Skeleton */}
                  <td className="py-3.5 px-4 border-e border-border">
                    <div className="space-y-1">
                      <Skeleton className="h-4 w-28 rounded" />
                      <Skeleton className="h-3 w-16 rounded" />
                    </div>
                  </td>
                  {/* Course Code */}
                  <td className="py-3.5 px-3 border-e border-border">
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </td>
                  {/* Coursera Account */}
                  <td className="py-3.5 px-4 border-e border-border">
                    <Skeleton className="h-4 w-36 rounded" />
                  </td>
                  {/* Password */}
                  <td className="py-3.5 px-3 border-e border-border">
                    <Skeleton className="h-4 w-20 rounded" />
                  </td>
                  {/* Price */}
                  <td className="py-3.5 px-4 text-right border-e border-border">
                    <Skeleton className="h-4 w-20 ml-auto rounded" />
                  </td>
                  {/* Assignee */}
                  <td className="py-3.5 px-3 border-e border-border">
                    <div className="flex items-center gap-1.5">
                      <Skeleton className="size-5 rounded-full" />
                      <Skeleton className="h-3.5 w-20 rounded" />
                    </div>
                  </td>
                  {/* Completed */}
                  <td className="py-3.5 px-3 text-center border-e border-border">
                    <Skeleton className="h-5 w-16 mx-auto rounded-full" />
                  </td>
                  {/* Certificate */}
                  <td className="py-3.5 px-3 text-center border-e border-border">
                    <Skeleton className="h-5 w-16 mx-auto rounded-full" />
                  </td>
                  {/* Paid */}
                  <td className="py-3.5 px-3 text-center border-e border-border">
                    <Skeleton className="h-5 w-18 mx-auto rounded-full" />
                  </td>
                  {/* Note */}
                  <td className="py-3.5 px-3 border-e border-border">
                    <Skeleton className="h-4 w-24 rounded" />
                  </td>
                  {/* Action */}
                  <td className="py-3.5 px-3 text-center">
                    <Skeleton className="size-7 mx-auto rounded" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardTable>

      {/* Footer Skeleton */}
      <CardFooter className="py-3 px-5 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
        <Skeleton className="h-4 w-44 rounded" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-28 rounded" />
          <Skeleton className="h-8 w-36 rounded" />
        </div>
      </CardFooter>
    </Card>
  );
}
