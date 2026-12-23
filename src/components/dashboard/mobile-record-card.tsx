import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Stacked record list shown below `md` in place of wide tables. It keeps the
 * EcoTrash paper-card look: soft cream surface, hairline border, deep-green
 * primary text.
 */
export function MobileRecordList({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <ul className={cn('grid min-w-0 gap-3 md:hidden', className)}>{children}</ul>;
}

export function MobileRecordCard({
  title,
  subtitle,
  badge,
  meta,
  actions,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  badge?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <li
      className={cn(
        'min-w-0 rounded-2xl border border-border/70 bg-card p-4 text-card-foreground',
        className,
      )}
    >
      <div className="flex min-w-0 items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="min-w-0 font-medium break-words">{title}</div>
          {subtitle ? (
            <div className="mt-0.5 min-w-0 truncate text-xs text-muted-foreground">
              {subtitle}
            </div>
          ) : null}
        </div>
        {badge ? <div className="shrink-0">{badge}</div> : null}
      </div>

      {meta ? <dl className="mt-3 grid min-w-0 grid-cols-2 gap-x-3 gap-y-2">{meta}</dl> : null}

      {actions ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
          {actions}
        </div>
      ) : null}
    </li>
  );
}

export function MobileRecordField({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('min-w-0', className)}>
      <dt className="text-[0.65rem] font-semibold tracking-wide text-muted-foreground uppercase">
        {label}
      </dt>
      <dd className="mt-0.5 min-w-0 text-sm break-words">{children}</dd>
    </div>
  );
}
