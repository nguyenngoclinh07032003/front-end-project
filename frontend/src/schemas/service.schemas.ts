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
  is_active: z.boolean(),
});
export type CategoryRef = z.infer<typeof CategoryRefSchema>;

// --- Admin Service List (GET /services - có quyền service.manage) ---
export const AdminServiceListItemSchema = z.object({
  service_id: IdSchema,
  service_name: z.string(),
  base_price: MoneySchema,
  is_active: z.boolean(),
  category: CategoryRefSchema,
  updated_at: DateTimeSchema,
});
export type AdminServiceListItem = z.infer<typeof AdminServiceListItemSchema>;

export const AdminServiceListSchema = z.object({
  items: z.array(AdminServiceListItemSchema),
  pagination: PaginationSchema,
});
export type AdminServiceList = z.infer<typeof AdminServiceListSchema>;

// --- Admin Service Detail (GET /services/:id) ---
export const AdminServiceSchema = z.object({
  service_id: IdSchema,
  category_id: IdSchema,
  service_name: z.string(),
  description: z.string().nullable(),
  base_price: MoneySchema,
  is_active: z.boolean(),
  category: CategoryRefSchema.nullable(),
  created_at: DateTimeSchema,
  updated_at: DateTimeSchema,
});
export type AdminService = z.infer<typeof AdminServiceSchema>;

export const AdminServiceDetailSchema = z.object({
  service: AdminServiceSchema.extend({
    images: z.array(ServiceImageSchema),
    booking_count: z.number().int(),
    rating: z.object({
      average: z.number().nullable(),
      count: z.number().int(),
    }),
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
  })
  .strict();
export type ServiceFormValues = z.infer<typeof ServiceFormSchema>;

// --- Import Excel Result ---
export const ImportResultSchema = z.object({
  created: z.number().int(),
  updated: z.number().int(),
  images: z.number().int(),
});
export type ImportResult = z.infer<typeof ImportResultSchema>;

