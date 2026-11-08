import { z } from 'zod';

export const serviceSchema = z.object({
  service_id: z.union([
    z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    z.string().regex(/^[1-9]\d*$/),
  ]),
  category_id: z.union([
    z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    z.string().regex(/^[1-9]\d*$/),
  ]),
  service_name: z.string(),
  description: z.string().nullable().optional().default(null),
  base_price: z
    .string()
    .refine(
      (value) =>
        value.trim() !== '' &&
        Number.isFinite(Number(value)) &&
        Number(value) >= 0,
      'Giá dịch vụ không hợp lệ',
    ),
  is_active: z.boolean().optional(),
  category_name: z.string(),
  category_is_active: z.boolean().optional(),
  category_description: z.string().nullable().optional().default(null),
});

const catalogSchema = z.object({
  data: z.object({ items: z.array(serviceSchema) }),
});
export type ServiceItem = z.infer<typeof serviceSchema>;

export function parseServiceCatalog(response: unknown): ServiceItem[] {
  const parsed = catalogSchema.safeParse(response);
  if (!parsed.success)
    throw new Error('Dữ liệu danh mục dịch vụ không đúng định dạng.');
  // The public catalog only includes active services in active categories.
  // Its compact response omits these flags; retain explicit flags if provided.
  return parsed.data.data.items.map((item) => ({
    ...item,
    is_active: item.is_active ?? true,
    category_is_active: item.category_is_active ?? true,
  }));
}

export const categorySchema = z.object({
  category_id: serviceSchema.shape.category_id,
  category_name: z.string(),
  type_icon: z.string().nullable().optional().default(null),
  icon: z.string().nullable().optional().default(null),
  color_icon: z.string().nullable().optional().default(null),
  description: z.string().nullable().optional().default(null),
  is_active: z.boolean(),
});
export type ServiceCategory = z.infer<typeof categorySchema>;
const adminServiceSchema = z
  .object({
    service_id: serviceSchema.shape.service_id,
    service_name: z.string(),
    description: z.string().nullable().optional().default(null),
    base_price: serviceSchema.shape.base_price,
    is_active: z.boolean(),
    category: categorySchema,
  })
  .transform(({ category, ...service }) => ({
    ...service,
    category_id: category.category_id,
    category_name: category.category_name,
    category_is_active: category.is_active,
    category_description: category.description,
  }));
export const paginationSchema = z.object({
  page: z.number().int().positive(),
  limit: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
});
export const adminServicesSchema = z.object({
  data: z.object({
    items: z.array(adminServiceSchema),
    pagination: paginationSchema,
  }),
});
export const categoriesSchema = z.object({
  data: z.object({
    items: z.array(categorySchema),
    pagination: paginationSchema,
  }),
});
export const serviceDetailSchema = z.object({
  data: z.object({ service: adminServiceSchema }),
});
export const categoryDetailSchema = z.object({
  data: z.object({ category: categorySchema }),
});
