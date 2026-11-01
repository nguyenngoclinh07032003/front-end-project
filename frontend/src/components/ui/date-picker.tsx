'use client';

import * as React from 'react';
import { format, isValid, parse } from 'date-fns';
import { vi } from 'date-fns/locale';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { inputVariants } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

const VALUE_FORMAT = 'yyyy-MM-dd';

function toDate(value?: string | null): Date | undefined {
  if (!value) return undefined;
  const d = parse(value.slice(0, 10), VALUE_FORMAT, new Date());
  return isValid(d) ? d : undefined;
}

export interface DatePickerProps {
  /** Giá trị dạng 'yyyy-MM-dd' (giống input type="date") */
  value?: string | null;
  onChange?: (value: string) => void;
  onBlur?: () => void;
  id?: string;
  name?: string;
  placeholder?: string;
  disabled?: boolean;
  /** Ngày nhỏ nhất được chọn, dạng 'yyyy-MM-dd' */
  min?: string;
  /** Ngày lớn nhất được chọn, dạng 'yyyy-MM-dd' */
  max?: string;
  /** Không cho chọn ngày trong tương lai (theo giờ máy) */
  disableFuture?: boolean;
  /** Hiển thị nút xoá giá trị */
  clearable?: boolean;
  /** Định dạng hiển thị trên ô (mặc định dd/MM/yyyy) */
  displayFormat?: string;
  variant?: 'sm' | 'md' | 'lg';
  invalid?: boolean;
  className?: string;
  align?: 'start' | 'center' | 'end';
}

export function DatePicker({
  value,
  onChange,
  onBlur,
  id,
  name,
  placeholder = 'Chọn ngày',
  disabled,
  min,
  max,
  disableFuture = false,
  clearable = false,
  displayFormat = 'dd/MM/yyyy',
  variant = 'md',
  invalid,
  className,
  align = 'start',
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const selected = toDate(value);
  const minDate = toDate(min);
  const maxDate = toDate(max) ?? (disableFuture ? toDate(format(new Date(), VALUE_FORMAT)) : undefined);
  const [month, setMonth] = React.useState<Date | undefined>(selected);

  React.useEffect(() => {
    if (open) setMonth(selected ?? new Date());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const disabledMatchers = [
    ...(minDate ? [{ before: minDate }] : []),
    ...(maxDate ? [{ after: maxDate }] : []),
  ];

  const handleSelect = (date?: Date) => {
    if (!date) return;
    onChange?.(format(date, VALUE_FORMAT));
    setOpen(false);
  };

  const handleToday = () => {
    const today = new Date();
    onChange?.(format(today, VALUE_FORMAT));
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) onBlur?.();
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          id={id}
          name={name}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          className={cn(
            inputVariants({ variant }),
            'items-center justify-between gap-2 text-start cursor-pointer',
            'data-[state=open]:border-ring data-[state=open]:ring-[3px] data-[state=open]:ring-ring/30',
            className,
          )}
        >
          <span className={cn('truncate', !selected && 'text-muted-foreground/80')}>
            {selected ? format(selected, displayFormat, { locale: vi }) : placeholder}
          </span>
          <span className="flex items-center gap-1 shrink-0">
            {clearable && selected && !disabled && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Xoá ngày"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange?.('');
                }}
                className="rounded-sm p-0.5 text-muted-foreground hover:text-foreground hover:bg-accent"
              >
                <X className="size-3.5" />
              </span>
            )}
            <CalendarDays className="size-4 text-muted-foreground" />
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align={align}>
        <Calendar
          mode="single"
          locale={vi}
          selected={selected}
          onSelect={handleSelect}
          month={month}
          onMonthChange={setMonth}
          disabled={disabledMatchers.length ? disabledMatchers : undefined}
          startMonth={minDate ?? new Date(1950, 0)}
          endMonth={maxDate ?? new Date(new Date().getFullYear() + 10, 11)}
          captionLayout="dropdown"
          autoFocus
          classNames={{
            dropdowns: 'flex items-center gap-1.5',
            dropdown_root:
              'relative inline-flex items-center h-7 rounded-md border border-input bg-background px-2 hover:bg-accent has-focus-visible:ring-[3px] has-focus-visible:ring-ring/30',
            dropdown: 'absolute inset-0 w-full opacity-0 cursor-pointer bg-popover text-popover-foreground',
            caption_label: 'flex items-center gap-1 text-xs font-medium capitalize',
          }}
          components={{
            Chevron: ({ orientation }) => {
              if (orientation === 'left') return <ChevronLeft className="size-4 rtl:rotate-180" />;
              if (orientation === 'down') return <ChevronDown className="size-3 opacity-60" />;
              if (orientation === 'up') return <ChevronUp className="size-3 opacity-60" />;
              return <ChevronRight className="size-4 rtl:rotate-180" />;
            },
          }}
        />
        <div className="flex items-center justify-between border-t border-border px-3 py-2">
          {clearable ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-xs"
              onClick={() => {
                onChange?.('');
                setOpen(false);
              }}
            >
              Xoá
            </Button>
          ) : (
            <span />
          )}
          <Button type="button" variant="ghost" size="sm" className="text-xs text-primary" onClick={handleToday}>
            Hôm nay
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
