import { ArrowLeft, BookOpenText, Braces, Clock, Cpu, LayoutDashboard, MessageCircleQuestion, ShieldCheck, Trash2, Wand2 } from 'lucide-react';
import { ErrorState } from '@/components/error-state';
import { ProviderBadge } from '@/components/provider-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip } from '@/components/ui/tooltip';
import { AskPanel } from '@/features/bills/components/ask-panel';
import { BillImageViewer } from '@/features/bills/components/bill-image-viewer';
import { ExplainPanel } from '@/features/bills/components/explain-panel';
import { Level1JsonPanel } from '@/features/bills/components/level1-json-panel';
import { BillOverview } from '@/features/bills/components/overview/bill-overview';
import { ProcessingState } from '@/features/bills/components/processing-state';
import { useBill, useDeleteBill, useRetryBill } from '@/features/bills/hooks/use-bills';
import { ApiError } from '@/lib/api-client';
import { formatMonthLong } from '@/lib/format';
import { navigate, routes } from '@/lib/router';

export function BillPage({ billId }: { billId: string }) {
  const { data: bill, isLoading, error } = useBill(billId);
  const retryBill = useRetryBill(billId);
  const deleteBill = useDeleteBill(billId);

  if (isLoading) {
    return (
      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Skeleton className="h-[70vh]" />
        <Skeleton className="h-[70vh]" />
      </div>
    );
  }
  if (error || !bill) {
    return (
      <ErrorState
        code={error instanceof ApiError ? error.code : undefined}
        message={error?.message ?? 'Bill not found.'}
        onRetry={() => navigate(routes.home())}
      />
    );
  }

  const analysis = bill.status === 'ready' && bill.level1 && bill.extraction && bill.facts ? { level1: bill.level1, extraction: bill.extraction, facts: bill.facts } : null;
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(routes.home())} aria-label="Back">
          <ArrowLeft />
        </Button>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-2xl font-semibold tracking-tight">{bill.billId}</h1>
            {bill.level1?.provider && <ProviderBadge provider={bill.level1.provider} />}
            {analysis?.level1.bill_month && <Badge variant="secondary">{formatMonthLong(analysis.level1.bill_month)}</Badge>}
          </div>
          {analysis && (
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Cpu className="size-3" /> {bill.model}
              </span>
              {bill.durationMs != null && (
                <span className="flex items-center gap-1">
                  <Clock className="size-3" /> {(bill.durationMs / 1000).toFixed(1)}s
                </span>
              )}
              {bill.corrected && (
                <Tooltip content="Totals didn't add up on the first read, so the model re-checked the image.">
                  <span className="flex items-center gap-1">
                    <Wand2 className="size-3" /> self-corrected
                  </span>
                </Tooltip>
              )}
              <span className="flex items-center gap-1">
                <ShieldCheck className="size-3" /> no personal identifiers stored
              </span>
            </div>
          )}
        </div>
        <div className="ml-auto flex gap-2">
          {analysis && (
            <Button variant="outline" size="sm" onClick={() => navigate(routes.compare(bill.id))}>
              Compare
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => deleteBill.mutate()} disabled={deleteBill.isPending}>
            <Trash2 /> Delete
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="lg:sticky lg:top-20">
          <BillImageViewer src={bill.imageUrl} alt={bill.billId} isScanning={bill.status === 'processing'} />
        </div>
        <div className="min-w-0">
          {bill.status === 'processing' && <ProcessingState startedAt={bill.updatedAt || bill.createdAt} />}
          {bill.status === 'error' && (
            <ErrorState code={bill.error?.code} message={bill.error?.message} onRetry={() => retryBill.mutate()} isRetrying={retryBill.isPending} />
          )}
          {analysis && (
            <Tabs defaultValue="overview">
              <TabsList>
                <TabsTrigger value="overview">
                  <LayoutDashboard /> Overview
                </TabsTrigger>
                <TabsTrigger value="ask">
                  <MessageCircleQuestion /> Ask
                </TabsTrigger>
                <TabsTrigger value="explain">
                  <BookOpenText /> Explain
                </TabsTrigger>
                <TabsTrigger value="json">
                  <Braces /> JSON
                </TabsTrigger>
              </TabsList>
              <TabsContent value="overview">
                <BillOverview {...analysis} warnings={bill.warnings ?? []} />
              </TabsContent>
              <TabsContent value="ask">
                <AskPanel bill={bill} />
              </TabsContent>
              <TabsContent value="explain">
                <ExplainPanel billId={bill.id} />
              </TabsContent>
              <TabsContent value="json">
                <Level1JsonPanel billId={bill.billId} level1={analysis.level1} />
              </TabsContent>
            </Tabs>
          )}
        </div>
      </div>
    </div>
  );
}
