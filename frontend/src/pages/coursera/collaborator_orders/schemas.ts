import { z } from 'zod';

/**
 * Zod Schema for Creating a Collaborator Order
 * Requires:
 * - collaboratorId: Valid positive number
 * Supports either:
 * - Option (a): selected accountId (from existing account lookup)
 * - Option (b): new account details (customerName, courseraAccount, optional password)
 */
export const createCollaboratorOrderSchema = z
  .object({
    collaboratorId: z
      .string()
      .min(1, 'Please select a collaborator')
      .refine((val) => Number(val) > 0, 'Please select a valid collaborator'),
    accountId: z.number().nullable().optional(),
    customerName: z
      .string()
      .trim()
      .max(150, 'Customer name must not exceed 150 characters')
      .optional()
      .default(''),
    courseraAccount: z
      .string()
      .trim()
      .max(255, 'Account must not exceed 255 characters')
      .optional()
      .default(''),
    password: z
      .string()
      .max(255, 'Password must not exceed 255 characters')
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
    note: z.string().max(1000, 'Note must not exceed 1000 characters').optional().default(''),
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

export type CreateCollaboratorOrderFormValues = z.infer<
  typeof createCollaboratorOrderSchema
>;

/**
 * Zod Schema for Updating a Collaborator Order
 * CRITICAL:
 * - collaboratorId can be updated (e.g. assigned wrong collaborator)
 * - Strictly forbids customerName, courseraAccount, password
 *   to prevent NestJS Whitelist ValidationPipe from throwing 400!
 */
export const updateCollaboratorOrderSchema = z.object({
  collaboratorId: z
    .string()
    .min(1, 'Please select a collaborator')
    .refine((val) => Number(val) > 0, 'Please select a valid collaborator'),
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
  note: z.string().max(1000, 'Note must not exceed 1000 characters').optional().default(''),
  accountId: z.number().optional(),
});

export type UpdateCollaboratorOrderFormValues = z.infer<
  typeof updateCollaboratorOrderSchema
>;

// -------------------------------------------------------------
// Collaborator Management Schemas
// -------------------------------------------------------------

export const createCollaboratorSchema = z.object({
  fullName: z
    .string({ required_error: 'Collaborator full name is required' })
    .trim()
    .min(1, 'Collaborator full name cannot be empty')
    .max(150, 'Full name cannot exceed 150 characters'),
  phone: z
    .string()
    .trim()
    .regex(
      /^(0|\+84)[0-9]{9,11}$/,
      'Phone number must be a valid Vietnam phone number (starts with 0 or +84, 9-11 digits)',
    )
    .or(z.literal(''))
    .optional()
    .nullable(),
  note: z
    .string()
    .trim()
    .max(2000, 'Note cannot exceed 2000 characters')
    .optional()
    .nullable(),
  isActive: z.boolean(),
});

export type CreateCollaboratorFormValues = z.infer<
  typeof createCollaboratorSchema
>;

export const updateCollaboratorSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, 'Collaborator full name cannot be empty')
    .max(150, 'Full name cannot exceed 150 characters')
    .optional(),
  phone: z
    .string()
    .trim()
    .regex(
      /^(0|\+84)[0-9]{9,11}$/,
      'Phone number must be a valid Vietnam phone number (starts with 0 or +84, 9-11 digits)',
    )
    .or(z.literal(''))
    .optional()
    .nullable(),
  note: z
    .string()
    .trim()
    .max(2000, 'Note cannot exceed 2000 characters')
    .optional()
    .nullable(),
  isActive: z.boolean().optional(),
});

export type UpdateCollaboratorFormValues = z.infer<
  typeof updateCollaboratorSchema
>;

