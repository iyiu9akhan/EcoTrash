'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { StatusPage } from '@/components/status/status-page';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { ApiUser, Role } from '@/lib/api-client';
import { useCurrentUser } from '@/lib/use-current-user';

interface RoleGuardProps {
  allowedRoles: readonly Role[];
  children: ReactNode | ((user: ApiUser) => ReactNode);
}

/**
 * Client-side UX guard only. Every protected action is also enforced by the
 * server using the role stored in MongoDB.
 */
export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const router = useRouter();
  const { session, user, isLoading, error } = useCurrentUser();

  useEffect(() => {
    if (!isLoading && !session) {
      router.replace('/sign-in');
    }
  }, [isLoading, session, router]);

  if (isLoading) {
    return (
      <div role="status" aria-live="polite" className="grid w-full max-w-2xl gap-3">
        <span className="sr-only">Loading your account…</span>
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    );
  }

  if (!session) {
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Redirecting to sign in…
      </p>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="w-full max-w-xl min-w-0 rounded-2xl border border-destructive/25 bg-destructive/5 p-5"
      >
        <p className="text-sm font-medium break-words text-destructive">{error}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/sign-in">Sign in again</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/">Back to home</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div role="status" aria-live="polite" className="grid w-full max-w-2xl gap-3">
        <span className="sr-only">Loading your profile…</span>
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </div>
    );
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <StatusPage
        kind="forbidden"
        headingLevel={2}
        title="Access denied"
        description={`Your role (${user.role}) cannot view this page. If you followed a link, it may belong to another EcoTrash workspace.`}
        detail="Server-side role checks still protect every account."
      />
    );
  }

  return <>{typeof children === 'function' ? children(user) : children}</>;
}
