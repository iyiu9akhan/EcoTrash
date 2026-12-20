'use client';

import { Search } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

/**
 * Shared list-screen toolbar. Search gets its own full-width row on small
 * screens; filters wrap into a tidy grid underneath (and inline on sm+).
 */
export function ListToolbar({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn('mb-4 grid min-w-0 gap-2 sm:gap-3', className)}>{children}</div>;
}

/** Search form with an inset icon and a button that can never overlap the input. */
export function ListSearchForm({
  value,
  onChange,
  onSubmit,
  placeholder,
  ariaLabel,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  placeholder: string;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <form
      onSubmit={onSubmit}
      role="search"
      className={cn('flex w-full min-w-0 items-center gap-2', className)}
    >
      <div className="relative min-w-0 flex-1 min-[360px]:min-w-[200px]">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 size-4 shrink-0 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-label={ariaLabel}
          className="pl-9"
        />
      </div>
      <Button type="submit" variant="secondary" className="shrink-0">
        Search
      </Button>
    </form>
  );
}

/**
 * Wrapping row for filter/sort selects. Children should use `w-full sm:w-*`
 * so each control fills its cell on narrow screens and keeps its own width
 * from sm upwards.
 */
export function ListFilters({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'grid min-w-0 grid-cols-1 gap-2 min-[480px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-center',
        className,
      )}
    >
      {children}
    </div>
  );
}
