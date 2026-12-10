import type {
  AdminServiceDetail,
  ServiceImage,
  UpdateServiceProcedurePayload,
} from '@/schemas/service.schemas';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { fetchAllPages } from '@/lib/fetch-all-pages';
import {
  servicesApi,
  type CategoryListFilterParams,
  type CategorySavePayload,
  type ServiceListFilterParams,
  type ServiceSavePayload,
} from './services.api';

/**
 * Danh sách dịch vụ quản trị (GET /services có quyền service.manage)
 */
export function useServicesQuery(
  params: ServiceListFilterParams = {},
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.services.list(params),
    queryFn: async ({ signal }) => servicesApi.adminList(params, signal),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    enabled,
    retry: false,
    meta: { handleErrorLocally: true },
  });
}

/**
 * Tương thích ngược với useServices cũ
 */
export function useServices(
  managementAllowed = true,
  page = 1,
  filters: { search?: string; category_id?: string } = {},
  pageSize = 10,
) {
  const params: ServiceListFilterParams = {
    page,
    limit: pageSize,
    search: filters.search?.trim() || undefined,
    category_id:
      filters.category_id === 'all' ? undefined : filters.category_id,
  };

  return useQuery({
    queryKey: queryKeys.services.list(params),
    queryFn: async ({ signal }) => {
      const result = await servicesApi.adminList(params, signal);
      return result;
    },
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    refetchInterval: managementAllowed ? false : 15_000,
    refetchOnWindowFocus: managementAllowed ? true : 'always',
    retry: false,
    enabled: managementAllowed,
    meta: { handleErrorLocally: true },
  });
}

/**
 * Chi tiết dịch vụ (GET /services/:id)
 */
export function useServiceDetailQuery(
  id: string | number | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.services.detail(String(id)),
    queryFn: ({ signal }) => servicesApi.detail(id!, signal),
    enabled: enabled && id !== undefined && id !== '',
    staleTime: 60_000,
    retry: false,
    meta: { handleErrorLocally: true },
  });
}

/**
 * Xem quy trình thực hiện chuẩn của dịch vụ (GET /customer/services/:id/procedure)
 */
export function useServiceProcedureQuery(
  id: string | number | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: ['service-procedure', String(id)],
    queryFn: ({ signal }) => servicesApi.procedure(id!, signal),
    enabled: enabled && id !== undefined && id !== '',
    staleTime: 60_000,
    retry: false,
    meta: { handleErrorLocally: true },
  });
}

/** All categories for internal filtering, including inactive categories. */
export function useServiceCategoryOptionsQuery(enabled = true) {
  return useQuery({
    queryKey: [
      ...queryKeys.serviceCategories.options(),
      { includeInactive: true },
    ],
    queryFn: async ({ signal }) => {
      const items = [];
      for (let page = 1; ; page++) {
        const result = await servicesApi.categories(
          { page, limit: 100 },
          signal,
        );
        items.push(...result.items);
        if (page >= result.pagination.totalPages) return items;
      }
    },
    enabled,
    staleTime: 60_000,
    retry: false,
    meta: { handleErrorLocally: true },
  });
}

/**
 * Toàn bộ dịch vụ (mọi trang) cho dropdown / tra cứu bảo hành — không bị cắt ở 100 dòng.
 */
export function useAllServicesQuery(
  params: Omit<ServiceListFilterParams, 'page' | 'limit'> = {},
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.services.list({ ...params, scope: 'all-pages' }),
    queryFn: async ({ signal }) => servicesApi.allServices(params, signal),
    staleTime: 60_000,
    enabled,
    retry: false,
    meta: { handleErrorLocally: true },
  });
}

/**
 * Danh sách toàn bộ danh mục hoạt động cho dropdown (GET /service-categories?limit=100)
 */
export function useActiveCategoriesQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.serviceCategories.options({ is_active: true }),
    queryFn: ({ signal }) => servicesApi.activeCategoryOptions(signal),
    enabled,
    staleTime: 60_000,
    retry: false,
    meta: { handleErrorLocally: true },
  });
}

/**
 * Danh sách loại dịch vụ có phân trang (GET /service-categories)
 */
export function useServiceCategoriesQuery(
  params: CategoryListFilterParams = {},
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.serviceCategories.list(params),
    queryFn: ({ signal }) => servicesApi.categories(params, signal),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
    enabled,
    retry: false,
    meta: { handleErrorLocally: true },
  });
}

/**
 * Tương thích ngược: lấy danh mục cho dropdown hoặc tab
 */
export function useServiceCategories(enabled = true) {
  return useQuery({
    queryKey: queryKeys.serviceCategories.list({ scope: 'all-pages' }),
    // Duyệt mọi trang (backend giới hạn 100 dòng/trang)
    queryFn: ({ signal }) =>
      fetchAllPages(
        async (page, limit) => {
          const result = await servicesApi.categories({ page, limit }, signal);
          return { items: result.items, totalPages: result.pagination.totalPages };
        },
        { signal },
      ),
    enabled,
    staleTime: 60_000,
    retry: false,
    meta: { handleErrorLocally: true },
  });
}

