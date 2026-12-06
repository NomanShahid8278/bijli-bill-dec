import type { BillExtraction, Level1Result } from '@bill-decoder/contracts';

/** Projects an extraction onto the Level 1 JSON: exactly the required keys, in the required order. */
export function toLevel1Result(bill: BillExtraction): Level1Result {
  return {
    provider: bill.provider,
    tariff: bill.tariff?.trim() || null,
    sanctioned_load_kw: bill.sanctioned_load_kw,
    bill_month: bill.bill_month,
    reading_date: bill.reading_date,
    issue_date: bill.issue_date,
    due_date: bill.due_date,
    previous_reading: bill.previous_reading,
    current_reading: bill.current_reading,
    units_consumed: bill.units_consumed,
    charges: bill.charges.map((line) => ({ type: line.type, amount: line.amount })),
    total_charges: bill.total_charges,
    taxes: bill.taxes.map((line) => ({ type: line.type, amount: line.amount })),
    total_taxes: bill.total_taxes,
    current_bill: bill.current_bill,
    arrears: bill.arrears,
    payable_within_due_date: bill.payable_within_due_date,
    payable_after_due_date: bill.payable_after_due_date,
  };
}
