import type { BillExtraction } from '@bill-decoder/contracts';
import { roughlyEqual, sum } from '../common/utils/numbers';

/** A failed arithmetic check and the fields it involves (the ones a re-read may correct). */
export interface ConsistencyIssue {
  message: string;
  fields: (keyof BillExtraction)[];
}

/**
 * Arithmetic checks on an extracted bill. Bills legitimately round, so tolerances are loose.
 * Issues trigger one self-correction turn with the model and are then shown as warnings.
 */
export function findConsistencyIssues(bill: BillExtraction): ConsistencyIssue[] {
  const issues: ConsistencyIssue[] = [];
  const report = (fields: (keyof BillExtraction)[], message: string) => issues.push({ message, fields });
  const multiplier = bill.multiplying_factor ?? 1;

  if (bill.previous_reading != null && bill.current_reading != null && bill.units_consumed != null) {
    const readingDifference = (bill.current_reading - bill.previous_reading) * multiplier;
    if (readingDifference >= 0 && !roughlyEqual(readingDifference, bill.units_consumed, 1))
      report(
        ['previous_reading', 'current_reading', 'units_consumed'],
        `Readings: (current ${bill.current_reading} - previous ${bill.previous_reading}) x MF ${multiplier} = ${readingDifference}, but units_consumed is ${bill.units_consumed}.`,
      );
  }

  // Itemised bills (KE, and LESCO/IESCO layouts with several charge lines) must add up to the printed subtotal.
  const chargesTotal = sum(bill.charges.map((line) => line.amount));
  const isItemised = bill.provider === 'KE' || bill.charges.filter((line) => line.type !== 'subsidy' && line.type !== 'fpa').length >= 2;
  if (isItemised && bill.total_charges != null && bill.charges.length && !roughlyEqual(chargesTotal, bill.total_charges)) {
    report(['charges', 'total_charges'], `Charges lines sum to ${chargesTotal.toFixed(2)} but total_charges is ${bill.total_charges}.`);
  }

  const taxesTotal = sum(bill.taxes.map((line) => line.amount));
  if (bill.total_taxes != null && bill.taxes.length && !roughlyEqual(taxesTotal, bill.total_taxes)) {
    report(['taxes', 'total_taxes'], `Tax lines sum to ${taxesTotal.toFixed(2)} but total_taxes is ${bill.total_taxes}.`);
  }

  const fuelAdjustmentTotal = sum(bill.charges.filter((line) => line.type === 'fpa').map((line) => line.amount));
  // Current bill = charges + taxes. On LESCO/IESCO bills "Total Electricity Charges" is before subsidies, and the
  // itemised LESCO layout bills the fuel adjustment (and the taxes on it) outside the current bill.
  if (bill.total_charges != null && bill.total_taxes != null && bill.current_bill != null) {
    const chargesPlusTaxes = bill.total_charges + bill.total_taxes;
    const subsidies = sum(bill.charges.filter((line) => line.type === 'subsidy').map((line) => line.amount));
    const fuelAdjustmentTaxes = sum(bill.taxes.filter((line) => /\bfpa\b|fuel/i.test(line.label)).map((line) => line.amount));
    const plausibleCurrentBills =
      bill.provider === 'KE'
        ? [chargesPlusTaxes]
        : [chargesPlusTaxes, chargesPlusTaxes + subsidies, chargesPlusTaxes + subsidies - fuelAdjustmentTotal - fuelAdjustmentTaxes];
    if (!plausibleCurrentBills.some((expected) => roughlyEqual(expected, bill.current_bill!)))
      report(
        ['charges', 'total_charges', 'total_taxes', 'current_bill'],
        `total_charges + total_taxes${subsidies ? ' + subsidies' : ''} = ${(chargesPlusTaxes + subsidies).toFixed(2)} but current_bill is ${bill.current_bill}.`,
      );
  }

  // Payable = current bill + arrears (+ a separately printed FPA on PITC bills). Net-metered bills apply credits
  // and may floor the payable at 0, so the identity is not checked for them.
  if (bill.current_bill != null && bill.arrears != null && bill.payable_within_due_date != null && !bill.net_metering?.is_net_metered) {
    const expectedPayable = bill.current_bill + bill.arrears;
    if (
      !roughlyEqual(expectedPayable, bill.payable_within_due_date, 3) &&
      !roughlyEqual(expectedPayable + fuelAdjustmentTotal, bill.payable_within_due_date, 3)
    )
      report(
        ['current_bill', 'arrears', 'payable_within_due_date'],
        `current_bill + arrears = ${expectedPayable.toFixed(2)} but payable_within_due_date is ${bill.payable_within_due_date}.`,
      );
  }

  if (bill.payable_within_due_date != null && bill.payable_after_due_date != null && bill.payable_after_due_date < bill.payable_within_due_date) {
    report(['payable_within_due_date', 'payable_after_due_date'], `payable_after_due_date (${bill.payable_after_due_date}) is lower than payable_within_due_date (${bill.payable_within_due_date}).`);
  }
  if (!bill.bill_month) report(['bill_month'], 'bill_month is missing.');
  if (bill.usage_history.length && bill.usage_history.length < 6)
    report(['usage_history'], `Only ${bill.usage_history.length} history months were read; the bill usually shows 12-13.`);
  return issues;
}
