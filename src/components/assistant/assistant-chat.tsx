'use client';

import { Loader2, RotateCcw, Send, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { DashboardPageHeader } from '@/components/dashboard/page-header';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  ASSISTANT_MAX_MESSAGE_LENGTH,
  describeAssistantError,
  toAssistantHistory,
} from '@/lib/assistant-core';
import { parseAssistantMarkdown, parseInlineMarkdown } from '@/lib/assistant-format';
import { sendAssistantMessage } from '@/lib/assistant';
import { cn } from '@/lib/utils';

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
}

interface ChatFailure {
  message: string;
  canRetry: boolean;
  text: string;
  base: ChatMessage[];
}

const SUGGESTIONS = [
  'How should I clean and sort plastic bottles?',
  'What kinds of waste does EcoTrash accept?',
  'How does the pickup request process work?',
  'How can I reduce food waste at home?',
] as const;

function InlineMarkdown({ text }: { text: string }) {
  return (
    <>
      {parseInlineMarkdown(text).map((token, index) => {
        switch (token.type) {
          case 'bold':
            return (
              <strong key={index} className="font-semibold">
                {token.value}
              </strong>
            );
          case 'code':
            return (
              <code
                key={index}
                className="rounded bg-background/70 px-1 py-0.5 font-mono text-[0.8em]"
              >
                {token.value}
              </code>
            );
          default:
            return <span key={index}>{token.value}</span>;
        }
      })}
    </>
  );
}

/** Renders the assistant's simple Markdown without ever showing raw markers. */
function AssistantMarkdown({ content }: { content: string }) {
  const blocks = parseAssistantMarkdown(content);

  return (
    <div className="space-y-2">
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'heading':
            return block.level === 1 ? (
              <h3 key={index} className="text-sm font-semibold">
                <InlineMarkdown text={block.text} />
              </h3>
            ) : block.level === 2 ? (
              <h4 key={index} className="text-sm font-semibold">
                <InlineMarkdown text={block.text} />
              </h4>
            ) : (
              <h5 key={index} className="text-xs font-semibold tracking-wide uppercase">
                <InlineMarkdown text={block.text} />
              </h5>
            );
          case 'bullets':
            return (
              <ul key={index} className="list-disc space-y-1 pl-4">
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>
                    <InlineMarkdown text={item} />
                  </li>
                ))}
              </ul>
            );
          case 'numbered':
            return (
              <ol key={index} className="list-decimal space-y-1 pl-4">
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>
                    <InlineMarkdown text={item} />
                  </li>
                ))}
              </ol>
            );
          case 'code':
            return (
              <pre
                key={index}
                className="overflow-x-auto rounded-lg bg-background/70 p-2 text-xs"
              >
                <code>{block.text}</code>
              </pre>
            );
          default:
            return (
              <p key={index}>
                <InlineMarkdown text={block.text} />
              </p>
            );
        }
      })}
    </div>
  );
}

