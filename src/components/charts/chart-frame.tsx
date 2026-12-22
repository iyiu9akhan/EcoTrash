'use client';

import { useId, type ReactNode } from 'react';
import { DashboardEmpty, DashboardError } from '@/components/dashboard/feedback';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export interface ChartFrameProps {
  title: string;
  description: string;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  isEmpty: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  /** Text alternative describing the plotted values for screen readers. */
  summary?: string | undefined;
  height?: number;
  className?: string;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Accessible chart container: one heading, an explicit text alternative, and
 * real loading/error/empty states instead of a blank or fabricated graphic.
 */
export function ChartFrame({
  title,
  description,
  isLoading,
  error,
  onRetry,
  isEmpty,
  emptyTitle = 'No data yet',
  emptyDescription = 'This chart fills in once there are matching records.',
  summary,
  height = 260,
  className,
  children,
  footer,
}: ChartFrameProps) {
  const headingId = useId();
  const label = summary ? `${title}. ${description} ${summary}` : `${title}. ${description}`;

  return (
    <section
      aria-labelledby={headingId}
      aria-busy={isLoading}
      className={cn('min-w-0 rounded-2xl border border-border/70 bg-card p-4 sm:p-5', className)}
    >
      <div className="mb-4 min-w-0">
        <h3 id={headingId} className="text-base font-semibold">
          {title}
        </h3>
        <p className="mt-0.5 max-w-prose text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>

      {isLoading ? (
        <div role="status" aria-live="polite">
          <span className="sr-only">Loading {title.toLowerCase()}…</span>
          <Skeleton aria-hidden="true" className="w-full rounded-xl" style={{ height }} />
        </div>
      ) : error ? (
        <DashboardError message={error} onRetry={onRetry} />
      ) : isEmpty ? (
        <DashboardEmpty title={emptyTitle} description={emptyDescription} />
      ) : (
        <div role="img" aria-label={label} className="min-w-0" style={{ height }}>
          {children}
        </div>
      )}

      {footer && !isLoading && !error ? <div className="mt-3">{footer}</div> : null}
    </section>
  );
}
