import { z } from 'zod';
import { IdSchema } from './common.schemas';

// --- Sidebar Menu Schemas (GET /menu) ---
const MenuNodeBaseSchema = z.object({
  key: z.string(),
  title: z.string().optional(),
  heading: z.string().optional(),
  separator: z.literal(true).optional(),
  path: z.string().optional(),
  icon: z.string().optional(),
  badge: z.string().optional(),
  badgeVariant: z.string().optional(),
  isExternal: z.literal(true).optional(),
  collapse: z.literal(true).optional(),
  collapseTitle: z.string().optional(),
  expandTitle: z.string().optional(),
});

export type MenuNode = z.infer<typeof MenuNodeBaseSchema> & {
  children?: MenuNode[];
};

export const MenuNodeSchema: z.ZodType<MenuNode> = MenuNodeBaseSchema.extend({
  children: z.lazy(() => z.array(MenuNodeSchema)).optional(),
});

export const MenuTreeSchema = z.array(MenuNodeSchema);

// --- Admin Menu Schemas (GET /menu/admin, POST/PATCH /menu/admin) ---
export const MenuAdminRowSchema = z.object({
  id: IdSchema,
  key: z.string(),
  parentId: IdSchema.nullable(),
  type: z.enum(['item', 'heading', 'separator']),
  title: z.string().nullable(),
  path: z.string().nullable(),
  icon: z.string().nullable(),
  badge: z.string().nullable(),
  badgeVariant: z.string().nullable(),
  permissionId: IdSchema.nullable(),
  permission: z.string().nullable(),
  sortOrder: z.number().int(),
  isActive: z.boolean(),
  isExternal: z.boolean(),
  isCollapse: z.boolean(),
  collapseTitle: z.string().nullable(),
  expandTitle: z.string().nullable(),
});

export type MenuAdminRow = z.infer<typeof MenuAdminRowSchema>;

export type MenuAdminNode = MenuAdminRow & { children: MenuAdminNode[] };

export const MenuAdminNodeSchema: z.ZodType<
  MenuAdminNode,
  z.ZodTypeDef,
  unknown
> = MenuAdminRowSchema.extend({
  children: z.lazy(() => z.array(MenuAdminNodeSchema)),
});

export const MenuAdminTreeSchema = z.array(MenuAdminNodeSchema);

export const MenuPermissionOptionSchema = z.object({
  id: IdSchema,
  code: z.string(),
  name: z.string().nullable().optional(),
  module: z.string().nullable().optional(),
  action: z.string().nullable().optional(),
  description: z.string(),
});

export type MenuPermissionOption = z.infer<typeof MenuPermissionOptionSchema>;

// --- Admin Menu Form Schema ---
export const MenuFormSchema = z
  .object({
    menu_key: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9][a-z0-9_.-]{0,49}$/, 'Chữ thường, số, ".", "-", "_"'),
    type: z.enum(['item', 'heading', 'separator']),
    title: z.string().trim().min(1, 'Cần tiêu đề').max(100).nullable(),
    path: z
      .string()
      .trim()
      .max(255)
      .refine(
        (v) =>
          /^\/(?!\/)[A-Za-z0-9\-._~/:?&=%#]*$/.test(v) ||
          /^https?:\/\//.test(v),
        'Bắt đầu bằng "/" hoặc là URL http(s)',
      )
      .nullable(),
    icon: z.string().trim().max(100).nullable(), // Lucide kebab-case
    permission_id: z.string().nullable(),
    parent_id: z.string().nullable(),
    sort_order: z.number().int().min(0).max(32767).optional(),
    is_active: z.boolean().default(true),
    is_external: z.boolean().default(false),
    is_collapse: z.boolean().default(false),
  })
  .superRefine((v, ctx) => {
    if (v.type !== 'separator' && !v.title) {
      ctx.addIssue({
        code: 'custom',
        path: ['title'],
        message: 'Cần tiêu đề',
      });
    }
    if (v.type !== 'item' && v.path) {
      ctx.addIssue({
        code: 'custom',
        path: ['path'],
        message: 'Heading/separator không có đường dẫn',
      });
    }
    if (v.is_collapse && v.path) {
      ctx.addIssue({
        code: 'custom',
        path: ['path'],
        message: 'Mục "Xem thêm" không có đường dẫn',
      });
    }
    if (v.is_external && !v.path) {
      ctx.addIssue({
        code: 'custom',
        path: ['path'],
        message: 'Link ngoài cần URL',
      });
    }
  });

export type MenuFormValues = z.infer<typeof MenuFormSchema>;
