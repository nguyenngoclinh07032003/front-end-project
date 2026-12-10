import { apiClient, hrmss } from '@/lib/axios.config';
import { fetchAllPages } from '@/lib/fetch-all-pages';
import { toBody } from '@/lib/media';
import {
  AdminServiceDetail,
  AdminServiceDetailSchema,
  AdminServiceList,
  AdminServiceListSchema,
  ImportResult,
  ImportResultSchema,
  ServiceFormValues,
  ServiceImagesSchema,
  ServiceProcedure,
  ServiceProcedureSchema,
  ServiceWriteResultSchema,
  UpdateServiceProcedurePayload,
  UpdateServiceProcedurePayloadSchema,
} from '@/schemas/service.schemas';
import {
  Category,
  CategoryFormValues,
  CategoryList,
  CategoryListSchema,
  CategoryResultSchema,
} from '@/schemas/service-category.schemas';

export interface ServiceListFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  category_id?: string;
  is_active?: boolean;
}

export interface CategoryListFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  is_active?: boolean;
}

export interface ServiceSavePayload {
  id?: string | number;
  values?: Partial<ServiceFormValues>;
  files?: File[];
}

export interface CategorySavePayload {
  id?: string | number;
  values: CategoryFormValues;
}

/** Tải file Excel danh sách dịch vụ (nhị phân Blob) */
export async function downloadServicesExcel(): Promise<void> {
  try {
    const res = await apiClient.get<Blob>('/services/export', {
      responseType: 'blob',
    });
    const header =
      res.headers['content-disposition'] || res.headers['Content-Disposition'] || '';
    const match = /filename="?([^";]+)"?/.exec(header);
    const fileName = match?.[1] || 'services.xlsx';

    const url = URL.createObjectURL(res.data);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error: any) {
    if (error?.response?.data instanceof Blob) {
      try {
        const text = await error.response.data.text();
        error.response.data = JSON.parse(text);
      } catch {
        // keep original blob
      }
    }
    throw error;
  }
}

