import { z } from 'zod';
import { IdSchema, MoneySchema } from './common.schemas';

export const QuotePreviewLineSchema = z.object({
  service_id: IdSchema,
  service_name: z.string(),
  unit_price: MoneySchema,
  quantity: z.number().int().min(1),
  line_total: MoneySchema,
});
export type QuotePreviewLine = z.infer<typeof QuotePreviewLineSchema>;

export const QuotePreviewTierSchema = z.object({
  tier_code: z.string(),
  warranty_days: z.number().int(),
  part_discount_percent: z.number(),
});

export const QuotePreviewResultSchema = z.object({
  lines: z.array(QuotePreviewLineSchema),
  goods_amount: MoneySchema,
  product_discount_amount: MoneySchema.default('0'),
  combo_discount_amount: MoneySchema.default('0'),
  combo_label: z.string().nullable().optional(),
  voucher_code: z.string().nullable().optional(),
  voucher_discount_amount: MoneySchema.default('0'),
  estimated_total: MoneySchema,
  pricing_pending: z.boolean().default(false),
  tier: QuotePreviewTierSchema.optional(),
});
export type QuotePreviewResult = z.infer<typeof QuotePreviewResultSchema>;

export const QuotePreviewInputSchema = z.object({
  items: z.array(
    z.object({
      service_id: IdSchema,
      quantity: z.number().int().min(1).default(1),
    }),
  ),
  voucher_code: z.string().optional(),
});
export type QuotePreviewInput = z.infer<typeof QuotePreviewInputSchema>;

