import type {
  AverageUsageFacts,
  BillExtraction,
  MonthsAtValue,
  MonthUnits,
  PeakMonthFacts,
  RecentTrendFacts,
  SeasonalFacts,
  ThreeMonthTrend,
  YearOverYearFacts,
} from '@bill-decoder/contracts';
import { formatMonthLabel, shiftMonth } from '../common/utils/bill-dates';
import { mean, percentChange, round2, sum } from '../common/utils/numbers';
import type { MonthlySeries } from './monthly-series';

function monthsAtExtreme(months: MonthUnits[], pick: (...values: number[]) => number): MonthsAtValue | null {
  if (!months.length) return null;
  const units = pick(...months.map((month) => month.units));
  return { units, months: months.filter((month) => month.units === units).map((month) => month.label) };
}

/** Q2: highest (and lowest) month in the last 12 months. */
export function findPeakMonths(series: MonthlySeries): PeakMonthFacts {
  const previous12 = series.previous12Months();
  return {
    previous_12_months: monthsAtExtreme(previous12, Math.max),
    including_current_month: monthsAtExtreme(series.rolling12Months(), Math.max),
    lowest_previous_12_months: monthsAtExtreme(previous12, Math.min),
  };
}

/** Q5: this month vs the same month last year. */
export function compareWithSameMonthLastYear(bill: BillExtraction, series: MonthlySeries): YearOverYearFacts | null {
  const billMonth = bill.bill_month;
  const currentUnits = bill.units_consumed;
  if (!billMonth || currentUnits == null) return null;
  const lastYear = series.monthUnits(shiftMonth(billMonth, -12));
  return {
    current: { month: formatMonthLabel(billMonth), units: currentUnits },
    same_month_last_year: lastYear,
    difference_units: lastYear ? currentUnits - lastYear.units : null,
    difference_pct: lastYear ? percentChange(currentUnits, lastYear.units) : null,
    note: lastYear ? null : `The bill does not show units for ${formatMonthLabel(shiftMonth(billMonth, -12))}.`,
  };
}

/** Q6: average monthly units and how this month compares. */
export function computeAverageUsage(bill: BillExtraction, series: MonthlySeries): AverageUsageFacts {
  const previous12 = series.previous12Months();
  const currentUnits = bill.units_consumed;
  const previousAverage = mean(previous12.map((month) => month.units));
  const rollingAverage = mean(series.rolling12Months().map((month) => month.units));
  return {
    average_previous_12_months: previousAverage == null ? null : round2(previousAverage),
    months_used: previous12.length,
    total_units_previous_12_months: sum(previous12.map((month) => month.units)),
    current_units: currentUnits,
    current_vs_average_units: previousAverage == null || currentUnits == null ? null : round2(currentUnits - previousAverage),
    current_vs_average_pct: previousAverage == null || currentUnits == null ? null : percentChange(currentUnits, previousAverage),
    average_12_months_including_current: rollingAverage == null ? null : round2(rollingAverage),
  };
}

/** Q7: summer (Jun–Aug) vs winter (Dec–Feb), using the latest printed occurrence of each month. */
export function compareSummerWithWinter(series: MonthlySeries): SeasonalFacts {
  const summerSlots = series.latestOccurrences(['06', '07', '08']);
  const winterSlots = series.latestOccurrences(['12', '01', '02']);
  const summer = summerSlots.filter((month): month is MonthUnits => month != null);
  const winter = winterSlots.filter((month): month is MonthUnits => month != null);
  const summerTotal = sum(summer.map((month) => month.units));
  const winterTotal = sum(winter.map((month) => month.units));
  return {
    summer_months: summer,
    winter_months: winter,
    summer_missing: summerSlots.length - summer.length,
    winter_missing: winterSlots.length - winter.length,
    summer_total: summer.length ? summerTotal : null,
    winter_total: winter.length ? winterTotal : null,
    summer_avg_per_month: summer.length ? round2(summerTotal / summer.length) : null,
    winter_avg_per_month: winter.length ? round2(winterTotal / winter.length) : null,
    total_difference: summer.length === 3 && winter.length === 3 ? summerTotal - winterTotal : null,
    avg_monthly_difference: summer.length && winter.length ? round2(summerTotal / summer.length - winterTotal / winter.length) : null,
    ratio_summer_to_winter:
      summer.length && winter.length && winterTotal ? round2(summerTotal / summer.length / (winterTotal / winter.length)) : null,
  };
}

function describeThreeMonthTrend(months: (MonthUnits | null)[]): ThreeMonthTrend | null {
  if (months.length !== 3 || months.some((month) => month == null)) return null;
  const [first, middle, last] = months as MonthUnits[];
  const steps = [middle.units - first.units, last.units - middle.units];
  return {
    months: months as MonthUnits[],
    direction_first_to_last: last.units > first.units ? 'up' : last.units < first.units ? 'down' : 'flat',
    change_units: last.units - first.units,
    change_pct: percentChange(last.units, first.units),
    month_to_month_changes: steps,
    consistent: (steps[0] > 0 && steps[1] > 0) || (steps[0] < 0 && steps[1] < 0),
  };
}

/** Q9: direction over the last 3 months (with and without the bill month). */
export function computeRecentTrend(series: MonthlySeries): RecentTrendFacts {
  const window = (offsets: number[]) =>
    offsets.map((offset) => {
      const month = series.relativeMonth(offset);
      return month ? series.monthUnits(month) : null;
    });
  return {
    including_bill_month: describeThreeMonthTrend(window([-2, -1, 0])),
    three_history_months_before_bill_month: describeThreeMonthTrend(window([-3, -2, -1])),
  };
}
