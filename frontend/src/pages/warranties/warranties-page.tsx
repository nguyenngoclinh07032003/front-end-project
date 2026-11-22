import { useState, useMemo } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Clock,
  CheckCircle2,
  RotateCcw,
  Search,
  RefreshCw,
  Copy,
  Check,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  User,
  Phone,
  Wrench,
} from 'lucide-react';
import { toast } from 'sonner';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/partials/common/toolbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useOfficeOrders, useWarrantyDecision } from '../orders/api/orders.queries';
import { WarrantyDecisionDialog } from '../orders/components/warranty-decision-dialog';
import { OrderDetailDialog } from '../orders/components/order-detail-dialog';
import type { OfficeRequestItem } from '../orders/types/order.types';

export function WarrantiesPage() {
  const [activeTab, setActiveTab] = useState<'REVIEW' | 'REWORK' | 'REGISTRY'>('REVIEW');
  const [searchTerm, setSearchTerm] = useState('');
  const [warrantyFilter, setWarrantyFilter] = useState<'ALL' | 'VALID' | 'EXPIRING_SOON' | 'OUT_OF_WARRANTY'>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [selectedOrder, setSelectedOrder] = useState<OfficeRequestItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [warrantyDecisionOrder, setWarrantyDecisionOrder] = useState<OfficeRequestItem | null>(null);
  const [isDecisionOpen, setIsDecisionOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const { data, isLoading, refetch, isRefetching } = useOfficeOrders({
    limit: 100,
  });

  const warrantyMutation = useWarrantyDecision();

  const allItems = useMemo(() => data?.items || [], [data?.items]);

  // 1. Phân loại danh mục
  const reviewItems = useMemo(() => {
    return allItems.filter(
      (item) =>
        item.request_status === 'WARRANTY_PENDING' ||
        (item.request_type === 'WARRANTY' && item.request_status === 'RECEIVED'),
    );
  }, [allItems]);

  const reworkItems = useMemo(() => {
    return allItems.filter(
      (item) =>
        (item.request_type === 'WARRANTY' || item.request_source === 'REWORK') &&
        ['ASSIGNED', 'IN_PROGRESS', 'READY_FOR_ACCEPTANCE'].includes(item.request_status),
    );
  }, [allItems]);

  const registryItems = useMemo(() => {
    return allItems
      .filter((item) => item.request_status === 'COMPLETED')
      .map((item) => ({
        order: item,
        warranty: item.warranty || null,
      }))
      .filter((entry) => entry.warranty !== null && entry.warranty.status !== 'NO_WARRANTY');
  }, [allItems]);

  // 2. Lọc theo từ khóa tìm kiếm
  const filteredReviewItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return reviewItems;
    return reviewItems.filter(
      (item) =>
        item.request_code.toLowerCase().includes(q) ||
        item.contact_name?.toLowerCase().includes(q) ||
        item.contact_phone?.includes(q) ||
        item.problem_description?.toLowerCase().includes(q),
    );
  }, [reviewItems, searchTerm]);

  const filteredReworkItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return reworkItems;
    return reworkItems.filter(
      (item) =>
        item.request_code.toLowerCase().includes(q) ||
        item.contact_name?.toLowerCase().includes(q) ||
        item.contact_phone?.includes(q) ||
        item.assigned_technician?.technician_name?.toLowerCase().includes(q),
    );
  }, [reworkItems, searchTerm]);

  const filteredRegistryItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return registryItems.filter(({ order, warranty }) => {
      if (warrantyFilter !== 'ALL' && warranty?.status !== warrantyFilter) {
        return false;
      }
      if (!q) return true;
      return (
        Boolean(warranty?.warranty_code?.toLowerCase().includes(q)) ||
        order.request_code.toLowerCase().includes(q) ||
        Boolean(order.contact_name?.toLowerCase().includes(q)) ||
        Boolean(order.contact_phone?.includes(q))
      );
    });
  }, [registryItems, searchTerm, warrantyFilter]);

  // Reset page when switching tabs or filters
  const handleTabChange = (tab: 'REVIEW' | 'REWORK' | 'REGISTRY') => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  // Pagination current active data slice
  const currentTotal =
    activeTab === 'REVIEW'
      ? filteredReviewItems.length
      : activeTab === 'REWORK'
        ? filteredReworkItems.length
        : filteredRegistryItems.length;

  const totalPages = Math.max(1, Math.ceil(currentTotal / pageSize));
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, currentTotal);

  const paginatedReviewItems = useMemo(
    () => filteredReviewItems.slice(startIndex, endIndex),
    [filteredReviewItems, startIndex, endIndex],
  );

  const paginatedReworkItems = useMemo(
    () => filteredReworkItems.slice(startIndex, endIndex),
    [filteredReworkItems, startIndex, endIndex],
  );

  const paginatedRegistryItems = useMemo(
    () => filteredRegistryItems.slice(startIndex, endIndex),
    [filteredRegistryItems, startIndex, endIndex],
  );

  const handleCopy = (code: string) => {
    void navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success(`Đã sao chép mã bảo hành: ${code}`);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const validCount = registryItems.filter((i) => i.warranty?.status === 'VALID').length;
  const expiringCount = registryItems.filter((i) => i.warranty?.status === 'EXPIRING_SOON').length;

  return (
    <Container width="fluid" className="flex flex-col gap-5 py-5">
      {/* 1. Page Header (Đồng bộ Toolbar chuẩn) */}
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text="Quản lý bảo hành" />
          <ToolbarDescription>
            Theo dõi yêu cầu bảo hành, duyệt ca khắc phục (Rework) và quản lý sổ thẻ bảo hành điện tử (E-Warranty) của khách hàng.
          </ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>

      {/* 2. KPI Summary Cards (Đồng bộ kiểu thẻ Metronic) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border/80 bg-card p-3.5 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Chờ duyệt bảo hành</span>
            <ShieldAlert className="size-4 text-purple-600" />
          </div>
          <div className="text-xl font-bold font-mono text-purple-600">
            {reviewItems.length}
          </div>
          <p className="text-[11px] text-muted-foreground">Yêu cầu cần Manager duyệt</p>
        </div>

        <div className="rounded-xl border border-border/80 bg-card p-3.5 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Đang khắc phục (KP-...)</span>
            <RotateCcw className="size-4 text-amber-600" />
          </div>
          <div className="text-xl font-bold font-mono text-amber-600">
            {reworkItems.length}
          </div>
          <p className="text-[11px] text-muted-foreground">KTV đang xử lý hiện trường</p>
        </div>

        <div className="rounded-xl border border-border/80 bg-card p-3.5 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Thẻ BH còn hiệu lực</span>
            <ShieldCheck className="size-4 text-emerald-600" />
          </div>
          <div className="text-xl font-bold font-mono text-emerald-600">
            {validCount}
          </div>
          <p className="text-[11px] text-muted-foreground">Hợp đồng trong hạn bảo hành</p>
        </div>

        <div className="rounded-xl border border-border/80 bg-card p-3.5 space-y-1 shadow-2xs">
          <div className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Sắp hết hạn (&le; 7 ngày)</span>
            <Clock className="size-4 text-rose-600" />
          </div>
          <div className="text-xl font-bold font-mono text-rose-600">
            {expiringCount}
          </div>
          <p className="text-[11px] text-muted-foreground">Cần lưu ý khi nhận khiếu nại</p>
        </div>
      </div>

      {/* 3. Toolbar & Filters (Đồng bộ OrdersToolbar) */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-card p-3 rounded-xl border border-border/70 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[240px]">
            <Search className="size-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Tìm mã BH (BH-...), mã đơn (REQ-..., KP-...), tên khách, SĐT..."
              value={searchTerm}
              maxLength={100}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="h-9 text-xs pl-8 pr-7 bg-background"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setCurrentPage(1);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                title="Xóa tìm kiếm"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          {/* Status Filter for Registry */}
          {activeTab === 'REGISTRY' && (
            <div className="min-w-[170px]">
              <Select
                value={warrantyFilter}
                onValueChange={(v) => {
                  setWarrantyFilter(v as 'ALL' | 'VALID' | 'EXPIRING_SOON' | 'OUT_OF_WARRANTY');
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="h-9 text-xs bg-background">
                  <SelectValue placeholder="Trạng thái hạn bảo hành" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL" className="text-xs">Tất cả hạn bảo hành</SelectItem>
                  <SelectItem value="VALID" className="text-xs">🟢 Còn hạn hợp lệ</SelectItem>
                  <SelectItem value="EXPIRING_SOON" className="text-xs">🟡 Sắp hết hạn (&le; 7 ngày)</SelectItem>
                  <SelectItem value="OUT_OF_WARRANTY" className="text-xs">🔴 Đã hết hạn bảo hành</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {/* Right actions: Refresh */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={isRefetching}
            className="h-9 text-xs gap-1.5"
            title="Làm mới dữ liệu từ máy chủ"
          >
            <RefreshCw className={`size-3.5 ${isRefetching ? 'animate-spin' : ''}`} />
            Làm mới
          </Button>
        </div>
      </div>

      {/* 4. Tabs (Đồng bộ OrdersTabs) */}
      <div className="w-full overflow-x-auto pb-1">
        <Tabs
          value={activeTab}
          onValueChange={(v) => handleTabChange(v as 'REVIEW' | 'REWORK' | 'REGISTRY')}
          className="w-full"
        >
          <TabsList className="h-10 w-full justify-start gap-1 bg-muted/60 p-1">
            <TabsTrigger value="REVIEW" className="text-xs gap-1.5 px-3">
              <ShieldAlert className="size-3.5 text-purple-600" />
              Yêu cầu chờ duyệt
              {reviewItems.length > 0 && (
                <Badge className="bg-purple-600 text-white text-[10px] py-0 px-1.5 h-4">
                  {reviewItems.length}
                </Badge>
              )}
            </TabsTrigger>

            <TabsTrigger value="REWORK" className="text-xs gap-1.5 px-3">
              <RotateCcw className="size-3.5 text-amber-600" />
              Đang xử lý khắc phục
              {reworkItems.length > 0 && (
                <Badge variant="secondary" className="text-[10px] py-0 px-1.5 h-4">
                  {reworkItems.length}
                </Badge>
              )}
            </TabsTrigger>

            <TabsTrigger value="REGISTRY" className="text-xs gap-1.5 px-3">
              <ShieldCheck className="size-3.5 text-emerald-600" />
              Sổ Thẻ bảo hành điện tử
              <Badge variant="secondary" className="text-[10px] py-0 px-1.5 h-4">
                {registryItems.length}
              </Badge>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* 5. Main Table (Đồng bộ OrdersTable & DataGrid) */}
      <div className="rounded-xl border border-border/80 overflow-hidden bg-card shadow-2xs">
        {isLoading ? (
          <div className="p-4 space-y-3">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        ) : activeTab === 'REVIEW' ? (
          filteredReviewItems.length === 0 ? (
            <div className="p-16 text-center text-muted-foreground space-y-2">
              <CheckCircle2 className="size-10 mx-auto text-emerald-500/80" />
              <p className="text-sm font-semibold text-foreground">Không có yêu cầu bảo hành nào đang chờ duyệt</p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Khi khách hàng liên hệ báo lỗi hoặc tổng đài tiếp nhận đơn bảo hành, các ca cần thẩm định sẽ xuất hiện tại đây.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border bg-muted/30 text-muted-foreground text-[11px] hover:bg-transparent">
                    <TableHead className="py-3 px-3 font-semibold text-left">Mã đơn</TableHead>
                    <TableHead className="py-3 px-3 font-semibold text-left">Khách hàng</TableHead>
                    <TableHead className="py-3 px-3 font-semibold text-left">Mô tả sự cố bảo hành</TableHead>
                    <TableHead className="py-3 px-3 font-semibold text-left">Thời gian tạo</TableHead>
                    <TableHead className="py-3 px-3 font-semibold text-center">Trạng thái</TableHead>
                    <TableHead className="py-3 px-3 font-semibold text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-border/60">
                  {paginatedReviewItems.map((order) => (
                    <TableRow key={order.request_id} className="hover:bg-muted/20 text-xs">
                      <TableCell className="py-3 px-3">
                        <span className="font-mono font-bold text-foreground">
                          {order.request_code}
                        </span>
                        {order.original_request_id && (
                          <div className="text-[10px] text-muted-foreground font-mono">
                            Đơn gốc: #{order.original_request_id}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="py-3 px-3">
                        <div className="font-medium text-foreground flex items-center gap-1">
                          <User className="size-3 text-muted-foreground" />
                          {order.contact_name}
                        </div>
                        <div className="text-[11px] text-muted-foreground font-mono flex items-center gap-1 mt-0.5">
                          <Phone className="size-2.5 text-muted-foreground" />
                          {order.contact_phone}
                        </div>
                      </TableCell>
                      <TableCell className="py-3 px-3 max-w-sm">
                        <p className="text-xs text-foreground/90 line-clamp-2" title={order.problem_description}>
                          {order.problem_description || 'Khách báo máy lỗi lại cần bảo hành'}
                        </p>
                      </TableCell>
                      <TableCell className="py-3 px-3 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                        {new Date(order.created_at).toLocaleString('vi-VN')}
                      </TableCell>
                      <TableCell className="py-3 px-3 text-center">
                        <Badge className="bg-purple-500/10 text-purple-600 border-purple-500/30 text-[10px]">
                          Chờ duyệt bảo hành
                        </Badge>
                      </TableCell>
                      <TableCell className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedOrder(order);
                              setIsDetailOpen(true);
                            }}
                            className="h-7 text-xs px-2 gap-1"
                          >
                            <Eye className="size-3" />
                            Xem
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => {
                              setWarrantyDecisionOrder(order);
                              setIsDecisionOpen(true);
                            }}
                            className="h-7 text-xs px-2.5 gap-1 bg-purple-600 hover:bg-purple-700 text-white font-medium"
                          >
                            <ShieldAlert className="size-3" />
                            Quyết định BH
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )
        ) : activeTab === 'REWORK' ? (
          filteredReworkItems.length === 0 ? (
            <div className="p-16 text-center text-muted-foreground space-y-2">
              <CheckCircle2 className="size-10 mx-auto text-emerald-500/80" />
              <p className="text-sm font-semibold text-foreground">Không có ca bảo hành / khắc phục nào đang xử lý tại hiện trường</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border bg-muted/30 text-muted-foreground text-[11px] hover:bg-transparent">
                    <TableHead className="py-3 px-3 font-semibold text-left">Mã đơn KP</TableHead>
                    <TableHead className="py-3 px-3 font-semibold text-left">Khách hàng</TableHead>
                    <TableHead className="py-3 px-3 font-semibold text-left">KTV phụ trách</TableHead>
                    <TableHead className="py-3 px-3 font-semibold text-left">Lịch hẹn đến</TableHead>
                    <TableHead className="py-3 px-3 font-semibold text-center">Trạng thái</TableHead>
                    <TableHead className="py-3 px-3 font-semibold text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-border/60">
                  {paginatedReworkItems.map((order) => (
                    <TableRow key={order.request_id} className="hover:bg-muted/20 text-xs">
                      <TableCell className="py-3 px-3">
                        <span className="font-mono font-bold text-amber-600">
                          {order.request_code}
                        </span>
                        {order.original_request_id && (
                          <div className="text-[10px] text-muted-foreground font-mono">
                            Đơn gốc: #{order.original_request_id}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="py-3 px-3">
                        <div className="font-medium text-foreground">{order.contact_name}</div>
                        <div className="text-[11px] text-muted-foreground font-mono">
                          {order.contact_phone}
                        </div>
                      </TableCell>
                      <TableCell className="py-3 px-3">
                        {order.assigned_technician ? (
                          <div className="flex items-center gap-1.5">
                            <Wrench className="size-3 text-primary" />
                            <span className="font-semibold text-primary">
                              {order.assigned_technician.technician_name}
                            </span>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              ({order.assigned_technician.technician_code})
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground italic">Chưa phân công thợ</span>
                        )}
                      </TableCell>
                      <TableCell className="py-3 px-3 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                        {order.preferred_time
                          ? new Date(order.preferred_time).toLocaleString('vi-VN')
                          : 'Chưa đặt giờ'}
                      </TableCell>
                      <TableCell className="py-3 px-3 text-center">
                        <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/30 text-[10px]">
                          {order.status_label || order.request_status}
                        </Badge>
                      </TableCell>
                      <TableCell className="py-3 px-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedOrder(order);
                            setIsDetailOpen(true);
                          }}
                          className="h-7 text-xs px-2 gap-1"
                        >
                          <Eye className="size-3" />
                          Chi tiết
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )
        ) : (
          filteredRegistryItems.length === 0 ? (
            <div className="p-16 text-center text-muted-foreground space-y-2">
              <ShieldCheck className="size-10 mx-auto text-muted-foreground/40" />
              <p className="text-sm font-semibold text-foreground">Không tìm thấy thẻ bảo hành điện tử nào phù hợp</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-border bg-muted/30 text-muted-foreground text-[11px] hover:bg-transparent">
                    <TableHead className="py-3 px-3 font-semibold text-left">Mã Bảo Hành</TableHead>
                    <TableHead className="py-3 px-3 font-semibold text-left">Đơn gốc</TableHead>
                    <TableHead className="py-3 px-3 font-semibold text-left">Khách hàng</TableHead>
                    <TableHead className="py-3 px-3 font-semibold text-left">Kích hoạt</TableHead>
                    <TableHead className="py-3 px-3 font-semibold text-left">Hết hạn</TableHead>
                    <TableHead className="py-3 px-3 font-semibold text-center">Thời hạn còn lại</TableHead>
                    <TableHead className="py-3 px-3 font-semibold text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-border/60">
                  {paginatedRegistryItems.map(({ order, warranty }) => (
                    <TableRow key={order.request_id} className="hover:bg-muted/20 text-xs">
                      <TableCell className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-primary text-xs">
                            {warranty?.warranty_code}
                          </span>
                          <button
                            onClick={() => warranty?.warranty_code && handleCopy(warranty.warranty_code)}
                            className="text-muted-foreground hover:text-foreground inline-flex"
                            title="Sao chép mã bảo hành"
                          >
                            {copiedCode === warranty?.warranty_code ? (
                              <Check className="size-3 text-emerald-500" />
                            ) : (
                              <Copy className="size-3" />
                            )}
                          </button>
                        </div>
                        <span className="text-[10px] text-muted-foreground">
                          Gói: {warranty?.warranty_days} ngày
                        </span>
                      </TableCell>
                      <TableCell className="py-3 px-3 font-mono font-medium text-foreground">
                        {order.request_code}
                      </TableCell>
                      <TableCell className="py-3 px-3">
                        <div className="font-medium text-foreground">{order.contact_name}</div>
                        <div className="text-[11px] text-muted-foreground font-mono">
                          {order.contact_phone}
                        </div>
                      </TableCell>
                      <TableCell className="py-3 px-3 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                        {warranty?.starts_at ? new Date(warranty.starts_at).toLocaleDateString('vi-VN') : '—'}
                      </TableCell>
                      <TableCell className="py-3 px-3 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                        {warranty?.expires_at ? new Date(warranty.expires_at).toLocaleDateString('vi-VN') : '—'}
                      </TableCell>
                      <TableCell className="py-3 px-3 text-center">
                        {warranty?.status === 'VALID' && (
                          <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30 text-[10px]">
                            Còn {warranty.remaining_days} ngày
                          </Badge>
                        )}
                        {warranty?.status === 'EXPIRING_SOON' && (
                          <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/30 text-[10px]">
                            Sắp hết (Còn {warranty.remaining_days} ngày)
                          </Badge>
                        )}
                        {warranty?.status === 'OUT_OF_WARRANTY' && (
                          <Badge className="bg-rose-500/10 text-rose-600 border-rose-500/30 text-[10px]">
                            Hết hạn ({warranty.remaining_days != null ? Math.abs(warranty.remaining_days) : 0} ngày)
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="py-3 px-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedOrder(order);
                            setIsDetailOpen(true);
                          }}
                          className="h-7 text-xs px-2 gap-1"
                        >
                          <Eye className="size-3" />
                          Xem đơn
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )
        )}

        {/* 6. Pagination Footer (Đồng bộ chuẩn Metronic CardTable / OrdersTable) */}
        {currentTotal > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-border bg-card text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <span>
                Hiển thị <strong className="text-foreground">{startIndex + 1}</strong> -{' '}
                <strong className="text-foreground">{endIndex}</strong> của{' '}
                <strong className="text-foreground">{currentTotal}</strong> kết quả
              </span>
              <span className="text-border">|</span>
              <div className="flex items-center gap-1.5">
                <span>Số dòng:</span>
                <Select
                  value={String(pageSize)}
                  onValueChange={(val) => {
                    setPageSize(Number(val));
                    setCurrentPage(1);
                  }}
                >
                  <SelectTrigger className="h-7 text-xs w-[68px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10" className="text-xs">10</SelectItem>
                    <SelectItem value="15" className="text-xs">15</SelectItem>
                    <SelectItem value="25" className="text-xs">25</SelectItem>
                    <SelectItem value="50" className="text-xs">50</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCurrentPage(1)}
                disabled={currentPage <= 1}
                className="size-7"
                title="Trang đầu"
              >
                <ChevronsLeft className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage <= 1}
                className="size-7"
                title="Trang trước"
              >
                <ChevronLeft className="size-3.5" />
              </Button>
              <span className="px-2 font-medium text-foreground">
                Trang {currentPage} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
                className="size-7"
                title="Trang sau"
              >
                <ChevronRight className="size-3.5" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage >= totalPages}
                className="size-7"
                title="Trang cuối"
              >
                <ChevronsRight className="size-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* 7. Dialogs */}
      <OrderDetailDialog
        open={isDetailOpen}
        onOpenChange={setIsDetailOpen}
        order={selectedOrder}
        onOpenCancel={() => {}}
        onOpenPayment={() => {}}
        onOpenAcceptance={() => {}}
        onOpenRework={() => {}}
        onOpenReceiptViewer={() => {}}
        onOpenWarrantyDecision={(order) => {
          setWarrantyDecisionOrder(order);
          setIsDecisionOpen(true);
        }}
      />

      <WarrantyDecisionDialog
        open={isDecisionOpen}
        onOpenChange={setIsDecisionOpen}
        order={warrantyDecisionOrder}
        isLoading={warrantyMutation.isPending}
        onConfirmDecision={async (id, payload) => {
          await warrantyMutation.mutateAsync({ id, payload });
          toast.success('Đã lưu quyết định xử lý bảo hành thành công!');
          setIsDecisionOpen(false);
          void refetch();
        }}
      />
    </Container>
  );
}
