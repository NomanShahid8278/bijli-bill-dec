import type { BillExtraction, BillFacts, Level1Result } from '@bill-decoder/contracts';

/** The parts of an analysed bill that answering and explaining need. */
export interface BillContext {
  level1: Level1Result;
  extraction: BillExtraction;
  facts: BillFacts;
}

/** The BILL + FACTS block placed at the start of every answer/explanation prompt (and prompt-cached). */
export function buildBillContextPrompt(context: BillContext): string {
  const { extraction } = context;
  const bill = {
    level1: context.level1,
    charge_lines: extraction.charges,
    tax_lines: extraction.taxes,
    tariff_category: extraction.tariff_category,
    late_payment: extraction.late_payment,
    fpa_details: extraction.fpa_details,
    net_metering: extraction.net_metering,
    usage_history: extraction.usage_history,
    notes: extraction.notes,
  };
  return `BILL:\n${JSON.stringify(bill)}\n\nFACTS:\n${JSON.stringify(context.facts)}`;
}
