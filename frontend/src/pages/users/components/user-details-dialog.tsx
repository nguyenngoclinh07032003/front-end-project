import { useMemo, useState } from 'react';
import { useActiveCategoriesQuery } from '@/pages/services/api/services.queries';
import { CategoryIcon } from '@/pages/services/category-icon';
import {
  Briefcase,
  Building2,
  Calendar,
  Check,
  Clock,
  Copy,
  CreditCard,
  Edit3,
  KeyRound,
  Landmark,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Power,
  ShieldAlert,
  ShieldCheck,
  User,
  Wrench,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { mediaUrl } from '@/lib/media';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { useTechnicianSpecialties, useUserDetail } from '../api';
import { formatRoleName, UserListItem } from '../types';
import { isTechnicianRoleName } from './user-create-dialog';

interface Props {
  user: UserListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: () => void;
  onToggleStatus?: () => void;
  onAssignRoles?: () => void;
  onResetPassword?: () => void;
  canUpdate?: boolean;
  canAssignRoles?: boolean;
  canCreate?: boolean;
  isSelf?: boolean;
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return 'Chưa cập nhật';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return new Intl.DateTimeFormat('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d);
  } catch {
    return dateStr;
  }
}

function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return 'Chưa từng đăng nhập';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return new Intl.DateTimeFormat('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return dateStr;
  }
}

function formatSalaryVND(salaryStr?: string | null): string {
  if (!salaryStr) return '';
  const num = Number(salaryStr);
  if (isNaN(num)) return salaryStr;
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(num);
}

