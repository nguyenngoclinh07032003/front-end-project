import { z } from 'zod';
import { DateTimeSchema, IdSchema, MoneySchema } from './common.schemas';
import { ProcedureMeasureSchema } from './service.schemas';

export const GeoPointSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
});
export type GeoPoint = z.infer<typeof GeoPointSchema>;

export const RequestStepSchema = z.object({
  step_id: IdSchema,
  step_no: z.number().int(),
  title: z.string(),
  items: z.array(z.string()).default([]),
  measures: z.array(ProcedureMeasureSchema).default([]),
  require_photo: z.boolean().default(false),
  is_required: z.boolean().default(false),
  status: z.enum(['PENDING', 'DONE', 'SKIPPED']).default('PENDING'),
  checked_items: z.array(z.string()).default([]),
  measurements: z.record(z.string(), z.number()).default({}),
  note: z.string().nullable().default(null),
  done_at: DateTimeSchema.nullable().default(null),
  photo_ids: z.array(IdSchema).optional(),
});
export type RequestStep = z.infer<typeof RequestStepSchema>;

export const RequestProcedureServiceSchema = z.object({
  request_service_id: IdSchema,
  service_id: IdSchema,
  service_name: z.string(),
  steps: z.array(RequestStepSchema).default([]),
});
export type RequestProcedureService = z.infer<
  typeof RequestProcedureServiceSchema
>;

export const RequestProcedureSchema = z
  .object({
    progress_percent: z.number().default(0),
    done_steps: z.number().int().default(0),
    total_steps: z.number().int().default(0),
    current_step: z
      .object({
        step_id: IdSchema,
        service_name: z.string(),
        step_no: z.number().int(),
        title: z.string(),
      })
      .nullable()
      .default(null),
    services: z.array(RequestProcedureServiceSchema).default([]),
  })
  .nullable();
export type RequestProcedure = z.infer<typeof RequestProcedureSchema>;

export const RequestBillSchema = z.object({
  amount_due: MoneySchema,
  payment_status: z.string(),
  inspection_fee: MoneySchema.optional(),
  services_total: MoneySchema.optional(),
  parts_total: MoneySchema.optional(),
  discount_total: MoneySchema.optional(),
  final_total: MoneySchema.optional(),
});
export type RequestBill = z.infer<typeof RequestBillSchema>;

export const RequestTrackingSchema = z.object({
  destination: GeoPointSchema.nullable().optional(),
  technician_location: GeoPointSchema.nullable().optional(),
  location_accuracy: z.number().nullable().optional(),
  location_sharing_enabled: z.boolean().optional(),
  updated_at: DateTimeSchema.nullable().optional(),
});
export type RequestTracking = z.infer<typeof RequestTrackingSchema>;

