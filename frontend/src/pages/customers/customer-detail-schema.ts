import { MeSchema } from '@/schemas/auth.schemas';
import { DateTimeSchema } from '@/schemas/common.schemas';

export const CustomerDetailSchema = MeSchema.extend({
  account: MeSchema.shape.account.extend({
    last_login_at: DateTimeSchema.nullable().optional().default(null),
  }),
});
