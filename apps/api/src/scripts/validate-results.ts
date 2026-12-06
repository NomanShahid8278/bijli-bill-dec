/**
 * Checks output/level1.csv and output/level2.csv against the participant guide's rules:
 *   npm run validate            (from source/)
 * Exit code 1 if any rule fails.
 */
import { parse } from 'csv-parse/sync';
import fs from 'node:fs';
import path from 'node:path';
import { CHARGE_TYPES, LEVEL1_FIELDS, PROVIDERS, TAX_TYPES } from '@bill-decoder/contracts';
import { appConfig } from '../config/app.config';

const KEYS: readonly string[] = LEVEL1_FIELDS;
const NUM = ['sanctioned_load_kw', 'previous_reading', 'current_reading', 'units_consumed', 'total_charges', 'total_taxes', 'current_bill', 'arrears', 'payable_within_due_date', 'payable_after_due_date'];
const CHARGE = new Set<string>(CHARGE_TYPES);
const TAX = new Set<string>(TAX_TYPES);
const ID_WORDS = /\b(cnic|consumer (id|no)|reference no|account (no|number)|meter no)\b/i;

const errors: string[] = [];
const fail = (m: string) => errors.push(m);
const read = (p: string) => {
  const buf = fs.readFileSync(p);
  if (buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) fail(`${path.basename(p)} starts with a BOM`);
  const text = buf.toString('utf8');
  if (text.includes('�')) fail(`${path.basename(p)} is not valid UTF-8`);
  return { text, rows: parse(text, { columns: true }) as Record<string, string>[], header: text.split(/\r?\n/)[0] };
};

const outDir = path.resolve(appConfig.dataDir, process.argv[2] ?? 'output');
const tplDir = path.resolve(appConfig.dataDir, process.argv[3] ?? 'test/csv');
const o1 = read(path.join(outDir, 'level1.csv'));
const o2 = read(path.join(outDir, 'level2.csv'));
const t1 = read(path.join(tplDir, 'level1.csv'));
const t2 = read(path.join(tplDir, 'level2.csv'));

if (o1.header !== t1.header) fail(`level1 header "${o1.header}" != template "${t1.header}"`);
if (o2.header !== t2.header) fail(`level2 header "${o2.header}" != template "${t2.header}"`);
if (o1.rows.length !== t1.rows.length) fail(`level1 has ${o1.rows.length} rows, template ${t1.rows.length}`);
if (o2.rows.length !== t2.rows.length) fail(`level2 has ${o2.rows.length} rows, template ${t2.rows.length}`);

o1.rows.forEach((r, i) => {
  const id = r.bill_id;
  if (id !== t1.rows[i]?.bill_id) fail(`level1 row ${i + 1}: bill_id ${id} != template ${t1.rows[i]?.bill_id}`);
  if (!r.json?.trim()) return fail(`level1 ${id}: empty json`);
  if (/\n/.test(r.json)) fail(`level1 ${id}: json spans multiple lines`);
  let j: any;
  try {
    j = JSON.parse(r.json);
  } catch {
    return fail(`level1 ${id}: invalid JSON`);
  }
  const keys = Object.keys(j);
  if (keys.join() !== KEYS.join()) fail(`level1 ${id}: keys differ from the required template (${keys.join(',')})`);
  for (const k of NUM) if (j[k] !== null && typeof j[k] !== 'number') fail(`level1 ${id}: ${k} must be a number or null`);
  if (j.provider !== null && !(PROVIDERS as readonly string[]).includes(j.provider)) fail(`level1 ${id}: bad provider ${j.provider}`);
  if (j.bill_month !== null && !/^\d{4}-\d{2}$/.test(j.bill_month)) fail(`level1 ${id}: bill_month not YYYY-MM`);
  for (const k of ['reading_date', 'issue_date', 'due_date']) if (j[k] !== null && !/^\d{4}-\d{2}-\d{2}$/.test(j[k])) fail(`level1 ${id}: ${k} not YYYY-MM-DD`);
  if (!Array.isArray(j.charges) || !Array.isArray(j.taxes)) fail(`level1 ${id}: charges/taxes must be arrays`);
  for (const c of j.charges ?? []) if (!CHARGE.has(c.type) || typeof c.amount !== 'number' || Object.keys(c).join() !== 'type,amount') fail(`level1 ${id}: bad charge ${JSON.stringify(c)}`);
  for (const t of j.taxes ?? []) if (!TAX.has(t.type) || typeof t.amount !== 'number' || Object.keys(t).join() !== 'type,amount') fail(`level1 ${id}: bad tax ${JSON.stringify(t)}`);
  const expectedProvider = id.startsWith('KESC') ? 'KE' : id.split('_')[0];
  if (j.provider !== expectedProvider) fail(`level1 ${id}: provider ${j.provider} does not match file name`);
});

o2.rows.forEach((r, i) => {
  const t = t2.rows[i];
  if (!t) return;
  for (const k of ['bill_id', 'question_id', 'question'] as const) if (r[k] !== t[k]) fail(`level2 row ${i + 1}: ${k} changed`);
  if (!r.answer?.trim()) fail(`level2 ${r.bill_id} ${r.question_id}: empty answer`);
  if (/could not be processed|could not produce an answer/i.test(r.answer)) fail(`level2 ${r.bill_id} ${r.question_id}: fallback answer`);
  if (ID_WORDS.test(r.answer)) fail(`level2 ${r.bill_id} ${r.question_id}: mentions a personal identifier field`);
});

const summary = `level1.csv: ${o1.rows.length} rows · level2.csv: ${o2.rows.length} rows`;
if (errors.length) {
  console.error(`FAILED (${errors.length})\n- ${errors.join('\n- ')}\n${summary}`);
  process.exitCode = 1;
} else {
  console.log(`OK — all checks passed. ${summary}`);
}
