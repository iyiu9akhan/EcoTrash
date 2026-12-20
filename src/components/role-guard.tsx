'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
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
      <div role="status" aria-live="polite" className="grid gap-3">
        <span className="sr-only">Loading your account…</span>
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    );
  }

  if (!session) {
    return <p className="text-sm text-muted-foreground">Redirecting to sign in…</p>;
  }

  if (error) {
    return <p className="text-sm font-medium text-destructive">{error}</p>;
  }

  if (!user) {
    return (
      <div role="status" aria-live="polite" className="grid gap-3">
        <span className="sr-only">Loading your profile…</span>
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </div>
    );
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="rounded-2xl border border-border/70 bg-card p-6">
        <h2 className="text-h3">Access denied</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Your role ({user.role}) cannot view this page.
        </p>
      </div>
    );
  }

  return <>{typeof children === 'function' ? children(user) : children}</>;
}
