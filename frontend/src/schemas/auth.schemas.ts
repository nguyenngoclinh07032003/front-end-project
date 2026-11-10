import { z } from 'zod';
import { DateTimeSchema, IdSchema } from './common.schemas';

export const LoginDataSchema = z.object({
  access_token: z.string(),
  expires_in: z.number().int().positive(),
  account: z
    .object({
      user_id: IdSchema,
      username: z.string(),
      email: z.string().optional().nullable(),
      role: z.object({ role_code: z.string() }),
    })
    .optional(),
});

export const MeSchema = z.object({
  account: z.object({
    user_id: IdSchema,
    username: z.string(),
    email: z.string().nullable(),
    account_status: z.enum(['ACTIVE', 'INACTIVE', 'LOCKED']),
    role: z.object({
      role_id: IdSchema,
      role_code: z.string(),
      role_name: z.string(),
    }),
    created_at: DateTimeSchema,
    updated_at: DateTimeSchema,
  }),
  profile: z
    .object({
      user_id: IdSchema,
      full_name: z.string().nullable(),
      phone: z.string().nullable(),
      address: z.string().nullable(),
      ava_storage_reference: z.string().nullable(),
      avatar_url: z.string().nullable().optional(),
      created_at: DateTimeSchema,
      updated_at: DateTimeSchema,
    })
    .nullable(),
  permissions: z.array(z.string()),
});

export type Me = z.infer<typeof MeSchema>;

