import type { BillExtraction, FuelAdjustmentFacts, LatePaymentFacts } from '@bill-decoder/contracts';
import { round2, sum } from '../common/utils/numbers';

/** Q3: fuel price / fuel charge adjustment lines and the month they relate to. */
export function summarizeFuelAdjustment(bill: BillExtraction): FuelAdjustmentFacts {
  const fuelLines = bill.charges.filter((line) => line.type === 'fpa');
  return {
    fpa_charge_lines: fuelLines,
    details: bill.fpa_details,
    total_fpa_on_bill: round2(sum(fuelLines.map((line) => line.amount))),
  };
}

/** Q4: what is added when paying after the due date. */
export function summarizeLatePayment(bill: BillExtraction): LatePaymentFacts {
  return {
    due_date: bill.due_date,
    payable_within_due_date: bill.payable_within_due_date,
    payable_after_due_date_highest: bill.payable_after_due_date,
    extra_if_late_max:
      bill.payable_within_due_date != null && bill.payable_after_due_date != null
        ? round2(bill.payable_after_due_date - bill.payable_within_due_date)
        : null,
    printed_late_payment_lines: bill.late_payment,
  };
}
