import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import type { BetaContentBlockParam, BetaMessage, BetaMessageParam } from '@anthropic-ai/sdk/resources/beta/messages/messages';
import { Injectable, Logger } from '@nestjs/common';
import * as z from 'zod/v4';
import { AppError } from '../common/errors/app-error';
import type { BillImageMimeType } from '../common/utils/files';
import { appConfig } from '../config/app.config';

export interface PromptImage {
  data: Buffer;
  mediaType: BillImageMimeType;
  /** Optional caption sent as text just before the image. */
  label?: string;
}

/**
 * How the response is forced into the schema:
 * - `constrained`: the API's structured outputs (constrained decoding). Best for small schemas.
 * - `json-prompt`: the JSON Schema is given in the prompt and the reply is validated with zod, with one repair
 *   round. Used for large schemas, which exceed the constrained-decoding grammar limit of Claude Haiku 4.5.
 */
export type OutputMode = 'constrained' | 'json-prompt';

export interface StructuredRequest<TSchema extends z.ZodType> {
  systemPrompt: string;
  /** Conversation so far; the last message must be from the user. */
  messages: BetaMessageParam[];
  outputSchema: TSchema;
  outputMode?: OutputMode;
  /** Extended-thinking token budget (0 = no thinking). */
  thinkingBudget: number;
  maxTokens?: number;
}

export interface StructuredResponse<T> {
  output: T;
  /** The assistant turn, so callers can continue the conversation (e.g. for self-correction). */
  assistantContent: NonNullable<BetaMessageParam['content']>;
  usage: { inputTokens: number; outputTokens: number };
  model: string;
}

const DEFAULT_MAX_TOKENS = 16000;
const MAX_JSON_REPAIR_ATTEMPTS = 1;

/** Extracts the JSON object from a model reply (tolerates code fences or stray text around it). */
function parseJsonObject(text: string): unknown {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) return undefined;
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return undefined;
  }
}

const describeIssues = (error: z.ZodError) =>
  error.issues
    .slice(0, 20)
    .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('; ');

/**
 * The only place that talks to the model provider: the Anthropic Messages API with Claude Haiku 4.5
 * (a model on the challenge's allowed list, enforced in app.config.ts).
 * - Every response is validated against a zod schema before the app uses it.
 * - Optional extended thinking with a per-call token budget.
 * - Every SDK error is mapped to an AppError with a clear, user-facing message.
 */
@Injectable()
export class LlmService {
  private readonly logger = new Logger(LlmService.name);
  private client: Anthropic | null = null;

  get modelName(): string {
    return appConfig.modelName;
  }

  static toImageBlocks(images: PromptImage[]): BetaContentBlockParam[] {
    return images.flatMap<BetaContentBlockParam>((image) => [
      ...(image.label ? [{ type: 'text' as const, text: image.label }] : []),
      { type: 'image', source: { type: 'base64', media_type: image.mediaType, data: image.data.toString('base64') } },
    ]);
  }

  async generateStructured<TSchema extends z.ZodType>(request: StructuredRequest<TSchema>): Promise<StructuredResponse<z.infer<TSchema>>> {
    try {
      return request.outputMode === 'json-prompt' ? await this.generateWithJsonPrompt(request) : await this.generateConstrained(request);
    } catch (error) {
      throw this.toAppError(error);
    }
  }

  private async generateConstrained<TSchema extends z.ZodType>(request: StructuredRequest<TSchema>): Promise<StructuredResponse<z.infer<TSchema>>> {
    const response = await this.send(request.systemPrompt, request.messages, request, betaZodOutputFormat(request.outputSchema));
    const parsed = (response as BetaMessage & { parsed_output?: unknown }).parsed_output;
    if (parsed == null) throw new AppError('MODEL_ERROR', 'The model returned output that did not match the expected format.', 502);
    return this.toResponse(response, parsed as z.infer<TSchema>);
  }

