import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { ApiErrorBody, ErrorCode } from '@bill-decoder/contracts';
import type { Response } from 'express';
import { AppError } from './app-error';

/** Turns every thrown error into the `{ error: { code, message, hint? } }` response shape. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const send = (status: number, code: ErrorCode, message: string, hint?: string) =>
      response.status(status).json({ error: { code, message, hint } } satisfies ApiErrorBody);

    if (exception instanceof AppError) {
      send(exception.status, exception.code, exception.message, exception.hint);
      return;
    }
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const message = typeof body === 'string' ? body : ((body as { message?: unknown }).message ?? exception.message);
      send(status, status === 404 ? 'NOT_FOUND' : status === 413 ? 'BAD_REQUEST' : 'BAD_REQUEST', [message].flat().join('; '));
      return;
    }
    this.logger.error(exception instanceof Error ? (exception.stack ?? exception.message) : String(exception));
    send(500, 'INTERNAL', exception instanceof Error ? exception.message : 'Unexpected server error');
  }
}
