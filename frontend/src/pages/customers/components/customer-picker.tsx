import { useState } from 'react';
import { Check, ChevronsUpDown, Loader2, UserRound, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDebounce } from '@/hooks/use-debounce';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useShopCustomers } from '../api';

export interface CustomerPick {
  id: number;
  fullName: string;
  phone: string | null;
}

interface Props {
  id?: string;
  value: CustomerPick | null;
  onChange: (v: CustomerPick | null) => void;
  disabled?: boolean;
  invalid?: boolean;
}

/** Server-side searchable picker over shop customers (active only). */
export function ShopCustomerPicker({
  id,
  value,
  onChange,
  disabled,
  invalid,
}: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search.trim(), 300);

  const { data, isFetching } = useShopCustomers(
    { page: 1, limit: 20, activeOnly: true, search: debounced || undefined },
    { enabled: open },
  );
  const options = data?.items ?? [];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          disabled={disabled}
          aria-invalid={invalid || undefined}
          className={cn(
            'flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-background px-3 text-left text-xs shadow-xs shadow-black/5',
            'focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30',
            'aria-invalid:border-destructive/60 disabled:cursor-not-allowed disabled:opacity-60',
          )}
        >
          {value ? (
            <span className="flex min-w-0 items-center gap-2">
              <UserRound className="size-3.5 shrink-0 text-primary" />
              <span className="truncate font-medium">{value.fullName}</span>
              {value.phone && (
                <span className="font-mono text-[11px] text-muted-foreground">
                  {value.phone}
                </span>
              )}
            </span>
          ) : (
            <span className="text-muted-foreground">Chọn khách từ hồ sơ…</span>
          )}
          <span className="flex shrink-0 items-center gap-1">
            {value && !disabled && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Bỏ chọn khách"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(null);
                }}
                className="rounded-sm p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <X className="size-3.5" />
              </span>
            )}
            <ChevronsUpDown className="size-3.5 text-muted-foreground" />
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        className="w-(--radix-popover-trigger-width) min-w-72 p-0"
        align="start"
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Tìm theo tên, SĐT, liên hệ…"
            value={search}
            onValueChange={setSearch}
          />
          <CommandList>
            {isFetching && options.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Đang tải…
              </div>
            ) : (
              <CommandEmpty className="py-6 text-center text-xs text-muted-foreground">
                Không tìm thấy khách nào.
              </CommandEmpty>
            )}
            <CommandGroup>
              {options.map((c) => (
                <CommandItem
                  key={c.id}
                  value={String(c.id)}
                  onSelect={() => {
                    onChange({ id: c.id, fullName: c.fullName, phone: c.phone });
                    setOpen(false);
                  }}
                  className="flex items-center gap-2 text-xs"
                >
                  <Check
                    className={cn(
                      'size-3.5 shrink-0',
                      value?.id === c.id ? 'opacity-100' : 'opacity-0',
                    )}
                  />
                  <span className="min-w-0 flex-1 truncate">{c.fullName}</span>
                  {c.phone && (
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {c.phone}
                    </span>
                  )}
                  <span className="w-12 shrink-0 text-right text-[10px] text-muted-foreground">
                    {c.slotCount} chỗ
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
