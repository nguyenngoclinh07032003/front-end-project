import {
  Hourglass,
  PhoneCall,
  RefreshCw,
  Search,
  X,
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
import { RequestSource, RequestType } from '../types/order.types';

interface OrdersToolbarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedSource: RequestSource | 'ALL';
  onSourceChange: (source: RequestSource | 'ALL') => void;
  selectedRequestType: RequestType | 'ALL';
  onRequestTypeChange: (type: RequestType | 'ALL') => void;
  onOpenCreateHotline: () => void;
  onRefresh: () => Promise<void>;
  isRefreshing?: boolean;
  canCreate?: boolean;
  onOpenExtensions?: () => void;
  pendingExtensionsCount?: number;
}

export function OrdersToolbar({
  searchQuery,
  onSearchChange,
  selectedSource,
  onSourceChange,
  selectedRequestType,
  onRequestTypeChange,
  onOpenCreateHotline,
  onRefresh,
  isRefreshing = false,
  canCreate = true,
  onOpenExtensions,
  pendingExtensionsCount = 0,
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
            maxLength={100}
            onChange={(e) => onSearchChange(e.target.value)}
            className="h-9 text-xs pl-8 pr-7"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              title="Xóa tìm kiếm"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {/* Source Filter */}
        <div className="min-w-[160px]">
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

        {/* Request Type Filter */}
        <div className="min-w-[150px]">
          <Select value={selectedRequestType} onValueChange={(v) => onRequestTypeChange(v as any)}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Loại yêu cầu" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">
                Tất cả loại yêu cầu
              </SelectItem>
              <SelectItem value="STANDARD" className="text-xs">
                🛠️ Tiêu chuẩn (STANDARD)
              </SelectItem>
              <SelectItem value="WARRANTY" className="text-xs">
                🛡️ Bảo hành (WARRANTY)
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2 justify-end shrink-0">
        {onOpenExtensions && (
          <Button
            variant="outline"
            size="sm"
            className="h-9 text-xs gap-1.5 relative border-amber-500/30 text-amber-600 hover:bg-amber-500/10"
            onClick={onOpenExtensions}
            title="Xem danh sách đề nghị xin gia hạn từ kỹ thuật viên"
          >
            <Hourglass className="size-3.5" />
            Gia hạn
            {Boolean(pendingExtensionsCount && pendingExtensionsCount > 0) && (
              <span className="size-4 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center -mr-1 shadow-xs">
                {pendingExtensionsCount}
              </span>
            )}
          </Button>
        )}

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

        {canCreate && (
          <Button
            size="sm"
            className="h-9 text-xs gap-1.5 font-medium shadow-xs bg-primary text-primary-foreground"
            onClick={onOpenCreateHotline}
          >
            <PhoneCall className="size-3.5" />
            Tạo đơn Hotline
          </Button>
        )}
      </div>
    </div>
  );
}

