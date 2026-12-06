import type { ChargeType, Provider, TaxType } from './level1';

/** Everything read from a bill image: the Level 1 fields plus the extra details used for answers. */
export interface ChargeLine {
  label: string;
  type: ChargeType;
  amount: number;
}

export interface TaxLine {
  label: string;
  type: TaxType;
  amount: number;
}

export interface LatePaymentLine {
  label: string;
  window: string | null;
  surcharge_amount: number | null;
  total_payable: number | null;
}

export interface FuelAdjustmentDetail {
  amount: number | null;
  reference_month: string | null;
  units: number | null;
  source_text: string;
}

export interface NetMeteringInfo {
  is_net_metered: boolean | null;
  evidence: string;
  export_units: number | null;
  import_units: number | null;
}

export interface UsageHistoryEntry {
  month: string;
  units: number | null;
  bill_amount: number | null;
  payment_amount: number | null;
  payment_date: string | null;
}

export interface BillExtraction {
  provider: Provider | null;
  tariff: string | null;
  tariff_category: string | null;
  sanctioned_load_kw: number | null;
  bill_month: string | null;
  reading_date: string | null;
  issue_date: string | null;
  due_date: string | null;
  previous_reading: number | null;
  current_reading: number | null;
  multiplying_factor: number | null;
  units_consumed: number | null;
  charges: ChargeLine[];
  total_charges: number | null;
  taxes: TaxLine[];
  total_taxes: number | null;
  current_bill: number | null;
  arrears: number | null;
  payable_within_due_date: number | null;
  payable_after_due_date: number | null;
  late_payment: LatePaymentLine[];
  fpa_details: FuelAdjustmentDetail[];
  net_metering: NetMeteringInfo;
  usage_history: UsageHistoryEntry[];
  history_includes_current_month: boolean;
  notes: string[];
  uncertain_fields: string[];
  is_electricity_bill: boolean;
}
