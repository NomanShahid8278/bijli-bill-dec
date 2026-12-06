import type { HealthResponse } from '@bill-decoder/contracts';
import { Controller, Get, Inject } from '@nestjs/common';
import type { Connection } from 'mongoose';
import { appConfig } from '../config/app.config';
import { DATABASE_CONNECTION } from '../database/database.constants';

@Controller('health')
export class HealthController {
  constructor(@Inject(DATABASE_CONNECTION) private readonly connection: Connection) {}

  @Get()
  check(): HealthResponse {
    return {
      ok: true,
      db: this.connection.readyState === 1 ? 'connected' : 'disconnected',
      provider: appConfig.modelProvider,
      model: appConfig.modelName,
      apiKeyConfigured: Boolean(appConfig.apiKey),
    };
  }
}
