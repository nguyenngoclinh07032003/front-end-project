import { Card, CardContent, CardHeader } from '@/components/ui/card';

export function AttendanceBonusTableSkeleton() {
  return (
    <Card className="border border-border">
      <CardHeader className="p-4 sm:p-5 border-b border-border/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-5 w-48 bg-muted rounded animate-pulse" />
            <div className="h-3.5 w-72 bg-muted/60 rounded animate-pulse" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-44 bg-muted rounded animate-pulse" />
            <div className="h-8 w-28 bg-muted rounded animate-pulse" />
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y divide-border/60">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="p-4 sm:p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-full bg-muted animate-pulse" />
                <div className="space-y-1.5">
                  <div className="h-4 w-36 bg-muted rounded animate-pulse" />
                  <div className="h-3 w-24 bg-muted/60 rounded animate-pulse" />
                </div>
              </div>
              <div className="flex items-center gap-6">
                <div className="space-y-1 text-right hidden sm:block">
                  <div className="h-4 w-28 bg-muted rounded animate-pulse ml-auto" />
                  <div className="h-3 w-20 bg-muted/60 rounded animate-pulse ml-auto" />
                </div>
                <div className="h-8 w-24 bg-muted rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
