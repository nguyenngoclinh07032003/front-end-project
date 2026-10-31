import { useState, useMemo, useEffect } from 'react';
import { useApiQuery } from '@/hooks/use-api-query';
import { queryKeys } from '@/lib/query-keys';
import { useDebounce } from '@/hooks/use-debounce';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { SalaryUser } from '../types';
import { cn } from '@/lib/utils';
import {
  Check,
  ChevronsUpDown,
  Lock,
  Search,
  User,
  Loader2,
} from 'lucide-react';

export interface EmployeeSelectProps {
  value?: number | string;
  onChange: (userId: number, user?: SalaryUser | null) => void;
  targetUser?: SalaryUser | null;
  disabled?: boolean;
  error?: string;
  label?: string;
  required?: boolean;
  showInactiveToggle?: boolean;
  placeholder?: string;
  id?: string;
  className?: string;
}

export function EmployeeSelect({
  value,
  onChange,
  targetUser,
  disabled = false,
  error,
  label = 'Nhân viên áp dụng',
  required = true,
  showInactiveToggle = true,
  placeholder = 'Chọn nhân viên...',
  id = 'employee-select',
  className,
}: EmployeeSelectProps) {
  const [open, setOpen] = useState(false);
  const [includeInactiveUsers, setIncludeInactiveUsers] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 300);

  // Cache user object for display if not found in current query page
  const [selectedUserCache, setSelectedUserCache] = useState<SalaryUser | null>(
    targetUser || null,
  );

  // Build query params strictly adhering to UserQueryDto whitelist:
  // - Default: employmentStatus=active&limit=100&order=asc&sortBy=fullName
  // - When includeInactiveUsers: omit employmentStatus completely
  // - When search: include search=<term>
  const queryParams = useMemo(() => {
    const params: Record<string, any> = {
      limit: 100,
      order: 'asc',
      sortBy: 'fullName',
    };
    if (!includeInactiveUsers) {
      params.employmentStatus = 'active';
    }
    const cleanSearch = debouncedSearch.trim();
    if (cleanSearch.length >= 1) {
      params.search = cleanSearch;
    }
    return params;
  }, [includeInactiveUsers, debouncedSearch]);

  // Fetch users from /users
  const { data: usersData, isLoading, isFetching } = useApiQuery<any>(
    queryKeys.users.list({ scope: 'employee-select', ...queryParams }),
    '/users',
    {
      params: queryParams,
      staleTime: 60 * 1000,
      enabled: !targetUser,
    },
  );

  // Safely extract users array
  const users: SalaryUser[] = useMemo(() => {
    if (Array.isArray(usersData)) return usersData;
    return usersData?.items || usersData?.data || [];
  }, [usersData]);

  const totalCount: number =
    usersData?.meta?.total ?? usersData?.total ?? users.length;

  // Active user being displayed
  const displayUser = useMemo(() => {
    if (targetUser) return targetUser;
    if (!value || Number(value) <= 0) return null;
    const found = users.find((u) => String(u.id) === String(value));
    if (found) return found;
    if (selectedUserCache && String(selectedUserCache.id) === String(value)) {
      return selectedUserCache;
    }
    return null;
  }, [targetUser, value, users, selectedUserCache]);

  // Keep cache synced if found in list or if targetUser changes
  useEffect(() => {
    if (targetUser) {
      setSelectedUserCache(targetUser);
    } else if (value && Number(value) > 0 && users.length > 0) {
      const found = users.find((u) => String(u.id) === String(value));
      if (found) setSelectedUserCache(found);
    }
  }, [targetUser, value, users]);

  return (
    <div className={cn('space-y-1.5', className)}>
      {/* Top row: Label and "Hiện cả người đã nghỉ / đã khoá" checkbox */}
      <div className="flex items-center justify-between">
        {label && (
          <Label htmlFor={id} className="text-xs font-semibold text-foreground">
            {label} {required && <span className="text-destructive">*</span>}
          </Label>
        )}
        {showInactiveToggle && !targetUser && (
          <label className="flex items-center gap-1.5 text-[11px] text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors">
            <Checkbox
              checked={includeInactiveUsers}
              onCheckedChange={(c) => setIncludeInactiveUsers(Boolean(c))}
              className="size-3.5"
            />
            <span>Hiện cả người đã nghỉ / đã khoá</span>
          </label>
        )}
      </div>

      {/* When targetUser is fixed */}
      {targetUser ? (
        <div className="p-2.5 rounded-md border border-border bg-muted/40 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs">
            <User className="size-4 text-primary shrink-0" />
            <span className="font-semibold text-foreground">
              {targetUser.fullName}
            </span>
            <span className="text-muted-foreground font-mono">
              ({targetUser.username})
            </span>
            {targetUser.employeeCode && (
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-muted text-muted-foreground border border-border">
                {targetUser.employeeCode}
              </span>
            )}
          </div>
          <Lock className="size-3.5 text-muted-foreground shrink-0" />
        </div>
      ) : (
        /* Searchable Select Dropdown */
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              id={id}
              disabled={disabled}
              className={cn(
                'w-full flex items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-xs shadow-xs transition-colors hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 text-left',
                error && 'border-destructive ring-destructive',
              )}
            >
              {displayUser ? (
                <div className="flex items-center gap-2 overflow-hidden mr-2">
                  <div className="size-5 rounded-full bg-primary/10 text-primary text-[10px] font-semibold flex items-center justify-center shrink-0">
                    {displayUser.fullName?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <span className="font-medium text-foreground truncate">
                    {displayUser.fullName}
                  </span>
                  <span className="text-muted-foreground font-mono text-[11px] shrink-0">
                    ({displayUser.username})
                  </span>
                  {displayUser.employmentStatus === 'terminated' && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-destructive/10 text-destructive border border-destructive/20 font-normal shrink-0">
                      Đã nghỉ
                    </span>
                  )}
                  {displayUser.employmentStatus === 'on_leave' && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 font-normal shrink-0">
                      Nghỉ phép
                    </span>
                  )}
                  {displayUser.isActive === false && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-muted text-muted-foreground border border-border font-normal shrink-0">
                      Đã khóa
                    </span>
                  )}
                </div>
              ) : (
                <span className="text-muted-foreground">{placeholder}</span>
              )}
              <div className="flex items-center gap-1 text-muted-foreground shrink-0 ml-auto">
                {isFetching && (
                  <Loader2 className="size-3.5 animate-spin text-primary" />
                )}
                <ChevronsUpDown className="size-3.5 opacity-60" />
              </div>
            </button>
          </PopoverTrigger>

          <PopoverContent
            align="start"
            sideOffset={4}
            className="z-[60] w-[var(--radix-popover-trigger-width)] min-w-[300px] max-w-[420px] p-0 shadow-lg border border-border bg-popover"
          >
            {/* Search Box */}
            <div className="p-2 border-b border-border flex items-center gap-2">
              <Search className="size-3.5 text-muted-foreground shrink-0" />
              <input
                type="text"
                placeholder="Tìm theo tên, mã NV, username..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
                autoFocus
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="text-muted-foreground hover:text-foreground text-xs px-1"
                >
                  ✕
                </button>
              )}
            </div>

            {/* List */}
            <div className="max-h-56 overflow-y-auto p-1 space-y-0.5">
              {isLoading && users.length === 0 ? (
                <div className="py-6 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="size-4 animate-spin text-primary" />
                  <span>Đang tải danh sách nhân sự...</span>
                </div>
              ) : users.length === 0 ? (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  Không tìm thấy nhân viên phù hợp
                </div>
              ) : (
                users.map((u) => {
                  const isSelected = String(u.id) === String(value);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        onChange(u.id, u);
                        setSelectedUserCache(u);
                        setOpen(false);
                      }}
                      className={cn(
                        'w-full flex items-center justify-between p-2 text-left text-xs rounded-sm transition-colors hover:bg-muted/70',
                        isSelected && 'bg-primary/10 text-primary font-medium',
                      )}
                    >
                      <div className="flex items-center gap-2 min-w-0 mr-2">
                        <div className="size-6 rounded-full bg-muted flex items-center justify-center text-[10px] font-semibold text-muted-foreground shrink-0">
                          {u.fullName?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-medium text-foreground truncate">
                              {u.fullName}
                            </span>
                            <span className="text-[11px] text-muted-foreground font-mono">
                              ({u.username})
                            </span>
                          </div>
                          {u.employeeCode && (
                            <span className="text-[10px] text-muted-foreground">
                              Mã: {u.employeeCode}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                        {u.employmentStatus === 'terminated' && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-destructive/10 text-destructive border border-destructive/20 font-normal">
                            Đã nghỉ
                          </span>
                        )}
                        {u.employmentStatus === 'on_leave' && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 font-normal">
                            Nghỉ phép
                          </span>
                        )}
                        {u.isActive === false && (
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-muted text-muted-foreground border border-border font-normal">
                            Đã khóa
                          </span>
                        )}
                        {isSelected && (
                          <Check className="size-3.5 text-primary ml-1" />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Truncation / Total Footer */}
            {users.length >= 100 || totalCount > users.length ? (
              <div className="p-2 border-t border-border bg-muted/40 text-[11px] text-muted-foreground flex items-center justify-between">
                <span>Đang hiển thị {users.length} nhân sự</span>
                <span className="font-medium text-primary">
                  Gõ để tìm kiếm thêm…
                </span>
              </div>
            ) : users.length > 0 ? (
              <div className="p-1.5 border-t border-border/40 text-[10px] text-muted-foreground text-right px-2">
                Tổng cộng: {users.length} nhân sự
              </div>
            ) : null}
          </PopoverContent>
        </Popover>
      )}

      {error && <p className="text-[11px] text-destructive">{error}</p>}
    </div>
  );
}
