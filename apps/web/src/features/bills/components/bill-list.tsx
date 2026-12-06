import { AlertTriangle, Loader2 } from 'lucide-react';
import { ProviderBadge } from '@/components/provider-badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { formatMonthShort, formatPkr, formatRelativeTime } from '@/lib/format';
import { navigate, routes } from '@/lib/router';
import { cn } from '@/lib/utils';
import { useBills } from '../hooks/use-bills';

interface BillListProps {
  activeBillId?: string;
  onSelect?: () => void;
  limit?: number;
}

export function BillList({ activeBillId, onSelect, limit }: BillListProps) {
  const { data, isLoading, isError } = useBills();
  if (isLoading) return <div className="grid gap-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}</div>;
  if (isError) return <p className="text-sm text-muted-foreground">Could not load bills.</p>;
  const bills = (data ?? []).slice(0, limit);
  if (!bills.length) return <p className="text-sm text-muted-foreground">No bills yet — upload one or pick a sample.</p>;
  return (
    <ScrollArea className="h-full max-h-[70vh]">
      <ul className="grid gap-1.5 pr-2">
        {bills.map((bill) => (
          <li key={bill.id}>
            <button
              onClick={() => {
                navigate(routes.bill(bill.id));
                onSelect?.();
              }}
              className={cn(
                'flex w-full items-center gap-3 rounded-lg border border-transparent p-2.5 text-left transition hover:bg-muted cursor-pointer',
                activeBillId === bill.id && 'border-border bg-muted',
              )}
            >
              <img src={bill.imageUrl} alt="" className="size-11 shrink-0 rounded-md object-cover object-top ring-1 ring-border" loading="lazy" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium">{bill.billId}</span>
                  {bill.level1?.provider && <ProviderBadge provider={bill.level1.provider} compact />}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  {bill.status === 'processing' && (
                    <>
                      <Loader2 className="size-3 animate-spin" /> Reading…
                    </>
                  )}
                  {bill.status === 'error' && (
                    <>
                      <AlertTriangle className="size-3 text-destructive" /> {bill.error?.code}
                    </>
                  )}
                  {bill.status === 'ready' && (
                    <>
                      {formatMonthShort(bill.level1?.bill_month)} · {formatPkr(bill.level1?.payable_within_due_date)}
                    </>
                  )}
                  <span className="ml-auto">{formatRelativeTime(bill.createdAt)}</span>
                </div>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </ScrollArea>
  );
}
