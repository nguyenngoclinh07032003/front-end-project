import { useMemo, useState } from 'react';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import {
  useAcceptanceOrder,
  useAssignOrderTechnician,
  useCancelOrder,
  useConfirmCounterPayment,
  useCreateHotlineOrder,
  useCreateReworkOrder,
  useOfficeOrders,
} from './api/orders.queries';
import { officeOrdersApi } from './api/orders.api';
import { AcceptanceDialog } from './components/acceptance-dialog';
import { AssignTechDialog } from './components/assign-tech-dialog';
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
  OfficeRequestItem,
  RequestSource,
  StatusGroup,
} from './types/order.types';

export function OrdersPage() {
  const [currentTab, setCurrentTab] = useState<StatusGroup>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSource, setSelectedSource] = useState<RequestSource | 'ALL'>('ALL');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Dialog states
  const [detailOrder, setDetailOrder] = useState<OfficeRequestItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const [isCreateHotlineOpen, setIsCreateHotlineOpen] = useState(false);

  const [assignOrder, setAssignOrder] = useState<OfficeRequestItem | null>(null);
  const [isAssignOpen, setIsAssignOpen] = useState(false);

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

  // Data fetching
  const { data: response, isLoading, refetch } = useOfficeOrders({
    status: currentTab,
    source: selectedSource,
    search: searchQuery,
  });

  const orders = useMemo(() => response?.items || [], [response]);

  // Mutations
  const createHotlineMutation = useCreateHotlineOrder();
  const cancelMutation = useCancelOrder();
  const assignMutation = useAssignOrderTechnician();
  const paymentMutation = useConfirmCounterPayment();
  const acceptanceMutation = useAcceptanceOrder();
  const reworkMutation = useCreateReworkOrder();

  // Handlers
  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refetch();
    setTimeout(() => {
      setIsRefreshing(false);
      toast.success('Đã làm mới danh sách đơn dịch vụ');
    }, 400);
  };

  const handleResetDemoData = async () => {
    officeOrdersApi.resetDemoData();
    await refetch();
    toast.info('Đã khôi phục dữ liệu ban đầu từ src/DataJson/office-requests.json!');
  };

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      {/* 1. Page Header */}
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text="Quản lý Đơn dịch vụ" />
          <ToolbarDescription>
            Theo dõi đơn toàn trình: đặt đơn Hotline, phân thợ, chi phí phát sinh linh kiện mua ngoài, thanh toán trước nghiệm thu và đơn khắc phục 3 ngày.
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>

      {/* 2. Toolbar & Filters */}
      <OrdersToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        selectedSource={selectedSource}
        onSourceChange={setSelectedSource}
        onOpenCreateHotline={() => setIsCreateHotlineOpen(true)}
        onRefresh={handleRefresh}
        onResetDemoData={handleResetDemoData}
        isRefreshing={isRefreshing}
      />

      {/* 3. Status Group Tabs */}
      <OrdersTabs
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        items={orders}
      />

      {/* 4. Main Orders Table */}
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-14 w-full rounded-xl" />
        </div>
      ) : (
        <OrdersTable
          items={orders}
          onOpenDetail={(order) => {
            setDetailOrder(order);
            setIsDetailOpen(true);
          }}
          onOpenAssign={(order) => {
            setAssignOrder(order);
            setIsAssignOpen(true);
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

      {/* 5. Modals & Dialogs */}
      {/* Detail Dialog */}
      <OrderDetailDialog
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        order={detailOrder}
        onOpenAssign={(o) => {
          setAssignOrder(o);
          setIsAssignOpen(true);
        }}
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

      {/* Assign Tech Dialog */}
      <AssignTechDialog
        open={isAssignOpen}
        onOpenChange={setIsAssignOpen}
        order={assignOrder}
        isLoading={assignMutation.isPending}
        onConfirmAssign={async (id, techId) => {
          await assignMutation.mutateAsync({ id, technicianId: techId });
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

