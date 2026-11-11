import { z } from 'zod';
import {
  DateTimeSchema,
  IdSchema,
  MoneySchema,
  PaginationSchema,
} from './common.schemas';

// --- Category List Item (GET /service-categories) ---
export const CategoryListItemSchema = z.object({
  category_id: IdSchema,
  category_name: z.string(),
  type_icon: z.string().nullable().optional().default(null), // mã icon app mobile, vd "may-lanh"
  icon: z.string().nullable().optional().default(null), // Lucide kebab-case, vd "air-vent"
  color_icon: z.string().nullable().optional().default(null), // "#rrggbb"
  is_active: z.boolean().optional().default(true),
  updated_at: DateTimeSchema.optional().nullable(),
});
export type CategoryListItem = z.infer<typeof CategoryListItemSchema>;

export const CategoryListSchema = z
  .object({
    items: z.array(CategoryListItemSchema).default([]),
    pagination: PaginationSchema.optional(),
  })
  .transform((data) => ({
    items: data.items,
    pagination: data.pagination ?? {
      page: 1,
      limit: data.items.length || 100,
      total: data.items.length,
      totalPages: 1,
    },
  }));
export type CategoryList = z.infer<typeof CategoryListSchema>;

// --- Category Service Item (trong GET /service-categories/:id) ---
export const CategoryServiceItemSchema = z.object({
  service_id: IdSchema,
  service_name: z.string(),
  base_price: MoneySchema,
  is_active: z.boolean(),
});
export type CategoryServiceItem = z.infer<typeof CategoryServiceItemSchema>;

// --- Category Detail ---
export const CategorySchema = CategoryListItemSchema.extend({
  description: z.string().nullable(),
  created_at: DateTimeSchema,
  services: z.array(CategoryServiceItemSchema).optional().default([]),
});
export type Category = z.infer<typeof CategorySchema>;

export const CategoryResultSchema = z.object({
  category: CategorySchema,
});

// --- Category Form Validation ---
export const CategoryFormSchema = z
  .object({
    category_name: z.string().trim().min(1, 'Bắt buộc').max(200),
    description: z.string().trim().max(5000).nullable(),
    type_icon: z
      .string()
      .trim()
      .max(50)
      .regex(/^([A-Za-z0-9][A-Za-z0-9_-]*)?$/, 'Chỉ chữ, số, "-", "_"')
      .nullable(),
    icon: z.string().trim().max(50).nullable(), // Lucide kebab-case; BE kiểm tra có trong bộ lucide
    color_icon: z
      .string()
      .trim()
      .regex(/^#[0-9A-Fa-f]{6}$/, 'Dạng #RRGGBB')
      .nullable(),
    is_active: z.boolean().default(true),
  })
  .strict();
export type CategoryFormValues = z.infer<typeof CategoryFormSchema>;

