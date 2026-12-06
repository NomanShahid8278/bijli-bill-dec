import type { CSSProperties } from 'react';

/** Series colours for charts (CSS variables, so they follow the light/dark theme). */
export const CHART_COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'oklch(0.7 0.1 100)',
  'oklch(0.6 0.1 260)',
  'oklch(0.7 0.12 330)',
];

export const chartTooltipStyle: CSSProperties = {
  background: 'var(--popover)',
  border: '1px solid var(--border)',
  borderRadius: 10,
  fontSize: 12,
  color: 'var(--popover-foreground)',
};
