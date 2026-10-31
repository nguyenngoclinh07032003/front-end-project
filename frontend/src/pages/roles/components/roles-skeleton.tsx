import { Card, CardHeader } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';

export function RolesSkeleton() {
  return (
    <div className="grid grid-cols-12 gap-5 items-start min-h-[calc(100vh-210px)]">
      {/* Left Column: Role List Skeleton (4 cols lg, 3 cols xl) */}
      <div className="col-span-12 lg:col-span-4 xl:col-span-3 h-full min-h-0">
        <Card className="border border-border h-full flex flex-col">
          {/* Card Header */}
          <CardHeader className="py-3 px-4 border-b border-border flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Skeleton className="size-4.5 rounded" />
              <Skeleton className="h-4.5 w-16 rounded" />
              <Skeleton className="h-4 w-6 rounded-full" />
            </div>
            <Skeleton className="h-8 w-22 rounded-md" />
          </CardHeader>

          {/* Search Bar Skeleton */}
          <div className="p-3 border-b border-border bg-muted/10">
            <Skeleton className="h-8 w-full rounded-md" />
          </div>

          {/* Role Cards List */}
          <ScrollArea className="flex-1 min-h-0">
            <div className="p-3 space-y-2.5">
              {[1, 2, 3, 4, 5].map((idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl border border-border space-y-2.5 bg-card"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <Skeleton className="h-4 w-28 rounded" />
                      <Skeleton className="h-3 w-16 rounded" />
                    </div>
                    {idx === 1 && <Skeleton className="h-4.5 w-14 rounded-full" />}
                  </div>

                  <Skeleton className="h-3 w-44 rounded" />

                  <div className="flex items-center gap-2 pt-0.5">
                    <Skeleton className="h-3.5 w-16 rounded" />
                    <Skeleton className="size-1 rounded-full" />
                    <Skeleton className="h-3.5 w-16 rounded" />
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </Card>
      </div>

      {/* Right Column: Permission Matrix Skeleton (8 cols lg, 9 cols xl) */}
      <div className="col-span-12 lg:col-span-8 xl:col-span-9 h-full min-h-0">
        <Card className="border border-border h-full flex flex-col">
          {/* Matrix Header */}
          <CardHeader className="py-2.5 px-4 border-b border-border flex items-center justify-between gap-3 shrink-0">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <Skeleton className="size-4 rounded" />
                <Skeleton className="h-5 w-36 rounded" />
                <Skeleton className="h-3.5 w-16 rounded" />
                <Skeleton className="h-4 w-14 rounded-full" />
              </div>
              <Skeleton className="h-3 w-56 rounded" />
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <Skeleton className="h-7 w-16 rounded-md" />
              <Skeleton className="h-7 w-20 rounded-md" />
            </div>
          </CardHeader>

          {/* Matrix Filter Bar */}
          <div className="px-4 py-2 border-b border-border bg-muted/10 flex items-center justify-between gap-3 shrink-0">
            <Skeleton className="h-7 w-56 max-w-sm rounded-md" />
            <Skeleton className="h-4 w-32 rounded hidden sm:block" />
          </div>

          {/* Matrix Modules List */}
          <ScrollArea className="flex-1 min-h-0">
            <div className="p-3 space-y-2.5">
              {[1, 2, 3].map((moduleIdx) => (
                <div
                  key={moduleIdx}
                  className="border border-border rounded-lg bg-card overflow-hidden"
                >
                  {/* Module Header Bar */}
                  <div className="py-1.5 px-3 bg-muted/30 border-b border-border flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Skeleton className="size-3.5 rounded" />
                      <Skeleton className="h-3.5 w-28 rounded" />
                    </div>
                    <Skeleton className="h-4 w-12 rounded" />
                  </div>

                  {/* Module Permissions Grid */}
                  <div className="p-2 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-1.5">
                    {[1, 2, 3, 4].map((permIdx) => (
                      <Skeleton key={permIdx} className="h-9 rounded-md" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>

          {/* Sticky Bottom Action Bar Skeleton */}
          <div className="py-2.5 px-4 border-t border-border bg-card/95 flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <Skeleton className="h-4 w-40 rounded" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-7 w-16 rounded-md" />
              <Skeleton className="h-7 w-24 rounded-md" />
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
