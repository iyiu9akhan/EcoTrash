'use client';

import { Loader2 } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DEFAULT_AUTHENTICATED_ROUTE,
  POST_AUTH_CONTINUE_ROUTE,
  homeRouteForRole,
  resolveSafeNextPath,
} from '@/lib/role-routes';
import { markSessionHint } from '@/lib/session-hint';
import { useCurrentUser } from '@/lib/use-current-user';

/**
 * Post-OAuth landing. The server profile decides the role home; an explicit
 * safe `next` is forwarded untouched so the destination's own RoleGuard and
 * the API authorization still apply.
 */
function ContinueRouting() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Guard against `next` pointing back at this route (redirect loop).
  const candidate = resolveSafeNextPath(searchParams.get('next'));
  const safeNext = candidate === POST_AUTH_CONTINUE_ROUTE ? null : candidate;
  const { session, user, isLoading, error } = useCurrentUser();

  useEffect(() => {
    if (isLoading) {
      return;
    }

    if (!session) {
      router.replace(
        safeNext ? `/sign-in?next=${encodeURIComponent(safeNext)}` : '/sign-in',
      );
      return;
    }

    // The server-side workspace gate reads this hint cookie, so it must be set
    // before navigating into /admin, /operator or /dashboard.
    markSessionHint();

    if (user) {
      router.replace(safeNext ?? homeRouteForRole(user.role));
      return;
    }

    // The session exists but the profile could not be loaded: fall back to the
    // shared overview instead of leaving the person on a spinner forever.
    if (error) {
      router.replace(safeNext ?? DEFAULT_AUTHENTICATED_ROUTE);
    }
  }, [safeNext, isLoading, session, user, error, router]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto flex w-full max-w-md flex-col items-center gap-4 rounded-3xl border border-border/80 bg-card p-8 text-center shadow-sm"
    >
      <span className="grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
        <Loader2 className="size-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      </span>
      <p className="font-semibold">Taking you to your workspace…</p>
      <p className="text-sm text-muted-foreground">
        We are resolving your EcoTrash role and the right starting page.
      </p>
      <div className="mt-2 grid w-full gap-2" aria-hidden="true">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="mx-auto h-3 w-2/3" />
      </div>
    </div>
  );
}

export default function ContinuePage() {
  return (
    <Suspense
      fallback={
        <div
          role="status"
          aria-live="polite"
          className="mx-auto flex w-full max-w-md flex-col items-center gap-3 rounded-3xl border border-border/80 bg-card p-8 text-center shadow-sm"
        >
          <Loader2
            className="size-5 animate-spin text-primary motion-reduce:animate-none"
            aria-hidden="true"
          />
          <p className="sr-only">Preparing your workspace…</p>
        </div>
      }
    >
      <ContinueRouting />
    </Suspense>
  );
}
