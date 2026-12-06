import type { BatchItemStatus, BatchJobStatus, DatasetName } from '@bill-decoder/contracts';
import { Schema, type Types } from 'mongoose';

export const BATCH_JOB_MODEL = 'BatchJob';

export interface BatchJobRecord {
  status: BatchJobStatus;
  dataset: DatasetName;
  billsDir: string;
  outputDir: string;
  total: number;
  done: number;
  failed: number;
  items: { billId: string; status: BatchItemStatus; message?: string | null }[];
  logs: string[];
  error?: string | null;
  finishedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type BatchJobRecordWithId = BatchJobRecord & { _id: Types.ObjectId };

export const BatchJobSchema = new Schema<BatchJobRecord>(
  {
    status: { type: String, enum: ['running', 'done', 'error'], default: 'running' },
    dataset: { type: String, enum: ['train', 'test'], default: 'test' },
    billsDir: String,
    outputDir: String,
    total: Number,
    done: { type: Number, default: 0 },
    failed: { type: Number, default: 0 },
    items: [{ billId: String, status: String, message: String }],
    logs: [String],
    error: String,
    finishedAt: Date,
  },
  { timestamps: true },
);
