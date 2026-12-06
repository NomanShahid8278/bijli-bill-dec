import type { BillExplanation, BillResponse, BillSource, ExplanationLanguage, QaEntry } from '@bill-decoder/contracts';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { isValidObjectId, type Model } from 'mongoose';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { AnswersService } from '../answers/answers.service';
import { ExplanationsService } from '../answers/explanations.service';
import { AppError } from '../common/errors/app-error';
import { BILL_IMAGE_PATTERN, mimeTypeFromFileName } from '../common/utils/files';
import { appConfig } from '../config/app.config';
import { modelToken } from '../database/database.constants';
import { ExtractionService, type BillAnalysis } from '../extraction/extraction.service';
import { toBillResponse } from './bill.mapper';
import { BILL_MODEL, type BillRecord, type BillRecordWithId } from './bill.schema';

export interface UploadedImage {
  buffer: Buffer;
  originalname: string;
  mimetype?: string;
}

/** Fields stored once a bill has been analysed. */
function analysisFields(analysis: BillAnalysis) {
  return {
    sha256: analysis.sha256,
    width: analysis.width,
    height: analysis.height,
    level1: analysis.level1,
    extraction: analysis.extraction,
    facts: analysis.facts,
    warnings: analysis.warnings,
    corrected: analysis.corrected,
    model: analysis.model,
    durationMs: analysis.durationMs,
  };
}

/** Bill lifecycle: store the image, analyse it in the background, answer questions, explain lines. */
@Injectable()
export class BillsService {
  private readonly logger = new Logger(BillsService.name);

  constructor(
    @Inject(modelToken(BILL_MODEL)) private readonly bills: Model<BillRecord>,
    @Inject(ExtractionService) private readonly extraction: ExtractionService,
    @Inject(AnswersService) private readonly answers: AnswersService,
    @Inject(ExplanationsService) private readonly explanations: ExplanationsService,
  ) {}

  /** Saves the image, creates a "processing" bill and starts the analysis without waiting for it. */
  async createFromImage(file: UploadedImage | undefined, source: BillSource = 'upload'): Promise<BillResponse> {
    if (!file?.buffer?.length) throw new AppError('BAD_REQUEST', 'No file received. Choose a bill image to upload.', 400);
    const mimeType = file.mimetype || mimeTypeFromFileName(file.originalname);
    if (!mimeType.startsWith('image/') && !BILL_IMAGE_PATTERN.test(file.originalname)) {
      throw new AppError('UNSUPPORTED_FILE', 'Only image files (PNG, JPG, WEBP) are supported.', 415);
    }
    await fs.mkdir(appConfig.uploadDir, { recursive: true });
    const extension = path.extname(file.originalname) || '.png';
    const imagePath = path.join(appConfig.uploadDir, `${randomUUID()}${extension}`);
    await fs.writeFile(imagePath, file.buffer);
    const billId = path.basename(file.originalname, extension);

    const created = await this.bills.create({ billId, source, fileName: file.originalname, mimeType, imagePath, status: 'processing' });
    void this.runAnalysis(created.id, file.buffer, billId);
    return toBillResponse(created.toObject());
  }

  /** Re-runs the analysis of a bill that failed (e.g. after adding the API key). */
  async retryAnalysis(id: string): Promise<BillResponse> {
    const record = await this.findRecord(id);
    if (record.status === 'processing') return toBillResponse(record);
    const image = await fs.readFile(record.imagePath).catch(() => {
      throw new AppError('NOT_FOUND', 'The original image is no longer available. Upload it again.', 404);
    });
    await this.bills.updateOne({ _id: id }, { $set: { status: 'processing', error: null } });
    void this.runAnalysis(id, image, record.billId);
    return this.getBill(id);
  }

  /** Stores a bill analysed by the CSV generator, so generated results also appear in the app. */
  async saveBatchAnalysis(billId: string, imagePath: string, analysis: BillAnalysis): Promise<void> {
    await this.bills.updateOne(
      { billId, source: 'batch' },
      {
        $set: {
          billId,
          source: 'batch',
          fileName: path.basename(imagePath),
          mimeType: mimeTypeFromFileName(imagePath),
          imagePath,
          status: 'ready',
          error: null,
          ...analysisFields(analysis),
        },
      },
      { upsert: true },
    );
  }

  async listBills(): Promise<BillResponse[]> {
    const records = await this.bills
      .find({}, { extraction: 0, facts: 0, explanations: 0, qa: 0 })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean<BillRecordWithId[]>();
    return records.map(toBillResponse);
  }

  async getBill(id: string): Promise<BillResponse> {
    return toBillResponse(await this.findRecord(id));
  }

  async getImage(id: string): Promise<{ path: string; mimeType: string }> {
    const record = await this.findRecord(id);
    return { path: record.imagePath, mimeType: record.mimeType };
  }

  async askQuestion(id: string, question: string): Promise<QaEntry> {
    const record = await this.findAnalysedRecord(id);
    const { q1: answer } = await this.answers.answerQuestions(record, [{ id: 'q1', question }]);
    const entry = { question: question.trim(), answer, createdAt: new Date() };
    await this.bills.updateOne({ _id: id }, { $push: { qa: entry } });
    return { ...entry, createdAt: entry.createdAt.toISOString() };
  }

  async explainBill(id: string, language: ExplanationLanguage): Promise<BillExplanation> {
    const record = await this.findAnalysedRecord(id);
    const stored = record.explanations?.[language];
    if (stored) return stored;
    const explanation = await this.explanations.explainBill(record, language);
    await this.bills.updateOne({ _id: id }, { $set: { [`explanations.${language}`]: explanation } });
    return explanation;
  }

  async deleteBill(id: string): Promise<{ ok: true }> {
    const record = await this.findRecord(id);
    await this.bills.deleteOne({ _id: id });
    // Only uploaded copies are removed; batch/sample bills point at the challenge's own image files.
    if (record.imagePath?.startsWith(appConfig.uploadDir)) await fs.rm(record.imagePath, { force: true });
    return { ok: true };
  }

  private async runAnalysis(id: string, image: Buffer, billId: string): Promise<void> {
    try {
      const analysis = await this.extraction.analyzeBill(image, billId);
      await this.bills.updateOne({ _id: id }, { $set: { status: 'ready', ...analysisFields(analysis) } });
      this.logger.log(`${billId} analysed in ${analysis.durationMs}ms${analysis.cached ? ' (cached)' : ''}`);
    } catch (error) {
      const appError = error instanceof AppError ? error : new AppError('INTERNAL', (error as Error).message, 500);
      this.logger.warn(`${billId} failed: ${appError.code} ${appError.message}`);
      await this.bills.updateOne({ _id: id }, { $set: { status: 'error', error: { code: appError.code, message: appError.message } } });
    }
  }

  private async findRecord(id: string): Promise<BillRecordWithId> {
    if (!isValidObjectId(id)) throw new AppError('NOT_FOUND', 'Bill not found.', 404);
    const record = await this.bills.findById(id).lean<BillRecordWithId>();
    if (!record) throw new AppError('NOT_FOUND', 'Bill not found.', 404);
    return record;
  }

  private async findAnalysedRecord(id: string) {
    const record = await this.findRecord(id);
    if (record.status !== 'ready' || !record.level1 || !record.extraction || !record.facts) {
      throw new AppError('CONFLICT', 'This bill has not been analysed successfully yet.', 409);
    }
    return { ...record, level1: record.level1, extraction: record.extraction, facts: record.facts };
  }
}
