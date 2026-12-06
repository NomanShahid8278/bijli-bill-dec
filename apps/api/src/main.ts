import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/errors/all-exceptions.filter';
import { appConfig } from './config/app.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { cors: true });
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();
  await app.listen(appConfig.port);

  const logger = new Logger('Bootstrap');
  logger.log(`API on http://localhost:${appConfig.port}/api  (model ${appConfig.modelName})`);
  if (!appConfig.apiKey) logger.warn('ANTHROPIC_API_KEY is not set — extraction and answers will return MISSING_API_KEY.');
}

bootstrap().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
