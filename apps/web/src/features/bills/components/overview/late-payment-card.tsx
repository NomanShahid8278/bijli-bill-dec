import type { LatePaymentLine } from '@bill-decoder/contracts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatPkr } from '@/lib/format';

export function LatePaymentCard({ lines }: { lines: LatePaymentLine[] }) {
  if (!lines.length) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Late payment</CardTitle>
        <CardDescription>Surcharges printed on the bill</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lines.map((line, index) => (
            <div key={index} className="rounded-xl border p-3 text-sm">
              <div className="font-medium">{line.label}</div>
              {line.window && <div className="text-xs text-muted-foreground">{line.window}</div>}
              <div className="mt-2 flex justify-between">
                <span className="text-muted-foreground">Surcharge</span>
                <span className="tabular-nums">{formatPkr(line.surcharge_amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total payable</span>
                <span className="font-semibold tabular-nums">{formatPkr(line.total_payable)}</span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