  private async generateWithJsonPrompt<TSchema extends z.ZodType>(request: StructuredRequest<TSchema>): Promise<StructuredResponse<z.infer<TSchema>>> {
    const jsonSchema = JSON.stringify(z.toJSONSchema(request.outputSchema));
    const systemPrompt = `${request.systemPrompt}

# Output format
Respond with a single JSON object only (no markdown, no code fences, no commentary) that validates against this JSON Schema:
${jsonSchema}`;

    const messages = [...request.messages];
    for (let attempt = 0; ; attempt++) {
      const response = await this.send(systemPrompt, messages, request);
      const text = response.content.flatMap((block) => (block.type === 'text' ? [block.text] : [])).join('');
      const candidate = parseJsonObject(text);
      const result = candidate === undefined ? null : request.outputSchema.safeParse(candidate);
      if (result?.success) return this.toResponse(response, result.data);

      const problem = result ? describeIssues(result.error) : 'the reply was not a JSON object';
      if (attempt >= MAX_JSON_REPAIR_ATTEMPTS) {
        throw new AppError('MODEL_ERROR', `The model returned output that did not match the expected format (${problem}).`, 502);
      }
      this.logger.warn(`structured output invalid, asking the model to repair it: ${problem.slice(0, 200)}`);
      messages.push(
        { role: 'assistant', content: response.content as NonNullable<BetaMessageParam['content']> },
        { role: 'user', content: `Your reply did not validate against the JSON Schema: ${problem}. Reply again with only the complete, corrected JSON object.` },
      );
    }
  }

  /** One Messages API call with shared settings, logging and stop-reason checks. */
  private async send(
    systemPrompt: string,
    messages: BetaMessageParam[],
    request: Pick<StructuredRequest<z.ZodType>, 'thinkingBudget' | 'maxTokens'>,
    outputFormat?: ReturnType<typeof betaZodOutputFormat>,
  ): Promise<BetaMessage> {
    const client = this.getClient();
    const maxTokens = request.maxTokens ?? DEFAULT_MAX_TOKENS;
    const startedAt = Date.now();
    const params = {
      model: appConfig.modelName,
      max_tokens: maxTokens,
      system: systemPrompt,
      messages,
      thinking:
        request.thinkingBudget > 0
          ? ({ type: 'enabled', budget_tokens: Math.min(request.thinkingBudget, maxTokens - 1024) } as const)
          : ({ type: 'disabled' } as const),
    };
    const response = outputFormat
      ? await client.beta.messages.parse({ ...params, output_config: { format: outputFormat } })
      : await client.beta.messages.create(params);

    this.logger.log(
      `${appConfig.modelName} thinking=${request.thinkingBudget} in=${response.usage.input_tokens} out=${response.usage.output_tokens} ${Date.now() - startedAt}ms`,
    );
    if (response.stop_reason === 'refusal') {
      throw new AppError('MODEL_REFUSED', 'The model declined to process this request.', 502);
    }
    if (response.stop_reason === 'max_tokens') {
      throw new AppError('MODEL_ERROR', 'The model response was cut off (max_tokens). Try again.', 502);
    }
    return response;
  }

  private toResponse<T>(response: BetaMessage, output: T): StructuredResponse<T> {
    return {
      output,
      assistantContent: response.content as NonNullable<BetaMessageParam['content']>,
      usage: { inputTokens: response.usage.input_tokens, outputTokens: response.usage.output_tokens },
      model: response.model,
    };
  }

  private getClient(): Anthropic {
    if (!appConfig.apiKey) {
      throw new AppError(
        'MISSING_API_KEY',
        'No API key configured. Add ANTHROPIC_API_KEY to source/.env and restart the server.',
        503,
        'Copy source/.env.example to source/.env and fill in your key.',
      );
    }
    this.client ??= new Anthropic({ apiKey: appConfig.apiKey, maxRetries: 3, timeout: 5 * 60_000 });
    return this.client;
  }

  private toAppError(error: unknown): unknown {
    if (error instanceof AppError) return error;
    if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
      return new AppError('INVALID_API_KEY', 'The API key was rejected by Anthropic. Check ANTHROPIC_API_KEY.', 401);
    }
    if (error instanceof Anthropic.RateLimitError) {
      return new AppError('RATE_LIMITED', 'The model provider is rate-limiting requests. Wait a moment and retry.', 429);
    }
    if (error instanceof Anthropic.NotFoundError) {
      return new AppError('MODEL_ERROR', `Model "${appConfig.modelName}" was not found. Check MODEL_NAME.`, 502);
    }
    if (error instanceof Anthropic.BadRequestError) {
      return new AppError('MODEL_ERROR', `The model rejected the request: ${error.message}`, 502);
    }
    if (error instanceof Anthropic.APIConnectionError) {
      return new AppError('MODEL_UNREACHABLE', 'Could not reach the model API. Check your internet connection.', 503);
    }
    if (error instanceof Anthropic.APIError) {
      return new AppError('MODEL_ERROR', `Model API error (${error.status ?? 'unknown'}): ${error.message}`, 502);
    }
    if (error instanceof Anthropic.AnthropicError) {
      return new AppError('MODEL_ERROR', `Model output could not be parsed: ${error.message}`, 502);
    }
    return error;
  }
}
