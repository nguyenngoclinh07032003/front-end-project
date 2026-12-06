import { useState } from 'react';
import {
  AirVent,
  Check,
  ChevronDown,
  Droplets,
  Fan,
  Flame,
  Hammer,
  House,
  Lightbulb,
  Plug,
  Refrigerator,
  Search,
  Settings,
  ShowerHead,
  Snowflake,
  Tv,
  WashingMachine,
  Wind,
  Wrench,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

export const LEGACY_TO_LUCIDE_MAP: Record<string, string> = {
  'may-lanh': 'air-vent',
  'tu-lanh': 'refrigerator',
  'may-giat': 'washing-machine',
};

export const LUCIDE_TO_MOBILE_MAP: Record<string, string> = {
  'air-vent': 'may-lanh',
  'refrigerator': 'tu-lanh',
  'washing-machine': 'may-giat',
};

export function toLucideIconName(name?: string | null): string | null {
  if (!name) return null;
  const trimmed = name.trim().toLowerCase();
  return LEGACY_TO_LUCIDE_MAP[trimmed] || trimmed;
}

export function toMobileTypeIcon(name?: string | null): string | null {
  if (!name) return null;
  const trimmed = name.trim().toLowerCase();
  return LUCIDE_TO_MOBILE_MAP[trimmed] || trimmed;
}

const icons = {
  tv: Tv,
  'may-lanh': AirVent,
  'air-vent': AirVent,
  'tu-lanh': Refrigerator,
  refrigerator: Refrigerator,
  'may-giat': WashingMachine,
  'washing-machine': WashingMachine,
  fan: Fan,
  plug: Plug,
  droplets: Droplets,
  wrench: Wrench,
  snowflake: Snowflake,
  lightbulb: Lightbulb,
  flame: Flame,
  'shower-head': ShowerHead,
  wind: Wind,
  settings: Settings,
  hammer: Hammer,
  house: House,
};
export function CategoryIcon({
  name,
  color,
  className,
  iconClassName,
}: {
  name?: string | null;
  color?: string | null;
  className?: string;
  iconClassName?: string;
}) {
  const normalized = toLucideIconName(name);
  const Icon =
    normalized && Object.prototype.hasOwnProperty.call(icons, normalized)
      ? icons[normalized as keyof typeof icons]
      : Object.prototype.hasOwnProperty.call(icons, name ?? '')
        ? icons[name as keyof typeof icons]
        : Wrench;
  const displayColor =
    color && /^#[0-9a-f]{6}$/i.test(color) ? color : '#2563eb';
  return (
    <span
      className={className || "inline-flex size-9 shrink-0 items-center justify-center rounded-lg"}
      style={{ color: displayColor, backgroundColor: displayColor + '18' }}
    >
      <Icon className={iconClassName || "size-5"} aria-hidden="true" />
    </span>
  );
}

const choices = [
  { value: 'air-vent', label: 'Máy lạnh' },
  { value: 'refrigerator', label: 'Tủ lạnh' },
  { value: 'washing-machine', label: 'Máy giặt' },
  { value: 'tv', label: 'Tivi' },
  { value: 'fan', label: 'Quạt' },
  { value: 'plug', label: 'Điện' },
  { value: 'droplets', label: 'Nước' },
  { value: 'wrench', label: 'Sửa chữa' },
  { value: 'snowflake', label: 'Làm lạnh' },
  { value: 'lightbulb', label: 'Chiếu sáng' },
  { value: 'flame', label: 'Nhiệt' },
  { value: 'shower-head', label: 'Phòng tắm' },
  { value: 'wind', label: 'Thông gió' },
  { value: 'settings', label: 'Thiết bị' },
  { value: 'hammer', label: 'Lắp đặt' },
  { value: 'house', label: 'Gia dụng' },
];
export function CategoryIconButton({
  value,
  onChange,
  color,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  color?: string | null;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const normalizedValue = toLucideIconName(value) || value;
  const term = search.trim().toLocaleLowerCase('vi');
  const filtered = choices.filter((option) =>
    (option.label + ' ' + option.value).toLocaleLowerCase('vi').includes(term),
  );
  const label =
    choices.find(
      (option) =>
        option.value === normalizedValue || option.value === value,
    )?.label ?? value;
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSearch('');
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          className="h-auto w-full justify-between gap-3 bg-background px-3 py-2 text-xs"
          aria-label="Chọn icon loại dịch vụ"
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <CategoryIcon
              name={normalizedValue}
              color={color}
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg"
              iconClassName="size-4"
            />
            <span className="truncate font-medium text-foreground">
              {value ? label : 'Mặc định (Sửa chữa)'}
            </span>
          </span>
          <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-80 max-w-[calc(100vw-3rem)] space-y-3 p-3"
      >
        <div className="relative">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Tìm biểu tượng"
            placeholder="Tìm biểu tượng... (VD: máy lạnh, điện)"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            disabled={disabled}
            className="h-8 ps-8 text-xs"
          />
        </div>
        <div className="grid max-h-60 grid-cols-4 gap-1.5 overflow-y-auto pr-0.5">
          {filtered.map((option) => {
            const isSelected = normalizedValue === option.value;
            return (
              <button
                key={option.value}
                type="button"
                disabled={disabled}
                title={option.label}
                aria-label={`Chọn biểu tượng ${option.label}`}
                aria-pressed={isSelected}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                  setSearch('');
                }}
                className={`relative flex flex-col items-center gap-1 rounded-lg border p-2 text-center text-[10px] font-medium transition-colors cursor-pointer hover:bg-accent focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 ${
                  isSelected
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                }`}
              >
                {isSelected && (
                  <span className="absolute top-1 right-1 flex size-3.5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check className="size-2.5" />
                  </span>
                )}
                <CategoryIcon
                  name={option.value}
                  color={color}
                  className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg"
                  iconClassName="size-4"
                />
                <span className="truncate w-full">{option.label}</span>
              </button>
            );
          })}
        </div>
        {filtered.length === 0 && (
          <p className="py-3 text-center text-xs text-muted-foreground">
            Không tìm thấy biểu tượng phù hợp.
          </p>
        )}
        <div className="flex justify-end border-t border-border/60 pt-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 text-xs"
            disabled={disabled}
            onClick={() => {
              onChange('');
              setOpen(false);
              setSearch('');
            }}
          >
            Dùng biểu tượng mặc định
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
