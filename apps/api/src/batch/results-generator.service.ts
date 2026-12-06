import { STANDARD_QUESTIONS, type BatchItemStatus, type Level1Result } from '@bill-decoder/contracts';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';
import fs from 'node:fs/promises';
import path from 'node:path';
import { AnswersService } from '../answers/answers.service';
import { BillsService } from '../bills/bills.service';
import { AppError } from '../common/errors/app-error';
import { BILL_IMAGE_PATTERN } from '../common/utils/files';
import { ExtractionService } from '../extraction/extraction.service';

export interface ProgressEvent {
  billId: string;
  status: Exclude<BatchItemStatus, 'pending'>;
  message?: string;
}

export interface GenerateResultsOptions {
  billsDir: string;
  /** Folder with the level1.csv / level2.csv templates. Without it, rows are built from the images. */
  templatesDir?: string;
  outputDir: string;
  concurrency?: number;
  onProgress?: (event: ProgressEvent) => void;
}

export interface GenerateResultsSummary {
  level1Path: string;
  level2Path: string;
  level1Rows: number;
  level2Rows: number;
  failures: Record<string, string>;
}

type CsvRow = Record<string, string>;

const EMPTY_LEVEL1: Level1Result = {
  provider: null, tariff: null, sanctioned_load_kw: null, bill_month: null, reading_date: null, issue_date: null,
  due_date: null, previous_reading: null, current_reading: null, units_consumed: null, charges: [], total_charges: null,
  taxes: [], total_taxes: null, current_bill: null, arrears: null, payable_within_due_date: null, payable_after_due_date: null,
};

/** Errors that would fail every bill the same way: stop early instead of producing identical failures. */
const FATAL_ERROR_CODES = new Set(['MISSING_API_KEY', 'INVALID_API_KEY']);
/** Errors worth one more attempt at the end of the run (network blips, rate limits, malformed model output). */
const TRANSIENT_ERROR_CODES = new Set(['MODEL_UNREACHABLE', 'RATE_LIMITED', 'MODEL_ERROR']);
const RETRY_DELAY_MS = 10_000;

/**
 * Writes level1.csv and level2.csv for a folder of bills using exactly the same extraction and answering
 * services as the web app. Template columns and row order are preserved; no cell is left empty.
 */
@Injectable()
export class ResultsGeneratorService {
  private readonly logger = new Logger(ResultsGeneratorService.name);

  constructor(
    @Inject(ExtractionService) private readonly extraction: ExtractionService,
    @Inject(AnswersService) private readonly answers: AnswersService,
    @Inject(BillsService) private readonly billsService: BillsService,
  ) {}

