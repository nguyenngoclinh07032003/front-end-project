import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Laptop } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SessionsCardProps {
  className?: string;
}

export function SessionsCard({ className }: SessionsCardProps) {
  return (
    <Card className={cn('border border-border shadow-xs flex flex-col', className)}>
      <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-border/60">
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <Laptop className="size-4 text-primary" />
          Phiên đăng nhập & Thiết bị
        </CardTitle>
        <Badge variant="outline" className="text-xs text-muted-foreground bg-muted/30">
          Chưa hỗ trợ
        </Badge>
      </CardHeader>
      <CardContent className="pt-4 space-y-3">
        <p className="text-xs text-muted-foreground">
          Tính năng quản lý phiên đăng nhập và thiết bị hiện chưa được hỗ trợ trên hệ thống máy chủ.
        </p>
      </CardContent>
    </Card>
  );
}
