import { Skeleton } from '@/components/ui/skeleton';

/**
 * Route-transition skeletons used by `loading.tsx` boundaries. Everything is
 * decorative (`aria-hidden`) except the polite status line, so screen readers
 * hear "Loading" once instead of every placeholder box.
 */
function LoadingAnnouncer({ label }: { label: string }) {
  return (
    <div role="status" aria-live="polite" className="min-w-0">
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function PageHeaderSkeleton() {
  return (
    <div className="mb-6 grid gap-3 sm:mb-8">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-8 w-64 max-w-full" />
      <Skeleton className="h-4 w-full max-w-md" />
    </div>
  );
}

export function MetricGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5"
        >
          <Skeleton className="h-4 w-24" />
          <Skeleton className="mt-3 h-7 w-20" />
          <Skeleton className="mt-2 h-3 w-32 max-w-full" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5, columns = 5 }: { rows?: number; columns?: number }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border/70 bg-card">
      <div className="flex gap-4 border-b border-border/70 px-4 py-3">
        {Array.from({ length: columns }, (_, index) => (
          <Skeleton key={index} className="h-3 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, rowIndex) => (
        <div key={rowIndex} className="flex gap-4 border-b border-border/70 px-4 py-4 last:border-0">
          {Array.from({ length: columns }, (_, columnIndex) => (
            <Skeleton key={columnIndex} className="h-4 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function FormSkeleton({ fields = 4 }: { fields?: number }) {
  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-border/70 bg-card p-6">
      <Skeleton className="h-7 w-40" />
      <Skeleton className="mt-2 h-4 w-full" />
      <div className="mt-6 grid gap-4">
        {Array.from({ length: fields }, (_, index) => (
          <div key={index} className="grid gap-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        ))}
        <Skeleton className="h-10 w-full rounded-lg" />
      </div>
    </div>
  );
}

export function ChatSkeleton() {
  return (
    <div className="min-w-0">
      <PageHeaderSkeleton />
      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card">
        <div className="grid min-h-[22rem] content-start gap-4 p-4 sm:p-5">
          <div className="flex justify-end">
            <Skeleton className="h-12 w-2/3 max-w-sm rounded-2xl" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="size-7 shrink-0 rounded-full" />
            <Skeleton className="h-24 w-3/4 max-w-md rounded-2xl" />
          </div>
          <div className="flex justify-end">
            <Skeleton className="h-10 w-1/2 max-w-xs rounded-2xl" />
          </div>
        </div>
        <div className="grid gap-2 border-t border-border/70 p-4 sm:p-5">
          <Skeleton className="h-20 w-full rounded-lg" />
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-10 w-24 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function PageSkeleton({ label = 'Loading page…' }: { label?: string }) {
  return (
    <div className="min-w-0">
      <LoadingAnnouncer label={label} />
      <PageHeaderSkeleton />
      <MetricGridSkeleton />
      <div className="mt-6">
        <TableSkeleton />
      </div>
    </div>
  );
}