  async generate(options: GenerateResultsOptions): Promise<GenerateResultsSummary> {
    const imageFiles = await this.listBillImages(options.billsDir);
    const imageByBillId = new Map(imageFiles.map((file) => [path.parse(file).name, file]));

    const level1Template = (await readCsv(options.templatesDir && path.join(options.templatesDir, 'level1.csv'))) ??
      [...imageByBillId.keys()].map((billId) => ({ bill_id: billId, json: '' }));
    const level2Template = (await readCsv(options.templatesDir && path.join(options.templatesDir, 'level2.csv'))) ??
      [...imageByBillId.keys()].flatMap((billId) =>
        STANDARD_QUESTIONS.map((question, i) => ({ bill_id: billId, question_id: `Q${i + 1}`, question, answer: '' })),
      );

    const billIds = [...new Set([...level1Template.map((row) => row.bill_id), ...level2Template.map((row) => row.bill_id)])];
    const level1ByBill = new Map<string, Level1Result>();
    const answerByQuestion = new Map<string, string>(); // key: `${billId}|${questionId}`
    const failures = new Map<string, string>();
    const transientFailures = new Set<string>();
    let fatalError: unknown = null;

    const processBill = async (billId: string) => {
      options.onProgress?.({ billId, status: 'start' });
      try {
        const fileName = imageByBillId.get(billId);
        if (!fileName) throw new AppError('NOT_FOUND', `Image for ${billId} not found in ${options.billsDir}`, 404);
        const imagePath = path.join(options.billsDir, fileName);
        const analysis = await this.extraction.analyzeBill(await fs.readFile(imagePath), billId);
        level1ByBill.set(billId, analysis.level1);

        const questions = level2Template.filter((row) => row.bill_id === billId).map((row) => ({ id: row.question_id, question: row.question }));
        const answers = await this.answers.answerQuestions(analysis, questions, analysis.sha256);
        for (const [questionId, answer] of Object.entries(answers)) answerByQuestion.set(`${billId}|${questionId}`, answer);

        await this.billsService
          .saveBatchAnalysis(billId, imagePath, analysis)
          .catch((error: Error) => this.logger.warn(`could not save ${billId}: ${error.message}`));
        options.onProgress?.({ billId, status: 'done', message: analysis.warnings.length ? `${analysis.warnings.length} warning(s)` : undefined });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        failures.set(billId, message);
        if (error instanceof AppError && TRANSIENT_ERROR_CODES.has(error.code)) transientFailures.add(billId);
        options.onProgress?.({ billId, status: 'error', message });
        if (error instanceof AppError && FATAL_ERROR_CODES.has(error.code)) fatalError ??= error;
      }
    };
    // After a fatal error, workers stop taking new bills but let in-flight bills finish.
    await runWithConcurrency(billIds, options.concurrency ?? 3, processBill, () => fatalError != null);
    if (fatalError) throw fatalError;

    // One more attempt for bills that failed for transient reasons, so a network blip does not leave empty rows.
    const retryBillIds = [...transientFailures];
    if (retryBillIds.length) {
      this.logger.warn(`Retrying ${retryBillIds.length} bill(s) after transient errors: ${retryBillIds.join(', ')}`);
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
      for (const billId of retryBillIds) {
        failures.delete(billId);
        transientFailures.delete(billId);
      }
      await runWithConcurrency(retryBillIds, options.concurrency ?? 3, processBill, () => fatalError != null);
      if (fatalError) throw fatalError;
    }

    const level1Rows = level1Template.map((row) => ({ bill_id: row.bill_id, json: JSON.stringify(level1ByBill.get(row.bill_id) ?? EMPTY_LEVEL1) }));
    const level2Rows = level2Template.map((row) => ({
      ...row,
      answer:
        answerByQuestion.get(`${row.bill_id}|${row.question_id}`) ??
        `Sorry, this bill could not be processed, so the question cannot be answered (${failures.get(row.bill_id) ?? 'unknown error'}).`,
    }));

    await fs.mkdir(options.outputDir, { recursive: true });
    const level1Path = path.join(options.outputDir, 'level1.csv');
    const level2Path = path.join(options.outputDir, 'level2.csv');
    await fs.writeFile(level1Path, stringify(level1Rows, { header: true, columns: Object.keys(level1Template[0] ?? { bill_id: 1, json: 1 }) }), 'utf8');
    await fs.writeFile(
      level2Path,
      stringify(level2Rows, { header: true, columns: Object.keys(level2Template[0] ?? { bill_id: 1, question_id: 1, question: 1, answer: 1 }) }),
      'utf8',
    );
    return { level1Path, level2Path, level1Rows: level1Rows.length, level2Rows: level2Rows.length, failures: Object.fromEntries(failures) };
  }

  private async listBillImages(billsDir: string): Promise<string[]> {
    const files = await fs.readdir(billsDir).catch(() => {
      throw new AppError('BAD_REQUEST', `Bills folder not found: ${billsDir}`, 400);
    });
    const images = files.filter((file) => BILL_IMAGE_PATTERN.test(file)).sort();
    if (!images.length) throw new AppError('BAD_REQUEST', `No bill images (.png/.jpg) in ${billsDir}`, 400);
    return images;
  }
}

async function readCsv(filePath?: string): Promise<CsvRow[] | null> {
  if (!filePath) return null;
  const text = await fs.readFile(filePath, 'utf8').catch(() => null);
  if (text == null) return null;
  return parse(text.replace(/^﻿/, ''), { columns: true, skip_empty_lines: true }) as CsvRow[];
}

/** Runs `task` over `items` with at most `limit` in flight; stops picking new items once `shouldStop()` is true. */
async function runWithConcurrency<T>(items: T[], limit: number, task: (item: T) => Promise<void>, shouldStop: () => boolean): Promise<void> {
  const queue = [...items];
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (queue.length && !shouldStop()) await task(queue.shift()!);
  });
  await Promise.all(workers);
}
