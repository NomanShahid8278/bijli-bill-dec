import type { BillExtraction, BillFacts, Level1Result } from '@bill-decoder/contracts';
import type { LucideIcon } from 'lucide-react';
import { CalendarDays, Flame, Fuel, Gauge, Sun, TrendingDown, TrendingUp } from 'lucide-react';
import type { ReactNode } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatMonthShort, formatNumber, formatPkr } from '@/lib/format';
import { cn } from '@/lib/utils';

type InsightTone = 'neutral' | 'warning' | 'positive';

const TONE_STYLES: Record<InsightTone, string> = {
  neutral: 'bg-info/15 text-info',
  warning: 'bg-orange-500/15 text-orange-500',
  positive: 'bg-success/15 text-success',
};

function InsightRow({ icon: Icon, title, tone = 'neutral', children }: { icon: LucideIcon; title: string; tone?: InsightTone; children: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-xl border p-3.5">
      <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg', TONE_STYLES[tone])}>
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 text-sm">
        <div className="font-medium">{title}</div>
        <div className="text-muted-foreground">{children}</div>
      </div>
    </div>
  );
}

interface InsightsCardProps {
  facts: BillFacts;
  extraction: BillExtraction;
  level1: Level1Result;
}

/** Headline findings computed in code (the same facts the answers use). */
export function InsightsCard({ facts, extraction, level1 }: InsightsCardProps) {
  const peak = facts.highest_month.previous_12_months;
  const yearOverYear = facts.same_month_last_year;
  const trend = facts.last_3_months_trend.including_bill_month;
  const seasons = facts.summer_vs_winter;
  const forecast = facts.next_month_forecast;
  const fuelLines = level1.charges.filter((line) => line.type === 'fpa');

  return (
    <Card>
      <CardHeader>
        <CardTitle>Insights</CardTitle>
        <CardDescription>Calculated in code from the bill’s own numbers</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-2.5">
        {peak && (
          <InsightRow icon={Flame} title="Peak month" tone="warning">
            {peak.months.join(', ')} — {formatNumber(peak.units)} units
          </InsightRow>
        )}
        {yearOverYear?.same_month_last_year && yearOverYear.difference_units != null && (
          <InsightRow icon={CalendarDays} title="Same month last year" tone={yearOverYear.difference_units > 0 ? 'warning' : 'positive'}>
            {formatNumber(yearOverYear.current.units)} vs {formatNumber(yearOverYear.same_month_last_year.units)} units ({yearOverYear.difference_units > 0 ? '+' : ''}
            {formatNumber(yearOverYear.difference_units)}, {yearOverYear.difference_pct}%)
          </InsightRow>
        )}
        {trend && (
          <InsightRow icon={trend.direction_first_to_last === 'up' ? TrendingUp : TrendingDown} title="Last 3 months" tone={trend.direction_first_to_last === 'up' ? 'warning' : 'positive'}>
            {trend.months.map((month) => `${month.label.slice(0, 3)} ${formatNumber(month.units)}`).join(' → ')}
          </InsightRow>
        )}
        {seasons.avg_monthly_difference != null && (
          <InsightRow icon={Sun} title="Summer vs winter">
            Summer averages {formatNumber(seasons.summer_avg_per_month, 1)} units/month vs {formatNumber(seasons.winter_avg_per_month, 1)} in winter
          </InsightRow>
        )}
        {forecast?.estimate_units != null && (
          <InsightRow icon={Gauge} title={`Estimate for ${forecast.next_month}`}>
            ≈ {formatNumber(forecast.estimate_units)} units (estimate)
          </InsightRow>
        )}
        {(extraction.fpa_details.length > 0 || fuelLines.length > 0) && (
          <InsightRow icon={Fuel} title="Fuel adjustment">
            {extraction.fpa_details.length
              ? extraction.fpa_details
                  .map((detail) => `${formatPkr(detail.amount)}${detail.reference_month ? ` for ${formatMonthShort(detail.reference_month)}` : ''}`)
                  .join('; ')
              : formatPkr(fuelLines.reduce((total, line) => total + line.amount, 0))}
          </InsightRow>
        )}
      </CardContent>
    </Card>
  );
}
