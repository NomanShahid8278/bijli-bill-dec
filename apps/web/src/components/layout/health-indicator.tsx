import { Tooltip } from '@/components/ui/tooltip';
import { useHealth } from '@/features/health/use-health';
import { cn } from '@/lib/utils';

/** Header pill showing whether the API, database and model key are ready. */
export function HealthIndicator() {
  const { data: health, isError } = useHealth();
  const isReady = health?.db === 'connected' && health.apiKeyConfigured;
  const label = isError
    ? 'API offline'
    : !health
      ? 'Connecting…'
      : !health.apiKeyConfigured
        ? 'API key missing'
        : health.db !== 'connected'
          ? 'DB offline'
          : health.model;
  const tooltip = isError
    ? 'The backend is not reachable. Start it with "npm run dev" in source/.'
    : health && !health.apiKeyConfigured
      ? 'Set ANTHROPIC_API_KEY in source/.env and restart the API.'
      : health
        ? `Provider: ${health.provider} · Model: ${health.model} · MongoDB: ${health.db}`
        : '';
  return (
    <Tooltip content={tooltip}>
      <span className={cn('hidden md:inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs', isReady ? 'text-muted-foreground' : 'text-destructive border-destructive/30')}>
        <span className={cn('size-2 rounded-full', isReady ? 'bg-success shadow-[0_0_10px] shadow-success' : 'bg-destructive animate-pulse')} />
        {label}
      </span>
    </Tooltip>
  );
}
