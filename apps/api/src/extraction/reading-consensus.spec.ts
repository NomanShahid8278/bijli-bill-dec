import type { BillExtraction } from '@bill-decoder/contracts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildReadingConsensus } from './reading-consensus';

const baseReading: BillExtraction = {
  provider: 'KE', tariff: 'A1-R', tariff_category: null, sanctioned_load_kw: 3, bill_month: '2026-04', reading_date: '2026-04-03',
  issue_date: '2026-04-07', due_date: '2026-04-21', previous_reading: 8819, current_reading: 8970, multiplying_factor: 1, units_consumed: 151,
  charges: [{ label: 'Fixed Charges', type: 'fixed', amount: 900 }], total_charges: 900, taxes: [], total_taxes: null, current_bill: 900,
  arrears: 0, payable_within_due_date: 900, payable_after_due_date: 990, late_payment: [], fpa_details: [],
  net_metering: { is_net_metered: false, evidence: 'single reading', export_units: null, import_units: null },
  usage_history: [{ month: '2026-03', units: 115, bill_amount: null, payment_amount: null, payment_date: null }],
  history_includes_current_month: false, notes: [], uncertain_fields: [], is_electricity_bill: true,
};

test('a misread in one of three reads is voted out', () => {
  const misread = { ...baseReading, previous_reading: 8719, current_reading: 8870 };
  const { extraction, disputedFields } = buildReadingConsensus([misread, baseReading, structuredClone(baseReading)]);
  assert.equal(extraction.previous_reading, 8819);
  assert.equal(extraction.current_reading, 8970);
  assert.deepEqual(disputedFields, []);
});

test('fields with no majority are reported as disputed', () => {
  const reads = [8000, 8100, 8200].map((reading) => ({ ...baseReading, previous_reading: reading }));
  const { disputedFields } = buildReadingConsensus(reads);
  assert.deepEqual(disputedFields, ['previous_reading']);
});

test('history values are voted month by month', () => {
  const withHistory = (units: number) => ({ ...baseReading, usage_history: [{ ...baseReading.usage_history[0], units }] });
  const { extraction } = buildReadingConsensus([withHistory(115), withHistory(116), withHistory(115)]);
  assert.equal(extraction.usage_history[0].units, 115);
});

test('a single read is returned unchanged', () => {
  const { extraction } = buildReadingConsensus([baseReading]);
  assert.deepEqual(extraction, baseReading);
});
