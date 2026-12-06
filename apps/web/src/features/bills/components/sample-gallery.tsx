import type { DatasetName } from '@bill-decoder/contracts';
import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { ProviderBadge, providerFromBillId } from '@/components/provider-badge';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useAnalyzeBill, useSamples } from '../hooks/use-bills';

const DATASET_TITLES: Record<DatasetName, string> = { train: 'Training bills', test: 'Test bills' };

export function SampleGallery() {
  const { data: samples, isLoading } = useSamples();
  const analyzeBill = useAnalyzeBill();
  if (isLoading) {
    return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="aspect-[3/4]" />)}</div>;
  }
  if (!samples?.length) return <p className="text-sm text-muted-foreground">No sample bills found in the data folder.</p>;

  return (
    <div className="grid gap-6">
      {(['train', 'test'] as const).map((dataset) => {
        const datasetSamples = samples.filter((sample) => sample.set === dataset);
        return (
          <div key={dataset}>
            <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {DATASET_TITLES[dataset]} <Badge variant="secondary">{datasetSamples.length}</Badge>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {datasetSamples.map((sample, index) => (
                <motion.button
                  key={sample.url}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  disabled={analyzeBill.isPending}
                  onClick={() => analyzeBill.mutate(sample)}
                  className="group relative aspect-[3/4] overflow-hidden rounded-xl border bg-muted text-left cursor-pointer disabled:cursor-wait"
                >
                  <img src={sample.url} alt={sample.billId} loading="lazy" className="size-full object-cover object-top transition duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-2.5">
                    <div>
                      <ProviderBadge provider={providerFromBillId(sample.billId)} compact />
                      <div className="mt-1 text-sm font-medium text-white">{sample.billId}</div>
                    </div>
                    <span className="grid size-7 place-items-center rounded-full bg-white/15 text-white opacity-0 backdrop-blur transition group-hover:opacity-100">
                      <ArrowRight className="size-4" />
                    </span>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
