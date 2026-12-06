import type { BillExtraction } from './extraction';
import type { BillFacts } from './bill-facts';
import type { Level1Result } from './level1';

/** HTTP request/response shapes shared by the API and the web app. */

export const ERROR_CODES = [
  'MISSING_API_KEY',
  'INVALID_API_KEY',
  'RATE_LIMITED',
  'MODEL_ERROR',
  'MODEL_REFUSED',
  'MODEL_UNREACHABLE',
  'UNREADABLE_IMAGE',
  'UNSUPPORTED_FILE',
  'NOT_A_BILL',
  'NOT_FOUND',
  'BAD_REQUEST',
  'CONFLICT',
  'DB_UNAVAILABLE',
  'INTERNAL',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export interface ApiErrorBody {
  error: { code: ErrorCode; message: string; hint?: string };
}

export type BillStatus = 'processing' | 'ready' | 'error';
export type BillSource = 'upload' | 'sample' | 'batch';

export interface QaEntry {
  question: string;
  answer: string;
  createdAt: string;
}

export type ExplanationLanguage = 'en' | 'ur';

export interface LineExplanation {
  label: string;
  section: 'charge' | 'tax' | 'total' | 'other';
  amount: number | null;
  explanation: string;
}

export interface BillExplanation {
  items: LineExplanation[];
  summary: string;
}

/** A bill as returned by GET /api/bills/:id (list responses omit extraction, facts and Q&A). */
export interface BillResponse {
  id: string;
  billId: string;
  source: BillSource;
  fileName: string;
  mimeType: string;
  imageUrl: string;
  status: BillStatus;
  error?: { code: ErrorCode; message: string } | null;
  level1?: Level1Result;
  extraction?: BillExtraction;
  facts?: BillFacts;
  warnings?: string[];
  corrected?: boolean;
  model?: string;
  durationMs?: number;
  qa?: QaEntry[];
  explanations?: Partial<Record<ExplanationLanguage, BillExplanation>>;
  createdAt: string;
  updatedAt: string;
}

export interface AskQuestionRequest {
  question: string;
}

export interface ExplainBillRequest {
  lang: ExplanationLanguage;
}

export type DatasetName = 'train' | 'test';

export interface SampleBill {
  set: DatasetName;
  name: string;
  billId: string;
  url: string;
}

export type BatchJobStatus = 'running' | 'done' | 'error';
export type BatchItemStatus = 'pending' | 'start' | 'done' | 'error';

export interface StartBatchRequest {
  set: DatasetName;
}

export interface BatchJobResponse {
  _id: string;
  status: BatchJobStatus;
  dataset: DatasetName;
  total: number;
  done: number;
  failed: number;
  items: { billId: string; status: BatchItemStatus; message?: string | null }[];
  logs: string[];
  error?: string | null;
  createdAt: string;
  finishedAt?: string | null;
}

export type ResultFileName = 'level1.csv' | 'level2.csv';

export interface HealthResponse {
  ok: boolean;
  db: 'connected' | 'disconnected';
  provider: string;
  model: string;
  apiKeyConfigured: boolean;
}
