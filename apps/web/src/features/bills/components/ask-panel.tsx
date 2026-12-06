import { STANDARD_QUESTIONS, type BillResponse } from '@bill-decoder/contracts';
import { Bot, Loader2, SendHorizonal, User } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { useAskQuestion } from '../hooks/use-bills';

const SUGGESTED_QUESTIONS = [...STANDARD_QUESTIONS, 'How much of my bill is taxes?'];
const MAX_QUESTION_LENGTH = 1000;
const CHIP_LABEL_LENGTH = 50;

function ChatBubble({ author, children }: { author: 'user' | 'assistant'; children: ReactNode }) {
  const isAssistant = author === 'assistant';
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn('flex gap-2.5', !isAssistant && 'flex-row-reverse')}>
      <span className={cn('grid size-8 shrink-0 place-items-center rounded-full', isAssistant ? 'bg-gradient-to-br from-yellow-300 to-orange-500 text-zinc-900' : 'bg-secondary')}>
        {isAssistant ? <Bot className="size-4" /> : <User className="size-4" />}
      </span>
      <div
        className={cn(
          'max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap',
          isAssistant ? 'rounded-tl-sm bg-muted' : 'rounded-tr-sm bg-primary text-primary-foreground',
        )}
      >
        {children}
      </div>
    </motion.div>
  );
}

export function AskPanel({ bill }: { bill: BillResponse }) {
  const [draft, setDraft] = useState('');
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const conversationEndRef = useRef<HTMLDivElement>(null);
  const history = bill.qa ?? [];

  const askQuestion = useAskQuestion(bill.id, {
    onStart: (question) => {
      setPendingQuestion(question);
      setDraft('');
    },
    onFail: (question) => setDraft(question),
    onSettled: () => setPendingQuestion(null),
  });

  // Block body on purpose: scrollIntoView() returns a Promise in newer browsers, and an effect must not return one.
  useEffect(() => {
    conversationEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [history.length, pendingQuestion]);

  const submit = (text = draft) => {
    const question = text.trim();
    if (question && !askQuestion.isPending) askQuestion.mutate(question);
  };

  return (
    <Card className="flex min-h-[560px] flex-col overflow-hidden">
      <div className="max-h-[60vh] flex-1 space-y-4 overflow-y-auto p-5 scrollbar-thin">
        {!history.length && !pendingQuestion && (
          <div className="py-6 text-center">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary/15 text-primary">
              <Bot />
            </div>
            <div className="mt-3 font-semibold">Ask anything about this bill</div>
            <p className="text-sm text-muted-foreground">Answers use only what’s printed on the bill. Calculations are done in code.</p>
          </div>
        )}
        {history.map((entry, index) => (
          <div key={index} className="space-y-3">
            <ChatBubble author="user">{entry.question}</ChatBubble>
            <ChatBubble author="assistant">{entry.answer}</ChatBubble>
          </div>
        ))}
        <AnimatePresence>
          {pendingQuestion && (
            <div className="space-y-3">
              <ChatBubble author="user">{pendingQuestion}</ChatBubble>
              <ChatBubble author="assistant">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" /> Crunching the numbers…
                </span>
              </ChatBubble>
            </div>
          )}
        </AnimatePresence>
        <div ref={conversationEndRef} />
      </div>
      <div className="border-t p-3">
        <div className="mb-2 flex gap-2 overflow-x-auto pb-1 no-scrollbar [mask-image:linear-gradient(to_right,black_92%,transparent)]">
          {SUGGESTED_QUESTIONS.map((question) => (
            <button
              key={question}
              disabled={askQuestion.isPending}
              onClick={() => submit(question)}
              className="shrink-0 rounded-full border px-3 py-1 text-xs text-muted-foreground transition hover:border-primary/60 hover:text-foreground disabled:opacity-50 cursor-pointer"
            >
              {question.length > CHIP_LABEL_LENGTH + 2 ? `${question.slice(0, CHIP_LABEL_LENGTH)}…` : question}
            </button>
          ))}
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
          className="flex items-end gap-2"
        >
          <Textarea
            rows={2}
            value={draft}
            maxLength={MAX_QUESTION_LENGTH}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
            placeholder="e.g. Why is my bill higher than last month?"
          />
          <Button type="submit" size="icon" className="size-11 shrink-0" disabled={!draft.trim() || askQuestion.isPending} aria-label="Send">
            {askQuestion.isPending ? <Loader2 className="animate-spin" /> : <SendHorizonal />}
          </Button>
        </form>
      </div>
    </Card>
  );
}
