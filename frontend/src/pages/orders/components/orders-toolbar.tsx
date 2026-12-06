import {
  PhoneCall,
  RefreshCw,
  RotateCcw,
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
  hasFilter?: boolean;
  onResetFilters?: () => void;
  onOpenCreateHotline: () => void;
  onRefresh: () => Promise<void>;
  isRefreshing?: boolean;
  canCreate?: boolean;
}

export function OrdersToolbar({
  searchQuery,
  onSearchChange,
  selectedSource,
  onSourceChange,
  selectedRequestType,
  onRequestTypeChange,
  hasFilter = false,
  onResetFilters,
  onOpenCreateHotline,
  onRefresh,
  isRefreshing = false,
  canCreate = true,
}: OrdersToolbarProps) {
  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 rounded-xl border border-border/80 bg-card p-3.5 shadow-xs">
      {/* Left: Filters & Search */}
      <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="pointer-events-none size-3.5 absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Tìm theo mã đơn (REQ-..., KP-...), tên khách, SĐT..."
            value={searchQuery}
            maxLength={100}
            onChange={(e) => onSearchChange(e.target.value)}
            className="h-9 text-xs ps-9 pe-8"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              title="Xóa tìm kiếm"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {/* Source Filter */}
        <div className="w-full sm:w-44">
          <Select
            value={selectedSource}
            onValueChange={(v) => onSourceChange(v as RequestSource | 'ALL')}
          >
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Nguồn đơn hàng" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">
                Tất cả nguồn đơn
              </SelectItem>
              <SelectItem value="HOTLINE" className="text-xs">
                Tổng đài (Hotline)
              </SelectItem>
              <SelectItem value="APP" className="text-xs">
                Ứng dụng khách hàng
              </SelectItem>
              <SelectItem value="REWORK" className="text-xs">
                Đơn khắc phục (72h)
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Request Type Filter */}
        <div className="w-full sm:w-44">
          <Select
            value={selectedRequestType}
            onValueChange={(v) => onRequestTypeChange(v as RequestType | 'ALL')}
          >
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Loại yêu cầu" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">
                Tất cả loại yêu cầu
              </SelectItem>
              <SelectItem value="STANDARD" className="text-xs">
                Dịch vụ tiêu chuẩn
              </SelectItem>
              <SelectItem value="WARRANTY" className="text-xs">
                Yêu cầu bảo hành
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {hasFilter && onResetFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onResetFilters}
            className="h-9 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-3.5" />
            Đặt lại
          </Button>
        )}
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