/**
 * Lưu dịch vụ (Tạo hoặc sửa, hỗ trợ JSON hoặc multipart kèm ảnh)
 */
export function useSaveServiceMutation() {
  const qc = useQueryClient();
  return useMutation({
    meta: { handleErrorLocally: true },
    mutationFn: async (payload: ServiceSavePayload) => {
      return servicesApi.save(payload);
    },
    onSuccess: async (service) => {
      if (service.images) {
        qc.setQueryData(queryKeys.services.images(String(service.service_id)), {
          images: service.images,
        });
      }
      await qc.invalidateQueries({ queryKey: queryKeys.services.all });
    },
  });
}

/**
 * Cập nhật trạng thái dịch vụ (Bật / Ngừng cung cấp)
 */
export function useServiceStatusMutation() {
  const qc = useQueryClient();
  return useMutation({
    meta: { handleErrorLocally: true },
    mutationFn: async ({
      id,
      is_active,
    }: {
      id: string | number;
      is_active: boolean;
    }) => {
      return servicesApi.status(id, is_active);
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.services.all });
    },
  });
}

/**
 * Quản lý gallery ảnh dịch vụ (Upload, Đặt đại diện, Đổi thứ tự, Xóa)
 */
export function useServiceImageMutation(serviceId: string | number) {
  const qc = useQueryClient();
  const detailKey = queryKeys.services.detail(String(serviceId));

  const writeImages = (images: ServiceImage[]) => {
    qc.setQueryData<AdminServiceDetail | undefined>(detailKey, (old) => {
      if (!old) return old;
      return { ...old, images };
    });
    qc.setQueryData(queryKeys.services.images(String(serviceId)), { images });
    qc.invalidateQueries({ queryKey: queryKeys.services.all });
  };

  return {
    upload: useMutation({
      meta: { handleErrorLocally: true },
      mutationFn: (files: File[]) => servicesApi.uploadImages(serviceId, files),
      onSuccess: writeImages,
    }),
    setPrimary: useMutation({
      meta: { handleErrorLocally: true },
      mutationFn: (imageId: string | number) =>
        servicesApi.setPrimaryImage(serviceId, imageId),
      onSuccess: writeImages,
    }),
    reorder: useMutation({
      meta: { handleErrorLocally: true },
      mutationFn: ({
        imageId,
        sort_order,
      }: {
        imageId: string | number;
        sort_order: number;
      }) => servicesApi.reorderImage(serviceId, imageId, sort_order),
      onSuccess: writeImages,
    }),
    remove: useMutation({
      meta: { handleErrorLocally: true },
      mutationFn: (imageId: string | number) =>
        servicesApi.removeImage(serviceId, imageId),
      onSuccess: writeImages,
    }),
  };
}

/**
 * Lưu loại dịch vụ (Tạo hoặc sửa)
 */
export function useSaveCategoryMutation() {
  const qc = useQueryClient();
  return useMutation({
    meta: { handleErrorLocally: true },
    mutationFn: (payload: CategorySavePayload) =>
      servicesApi.saveCategory(payload),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.serviceCategories.all }),
        qc.invalidateQueries({ queryKey: queryKeys.services.all }),
      ]);
    },
  });
}

/**
 * Cập nhật trạng thái loại dịch vụ
 */
export function useCategoryStatusMutation() {
  const qc = useQueryClient();
  return useMutation({
    meta: { handleErrorLocally: true },
    mutationFn: ({
      id,
      is_active,
    }: {
      id: string | number;
      is_active: boolean;
    }) => servicesApi.categoryStatus(id, is_active),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.serviceCategories.all }),
        qc.invalidateQueries({ queryKey: queryKeys.services.all }),
      ]);
    },
  });
}

/**
 * Cập nhật quy trình (checklist) cho dịch vụ (PUT /services/:id/procedure)
 */
export function useUpdateServiceProcedureMutation(serviceId: string | number) {
  const qc = useQueryClient();
  const procKey = ['service-procedure', String(serviceId)];
  return useMutation({
    meta: { handleErrorLocally: true },
    mutationFn: (payload: UpdateServiceProcedurePayload) =>
      servicesApi.updateProcedure(serviceId, payload),
    onSuccess: (data) => {
      // Giữ trực tiếp dữ liệu từ kết quả PUT (quan trọng cho dịch vụ đang ẩn nơi GET trả 404)
      qc.setQueryData(procKey, data);
    },
  });
}

/**
 * Nhập dịch vụ từ file Excel
 */
export function useImportServicesMutation() {
  const qc = useQueryClient();
  return useMutation({
    meta: { handleErrorLocally: true },
    mutationFn: (file: File) => servicesApi.importExcel(file),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: queryKeys.services.all });
    },
  });
}
