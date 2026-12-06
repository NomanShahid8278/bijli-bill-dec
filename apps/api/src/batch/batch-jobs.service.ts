import type { BatchJobResponse, DatasetName, ResultFileName } from '@bill-decoder/contracts';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { isValidObjectId, type Model } from 'mongoose';
import fs from 'node:fs/promises';
import path from 'node:path';
import { AppError } from '../common/errors/app-error';
import { BILL_IMAGE_PATTERN } from '../common/utils/files';
import { appConfig } from '../config/app.config';
import { modelToken } from '../database/database.constants';
import { BATCH_JOB_MODEL, type BatchJobRecord, type BatchJobRecordWithId } from './batch-job.schema';
import { ResultsGeneratorService, type ProgressEvent } from './results-generator.service';

const toResponse = (record: BatchJobRecordWithId): BatchJobResponse =>
  ({ ...record, _id: String(record._id), createdAt: new Date(record.createdAt).toISOString() }) as unknown as BatchJobResponse;

/** Runs CSV generation as a background job (the "Generate results" button) and records its progress in MongoDB. */
@Injectable()
export class BatchJobsService {
  private readonly logger = new Logger(BatchJobsService.name);
  private isRunning = false;

  constructor(
    @Inject(ResultsGeneratorService) private readonly generator: ResultsGeneratorService,
    @Inject(modelToken(BATCH_JOB_MODEL)) private readonly jobs: Model<BatchJobRecord>,
  ) {}

  outputDirFor(dataset: DatasetName): string {
    // Training-set results stay out of the submission's output/ folder.
    return dataset === 'test' ? appConfig.outputDir : appConfig.trainOutputDir;
  }

  async startJob(dataset: DatasetName): Promise<BatchJobResponse> {
    if (this.isRunning) throw new AppError('CONFLICT', 'A batch run is already in progress.', 409);
    const billsDir = path.join(appConfig.dataDir, dataset, 'bills');
    const templatesDir = path.join(appConfig.dataDir, dataset, 'csv');
    const outputDir = this.outputDirFor(dataset);
    const images = (await fs.readdir(billsDir).catch(() => [] as string[])).filter((file) => BILL_IMAGE_PATTERN.test(file));

    const job = await this.jobs.create({
      dataset,
      billsDir,
      outputDir,
      total: images.length,
      items: images.map((file) => ({ billId: path.parse(file).name, status: 'pending' })),
    });
    const jobId = String(job._id);
    this.isRunning = true;
    void this.runJob(jobId, { billsDir, templatesDir, outputDir });
    return toResponse(job.toObject() as BatchJobRecordWithId);
  }

  async getLatestJob(): Promise<BatchJobResponse | null> {
    const record = await this.jobs.findOne().sort({ createdAt: -1 }).lean<BatchJobRecordWithId>();
    return record ? toResponse(record) : null;
  }

  async getJob(id: string): Promise<BatchJobResponse> {
    const record = isValidObjectId(id) ? await this.jobs.findById(id).lean<BatchJobRecordWithId>() : null;
    if (!record) throw new AppError('NOT_FOUND', 'Batch job not found.', 404);
    return toResponse(record);
  }

  async resolveResultFile(dataset: DatasetName, fileName: ResultFileName): Promise<string> {
    const filePath = path.join(this.outputDirFor(dataset), fileName);
    await fs.access(filePath).catch(() => {
      throw new AppError('NOT_FOUND', 'Not generated yet. Run "Generate results" first.', 404);
    });
    return filePath;
  }

  private async runJob(jobId: string, paths: { billsDir: string; templatesDir: string; outputDir: string }): Promise<void> {
    try {
      const summary = await this.generator.generate({
        ...paths,
        concurrency: appConfig.batchConcurrency,
        onProgress: (event) => void this.recordProgress(jobId, event),
      });
      await this.appendLog(jobId, `Wrote ${summary.level1Rows} rows to level1.csv and ${summary.level2Rows} rows to level2.csv`);
      await this.jobs.updateOne({ _id: jobId }, { $set: { status: 'done', finishedAt: new Date() } });
    } catch (error) {
      const message = (error as Error).message;
      this.logger.error(message);
      await this.jobs.updateOne({ _id: jobId }, { $set: { status: 'error', error: message, finishedAt: new Date() } });
    } finally {
      this.isRunning = false;
    }
  }

  private async recordProgress(jobId: string, event: ProgressEvent): Promise<void> {
    const counters = event.status === 'done' ? { done: 1 } : event.status === 'error' ? { failed: 1 } : {};
    await this.jobs.updateOne(
      { _id: jobId, 'items.billId': event.billId },
      { $set: { 'items.$.status': event.status, 'items.$.message': event.message ?? null }, $inc: counters },
    );
    await this.appendLog(jobId, `${event.billId}: ${event.status}${event.message ? ` — ${event.message}` : ''}`);
  }

  private async appendLog(jobId: string, line: string): Promise<void> {
    await this.jobs.updateOne({ _id: jobId }, { $push: { logs: `${new Date().toISOString().slice(11, 19)} ${line}` } });
  }
}
