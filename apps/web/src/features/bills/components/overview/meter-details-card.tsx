import type { BillExtraction, Level1Result } from '@bill-decoder/contracts';
import { ArrowRight } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate, formatMonthLong, formatNumber } from '@/lib/format';

function connectionLabel(isNetMetered: boolean | null | undefined) {
  if (isNetMetered) return 'Net-metered (solar)';
  if (isNetMetered === false) return 'Standard';
  return 'Unknown';
}

export function MeterDetailsCard({ level1, extraction }: { level1: Level1Result; extraction: BillExtraction }) {
  const details: [label: string, value: string][] = [
    ['Bill month', formatMonthLong(level1.bill_month)],
    ['Tariff', level1.tariff ?? '—'],
    ['Category', extraction.tariff_category ?? '—'],
    ['Sanctioned load', level1.sanctioned_load_kw != null ? `${level1.sanctioned_load_kw} kW` : '—'],
    ['Reading date', formatDate(level1.reading_date)],
    ['Issue date', formatDate(level1.issue_date)],
    ['Due date', formatDate(level1.due_date)],
    ['Connection', connectionLabel(extraction.net_metering?.is_net_metered)],
  ];
  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Meter & account</CardTitle>
        <CardDescription>Non-identifying details only</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <div className="flex items-center justify-between rounded-xl bg-muted/50 p-3">
          <div>
            <div className="text-[11px] uppercase text-muted-foreground">Previous</div>
            <div className="font-mono text-lg tabular-nums">{formatNumber(level1.previous_reading)}</div>
          </div>
          <ArrowRight className="size-4 text-muted-foreground" />
          <div className="text-right">
            <div className="text-[11px] uppercase text-muted-foreground">Current</div>
            <div className="font-mono text-lg tabular-nums">{formatNumber(level1.current_reading)}</div>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          {details.map(([label, value]) => (
            <div key={label}>
              <dt className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
