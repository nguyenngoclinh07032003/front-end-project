import {
  Filter,
  PhoneCall,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RequestSource } from '../types/order.types';

interface OrdersToolbarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedSource: RequestSource | 'ALL';
  onSourceChange: (source: RequestSource | 'ALL') => void;
  onOpenCreateHotline: () => void;
  onRefresh: () => Promise<void>;
  onResetDemoData: () => void;
  isRefreshing?: boolean;
}

export function OrdersToolbar({
  searchQuery,
  onSearchChange,
  selectedSource,
  onSourceChange,
  onOpenCreateHotline,
  onRefresh,
  onResetDemoData,
  isRefreshing = false,
}: OrdersToolbarProps) {
  return (
    <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-card p-3 rounded-xl border border-border/70 shadow-2xs">
      {/* Left: Filters & Search */}
      <div className="flex flex-wrap items-center gap-2.5 flex-1">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[220px]">
          <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Tìm theo mã đơn (REQ-..., KP-...), tên khách, SĐT..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="h-9 text-xs pl-8"
          />
        </div>

        {/* Source Filter */}
        <div className="min-w-[170px]">
          <Select value={selectedSource} onValueChange={(v) => onSourceChange(v as any)}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Nguồn đơn hàng" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">
                Tất cả nguồn đơn
              </SelectItem>
              <SelectItem value="HOTLINE" className="text-xs">
                📞 Tổng đài (Hotline)
              </SelectItem>
              <SelectItem value="APP" className="text-xs">
                📱 App Khách hàng
              </SelectItem>
              <SelectItem value="REWORK" className="text-xs">
                🔄 Đơn khắc phục (3 ngày)
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2 justify-end shrink-0">
        <Button
          variant="outline"
          size="sm"
          className="h-9 text-xs gap-1.5"
          onClick={onRefresh}
          disabled={isRefreshing}
          title="Làm mới danh sách đơn"
        >
          <RefreshCw className={`size-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          Làm mới
        </Button>

        <Button
          variant="ghost"
          size="sm"
          className="h-9 text-xs text-muted-foreground gap-1 hover:text-foreground"
          onClick={onResetDemoData}
          title="Khôi phục dữ liệu ban đầu từ src/DataJson"
        >
          <RotateCcw className="size-3.5" />
          Reset Demo
        </Button>

        <Button
          size="sm"
          className="h-9 text-xs gap-1.5 font-medium shadow-xs bg-primary text-primary-foreground"
          onClick={onOpenCreateHotline}
        >
          <PhoneCall className="size-3.5" />
          Tạo đơn Hotline
        </Button>
      </div>
    </div>
  );
}

