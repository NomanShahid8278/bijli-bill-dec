/** Parses a printed amount: "Rs. 19,964" -> 19964, "38209CR" -> -38209. Returns null when unreadable. */
export function parseAmount(value: unknown): number | null {
  if (value == null || value === '') return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const text = String(value).replace(/rs\.?|pkr|,|\s/gi, '');
  const isCredit = /cr$/i.test(text);
  const amount = Number.parseFloat(text.replace(/cr$/i, ''));
  if (!Number.isFinite(amount)) return null;
  return isCredit ? -Math.abs(amount) : amount;
}

export const round = (value: number, digits: number) => Math.round(value * 10 ** digits) / 10 ** digits;
export const round2 = (value: number) => round(value, 2);
export const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
export const mean = (values: number[]) => (values.length ? sum(values) / values.length : null);

/** Percentage change from `base` to `value`, rounded to 1 decimal; null when base is 0. */
export const percentChange = (value: number, base: number) => (base === 0 ? null : round(((value - base) / base) * 100, 1));

/** True when two printed amounts agree within a rounding tolerance. */
export const roughlyEqual = (a: number, b: number, tolerance = 2) => Math.abs(a - b) <= tolerance;
