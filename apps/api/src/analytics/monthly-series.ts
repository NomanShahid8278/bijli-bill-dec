import type { BillExtraction, MonthUnits } from '@bill-decoder/contracts';
import { formatMonthLabel, fromMonthIndex, shiftMonth, toMonthIndex } from '../common/utils/bill-dates';

export interface MonthRecord {
  units: number | null;
  bill: number | null;
  payment: number | null;
  paymentDate: string | null;
}

/**
 * One record per month: the printed history plus the bill month itself (taken from this bill's own values).
 * All usage calculations read from this single series.
 */
export class MonthlySeries {
  readonly records = new Map<string, MonthRecord>();
  readonly billMonth: string | null;
  private readonly billMonthIndex: number | null;

  constructor(bill: BillExtraction) {
    this.billMonth = bill.bill_month;
    this.billMonthIndex = bill.bill_month ? toMonthIndex(bill.bill_month) : null;
    for (const entry of bill.usage_history) {
      this.records.set(entry.month, {
        units: entry.units,
        bill: entry.bill_amount,
        payment: entry.payment_amount,
        paymentDate: entry.payment_date,
      });
    }
    if (bill.bill_month) {
      const printed = this.records.get(bill.bill_month);
      this.records.set(bill.bill_month, {
        units: bill.units_consumed ?? printed?.units ?? null,
        bill: bill.current_bill ?? printed?.bill ?? null,
        payment: printed?.payment ?? null,
        paymentDate: printed?.paymentDate ?? null,
      });
    }
  }

  unitsAt(month: string): number | null {
    return this.records.get(month)?.units ?? null;
  }

  monthUnits(month: string): MonthUnits | null {
    const units = this.unitsAt(month);
    return units == null ? null : { month, label: formatMonthLabel(month), units };
  }

  /** Month `delta` months away from the bill month (null when the bill month is unknown). */
  relativeMonth(delta: number): string | null {
    return this.billMonth ? shiftMonth(this.billMonth, delta) : null;
  }

  /** The 12 months before the bill month, i.e. what the bill's history table shows. */
  previous12Months(): MonthUnits[] {
    return this.monthRange(-12, 12);
  }

  /** The rolling 12 months ending with the bill month. */
  rolling12Months(): MonthUnits[] {
    return this.monthRange(-11, 12);
  }

  /** The latest printed occurrence of each calendar month ("06", "07", ...), or null when not printed. */
  latestOccurrences(calendarMonths: string[]): (MonthUnits | null)[] {
    return calendarMonths.map((calendarMonth) => {
      const candidates = [...this.records.keys()]
        .filter((month) => month.endsWith(`-${calendarMonth}`) && this.records.get(month)?.units != null)
        .sort();
      const latest = candidates.at(-1);
      return latest ? this.monthUnits(latest) : null;
    });
  }

  private monthRange(startOffset: number, length: number): MonthUnits[] {
    if (this.billMonthIndex == null) return [];
    const start = this.billMonthIndex + startOffset;
    return Array.from({ length }, (_, i) => this.monthUnits(fromMonthIndex(start + i))).filter(
      (month): month is MonthUnits => month != null,
    );
  }
}
