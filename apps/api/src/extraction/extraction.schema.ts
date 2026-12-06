import { CHARGE_TYPES, PROVIDERS, TAX_TYPES, type BillExtraction } from '@bill-decoder/contracts';
import * as z from 'zod/v4';


const nullableNumber = z.number().nullable();
const nullableString = z.string().nullable();

/**
 * What the vision model returns. It is a superset of the Level 1 JSON:
 * the extra fields (history, late-payment table, FPA notes, net-metering evidence…)
 * feed the analytics used for Level 2 answers. Personal identifiers are never requested.
 */
export const BillExtractionSchema = z.object({
  provider: z.enum(PROVIDERS).nullable(),
  tariff: nullableString.describe('Tariff code exactly as printed, e.g. "A1-R" or "A-1a(01)"'),
  tariff_category: nullableString.describe('e.g. Domestic, Commercial, Protected (if printed)'),
  sanctioned_load_kw: nullableNumber,
  bill_month: nullableString.describe('YYYY-MM'),
  reading_date: nullableString.describe('YYYY-MM-DD'),
  issue_date: nullableString.describe('YYYY-MM-DD'),
  due_date: nullableString.describe('YYYY-MM-DD'),
  previous_reading: nullableNumber,
  current_reading: nullableNumber,
  multiplying_factor: nullableNumber,
  units_consumed: nullableNumber,
  charges: z.array(
    z.object({
      label: z.string().describe('Line label as printed (English)'),
      type: z.enum(CHARGE_TYPES),
      amount: z.number(),
    }),
  ),
  total_charges: nullableNumber,
  taxes: z.array(
    z.object({
      label: z.string(),
      type: z.enum(TAX_TYPES),
      amount: z.number(),
    }),
  ),
  total_taxes: nullableNumber,
  current_bill: nullableNumber,
  arrears: nullableNumber,
  payable_within_due_date: nullableNumber,
  payable_after_due_date: nullableNumber,
  late_payment: z
    .array(
      z.object({
        label: z.string().describe('e.g. "Late Payment Surcharge (5%)", "LP surcharge", "After 24-Apr"'),
        window: nullableString.describe('When it applies, as printed, e.g. "22-Apr to 24-Apr" or "after 14/09/26"'),
        surcharge_amount: nullableNumber,
        total_payable: nullableNumber,
      }),
    )
    .describe('Every late-payment surcharge / amount-after-due-date pair printed on the bill'),
  fpa_details: z
    .array(
      z.object({
        amount: nullableNumber,
        reference_month: nullableString.describe('YYYY-MM of the consumption month the adjustment relates to'),
        units: nullableNumber,
        source_text: z.string().describe('The printed text (Urdu translated to English) this came from'),
      }),
    )
    .describe('Fuel price / fuel charge adjustment information (FPA, FCA), including messages in Urdu'),
  net_metering: z.object({
    is_net_metered: z.boolean().nullable(),
    evidence: z
      .string()
      .describe('What on the bill shows this: export/import readings, "Net Metering", solar, tariff, etc.'),
    export_units: nullableNumber,
    import_units: nullableNumber,
  }),
  usage_history: z
    .array(
      z.object({
        month: z.string().describe('YYYY-MM'),
        units: nullableNumber,
        bill_amount: nullableNumber,
        payment_amount: nullableNumber,
        payment_date: nullableString,
      }),
    )
    .describe('Every month in the printed consumption / billing / payment history tables, oldest first'),
  history_includes_current_month: z
    .boolean()
    .describe('True if the bill month itself appears as an entry in the usage history'),
  notes: z
    .array(z.string())
    .describe('Other useful printed messages (English translation), e.g. subsidy notes, message board'),
  uncertain_fields: z.array(z.string()).describe('Field names you could not read confidently'),
  is_electricity_bill: z.boolean().describe('False if the image is not a K-Electric/LESCO/IESCO bill'),
});

export type ExtractionOutput = z.infer<typeof BillExtractionSchema>;

// Compile-time guarantee that the schema the model fills and the shared contract never drift apart.
type Exact<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
const schemaMatchesContract: Exact<ExtractionOutput, BillExtraction> = true;
void schemaMatchesContract;
