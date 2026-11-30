import { z } from 'zod';
import {
  DateTimeSchema,
  IdSchema,
  MoneySchema,
  PaginationSchema,
} from './common.schemas';

// --- Staff (GET /users?type=staff) ---
export const StaffListItemSchema = z.object({
  id: IdSchema,
  username: z.string(),
  email: z.string(),
  fullName: z.string(),
  phone: z.string().nullable(),
  employeeCode: z.string(),
  isActive: z.boolean(),
  lastLoginAt: DateTimeSchema.nullable(),
  createdAt: DateTimeSchema,
  roles: z.array(
    z.object({
      id: IdSchema,
      name: z.string(),
      description: z.string(),
    }),
  ),
  specialties: z.array(z.union([z.string(), z.number()])).optional(),
}).passthrough();

export const StaffListSchema = z.object({
  items: z.array(StaffListItemSchema),
  meta: PaginationSchema.extend({
    hasNext: z.boolean(),
    hasPrev: z.boolean(),
  }),
});

export type StaffListItem = z.infer<typeof StaffListItemSchema>;
export type StaffListResponse = z.infer<typeof StaffListSchema>;

// --- Accounts / Customers (GET /admin/accounts?role=CUSTOMER) ---
export const AccountListItemSchema = z.object({
  user_id: IdSchema,
  username: z.string(),
  email: z.string().nullable(),
  account_status: z.enum(['ACTIVE', 'INACTIVE', 'LOCKED']),
  role: z.object({
    role_id: IdSchema,
    role_code: z.string(),
    role_name: z.string(),
  }),
  full_name: z.string().nullable(),
  phone: z.string().nullable(),
  last_login_at: DateTimeSchema.nullable(),
  created_at: DateTimeSchema,
  updated_at: DateTimeSchema,
});

export const AccountListSchema = z.object({
  items: z.array(AccountListItemSchema),
  pagination: PaginationSchema,
});

export type AccountListItem = z.infer<typeof AccountListItemSchema>;
export type AccountListResponse = z.infer<typeof AccountListSchema>;

// --- Services (GET /management/services) ---
export const ServiceListItemSchema = z.object({
  service_id: IdSchema,
  service_name: z.string(),
  base_price: MoneySchema,
  is_active: z.boolean(),
  category: z.object({
    category_id: IdSchema,
    category_name: z.string(),
    is_active: z.boolean(),
  }),
  updated_at: DateTimeSchema,
});

export const ServiceListSchema = z.object({
  items: z.array(ServiceListItemSchema),
  pagination: PaginationSchema,
});

export type ServiceListItem = z.infer<typeof ServiceListItemSchema>;
export type ServiceListResponse = z.infer<typeof ServiceListSchema>;

// --- Categories (GET /management/service-categories) ---
export const CategoryListItemSchema = z.object({
  category_id: IdSchema,
  category_name: z.string(),
  type_icon: z.string().nullable(),
  icon: z.string().nullable(), // Lucide kebab-case
  color_icon: z.string().nullable(), // "#rrggbb"
  is_active: z.boolean(),
  updated_at: DateTimeSchema,
});

export const CategoryListSchema = z.object({
  items: z.array(CategoryListItemSchema),
  pagination: PaginationSchema,
});

export type CategoryListItem = z.infer<typeof CategoryListItemSchema>;
export type CategoryListResponse = z.infer<typeof CategoryListSchema>;

