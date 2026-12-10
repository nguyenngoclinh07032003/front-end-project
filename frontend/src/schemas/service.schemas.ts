import { z } from 'zod';
import {
  DateTimeSchema,
  IdSchema,
  MoneySchema,
  PaginationSchema,
} from './common.schemas';

// --- Service Images ---
export const ServiceImageSchema = z.object({
  image_id: IdSchema,
  image_url: z.string(), // tương đối, ghép bằng mediaUrl()
  is_primary: z.boolean(),
  sort_order: z.number().int(),
  width: z.number().int().nullable(),
  height: z.number().int().nullable(),
});
export type ServiceImage = z.infer<typeof ServiceImageSchema>;

export const ServiceImagesSchema = z.object({
  images: z.array(ServiceImageSchema),
});

export const CategoryRefSchema = z.object({
  category_id: IdSchema,
  category_name: z.string(),
  is_active: z.boolean().default(true),
});
export type CategoryRef = z.infer<typeof CategoryRefSchema>;

// --- Admin Service List (GET /services - hỗ trợ cả bản quản trị lẫn bản danh mục công khai) ---
export const AdminServiceListItemSchema = z
  .object({
    service_id: IdSchema,
    service_name: z.string(),
    base_price: MoneySchema,
    is_active: z.boolean().optional().default(true),
    category: CategoryRefSchema.optional(),
    category_id: IdSchema.optional(),
    category_name: z.string().optional(),
    category_is_active: z.boolean().optional(),
    warranty_days: z.number().int().min(1).max(3650).nullable().optional(),
    updated_at: DateTimeSchema.optional().nullable(),
  })
  .transform((item) => ({
    service_id: item.service_id,
    service_name: item.service_name,
    base_price: item.base_price,
    is_active: item.is_active ?? true,
    category: item.category ?? {
      category_id: item.category_id ?? 0,
      category_name: item.category_name ?? 'Chưa phân loại',
      is_active: item.category_is_active ?? true,
    },
    warranty_days: item.warranty_days ?? null,
    updated_at: item.updated_at ?? new Date().toISOString(),
  }));
export type AdminServiceListItem = z.infer<typeof AdminServiceListItemSchema>;

export const AdminServiceListSchema = z
  .object({
    items: z.array(AdminServiceListItemSchema).default([]),
    pagination: PaginationSchema.optional(),
  })
  .transform((data) => ({
    items: data.items,
    pagination: data.pagination ?? {
      page: 1,
      limit: data.items.length || 20,
      total: data.items.length,
      totalPages: 1,
    },
  }));
export type AdminServiceList = z.infer<typeof AdminServiceListSchema>;

// --- Admin Service Detail (GET /services/:id) ---
export const AdminServiceSchema = z.object({
  service_id: IdSchema,
  category_id: IdSchema.optional(),
  service_name: z.string(),
  description: z.string().nullable().optional().default(null),
  base_price: MoneySchema,
  is_active: z.boolean().optional().default(true),
  category: CategoryRefSchema.nullable().optional(),
  warranty_days: z.number().int().min(1).max(3650).nullable().optional(),
  created_at: DateTimeSchema.optional().nullable(),
  updated_at: DateTimeSchema.optional().nullable(),
});
export type AdminService = z.infer<typeof AdminServiceSchema>;

export const AdminServiceDetailSchema = z.object({
  service: AdminServiceSchema.extend({
    images: z.array(ServiceImageSchema).default([]),
    booking_count: z.number().int().default(0),
    rating: z
      .object({
        average: z.number().nullable().default(null),
        count: z.number().int().default(0),
      })
      .default({ average: null, count: 0 }),
  }),
});
export type AdminServiceDetail = z.infer<
  typeof AdminServiceDetailSchema
>['service'];

// --- Service Write Result (POST/PATCH /services) ---
export const ServiceWriteResultSchema = z.object({
  service: AdminServiceSchema.extend({
    images: z.array(ServiceImageSchema).optional(),
  }),
});

// --- Service Form Validation ---
export const ServiceFormSchema = z
  .object({
    category_id: z.string().min(1, 'Chọn danh mục'),
    service_name: z.string().trim().min(1, 'Bắt buộc').max(200),
    description: z.string().trim().max(5000).nullable(), // rỗng -> BE lưu null
    base_price: z
      .string()
      .trim()
      .regex(
        /^\d{1,13}(\.\d{1,2})?$/,
        'Số ≥ 0, tối đa 13 chữ số nguyên và 2 chữ số thập phân',
      ),
    is_active: z.boolean().default(true),
    warranty_days: z.number().int().min(1).max(3650).nullable().optional(),
  })
  .strict();
export type ServiceFormValues = z.infer<typeof ServiceFormSchema>;

// --- Service Procedure (GET /customer/services/:id/procedure) ---
export const ProcedureMeasureSchema = z.object({
  key: z.string(),
  label: z.string(),
  unit: z.string().optional(),
});
export type ProcedureMeasure = z.infer<typeof ProcedureMeasureSchema>;

export const ProcedureStepSchema = z.object({
  step_no: z.number().int(),
  title: z.string(),
  items: z.array(z.string()).default([]),
  measures: z.array(ProcedureMeasureSchema).default([]),
  require_photo: z.boolean().default(false),
  is_required: z.boolean().default(false),
});
export type ProcedureStep = z.infer<typeof ProcedureStepSchema>;

export const ServiceProcedureSchema = z.object({
  service_id: IdSchema,
  steps: z.array(ProcedureStepSchema).default([]),
});
export type ServiceProcedure = z.infer<typeof ServiceProcedureSchema>;

// --- Update Service Procedure Payload (PUT /services/:id/procedure) ---
export const UpdateProcedureStepSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, 'Tiêu đề bước không được để trống')
      .max(200, 'Tiêu đề bước tối đa 200 ký tự'),
    items: z
      .array(
        z
          .string()
          .trim()
          .min(1, 'Mục con không được để trống')
          .max(200, 'Mục con tối đa 200 ký tự'),
      )
      .max(30, 'Mỗi bước tối đa 30 mục con')
      .default([]),
    require_photo: z.boolean().default(false),
    is_required: z.boolean().default(true),
  })
  .strict();

export const UpdateServiceProcedurePayloadSchema = z
  .object({
    steps: z
      .array(UpdateProcedureStepSchema)
      .max(30, 'Quy trình tối đa 30 bước'),
  })
  .strict();

export type UpdateProcedureStepInput = z.infer<
  typeof UpdateProcedureStepSchema
>;
export type UpdateServiceProcedurePayload = z.infer<
  typeof UpdateServiceProcedurePayloadSchema
>;

// --- Import Excel Result ---
export const ImportResultSchema = z.object({
  created: z.number().int(),
  updated: z.number().int(),
  images: z.number().int(),
});
export type ImportResult = z.infer<typeof ImportResultSchema>;