export const servicesApi = {
  /**
   * Danh sách dịch vụ quản trị (GET /services có quyền service.manage)
   */
  adminList: async (
    params: ServiceListFilterParams = {},
    signal?: AbortSignal,
  ): Promise<AdminServiceList> => {
    const raw = await hrmss.get<unknown>('/services', {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        search: params.search?.trim() || undefined,
        category_id: params.category_id || undefined,
        is_active: params.is_active,
      },
      signal,
    });
    return AdminServiceListSchema.parse(raw);
  },

  /**
   * Toàn bộ dịch vụ (GET /services, duyệt mọi trang 100 dòng) cho dropdown / bảng tra cứu.
   */
  allServices: async (
    params: Omit<ServiceListFilterParams, 'page' | 'limit'> = {},
    signal?: AbortSignal,
  ): Promise<AdminServiceList> => {
    const items = await fetchAllPages(
      async (page, limit) => {
        const result = await servicesApi.adminList({ ...params, page, limit }, signal);
        return { items: result.items, totalPages: result.pagination.totalPages };
      },
      { signal },
    );
    // items đã được parse ở adminList; không parse lại.
    return {
      items,
      pagination: { page: 1, limit: items.length || 1, total: items.length, totalPages: 1 },
    };
  },

  /**
   * Chi tiết dịch vụ quản trị (GET /services/:id)
   */
  detail: async (
    id: string | number,
    signal?: AbortSignal,
  ): Promise<AdminServiceDetail> => {
    const raw = await hrmss.get<unknown>(`/services/${id}`, { signal });
    return AdminServiceDetailSchema.parse(raw).service;
  },

  /**
   * Xem quy trình thực hiện chuẩn của dịch vụ cho quản trị (GET /services/:id/procedure)
   * Quyền service.read / service.manage — đọc được cả dịch vụ đang ẩn & danh mục đã tắt.
   */
  procedure: async (
    id: string | number,
    signal?: AbortSignal,
  ): Promise<ServiceProcedure> => {
    const raw = await hrmss.get<unknown>(`/services/${id}/procedure`, {
      signal,
    });
    return ServiceProcedureSchema.parse(raw);
  },

  /**
   * Tạo / Sửa dịch vụ trong 1 request (JSON hoặc multipart nếu có files)
   */
  save: async ({ id, values, files = [] }: ServiceSavePayload) => {
    const body = toBody(values, files, 'files');
    const raw = id
      ? await hrmss.patch<unknown>(`/services/${id}`, body)
      : await hrmss.post<unknown>('/services', body);
    return ServiceWriteResultSchema.parse(raw).service;
  },

  /**
   * Bật / Tắt dịch vụ (PATCH /services/:id/status)
   */
  status: async (id: string | number, is_active: boolean) => {
    const raw = await hrmss.patch<unknown>(`/services/${id}/status`, {
      is_active,
    });
    return ServiceWriteResultSchema.parse(raw).service;
  },

  /**
   * Cập nhật toàn bộ quy trình (checklist) của dịch vụ (PUT /services/:id/procedure)
   */
  updateProcedure: async (
    id: string | number,
    payload: UpdateServiceProcedurePayload,
  ): Promise<ServiceProcedure> => {
    const validated = UpdateServiceProcedurePayloadSchema.parse(payload);
    const raw = await hrmss.put<unknown>(`/services/${id}/procedure`, validated);
    return ServiceProcedureSchema.parse(raw);
  },

  /**
   * Tải ảnh mới lên gallery của dịch vụ (POST /services/:id/images)
   */
  uploadImages: async (serviceId: string | number, files: File[]) => {
    const body = toBody(undefined, files, 'files');
    const raw = await hrmss.post<unknown>(`/services/${serviceId}/images`, body);
    return ServiceImagesSchema.parse(raw).images;
  },

  /**
   * Đặt ảnh đại diện (PATCH /services/:id/images/:imageId)
   */
  setPrimaryImage: async (
    serviceId: string | number,
    imageId: string | number,
  ) => {
    const raw = await hrmss.patch<unknown>(
      `/services/${serviceId}/images/${imageId}`,
      { is_primary: true },
    );
    return ServiceImagesSchema.parse(raw).images;
  },

  /**
   * Đổi thứ tự hiển thị ảnh (PATCH /services/:id/images/:imageId)
   */
  reorderImage: async (
    serviceId: string | number,
    imageId: string | number,
    sort_order: number,
  ) => {
    const raw = await hrmss.patch<unknown>(
      `/services/${serviceId}/images/${imageId}`,
      { sort_order },
    );
    return ServiceImagesSchema.parse(raw).images;
  },

  /**
   * Xóa ảnh khỏi gallery (DELETE /services/:id/images/:imageId)
   */
  removeImage: async (serviceId: string | number, imageId: string | number) => {
    const raw = await hrmss.delete<unknown>(
      `/services/${serviceId}/images/${imageId}`,
    );
    return ServiceImagesSchema.parse(raw).images;
  },

  /**
   * Nhập dịch vụ từ file Excel (POST /services/import)
   */
  importExcel: async (file: File): Promise<ImportResult> => {
    const form = new FormData();
    form.append('file', file);
    const raw = await hrmss.post<unknown>('/services/import', form);
    return ImportResultSchema.parse(raw);
  },

  /**
   * Danh sách loại dịch vụ (GET /service-categories)
   */
  categories: async (
    params: CategoryListFilterParams = {},
    signal?: AbortSignal,
  ): Promise<CategoryList> => {
    const raw = await hrmss.get<unknown>('/service-categories', {
      params: {
        page: params.page ?? 1,
        limit: params.limit ?? 20,
        search: params.search?.trim() || undefined,
        is_active: params.is_active,
      },
      signal,
    });
    return CategoryListSchema.parse(raw);
  },

  /**
   * Lấy toàn bộ danh mục hoạt động cho dropdown (GET /service-categories, duyệt mọi trang 100 dòng)
   */
  activeCategoryOptions: async (signal?: AbortSignal) =>
    fetchAllPages(
      async (page, limit) => {
        const raw = await hrmss.get<unknown>('/service-categories', {
          params: { page, limit, is_active: true },
          signal,
        });
        const parsed = CategoryListSchema.parse(raw);
        return { items: parsed.items, totalPages: parsed.pagination.totalPages };
      },
      { signal },
    ),

  /**
   * Chi tiết loại dịch vụ (GET /service-categories/:id)
   */
  categoryDetail: async (
    id: string | number,
    signal?: AbortSignal,
  ): Promise<Category> => {
    const raw = await hrmss.get<unknown>(`/service-categories/${id}`, {
      signal,
    });
    return CategoryResultSchema.parse(raw).category;
  },

  /**
   * Tạo / Sửa loại dịch vụ (POST /service-categories hoặc PATCH /service-categories/:id)
   */
  saveCategory: async ({ id, values }: CategorySavePayload): Promise<Category> => {
    const raw = id
      ? await hrmss.patch<unknown>(`/service-categories/${id}`, values)
      : await hrmss.post<unknown>('/service-categories', values);
    return CategoryResultSchema.parse(raw).category;
  },

  /**
   * Bật / Tắt loại dịch vụ (PATCH /service-categories/:id/status)
   */
  categoryStatus: async (id: string | number, is_active: boolean) => {
    const raw = await hrmss.patch<unknown>(
      `/service-categories/${id}/status`,
      { is_active },
    );
    return CategoryResultSchema.parse(raw).category;
  },
};
