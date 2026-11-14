import type { AxiosRequestConfig } from 'axios';
import { z } from 'zod';

const SpecialtyIdSchema = z
  .union([
    z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    z.string().regex(/^[1-9]\d*$/),
  ])
  .transform(String);
export const TechnicianSpecialtySchema = z.object({
  category_id: SpecialtyIdSchema,
  category_name: z.string().optional(),
});
const ListSchema = z.array(TechnicianSpecialtySchema);
const DataSchema = z.union([
  ListSchema,
  z.object({ specialties: ListSchema }).transform((value) => value.specialties),
]);
const ResponseSchema = z.union([
  z.object({ data: DataSchema }).transform((value) => value.data),
  DataSchema,
]);
export type TechnicianSpecialtyItem = z.infer<typeof TechnicianSpecialtySchema>;

/** Empty is valid; malformed/forbidden/network responses never become empty success. */
export function parseTechnicianSpecialties(
  raw: unknown,
): TechnicianSpecialtyItem[] {
  return ResponseSchema.parse(raw);
}

export async function fetchTechnicianSpecialties(
  get: <T>(url: string, config?: AxiosRequestConfig) => Promise<T>,
  userId: number | string,
  signal?: AbortSignal,
): Promise<TechnicianSpecialtyItem[]> {
  const id = SpecialtyIdSchema.parse(userId);
  return parseTechnicianSpecialties(
    await get<unknown>(`/admin/technicians/${id}/specialties`, { signal }),
  );
}
