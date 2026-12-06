import { Module } from '@nestjs/common';
import { LlmModule } from '../llm/llm.module';
import { AnswersService } from './answers.service';
import { ExplanationsService } from './explanations.service';

@Module({
  imports: [LlmModule],
  providers: [AnswersService, ExplanationsService],
  exports: [AnswersService, ExplanationsService],
})
export class AnswersModule {}
