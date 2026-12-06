import { AlertTriangle } from 'lucide-react';

/** Arithmetic checks that still did not add up after the model's re-check. */
export function ConsistencyWarnings({ warnings }: { warnings: string[] }) {
  if (!warnings.length) return null;
  return (
    <div className="flex gap-3 rounded-xl border border-orange-500/30 bg-orange-500/10 p-3.5 text-sm">
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-orange-500" />
      <div>
        <div className="font-medium">Please double-check these against the printed bill</div>
        <ul className="mt-1 list-disc pl-4 text-muted-foreground">
          {warnings.map((warning) => (
            <li key={warning}>{warning}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
