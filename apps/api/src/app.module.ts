import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import fs from 'node:fs';
import { AnswersModule } from './answers/answers.module';
import { BatchModule } from './batch/batch.module';
import { BillsModule } from './bills/bills.module';
import { appConfig } from './config/app.config';
import { DatabaseModule } from './database/database.module';
import { ExtractionModule } from './extraction/extraction.module';
import { HealthModule } from './health/health.module';
import { LlmModule } from './llm/llm.module';
import { SamplesModule } from './samples/samples.module';

/** Serves the built web app (apps/web/dist) from the API when it exists, for single-process production runs. */
const webAppModules = fs.existsSync(appConfig.webDistDir)
  ? [ServeStaticModule.forRoot({ rootPath: appConfig.webDistDir, exclude: ['/api/{*path}'] })]
  : [];

@Module({
  imports: [
    DatabaseModule,
    LlmModule,
    ExtractionModule,
    AnswersModule,
    BillsModule,
    SamplesModule,
    BatchModule,
    HealthModule,
    ...webAppModules,
  ],
})
export class AppModule {}
