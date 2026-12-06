import type { ChargeLine, FuelAdjustmentDetail, LatePaymentLine, NetMeteringInfo } from './extraction';

/**
 * Numbers computed in code from an extracted bill. They are given to the model so its
 * answers never depend on model arithmetic. Field names are part of the answer prompt.
 */
export interface MonthUnits {
  month: string;
  label: string;
  units: number;
}

export interface MonthsAtValue {
  units: number;
  months: string[];
}

export interface HistoryCoverage {
  history_months_printed: string[];
  history_includes_bill_month: boolean;
  previous_12_months_available: number;
}

export interface MonthlySeriesPoint {
  month: string;
  units: number | null;
  bill: number | null;
  paid: number | null;
}

export interface FuelAdjustmentFacts {
  fpa_charge_lines: ChargeLine[];
  details: FuelAdjustmentDetail[];
  total_fpa_on_bill: number;
}

export interface LatePaymentFacts {
  due_date: string | null;
  payable_within_due_date: number | null;
  payable_after_due_date_highest: number | null;
  extra_if_late_max: number | null;
  printed_late_payment_lines: LatePaymentLine[];
}

export interface PeakMonthFacts {
  previous_12_months: MonthsAtValue | null;
  including_current_month: MonthsAtValue | null;
  lowest_previous_12_months: MonthsAtValue | null;
}

export interface YearOverYearFacts {
  current: { month: string; units: number };
  same_month_last_year: MonthUnits | null;
  difference_units: number | null;
  difference_pct: number | null;
  note: string | null;
}

export interface AverageUsageFacts {
  average_previous_12_months: number | null;
  months_used: number;
  total_units_previous_12_months: number;
  current_units: number | null;
  current_vs_average_units: number | null;
  current_vs_average_pct: number | null;
  average_12_months_including_current: number | null;
}

export interface SeasonalFacts {
  summer_months: MonthUnits[];
  winter_months: MonthUnits[];
  summer_missing: number;
  winter_missing: number;
  summer_total: number | null;
  winter_total: number | null;
  summer_avg_per_month: number | null;
  winter_avg_per_month: number | null;
  total_difference: number | null;
  avg_monthly_difference: number | null;
  ratio_summer_to_winter: number | null;
}

export interface PaymentRow {
  month: string;
  billed: number | null;
  paid: number | null;
  pay_date: string | null;
}

export interface PaymentFacts {
  months_with_billing_or_payment_data: number;
  rows: PaymentRow[];
  months_paid: number;
  months_without_payment: string[];
  months_paid_less_than_billed: { month: string; billed: number | null; paid: number | null }[];
  total_billed: number;
  total_paid: number;
  arrears_on_this_bill: number | null;
  note: string | null;
}

export type TrendDirection = 'up' | 'down' | 'flat';

export interface ThreeMonthTrend {
  months: MonthUnits[];
  direction_first_to_last: TrendDirection;
  change_units: number;
  change_pct: number | null;
  month_to_month_changes: number[];
  consistent: boolean;
}

export interface RecentTrendFacts {
  including_bill_month: ThreeMonthTrend | null;
  three_history_months_before_bill_month: ThreeMonthTrend | null;
}

export interface NextMonthForecast {
  next_month: string;
  estimate_units: number | null;
  method: string;
  same_month_last_year: MonthUnits | null;
  recent_vs_year_ago_ratio: number | null;
  alt_linear_trend_estimate: number | null;
  alt_last_3_month_average: number | null;
  alt_12_month_average: number | null;
}

export interface SetAsideFromPrintedBills {
  basis: 'printed bill amounts';
  months_used: string[];
  months_missing: string[];
  total_billed: number;
  monthly_set_aside: number;
  highest_bill: number;
  lowest_bill: number;
}

export interface SetAsideEstimate {
  basis: string;
  months_used: string[];
  total_units: number;
  estimated_annual_cost: number;
  monthly_set_aside: number;
  printed_bill_amounts: { month: string; bill: number | null }[];
}

export interface SetAsideUnavailable {
  basis: 'insufficient data';
  months_used: string[];
}

export type MonthlySetAsideFacts = SetAsideFromPrintedBills | SetAsideEstimate | SetAsideUnavailable;

export interface SameUnitsFacts {
  interpretation_a: { meaning: string; estimated_bill: number | null; note: string };
  interpretation_b: {
    meaning: string;
    cost_per_unit_this_bill: number | null;
    estimated_bill: number | null;
    printed_bill_for_that_month: number | null;
    method: string;
  } | null;
}

export interface BillFacts {
  bill_month: string | null;
  current_units: number | null;
  current_bill: number | null;
  cost_per_unit_this_bill: number | null;
  history_coverage: HistoryCoverage;
  monthly_units_series: MonthlySeriesPoint[];
  net_metering: NetMeteringInfo;
  fuel_adjustment: FuelAdjustmentFacts;
  late_payment: LatePaymentFacts;
  highest_month: PeakMonthFacts;
  same_month_last_year: YearOverYearFacts | null;
  average: AverageUsageFacts;
  summer_vs_winter: SeasonalFacts;
  payments: PaymentFacts;
  last_3_months_trend: RecentTrendFacts;
  next_month_forecast: NextMonthForecast | null;
  spread_cost_evenly: MonthlySetAsideFacts | null;
  same_units_as_last_month: SameUnitsFacts | null;
}
