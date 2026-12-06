import { PipeTransform } from '@nestjs/common';
import type * as z from 'zod/v4';
import { AppError } from '../errors/app-error';

/** Validates a request body/param against a zod schema and returns the parsed value. */
export class ZodValidationPipe<TSchema extends z.ZodType> implements PipeTransform<unknown, z.infer<TSchema>> {
  constructor(private readonly schema: TSchema) {}

  transform(value: unknown): z.infer<TSchema> {
    const result = this.schema.safeParse(value ?? {});
    if (!result.success) {
      const details = result.error.issues.map((issue) => (issue.path.length ? `${issue.path.join('.')}: ` : '') + issue.message);
      throw new AppError('BAD_REQUEST', details.join('; '), 400);
    }
    return result.data;
  }
}
