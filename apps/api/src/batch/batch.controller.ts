import type { BatchJobResponse, DatasetName, ResultFileName } from '@bill-decoder/contracts';
import { Body, Controller, Get, Inject, Param, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { AppError } from '../common/errors/app-error';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { BatchJobsService } from './batch-jobs.service';
import { StartBatchSchema, type StartBatchDto } from './dto/start-batch.dto';

const RESULT_FILES: readonly ResultFileName[] = ['level1.csv', 'level2.csv'];

@Controller('batch')
export class BatchController {
  constructor(@Inject(BatchJobsService) private readonly batchJobs: BatchJobsService) {}

  @Post()
  start(@Body(new ZodValidationPipe(StartBatchSchema)) body: StartBatchDto): Promise<BatchJobResponse> {
    return this.batchJobs.startJob(body.set);
  }

  @Get('latest')
  latest(): Promise<BatchJobResponse | null> {
    return this.batchJobs.getLatestJob();
  }

  @Get('files/:set/:name')
  async download(@Param('set') set: string, @Param('name') name: string, @Res() response: Response): Promise<void> {
    if (!RESULT_FILES.includes(name as ResultFileName) || (set !== 'test' && set !== 'train')) {
      throw new AppError('NOT_FOUND', 'File not found.', 404);
    }
    const filePath = await this.batchJobs.resolveResultFile(set as DatasetName, name as ResultFileName);
    response.download(filePath, name);
  }

  @Get(':id')
  get(@Param('id') id: string): Promise<BatchJobResponse> {
    return this.batchJobs.getJob(id);
  }
}
