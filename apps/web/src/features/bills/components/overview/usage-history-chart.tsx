import type { BillFacts } from '@bill-decoder/contracts';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { formatNumber, formatPkr } from '@/lib/format';
import { chartTooltipStyle } from './chart-theme';

type UsageMetric = 'units' | 'bill';
const MIN_PRINTED_BILLS_FOR_TOGGLE = 3;

/** "April 2025" -> "Apr 25". */
const toAxisLabel = (monthLabel: string) => `${monthLabel.slice(0, 3)} ${monthLabel.slice(-2)}`;

export function UsageHistoryChart({ facts }: { facts: BillFacts }) {
  const [metric, setMetric] = useState<UsageMetric>('units');
  const series = facts.monthly_units_series;
  const average = facts.average.average_previous_12_months;
  const chartData = series.map((point) => ({ ...point, axisLabel: toAxisLabel(point.month), isBillMonth: point.month === facts.bill_month }));
  const canShowBills = series.filter((point) => point.bill != null).length >= MIN_PRINTED_BILLS_FOR_TOGGLE;

  if (!chartData.length) return <p className="text-sm text-muted-foreground">No consumption history was printed on this bill.</p>;
  return (
    <div>
      {canShowBills && (
        <div className="mb-3 flex gap-1">
          {(['units', 'bill'] as const).map((option) => (
            <Button key={option} size="sm" variant={metric === option ? 'secondary' : 'ghost'} onClick={() => setMetric(option)}>
              {option === 'units' ? 'Units (kWh)' : 'Bill (Rs)'}
            </Button>
          ))}
        </div>
      )}
      <div className="h-64 w-full">
        <ResponsiveContainer>
          <BarChart data={chartData} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="historyBarGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.95} />
                <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0.35} />
              </linearGradient>
              <linearGradient id="billMonthBarGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.5} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="axisLabel" tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" interval={0} angle={-35} textAnchor="end" height={42} />
            <YAxis tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
            <Tooltip
              cursor={{ fill: 'var(--muted)', opacity: 0.5 }}
              contentStyle={chartTooltipStyle}
              formatter={(value) => [metric === 'units' ? `${formatNumber(Number(value))} units` : formatPkr(Number(value)), metric === 'units' ? 'Consumption' : 'Bill']}
            />
            {metric === 'units' && average != null && (
              <ReferenceLine
                y={average}
                stroke="var(--chart-1)"
                strokeDasharray="5 5"
                label={{ value: `avg ${formatNumber(average)}`, position: 'insideTopRight', fill: 'var(--muted-foreground)', fontSize: 11 }}
              />
            )}
            <Bar dataKey={metric} radius={[6, 6, 0, 0]} maxBarSize={38} animationDuration={900}>
              {chartData.map((point) => (
                <Cell key={point.month} fill={point.isBillMonth ? 'url(#billMonthBarGradient)' : 'url(#historyBarGradient)'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-2 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-chart-1" /> This bill
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-chart-2" /> History
        </span>
      </div>
    </div>
  );
}
