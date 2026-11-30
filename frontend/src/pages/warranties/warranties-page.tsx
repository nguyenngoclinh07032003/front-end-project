import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router';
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
  Cpu,
  Download,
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
import {
  useOfficeOrders,
  useOfficeWarranties,
  useWarrantyDecision,
  useCreateReworkOrder,
} from '../orders/api/orders.queries';
import { WarrantyDecisionDialog } from '../orders/components/warranty-decision-dialog';
import { OrderDetailDialog } from '../orders/components/order-detail-dialog';
import { ReworkDialog } from '../orders/components/rework-dialog';
import { WarrantyDetailSheet } from './components/warranty-detail-sheet';
import { calculateOrderWarranty } from '../orders/utils/warranty.utils';
import { useServicesQuery } from '../services/api/services.queries';
import type { EWarrantyInfo, OfficeRequestItem, MaterialWarrantyItem } from '../orders/types/order.types';

function getOrderMaterialWarranties(order: OfficeRequestItem): MaterialWarrantyItem[] {
  const list = [...(order.material_warranties || [])];
  if (order.quotations) {
    for (const q of order.quotations) {
      if (q.items) {
        for (const it of q.items) {
          const mw = it.material_warranty || it.warranties?.[0];
          if (mw && !list.some((existing) => existing.warranty_id === mw.warranty_id)) {
            list.push({
              ...mw,
              material_name: mw.material_name || it.description_snapshot,
            });
          }
        }
      }
    }
  }
  return list;
}

