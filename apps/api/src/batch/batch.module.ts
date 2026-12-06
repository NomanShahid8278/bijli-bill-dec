import { Module } from '@nestjs/common';
import { AnswersModule } from '../answers/answers.module';
import { BillsModule } from '../bills/bills.module';
import { provideModel } from '../database/database.module';
import { ExtractionModule } from '../extraction/extraction.module';
import { BATCH_JOB_MODEL, BatchJobSchema } from './batch-job.schema';
import { BatchJobsService } from './batch-jobs.service';
import { BatchController } from './batch.controller';
import { ResultsGeneratorService } from './results-generator.service';

@Module({
  imports: [ExtractionModule, AnswersModule, BillsModule],
  controllers: [BatchController],
  providers: [ResultsGeneratorService, BatchJobsService, provideModel(BATCH_JOB_MODEL, BatchJobSchema)],
  exports: [ResultsGeneratorService],
})
export class BatchModule {}
