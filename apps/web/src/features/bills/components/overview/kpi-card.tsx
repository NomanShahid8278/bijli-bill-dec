import type { LucideIcon } from 'lucide-react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface KpiCardProps {
  icon: LucideIcon;
  label: string;
  value: string;
  detail?: ReactNode;
  /** Tailwind background class for the corner glow. */
  glowClassName?: string;
  /** Position in the row, used to stagger the entrance animation. */
  index: number;
}

export function KpiCard({ icon: Icon, label, value, detail, glowClassName = 'bg-primary', index }: KpiCardProps) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.06 }}>
      <Card className="relative h-full overflow-hidden p-4">
        <div className={cn('pointer-events-none absolute -right-8 -top-8 size-24 rounded-full blur-2xl opacity-40', glowClassName)} />
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Icon className="size-3.5" /> {label}
        </div>
        <div className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{value}</div>
        {detail && <div className="mt-1 text-xs text-muted-foreground">{detail}</div>}
      </Card>
    </motion.div>
  );
}

/** "+12.5%" in orange (more usage) or "-3.5%" in green (less usage). */
export function TrendDelta({ value, suffix = '%' }: { value: number | null | undefined; suffix?: string }) {
  if (value == null) return null;
  const isIncrease = value > 0;
  return (
    <span className={cn('inline-flex items-center gap-0.5 font-medium', isIncrease ? 'text-orange-500' : 'text-success')}>
      {isIncrease ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
      {isIncrease ? '+' : ''}
      {value}
      {suffix}
    </span>
  );
}
