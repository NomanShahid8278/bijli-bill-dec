import type { BillExtraction, BillFacts } from '@bill-decoder/contracts';
import { formatMonthLabel, toMonthIndex } from '../common/utils/bill-dates';
import { round2 } from '../common/utils/numbers';
import { summarizeFuelAdjustment, summarizeLatePayment } from './charge-facts';
import { costPerUnit, estimateMonthlySetAside, estimateSameUnitsBill } from './cost-estimates';
import { forecastNextMonth } from './forecast';
import { MonthlySeries } from './monthly-series';
import { summarizePayments } from './payment-history';
import { compareSummerWithWinter, compareWithSameMonthLastYear, computeAverageUsage, computeRecentTrend, findPeakMonths } from './usage-metrics';

/**
 * Deterministic analytics over an extracted bill. All arithmetic behind Level 2 answers happens here, in code;
 * the model only phrases answers from these facts. Key names and order are part of the answer prompt.
 */
export function computeBillFacts(bill: BillExtraction): BillFacts {
  const series = new MonthlySeries(bill);
  const rate = costPerUnit(bill);
  return {
    bill_month: bill.bill_month ? formatMonthLabel(bill.bill_month) : null,
    current_units: bill.units_consumed,
    current_bill: bill.current_bill,
    cost_per_unit_this_bill: rate == null ? null : round2(rate),
    history_coverage: {
      history_months_printed: bill.usage_history.map((entry) => entry.month),
      history_includes_bill_month: bill.history_includes_current_month,
      previous_12_months_available: series.previous12Months().length,
    },
    monthly_units_series: [...series.records.entries()]
      .filter(([, record]) => record.units != null)
      .sort(([a], [b]) => toMonthIndex(a) - toMonthIndex(b))
      .map(([month, record]) => ({ month: formatMonthLabel(month), units: record.units, bill: record.bill, paid: record.payment })),
    net_metering: bill.net_metering,
    fuel_adjustment: summarizeFuelAdjustment(bill),
    late_payment: summarizeLatePayment(bill),
    highest_month: findPeakMonths(series),
    same_month_last_year: compareWithSameMonthLastYear(bill, series),
    average: computeAverageUsage(bill, series),
    summer_vs_winter: compareSummerWithWinter(series),
    payments: summarizePayments(bill, series),
    last_3_months_trend: computeRecentTrend(series),
    next_month_forecast: forecastNextMonth(series),
    spread_cost_evenly: estimateMonthlySetAside(bill, series),
    same_units_as_last_month: estimateSameUnitsBill(bill, series),
  };
}
