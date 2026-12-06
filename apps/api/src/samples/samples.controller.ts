import type { BillResponse, SampleBill } from '@bill-decoder/contracts';
import { Controller, Get, Inject, Param, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { mimeTypeFromFileName } from '../common/utils/files';
import { SamplesService } from './samples.service';

@Controller('samples')
export class SamplesController {
  constructor(@Inject(SamplesService) private readonly samplesService: SamplesService) {}

  @Get()
  list(): Promise<SampleBill[]> {
    return this.samplesService.listSamples();
  }

  @Get(':set/:name')
  async image(@Param('set') set: string, @Param('name') name: string, @Res() response: Response): Promise<void> {
    const samplePath = await this.samplesService.resolveSamplePath(set, name);
    response.type(mimeTypeFromFileName(name)).sendFile(samplePath);
  }

  @Post(':set/:name/analyze')
  analyze(@Param('set') set: string, @Param('name') name: string): Promise<BillResponse> {
    return this.samplesService.analyzeSample(set, name);
  }
}
