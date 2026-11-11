import { z } from 'zod';
import { DateTimeSchema, IdSchema } from './common.schemas';

export const CustomerAddressSchema = z.object({
  address_id: IdSchema,
  user_id: IdSchema.optional(),
  contact_name: z.string().nullable().optional(),
  contact_phone: z.string().nullable().optional(),
  address_line: z.string(),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  is_default: z.boolean().default(false),
  created_at: DateTimeSchema.optional(),
  updated_at: DateTimeSchema.optional(),
});
export type CustomerAddress = z.infer<typeof CustomerAddressSchema>;

export const CustomerAddressInputSchema = z.object({
  contact_name: z.string().optional(),
  contact_phone: z.string().optional(),
  address_line: z.string().min(1, 'Vui lòng nhập địa chỉ'),
  latitude: z.number().nullable().optional(),
  longitude: z.number().nullable().optional(),
  is_default: z.boolean().optional(),
});
export type CustomerAddressInput = z.infer<typeof CustomerAddressInputSchema>;