export function AssistantChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<ChatFailure | null>(null);
  // Server-provided rate-limit backoff. Both Retry and Send stay disabled
  // until it expires, so a 429 cannot be spammed from the UI.
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const cooldownActive = cooldownSeconds > 0;
  const pendingRef = useRef(false);
  const cooldownSecondsRef = useRef(0);
  const cooldownDeadlineRef = useRef<number | null>(null);
  const requestRef = useRef<AbortController | null>(null);
  const nextIdRef = useRef(1);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, pending]);

  // The clock is read only inside this effect, keeping render pure. The
  // deadline survives background-tab throttling, so the countdown cannot
  // unlock Retry before the server's Retry-After actually elapsed.
  useEffect(() => {
    if (!cooldownActive) {
      cooldownDeadlineRef.current = null;
      return;
    }

    cooldownDeadlineRef.current ??= Date.now() + cooldownSecondsRef.current * 1000;

    const tick = (): void => {
      const remaining = Math.max(
        0,
        Math.ceil(((cooldownDeadlineRef.current ?? 0) - Date.now()) / 1000),
      );
      setCooldownSeconds(remaining);
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownActive]);

  useEffect(
    () => () => {
      requestRef.current?.abort();
    },
    [],
  );

  async function submit(rawText: string, baseMessages: ChatMessage[] = messages): Promise<void> {
    const text = rawText.trim();
    // pendingRef is read synchronously and the cooldown is render state, so
    // Enter bursts, double clicks and Retry spam cannot start a request before
    // React re-renders or before a server-provided backoff expires.
    if (text.length === 0 || pendingRef.current || cooldownActive) {
      return;
    }

    pendingRef.current = true;
    setPending(true);
    setFailure(null);

    const controller = new AbortController();
    requestRef.current = controller;
    // Never spin forever if the server never settles: abort after 35s.
    const timeoutTimer = window.setTimeout(() => controller.abort(), 35_000);

    const userMessage: ChatMessage = {
      id: nextIdRef.current++,
      role: 'user',
      content: text,
    };
    setMessages([...baseMessages, userMessage]);

    const history = toAssistantHistory(
      baseMessages.map(({ role, content }) => ({ role, content })),
    );

    try {
      const { reply } = await sendAssistantMessage(text, history, controller.signal);
      if (controller.signal.aborted) {
        return;
      }
      setMessages((current) => [
        ...current,
        { id: nextIdRef.current++, role: 'assistant', content: reply },
      ]);
      // Only clear the box after a successful turn; an unrelated draft is kept.
      setDraft((current) => (current.trim() === text ? '' : current));
    } catch (error) {
      if (controller.signal.aborted) {
        return;
      }
      const info = describeAssistantError(error);
      setMessages(baseMessages);
      // The submitted text stays in the box so it can be edited or retried.
      setDraft((current) => (current.trim().length > 0 ? current : text));
      setFailure({ message: info.message, canRetry: info.canRetry, text, base: baseMessages });
      if (info.retryAfterSeconds !== undefined) {
        cooldownSecondsRef.current = info.retryAfterSeconds;
        cooldownDeadlineRef.current = null;
        setCooldownSeconds(info.retryAfterSeconds);
      }
    } finally {
      window.clearTimeout(timeoutTimer);
      if (requestRef.current === controller) {
        requestRef.current = null;
      }
      pendingRef.current = false;
      setPending(false);
    }
  }

  function retry(): void {
    if (!failure || !failure.canRetry) {
      return;
    }
    void submit(failure.text, failure.base);
  }

  function clearConversation(): void {
    if (pendingRef.current) {
      return;
    }
    setMessages([]);
    setFailure(null);
    setDraft('');
  }

  const canSend = draft.trim().length > 0 && !pending && !cooldownActive;

  return (
    <div className="min-w-0">
      <DashboardPageHeader
        eyebrow="Assistant"
        title="Recycling assistant"
        description="Ask general questions about waste categories, recycling, accepted materials, pickup steps and reducing waste."
        actions={
          messages.length > 0 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearConversation}
              disabled={pending}
            >
              <Trash2 aria-hidden="true" />
              Clear chat
            </Button>
          ) : undefined
        }
      />

      <section
        aria-label="Recycling assistant chat"
        className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border/70 bg-card"
      >
        <div
          role="log"
          aria-live="polite"
          aria-busy={pending}
          aria-label="Conversation with the recycling assistant"
          className="min-h-[22rem] max-h-[55dvh] flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:max-h-[60dvh] sm:p-5"
        >
          {messages.length === 0 && !pending ? (
            <div className="mx-auto flex max-w-xl flex-col items-center gap-3 py-8 text-center">
              <span className="grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
                <Sparkles className="size-5" aria-hidden="true" />
              </span>
              <div>
                <p className="font-semibold">What can I help you recycle?</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  I explain recycling and EcoTrash workflows. I cannot see your requests,
                  payments or account records.
                </p>
              </div>
              <div className="mt-2 flex w-full flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <Button
                    key={suggestion}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-auto max-w-full py-2 text-left whitespace-normal"
                    onClick={() => void submit(suggestion, [])}
                    disabled={pending || cooldownActive}
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            </div>
          ) : null}

          {messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                'flex min-w-0 gap-2',
                message.role === 'user' ? 'justify-end' : 'justify-start',
              )}
            >
              {message.role === 'assistant' ? (
                <span
                  aria-hidden="true"
                  className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"
                >
                  <Sparkles className="size-3.5" />
                </span>
              ) : null}
              <div
                className={cn(
                  'min-w-0 max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed break-words',
                  message.role === 'user'
                    ? 'rounded-br-sm bg-primary whitespace-pre-wrap text-primary-foreground'
                    : 'rounded-bl-sm bg-muted text-foreground',
                )}
              >
                <span className="sr-only">
                  {message.role === 'user' ? 'You said: ' : 'Assistant said: '}
                </span>
                {message.role === 'assistant' ? (
                  <AssistantMarkdown content={message.content} />
                ) : (
                  message.content
                )}
              </div>
            </div>
          ))}

          {pending ? (
            <div className="flex items-center gap-2" role="status" aria-live="polite">
              <span
                aria-hidden="true"
                className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-primary"
              >
                <Sparkles className="size-3.5" />
              </span>
              <span className="inline-flex items-center gap-1 rounded-2xl rounded-bl-sm bg-muted px-3.5 py-3">
                <span className="sr-only">The assistant is typing…</span>
                {[0, 1, 2].map((index) => (
                  <span
                    key={index}
                    aria-hidden="true"
                    className="size-1.5 animate-bounce rounded-full bg-muted-foreground/70 [animation-delay:-0.3s] motion-reduce:animate-none"
                    style={{ animationDelay: `${index * 0.15}s` }}
                  />
                ))}
              </span>
            </div>
          ) : null}

          <div ref={listEndRef} />
        </div>

        <div className="border-t border-border/70 p-4 sm:p-5">
          {failure ? (
            <div
              role="alert"
              className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="text-sm text-destructive">{failure.message}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {cooldownActive
                    ? `Your message is still in the box. Retry unlocks in ${cooldownSeconds}s.`
                    : `Your message is still in the box${failure.canRetry ? ' - retry it or edit it first.' : '.'}`}
                </p>
              </div>
              {failure.canRetry ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={retry}
                  disabled={pending || cooldownActive}
                >
                  <RotateCcw aria-hidden="true" />
                  {cooldownActive ? `Retry in ${cooldownSeconds}s` : 'Retry'}
                </Button>
              ) : null}
            </div>
          ) : null}

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void submit(draft);
            }}
            className="grid gap-2"
          >
            <label htmlFor="assistant-message" className="sr-only">
              Message the recycling assistant
            </label>
            <Textarea
              id="assistant-message"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (
                  event.key === 'Enter' &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  if (canSend) {
                    void submit(draft);
                  }
                }
              }}
              maxLength={ASSISTANT_MAX_MESSAGE_LENGTH}
              rows={2}
              placeholder="Ask about a material, recycling step or EcoTrash pickup process…"
              disabled={pending}
              className="min-h-20 resize-none"
              aria-describedby="assistant-composer-hint"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p id="assistant-composer-hint" className="text-xs text-muted-foreground">
                {draft.length}/{ASSISTANT_MAX_MESSAGE_LENGTH} · Enter sends, Shift+Enter adds
                a line
                {cooldownActive ? ` · Rate limited: retry in ${cooldownSeconds}s` : ''}
              </p>
              <Button type="submit" disabled={!canSend} aria-busy={pending}>
                {pending ? (
                  <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                ) : (
                  <Send aria-hidden="true" />
                )}
                Send
              </Button>
            </div>
          </form>
        </div>
      </section>

      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
        The assistant gives general recycling guidance only. It cannot access your customer
        records, request status, collection history or payments - use{' '}
        <span className="font-medium text-foreground">/dashboard/requests</span>,{' '}
        <span className="font-medium text-foreground">/dashboard/payments</span> or the
        operator/admin workspace for those.
      </p>
    </div>
  );
}
