'use client';

import { ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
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
    return <p className="text-sm text-muted-foreground">Redirecting to sign in…</p>;
  }

  if (error) {
    return <p className="text-sm font-medium text-destructive">{error}</p>;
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
      <div className="w-full max-w-xl min-w-0 rounded-2xl border border-border/70 bg-card p-5 sm:p-6">
        <span className="grid size-10 place-items-center rounded-full bg-destructive/10 text-destructive">
          <ShieldAlert className="size-5" aria-hidden="true" />
        </span>
        <h2 className="mt-3 text-h3">Access denied</h2>
        <p className="mt-2 max-w-prose text-sm leading-relaxed break-words text-muted-foreground">
          Your role ({user.role}) cannot view this page. If you followed a link, it may belong to
          another EcoTrash workspace.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild size="sm">
            <Link href="/dashboard">Go to dashboard</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/">Back to home</Link>
          </Button>
        </div>
      </div>
    );
  }

  return <>{typeof children === 'function' ? children(user) : children}</>;
}
