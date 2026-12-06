import { Schema } from 'mongoose';

export const LLM_CACHE_MODEL = 'LlmCache';

export interface LlmCacheRecord {
  key: string;
  value: unknown;
}

export const LlmCacheSchema = new Schema<LlmCacheRecord>(
  {
    key: { type: String, unique: true, required: true },
    value: Schema.Types.Mixed,
  },
  { timestamps: true },
);
