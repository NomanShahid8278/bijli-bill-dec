import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { AppModule } from '../app.module';
import { ResultsGeneratorService } from '../batch/results-generator.service';
import { appConfig } from '../config/app.config';
import { LlmCacheService } from '../llm/llm-cache.service';

/**
 * Generates level1.csv + level2.csv for a folder of bills (npm run solve).
 *   npm run solve -- --bills test/bills --templates test/csv --out output [--concurrency 3] [--no-cache]
 * Paths are relative to the challenge root folder (the parent of source/).
 */
async function main() {
  const { values } = parseArgs({
    options: {
      bills: { type: 'string', default: 'test/bills' },
      templates: { type: 'string', default: 'test/csv' },
      out: { type: 'string', default: 'output' },
      concurrency: { type: 'string' },
      'no-cache': { type: 'boolean', default: false },
    },
  });
  const fromRoot = (relativePath: string) => path.resolve(appConfig.dataDir, relativePath);
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['log', 'warn', 'error'] });
  if (values['no-cache']) app.get(LlmCacheService).enabled = false;
  const logger = new Logger('solve');
  const startedAt = Date.now();
  let exitCode = 0;
  try {
    const summary = await app.get(ResultsGeneratorService).generate({
      billsDir: fromRoot(values.bills!),
      templatesDir: fromRoot(values.templates!),
      outputDir: fromRoot(values.out!),
      concurrency: values.concurrency ? Number(values.concurrency) : appConfig.batchConcurrency,
      onProgress: (event) => logger.log(`${event.billId.padEnd(12)} ${event.status}${event.message ? ` — ${event.message}` : ''}`),
    });
    logger.log(`level1.csv: ${summary.level1Rows} rows -> ${summary.level1Path}`);
    logger.log(`level2.csv: ${summary.level2Rows} rows -> ${summary.level2Path}`);
    const failed = Object.keys(summary.failures);
    if (failed.length) logger.warn(`Failed bills: ${failed.join(', ')}`);
    logger.log(`Done in ${((Date.now() - startedAt) / 1000).toFixed(1)}s`);
    exitCode = failed.length ? 2 : 0;
  } catch (error) {
    logger.error((error as Error).message);
    exitCode = 1;
  } finally {
    await app.close(); // closes the MongoDB connection via DatabaseModule's shutdown hook
    process.exitCode = exitCode;
  }
}

void main();
