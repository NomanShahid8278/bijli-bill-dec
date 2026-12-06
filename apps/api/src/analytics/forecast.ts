import type { NextMonthForecast } from '@bill-decoder/contracts';
import { formatMonthLabel, shiftMonth, toMonthIndex } from '../common/utils/bill-dates';
import { mean, round2, sum } from '../common/utils/numbers';
import type { MonthlySeries } from './monthly-series';

/** Least-squares linear trend over the rolling 12 months, extrapolated to `targetMonth`. */
function linearTrendEstimate(series: MonthlySeries, targetMonth: string): number | null {
  const months = series.rolling12Months();
  if (months.length < 6) return null;
  const xs = months.map((month) => toMonthIndex(month.month));
  const ys = months.map((month) => month.units);
  const meanX = mean(xs)!;
  const meanY = mean(ys)!;
  const sumSquaresX = sum(xs.map((x) => (x - meanX) ** 2));
  const slope = sumSquaresX ? sum(xs.map((x, i) => (x - meanX) * (ys[i] - meanY))) / sumSquaresX : 0;
  return Math.max(0, Math.round(meanY + slope * (toMonthIndex(targetMonth) - meanX)));
}

/**
 * Q10: next month's units. Primary method is seasonal (same month last year scaled by how recent months compare
 * with the same months a year earlier); fall-backs and alternative estimates are reported alongside.
 */
export function forecastNextMonth(series: MonthlySeries): NextMonthForecast | null {
  const billMonth = series.billMonth;
  if (!billMonth) return null;
  const nextMonth = shiftMonth(billMonth, 1);
  const nextMonthLastYear = series.monthUnits(shiftMonth(nextMonth, -12));
  const recent = [-2, -1, 0].map((offset) => series.unitsAt(shiftMonth(billMonth, offset)));
  const yearAgo = [-14, -13, -12].map((offset) => series.unitsAt(shiftMonth(billMonth, offset)));

  // Year-over-year ratio from recent months that also have a printed value a year earlier (needs >= 2 pairs).
  const pairs = recent
    .map((units, i) => [units, yearAgo[i]] as const)
    .filter((pair): pair is readonly [number, number] => pair[0] != null && pair[1] != null);
  let yearOverYearRatio: number | null = null;
  if (pairs.length >= 2) {
    const yearAgoTotal = sum(pairs.map(([, units]) => units));
    yearOverYearRatio = yearAgoTotal ? sum(pairs.map(([units]) => units)) / yearAgoTotal : null;
  }

  const seasonalEstimate = nextMonthLastYear && yearOverYearRatio != null ? Math.round(nextMonthLastYear.units * yearOverYearRatio) : null;
  const linearEstimate = linearTrendEstimate(series, nextMonth);
  const threeMonthAverage = recent.every((units) => units != null) ? Math.round(mean(recent as number[])!) : null;
  const blendedEstimate = nextMonthLastYear && threeMonthAverage != null ? Math.round((nextMonthLastYear.units + threeMonthAverage) / 2) : null;
  const rollingAverage = mean(series.rolling12Months().map((month) => month.units));

  const estimate = seasonalEstimate ?? blendedEstimate ?? nextMonthLastYear?.units ?? threeMonthAverage ?? linearEstimate;
  const method =
    seasonalEstimate != null
      ? `seasonal: units in ${nextMonthLastYear!.label} (${nextMonthLastYear!.units}) x ratio of recent months to the same months a year earlier (${round2(yearOverYearRatio!)}, from ${pairs.length} month pairs)`
      : blendedEstimate != null
        ? `average of the same month last year (${nextMonthLastYear!.label}: ${nextMonthLastYear!.units} units, captures season) and the last-3-month average (${threeMonthAverage} units, captures your current level); a year-over-year ratio could not be computed because the bill does not print enough year-earlier months`
        : nextMonthLastYear
          ? `seasonal: same month last year (${nextMonthLastYear.label}) = ${nextMonthLastYear.units} units`
          : threeMonthAverage != null
            ? 'average of the last 3 months'
            : 'linear trend over the last 12 months';

  return {
    next_month: formatMonthLabel(nextMonth),
    estimate_units: estimate,
    method,
    same_month_last_year: nextMonthLastYear,
    recent_vs_year_ago_ratio: yearOverYearRatio == null ? null : round2(yearOverYearRatio),
    alt_linear_trend_estimate: linearEstimate,
    alt_last_3_month_average: threeMonthAverage,
    alt_12_month_average: rollingAverage == null ? null : Math.round(rollingAverage),
  };
}
