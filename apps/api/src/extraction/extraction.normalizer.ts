import type { BillExtraction, Provider, UsageHistoryEntry } from '@bill-decoder/contracts';
import { fromMonthIndex, parseBillDate, parseBillMonth, toMonthIndex } from '../common/utils/bill-dates';
import { parseAmount } from '../common/utils/numbers';

const NUMERIC_FIELDS = [
  'sanctioned_load_kw', 'previous_reading', 'current_reading', 'units_consumed', 'total_charges', 'total_taxes',
  'current_bill', 'arrears', 'payable_within_due_date', 'payable_after_due_date', 'multiplying_factor',
] as const satisfies readonly (keyof BillExtraction)[];

/**
 * Summary rows ("Total Electricity Charges", "Net Electricity Charges", "Grand Total", ...) are not line items.
 * "Total FPA" is the exception: on LESCO/IESCO bills it is the only fuel-adjustment line.
 */
const SUMMARY_ROW_PATTERN = /\b(total|net|grand|sub[\s-]?total|current bill|payable)\b/i;
const isSummaryRow = (line: { label: string; type: string }) => line.type !== 'fpa' && SUMMARY_ROW_PATTERN.test(line.label);

/** "KESC_0008" -> KE, "LESCO_0005" -> LESCO, ... (K-Electric file names use KESC). */
export function providerFromFileName(fileName: string): Provider | null {
  const name = fileName.toUpperCase();
  if (name.startsWith('KESC') || name.startsWith('KE')) return 'KE';
  if (name.startsWith('LESCO')) return 'LESCO';
  if (name.startsWith('IESCO')) return 'IESCO';
  return null;
}

/**
 * Cleans the raw model output in code: date/month formats, numbers and credit signs,
 * dropped zero lines, and the usage history (years, duplicates, order).
 */
export function normalizeExtraction(raw: BillExtraction, fileHint?: string): BillExtraction {
  const bill: BillExtraction = structuredClone(raw);
  if (!bill.provider && fileHint) bill.provider = providerFromFileName(fileHint);

  bill.bill_month = parseBillMonth(bill.bill_month);
  bill.reading_date = parseBillDate(bill.reading_date);
  bill.issue_date = parseBillDate(bill.issue_date);
  bill.due_date = parseBillDate(bill.due_date);
  for (const field of NUMERIC_FIELDS) bill[field] = parseAmount(bill[field]);

  bill.charges = bill.charges
    .map((line) => ({ ...line, amount: parseAmount(line.amount) ?? 0 }))
    .filter((line) => line.amount !== 0 && !isSummaryRow(line))
    .map((line) => (line.type === 'subsidy' && line.amount > 0 ? { ...line, amount: -line.amount } : line));
  bill.taxes = bill.taxes
    .map((line) => ({ ...line, amount: parseAmount(line.amount) ?? 0 }))
    .filter((line) => line.amount !== 0 && !isSummaryRow(line));
  bill.fpa_details = bill.fpa_details.map((detail) => ({ ...detail, reference_month: parseBillMonth(detail.reference_month) }));

  bill.usage_history = normalizeUsageHistory(bill.usage_history, bill.bill_month);
  if (bill.bill_month) bill.history_includes_current_month = bill.usage_history.some((entry) => entry.month === bill.bill_month);
  return bill;
}

/**
 * Normalises history months, fixes impossible years (a month after the bill month belongs to the previous year),
 * merges duplicate months (e.g. a usage row and a payment row) and sorts oldest first.
 */
function normalizeUsageHistory(history: UsageHistoryEntry[], billMonth: string | null): UsageHistoryEntry[] {
  const billMonthIndex = billMonth ? toMonthIndex(billMonth) : null;
  const byMonth = new Map<string, UsageHistoryEntry>();
  for (const entry of history) {
    let month = parseBillMonth(entry.month);
    if (!month) continue;
    if (billMonthIndex != null) {
      let index = toMonthIndex(month);
      while (index > billMonthIndex) index -= 12;
      while (billMonthIndex - index > 24) index += 12;
      month = fromMonthIndex(index);
    }
    const row: UsageHistoryEntry = {
      month,
      units: parseAmount(entry.units),
      bill_amount: parseAmount(entry.bill_amount),
      payment_amount: parseAmount(entry.payment_amount),
      payment_date: parseBillDate(entry.payment_date) ?? entry.payment_date ?? null,
    };
    const existing = byMonth.get(month);
    byMonth.set(
      month,
      existing
        ? {
            month,
            units: existing.units ?? row.units,
            bill_amount: existing.bill_amount ?? row.bill_amount,
            payment_amount: existing.payment_amount ?? row.payment_amount,
            payment_date: existing.payment_date ?? row.payment_date,
          }
        : row,
    );
  }
  return [...byMonth.values()].sort((a, b) => toMonthIndex(a.month) - toMonthIndex(b.month));
}
