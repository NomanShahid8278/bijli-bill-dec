import type { BatchItemStatus, DatasetName } from '@bill-decoder/contracts';
import { CheckCircle2, CircleDashed, Download, FileStack, Loader2, Play, Terminal, XCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { useState, type ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { useLatestBatchJob, useStartBatchJob } from '@/features/batch/hooks/use-batch-job';
import { apiClient } from '@/lib/api-client';
import { cn } from '@/lib/utils';

const STATUS_ICONS: Record<BatchItemStatus, ReactNode> = {
  pending: <CircleDashed className="size-4 text-muted-foreground" />,
  start: <Loader2 className="size-4 animate-spin text-primary" />,
  done: <CheckCircle2 className="size-4 text-success" />,
  error: <XCircle className="size-4 text-destructive" />,
};
const DATASET_LABELS: Record<DatasetName, string> = { test: 'Test bills (scored)', train: 'Training bills' };

export function BatchPage() {
  const [dataset, setDataset] = useState<DatasetName>('test');
  const { data: job } = useLatestBatchJob();
  const startJob = useStartBatchJob();
  const isRunning = job?.status === 'running';
  const jobDataset: DatasetName = job?.dataset ?? 'test'; // jobs created before the field existed were test runs
  const progressPercent = job?.total ? Math.round(((job.done + job.failed) / job.total) * 100) : 0;

  return (
    <div className="grid gap-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <FileStack className="text-primary" /> Generate results
        </h1>
        <p className="text-sm text-muted-foreground">Runs the same extraction and answering logic on a folder of bills and writes level1.csv and level2.csv.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <Card>
          <CardHeader>
            <CardTitle>Run</CardTitle>
            <CardDescription>
              Templates from <code>{dataset}/csv</code> keep the original row order
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="flex rounded-lg bg-muted p-1">
              {(['test', 'train'] as const).map((option) => (
                <Button key={option} size="sm" className="flex-1" variant={dataset === option ? 'secondary' : 'ghost'} onClick={() => setDataset(option)}>
                  {DATASET_LABELS[option]}
                </Button>
              ))}
            </div>
            <Button size="lg" onClick={() => startJob.mutate(dataset)} disabled={isRunning || startJob.isPending}>
              {isRunning || startJob.isPending ? <Loader2 className="animate-spin" /> : <Play />} {isRunning ? 'Running…' : 'Generate CSVs'}
            </Button>
            <div className="rounded-xl bg-muted/60 p-3 text-xs">
              <div className="mb-1 flex items-center gap-1.5 font-medium">
                <Terminal className="size-3.5" /> Or from the command line
              </div>
              <code className="block whitespace-pre-wrap text-muted-foreground">
                cd source{'\n'}npm run solve -- --bills test/bills --templates test/csv --out output
              </code>
            </div>
            {job?.status === 'done' && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-2 gap-2">
                {(['level1.csv', 'level2.csv'] as const).map((fileName) => (
                  <a key={fileName} href={apiClient.resultFileUrl(jobDataset, fileName)}>
                    <Button variant="outline" className="w-full">
                      <Download /> {fileName}
                    </Button>
                  </a>
                ))}
              </motion.div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Latest run</CardTitle>
              <CardDescription>{job ? `${DATASET_LABELS[jobDataset]} · ${new Date(job.createdAt).toLocaleString()}` : 'No runs yet'}</CardDescription>
            </div>
            {job && <Badge variant={job.status === 'done' ? 'success' : job.status === 'error' ? 'destructive' : 'default'}>{job.status}</Badge>}
          </CardHeader>
          <CardContent className="grid gap-4">
            {job ? (
              <>
                <div>
                  <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
                    <span>
                      {job.done} done · {job.failed} failed · {job.total} bills
                    </span>
                    <span>{progressPercent}%</span>
                  </div>
                  <Progress value={progressPercent} />
                </div>
                {job.error && <p className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{job.error}</p>}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {job.items.map((item) => (
                    <div
                      key={item.billId}
                      title={item.message ?? ''}
                      className={cn('flex items-center gap-2 rounded-lg border px-2.5 py-2 text-sm', item.status === 'error' && 'border-destructive/40')}
                    >
                      {STATUS_ICONS[item.status] ?? STATUS_ICONS.pending}
                      <span className="truncate">{item.billId}</span>
                    </div>
                  ))}
                </div>
                <pre className="max-h-56 overflow-auto rounded-xl bg-zinc-950 p-3 font-mono text-[11px] leading-relaxed text-zinc-300 scrollbar-thin">
                  {job.logs.length ? job.logs.join('\n') : 'Waiting for output…'}
                </pre>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Click “Generate CSVs” to process every bill in the folder.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
