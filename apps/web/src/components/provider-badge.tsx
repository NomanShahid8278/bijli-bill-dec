import type { Provider } from '@bill-decoder/contracts';
import { cn } from '@/lib/utils';

const PROVIDER_STYLES: Record<Provider, string> = {
  KE: 'bg-orange-500/15 text-orange-500 dark:text-orange-300 ring-orange-500/30',
  LESCO: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 ring-sky-500/30',
  IESCO: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 ring-emerald-500/30',
};
const PROVIDER_NAMES: Record<Provider, string> = { KE: 'K-Electric', LESCO: 'LESCO', IESCO: 'IESCO' };

export function ProviderBadge({ provider, compact = false }: { provider: Provider; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center rounded-full font-semibold ring-1', compact ? 'px-1.5 text-[10px]' : 'px-2.5 py-0.5 text-xs', PROVIDER_STYLES[provider])}>
      {compact ? provider : PROVIDER_NAMES[provider]}
    </span>
  );
}

/** "KESC_0008" -> KE, "LESCO_0005" -> LESCO, otherwise IESCO (challenge file naming). */
export const providerFromBillId = (billId: string): Provider =>
  billId.startsWith('KESC') ? 'KE' : billId.startsWith('LESCO') ? 'LESCO' : 'IESCO';
