import { z } from 'zod';

/** ID BIGINT: BE trả lúc number lúc string -> luôn chuẩn hóa về string. */
export const IdSchema = z.union([z.string(), z.number()]).transform(String);

/** "2026-10-30 06:11:44.048176" (UTC, thiếu Z) hoặc ISO -> luôn ra ISO UTC có 'Z'. */
export const DateTimeSchema = z.string().transform((v) =>
  /[zZ]$|[+-]\d{2}:\d{2}$/.test(v) ? v : `${v.replace(' ', 'T')}Z`,
);

/** Tiền NUMERIC(14,2) dạng chuỗi "300000.00". */
export const MoneySchema = z.string().regex(/^\d+(\.\d{1,2})?$/);

export const PaginationSchema = z.object({
  page: z.number().int(),
  limit: z.number().int(),
  total: z.number().int(),
  totalPages: z.number().int(),
});

export const FieldErrorSchema = z.object({ field: z.string(), message: z.string() });

export const ApiErrorBodySchema = z.object({
  success: z.literal(false),
  code: z.string(),
  message: z.string(),
  data: z.null(),
  errors: z.array(FieldErrorSchema).default([]),
});

