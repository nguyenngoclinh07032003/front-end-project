import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { AlertCircle, RefreshCw, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { useAuth } from '@/auth/context/auth-context';
import { PERMISSIONS } from '@/config/permissions';
import { parseApiError } from '@/lib/api-error';
import {
  useAcceptanceOrder,
  useCancelOrder,
  useConfirmCounterPayment,
  useCreateHotlineOrder,
  useCreateReworkOrder,
  useOfficeOrders,
} from './api/orders.queries';
import { AcceptanceDialog } from './components/acceptance-dialog';
import { CancelOrderDialog } from './components/cancel-order-dialog';
import { CounterPaymentDialog } from './components/counter-payment-dialog';
import { HotlineOrderDialog } from './components/hotline-order-dialog';
import { OrderDetailDialog } from './components/order-detail-dialog';
import { OrdersTable } from './components/orders-table';
import { OrdersTabs } from './components/orders-tabs';
import { OrdersToolbar } from './components/orders-toolbar';
import { ReceiptViewerDialog } from './components/receipt-viewer-dialog';
import { ReworkDialog } from './components/rework-dialog';
import {
  OfficeListFilterParams,
  OfficeRequestItem,
  RequestSource,
  RequestType,
  StatusGroup,
} from './types/order.types';

export function OrdersPage() {
  const { can } = useAuth();
  const canManage = can(PERMISSIONS.REQUEST_MANAGE);

  // 1. Đồng bộ hóa bộ lọc qua URL SearchParams
  const [searchParams, setSearchParams] = useSearchParams();

  const currentTab = (searchParams.get('status') as StatusGroup) || 'ALL';
  const selectedSource = (searchParams.get('source') as RequestSource | 'ALL') || 'ALL';
  const selectedRequestType = (searchParams.get('request_type') as RequestType | 'ALL') || 'ALL';
  const currentPage = Math.max(1, Number(searchParams.get('page')) || 1);
  const currentLimit = Math.max(1, Number(searchParams.get('limit')) || 20);
  const searchParam = searchParams.get('search') || '';

  // 2. Debounce Search (350ms)
  const [searchInput, setSearchInput] = useState(searchParam);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Đồng bộ searchInput khi URL đổi (e.g. Back/Forward trên trình duyệt)
  useEffect(() => {
    setSearchInput(searchParam);
  }, [searchParam]);

  // Debounce đẩy từ khóa lên URL SearchParams
  useEffect(() => {
    const handler = setTimeout(() => {
      const trimmed = searchInput.trim();
      if (trimmed !== searchParam) {
        setSearchParams(
          (prev) => {
            const next = new URLSearchParams(prev);
            if (trimmed) {
              next.set('search', trimmed.slice(0, 100));
            } else {
              next.delete('search');
            }
            next.set('page', '1'); // Reset về trang 1 khi đổi từ khóa
            return next;
          },
          { replace: true },
        );
      }
    }, 350);

    return () => clearTimeout(handler);
  }, [searchInput, searchParam, setSearchParams]);

  // Helper cập nhật SearchParams
  const updateFilter = (updates: Record<string, string | null>) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(updates).forEach(([key, val]) => {
          if (!val || val === 'ALL') {
            next.delete(key);
          } else {
            next.set(key, val);
          }
        });
        return next;
      },
      { replace: true },
    );
  };

  // 3. Chuẩn bị params gọi API Backend thật (Strict schema, bỏ ALL, bỏ rỗng)
  const queryParams = useMemo<OfficeListFilterParams>(() => {
    const p: OfficeListFilterParams = {};
    if (currentTab !== 'ALL') p.status = currentTab;
    if (searchParam.trim()) p.search = searchParam.trim().slice(0, 100);
    if (selectedSource !== 'ALL') p.source = selectedSource;
    if (selectedRequestType !== 'ALL') p.request_type = selectedRequestType;
    p.page = currentPage;
    p.limit = currentLimit;
    return p;
  }, [currentTab, searchParam, selectedSource, selectedRequestType, currentPage, currentLimit]);

  // 4. Data fetching từ Backend thật (Polling 30s khi có quyền request.manage)
  const {
    data: response,
    isLoading,
    isPlaceholderData,
    isError,
    error,
    refetch,
  } = useOfficeOrders(queryParams, { enabled: canManage });

  const orders = useMemo(() => response?.items || [], [response]);
  const pagination = response?.pagination;

  // Dialog states
  const [detailOrder, setDetailOrder] = useState<OfficeRequestItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isCreateHotlineOpen, setIsCreateHotlineOpen] = useState(false);
  const [cancelOrder, setCancelOrder] = useState<OfficeRequestItem | null>(null);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [paymentOrder, setPaymentOrder] = useState<OfficeRequestItem | null>(null);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [acceptanceOrder, setAcceptanceOrder] = useState<OfficeRequestItem | null>(null);
  const [isAcceptanceOpen, setIsAcceptanceOpen] = useState(false);
  const [reworkOrder, setReworkOrder] = useState<OfficeRequestItem | null>(null);
  const [isReworkOpen, setIsReworkOpen] = useState(false);
  const [receiptAttachmentId, setReceiptAttachmentId] = useState<number | null>(null);
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);

  // Mutations
  const createHotlineMutation = useCreateHotlineOrder();
  const cancelMutation = useCancelOrder();
  const paymentMutation = useConfirmCounterPayment();
  const acceptanceMutation = useAcceptanceOrder();
  const reworkMutation = useCreateReworkOrder();

  // Handlers
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refetch();
    setTimeout(() => {
      setIsRefreshing(false);
      toast.success('Đã cập nhật danh sách đơn mới nhất từ máy chủ');
    }, 300);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const hasFilter =
    currentTab !== 'ALL' ||
    selectedSource !== 'ALL' ||
    selectedRequestType !== 'ALL' ||
    Boolean(searchParam.trim());

  if (!canManage) {
    return (
      <Container width="fluid" className="flex flex-col gap-5 py-5">
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text="Yêu cầu dịch vụ" />
            <ToolbarDescription>
              Quản lý các yêu cầu dịch vụ của khách hàng.
            </ToolbarDescription>
          </ToolbarHeading>
        </Toolbar>

        <Card className="border border-border">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center">
            <div className="size-16 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mb-4">
              <ShieldAlert className="size-8" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-1">
              Bạn không có quyền xem trang này
            </h3>
            <p className="text-sm text-muted-foreground max-w-md">
              Tài khoản của bạn chưa được cấp quyền quản lý yêu cầu dịch vụ (<code>request.manage</code>). Vui lòng liên hệ quản trị viên để được cấp quyền.
            </p>
          </CardContent>
        </Card>
      </Container>
    );
  }

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      {/* 1. Page Header */}
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text="Yêu cầu dịch vụ" />
          <ToolbarDescription>
            Tìm kiếm, theo dõi trạng thái toàn trình các yêu cầu dịch vụ: đối soát linh kiện mua ngoài, thu tiền và xử lý bảo hành.
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>

      {/* 2. Toolbar & Filters (Debounced Search + Strict dropdowns) */}
      <OrdersToolbar
        searchQuery={searchInput}
        onSearchChange={setSearchInput}
        selectedSource={selectedSource}
        onSourceChange={(source) => updateFilter({ source: source === 'ALL' ? null : source, page: '1' })}
        selectedRequestType={selectedRequestType}
        onRequestTypeChange={(type) => updateFilter({ request_type: type === 'ALL' ? null : type, page: '1' })}
        onOpenCreateHotline={() => setIsCreateHotlineOpen(true)}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
      />

      {/* 3. Status Group Tabs */}
      <OrdersTabs
        currentTab={currentTab}
        onTabChange={(tab) => updateFilter({ status: tab === 'ALL' ? null : tab, page: '1' })}
        items={orders}
      />

      {/* 4. Error State (Khi API trả lỗi 400, 403, 500) */}
      {isError && (
        <div className="p-4 rounded-xl border border-destructive/30 bg-destructive/10 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="size-5 text-destructive shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-destructive text-sm">
                Không thể tải danh sách đơn dịch vụ từ máy chủ
              </p>
              <p className="text-destructive/90 text-xs mt-1">
                {(error as any)?.response?.status === 403
                  ? 'Máy chủ phản hồi 403 Forbidden: Tài khoản hiện tại không có quyền request.manage hoặc vai trò bị hạn chế trên server.hrmss.cyou.'
                  : parseApiError(error).message || 'Vui lòng kiểm tra lại kết nối mạng hoặc phân quyền tài khoản.'}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="h-8 text-xs border-destructive/40 text-destructive hover:bg-destructive/10 gap-1.5 shrink-0"
          >
            <RefreshCw className="size-3.5" />
            Thử lại
          </Button>
        </div>
      )}

      {/* 5. Main Orders Table with Server Pagination */}
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      ) : (
        <OrdersTable
          items={orders}
          isPlaceholderData={isPlaceholderData}
          pagination={pagination}
          onPageChange={(page) => updateFilter({ page: String(page) })}
          onLimitChange={(limit) => updateFilter({ limit: String(limit), page: '1' })}
          hasFilter={hasFilter}
          onResetFilter={handleResetFilters}
          onOpenCreateHotline={() => setIsCreateHotlineOpen(true)}
          onOpenDetail={(order) => {
            setDetailOrder(order);
            setIsDetailOpen(true);
          }}
          onOpenCancel={(order) => {
            setCancelOrder(order);
            setIsCancelOpen(true);
          }}
          onOpenPayment={(order) => {
            setPaymentOrder(order);
            setIsPaymentOpen(true);
          }}
          onOpenAcceptance={(order) => {
            setAcceptanceOrder(order);
            setIsAcceptanceOpen(true);
          }}
          onOpenRework={(order) => {
            setReworkOrder(order);
            setIsReworkOpen(true);
          }}
          onOpenReceiptViewer={(attId) => {
            setReceiptAttachmentId(attId);
            setIsReceiptOpen(true);
          }}
        />
      )}

      {/* 6. Modals & Dialogs */}
      {/* Detail Dialog with 15s polling */}
      <OrderDetailDialog
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        order={detailOrder}
        onOpenCancel={(o) => {
          setCancelOrder(o);
          setIsCancelOpen(true);
        }}
        onOpenPayment={(o) => {
          setPaymentOrder(o);
          setIsPaymentOpen(true);
        }}
        onOpenAcceptance={(o) => {
          setAcceptanceOrder(o);
          setIsAcceptanceOpen(true);
        }}
        onOpenRework={(o) => {
          setReworkOrder(o);
          setIsReworkOpen(true);
        }}
        onOpenReceiptViewer={(attId) => {
          setReceiptAttachmentId(attId);
          setIsReceiptOpen(true);
        }}
      />

      {/* Hotline Order Dialog */}
      <HotlineOrderDialog
        open={isCreateHotlineOpen}
        onOpenChange={setIsCreateHotlineOpen}
        isLoading={createHotlineMutation.isPending}
        onSubmit={async (payload) => {
          await createHotlineMutation.mutateAsync(payload);
        }}
      />

      {/* Cancel Order Dialog */}
      <CancelOrderDialog
        open={isCancelOpen}
        onOpenChange={setIsCancelOpen}
        order={cancelOrder}
        isLoading={cancelMutation.isPending}
        onConfirmCancel={async (id, reason) => {
          await cancelMutation.mutateAsync({ id, payload: { reason } });
        }}
      />

      {/* Counter Payment Dialog */}
      <CounterPaymentDialog
        open={isPaymentOpen}
        onOpenChange={setIsPaymentOpen}
        order={paymentOrder}
        isLoading={paymentMutation.isPending}
        onConfirmPayment={async (id, payload) => {
          await paymentMutation.mutateAsync({ id, payload });
        }}
      />

      {/* Acceptance Dialog */}
      <AcceptanceDialog
        open={isAcceptanceOpen}
        onOpenChange={setIsAcceptanceOpen}
        order={acceptanceOrder}
        isLoading={acceptanceMutation.isPending}
        onConfirmAcceptance={async (id, note) => {
          await acceptanceMutation.mutateAsync({
            id,
            payload: { decision: 'APPROVED', note },
          });
        }}
      />

      {/* Rework Dialog */}
      <ReworkDialog
        open={isReworkOpen}
        onOpenChange={setIsReworkOpen}
        order={reworkOrder}
        isLoading={reworkMutation.isPending}
        onConfirmRework={async (id, payload) => {
          await reworkMutation.mutateAsync({ id, payload });
        }}
      />

      {/* Receipt Viewer Dialog */}
      <ReceiptViewerDialog
        open={isReceiptOpen}
        onOpenChange={setIsReceiptOpen}
        attachmentId={receiptAttachmentId}
      />
    </Container>
  );
}
