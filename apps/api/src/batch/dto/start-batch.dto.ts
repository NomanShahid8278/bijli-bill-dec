import type { StartBatchRequest } from '@bill-decoder/contracts';
import * as z from 'zod/v4';

export const StartBatchSchema = z.object({
  set: z.enum(['test', 'train']).default('test'),
}) satisfies z.ZodType<StartBatchRequest>;

export type StartBatchDto = z.infer<typeof StartBatchSchema>;
