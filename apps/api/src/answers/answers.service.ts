import { Inject, Injectable } from '@nestjs/common';
import * as z from 'zod/v4';
import { AppError } from '../common/errors/app-error';
import { ANSWER_PIPELINE_VERSION, appConfig } from '../config/app.config';
import { LlmCacheService } from '../llm/llm-cache.service';
import { LlmService } from '../llm/llm.service';
import { ANSWERS_SYSTEM_PROMPT } from './answers.prompts';
import { buildBillContextPrompt, type BillContext } from './bill-context';

const AnswersOutputSchema = z.object({
  answers: z.array(z.object({ id: z.string(), answer: z.string() })),
});

export interface Question {
  id: string;
  question: string;
}

export const MAX_QUESTION_LENGTH = 1000;
const FALLBACK_ANSWER = 'Sorry, I could not produce an answer for this question from the bill.';

/** Level 2: answers grounded in the extracted bill and the code-computed facts. */
@Injectable()
export class AnswersService {
  constructor(
    @Inject(LlmService) private readonly llm: LlmService,
    @Inject(LlmCacheService) private readonly cache: LlmCacheService,
  ) {}

  /**
   * Answers several questions in one model call (the CSV generator sends all 12; the app sends one).
   * With a `cacheScope` (the image hash), answers are cached so re-runs reuse them.
   */
  async answerQuestions(context: BillContext, questions: Question[], cacheScope?: string): Promise<Record<string, string>> {
    if (!questions.length) return {};
    for (const { question } of questions) {
      if (!question?.trim()) throw new AppError('BAD_REQUEST', 'Question is empty.', 400);
      if (question.length > MAX_QUESTION_LENGTH) throw new AppError('BAD_REQUEST', `Question is too long (max ${MAX_QUESTION_LENGTH} characters).`, 400);
    }
    const cacheKey = cacheScope
      ? LlmCacheService.createKey('qa', ANSWER_PIPELINE_VERSION, appConfig.modelName, cacheScope, context.level1, questions)
      : null;
    if (cacheKey) {
      const cachedAnswers = await this.cache.get<Record<string, string>>(cacheKey);
      if (cachedAnswers) return cachedAnswers;
    }

    const questionList = questions.map(({ id, question }) => `[${id}] ${question.trim()}`).join('\n');
    const response = await this.llm.generateStructured({
      systemPrompt: ANSWERS_SYSTEM_PROMPT,
      thinkingBudget: appConfig.answerThinkingBudget,
      outputSchema: AnswersOutputSchema,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: buildBillContextPrompt(context), cache_control: { type: 'ephemeral' } },
            { type: 'text', text: `Answer each question. Return one answer per id.\n${questionList}` },
          ],
        },
      ],
    });

    const answers: Record<string, string> = {};
    for (const { id } of questions) {
      answers[id] = response.output.answers.find((entry) => entry.id === id)?.answer?.trim() || FALLBACK_ANSWER;
    }
    if (cacheKey) await this.cache.set(cacheKey, answers);
    return answers;
  }
}
