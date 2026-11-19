import {
  CreateRoleFormSchema,
  UpdateRoleFormSchema,
} from '@/schemas/role.schemas';

export {
  CreateRoleFormSchema,
  UpdateRoleFormSchema,
  RoleCodeSchema,
  RoleSchema,
  PermissionSchema,
  type CreateRoleFormValues,
  type UpdateRoleFormValues,
  type Role,
  type Permission,
} from '@/schemas/role.schemas';

// Backward compatibility aliases
export const createRoleSchema = CreateRoleFormSchema;
export const updateRoleSchema = UpdateRoleFormSchema;
