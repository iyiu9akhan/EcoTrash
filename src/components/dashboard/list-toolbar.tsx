'use client';

import { Search } from 'lucide-react';
import type { ReactNode } from 'react';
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

/**
 * Live search form with an inset icon. Results update while typing (the list
 * debounces the value), so there is no redundant submit button; pressing
 * Enter keeps the accessible form semantics without reloading the page.
 */
export function ListSearchForm({
  value,
  onChange,
  placeholder,
  ariaLabel,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <form
      onSubmit={(event) => event.preventDefault()}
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
          maxLength={120}
          className="pl-9"
        />
      </div>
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
