import { useMemo } from 'react';
import {
  Calendar,
  Filter,
  RefreshCw,
  Search,
  Sparkles,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useActiveCategoriesQuery } from '@/pages/services/api/services.queries';
import {
  FALLBACK_SERVICE_CATEGORIES,
  findMatchingCategory,
} from '@/pages/users/utils/specialty-category-mapper';
import { CategoryIcon } from '@/pages/services/category-icon';

interface DispatchToolbarProps {
  selectedDate: string;
  onDateChange: (date: string) => void;
  selectedSpecialty: string;
  onSpecialtyChange: (specialty: string) => void;
  selectedDistrict: string;
  onDistrictChange: (district: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onRefresh: () => Promise<void>;
  isRefreshing?: boolean;
  // Auto-dispatch props
  isAutoDispatch?: boolean;
  onToggleAutoDispatch?: (enabled: boolean) => void;
  onBatchAutoDispatch?: () => Promise<void>;
  isBatchAssigning?: boolean;
  unassignedCount?: number;
  canManage?: boolean;
}

const DISTRICT_OPTIONS = [
  'Tất cả quận/huyện',
  'Quận Cầu Giấy',
  'Quận Đống Đa',
  'Quận Thanh Xuân',
  'Quận Ba Đình',
  'Quận Hà Đông',
];

export function DispatchToolbar({
  selectedDate,
  onDateChange,
  selectedSpecialty,
  onSpecialtyChange,
  selectedDistrict,
  onDistrictChange,
  searchQuery,
  onSearchChange,
  onRefresh,
  isRefreshing = false,
  isAutoDispatch = false,
  onToggleAutoDispatch,
  onBatchAutoDispatch,
  isBatchAssigning = false,
  unassignedCount = 0,
  canManage = true,
}: DispatchToolbarProps) {
  const { data: activeCategories = [] } = useActiveCategoriesQuery();

  const specialtyOptions = useMemo(() => {
    const categories =
      Array.isArray(activeCategories) && activeCategories.length > 0
        ? activeCategories
        : FALLBACK_SERVICE_CATEGORIES;
    const names = categories.map((c) => c.category_name);
    return ['Tất cả chuyên môn', ...Array.from(new Set(names))];
  }, [activeCategories]);

  return (
    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 bg-card p-3 rounded-xl border border-border/70 shadow-2xs">
      {/* Left: Filters */}
      <div className="flex flex-wrap items-center gap-2.5 flex-1">
        {/* Date Selector */}
        <div className="flex items-center gap-1.5 min-w-[170px]">
          <Calendar className="size-4 text-primary shrink-0" />
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
            className="h-9 text-xs font-medium cursor-pointer"
          />
        </div>

        {/* Specialty Filter */}
        <div className="min-w-[190px]">
          <Select value={selectedSpecialty} onValueChange={onSpecialtyChange}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Chuyên môn kỹ thuật" />
            </SelectTrigger>
            <SelectContent>
              {specialtyOptions.map((item) => {
                const cat = findMatchingCategory(item, activeCategories);
                return (
                  <SelectItem key={item} value={item} className="text-xs">
                    <div className="flex items-center gap-2">
                      {cat ? (
                        <CategoryIcon
                          name={cat.icon || cat.type_icon}
                          color={cat.color_icon}
                          className="inline-flex size-4 shrink-0 items-center justify-center rounded"
                          iconClassName="size-2.5"
                        />
                      ) : (
                        <Filter className="size-3 text-muted-foreground shrink-0" />
                      )}
                      <span>{item}</span>
                    </div>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>

        {/* District Filter */}
        <div className="min-w-[160px]">
          <Select value={selectedDistrict} onValueChange={onDistrictChange}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Khu vực quận huyện" />
            </SelectTrigger>
            <SelectContent>
              {DISTRICT_OPTIONS.map((item) => (
                <SelectItem key={item} value={item} className="text-xs">
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Search Input */}
        <div className="relative flex-1 min-w-[180px]">
          <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Tìm theo KTV, khách hàng, mã đơn..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="h-9 text-xs pl-8"
          />
        </div>
      </div>

      {/* Right: Actions & Auto Dispatch Switch */}
      <div className="flex flex-wrap items-center gap-2.5 justify-end shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-border/50">
        {/* Nút bật tắt Auto bắn đơn */}
        {onToggleAutoDispatch && (
          <div
            className={cn(
              'flex items-center gap-2.5 px-3 py-1.5 rounded-lg border transition-all select-none',
              isAutoDispatch
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300'
                : 'bg-muted/40 border-border text-muted-foreground hover:bg-muted/60'
            )}
            title={
              isAutoDispatch
                ? 'Hệ thống đang ở chế độ TỰ ĐỘNG BẮN ĐƠN: Tự động ghép nối KTV dựa trên chuyên môn, vị trí và lịch trống.'
                : 'Chế độ ĐIỀU PHỐI THỦ CÔNG: Quản lý tự chọn và phân công KTV cho từng đơn.'
            }
          >
            <div className="flex items-center gap-1.5">
              <Zap
                className={cn(
                  'size-3.5 shrink-0 transition-colors',
                  isAutoDispatch
                    ? 'text-emerald-600 dark:text-emerald-400 fill-emerald-500/20'
                    : 'text-muted-foreground'
                )}
              />
              <span className="text-xs font-semibold whitespace-nowrap">Auto bắn đơn</span>
            </div>

            <Switch
              size="sm"
              checked={isAutoDispatch}
              onCheckedChange={onToggleAutoDispatch}
              disabled={!canManage}
              aria-label="Bật tắt tự động bắn đơn"
              className="data-[state=checked]:bg-emerald-600"
            />

            <span
              className={cn(
                'text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider',
                isAutoDispatch
                  ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                  : 'bg-muted text-muted-foreground'
              )}
            >
              {isAutoDispatch ? 'Bật' : 'Tắt'}
            </span>
          </div>
        )}

        {/* Nút kích hoạt bắn ngay nếu đang BẬT và có đơn chưa giao */}
        {isAutoDispatch && unassignedCount > 0 && onBatchAutoDispatch && (
          <Button
            size="sm"
            variant="default"
            className="h-9 text-xs gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs animate-in fade-in zoom-in-95 duration-150"
            onClick={onBatchAutoDispatch}
            disabled={isBatchAssigning || !canManage}
            title={`Tự động ghép nối và bắn ngay ${unassignedCount} đơn chưa phân công`}
          >
            {isBatchAssigning ? (
              <RefreshCw className="size-3.5 animate-spin" />
            ) : (
              <Sparkles className="size-3.5" />
            )}
            <span>Bắn đơn ngay ({unassignedCount})</span>
          </Button>
        )}

        <Button
          variant="outline"
          size="sm"
          className="h-9 text-xs gap-1.5"
          onClick={onRefresh}
          disabled={isRefreshing}
          title="Làm mới dữ liệu điều phối từ hệ thống"
        >
          <RefreshCw
            className={`size-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
          />
          Làm mới
        </Button>
      </div>
    </div>
  );
}

