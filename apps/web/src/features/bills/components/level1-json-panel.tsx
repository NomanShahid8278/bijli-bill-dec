import type { Level1Result } from '@bill-decoder/contracts';
import { Check, Copy, Download } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const COPIED_FEEDBACK_MS = 1500;

/** Minimal JSON syntax highlighting (input is our own JSON.stringify output, HTML-escaped first). */
function highlightJson(json: string): string {
  return json
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/("(?:\\.|[^"\\])*")(\s*:)?|\b(-?\d+(?:\.\d+)?)\b|\b(true|false|null)\b/g, (match, text, colon, number, literal) => {
      if (text) return colon ? `<span class="text-sky-500 dark:text-sky-300">${text}</span>${colon}` : `<span class="text-emerald-600 dark:text-emerald-300">${text}</span>`;
      if (number) return `<span class="text-orange-500 dark:text-amber-300">${number}</span>`;
      if (literal) return `<span class="text-violet-500 dark:text-violet-300">${literal}</span>`;
      return match;
    });
}

export function Level1JsonPanel({ billId, level1 }: { billId: string; level1: Level1Result }) {
  const [isCopied, setIsCopied] = useState(false);
  const prettyJson = JSON.stringify(level1, null, 2);

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(JSON.stringify(level1));
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), COPIED_FEEDBACK_MS);
  };
  const downloadJson = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([prettyJson], { type: 'application/json' }));
    link.download = `${billId}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle>Level 1 JSON</CardTitle>
          <CardDescription>Exactly what goes into level1.csv for this bill</CardDescription>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => void copyToClipboard()}>
            {isCopied ? <Check /> : <Copy />} {isCopied ? 'Copied' : 'Copy'}
          </Button>
          <Button size="sm" variant="outline" onClick={downloadJson}>
            <Download /> Download
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <pre className="max-h-[65vh] overflow-auto rounded-xl bg-muted/60 p-4 font-mono text-xs leading-relaxed scrollbar-thin" dangerouslySetInnerHTML={{ __html: highlightJson(prettyJson) }} />
      </CardContent>
    </Card>
  );
}
