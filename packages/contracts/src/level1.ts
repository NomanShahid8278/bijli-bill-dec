/** Level 1 output format, exactly as defined in the participant guide (section 5). */

export const PROVIDERS = ['KE', 'LESCO', 'IESCO'] as const;
export type Provider = (typeof PROVIDERS)[number];

export const CHARGE_TYPES = [
  'energy',
  'fixed',
  'fpa',
  'quarterly_adjustment',
  'surcharge',
  'meter_rent',
  'subsidy',
  'other',
] as const;
export type ChargeType = (typeof CHARGE_TYPES)[number];

export const TAX_TYPES = ['gst', 'electricity_duty', 'income_tax', 'municipal_tax', 'other_tax'] as const;
export type TaxType = (typeof TAX_TYPES)[number];

/** One bill's Level 1 JSON. Field order matters: it is the order written to level1.csv. */
export interface Level1Result {
  provider: Provider | null;
  tariff: string | null;
  sanctioned_load_kw: number | null;
  bill_month: string | null;
  reading_date: string | null;
  issue_date: string | null;
  due_date: string | null;
  previous_reading: number | null;
  current_reading: number | null;
  units_consumed: number | null;
  charges: { type: ChargeType; amount: number }[];
  total_charges: number | null;
  taxes: { type: TaxType; amount: number }[];
  total_taxes: number | null;
  current_bill: number | null;
  arrears: number | null;
  payable_within_due_date: number | null;
  payable_after_due_date: number | null;
}

export const LEVEL1_FIELDS = [
  'provider', 'tariff', 'sanctioned_load_kw', 'bill_month', 'reading_date', 'issue_date', 'due_date',
  'previous_reading', 'current_reading', 'units_consumed', 'charges', 'total_charges', 'taxes', 'total_taxes',
  'current_bill', 'arrears', 'payable_within_due_date', 'payable_after_due_date',
] as const satisfies readonly (keyof Level1Result)[];
