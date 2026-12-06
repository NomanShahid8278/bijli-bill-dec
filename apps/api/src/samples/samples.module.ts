import { Module } from '@nestjs/common';
import { BillsModule } from '../bills/bills.module';
import { SamplesController } from './samples.controller';
import { SamplesService } from './samples.service';

@Module({
  imports: [BillsModule],
  controllers: [SamplesController],
  providers: [SamplesService],
})
export class SamplesModule {}
