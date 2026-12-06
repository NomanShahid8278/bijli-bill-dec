/** Display formatting helpers (PKR amounts, numbers, months, dates). */
const pkrFormatter = new Intl.NumberFormat('en-PK', { maximumFractionDigits: 2, minimumFractionDigits: 0 });
const MONTH_ABBREVIATIONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PLACEHOLDER = '—';

export const formatPkr = (amount: number | null | undefined) => (amount == null ? PLACEHOLDER : `Rs ${pkrFormatter.format(amount)}`);

export const formatNumber = (value: number | null | undefined, maximumFractionDigits = 0) =>
  value == null ? PLACEHOLDER : new Intl.NumberFormat('en-PK', { maximumFractionDigits }).format(value);

/** "2026-04" -> "Apr 26". */
export const formatMonthShort = (yearMonth?: string | null) =>
  yearMonth ? `${MONTH_ABBREVIATIONS[Number(yearMonth.slice(5, 7)) - 1]} ${yearMonth.slice(2, 4)}` : PLACEHOLDER;

/** "2026-04" -> "April 2026". */
export const formatMonthLong = (yearMonth?: string | null) =>
  yearMonth ? new Date(`${yearMonth}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : PLACEHOLDER;

/** "2026-04-21" -> "21 Apr 2026". */
export const formatDate = (isoDate?: string | null) =>
  isoDate ? new Date(`${isoDate}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : PLACEHOLDER;

export function formatRelativeTime(isoDateTime: string): string {
  const seconds = (Date.now() - new Date(isoDateTime).getTime()) / 1000;
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

/** "quarterly_adjustment" -> "Quarterly Adjustment". */
export const humanizeIdentifier = (identifier: string) => identifier.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

/** Whole days from now until the end of `isoDate` (negative when past), or null. */
export function daysUntil(isoDate?: string | null): number | null {
  if (!isoDate) return null;
  return Math.ceil((new Date(`${isoDate}T23:59:59`).getTime() - Date.now()) / 86_400_000);
}
