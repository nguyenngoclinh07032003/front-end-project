import { z } from 'zod';
import { IdSchema } from './common.schemas';

export const PermissionSchema = z.object({
  id: IdSchema,
  code: z.string(),
  name: z.string(),
  description: z.string(),
  module: z.string(),
});

export const RoleSchema = z
  .object({
    id: IdSchema,
    role_code: z.string(),
    role_name: z.string(),
    description: z.string(),
    permission_count: z.number().int(),
    user_count: z.number().int(),
    permission_ids: z.array(IdSchema),
    permissions: z.array(PermissionSchema),
    is_system: z.boolean().optional(),
    permissions_locked: z.boolean().optional(),
    isSystem: z.boolean().optional(),
    permissionsLocked: z.boolean().optional(),
  })
  .transform(({ isSystem, permissionsLocked, ...role }) => {
    // Preserve explicit false values and keep unknown protection flags locked.
    const system = role.is_system ?? isSystem ?? true;
    const locked = role.permissions_locked ?? permissionsLocked ?? system;
    return {
      ...role,
      is_system: system,
      permissions_locked: locked,
      isSystem: system,
      permissionsLocked: locked,
    };
  });

export type Role = z.infer<typeof RoleSchema>;
export type Permission = z.infer<typeof PermissionSchema>;

export const RoleCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(
    /^[A-Z][A-Z0-9_]{1,39}$/,
    'Chữ in hoa, số, "_" (2-40 ký tự), bắt đầu bằng chữ',
  );

export const CreateRoleFormSchema = z
  .object({
    role_code: RoleCodeSchema,
    role_name: z.string().trim().min(1, 'Bắt buộc').max(100),
    description: z.string().trim().max(500).nullable().optional(),
    permission_ids: z.array(z.string()).max(500).default([]),
  })
  .strict();

export type CreateRoleFormValues = z.infer<typeof CreateRoleFormSchema>;

export const UpdateRoleFormSchema = z
  .object({
    role_name: z.string().trim().min(1).max(100).optional(),
    description: z.string().trim().max(500).nullable().optional(),
  })
  .strict()
  .refine(
    (v) => v.role_name !== undefined || v.description !== undefined,
    'Không có gì để sửa',
  );

export type UpdateRoleFormValues = z.infer<typeof UpdateRoleFormSchema>;
