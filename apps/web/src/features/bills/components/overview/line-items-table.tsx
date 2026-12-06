import { formatPkr, humanizeIdentifier } from '@/lib/format';
import { cn } from '@/lib/utils';

interface LineItem {
  label: string;
  type: string;
  amount: number;
}

interface LineItemsTableProps {
  title: string;
  lines: LineItem[];
  total: number | null;
  totalLabel: string;
  emptyMessage?: string;
}

export function LineItemsTable({ title, lines, total, totalLabel, emptyMessage = 'No itemised lines printed.' }: LineItemsTableProps) {
  return (
    <div>
      <div className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">{title}</div>
      <div className="overflow-hidden rounded-lg border">
        <table className="w-full text-sm">
          <tbody>
            {lines.map((line, index) => (
              <tr key={index} className="border-b last:border-0 hover:bg-muted/40">
                <td className="px-3 py-2">
                  <div>{line.label}</div>
                  <div className="text-[11px] text-muted-foreground">{humanizeIdentifier(line.type)}</div>
                </td>
                <td className={cn('px-3 py-2 text-right tabular-nums', line.amount < 0 && 'text-success')}>{formatPkr(line.amount)}</td>
              </tr>
            ))}
            {!lines.length && (
              <tr>
                <td className="px-3 py-3 text-xs text-muted-foreground" colSpan={2}>
                  {emptyMessage}
                </td>
              </tr>
            )}
            <tr className="bg-muted/50 font-semibold">
              <td className="px-3 py-2">{totalLabel}</td>
              <td className="px-3 py-2 text-right tabular-nums">{formatPkr(total)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
