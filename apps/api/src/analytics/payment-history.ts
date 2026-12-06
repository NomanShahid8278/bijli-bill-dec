import type { BillExtraction, PaymentFacts, PaymentRow } from '@bill-decoder/contracts';
import { formatMonthLabel } from '../common/utils/bill-dates';
import { round2, sum } from '../common/utils/numbers';
import type { MonthlySeries } from './monthly-series';

/** Q8: which printed months were paid, unpaid or under-paid. */
export function summarizePayments(bill: BillExtraction, series: MonthlySeries): PaymentFacts {
  const rows: PaymentRow[] = [...series.records.entries()]
    .filter(([month]) => month !== series.billMonth)
    .filter(([, record]) => record.bill != null || record.payment != null)
    .map(([month, record]) => ({ month: formatMonthLabel(month), billed: record.bill, paid: record.payment, pay_date: record.paymentDate }));
  return {
    months_with_billing_or_payment_data: rows.length,
    rows,
    months_paid: rows.filter((row) => (row.paid ?? 0) > 0).length,
    months_without_payment: rows.filter((row) => !(row.paid ?? 0)).map((row) => row.month),
    months_paid_less_than_billed: rows
      .filter((row) => row.billed != null && (row.paid ?? 0) > 0 && row.paid! + 1 < row.billed)
      .map((row) => ({ month: row.month, billed: row.billed, paid: row.paid })),
    total_billed: round2(sum(rows.map((row) => row.billed ?? 0))),
    total_paid: round2(sum(rows.map((row) => row.paid ?? 0))),
    arrears_on_this_bill: bill.arrears,
    note: rows.length < 12 ? `Payment information is printed for only ${rows.length} month(s) on this bill.` : null,
  };
}
