import { Skeleton } from '@/components/ui/skeleton';

/** Route-transition skeleton for the public marketing and catalogue pages. */
export default function Loading() {
  return (
    <div className="min-w-0" role="status" aria-live="polite">
      <span className="sr-only">Loading page…</span>
      <div className="grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12">
        <div className="min-w-0">
          <Skeleton className="h-6 w-48 rounded-full" />
          <Skeleton className="mt-5 h-16 w-full max-w-lg" />
          <Skeleton className="mt-5 h-4 w-full max-w-xl" />
          <Skeleton className="mt-2 h-4 w-3/4 max-w-md" />
          <div className="mt-7 flex flex-wrap gap-3">
            <Skeleton className="h-12 w-40 rounded-xl" />
            <Skeleton className="h-12 w-36 rounded-xl" />
          </div>
        </div>
        <Skeleton className="h-64 w-full rounded-[2rem_2rem_2rem_0.75rem] sm:h-72" />
      </div>

      <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div key={index} className="rounded-2xl border border-border/70 bg-card p-5">
            <Skeleton className="h-10 w-10 rounded-xl" />
            <Skeleton className="mt-4 h-5 w-32" />
            <Skeleton className="mt-2 h-4 w-full" />
            <Skeleton className="mt-1 h-4 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  );
}
