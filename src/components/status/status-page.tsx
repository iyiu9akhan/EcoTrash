import { AlertTriangle, Compass, LockKeyhole, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

export type StatusKind = 'not-found' | 'error' | 'unauthorized' | 'forbidden';

interface StatusPageProps {
  kind: StatusKind;
  /** Small reference line such as "404" or "Something went wrong". */
  code?: string;
  title: string;
  description: string;
  /** Optional detail (already sanitized - never a stack trace or secret). */
  detail?: string;
  /** Extra action rendered before the default links. */
  action?: ReactNode;
  /** Hide the default home/dashboard links. */
  showDefaultActions?: boolean;
  /**
   * Heading level for the title. Workspace error views render inside the
   * dashboard shell, which already owns the page `h1`, so they pass 2.
   */
  headingLevel?: 1 | 2;
}

const STATUS_META: Record<
  StatusKind,
  { icon: LucideIcon; tone: string; surface: string; code: string }
> = {
  'not-found': {
    icon: Compass,
    tone: 'text-primary',
    surface: 'bg-primary/10',
    code: '404',
  },
  error: {
    icon: AlertTriangle,
    tone: 'text-destructive',
    surface: 'bg-destructive/10',
    code: '500',
  },
  unauthorized: {
    icon: LockKeyhole,
    tone: 'text-warning',
    surface: 'bg-warning/15',
    code: '401',
  },
  forbidden: {
    icon: ShieldAlert,
    tone: 'text-destructive',
    surface: 'bg-destructive/10',
    code: '403',
  },
};

/**
 * Shared recovery screen for 401/403/404/500 states. It only ever renders
 * curated copy (plus an optional sanitized reference) - stack traces, tokens
 * and server internals stay out of the UI.
 */
export function StatusPage({
  kind,
  code,
  title,
  description,
  detail,
  action,
  showDefaultActions = true,
  headingLevel = 1,
}: StatusPageProps) {
  const meta = STATUS_META[kind];
  const Icon = meta.icon;
  const Heading = headingLevel === 2 ? 'h2' : 'h1';

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-1 py-10 text-center sm:py-16">
      <span
        className={`grid size-14 place-items-center rounded-2xl ${meta.surface} ${meta.tone}`}
      >
        <Icon className="size-7" aria-hidden="true" />
      </span>
      <p className="mt-5 text-eyebrow font-semibold uppercase text-muted-foreground">
        {code ?? meta.code}
      </p>
      <Heading className="mt-2 text-h1 text-balance">{title}</Heading>
      <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted-foreground sm:text-base">
        {description}
      </p>
      {detail ? (
        <p className="mt-3 max-w-prose rounded-xl border border-border/70 bg-card px-4 py-2 text-xs break-words text-muted-foreground">
          {detail}
        </p>
      ) : null}

      <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
        {action}
        {showDefaultActions ? (
          <>
            <Button asChild>
              <Link href="/dashboard">Go to dashboard</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/">Back to home</Link>
            </Button>
            {kind === 'unauthorized' || kind === 'forbidden' ? (
              <Button asChild variant="ghost">
                <Link href="/sign-in">Sign in</Link>
              </Button>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}