export function WarrantiesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');
  const initialSearch = searchParams.get('search') || '';

  const [activeTab, setActiveTab] = useState<'REVIEW' | 'REWORK' | 'REGISTRY'>(
    initialTab === 'REGISTRY' || initialTab === 'REWORK' || initialTab === 'REVIEW'
      ? initialTab
      : 'REVIEW',
  );
  const [searchTerm, setSearchTerm] = useState(initialSearch);

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && ['REVIEW', 'REWORK', 'REGISTRY'].includes(tab)) {
      setActiveTab(tab as 'REVIEW' | 'REWORK' | 'REGISTRY');
    }
    const q = searchParams.get('search');
    if (q !== null && q !== searchTerm) {
      setSearchTerm(q);
    }
  }, [searchParams]);
  const [warrantyFilter, setWarrantyFilter] = useState<
    'ALL' | 'VALID' | 'EXPIRING_SOON' | 'OUT_OF_WARRANTY' | 'NONE' | 'WITH_MATERIALS'
  >('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [selectedOrder, setSelectedOrder] = useState<OfficeRequestItem | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [warrantyDecisionOrder, setWarrantyDecisionOrder] = useState<OfficeRequestItem | null>(null);
  const [isDecisionOpen, setIsDecisionOpen] = useState(false);
  const [reworkOrder, setReworkOrder] = useState<OfficeRequestItem | null>(null);
  const [isReworkOpen, setIsReworkOpen] = useState(false);
  const [selectedWarrantyItem, setSelectedWarrantyItem] = useState<{
    order: OfficeRequestItem;
    warranty: EWarrantyInfo;
  } | null>(null);
  const [isWarrantySheetOpen, setIsWarrantySheetOpen] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const { data, isLoading, refetch, isRefetching } = useOfficeOrders({
    limit: 100,
  });

  const {
    data: warrantiesData,
    isLoading: isLoadingWarranties,
    refetch: refetchWarranties,
  } = useOfficeWarranties();

  const { data: servicesData } = useServicesQuery({ limit: 200 });

  const serviceWarrantyMaps = useMemo(() => {
    const byId = new Map<number, number>();
    const byName = new Map<string, number>();

    servicesData?.items?.forEach((svc) => {
      const days = svc.warranty_days;
      if (days && days > 0) {
        if (svc.service_id) {
          byId.set(Number(svc.service_id), days);
        }
        if (svc.service_name) {
          byName.set(svc.service_name.trim().toLowerCase(), days);
        }
      }
    });

    return { byId, byName };
  }, [servicesData?.items]);

  const warrantyMutation = useWarrantyDecision();
  const createReworkMutation = useCreateReworkOrder();

  const allItems = useMemo(() => data?.items || [], [data?.items]);

  // 1. Phân loại danh mục: Chỉ những đơn có trạng thái WARRANTY_PENDING mới có thể duyệt
  const reviewItems = useMemo(() => {
    return allItems.filter(
      (item) => item.request_status === 'WARRANTY_PENDING',
    );
  }, [allItems]);

  const reworkItems = useMemo(() => {
    return allItems.filter(
      (item) =>
        (item.request_type === 'WARRANTY' || item.request_source === 'REWORK') &&
        ['ASSIGNED', 'IN_PROGRESS', 'READY_FOR_ACCEPTANCE'].includes(item.request_status),
    );
  }, [allItems]);

  // Quản lý Sổ Thẻ Bảo Hành Điện Tử: Kết hợp Backend GET /office/warranties & dữ liệu đơn hàng
  const registryItems = useMemo(() => {
    const list: Array<{ order: OfficeRequestItem; warranty: EWarrantyInfo }> = [];
    const seenCodes = new Set<string>();

    // 1. Dữ liệu từ API chuyên dụng GET /office/warranties (nếu Backend trả về)
    const rawList = Array.isArray(warrantiesData)
      ? warrantiesData
      : Array.isArray((warrantiesData as Record<string, unknown>)?.items)
        ? ((warrantiesData as Record<string, unknown>).items as Record<string, unknown>[])
        : Array.isArray((warrantiesData as Record<string, unknown>)?.data)
          ? ((warrantiesData as Record<string, unknown>).data as Record<string, unknown>[])
          : [];

    for (const raw of rawList) {
      if (!raw) continue;
      const nestedW = ((raw.warranty || raw.original_warranty) as Record<string, unknown> | undefined) || raw;
      const reqId = Number(
        raw.request_id ||
        nestedW.request_id ||
        (raw.request as Record<string, unknown>)?.request_id ||
        0,
      );
      const reqCode = String(
        raw.request_code ||
        nestedW.request_code ||
        (raw.request as Record<string, unknown>)?.request_code ||
        (raw.warranty_code ? String(raw.warranty_code).replace(/^BH-/, '') : '') ||
        '',
      );
      const wCode = String(
        nestedW.warranty_code ||
        raw.warranty_code ||
        (reqCode ? (reqCode.startsWith('BH-') ? reqCode : `BH-${reqCode}`) : ''),
      );

      const orderMatch = allItems.find(
        (o) => (reqId && o.request_id === reqId) || (reqCode && o.request_code === reqCode),
      );

      const startsAt =
        (nestedW.starts_at as string) ||
        (raw.starts_at as string) ||
        (nestedW.warranty_start_date as string) ||
        (raw.warranty_start_date as string) ||
        orderMatch?.warranty_start_date ||
        orderMatch?.warranty?.starts_at ||
        orderMatch?.updated_at ||
        orderMatch?.created_at ||
        null;

      let expiresAt =
        (nestedW.expires_at as string) ||
        (raw.expires_at as string) ||
        (nestedW.warranty_end_date as string) ||
        (raw.warranty_end_date as string) ||
        orderMatch?.warranty_end_date ||
        orderMatch?.warranty?.expires_at ||
        null;

      let wDays = Number(nestedW.warranty_days || raw.warranty_days || raw.support_days || 0);
      if (!wDays && startsAt && expiresAt) {
        const diff = new Date(expiresAt).getTime() - new Date(startsAt).getTime();
        if (diff > 0) wDays = Math.round(diff / (1000 * 60 * 60 * 24));
      }
      if (!wDays && orderMatch) {
        const calc = calculateOrderWarranty(orderMatch, true, serviceWarrantyMaps);
        if (calc?.warranty_days) wDays = calc.warranty_days;
        if (!expiresAt && calc?.expires_at) expiresAt = calc.expires_at;
      }

      let remDays = (nestedW.remaining_days ?? raw.remaining_days) as number | undefined;
      if (remDays === undefined || remDays === null) {
        if (expiresAt) {
          remDays = Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
        } else {
          remDays = wDays;
        }
      }

      const synthOrder: OfficeRequestItem = orderMatch || {
        request_id: reqId || 0,
        request_code: reqCode || (wCode ? wCode.replace(/^BH-/, '') : 'REQ-UNKNOWN'),
        request_type: 'STANDARD',
        request_source: 'HOTLINE',
        request_status: 'COMPLETED',
        status_label: 'Hoàn thành',
        contact_name: String(
          raw.customer_name ||
          raw.contact_name ||
          (raw.customer as Record<string, unknown>)?.name ||
          (raw.request as Record<string, unknown>)?.contact_name ||
          'Khách hàng',
        ),
        contact_phone: String(
          raw.customer_phone ||
          raw.contact_phone ||
          (raw.customer as Record<string, unknown>)?.phone ||
          (raw.request as Record<string, unknown>)?.contact_phone ||
          '',
        ),
        preferred_time: startsAt || new Date().toISOString(),
        created_at: String(raw.created_at || startsAt || new Date().toISOString()),
        updated_at: String(raw.updated_at || startsAt || new Date().toISOString()),
        warranty_start_date: startsAt,
        warranty_end_date: expiresAt,
      };

      const wObj: EWarrantyInfo = {
        warranty_code: wCode,
        warranty_days: wDays,
        starts_at: startsAt,
        expires_at: expiresAt,
        remaining_days: remDays,
        status: (nestedW.status as any) || (raw.status as any) || (remDays > 0 ? 'VALID' : 'OUT_OF_WARRANTY'),
        terms:
          (nestedW.terms as string) ||
          (raw.terms as string) ||
          (wDays > 0 ? `Gói dịch vụ: ${wDays} ngày` : 'Bảo hành dịch vụ.'),
        phase_1: (nestedW.phase_1 || raw.phase_1 || orderMatch?.warranty?.phase_1) as any,
        phase_2: (nestedW.phase_2 || raw.phase_2 || orderMatch?.warranty?.phase_2) as any,
        current_phase: (nestedW.current_phase || raw.current_phase || orderMatch?.warranty?.current_phase) as string,
        allowed_action: (nestedW.allowed_action || raw.allowed_action || orderMatch?.warranty?.allowed_action) as string,
      };

      if (wCode) seenCodes.add(wCode.toLowerCase());
      if (reqId) seenCodes.add(`req-${reqId}`);
      if (reqCode) seenCodes.add(`code-${reqCode.toLowerCase()}`);
      list.push({ order: synthOrder, warranty: wObj });
    }

    // 2. Dữ liệu từ allItems (GET /office/requests/all)
    for (const item of allItems) {
      const reqKey = `req-${item.request_id}`;
      const codeKey = `code-${item.request_code.toLowerCase()}`;
      const itemCode = (item.warranty?.warranty_code || `BH-${item.request_code}`).toLowerCase();
      if (seenCodes.has(reqKey) || seenCodes.has(codeKey) || seenCodes.has(itemCode)) continue;

      // 2.1 Ưu tiên item.warranty từ Backend
      if (
        item.warranty &&
        item.warranty.status !== 'NO_WARRANTY' &&
        ((item.warranty.warranty_days || 0) > 0 || Boolean(item.warranty.expires_at) || Boolean(item.warranty_end_date))
      ) {
        seenCodes.add(itemCode);
        seenCodes.add(reqKey);
        seenCodes.add(codeKey);
        const startsAt = item.warranty.starts_at || item.warranty_start_date || item.updated_at;
        const expiresAt = item.warranty.expires_at || item.warranty_end_date || null;
        let wDays = item.warranty.warranty_days || 0;
        if (!wDays && startsAt && expiresAt) {
          const diff = new Date(expiresAt).getTime() - new Date(startsAt).getTime();
          if (diff > 0) wDays = Math.round(diff / (1000 * 60 * 60 * 24));
        }
        if (!wDays) {
          const calc = calculateOrderWarranty(item, true, serviceWarrantyMaps);
          if (calc?.warranty_days) wDays = calc.warranty_days;
        }
        let remDays = item.warranty.remaining_days;
        if (remDays === undefined || remDays === null) {
          if (expiresAt) {
            remDays = Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
          } else {
            remDays = wDays;
          }
        }
        list.push({
          order: item,
          warranty: {
            ...item.warranty,
            warranty_days: wDays,
            starts_at: startsAt,
            expires_at: expiresAt,
            remaining_days: remDays,
          },
        });
        continue;
      }

      // 2.1.b Trường hợp Backend trả về trường phẳng warranty_start_date / warranty_end_date
      if (item.warranty_start_date || item.warranty_end_date) {
        const calculatedW = calculateOrderWarranty(item, true, serviceWarrantyMaps);
        if (
          calculatedW &&
          calculatedW.status !== 'NO_WARRANTY' &&
          ((calculatedW.warranty_days || 0) > 0 || Boolean(calculatedW.expires_at))
        ) {
          seenCodes.add(itemCode);
          seenCodes.add(reqKey);
          seenCodes.add(codeKey);
          list.push({ order: item, warranty: calculatedW });
          continue;
        }
      }

      // 2.2 Ưu tiên original_warranty từ đơn bảo hành gốc
      if (
        item.original_warranty &&
        item.original_warranty.status !== 'NO_WARRANTY' &&
        ((item.original_warranty.warranty_days || 0) > 0 || Boolean(item.original_warranty.expires_at))
      ) {
        seenCodes.add(itemCode);
        seenCodes.add(reqKey);
        seenCodes.add(codeKey);
        list.push({ order: item, warranty: item.original_warranty });
        continue;
      }

      // 2.3 Kiểm tra bảo hành linh kiện kèm theo đơn
      const mats = getOrderMaterialWarranties(item);
      if (mats.length > 0) {
        const firstMat = mats[0];
        const matDays = (firstMat.warranty_months || 0) * 30 || firstMat.warranty_days || 90;
        const matCode = firstMat.serial_number ? `LK-${firstMat.serial_number}` : `BH-${item.request_code}`;
        seenCodes.add(matCode.toLowerCase());
        seenCodes.add(reqKey);
        seenCodes.add(codeKey);
        list.push({
          order: item,
          warranty: {
            warranty_code: matCode,
            warranty_days: matDays,
            starts_at: firstMat.starts_at || item.updated_at,
            expires_at: firstMat.expires_at || null,
            remaining_days: firstMat.remaining_days ?? matDays,
            status: (firstMat.status as any) || 'VALID',
            terms: `Bảo hành linh kiện: ${firstMat.material_name || firstMat.serial_number || 'Linh kiện thay thế'}`,
          },
        });
        continue;
      }

      // 2.4 Tính toán fallback nếu đơn đã COMPLETED và có dịch vụ sửa chữa có bảo hành
      if (item.request_status === 'COMPLETED' || item.status_label === 'Hoàn thành') {
        const calculatedW = calculateOrderWarranty(item, true, serviceWarrantyMaps);
        if (
          calculatedW &&
          calculatedW.status !== 'NO_WARRANTY' &&
          ((calculatedW.warranty_days || 0) > 0 || Boolean(calculatedW.expires_at))
        ) {
          seenCodes.add(itemCode);
          seenCodes.add(reqKey);
          seenCodes.add(codeKey);
          list.push({ order: item, warranty: calculatedW });
        }
      }
    }

    return list;
  }, [allItems, warrantiesData, serviceWarrantyMaps]);

  // 2. Lọc theo từ khóa tìm kiếm (hỗ trợ cả mã có tiền tố BH-, LK- và mã đơn REQ-)
  const filteredReviewItems = useMemo(() => {
    const rawQ = searchTerm.trim().toLowerCase();
    const cleanQ = rawQ.replace(/^bh-/, '').replace(/^kp-/, '').trim();
    if (!rawQ) return reviewItems;
    return reviewItems.filter(
      (item) =>
        item.request_code.toLowerCase().includes(rawQ) ||
        item.request_code.toLowerCase().includes(cleanQ) ||
        item.contact_name?.toLowerCase().includes(rawQ) ||
        item.contact_phone?.includes(cleanQ) ||
        item.problem_description?.toLowerCase().includes(rawQ),
    );
  }, [reviewItems, searchTerm]);

  const filteredReworkItems = useMemo(() => {
    const rawQ = searchTerm.trim().toLowerCase();
    const cleanQ = rawQ.replace(/^kp-/, '').replace(/^bh-/, '').trim();
    if (!rawQ) return reworkItems;
    return reworkItems.filter(
      (item) =>
        item.request_code.toLowerCase().includes(rawQ) ||
        item.request_code.toLowerCase().includes(cleanQ) ||
        item.contact_name?.toLowerCase().includes(rawQ) ||
        item.contact_phone?.includes(cleanQ) ||
        item.assigned_technician?.technician_name?.toLowerCase().includes(rawQ),
    );
  }, [reworkItems, searchTerm]);

  const filteredRegistryItems = useMemo(() => {
    const rawQ = searchTerm.trim().toLowerCase();
    const cleanQ = rawQ.replace(/^bh-/, '').replace(/^lk-/, '').trim();
    return registryItems.filter(({ order, warranty }) => {
      const orderMaterials = getOrderMaterialWarranties(order);

      if (warrantyFilter === 'WITH_MATERIALS') {
        if (orderMaterials.length === 0) return false;
      } else if (warrantyFilter !== 'ALL' && warranty?.status !== warrantyFilter) {
        return false;
      }

      if (!rawQ) return true;

      const matchWarrantyCode = Boolean(
        warranty?.warranty_code?.toLowerCase().includes(rawQ) ||
        warranty?.warranty_code?.toLowerCase().includes(cleanQ) ||
        `bh-${order.request_code.toLowerCase()}`.includes(rawQ),
      );
      const matchRequestCode =
        order.request_code.toLowerCase().includes(rawQ) ||
        order.request_code.toLowerCase().includes(cleanQ);
      const matchCustomer = Boolean(
        order.contact_name?.toLowerCase().includes(rawQ) ||
        order.contact_name?.toLowerCase().includes(cleanQ),
      );
      const matchPhone = Boolean(
        order.contact_phone?.includes(cleanQ) || order.contact_phone?.includes(rawQ),
      );
      const matchMaterial = Boolean(
        orderMaterials.some(
          (mw) =>
            mw.serial_number?.toLowerCase().includes(rawQ) ||
            mw.serial_number?.toLowerCase().includes(cleanQ) ||
            mw.material_name?.toLowerCase().includes(rawQ),
        ),
      );

      return (
        matchWarrantyCode ||
        matchRequestCode ||
        matchCustomer ||
        matchPhone ||
        matchMaterial
      );
    });
  }, [registryItems, searchTerm, warrantyFilter]);

  // Reset page and sync URL when switching tabs
  const handleTabChange = (tab: 'REVIEW' | 'REWORK' | 'REGISTRY') => {
    setActiveTab(tab);
    setCurrentPage(1);
    const newParams = new URLSearchParams(searchParams);
    newParams.set('tab', tab);
    setSearchParams(newParams, { replace: true });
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

  const handleExportRegistry = () => {
    if (filteredRegistryItems.length === 0) {
      toast.warning('Không có dữ liệu thẻ bảo hành để xuất.');
      return;
    }

    const headers = [
      'STT',
      'Mã Thẻ BH',
      'Mã Đơn Gốc',
      'Khách Hàng',
      'Số Điện Thoại',
      'Gói Bảo Hành (Ngày)',
      'Ngày Kích Hoạt',
      'Ngày Hết Hạn',
      'Số Ngày Còn Lại',
      'Trạng Thái',
      'Serial Linh Kiện Kèm Theo',
    ];

    const rows = filteredRegistryItems.map(({ order, warranty }, index) => {
      const orderMaterials = getOrderMaterialWarranties(order);
      const serials =
        orderMaterials.length > 0
          ? orderMaterials
              .map((mw) => `${mw.material_name || 'LK'}: ${mw.serial_number || 'N/A'}`)
              .join('; ')
          : 'Không có';

      const statusText =
        warranty.status === 'VALID'
          ? `Còn hạn (${warranty.remaining_days} ngày)`
          : warranty.status === 'EXPIRING_SOON'
            ? `Sắp hết hạn (${warranty.remaining_days} ngày)`
            : warranty.status === 'OUT_OF_WARRANTY'
              ? `Hết hạn (${Math.abs(warranty.remaining_days ?? 0)} ngày)`
              : warranty.status === 'NONE'
                ? 'Chờ nghiệm thu kích hoạt'
                : 'Không bảo hành';

      return [
        index + 1,
        `"${warranty.warranty_code || 'Chưa cấp mã'}"`,
        `"${order.request_code}"`,
        `"${order.contact_name || ''}"`,
        `"${order.contact_phone || ''}"`,
        warranty.warranty_days || 0,
        warranty.starts_at ? new Date(warranty.starts_at).toLocaleDateString('vi-VN') : '—',
        warranty.expires_at ? new Date(warranty.expires_at).toLocaleDateString('vi-VN') : '—',
        warranty.remaining_days ?? 0,
        `"${statusText}"`,
        `"${serials}"`,
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const today = new Date().toISOString().split('T')[0];
    link.setAttribute('href', url);
    link.setAttribute('download', `so-the-bao-hanh-dien-tu-${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success('Đã xuất thành công Sổ Thẻ bảo hành điện tử (CSV)!');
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
          <p className="text-[11px] text-muted-foreground">
            Tổng {registryItems.length} mã thẻ bảo hành
          </p>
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
              placeholder="Tìm mã BH (BH-...), serial linh kiện, mã đơn (REQ-..., KP-...), tên khách, SĐT..."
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
                  setWarrantyFilter(
                    v as
                      | 'ALL'
                      | 'VALID'
                      | 'EXPIRING_SOON'
                      | 'OUT_OF_WARRANTY'
                      | 'NONE'
                      | 'WITH_MATERIALS',
                  );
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
                  <SelectItem value="NONE" className="text-xs">⏳ Chờ nghiệm thu</SelectItem>
                  <SelectItem value="WITH_MATERIALS" className="text-xs">🔧 Có linh kiện bảo hành (Serial)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {/* Right actions: Export & Refresh */}
        <div className="flex items-center gap-2">
          {activeTab === 'REGISTRY' && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportRegistry}
              disabled={filteredRegistryItems.length === 0}
              className="h-9 text-xs gap-1.5"
              title="Xuất Sổ Thẻ bảo hành điện tử ra file CSV/Excel để lưu trữ và đối soát"
            >
              <Download className="size-3.5" />
              Xuất Sổ Thẻ (CSV)
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void refetch();
              void refetchWarranties();
            }}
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
        {isLoading || isLoadingWarranties ? (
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
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-border/60">
                  {paginatedRegistryItems.map(({ order, warranty }) => (
                    <TableRow
                      key={order.request_id}
                      className="hover:bg-muted/30 text-xs cursor-pointer transition-colors"
                      onClick={() => {
                        setSelectedWarrantyItem({ order, warranty });
                        setIsWarrantySheetOpen(true);
                      }}
                    >
                      <TableCell className="py-3 px-3">
                        {warranty.warranty_code ? (
                          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                            <span className="font-mono font-bold text-primary text-xs hover:underline">
                              {warranty.warranty_code}
                            </span>
                            <button
                              onClick={() => handleCopy(warranty.warranty_code!)}
                              className="text-muted-foreground hover:text-foreground inline-flex"
                              title="Sao chép mã thẻ bảo hành"
                            >
                              {copiedCode === warranty.warranty_code ? (
                                <Check className="size-3 text-emerald-500" />
                              ) : (
                                <Copy className="size-3" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <span className="text-muted-foreground italic text-xs">
                            {warranty.status === 'NONE'
                              ? 'Chưa cấp mã (Chờ nghiệm thu)'
                              : 'Chưa có mã'}
                          </span>
                        )}
                        <span className="text-[10px] text-muted-foreground block mt-0.5">
                          Gói dịch vụ: {warranty.warranty_days ? `${warranty.warranty_days} ngày` : 'Theo đơn'}
                        </span>
                        {/* Hiển thị danh sách Serial/Mã bảo hành linh kiện nếu có */}
                        {(() => {
                          const orderMaterials = getOrderMaterialWarranties(order);
                          if (orderMaterials.length === 0) return null;
                          return (
                            <div className="flex flex-wrap gap-1 mt-1" onClick={(e) => e.stopPropagation()}>
                              {orderMaterials.map((mw, idx) => (
                                <span
                                  key={mw.warranty_id || idx}
                                  className="inline-flex items-center gap-1 font-mono text-[10px] bg-muted/70 text-foreground px-1.5 py-0.5 rounded border border-border/70"
                                  title={`${mw.material_name || 'Linh kiện'}: SN ${mw.serial_number || 'N/A'}`}
                                >
                                  <Cpu className="size-2.5 text-blue-500 shrink-0" />
                                  <span className="font-semibold truncate max-w-[110px]">
                                    {mw.serial_number || 'SN: N/A'}
                                  </span>
                                  {mw.serial_number && (
                                    <button
                                      onClick={() => handleCopy(mw.serial_number!)}
                                      className="hover:text-foreground inline-flex ml-0.5 text-muted-foreground"
                                      title="Sao chép Serial"
                                    >
                                      {copiedCode === mw.serial_number ? (
                                        <Check className="size-2.5 text-emerald-500" />
                                      ) : (
                                        <Copy className="size-2.5" />
                                      )}
                                    </button>
                                  )}
                                </span>
                              ))}
                            </div>
                          );
                        })()}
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
                        {warranty.starts_at ? new Date(warranty.starts_at).toLocaleDateString('vi-VN') : '—'}
                      </TableCell>
                      <TableCell className="py-3 px-3 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                        {warranty.expires_at ? new Date(warranty.expires_at).toLocaleDateString('vi-VN') : '—'}
                      </TableCell>
                      <TableCell className="py-3 px-3 text-center">
                        {warranty.status === 'VALID' && (
                          <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30 text-[10px]">
                            Còn {warranty.remaining_days ?? (warranty.expires_at ? Math.max(0, Math.ceil((new Date(warranty.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24))) : 0)} ngày
                          </Badge>
                        )}
                        {warranty.status === 'EXPIRING_SOON' && (
                          <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/30 text-[10px]">
                            Sắp hết (Còn {warranty.remaining_days ?? 0} ngày)
                          </Badge>
                        )}
                        {(warranty.status === 'OUT_OF_WARRANTY' || (warranty.status as string) === 'EXPIRED') && (
                          <Badge className="bg-rose-500/10 text-rose-600 border-rose-500/30 text-[10px]">
                            Hết hạn ({warranty.remaining_days != null ? Math.abs(warranty.remaining_days) : 0} ngày)
                          </Badge>
                        )}
                        {warranty.status === 'NONE' && (
                          <Badge variant="outline" className="bg-muted text-muted-foreground border-border text-[10px]">
                            <Clock className="size-2.5 mr-1" />
                            Chờ nghiệm thu
                          </Badge>
                        )}
                        {!['VALID', 'EXPIRING_SOON', 'OUT_OF_WARRANTY', 'EXPIRED', 'NONE'].includes(warranty.status) && (
                          <Badge variant="outline" className="text-[10px]">
                            {warranty.status || 'Có hiệu lực'}
                          </Badge>
                        )}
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
        onOpenRework={(order) => {
          setSelectedOrder(null);
          setIsDetailOpen(false);
          setReworkOrder(order);
          setIsReworkOpen(true);
        }}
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

      <ReworkDialog
        open={isReworkOpen}
        onOpenChange={setIsReworkOpen}
        order={reworkOrder}
        isLoading={createReworkMutation.isPending}
        onConfirmRework={async (id, payload) => {
          await createReworkMutation.mutateAsync({ id, payload });
          void refetch();
        }}
      />

      {/* Warranty Detail Sheet cho Thẻ bảo hành điện tử */}
      <WarrantyDetailSheet
        open={isWarrantySheetOpen}
        onOpenChange={setIsWarrantySheetOpen}
        warrantyItem={selectedWarrantyItem}
        materialWarranties={
          selectedWarrantyItem?.order
            ? getOrderMaterialWarranties(selectedWarrantyItem.order)
            : []
        }
        onOpenOrderDetail={(order) => {
          setSelectedOrder(order);
          setIsDetailOpen(true);
        }}
      />
    </Container>
  );
}
