import type { BillExtraction, BillFacts, Level1Result } from '@bill-decoder/contracts';
import { CalendarClock, Receipt, Wallet, Zap } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { daysUntil, formatDate, formatNumber, formatPkr } from '@/lib/format';
import { BillNotesCard } from './bill-notes-card';
import { ConsistencyWarnings } from './consistency-warnings';
import { CostBreakdownChart } from './cost-breakdown-chart';
import { InsightsCard } from './insights-card';
import { KpiCard, TrendDelta } from './kpi-card';
import { LatePaymentCard } from './late-payment-card';
import { LineItemsTable } from './line-items-table';
import { MeterDetailsCard } from './meter-details-card';
import { UsageHistoryChart } from './usage-history-chart';

interface BillOverviewProps {
  level1: Level1Result;
  extraction: BillExtraction;
  facts: BillFacts;
  warnings: string[];
}

export function BillOverview({ level1, extraction, facts, warnings }: BillOverviewProps) {
  const daysLeft = daysUntil(level1.due_date);
  const lateSurcharge =
    level1.payable_within_due_date != null && level1.payable_after_due_date != null ? level1.payable_after_due_date - level1.payable_within_due_date : null;
  const average = facts.average;
  const totals: [label: string, amount: number | null][] = [
    ['Current bill', level1.current_bill],
    ['Arrears', level1.arrears],
    ['Payable within due date', level1.payable_within_due_date],
    ['Payable after due date', level1.payable_after_due_date],
  ];

  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <KpiCard
          index={0}
          icon={Wallet}
          label="Payable by due date"
          value={formatPkr(level1.payable_within_due_date)}
          glowClassName="bg-yellow-400"
          detail={
            daysLeft == null ? (
              'Due date not printed'
            ) : daysLeft >= 0 ? (
              <>
                Due {formatDate(level1.due_date)} · <b className="text-foreground">{daysLeft}d left</b>
              </>
            ) : (
              <>Was due {formatDate(level1.due_date)}</>
            )
          }
        />
        <KpiCard
          index={1}
          icon={CalendarClock}
          label="After due date"
          value={formatPkr(level1.payable_after_due_date)}
          glowClassName="bg-orange-500"
          detail={lateSurcharge != null ? <>+{formatPkr(Math.round(lateSurcharge * 100) / 100)} if paid late</> : undefined}
        />
        <KpiCard
          index={2}
          icon={Zap}
          label="Units consumed"
          value={`${formatNumber(level1.units_consumed)} kWh`}
          glowClassName="bg-sky-400"
          detail={
            average.current_vs_average_pct != null ? (
              <>
                <TrendDelta value={average.current_vs_average_pct} /> vs 12-mo avg ({formatNumber(average.average_previous_12_months, 1)})
              </>
            ) : undefined
          }
        />
        <KpiCard
          index={3}
          icon={Receipt}
          label="This month's bill"
          value={formatPkr(level1.current_bill)}
          glowClassName="bg-violet-500"
          detail={
            facts.cost_per_unit_this_bill ? (
              <>
                ≈ {formatPkr(facts.cost_per_unit_this_bill)} per unit{level1.arrears ? <> · arrears {formatPkr(level1.arrears)}</> : null}
              </>
            ) : undefined
          }
        />
      </div>

      <ConsistencyWarnings warnings={warnings} />

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Consumption history</CardTitle>
            <CardDescription>As printed on the bill · {facts.history_coverage.history_months_printed.length} months</CardDescription>
          </CardHeader>
          <CardContent>
            <UsageHistoryChart facts={facts} />
          </CardContent>
        </Card>
        <MeterDetailsCard level1={level1} extraction={extraction} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Charges & taxes</CardTitle>
            <CardDescription>Every line as printed on the bill</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <LineItemsTable title="Charges" lines={extraction.charges} total={level1.total_charges} totalLabel="Total charges" />
            <LineItemsTable
              title="Taxes & duties"
              lines={extraction.taxes}
              total={level1.total_taxes}
              totalLabel="Total taxes"
              emptyMessage="This bill prints taxes only as a combined amount."
            />
            <div className="grid gap-1.5 rounded-lg border p-3 text-sm">
              {totals.map(([label, amount]) => (
                <div key={label} className="flex justify-between">
                  <span className="text-muted-foreground">{label}</span>
                  <span className="font-medium tabular-nums">{formatPkr(amount)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <div className="grid content-start gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Where the money goes</CardTitle>
              <CardDescription>Share of each positive charge and tax line</CardDescription>
            </CardHeader>
            <CardContent>
              <CostBreakdownChart extraction={extraction} level1={level1} />
            </CardContent>
          </Card>
          <InsightsCard facts={facts} extraction={extraction} level1={level1} />
        </div>
      </div>

      <LatePaymentCard lines={extraction.late_payment} />
      <BillNotesCard notes={extraction.notes} />
    </div>
  );
}
