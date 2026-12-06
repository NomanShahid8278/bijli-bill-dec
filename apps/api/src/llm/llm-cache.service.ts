import { Inject, Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { Model } from 'mongoose';
import { appConfig } from '../config/app.config';
import { modelToken } from '../database/database.constants';
import { LLM_CACHE_MODEL, type LlmCacheRecord } from './llm-cache.schema';

/** Content-addressed store for model results, so re-runs on the same bill do not call the model again. */
@Injectable()
export class LlmCacheService {
  enabled = appConfig.llmCacheEnabled;

  constructor(@Inject(modelToken(LLM_CACHE_MODEL)) private readonly cache: Model<LlmCacheRecord>) {}

  /** Stable key from any JSON-serialisable parts (e.g. step name, pipeline version, model, image hash). */
  static createKey(...parts: unknown[]): string {
    return createHash('sha256').update(JSON.stringify(parts)).digest('hex');
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.enabled) return null;
    const entry = await this.cache.findOne({ key }).lean<LlmCacheRecord>();
    return (entry?.value as T | undefined) ?? null;
  }

  async set(key: string, value: unknown): Promise<void> {
    await this.cache.updateOne({ key }, { $set: { value } }, { upsert: true });
  }
}
