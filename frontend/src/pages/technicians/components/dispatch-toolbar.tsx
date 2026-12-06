import { useMemo } from 'react';
import {
  Calendar,
  Clock,
  Filter,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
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
import { formatVietnamTime } from '../labels';

interface DispatchToolbarProps {
  selectedDate: string;
  onDateChange: (date: string) => void;
  selectedSpecialty: string;
  onSpecialtyChange: (specialty: string) => void;
  selectedDistrict: string;
  onDistrictChange: (district: string) => void;
  districtOptions?: string[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onRefresh: () => Promise<void>;
  isRefreshing?: boolean;
  // Auto-dispatch props
  isAutoDispatch: boolean;
  updatedAt?: string | null;
  onToggleAutoDispatch?: (enabled: boolean) => void;
  onBatchAutoDispatch?: () => Promise<void>;
  isBatchAssigning?: boolean;
  isUpdatingSettings?: boolean;
  unassignedCount?: number;
  canManage?: boolean;
  canRead?: boolean;
}

const DEFAULT_DISTRICT_OPTIONS = [
  'Tất cả quận/huyện',
  'Quận Ba Đình',
  'Quận Bắc Từ Liêm',
  'Quận Cầu Giấy',
  'Quận Đống Đa',
  'Quận Hà Đông',
  'Quận Hai Bà Trưng',
  'Quận Hoàn Kiếm',
  'Quận Hoàng Mai',
  'Quận Long Biên',
  'Quận Nam Từ Liêm',
  'Quận Tây Hồ',
  'Quận Thanh Xuân',
  'Huyện Gia Lâm',
  'Huyện Đông Anh',
  'Huyện Sóc Sơn',
  'Huyện Thanh Trì',
  'Huyện Hoài Đức',
  'Huyện Đan Phượng',
];

export function DispatchToolbar({
  selectedDate,
  onDateChange,
  selectedSpecialty,
  onSpecialtyChange,
  selectedDistrict,
  onDistrictChange,
  districtOptions,
  searchQuery,
  onSearchChange,
  onRefresh,
  isRefreshing = false,
  isAutoDispatch = false,
  updatedAt,
  onToggleAutoDispatch,
  onBatchAutoDispatch,
  isBatchAssigning = false,
  isUpdatingSettings = false,
  unassignedCount = 0,
  canManage = false,
  canRead = false,
}: DispatchToolbarProps) {
  const { data: activeCategories = [] } = useActiveCategoriesQuery();

  const availableDistricts = useMemo(() => {
    if (districtOptions && districtOptions.length > 0) {
      // Kết hợp các quận thực tế với danh sách quận đầy đủ
      const set = new Set([...districtOptions, ...DEFAULT_DISTRICT_OPTIONS]);
      return ['Tất cả quận/huyện', ...Array.from(set).filter((d) => d !== 'Tất cả quận/huyện').sort((a, b) => a.localeCompare(b, 'vi'))];
    }
    return DEFAULT_DISTRICT_OPTIONS;
  }, [districtOptions]);

  const specialtyOptions = useMemo(() => {
    const categories =
      Array.isArray(activeCategories) && activeCategories.length > 0
        ? activeCategories
        : FALLBACK_SERVICE_CATEGORIES;
    const names = categories.map((c) => c.category_name);
    return ['Tất cả chuyên môn', ...Array.from(new Set(names))];
  }, [activeCategories]);

  // Kiểm tra quyền:
  // - Có request.manage: được bật / tắt
  // - Chỉ có request.read.all: thấy công tắc nhưng disabled ("Chỉ người điều phối được đổi")
  // - Không có cả hai: ẩn công tắc
  const canSeeSwitch = canManage || canRead;
  const canToggleSwitch = canManage && !isUpdatingSettings;

  const updatedTimeStr = useMemo(() => formatVietnamTime(updatedAt), [updatedAt]);

  const todayStr = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }, []);

  const hasActiveFilters =
    selectedSpecialty !== 'Tất cả chuyên môn' ||
    selectedDistrict !== 'Tất cả quận/huyện' ||
    Boolean(searchQuery.trim());

  const handleResetFilters = () => {
    onSpecialtyChange('Tất cả chuyên môn');
    onDistrictChange('Tất cả quận/huyện');
    onSearchChange('');
  };

  const renderSwitchContent = () => {
    return (
      <div
        role="group"
        onClick={(e) => {
          if (!canToggleSwitch || !onToggleAutoDispatch) return;
          // Nếu click trực tiếp vào chính switch thì switch tự gọi onCheckedChange, không toggle 2 lần
          if ((e.target as HTMLElement).closest('[data-slot="switch"]')) {
            return;
          }
          onToggleAutoDispatch(!isAutoDispatch);
        }}
        className={cn(
          'flex flex-col justify-center gap-0.5 px-3 py-1 rounded-lg border transition-all select-none text-left',
          canToggleSwitch ? 'cursor-pointer' : 'cursor-not-allowed opacity-60',
          isAutoDispatch
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/20'
            : 'bg-muted/40 border-border text-muted-foreground hover:bg-muted/70 hover:text-foreground'
        )}
      >
        <div className="flex items-center gap-2">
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
            onCheckedChange={(checked) => {
              if (canToggleSwitch && onToggleAutoDispatch) {
                onToggleAutoDispatch(checked);
              }
            }}
            disabled={!canToggleSwitch}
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

        {/* Thời gian cập nhật gần nhất theo giờ VN */}
        {updatedTimeStr && (
          <span className="text-[10px] text-muted-foreground/80 flex items-center gap-1">
            <Clock className="size-2.5" />
            Cập nhật lúc {updatedTimeStr}
          </span>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3 rounded-xl border border-border/80 bg-card p-3.5 shadow-xs">
      {/* Left: Filters */}
      <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
        {/* Date Selector + Quick Today */}
        <div className="flex items-center gap-1.5">
          <div className="relative flex items-center">
            <Calendar className="pointer-events-none size-3.5 absolute start-2.5 text-primary" />
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => onDateChange(e.target.value)}
              className="h-9 w-[150px] ps-8 font-mono text-xs font-medium cursor-pointer"
            />
          </div>
          {selectedDate !== todayStr && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-9 px-2.5 text-xs text-primary hover:bg-primary/10"
              onClick={() => onDateChange(todayStr)}
            >
              Hôm nay
            </Button>
          )}
        </div>

        {/* Specialty Filter */}
        <div className="w-full sm:w-48">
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
        <div className="w-full sm:w-44">
          <Select value={selectedDistrict} onValueChange={onDistrictChange}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Khu vực quận huyện" />
            </SelectTrigger>
            <SelectContent className="max-h-[280px]">
              {availableDistricts.map((item) => (
                <SelectItem key={item} value={item} className="text-xs">
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Search Input */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none size-3.5 absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Tìm KTV, khách hàng, mã đơn..."
            value={searchQuery}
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

        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleResetFilters}
            className="h-9 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-3.5" />
            Đặt lại
          </Button>
        )}
      </div>

      {/* Right: Actions & Auto Dispatch Switch */}
      <div className="flex flex-wrap items-center gap-2.5 justify-end shrink-0 pt-2.5 xl:pt-0 border-t xl:border-t-0 border-border/60">
        {/* Nút bật tắt Auto bắn đơn */}
        {canSeeSwitch && (
          canManage ? (
            renderSwitchContent()
          ) : (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div>{renderSwitchContent()}</div>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs font-normal">
                  Chỉ người điều phối được đổi
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )
        )}

        {/* Nút hành động Bắn đơn ngay - Chỉ hiển thị với người có request.manage */}
        {canManage && onBatchAutoDispatch && (
          <Button
            size="sm"
            variant={unassignedCount > 0 ? 'primary' : 'outline'}
            className={cn(
              'h-9 text-xs gap-1.5 font-medium transition-all shadow-xs',
              unassignedCount > 0
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'opacity-60 text-muted-foreground border-dashed bg-transparent hover:bg-transparent cursor-not-allowed'
            )}
            onClick={onBatchAutoDispatch}
            disabled={isBatchAssigning || unassignedCount === 0}
            title={
              unassignedCount > 0
                ? `Tự động ghép nối và bắn ngay ${unassignedCount} đơn chưa phân công`
                : 'Không có đơn nào đang chờ phân công'
            }
          >
            {isBatchAssigning ? (
              <RefreshCw className="size-3.5 animate-spin" />
            ) : (
              <Sparkles className={cn('size-3.5', unassignedCount > 0 ? 'text-amber-300' : 'text-muted-foreground')} />
            )}
            <span>
              {isBatchAssigning
                ? 'Đang bắn đơn...'
                : unassignedCount > 0
                ? `Bắn đơn ngay (${unassignedCount})`
                : 'Bắn đơn ngay (0)'}
            </span>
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