export function UserDetailsDialog({
  user,
  open,
  onOpenChange,
  onEdit,
  onToggleStatus,
  onAssignRoles,
  onResetPassword,
  canUpdate,
  canAssignRoles,
  canCreate,
  isSelf,
}: Props) {
  // Full record incl. `profile` when permitted; on error we fall back to the table row
  const { data: detailedUser = null, isLoading: isLoadingDetail } =
    useUserDetail(user?.id, { enabled: open && Boolean(user) });

  const { data: activeCategories = [] } = useActiveCategoriesQuery(open);

  const activeUser = detailedUser || user;
  const roles = detailedUser?.roles || user?.roles || [];
  const hasProfilePermission = detailedUser && 'profile' in detailedUser;
  const profile = detailedUser?.profile;

  const isTechnician = Boolean(
    roles.some((r) => isTechnicianRoleName(r.name)) ||
    activeUser?.department?.toLowerCase().includes('kỹ thuật'),
  );

  const {
    data: backendSpecialties,
    isLoading: isLoadingSpecialties,
    error: specialtiesError,
    refetch: refetchSpecialties,
    isFetching: isFetchingSpecialties,
  } = useTechnicianSpecialties(activeUser?.id, {
    enabled: open && Boolean(activeUser) && isTechnician,
  });

  const specialtyItems = useMemo(
    () =>
      (backendSpecialties ?? []).map((item) => {
        const cat = activeCategories.find(
          (category) => String(category.category_id) === item.category_id,
        );
        return {
          id: item.category_id,
          name:
            item.category_name ||
            cat?.category_name ||
            'Loại ' + item.category_id,
          cat,
        };
      }),
    [backendSpecialties, activeCategories],
  );

  const [copiedField, setCopiedField] = useState<'email' | 'phone' | 'bank' | null>(null);

  const handleCopy = (field: 'email' | 'phone' | 'bank', value: string) => {
    void navigator.clipboard.writeText(value);
    setCopiedField(field);
    toast.success(
      field === 'email'
        ? 'Đã sao chép email'
        : field === 'phone'
          ? 'Đã sao chép số điện thoại'
          : 'Đã sao chép số tài khoản',
    );
    setTimeout(() => setCopiedField(null), 1800);
  };

  if (!user || !activeUser) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-xl h-full flex flex-col p-0 overflow-hidden"
      >
        <SheetHeader className="px-6 pt-5 pb-4 border-b border-border/70 shrink-0">
          <div className="flex items-start justify-between gap-3 pr-6">
            <div className="flex items-center gap-3.5 min-w-0">
              {profile?.avatarUrl ? (
                <img
                  src={mediaUrl(profile.avatarUrl) || profile.avatarUrl}
                  alt={activeUser.fullName}
                  className="size-12 rounded-full object-cover border border-border shrink-0"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
              ) : (
                <div className="size-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-base uppercase shrink-0">
                  {activeUser.fullName.charAt(0) || activeUser.username.charAt(0)}
                </div>
              )}
              <div className="flex flex-col text-start min-w-0">
                <SheetTitle className="text-base font-semibold text-foreground flex items-center gap-2 flex-wrap">
                  <span className="truncate">{activeUser.fullName}</span>
                  {isSelf && (
                    <Badge variant="secondary" size="xs">
                      Bạn
                    </Badge>
                  )}
                </SheetTitle>
                <SheetDescription className="text-xs font-mono text-muted-foreground mt-0.5 truncate">
                  @{activeUser.username}
                  {activeUser.employeeCode ? ` · ${activeUser.employeeCode}` : ''}
                </SheetDescription>
                <div className="mt-1.5">
                  {activeUser.isActive ? (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      <span className="size-1.5 rounded-full bg-emerald-500" />
                      Đang hoạt động
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-destructive/10 text-destructive border border-destructive/20">
                      <span className="size-1.5 rounded-full bg-destructive" />
                      Đã khóa tài khoản
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </SheetHeader>

        <SheetBody className="flex-1 space-y-4 px-6 py-5 overflow-y-auto text-xs">
          {isLoadingDetail ? (
            <div className="space-y-4">
              <Skeleton className="h-44 w-full rounded-xl" />
              <Skeleton className="h-44 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : (
            <>
              {/* Thông tin công việc */}
              <div className="rounded-xl border border-border/80 bg-card overflow-hidden">
                <div className="px-4 py-2.5 bg-muted/30 border-b border-border/60 flex items-center gap-1.5">
                  <Briefcase className="size-3.5 text-primary" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-foreground">
                    Thông tin công việc &amp; Tài khoản
                  </span>
                </div>
                <div className="flex flex-col divide-y divide-border/60">
                  <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <span className="flex items-center gap-2 text-muted-foreground shrink-0">
                      <Mail className="size-3.5" /> Email
                    </span>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-medium text-foreground truncate">
                        {activeUser.email}
                      </span>
                      {activeUser.email && (
                        <button
                          type="button"
                          onClick={() => handleCopy('email', activeUser.email)}
                          className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground shrink-0 cursor-pointer"
                          title="Sao chép email"
                        >
                          {copiedField === 'email' ? (
                            <Check className="size-3 text-emerald-500" />
                          ) : (
                            <Copy className="size-3" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <span className="flex items-center gap-2 text-muted-foreground shrink-0">
                      <Building2 className="size-3.5" /> Phòng ban
                    </span>
                    <span className="font-medium text-foreground">
                      {activeUser.department || (
                        <span className="text-muted-foreground/60 italic font-normal">
                          Chưa phân
                        </span>
                      )}
                    </span>
                  </div>

                  {/* Position / Chức vụ */}
                  <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <span className="flex items-center gap-2 text-muted-foreground shrink-0">
                      <Briefcase className="size-3.5" /> Chức vụ
                    </span>
                    <span className="font-medium text-foreground text-right">
                      {detailedUser?.position?.name ||
                        activeUser.position?.name || (
                          <span className="text-muted-foreground/60 italic font-normal">
                            Chưa phân
                          </span>
                        )}
                      {(detailedUser?.position?.defaultSalary ||
                        activeUser.position?.defaultSalary) && (
                        <span className="ml-2 text-[11px] text-muted-foreground font-mono">
                          (
                          {formatSalaryVND(
                            detailedUser?.position?.defaultSalary ||
                              activeUser.position?.defaultSalary,
                          )}
                          )
                        </span>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <span className="flex items-center gap-2 text-muted-foreground shrink-0">
                      <Calendar className="size-3.5" /> Ngày vào làm
                    </span>
                    <span className="font-mono text-foreground">
                      {formatDate(activeUser.hireDate)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <span className="flex items-center gap-2 text-muted-foreground shrink-0">
                      <Clock className="size-3.5" /> Đăng nhập gần nhất
                    </span>
                    <span className="font-mono text-foreground">
                      {formatDateTime(activeUser.lastLoginAt)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <span className="flex items-center gap-2 text-muted-foreground shrink-0">
                      <User className="size-3.5" /> Ngày tạo tài khoản
                    </span>
                    <span className="font-mono text-foreground">
                      {formatDateTime(activeUser.createdAt)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Thông tin cá nhân & Ngân hàng - Conditionally rendered only if 'profile' in detailedUser */}
              {hasProfilePermission && (
                <div className="rounded-xl border border-border/80 bg-card overflow-hidden">
                  <div className="px-4 py-2.5 bg-muted/30 border-b border-border/60 flex items-center gap-1.5">
                    <CreditCard className="size-3.5 text-primary" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-foreground">
                      Hồ sơ cá nhân &amp; Ngân hàng
                    </span>
                  </div>

                  <div className="flex flex-col divide-y divide-border/60">
                    <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <span className="flex items-center gap-2 text-muted-foreground shrink-0">
                        <Phone className="size-3.5" /> Số điện thoại
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-foreground">
                          {profile?.phone || '—'}
                        </span>
                        {profile?.phone && (
                          <button
                            type="button"
                            onClick={() => handleCopy('phone', profile.phone!)}
                            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                            title="Sao chép số điện thoại"
                          >
                            {copiedField === 'phone' ? (
                              <Check className="size-3 text-emerald-500" />
                            ) : (
                              <Copy className="size-3" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <span className="flex items-center gap-2 text-muted-foreground shrink-0">
                        <CreditCard className="size-3.5" /> CCCD / CMND
                      </span>
                      <span className="font-mono text-foreground">
                        {profile?.idCardNumber || '—'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <span className="flex items-center gap-2 text-muted-foreground shrink-0">
                        <Calendar className="size-3.5" /> Ngày sinh
                      </span>
                      <span className="font-mono text-foreground">
                        {formatDate(profile?.dateOfBirth)}
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-3 px-4 py-2.5">
                      <span className="flex items-center gap-2 text-muted-foreground shrink-0">
                        <MapPin className="size-3.5" /> Địa chỉ
                      </span>
                      <span className="text-foreground text-right max-w-xs break-words">
                        {profile?.address || '—'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <span className="flex items-center gap-2 text-muted-foreground shrink-0">
                        <Landmark className="size-3.5" /> Số tài khoản
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-medium text-foreground">
                          {profile?.bankAccount || '—'}
                        </span>
                        {profile?.bankAccount && (
                          <button
                            type="button"
                            onClick={() => handleCopy('bank', profile.bankAccount!)}
                            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                            title="Sao chép số tài khoản"
                          >
                            {copiedField === 'bank' ? (
                              <Check className="size-3 text-emerald-500" />
                            ) : (
                              <Copy className="size-3" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <span className="flex items-center gap-2 text-muted-foreground shrink-0">
                        <Building2 className="size-3.5" /> Ngân hàng
                      </span>
                      <span className="text-foreground font-medium">
                        {profile?.bankName || '—'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Assigned Roles */}
              <div className="flex flex-col gap-2 p-3.5 rounded-xl bg-muted/20 border border-border">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                    <ShieldCheck className="size-4 text-primary" />
                    Vai trò hệ thống ({roles.length})
                  </span>
                  {canAssignRoles && onAssignRoles && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenChange(false);
                        onAssignRoles();
                      }}
                      className="text-[11px] text-primary hover:underline font-medium cursor-pointer"
                    >
                      Phân vai trò
                    </button>
                  )}
                </div>

                {roles.length === 0 ? (
                  <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-200 flex items-center gap-2 text-xs">
                    <ShieldAlert className="size-4 text-amber-500 shrink-0" />
                    <span>
                      Tài khoản chưa được gán vai trò nào. Người dùng sẽ thấy
                      menu trống khi đăng nhập.
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {roles.map((r) => (
                      <Badge
                        key={r.id}
                        variant="secondary"
                        size="sm"
                        className="gap-1"
                      >
                        {formatRoleName(r.name)}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {/* Khối Chuyên môn kỹ thuật viên (Hiển thị ngay dưới Vai trò hệ thống khi có role TECHNICIAN) */}
              {isTechnician && (
                <div className="flex flex-col gap-2 p-3.5 rounded-xl bg-card border border-border">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                      <Wrench className="size-4 text-primary" />
                      Chuyên môn kỹ thuật viên ({specialtyItems.length})
                    </span>
                    {canAssignRoles && onAssignRoles && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenChange(false);
                          onAssignRoles();
                        }}
                        className="text-[11px] text-primary hover:underline font-medium cursor-pointer"
                      >
                        Chỉnh sửa chuyên môn
                      </button>
                    )}
                  </div>

                  {isLoadingSpecialties ? (
                    <div className="flex items-center gap-2 py-3 text-xs text-muted-foreground justify-center">
                      <Loader2 className="size-3.5 animate-spin text-primary" />
                      Đang tải dữ liệu chuyên môn...
                    </div>
                  ) : specialtiesError ? (
                    <div
                      role="alert"
                      className="space-y-2 text-xs text-destructive"
                    >
                      <p>
                        Không tải được chuyên môn:{' '}
                        {parseApiError(specialtiesError).message}
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isFetchingSpecialties}
                        onClick={() => void refetchSpecialties()}
                      >
                        Thử lại
                      </Button>
                    </div>
                  ) : specialtyItems.length === 0 ? (
                    <div className="p-3 rounded-lg bg-muted/20 border border-dashed border-border text-muted-foreground flex items-center gap-2 text-xs italic">
                      Chưa thiết lập chuyên môn
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {specialtyItems.map((item) => (
                        <Badge
                          key={item.id}
                          variant="secondary"
                          size="sm"
                          className="bg-primary/10 text-primary hover:bg-primary/15 border border-primary/20 font-medium inline-flex items-center gap-1.5 py-1 px-2.5"
                        >
                          {item.cat ? (
                            <CategoryIcon
                              name={item.cat.icon || item.cat.type_icon}
                              color={item.cat.color_icon}
                              className="inline-flex size-4 shrink-0 items-center justify-center rounded"
                              iconClassName="size-2.5"
                            />
                          ) : (
                            <Wrench className="size-3" />
                          )}
                          <span>{item.name}</span>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </SheetBody>

        <SheetFooter className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 bg-muted/20 px-6 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {canUpdate && onEdit && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  onEdit();
                }}
                className="gap-1.5 text-xs h-8 bg-background"
              >
                <Edit3 className="size-3.5" /> Sửa thông tin
              </Button>
            )}
            {canAssignRoles && onAssignRoles && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  onAssignRoles();
                }}
                className="gap-1.5 text-xs h-8 bg-background"
              >
                <ShieldCheck className="size-3.5" /> Gán vai trò
              </Button>
            )}
            {canUpdate && onToggleStatus && !isSelf && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  onToggleStatus();
                }}
                className={`gap-1.5 text-xs h-8 bg-background ${
                  activeUser.isActive
                    ? 'text-destructive border-destructive/30 hover:bg-destructive/10'
                    : 'text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10'
                }`}
              >
                <Power className="size-3.5" />{' '}
                {activeUser.isActive ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
              </Button>
            )}
            {canCreate && onResetPassword && !isSelf && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onOpenChange(false);
                  onResetPassword();
                }}
                className="gap-1.5 text-xs h-8 bg-background"
              >
                <KeyRound className="size-3.5" /> Đặt lại mật khẩu
              </Button>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs bg-background"
            onClick={() => onOpenChange(false)}
          >
            Đóng
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
