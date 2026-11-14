import { useMemo } from 'react';
import {
  Calendar,
  Filter,
  RefreshCw,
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
    <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-card p-3 rounded-xl border border-border/70 shadow-2xs">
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

      {/* Right: Actions */}
      <div className="flex items-center gap-2 justify-end shrink-0">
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

