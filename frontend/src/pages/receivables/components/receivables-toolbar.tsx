import { RefreshCw, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ReceivableStatus } from '../types/receivable.types';

interface ReceivablesToolbarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedStatus: ReceivableStatus | 'ALL';
  onStatusChange: (status: ReceivableStatus | 'ALL') => void;
  overdueFilter: 'all' | 'overdue' | 'not_overdue';
  onOverdueFilterChange: (val: 'all' | 'overdue' | 'not_overdue') => void;
  overdueCount: number;
  onRefresh: () => void;
  isRefreshing?: boolean;
}

export function ReceivablesToolbar({
  searchQuery,
  onSearchChange,
  selectedStatus,
  onStatusChange,
  overdueFilter,
  onOverdueFilterChange,
  overdueCount,
  onRefresh,
  isRefreshing = false,
}: ReceivablesToolbarProps) {
  return (
    <div className="flex flex-col gap-3 bg-card p-3.5 rounded-xl border border-border/70 shadow-2xs">
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search input */}
        <div className="relative flex-1 min-w-[240px]">
          <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Tìm theo mã đơn (REQ-...), tên khách, SĐT..."
            value={searchQuery}
            maxLength={100}
            onChange={(e) => onSearchChange(e.target.value)}
            className="h-9 text-xs pl-8 pr-7 bg-background"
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

        {/* Status Dropdown */}
        <div className="min-w-[190px]">
          <Select
            value={selectedStatus}
            onValueChange={(v) => onStatusChange(v as ReceivableStatus | 'ALL')}
          >
            <SelectTrigger className="h-9 text-xs bg-background">
              <SelectValue placeholder="Trạng thái công nợ" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">
                Tất cả trạng thái
              </SelectItem>
              <SelectItem value="PENDING_PAYMENT" className="text-xs">
                Chờ thanh toán (PENDING_PAYMENT)
              </SelectItem>
              <SelectItem value="PARTIALLY_PAID_RECEIVABLE" className="text-xs">
                Đã trả một phần (PARTIALLY_PAID)
              </SelectItem>
              <SelectItem value="PENDING_REVIEW" className="text-xs">
                Chờ duyệt (đơn cũ) (PENDING_REVIEW)
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Refresh button */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="h-9 text-xs gap-1.5"
            title="Làm mới dữ liệu từ máy chủ"
          >
            <RefreshCw className={`size-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Làm mới
          </Button>
        </div>
      </div>

      {/* Filter Chips: Tất cả / Quá hạn / Chưa quá hạn */}
      <div className="flex items-center gap-1.5 pt-1 border-t border-border/50 text-xs">
        <span className="text-[11px] text-muted-foreground font-medium mr-1">Bộ lọc hạn:</span>
        <button
          type="button"
          onClick={() => onOverdueFilterChange('all')}
          className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
            overdueFilter === 'all'
              ? 'bg-primary text-primary-foreground font-semibold shadow-2xs'
              : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          Tất cả
        </button>

        <button
          type="button"
          onClick={() => onOverdueFilterChange('overdue')}
          className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
            overdueFilter === 'overdue'
              ? 'bg-rose-600 text-white font-semibold shadow-2xs'
              : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          <span>Quá hạn</span>
          {overdueCount > 0 && (
            <Badge
              className={`text-[10px] py-0 px-1.5 h-4 border-none ${
                overdueFilter === 'overdue'
                  ? 'bg-white/20 text-white'
                  : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
              }`}
            >
              {overdueCount}
            </Badge>
          )}
        </button>

        <button
          type="button"
          onClick={() => onOverdueFilterChange('not_overdue')}
          className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
            overdueFilter === 'not_overdue'
              ? 'bg-emerald-600 text-white font-semibold shadow-2xs'
              : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
          }`}
        >
          Chưa quá hạn
        </button>
      </div>
    </div>
  );
}
