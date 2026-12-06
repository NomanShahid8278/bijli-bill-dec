import type { AskQuestionRequest } from '@bill-decoder/contracts';
import * as z from 'zod/v4';
import { MAX_QUESTION_LENGTH } from '../../answers/answers.service';

export const AskQuestionSchema = z.object({
  question: z.string().trim().min(1, 'Question is empty.').max(MAX_QUESTION_LENGTH, `Question is too long (max ${MAX_QUESTION_LENGTH} characters).`),
}) satisfies z.ZodType<AskQuestionRequest>;

export type AskQuestionDto = z.infer<typeof AskQuestionSchema>;
