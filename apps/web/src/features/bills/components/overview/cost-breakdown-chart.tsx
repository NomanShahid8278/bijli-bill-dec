import type { BillExtraction, Level1Result } from '@bill-decoder/contracts';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Badge } from '@/components/ui/badge';
import { formatPkr } from '@/lib/format';
import { CHART_COLORS, chartTooltipStyle } from './chart-theme';

interface CostSlice {
  name: string;
  value: number;
  isTax: boolean;
}

/** Donut of every positive charge and tax line (subsidies and credits are excluded). */
export function CostBreakdownChart({ extraction, level1 }: { extraction: BillExtraction; level1: Level1Result }) {
  const slices: CostSlice[] = [
    ...extraction.charges.filter((line) => line.amount > 0).map((line) => ({ name: line.label, value: line.amount, isTax: false })),
    ...extraction.taxes.filter((line) => line.amount > 0).map((line) => ({ name: line.label, value: line.amount, isTax: true })),
  ];
  if (!extraction.taxes.length && level1.total_taxes) slices.push({ name: 'Taxes (combined)', value: level1.total_taxes, isTax: true });
  if (!slices.length) return null;
  const grossTotal = slices.reduce((total, slice) => total + slice.value, 0);

  return (
    <div className="grid items-center gap-4 sm:grid-cols-[180px_1fr]">
      <div className="relative h-44">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={slices} dataKey="value" nameKey="name" innerRadius={52} outerRadius={80} paddingAngle={2} stroke="none" animationDuration={900}>
              {slices.map((slice, index) => (
                <Cell key={slice.name + index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={chartTooltipStyle} formatter={(value) => formatPkr(Number(value))} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Gross</div>
            <div className="text-sm font-semibold tabular-nums">{formatPkr(Math.round(grossTotal))}</div>
          </div>
        </div>
      </div>
      <ul className="grid gap-1.5 text-sm">
        {slices.map((slice, index) => (
          <li key={slice.name + index} className="flex items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-sm" style={{ background: CHART_COLORS[index % CHART_COLORS.length] }} />
            <span className="truncate">{slice.name}</span>
            {slice.isTax && <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">tax</Badge>}
            <span className="ml-auto tabular-nums text-muted-foreground">{((slice.value / grossTotal) * 100).toFixed(1)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
