import type { BillExplanation, BillResponse, QaEntry } from '@bill-decoder/contracts';
import { Body, Controller, Delete, Get, Inject, Param, Post, Res, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import path from 'node:path';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { appConfig } from '../config/app.config';
import { BillsService, type UploadedImage } from './bills.service';
import { AskQuestionSchema, type AskQuestionDto } from './dto/ask-question.dto';
import { ExplainBillSchema, type ExplainBillDto } from './dto/explain-bill.dto';

@Controller('bills')
export class BillsController {
  constructor(@Inject(BillsService) private readonly billsService: BillsService) {}

  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: appConfig.maxUploadBytes } }))
  upload(@UploadedFile() file: UploadedImage | undefined): Promise<BillResponse> {
    return this.billsService.createFromImage(file);
  }

  @Get()
  list(): Promise<BillResponse[]> {
    return this.billsService.listBills();
  }

  @Get(':id')
  get(@Param('id') id: string): Promise<BillResponse> {
    return this.billsService.getBill(id);
  }

  @Get(':id/image')
  async image(@Param('id') id: string, @Res() response: Response): Promise<void> {
    const image = await this.billsService.getImage(id);
    response.type(image.mimeType).sendFile(path.resolve(image.path));
  }

  @Post(':id/ask')
  ask(@Param('id') id: string, @Body(new ZodValidationPipe(AskQuestionSchema)) body: AskQuestionDto): Promise<QaEntry> {
    return this.billsService.askQuestion(id, body.question);
  }

  @Post(':id/explain')
  explain(@Param('id') id: string, @Body(new ZodValidationPipe(ExplainBillSchema)) body: ExplainBillDto): Promise<BillExplanation> {
    return this.billsService.explainBill(id, body.lang);
  }

  @Post(':id/retry')
  retry(@Param('id') id: string): Promise<BillResponse> {
    return this.billsService.retryAnalysis(id);
  }

  @Delete(':id')
  remove(@Param('id') id: string): Promise<{ ok: true }> {
    return this.billsService.deleteBill(id);
  }
}
