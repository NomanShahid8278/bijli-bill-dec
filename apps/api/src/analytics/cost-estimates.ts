import type { BillExtraction, MonthlySetAsideFacts, SameUnitsFacts } from '@bill-decoder/contracts';
import { formatMonthLabel, shiftMonth } from '../common/utils/bill-dates';
import { round2, sum } from '../common/utils/numbers';
import type { MonthlySeries } from './monthly-series';

/** This bill's average cost per unit (current bill / units), or null when either is missing. */
export function costPerUnit(bill: BillExtraction): number | null {
  return bill.current_bill != null && bill.units_consumed ? bill.current_bill / bill.units_consumed : null;
}

/**
 * Q11: monthly amount to set aside to spread the yearly cost evenly. Uses printed bill amounts for the rolling
 * 12 months when at least 10 are printed; otherwise estimates from units x this bill's cost per unit.
 */
export function estimateMonthlySetAside(bill: BillExtraction, series: MonthlySeries): MonthlySetAsideFacts | null {
  if (!series.billMonth) return null;
  const months = Array.from({ length: 12 }, (_, i) => shiftMonth(series.billMonth!, i - 11)).map((month) => ({
    month,
    bill: series.records.get(month)?.bill ?? null,
    units: series.unitsAt(month),
  }));
  const withPrintedBill = months.filter((month) => month.bill != null);

  if (withPrintedBill.length >= 10) {
    const total = sum(withPrintedBill.map((month) => month.bill!));
    return {
      basis: 'printed bill amounts',
      months_used: withPrintedBill.map((month) => formatMonthLabel(month.month)),
      months_missing: months.filter((month) => month.bill == null).map((month) => formatMonthLabel(month.month)),
      total_billed: round2(total),
      monthly_set_aside: Math.round(total / withPrintedBill.length),
      highest_bill: Math.max(...withPrintedBill.map((month) => month.bill!)),
      lowest_bill: Math.min(...withPrintedBill.map((month) => month.bill!)),
    };
  }

  // Not enough printed amounts (e.g. KE prints only 3): estimate from units x this bill's average cost per unit.
  const rate = costPerUnit(bill);
  const withUnits = months.filter((month) => month.units != null);
  if (!withUnits.length || rate == null) return { basis: 'insufficient data', months_used: [] };
  const totalUnits = sum(withUnits.map((month) => month.units!));
  const estimatedAnnualCost = totalUnits * rate;
  return {
    basis: `ESTIMATE: 12-month units x this bill's average cost per unit (current bill ${bill.current_bill} / ${bill.units_consumed} units = PKR ${round2(rate)}/unit); printed bill amounts available for only ${withPrintedBill.length} month(s)`,
    months_used: withUnits.map((month) => formatMonthLabel(month.month)),
    total_units: totalUnits,
    estimated_annual_cost: Math.round(estimatedAnnualCost),
    monthly_set_aside: Math.round(estimatedAnnualCost / withUnits.length),
    printed_bill_amounts: withPrintedBill.map((month) => ({ month: formatMonthLabel(month.month), bill: month.bill })),
  };
}

/** Q12: bill for the same units as "last month" (both readings of the question). */
export function estimateSameUnitsBill(bill: BillExtraction, series: MonthlySeries): SameUnitsFacts | null {
  if (!bill.bill_month || bill.units_consumed == null) return null;
  const previousMonth = series.monthUnits(shiftMonth(bill.bill_month, -1));
  const rate = costPerUnit(bill);
  return {
    interpretation_a: {
      meaning: `"last month" = the billed month on this bill (${formatMonthLabel(bill.bill_month)}, ${bill.units_consumed} units)`,
      estimated_bill: bill.current_bill,
      note: "Same units as this bill -> roughly this bill's current charges (excluding arrears).",
    },
    interpretation_b: previousMonth
      ? {
          meaning: `"last month" = the month before the bill month (${previousMonth.label}, ${previousMonth.units} units)`,
          cost_per_unit_this_bill: rate == null ? null : round2(rate),
          estimated_bill: rate == null ? null : Math.round(previousMonth.units * rate),
          printed_bill_for_that_month: series.records.get(previousMonth.month)?.bill ?? null,
          method: "ESTIMATE: units x this bill's average cost per unit (current bill / units). Slab rates, taxes and FPA vary, so treat as approximate.",
        }
      : null,
  };
}
