import { useState } from 'react';
import {
  AirVent,
  Droplets,
  Fan,
  Flame,
  Hammer,
  House,
  Lightbulb,
  Plug,
  Refrigerator,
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
}: {
  name?: string | null;
  color?: string | null;
}) {
  const Icon = Object.prototype.hasOwnProperty.call(icons, name ?? '')
    ? icons[name as keyof typeof icons]
    : Wrench;
  const displayColor =
    color && /^#[0-9a-f]{6}$/i.test(color) ? color : '#2563eb';
  return (
    <span
      className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg"
      style={{ color: displayColor, backgroundColor: displayColor + '18' }}
    >
      <Icon className="size-5" aria-hidden="true" />
    </span>
  );
}

const choices = [
  { value: 'may-lanh', label: 'Máy lạnh' },
  { value: 'tu-lanh', label: 'Tủ lạnh' },
  { value: 'may-giat', label: 'Máy giặt' },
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
  const term = search.trim().toLocaleLowerCase('vi');
  const filtered = choices.filter((option) =>
    (option.label + ' ' + option.value).toLocaleLowerCase('vi').includes(term),
  );
  const label =
    choices.find((option) => option.value === value)?.label ?? value;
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
          className="h-auto justify-start gap-3 py-2"
          aria-label="Chọn icon loại dịch vụ"
        >
          <CategoryIcon name={value} color={color} />
          <span>{value ? `Chọn icon: ${label}` : 'Chọn icon'}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-80 max-w-[calc(100vw-3rem)] space-y-3"
      >
        <Input
          aria-label="Tìm icon"
          placeholder="Tìm icon…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          disabled={disabled}
        />
        <div className="grid max-h-64 grid-cols-4 gap-2 overflow-y-auto">
          {filtered.map((option) => (
            <button
              key={option.value}
              type="button"
              disabled={disabled}
              title={option.label}
              aria-label={`Chọn icon ${option.label}`}
              aria-pressed={value === option.value}
              onClick={() => {
                onChange(option.value);
                setOpen(false);
                setSearch('');
              }}
              className={`flex flex-col items-center gap-1 rounded-md border p-2 text-center text-[10px] hover:bg-accent focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50 ${value === option.value ? 'border-primary bg-primary/5' : 'border-border'}`}
            >
              <CategoryIcon name={option.value} color={color} />
              <span>{option.label}</span>
            </button>
          ))}
        </div>
        {filtered.length === 0 && (
          <p className="py-3 text-center text-sm text-muted-foreground">
            Không tìm thấy icon.
          </p>
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled}
          onClick={() => {
            onChange('');
            setOpen(false);
            setSearch('');
          }}
        >
          Dùng icon mặc định
        </Button>
      </PopoverContent>
    </Popover>
  );
}
