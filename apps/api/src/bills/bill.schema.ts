import type {
  BillExplanation,
  BillExtraction,
  BillFacts,
  BillSource,
  BillStatus,
  ErrorCode,
  ExplanationLanguage,
  Level1Result,
} from '@bill-decoder/contracts';
import { Schema, type Types } from 'mongoose';

export const BILL_MODEL = 'Bill';

export interface BillRecord {
  billId: string;
  source: BillSource;
  fileName: string;
  mimeType: string;
  imagePath: string;
  sha256?: string;
  width?: number;
  height?: number;
  status: BillStatus;
  error?: { code: ErrorCode; message: string } | null;
  level1?: Level1Result;
  extraction?: BillExtraction;
  facts?: BillFacts;
  warnings: string[];
  corrected?: boolean;
  model?: string;
  durationMs?: number;
  explanations?: Partial<Record<ExplanationLanguage, BillExplanation>>;
  qa: { question: string; answer: string; createdAt: Date }[];
  createdAt: Date;
  updatedAt: Date;
}

export type BillRecordWithId = BillRecord & { _id: Types.ObjectId };

export const BillSchema = new Schema<BillRecord>(
  {
    billId: { type: String, required: true, index: true },
    source: { type: String, enum: ['upload', 'sample', 'batch'], default: 'upload' },
    fileName: String,
    mimeType: String,
    imagePath: String,
    sha256: { type: String, index: true },
    width: Number,
    height: Number,
    status: { type: String, enum: ['processing', 'ready', 'error'], default: 'processing' },
    error: { code: String, message: String },
    level1: Schema.Types.Mixed,
    extraction: Schema.Types.Mixed,
    facts: Schema.Types.Mixed,
    warnings: [String],
    corrected: Boolean,
    model: String,
    durationMs: Number,
    explanations: Schema.Types.Mixed,
    qa: [{ question: String, answer: String, createdAt: { type: Date, default: Date.now } }],
  },
  { timestamps: true },
);
