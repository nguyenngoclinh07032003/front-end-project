import { z } from 'zod';

/**
 * Zod Schema for Creating a Customer Order
 * Supports either:
 * - Option (a): selected accountId (from existing account lookup)
 * - Option (b): new account details (customerName, courseraAccount, optional password)
 */
export const createCustomerOrderSchema = z
  .object({
    accountId: z.number().nullable().optional(),
    customerName: z
      .string()
      .trim()
      .max(150, 'Customer name cannot exceed 150 characters')
      .optional()
      .default(''),
    courseraAccount: z
      .string()
      .trim()
      .max(255, 'Account cannot exceed 255 characters')
      .optional()
      .default(''),
    password: z
      .string()
      .max(255, 'Password cannot exceed 255 characters')
      .optional()
      .default(''),
    courseId: z
      .string()
      .min(1, 'Please select a course')
      .refine((val) => Number(val) > 0, 'Please select a course'),
    price: z
      .string()
      .refine(
        (val) => !isNaN(Number(val)) && Number(val) >= 0,
        'Price must be a valid non-negative number',
      ),
    assignedUserId: z.string().default('none'),
    isCompleted: z.boolean().default(false),
    hasCertificate: z.boolean().default(false),
    isPaid: z.boolean().default(false),
    note: z.string().max(1000, 'Notes cannot exceed 1000 characters').optional().default(''),
  })
  .superRefine((data, ctx) => {
    // If no existing account was chosen, customerName and courseraAccount are mandatory
    if (!data.accountId) {
      if (!data.customerName || data.customerName.trim() === '') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['customerName'],
          message: 'Customer name is required',
        });
      }
      if (!data.courseraAccount || data.courseraAccount.trim() === '') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['courseraAccount'],
          message: 'Coursera account is required',
        });
      }
    }
  });

export type CreateCustomerOrderFormValues = z.infer<
  typeof createCustomerOrderSchema
>;

/**
 * Zod Schema for Updating a Customer Order
 * CRITICAL: Strictly forbids customerName, courseraAccount, password
 * to prevent NestJS Whitelist ValidationPipe from throwing 400!
 */
export const updateCustomerOrderSchema = z.object({
  courseId: z
    .string()
    .min(1, 'Please select a course')
    .refine((val) => Number(val) > 0, 'Please select a course'),
  price: z
    .string()
    .refine(
      (val) => !isNaN(Number(val)) && Number(val) >= 0,
      'Price must be a valid non-negative number',
    ),
  assignedUserId: z.string().default('none'),
  isCompleted: z.boolean().default(false),
  hasCertificate: z.boolean().default(false),
  isPaid: z.boolean().default(false),
  note: z.string().max(1000, 'Notes cannot exceed 1000 characters').optional().default(''),
  accountId: z.number().optional(),
});

export type UpdateCustomerOrderFormValues = z.infer<
  typeof updateCustomerOrderSchema
>;

/**
 * Zod Schema for Creating a Standalone Coursera Account
 */
export const createCustomerAccountSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(1, 'Customer name is required')
    .max(150, 'Customer name cannot exceed 150 characters'),
  courseraAccount: z
    .string()
    .trim()
    .min(1, 'Coursera account is required')
    .max(255, 'Account cannot exceed 255 characters'),
  password: z
    .string()
    .max(255, 'Password cannot exceed 255 characters')
    .optional(),
  note: z.string().max(1000, 'Notes cannot exceed 1000 characters').optional(),
});

export type CreateCustomerAccountFormValues = z.infer<
  typeof createCustomerAccountSchema
>;

/**
 * Zod Schema for Updating a Coursera Account
 */
export const updateCustomerAccountSchema = z
  .object({
    customerName: z
      .string()
      .trim()
      .min(1, 'Customer name is required')
      .max(150, 'Customer name cannot exceed 150 characters'),
    courseraAccount: z
      .string()
      .trim()
      .min(1, 'Coursera account is required')
      .max(255, 'Account cannot exceed 255 characters'),
    passwordAction: z.enum(['keep', 'change', 'delete']),
    password: z
      .string()
      .max(255, 'Password cannot exceed 255 characters')
      .optional(),
    note: z.string().max(1000, 'Notes cannot exceed 1000 characters').optional(),
  })
  .superRefine((data, ctx) => {
    if (
      data.passwordAction === 'change' &&
      (!data.password || data.password.trim() === '')
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['password'],
        message: 'Please enter a new password or select "Keep"',
      });
    }
  });

export type UpdateCustomerAccountFormValues = z.infer<
  typeof updateCustomerAccountSchema
>;
