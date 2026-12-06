import { Module } from '@nestjs/common';
import { provideModel } from '../database/database.module';
import { LLM_CACHE_MODEL, LlmCacheSchema } from './llm-cache.schema';
import { LlmCacheService } from './llm-cache.service';
import { LlmService } from './llm.service';

@Module({
  providers: [LlmService, LlmCacheService, provideModel(LLM_CACHE_MODEL, LlmCacheSchema)],
  exports: [LlmService, LlmCacheService],
})
export class LlmModule {}
