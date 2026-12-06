import { AlertTriangle, KeyRound, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

/** What the user can do about each error code. */
const ERROR_HINTS: Record<string, string> = {
  MISSING_API_KEY: 'Copy source/.env.example to source/.env, set ANTHROPIC_API_KEY, then restart the API.',
  INVALID_API_KEY: 'Your key was rejected. Check ANTHROPIC_API_KEY in source/.env.',
  UNREADABLE_IMAGE: 'Try a sharper, well-lit photo or a scan of the full bill.',
  UNSUPPORTED_FILE: 'Upload a PNG or JPG image.',
  NOT_A_BILL: 'Upload a K-Electric, LESCO or IESCO electricity bill.',
  RATE_LIMITED: 'Wait a minute, then retry.',
  MODEL_UNREACHABLE: 'Check your internet connection, then retry.',
};

interface ErrorStateProps {
  code?: string;
  message?: string;
  title?: string;
  onRetry?: () => void;
  isRetrying?: boolean;
}

export function ErrorState({ code, message, title = 'We couldn’t decode this bill', onRetry, isRetrying }: ErrorStateProps) {
  const isKeyProblem = code === 'MISSING_API_KEY' || code === 'INVALID_API_KEY';
  return (
    <Card className="border-destructive/30">
      <CardContent className="p-6">
        <div className="flex gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-destructive/15 text-destructive">
            {isKeyProblem ? <KeyRound /> : <AlertTriangle />}
          </span>
          <div className="min-w-0">
            <div className="font-semibold">{title}</div>
            <p className="mt-1 text-sm text-muted-foreground">{message ?? 'Unknown error.'}</p>
            {code && ERROR_HINTS[code] && <p className="mt-2 text-sm">{ERROR_HINTS[code]}</p>}
            {code && <code className="mt-3 inline-block rounded bg-muted px-2 py-0.5 text-xs">{code}</code>}
            {onRetry && (
              <div className="mt-4">
                <Button variant="outline" onClick={onRetry} disabled={isRetrying}>
                  <RefreshCw className={cn(isRetrying && 'animate-spin')} /> Try again
                </Button>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
