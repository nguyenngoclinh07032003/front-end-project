import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Copy,
  ExternalLink,
  Lock,
  Mail,
  MapPin,
  PackageOpen,
  Phone,
  ShieldCheck,
  Trash2,
  Unlock,
  User,
  Wrench,
} from 'lucide-react';
import { toast } from 'sonner';
import { parseApiError } from '@/lib/api-error';
import { queryKeys } from '@/lib/query-keys';
import { usePermission } from '@/hooks/use-permission';
import { useAuth } from '@/auth/context/auth-context';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { AccountListItem } from '@/schemas/resource.schemas';
import { officeOrdersApi } from '@/pages/orders/api/orders.api';
import type { OfficeRequestItem } from '@/pages/orders/types/order.types';
import { OrderDetailDialog } from '@/pages/orders/components/order-detail-dialog';
import { adminCustomersApi } from '../admin-customers.api';

const dateFormat = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'short',
  timeStyle: 'short',
});

function formatTime(value?: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : dateFormat.format(date);
}

function formatDateVN(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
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

function formatVnd(amount?: number | string | null) {
  if (amount == null || amount === '') return '0 ₫';
  const num = typeof amount === 'number' ? amount : Number(amount);
  if (isNaN(num)) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(num);
}

function getOrderStatusBadge(status: string) {
  switch (status) {
    case 'RECEIVED':
      return {
        label: 'Đã tiếp nhận',
        className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      };
    case 'ASSIGNED':
      return {
        label: 'Đã phân công',
        className: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20',
      };
    case 'IN_PROGRESS':
    case 'READY_FOR_REPAIR':
      return {
        label: 'Đang thực hiện',
        className: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
      };
    case 'PENDING_PAYMENT':
      return {
        label: 'Chờ thanh toán',
        className: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20',
      };
    case 'PARTIALLY_PAID_RECEIVABLE':
      return {
        label: 'Thanh toán 1 phần',
        className: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
      };
    case 'READY_FOR_ACCEPTANCE':
      return {
        label: 'Chờ nghiệm thu',
        className: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      };
    case 'COMPLETED':
      return {
        label: 'Hoàn thành',
        className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
      };
    case 'CANCELLED_BY_CUSTOMER':
      return {
        label: 'Khách hủy',
        className: 'bg-muted text-muted-foreground border-border',
      };
    case 'CANCELLED_BY_STAFF':
      return {
        label: 'Nhân viên hủy',
        className: 'bg-muted text-muted-foreground border-border',
      };
    case 'WARRANTY_PENDING':
      return {
        label: 'Chờ bảo hành',
        className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30',
      };
    default:
      return {
        label: status,
        className: 'bg-muted text-muted-foreground border-border',
      };
  }
}

export function CustomerDetailsDialog({
  id,
  initialTab = 'info',
  onClose,
  onToggleStatus,
  onDeleteAccount,
  canLock,
  canUnlock,
  canDelete,
}: {
  id: string;
  initialTab?: 'info' | 'orders';
  onClose: () => void;
  onToggleStatus?: (account: AccountListItem, status: 'LOCKED' | 'ACTIVE') => void;
  onDeleteAccount?: (account: AccountListItem) => void;
  canLock?: boolean;
  canUnlock?: boolean;
  canDelete?: boolean;
}) {
  const navigate = useNavigate();
  const { canReadCustomers } = usePermission();
  const { can } = useAuth();
  const canViewOrderHistory =
    can('request.read.all') || can('request.manage') || can('request.read_all');

  const [activeTab, setActiveTab] = useState<'info' | 'orders'>(initialTab);
  const [orderPage, setOrderPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<OfficeRequestItem | null>(null);
  const [copiedKey, setCopiedKey] = useState<'phone' | 'email' | null>(null);

  const handleCopy = (key: 'phone' | 'email', value: string) => {
    void navigator.clipboard.writeText(value);
    setCopiedKey(key);
    toast.success(key === 'phone' ? 'Đã sao chép số điện thoại' : 'Đã sao chép email');
    setTimeout(() => setCopiedKey(null), 1800);
  };

  useEffect(() => {
    setActiveTab(initialTab);
    setOrderPage(1);
  }, [id, initialTab]);

  const detail = useQuery({
    queryKey: queryKeys.customers.detail(id),
    queryFn: ({ signal }) => adminCustomersApi.detail(id, signal),
    enabled: canReadCustomers,
    retry: false,
    staleTime: 0,
    meta: { handleErrorLocally: true },
  });

  const profile = detail.data?.profile;
  const account: AccountListItem | undefined = detail.data?.account
    ? {
        ...detail.data.account,
        full_name: profile?.full_name ?? null,
        phone: profile?.phone ?? null,
      }
    : undefined;

  const ordersQuery = useQuery({
    queryKey: ['admin-customer-orders', account?.user_id, orderPage],
    queryFn: ({ signal }) =>
      officeOrdersApi.list(
        {
          customer_user_id: account?.user_id,
          page: orderPage,
          limit: 5,
        },
        signal,
      ),
    enabled: Boolean(account?.user_id && canViewOrderHistory && activeTab === 'orders'),
    staleTime: 15_000,
  });

  const labels = {
    ACTIVE: 'Hoạt động',
    LOCKED: 'Đã khóa',
    INACTIVE: 'Không hoạt động',
  };

  const orders = ordersQuery.data?.items ?? [];
  const ordersPagination = ordersQuery.data?.pagination;

  return (
    <>
      <Sheet
        open
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <SheetContent
          side="right"
          className="w-full sm:w-[640px] md:w-[720px] lg:w-[780px] sm:max-w-none p-0 flex flex-col gap-0 overflow-hidden"
        >
          <SheetHeader className="px-6 pt-5 pb-4 border-b border-border/70 shrink-0">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <User className="size-5" />
              </div>
              <div className="min-w-0">
                <SheetTitle className="text-base font-semibold text-foreground">
                  Chi tiết khách hàng
                </SheetTitle>
                <SheetDescription className="mt-0.5 text-xs text-muted-foreground">
                  Xem thông tin hồ sơ tài khoản và lịch sử đặt dịch vụ của khách hàng.
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <Tabs
            value={activeTab}
            onValueChange={(val) => setActiveTab(val as 'info' | 'orders')}
            className="w-full flex-1 flex flex-col overflow-hidden"
          >
            <div className="border-b border-border/70 px-6 bg-muted/20 shrink-0">
              <TabsList variant="line" className="w-full justify-start gap-4">
                <TabsTrigger value="info" className="gap-1.5 pb-2.5 text-xs">
                  <User className="size-4" />
                  Thông tin tài khoản
                </TabsTrigger>
                {canViewOrderHistory && (
                  <TabsTrigger value="orders" className="gap-1.5 pb-2.5 text-xs">
                    <ClipboardList className="size-4" />
                    Lịch sử dịch vụ
                    {ordersPagination?.total != null && (
                      <Badge
                        variant="secondary"
                        size="xs"
                        className="ml-1 font-mono text-[10px] px-1.5 py-0"
                      >
                        {ordersPagination.total}
                      </Badge>
                    )}
                  </TabsTrigger>
                )}
              </TabsList>
            </div>

            <SheetBody className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {!canReadCustomers ? (
                <p role="alert" className="text-sm text-destructive">
                  Bạn chưa có quyền xem thông tin khách hàng.
                </p>
              ) : detail.isPending ? (
                <div className="space-y-4">
                  <Skeleton className="h-24 w-full rounded-xl" />
                  <Skeleton className="h-36 w-full rounded-xl" />
                  <Skeleton className="h-24 w-full rounded-xl" />
                </div>
              ) : detail.error ? (
                <div className="space-y-3 py-6 text-center">
                  <p role="alert" className="text-sm text-destructive">
                    {parseApiError(detail.error).message}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={detail.isFetching}
                    onClick={() => void detail.refetch()}
                  >
                    Thử lại
                  </Button>
                </div>
              ) : (
                <>
                  <TabsContent value="info" className="mt-0 space-y-4">
                    {account && (
                      <>
                        {/* Hero Profile Card */}
                        <div className="rounded-xl border border-border/80 bg-muted/20 p-4 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-base">
                              {(profile?.full_name || account.username || '?')
                                .trim()
                                .charAt(0)
                                .toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <h3 className="truncate text-base font-semibold text-foreground">
                                  {profile?.full_name || account.username}
                                </h3>
                                <span className="rounded-md border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                                  #{account.user_id}
                                </span>
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                <span className="font-mono">@{account.username}</span>
                                <span>·</span>
                                <span className="inline-flex items-center gap-1 text-primary font-medium">
                                  <ShieldCheck className="size-3.5" />
                                  {account.role.role_name === 'CUSTOMER'
                                    ? 'Khách hàng'
                                    : account.role.role_name}
                                </span>
                              </div>
                            </div>
                          </div>

                          <Badge
                            variant={
                              account.account_status === 'ACTIVE'
                                ? 'success'
                                : 'secondary'
                            }
                            appearance="light"
                            className="shrink-0"
                          >
                            {labels[account.account_status]}
                          </Badge>
                        </div>

                        {/* Contact Card */}
                        <div className="rounded-xl border border-border/80 bg-card p-4 space-y-3">
                          <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground border-b border-border/60 pb-2">
                            Thông tin liên hệ
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                            <div className="space-y-1">
                              <span className="flex items-center gap-1.5 text-muted-foreground">
                                <Phone className="size-3.5" />
                                Số điện thoại
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono font-semibold text-foreground">
                                  {profile?.phone || '—'}
                                </span>
                                {profile?.phone && (
                                  <button
                                    type="button"
                                    onClick={() => handleCopy('phone', profile.phone!)}
                                    className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                                    title="Sao chép số điện thoại"
                                  >
                                    {copiedKey === 'phone' ? (
                                      <Check className="size-3 text-emerald-500" />
                                    ) : (
                                      <Copy className="size-3" />
                                    )}
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="space-y-1">
                              <span className="flex items-center gap-1.5 text-muted-foreground">
                                <Mail className="size-3.5" />
                                Email
                              </span>
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="truncate font-medium text-foreground">
                                  {account.email || '—'}
                                </span>
                                {account.email && (
                                  <button
                                    type="button"
                                    onClick={() => handleCopy('email', account.email!)}
                                    className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground shrink-0 cursor-pointer"
                                    title="Sao chép email"
                                  >
                                    {copiedKey === 'email' ? (
                                      <Check className="size-3 text-emerald-500" />
                                    ) : (
                                      <Copy className="size-3" />
                                    )}
                                  </button>
                                )}
                              </div>
                            </div>

                            <div className="sm:col-span-2 space-y-1 pt-2 border-t border-border/50">
                              <span className="flex items-center gap-1.5 text-muted-foreground">
                                <MapPin className="size-3.5" />
                                Địa chỉ mặc định
                              </span>
                              <p className="whitespace-pre-wrap break-words font-medium text-foreground leading-relaxed">
                                {profile?.address || 'Chưa cập nhật địa chỉ'}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Activity Timestamps Card */}
                        <div className="rounded-xl border border-border/80 bg-card p-4 space-y-3">
                          <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground border-b border-border/60 pb-2">
                            Hoạt động tài khoản
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                            <div className="rounded-lg bg-muted/30 p-2.5 space-y-1">
                              <span className="text-[11px] text-muted-foreground block">
                                Đăng nhập gần nhất
                              </span>
                              <span className="font-mono font-medium text-foreground">
                                {account.last_login_at
                                  ? formatTime(account.last_login_at)
                                  : 'Chưa đăng nhập'}
                              </span>
                            </div>
                            <div className="rounded-lg bg-muted/30 p-2.5 space-y-1">
                              <span className="text-[11px] text-muted-foreground block">
                                Ngày tạo tài khoản
                              </span>
                              <span className="font-mono font-medium text-foreground">
                                {formatTime(account.created_at)}
                              </span>
                            </div>
                            <div className="rounded-lg bg-muted/30 p-2.5 space-y-1">
                              <span className="text-[11px] text-muted-foreground block">
                                Cập nhật gần nhất
                              </span>
                              <span className="font-mono font-medium text-foreground">
                                {formatTime(account.updated_at)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </>
                    )}
                  </TabsContent>

                  {canViewOrderHistory && (
                    <TabsContent value="orders" className="mt-0 space-y-3">
                      {ordersQuery.isLoading ? (
                        <div className="space-y-3">
                          {Array.from({ length: 3 }).map((_, i) => (
                            <Skeleton key={i} className="h-32 w-full rounded-xl" />
                          ))}
                        </div>
                      ) : ordersQuery.isError ? (
                        <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 text-center space-y-2">
                          <p className="text-xs text-destructive">
                            {parseApiError(ordersQuery.error).message ||
                              'Không thể tải lịch sử dịch vụ của khách hàng.'}
                          </p>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs"
                            onClick={() => void ordersQuery.refetch()}
                          >
                            Thử lại
                          </Button>
                        </div>
                      ) : orders.length === 0 ? (
                        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed p-10 text-center text-muted-foreground bg-muted/10">
                          <PackageOpen className="size-10 mb-2 opacity-40 text-muted-foreground" />
                          <p className="text-sm font-semibold text-foreground">
                            Chưa có lịch sử dịch vụ
                          </p>
                          <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                            Khách hàng này hiện chưa phát sinh bất kỳ yêu cầu dịch vụ nào trên hệ thống.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {orders.map((order) => {
                            const statusInfo = getOrderStatusBadge(order.request_status);
                            const totalAmount =
                              order.amount_due ??
                              order.payment_summary?.amount_due ??
                              order.bill?.amount_due ??
                              order.estimated_total ??
                              0;
                            const techName =
                              order.technician?.full_name ||
                              order.assigned_technician?.technician_name ||
                              'Chưa phân công';
                            const serviceSummary =
                              order.problem_description ||
                              order.services_summary?.join(', ') ||
                              'Yêu cầu dịch vụ';

                            return (
                              <div
                                key={order.request_id}
                                onClick={() => setSelectedOrder(order)}
                                className="rounded-xl border border-border/80 bg-card p-4 transition-colors hover:border-primary/40 hover:bg-muted/20 cursor-pointer space-y-2.5"
                              >
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono font-bold text-sm text-primary">
                                      #{order.request_code}
                                    </span>
                                    <Badge
                                      variant="outline"
                                      className={statusInfo.className}
                                    >
                                      {order.status_label || statusInfo.label}
                                    </Badge>
                                    {order.request_type === 'WARRANTY' && (
                                      <Badge
                                        variant="outline"
                                        className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 text-[10px]"
                                      >
                                        Bảo hành
                                      </Badge>
                                    )}
                                  </div>
                                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Clock className="size-3 text-muted-foreground/70" />
                                    {formatDateVN(order.created_at)}
                                  </span>
                                </div>

                                <p className="text-xs font-medium text-foreground line-clamp-2">
                                  {serviceSummary}
                                </p>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-muted-foreground pt-1 border-t border-border/50">
                                  <div className="flex items-center gap-1.5 truncate">
                                    <Wrench className="size-3 text-muted-foreground shrink-0" />
                                    <span className="truncate">
                                      Thợ:{' '}
                                      <strong className="text-foreground font-medium">
                                        {techName}
                                      </strong>
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 truncate">
                                    <Calendar className="size-3 text-muted-foreground shrink-0" />
                                    <span className="truncate">
                                      Hẹn: {formatDateVN(order.preferred_time)}
                                    </span>
                                  </div>
                                  {(order.address_text ||
                                    order.address?.address_text) && (
                                    <div className="flex items-center gap-1.5 sm:col-span-2 truncate">
                                      <MapPin className="size-3 text-muted-foreground shrink-0" />
                                      <span className="truncate">
                                        {order.address_text ||
                                          order.address?.address_text}
                                      </span>
                                    </div>
                                  )}
                                </div>

                                <div className="flex items-center justify-between pt-2 border-t border-border/60">
                                  <div className="text-xs">
                                    <span className="text-muted-foreground">
                                      Tổng tiền:{' '}
                                    </span>
                                    <span className="font-semibold text-foreground text-sm text-emerald-600 dark:text-emerald-400">
                                      {formatVnd(totalAmount)}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-7 text-xs px-2 gap-1 text-primary hover:bg-primary/10"
                                      onClick={() => setSelectedOrder(order)}
                                    >
                                      Chi tiết đơn <ExternalLink className="size-3" />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}

                          {ordersPagination && ordersPagination.totalPages > 1 && (
                            <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground">
                              <span>
                                Trang {ordersPagination.page} / {ordersPagination.totalPages}{' '}
                                (Tổng {ordersPagination.total} đơn)
                              </span>
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 w-7 p-0"
                                  disabled={
                                    ordersPagination.page <= 1 ||
                                    ordersQuery.isFetching
                                  }
                                  onClick={() =>
                                    setOrderPage((p) => Math.max(1, p - 1))
                                  }
                                >
                                  <ChevronLeft className="size-3.5" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-7 w-7 p-0"
                                  disabled={
                                    ordersPagination.page >=
                                      ordersPagination.totalPages ||
                                    ordersQuery.isFetching
                                  }
                                  onClick={() => setOrderPage((p) => p + 1)}
                                >
                                  <ChevronRight className="size-3.5" />
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </TabsContent>
                  )}
                </>
              )}
            </SheetBody>

            <SheetFooter className="mt-auto border-t border-border p-4 px-6 flex flex-wrap gap-2 justify-between items-center bg-card">
              <div className="flex items-center gap-2">
                {activeTab === 'info' && account && canViewOrderHistory && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs h-8 gap-1.5 text-primary border-primary/30 hover:bg-primary/10"
                    onClick={() => setActiveTab('orders')}
                  >
                    <ClipboardList className="size-3.5" /> Lịch sử dịch vụ
                  </Button>
                )}
                {activeTab === 'orders' && account && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs h-8 gap-1.5 text-muted-foreground hover:text-foreground"
                    onClick={() => {
                      navigate(`/admin/orders?customer_user_id=${account.user_id}`);
                      onClose();
                    }}
                    title="Chuyển sang trang Quản lý Đơn để lọc hoặc thao tác nâng cao"
                  >
                    <ExternalLink className="size-3.5" /> Mở trang Quản lý Đơn
                  </Button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {account && onToggleStatus && (
                  account.account_status === 'ACTIVE' && canLock ? (
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive hover:bg-destructive/10 border-destructive/30 text-xs h-8"
                      onClick={() => {
                        onToggleStatus(account, 'LOCKED');
                        onClose();
                      }}
                    >
                      <Lock className="size-3.5 mr-1.5" /> Khóa tài khoản
                    </Button>
                  ) : account.account_status === 'LOCKED' && canUnlock ? (
                    <Button
                      variant="primary"
                      size="sm"
                      className="text-xs h-8"
                      onClick={() => {
                        onToggleStatus(account, 'ACTIVE');
                        onClose();
                      }}
                    >
                      <Unlock className="size-3.5 mr-1.5" /> Mở khóa tài khoản
                    </Button>
                  ) : null
                )}

                {account && onDeleteAccount && canDelete && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:bg-destructive/10 border-destructive/30 text-xs h-8"
                    onClick={() => {
                      onDeleteAccount(account);
                      onClose();
                    }}
                  >
                    <Trash2 className="size-3.5 mr-1.5" /> Xóa vĩnh viễn
                  </Button>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-xs h-8"
                  onClick={onClose}
                >
                  Đóng
                </Button>
              </div>
            </SheetFooter>
          </Tabs>
        </SheetContent>
      </Sheet>

      {selectedOrder && (
        <OrderDetailDialog
          open={Boolean(selectedOrder)}
          onOpenChange={(open) => {
            if (!open) setSelectedOrder(null);
          }}
          order={selectedOrder}
          canManage={can('request.manage')}
          onOpenCancel={() => {}}
          onOpenPayment={() => {}}
          onOpenAcceptance={() => {}}
          onOpenRework={() => {}}
          onOpenReceiptViewer={() => {}}
        />
      )}
    </>
  );
}
