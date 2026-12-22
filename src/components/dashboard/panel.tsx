import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Panel({
  title,
  description,
  action,
  children,
  className,
  headingLevel = 3,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Use 2 when the panel is the page's main section (no other h2 above it). */
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';

  return (
    <section className={cn('min-w-0 rounded-2xl border border-border/70 bg-card p-4 sm:p-5', className)}>
      <div className="mb-4 flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Heading className="text-base font-semibold">{title}</Heading>
          {description ? (
            <p className="mt-0.5 max-w-prose text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="min-w-0 break-words text-sm">{children}</dd>
    </div>
  );
}

export function Metric({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: ReactNode;
  detail?: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
      <div className="flex min-w-0 items-center justify-between gap-3">
        <p className="min-w-0 text-sm text-muted-foreground">{label}</p>
        {Icon ? <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" /> : null}
      </div>
      <p className="mt-2 min-w-0 text-xl font-semibold break-words tabular-nums sm:text-2xl">{value}</p>
      {detail ? (
        <p className="mt-1 min-w-0 text-xs leading-relaxed break-words text-muted-foreground">
          {detail}
        </p>
      ) : null}
    </div>
  );
}
