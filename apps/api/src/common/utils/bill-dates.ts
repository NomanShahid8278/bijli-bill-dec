/**
 * Date and month helpers for values printed on bills.
 * Months are handled as "YYYY-MM" strings; a month index (year * 12 + month - 1) makes month arithmetic simple.
 */
const MONTH_NUMBERS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};
const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const pad2 = (n: number) => String(n).padStart(2, '0');
const toFullYear = (year: number) => (year < 100 ? 2000 + year : year);
const monthNumberFromName = (name: string) => MONTH_NUMBERS[name.toLowerCase().slice(0, 3)];

function toIsoDate(year: number, month: number, day: number): string | null {
  if (!(month >= 1 && month <= 12 && day >= 1 && day <= 31 && year > 1990 && year < 2100)) return null;
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

/** Parses a printed date ("22nd Sep 2026", "26 AUG 26", "14/09/26", "2026-09-22") into YYYY-MM-DD. */
export function parseBillDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const text = value.trim().replace(/(\d+)(st|nd|rd|th)\b/gi, '$1');
  let match = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (match) return toIsoDate(+match[1], +match[2], +match[3]);
  match = text.match(/^(\d{1,2})[\s\-/.]+([A-Za-z]{3,9})[\s\-/.,]+(\d{2,4})$/);
  if (match && monthNumberFromName(match[2])) return toIsoDate(toFullYear(+match[3]), monthNumberFromName(match[2]), +match[1]);
  match = text.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})$/);
  if (match) return toIsoDate(toFullYear(+match[3]), +match[2], +match[1]);
  return null;
}

/** Parses a printed billing month ("Apr-26", "AUG 2026", "03/26", "2026-04") into YYYY-MM. */
export function parseBillMonth(value: string | null | undefined): string | null {
  if (!value) return null;
  const text = value.trim();
  let match = text.match(/^(\d{4})-(\d{1,2})(?:-\d{1,2})?$/);
  if (match && +match[2] >= 1 && +match[2] <= 12) return `${match[1]}-${pad2(+match[2])}`;
  match = text.match(/^([A-Za-z]{3,9})[\s\-/.,']*(\d{2,4})$/);
  if (match && monthNumberFromName(match[1])) return `${toFullYear(+match[2])}-${pad2(monthNumberFromName(match[1]))}`;
  match = text.match(/^(\d{1,2})[/\-](\d{2,4})$/);
  if (match && +match[1] >= 1 && +match[1] <= 12) return `${toFullYear(+match[2])}-${pad2(+match[1])}`;
  return null;
}

export function toMonthIndex(yearMonth: string): number {
  const [year, month] = yearMonth.split('-').map(Number);
  return year * 12 + (month - 1);
}

export function fromMonthIndex(index: number): string {
  return `${Math.floor(index / 12)}-${pad2((index % 12) + 1)}`;
}

export function shiftMonth(yearMonth: string, delta: number): string {
  return fromMonthIndex(toMonthIndex(yearMonth) + delta);
}

/** "2026-04" -> "April 2026". */
export function formatMonthLabel(yearMonth: string): string {
  return `${MONTH_NAMES[Number(yearMonth.slice(5, 7)) - 1]} ${yearMonth.slice(0, 4)}`;
}
