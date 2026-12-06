import type { BillResponse, DatasetName, SampleBill } from '@bill-decoder/contracts';
import { Inject, Injectable } from '@nestjs/common';
import fs from 'node:fs/promises';
import path from 'node:path';
import { BillsService } from '../bills/bills.service';
import { AppError } from '../common/errors/app-error';
import { BILL_IMAGE_PATTERN, mimeTypeFromFileName } from '../common/utils/files';
import { appConfig } from '../config/app.config';

export const DATASETS: readonly DatasetName[] = ['train', 'test'];

/** The challenge's own bill images (train/bills and test/bills), offered as one-click samples. */
@Injectable()
export class SamplesService {
  constructor(@Inject(BillsService) private readonly billsService: BillsService) {}

  async listSamples(): Promise<SampleBill[]> {
    const samples: SampleBill[] = [];
    for (const set of DATASETS) {
      const files = await fs.readdir(this.billsDir(set)).catch(() => [] as string[]);
      for (const name of files.filter((file) => BILL_IMAGE_PATTERN.test(file)).sort()) {
        samples.push({ set, name, billId: path.parse(name).name, url: `/api/samples/${set}/${encodeURIComponent(name)}` });
      }
    }
    return samples;
  }

  /** Absolute path of a sample image; rejects anything outside the dataset folders. */
  async resolveSamplePath(set: string, name: string): Promise<string> {
    if (!DATASETS.includes(set as DatasetName) || !BILL_IMAGE_PATTERN.test(name) || name !== path.basename(name)) {
      throw new AppError('NOT_FOUND', 'Sample not found.', 404);
    }
    const samplePath = path.join(this.billsDir(set as DatasetName), name);
    await fs.access(samplePath).catch(() => {
      throw new AppError('NOT_FOUND', 'Sample not found.', 404);
    });
    return samplePath;
  }

  async analyzeSample(set: string, name: string): Promise<BillResponse> {
    const samplePath = await this.resolveSamplePath(set, name);
    const buffer = await fs.readFile(samplePath);
    return this.billsService.createFromImage({ buffer, originalname: name, mimetype: mimeTypeFromFileName(name) }, 'sample');
  }

  private billsDir(set: DatasetName): string {
    return path.join(appConfig.dataDir, set, 'bills');
  }
}
