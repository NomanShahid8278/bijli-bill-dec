import { Module } from '@nestjs/common';
import { AnswersModule } from '../answers/answers.module';
import { provideModel } from '../database/database.module';
import { ExtractionModule } from '../extraction/extraction.module';
import { BillSchema, BILL_MODEL } from './bill.schema';
import { BillsController } from './bills.controller';
import { BillsService } from './bills.service';

@Module({
  imports: [ExtractionModule, AnswersModule],
  controllers: [BillsController],
  providers: [BillsService, provideModel(BILL_MODEL, BillSchema)],
  exports: [BillsService],
})
export class BillsModule {}
