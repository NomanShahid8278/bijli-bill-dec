import type { BillResponse } from '@bill-decoder/contracts';
import { GitCompareArrows } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ProviderBadge } from '@/components/provider-badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { chartTooltipStyle } from '@/features/bills/components/overview/chart-theme';
import { useBill, useBills } from '@/features/bills/hooks/use-bills';
import { formatDate, formatMonthLong, formatNumber, formatPkr } from '@/lib/format';
import { navigate, routes } from '@/lib/router';
import { cn } from '@/lib/utils';

/** Amounts are divided by this so they share a chart axis with units. */
const AMOUNT_SCALE = 10;

interface BillPickerProps {
  label: string;
  value?: string;
  excludedBillId?: string;
  onChange: (billId: string) => void;
}

function BillPicker({ label, value, excludedBillId, onChange }: BillPickerProps) {
  const { data: bills } = useBills();
  const readyBills = (bills ?? []).filter((bill) => bill.status === 'ready');
  return (
    <label className="grid gap-1.5 text-sm">
      <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
      <select
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 rounded-lg border border-input bg-background px-3 text-sm focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
      >
        <option value="">Select a decoded bill…</option>
        {readyBills.map((bill) => (
          <option key={bill.id} value={bill.id} disabled={bill.id === excludedBillId}>
            {bill.billId} · {formatMonthLong(bill.level1?.bill_month)} · {bill.source}
          </option>
        ))}
      </select>
    </label>
  );
}

type CellValue = number | string | null | undefined;

interface ComparisonRow {
  label: string;
  read: (bill: BillResponse) => CellValue;
  format: (value: CellValue) => string;
  /** Show the B − A difference (numeric rows only). */
  showDifference?: boolean;
}

const asText = (value: CellValue) => (value == null ? '—' : String(value));
const asNumber = (digits: number) => (value: CellValue) => formatNumber(value as number | null | undefined, digits);
const asPkr = (value: CellValue) => formatPkr(value as number | null | undefined);

const COMPARISON_ROWS: ComparisonRow[] = [
  { label: 'Provider', read: (bill) => bill.level1?.provider, format: asText },
  { label: 'Bill month', read: (bill) => bill.level1?.bill_month, format: (value) => formatMonthLong(value as string | null) },
  { label: 'Tariff', read: (bill) => bill.level1?.tariff, format: asText },
  { label: 'Sanctioned load (kW)', read: (bill) => bill.level1?.sanctioned_load_kw, format: asNumber(2) },
  { label: 'Units consumed', read: (bill) => bill.level1?.units_consumed, format: asNumber(0), showDifference: true },
  { label: 'Total charges', read: (bill) => bill.level1?.total_charges, format: asPkr, showDifference: true },
  { label: 'Total taxes', read: (bill) => bill.level1?.total_taxes, format: asPkr, showDifference: true },
  { label: 'Current bill', read: (bill) => bill.level1?.current_bill, format: asPkr, showDifference: true },
  { label: 'Cost per unit', read: (bill) => bill.facts?.cost_per_unit_this_bill, format: asPkr, showDifference: true },
  { label: 'Arrears', read: (bill) => bill.level1?.arrears, format: asPkr, showDifference: true },
  { label: 'Payable within due date', read: (bill) => bill.level1?.payable_within_due_date, format: asPkr, showDifference: true },
  { label: 'Payable after due date', read: (bill) => bill.level1?.payable_after_due_date, format: asPkr, showDifference: true },
  { label: '12-month average units', read: (bill) => bill.facts?.average.average_previous_12_months, format: asNumber(1), showDifference: true },
  { label: 'Due date', read: (bill) => bill.level1?.due_date, format: (value) => formatDate(value as string | null) },
];

