import { useState } from 'react';
import { Check, ChevronsUpDown, Loader2, Mail, X } from 'lucide-react';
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
import { useInventoryIdentities } from '../api';
import type { IdentityProvider, ItemIdentityRef } from '../types';
import { IdentityStatusBadge, ProviderBadge } from './badges';

interface Props {
  id?: string;
  value: ItemIdentityRef | null;
  onChange: (v: ItemIdentityRef | null) => void;
  /** Pre-filter by provider (e.g. 'hotmail' when product.setup.requiresHotmail). */
  provider?: IdentityProvider;
  invalid?: boolean;
  disabled?: boolean;
}

/**
 * Server-side searchable picker over ~650 identities. Shows email/provider/
 * status only — never any credential (the list endpoint doesn't return it).
 */
export function IdentityPicker({
  id,
  value,
  onChange,
  provider,
  invalid,
  disabled,
}: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search.trim(), 300);

  const { data, isFetching } = useInventoryIdentities(
    {
      page: 1,
      limit: 20,
      search: debounced || undefined,
      provider,
    },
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
            'flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-background px-3 text-left text-xs shadow-xs shadow-black/5 transition-[color,box-shadow]',
            'focus-visible:border-ring focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/30',
            'aria-invalid:border-destructive/60 aria-invalid:ring-destructive/10',
            'disabled:cursor-not-allowed disabled:opacity-60',
          )}
        >
          {value ? (
            <span className="flex min-w-0 items-center gap-2">
              <Mail className="size-3.5 shrink-0 text-primary" />
              <span className="truncate font-mono">{value.email}</span>
              <ProviderBadge provider={value.provider} />
            </span>
          ) : (
            <span className="text-muted-foreground">
              Chọn email / tài khoản nguồn…
            </span>
          )}
          <span className="flex shrink-0 items-center gap-1">
            {value && !disabled && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Bỏ chọn email"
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
        className="w-(--radix-popover-trigger-width) min-w-80 p-0"
        align="start"
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Tìm theo email, ghi chú, mã cũ…"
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
                Không tìm thấy email nào.
              </CommandEmpty>
            )}
            <CommandGroup>
              {options.map((o) => (
                <CommandItem
                  key={o.id}
                  value={String(o.id)}
                  onSelect={() => {
                    onChange({
                      id: o.id,
                      email: o.email,
                      provider: o.provider,
                      status: o.status,
                    });
                    setOpen(false);
                  }}
                  className="flex items-center gap-2 text-xs"
                >
                  <Check
                    className={cn(
                      'size-3.5 shrink-0',
                      value?.id === o.id ? 'opacity-100' : 'opacity-0',
                    )}
                  />
                  <span className="min-w-0 flex-1 truncate font-mono">
                    {o.email}
                  </span>
                  <ProviderBadge provider={o.provider} />
                  <IdentityStatusBadge status={o.status} />
                  <span className="w-10 shrink-0 text-right text-[10px] text-muted-foreground">
                    {o.itemCount} gói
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
