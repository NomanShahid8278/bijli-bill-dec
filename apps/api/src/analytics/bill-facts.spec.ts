import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BillExtraction } from '@bill-decoder/contracts';
import { parseBillDate, parseBillMonth } from '../common/utils/bill-dates';
import { findConsistencyIssues } from '../extraction/consistency-checks';
import { normalizeExtraction } from '../extraction/extraction.normalizer';
import { toLevel1Result } from '../extraction/level1.mapper';
import { computeBillFacts } from './bill-facts';

// Hand-transcribed from training bill KESC_0008 (test fixture only — never used for test-set output).
const units = [141, 138, 197, 239, 203, 176, 173, 187, 124, 96, 88, 115, 151];
const months = ['Apr-25', 'May-25', 'Jun-25', 'Jul-25', 'Aug-25', 'Sep-25', 'Oct-25', 'Nov-25', 'Dec-25', 'Jan-26', 'Feb-26', 'Mar-26', 'Apr-26'];
const kesc0008: BillExtraction = {
  provider: 'KE', tariff: 'A1-R', tariff_category: null, sanctioned_load_kw: 3, bill_month: 'Apr-26',
  reading_date: '03-Apr-26', issue_date: '07-Apr-2026', due_date: '21st Apr 2026',
  previous_reading: 8819, current_reading: 8970, multiplying_factor: 1, units_consumed: 151,
  charges: [
    { label: 'Fixed Charges', type: 'fixed', amount: 900 },
    { label: 'Variable Upto 100 Units', type: 'energy', amount: 1054 },
    { label: 'Variable Upto 200 Units', type: 'energy', amount: 663.51 },
    { label: 'Uniform Quarterly Adjustment', type: 'quarterly_adjustment', amount: 52.91 },
    { label: 'FCA :Feb-26', type: 'fpa', amount: 125.27 },
    { label: 'Additional Surcharge (PHL)', type: 'surcharge', amount: 64.93 },
  ],
  total_charges: 2860.62,
  taxes: [
    { label: 'Electricity Duty', type: 'electricity_duty', amount: 29.41 },
    { label: 'Sales Tax', type: 'gst', amount: 520.21 },
    { label: 'MUCT (KMC)', type: 'municipal_tax', amount: 20 },
  ],
  total_taxes: 569.62, current_bill: 3430.24, arrears: -0.53, payable_within_due_date: 3430, payable_after_due_date: 3716,
  late_payment: [], fpa_details: [{ amount: 125.27, reference_month: 'Feb-26', units: 88, source_text: 'FCA :Feb-26' }],
  net_metering: { is_net_metered: false, evidence: 'single import reading', export_units: null, import_units: null },
  usage_history: months.map((m, i) => ({ month: m, units: units[i], bill_amount: null, payment_amount: null, payment_date: null })),
  history_includes_current_month: true, notes: [], uncertain_fields: [], is_electricity_bill: true,
};

test('parses printed dates and months', () => {
  assert.equal(parseBillDate('22nd Sep 2026'), '2026-09-22');
  assert.equal(parseBillDate('26 AUG 26'), '2026-08-26');
  assert.equal(parseBillDate('14/09/26'), '2026-09-14');
  assert.equal(parseBillMonth('MAR 2026'), '2026-03');
  assert.equal(parseBillMonth('Apr-26'), '2026-04');
  assert.equal(parseBillMonth('03/26'), '2026-03');
});

test('KESC_0008: Level 1 JSON and consistency checks', () => {
  const e = normalizeExtraction(kesc0008, 'KESC_0008');
  const l1 = toLevel1Result(e);
  assert.equal(l1.bill_month, '2026-04');
  assert.equal(l1.due_date, '2026-04-21');
  assert.deepEqual(Object.keys(l1).slice(0, 3), ['provider', 'tariff', 'sanctioned_load_kw']);
  assert.deepEqual(findConsistencyIssues(e), []);
});

test('KESC_0008: computed facts', () => {
  const f = computeBillFacts(normalizeExtraction(kesc0008, 'KESC_0008'));
  assert.equal(f.highest_month.previous_12_months?.units, 239);
  assert.deepEqual(f.highest_month.previous_12_months?.months, ['July 2025']);
  assert.equal(f.same_month_last_year?.difference_units, 10); // 151 vs 141
  assert.equal(f.average.months_used, 12);
  assert.equal(f.average.average_previous_12_months, 156.42) // 1877 / 12;
  assert.equal(f.summer_vs_winter.summer_total, 197 + 239 + 203);
  assert.equal(f.summer_vs_winter.winter_total, 124 + 96 + 88);
  assert.equal(f.last_3_months_trend.including_bill_month?.direction_first_to_last, 'up');
  assert.equal(f.next_month_forecast?.next_month, 'May 2026');
  assert.equal(f.spread_cost_evenly?.basis.startsWith('ESTIMATE'), true);
});

test('facts are computed without crashing when the bill month is unreadable', () => {
  const unreadable = normalizeExtraction({ ...kesc0008, bill_month: null, usage_history: [] }, 'KESC_0008');
  const facts = computeBillFacts(unreadable);
  assert.equal(facts.bill_month, null);
  assert.equal(facts.last_3_months_trend.including_bill_month, null);
  assert.equal(facts.next_month_forecast, null);
});
