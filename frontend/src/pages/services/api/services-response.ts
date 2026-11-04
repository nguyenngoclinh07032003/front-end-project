import { z } from 'zod';


const serviceSchema = z.object({
  service_id: z.number().int().positive(),
  category_id: z.number().int().positive(),
  service_name: z.string(),
  description: z.string().nullable(),
  base_price: z
    .string()
    .refine(
      (value) =>
        value.trim() !== '' &&
        Number.isFinite(Number(value)) &&
        Number(value) >= 0,
      'Giá dịch vụ không hợp lệ',
    ),
  is_active: z.boolean(),
  category_name: z.string(),
  category_description: z.string().nullable(),
});

const catalogSchema = z.object({
  data: z.object({ items: z.array(serviceSchema) }),
});
export type ServiceItem = z.infer<typeof serviceSchema>;

export function parseServiceCatalog(response: unknown): ServiceItem[] {
  const parsed = catalogSchema.safeParse(response);
  if (!parsed.success)
    throw new Error('Dữ liệu danh mục dịch vụ không đúng định dạng.');
  return parsed.data.data.items;
}

