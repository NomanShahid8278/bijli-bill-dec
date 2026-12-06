import type { ExplanationLanguage } from '@bill-decoder/contracts';
import { useQuery } from '@tanstack/react-query';
import { BookOpenText, Languages } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { ErrorState } from '@/components/error-state';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError, apiClient } from '@/lib/api-client';
import { formatPkr } from '@/lib/format';
import { cn } from '@/lib/utils';
import { billQueryKeys } from '../hooks/use-bills';

/** Line items that are not money (units, readings) never show a rupee amount. */
const NON_MONETARY_LABEL = /\bunits?\b|reading|kwh/i;

export function ExplainPanel({ billId }: { billId: string }) {
  const [language, setLanguage] = useState<ExplanationLanguage>('en');
  const explanation = useQuery({
    queryKey: billQueryKeys.explanation(billId, language),
    queryFn: () => apiClient.explainBill(billId, language),
    staleTime: Infinity,
    retry: false,
  });
  const isUrdu = language === 'ur';

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3">
        <div>
          <CardTitle className="flex items-center gap-2">
            <BookOpenText className="size-4" /> Line-by-line explanation
          </CardTitle>
          <CardDescription>What each charge and tax on your bill means</CardDescription>
        </div>
        <div className="flex rounded-lg bg-muted p-1">
          <Button size="sm" variant={language === 'en' ? 'secondary' : 'ghost'} onClick={() => setLanguage('en')}>
            <Languages /> English
          </Button>
          <Button size="sm" variant={language === 'ur' ? 'secondary' : 'ghost'} onClick={() => setLanguage('ur')} className="font-urdu">
            اردو
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {explanation.isLoading && <div className="grid gap-3">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-16" />)}</div>}
        {explanation.isError && (
          <ErrorState
            title="Couldn’t load the explanation"
            code={(explanation.error as ApiError).code}
            message={explanation.error.message}
            onRetry={() => void explanation.refetch()}
            isRetrying={explanation.isFetching}
          />
        )}
        {explanation.data && (
          <div className={cn('grid gap-3', isUrdu && 'urdu text-right')} dir={isUrdu ? 'rtl' : 'ltr'}>
            <div className="rounded-xl border border-primary/30 bg-primary/10 p-4 text-sm">{explanation.data.summary}</div>
            {explanation.data.items.map((item, index) => (
              <motion.div key={index} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }} className="rounded-xl border p-3.5">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{item.label}</span>
                  <Badge variant={item.section === 'tax' ? 'info' : item.section === 'total' ? 'default' : 'secondary'} className="font-sans">
                    {item.section}
                  </Badge>
                  {item.amount != null && !NON_MONETARY_LABEL.test(item.label) && (
                    <span dir="ltr" className="ms-auto font-sans text-sm font-semibold tabular-nums">
                      {formatPkr(item.amount)}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{item.explanation}</p>
              </motion.div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
