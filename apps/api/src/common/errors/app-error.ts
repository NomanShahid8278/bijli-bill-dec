import type { ErrorCode } from '@bill-decoder/contracts';

/** An expected failure with a stable machine-readable code and a message safe to show to users. */
export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly status = 400,
    public readonly hint?: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}
