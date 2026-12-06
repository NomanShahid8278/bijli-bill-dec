import type { BillExtraction, UsageHistoryEntry } from '@bill-decoder/contracts';
import { toMonthIndex } from '../common/utils/bill-dates';

/**
 * Self-consistency for bill reading: several independent reads of the same image are merged field by field.
 * A value seen in a strict majority of reads wins; random misreads rarely repeat, so they are voted out.
 * Free-text fields (notes, evidence, source text) come from the most typical read.
 */

/** Fields decided by majority vote (everything that ends up in Level 1, plus a few inputs to the analytics). */
const VOTED_FIELDS = [
  'provider', 'tariff', 'tariff_category', 'sanctioned_load_kw', 'bill_month', 'reading_date', 'issue_date', 'due_date',
  'previous_reading', 'current_reading', 'multiplying_factor', 'units_consumed', 'charges', 'total_charges', 'taxes',
  'total_taxes', 'current_bill', 'arrears', 'payable_within_due_date', 'payable_after_due_date', 'is_electricity_bill',
] as const satisfies readonly (keyof BillExtraction)[];

type VotedField = (typeof VOTED_FIELDS)[number];
type HistoryValueField = 'units' | 'bill_amount' | 'payment_amount';
const HISTORY_VALUE_FIELDS: readonly HistoryValueField[] = ['units', 'bill_amount', 'payment_amount'];

export interface ConsensusResult {
  extraction: BillExtraction;
  /** Index of the most typical read (the source of free-text fields). */
  representativeIndex: number;
  /** Voted fields where no value reached a majority (shown to the user as low confidence). */
  disputedFields: string[];
}

/** Canonical value used to compare a field across reads (line items compared as a set of type + amount). */
function comparisonKey(field: VotedField, extraction: BillExtraction): string {
  if (field === 'charges' || field === 'taxes') {
    return JSON.stringify(extraction[field].map((line) => `${line.type}:${line.amount}`).sort());
  }
  return JSON.stringify(extraction[field] ?? null);
}

function tally(keys: string[]): { key: string; count: number } {
  const counts = new Map<string, number>();
  for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
  const [key, count] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  return { key, count };
}

const hasMajority = (count: number, total: number) => count > total / 2;

/** The read that agrees with the other reads on the most voted fields. */
function findRepresentative(readings: BillExtraction[]): number {
  let bestIndex = 0;
  let bestScore = -1;
  readings.forEach((reading, index) => {
    const score = VOTED_FIELDS.reduce(
      (total, field) =>
        total + readings.filter((other, otherIndex) => otherIndex !== index && comparisonKey(field, other) === comparisonKey(field, reading)).length,
      0,
    );
    if (score > bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  });
  return bestIndex;
}

/** Votes the usage history month by month: a month is kept when most reads list it; each value is voted separately. */
function mergeUsageHistory(readings: BillExtraction[], fallback: UsageHistoryEntry[]): UsageHistoryEntry[] {
  const entriesByMonth = new Map<string, UsageHistoryEntry[]>();
  for (const reading of readings) {
    for (const entry of reading.usage_history) entriesByMonth.set(entry.month, [...(entriesByMonth.get(entry.month) ?? []), entry]);
  }
  const fallbackByMonth = new Map(fallback.map((entry) => [entry.month, entry]));
  const merged: UsageHistoryEntry[] = [];
  for (const [month, entries] of entriesByMonth) {
    if (!hasMajority(entries.length, readings.length)) continue;
    const base = fallbackByMonth.get(month) ?? entries[0];
    const entry: UsageHistoryEntry = { ...base };
    for (const field of HISTORY_VALUE_FIELDS) {
      const vote = tally(entries.map((candidate) => JSON.stringify(candidate[field])));
      if (hasMajority(vote.count, entries.length)) entry[field] = JSON.parse(vote.key) as number | null;
    }
    merged.push(entry);
  }
  return merged.sort((a, b) => toMonthIndex(a.month) - toMonthIndex(b.month));
}

/** Merges normalised reads of one bill. With a single read it is returned unchanged. */
export function buildReadingConsensus(readings: BillExtraction[]): ConsensusResult {
  if (readings.length === 0) throw new Error('buildReadingConsensus needs at least one reading');
  const representativeIndex = findRepresentative(readings);
  const representative = readings[representativeIndex];
  if (readings.length === 1) return { extraction: representative, representativeIndex, disputedFields: [] };

  const extraction: BillExtraction = structuredClone(representative);
  const disputedFields: string[] = [];
  for (const field of VOTED_FIELDS) {
    const vote = tally(readings.map((reading) => comparisonKey(field, reading)));
    if (!hasMajority(vote.count, readings.length)) {
      disputedFields.push(field);
      continue;
    }
    // Take the winning value (with its labels, for line items) from a read that produced it.
    const winner = readings.find((reading) => comparisonKey(field, reading) === vote.key)!;
    (extraction as unknown as Record<string, unknown>)[field] = structuredClone(winner[field]);
  }
  extraction.usage_history = mergeUsageHistory(readings, representative.usage_history);
  if (extraction.bill_month) extraction.history_includes_current_month = extraction.usage_history.some((entry) => entry.month === extraction.bill_month);
  return { extraction, representativeIndex, disputedFields };
}
