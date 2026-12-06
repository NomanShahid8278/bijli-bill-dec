import type { BetaMessageParam } from '@anthropic-ai/sdk/resources/beta/messages/messages';
import type { BillExtraction, BillFacts, Level1Result } from '@bill-decoder/contracts';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { computeBillFacts } from '../analytics/bill-facts';
import { AppError } from '../common/errors/app-error';
import { appConfig, EXTRACTION_PIPELINE_VERSION } from '../config/app.config';
import { LlmCacheService } from '../llm/llm-cache.service';
import { LlmService, type PromptImage } from '../llm/llm.service';
import { prepareBillImages } from './bill-image.preprocessor';
import { findConsistencyIssues, type ConsistencyIssue } from './consistency-checks';
import { buildCorrectionPrompt, buildExtractionUserPrompt, EXTRACTION_SYSTEM_PROMPT } from './extraction.prompts';
import { BillExtractionSchema } from './extraction.schema';
import { normalizeExtraction } from './extraction.normalizer';
import { toLevel1Result } from './level1.mapper';
import { buildReadingConsensus } from './reading-consensus';

/** What a full read of one bill produces; shared by the upload flow and the CSV generator. */
export interface BillAnalysis {
  sha256: string;
  width: number;
  height: number;
  extraction: BillExtraction;
  level1: Level1Result;
  facts: BillFacts;
  warnings: string[];
  corrected: boolean;
  model: string;
  durationMs: number;
  cached: boolean;
}

/** Cached result of reading one image with the model (already normalised and merged). */
interface ModelReading {
  extraction: BillExtraction;
  corrected: boolean;
  problems: string[];
  /** Fields the independent reads disagreed on (no majority). */
  disputedFields: string[];
  readCount: number;
}

/**
 * Level 1 pipeline: image preparation -> N independent vision reads in parallel -> normalisation in code
 * -> field-by-field majority vote -> arithmetic consistency checks -> one targeted self-correction turn
 * if needed -> Level 1 JSON + facts.
 */
@Injectable()
export class ExtractionService {
  private readonly logger = new Logger(ExtractionService.name);

  constructor(
    @Inject(LlmService) private readonly llm: LlmService,
    @Inject(LlmCacheService) private readonly cache: LlmCacheService,
  ) {}

  async analyzeBill(image: Buffer, fileHint?: string): Promise<BillAnalysis> {
    const startedAt = Date.now();
    const sha256 = createHash('sha256').update(image).digest('hex');
    const { images, width, height } = await prepareBillImages(image);
    const cacheKey = LlmCacheService.createKey('extract', EXTRACTION_PIPELINE_VERSION, appConfig.modelName, sha256);

    let reading = await this.cache.get<ModelReading>(cacheKey);
    const cached = reading != null;
    if (!reading) {
      reading = await this.readWithModel(images, fileHint);
      await this.cache.set(cacheKey, reading);
    }

    const extraction = normalizeExtraction(reading.extraction, fileHint);
    if (!extraction.is_electricity_bill) {
      throw new AppError('NOT_A_BILL', 'This image does not look like a K-Electric, LESCO or IESCO electricity bill.', 422);
    }
    const warnings = findConsistencyIssues(extraction).map((issue) => issue.message);
    const lowConfidence = [...new Set([...(reading.disputedFields ?? []), ...extraction.uncertain_fields])];
    if (lowConfidence.length) warnings.push(`Low-confidence fields: ${lowConfidence.join(', ')}`);

    return {
      sha256,
      width,
      height,
      extraction,
      level1: toLevel1Result(extraction),
      facts: computeBillFacts(extraction),
      warnings,
      corrected: reading.corrected,
      model: this.llm.modelName,
      durationMs: Date.now() - startedAt,
      cached,
    };
  }

  private async readWithModel(images: PromptImage[], fileHint?: string): Promise<ModelReading> {
    const request = {
      systemPrompt: EXTRACTION_SYSTEM_PROMPT,
      outputSchema: BillExtractionSchema,
      // The bill schema is too large for constrained decoding on Claude Haiku 4.5, so it is validated with zod instead.
      outputMode: 'json-prompt' as const,
      thinkingBudget: appConfig.extractionThinkingBudget,
      maxTokens: 32000,
    };
    const messages: BetaMessageParam[] = [
      { role: 'user', content: [...LlmService.toImageBlocks(images), { type: 'text', text: buildExtractionUserPrompt(fileHint) }] },
    ];

    // Independent reads in parallel (self-consistency). Failed reads are tolerated as long as one succeeds.
    const settled = await Promise.allSettled(
      Array.from({ length: appConfig.extractionReads }, () => this.llm.generateStructured({ ...request, messages })),
    );
    const reads = settled.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
    if (!reads.length) throw (settled[0] as PromiseRejectedResult).reason;
    const consensus = buildReadingConsensus(reads.map((read) => normalizeExtraction(read.output, fileHint)));
    const reading: ModelReading = {
      extraction: consensus.extraction,
      corrected: false,
      problems: [],
      disputedFields: consensus.disputedFields,
      readCount: reads.length,
    };

    // Re-read when arithmetic checks fail or when the independent reads disagreed on a Level 1 field.
    const issues: ConsistencyIssue[] = [
      ...findConsistencyIssues(consensus.extraction),
      ...consensus.disputedFields.map((field) => ({
        message: `Independent reads of this bill disagreed on ${field}; read it again carefully.`,
        fields: [field as keyof BillExtraction],
      })),
    ];
    reading.problems = issues.map((issue) => issue.message);
    if (!issues.length || !consensus.extraction.is_electricity_bill) return reading;

    // Self-correction: every read continues its own conversation with the list of failed checks; the re-read
    // values are merged by majority vote and applied only to the fields involved in those checks.
    this.logger.log(`${fileHint ?? 'bill'}: ${issues.length} consistency issue(s) -> self-correction pass`);
    const correctionPrompt = buildCorrectionPrompt(reading.problems);
    const correctionResults = await Promise.allSettled(
      reads.map((read) =>
        this.llm.generateStructured({
          ...request,
          messages: [...messages, { role: 'assistant', content: read.assistantContent }, { role: 'user', content: correctionPrompt }],
        }),
      ),
    );
    const corrections = correctionResults.flatMap((result) => (result.status === 'fulfilled' ? [normalizeExtraction(result.value.output, fileHint)] : []));
    if (!corrections.length) {
      this.logger.warn('self-correction failed for every read, keeping the voted reading');
      return reading;
    }
    reading.extraction = applyCorrections(consensus.extraction, buildReadingConsensus(corrections).extraction, issues);
    reading.corrected = true;
    return reading;
  }
}

/** Copies the re-read values of the fields involved in failed checks onto the voted extraction. */
function applyCorrections(voted: BillExtraction, corrected: BillExtraction, issues: ConsistencyIssue[]): BillExtraction {
  const result = structuredClone(voted);
  for (const field of new Set(issues.flatMap((issue) => issue.fields))) {
    (result as unknown as Record<string, unknown>)[field] = structuredClone(corrected[field]);
  }
  if (result.bill_month) result.history_includes_current_month = result.usage_history.some((entry) => entry.month === result.bill_month);
  return result;
}
