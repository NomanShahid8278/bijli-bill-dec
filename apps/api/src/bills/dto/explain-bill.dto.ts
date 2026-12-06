import type { ExplainBillRequest } from '@bill-decoder/contracts';
import * as z from 'zod/v4';

export const ExplainBillSchema = z.object({
  lang: z.enum(['en', 'ur']).default('en'),
}) satisfies z.ZodType<ExplainBillRequest>;

export type ExplainBillDto = z.infer<typeof ExplainBillSchema>;