export function ComparePage({ firstBillId, secondBillId }: { firstBillId?: string; secondBillId?: string }) {
  const first = useBill(firstBillId).data;
  const second = useBill(secondBillId).data;
  const selectBills = (a?: string, b?: string) => navigate(routes.compare(a, b));
  const bothReady = first?.status === 'ready' && second?.status === 'ready' && first.level1 && second.level1;

  const scaled = (amount: number | null | undefined) => (amount ?? 0) / AMOUNT_SCALE;
  const chartData = bothReady
    ? [
        { name: 'Units', first: first.level1!.units_consumed, second: second.level1!.units_consumed },
        { name: `Charges (÷${AMOUNT_SCALE})`, first: scaled(first.level1!.total_charges), second: scaled(second.level1!.total_charges) },
        { name: `Taxes (÷${AMOUNT_SCALE})`, first: scaled(first.level1!.total_taxes), second: scaled(second.level1!.total_taxes) },
        { name: `Bill (÷${AMOUNT_SCALE})`, first: scaled(first.level1!.current_bill), second: scaled(second.level1!.current_bill) },
      ]
    : [];

  return (
    <div className="grid gap-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <GitCompareArrows className="text-primary" /> Compare two bills
        </h1>
        <p className="text-sm text-muted-foreground">Pick any two decoded bills to see them side by side.</p>
      </div>
      <Card>
        <CardContent className="grid gap-4 p-5 sm:grid-cols-2">
          <BillPicker label="Bill A" value={firstBillId} excludedBillId={secondBillId} onChange={(billId) => selectBills(billId, secondBillId)} />
          <BillPicker label="Bill B" value={secondBillId} excludedBillId={firstBillId} onChange={(billId) => selectBills(firstBillId, billId)} />
        </CardContent>
      </Card>

      {bothReady ? (
        <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>Side by side</CardTitle>
              <CardDescription>Difference is B minus A</CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-2 pr-3 font-medium">Field</th>
                    <th className="py-2 pr-3 font-medium">
                      <span className="flex items-center gap-1.5">A {first.level1?.provider && <ProviderBadge provider={first.level1.provider} compact />}</span>
                    </th>
                    <th className="py-2 pr-3 font-medium">
                      <span className="flex items-center gap-1.5">B {second.level1?.provider && <ProviderBadge provider={second.level1.provider} compact />}</span>
                    </th>
                    <th className="py-2 text-right font-medium">Δ</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_ROWS.map((row) => {
                    const valueA = row.read(first);
                    const valueB = row.read(second);
                    const difference = row.showDifference && typeof valueA === 'number' && typeof valueB === 'number' ? valueB - valueA : null;
                    return (
                      <tr key={row.label} className="border-b last:border-0">
                        <td className="py-2 pr-3 text-muted-foreground">{row.label}</td>
                        <td className="py-2 pr-3 font-medium tabular-nums">{row.format(valueA)}</td>
                        <td className="py-2 pr-3 font-medium tabular-nums">{row.format(valueB)}</td>
                        <td
                          className={cn(
                            'py-2 text-right tabular-nums',
                            difference != null && difference > 0 && 'text-orange-500',
                            difference != null && difference < 0 && 'text-success',
                          )}
                        >
                          {difference == null ? '' : `${difference > 0 ? '+' : ''}${row.format(Math.round(difference * 100) / 100)}`}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>At a glance</CardTitle>
              <CardDescription>Amounts scaled ÷{AMOUNT_SCALE} to share an axis with units</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer>
                  <BarChart data={chartData} margin={{ left: -10, right: 8 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="name" fontSize={11} tickLine={false} axisLine={false} stroke="var(--muted-foreground)" />
                    <YAxis fontSize={11} tickLine={false} axisLine={false} stroke="var(--muted-foreground)" />
                    <Tooltip contentStyle={chartTooltipStyle} formatter={(value) => formatNumber(Number(value), 1)} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="first" name={first.billId} fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="second" name={second.billId} fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {[first, second].map((bill) => (
                  <button key={bill.id} onClick={() => navigate(routes.bill(bill.id))} className="overflow-hidden rounded-lg border cursor-pointer">
                    <img src={bill.imageUrl} alt={bill.billId} className="h-40 w-full object-cover object-top transition hover:scale-105" />
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardContent className="p-10 text-center text-sm text-muted-foreground">Select two decoded bills above to compare them.</CardContent>
        </Card>
      )}
    </div>
  );
}
