import { Check, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

const ANALYSIS_STEPS = [
  'Straightening and enhancing the image',
  'Reading header, tariff and dates',
  'Transcribing meter readings',
  'Itemising charges and taxes',
  'Reading the 12-month usage history',
  'Cross-checking totals with arithmetic',
  'Computing trends and insights',
];
const SECONDS_PER_STEP = 6;

/** Progress shown while a bill is analysed (steps advance on a timer; the real result arrives by polling). */
export function ProcessingState({ startedAt }: { startedAt: string }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  const elapsedSeconds = Math.max(0, (now - new Date(startedAt).getTime()) / 1000);
  const activeStep = Math.min(ANALYSIS_STEPS.length - 1, Math.floor(elapsedSeconds / SECONDS_PER_STEP));

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center gap-3">
          <Loader2 className="size-5 animate-spin text-primary" />
          <div>
            <div className="font-semibold">Decoding your bill…</div>
            <div className="text-xs text-muted-foreground">{elapsedSeconds.toFixed(0)}s · usually 20–60 seconds</div>
          </div>
        </div>
        <ol className="mt-6 grid gap-3">
          {ANALYSIS_STEPS.map((step, index) => (
            <motion.li key={step} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }} className="flex items-center gap-3 text-sm">
              <span
                className={cn(
                  'grid size-6 place-items-center rounded-full border text-[11px] transition',
                  index < activeStep && 'border-success bg-success/15 text-success',
                  index === activeStep && 'border-primary text-primary',
                )}
              >
                {index < activeStep ? <Check className="size-3.5" /> : index === activeStep ? <Loader2 className="size-3.5 animate-spin" /> : index + 1}
              </span>
              <span className={cn(index > activeStep && 'text-muted-foreground', index === activeStep && 'font-medium')}>{step}</span>
            </motion.li>
          ))}
        </ol>
        <div className="mt-6 grid grid-cols-3 gap-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}
        </div>
      </CardContent>
    </Card>
  );
}
