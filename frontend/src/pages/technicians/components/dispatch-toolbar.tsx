import { useState } from 'react';
import {
  Calendar,
  Filter,
  RefreshCw,
  RotateCcw,
  Search,
  Wrench,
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
  onResetDemoData: () => void;
  isRefreshing?: boolean;
}

const SPECIALTY_OPTIONS = [
  'Tất cả chuyên môn',
  'Điều hòa - Máy lạnh',
  'Tủ lạnh - Tủ đông',
  'Máy giặt - Máy sấy',
  'Bình nóng lạnh',
  'Hệ thống điện nước',
  'Bếp từ - Lò vi sóng',
];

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
  onResetDemoData,
  isRefreshing = false,
}: DispatchToolbarProps) {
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
        <div className="min-w-[180px]">
          <Select value={selectedSpecialty} onValueChange={onSpecialtyChange}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Chuyên môn kỹ thuật" />
            </SelectTrigger>
            <SelectContent>
              {SPECIALTY_OPTIONS.map((item) => (
                <SelectItem key={item} value={item} className="text-xs">
                  {item}
                </SelectItem>
              ))}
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
          title="Làm mới dữ liệu điều phối"
        >
          <RefreshCw
            className={`size-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
          />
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
      </div>
    </div>
  );
}

