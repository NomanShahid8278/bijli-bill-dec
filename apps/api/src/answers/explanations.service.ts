import type { BillExplanation, ExplanationLanguage } from '@bill-decoder/contracts';
import { Inject, Injectable } from '@nestjs/common';
import * as z from 'zod/v4';
import { LlmService } from '../llm/llm.service';
import { buildBillContextPrompt, type BillContext } from './bill-context';
import { EXPLANATIONS_SYSTEM_PROMPT } from './explanations.prompts';

const ExplanationOutputSchema = z.object({
  items: z.array(
    z.object({
      label: z.string(),
      section: z.enum(['charge', 'tax', 'total', 'other']),
      amount: z.number().nullable(),
      explanation: z.string(),
    }),
  ),
  summary: z.string(),
});

const LANGUAGE_NAMES: Record<ExplanationLanguage, string> = { en: 'English', ur: 'Urdu (Urdu script)' };

/** Stretch goal: plain-language explanation of every line on the bill, in English or Urdu. */
@Injectable()
export class ExplanationsService {
  constructor(@Inject(LlmService) private readonly llm: LlmService) {}

  async explainBill(context: BillContext, language: ExplanationLanguage): Promise<BillExplanation> {
    const response = await this.llm.generateStructured({
      systemPrompt: EXPLANATIONS_SYSTEM_PROMPT,
      thinkingBudget: 0,
      outputSchema: ExplanationOutputSchema,
      messages: [
        {
          role: 'user',
          content: `${buildBillContextPrompt(context)}\n\nExplain every charge line, every tax line, and the totals (current bill, arrears, payable within / after due date). Language: ${LANGUAGE_NAMES[language]}. Then give a 2-3 sentence summary of the whole bill.`,
        },
      ],
    });
    return response.output;
  }
}
