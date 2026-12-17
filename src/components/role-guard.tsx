'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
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
    return <p className="muted">Loading your account…</p>;
  }

  if (!session) {
    return <p className="muted">Redirecting to sign in…</p>;
  }

  if (error) {
    return <p className="error">{error}</p>;
  }

  if (!user) {
    return <p className="muted">Loading your profile…</p>;
  }

  if (!allowedRoles.includes(user.role)) {
    return (
      <div className="card">
        <h2>Access denied</h2>
        <p>Your role ({user.role}) cannot view this page.</p>
      </div>
    );
  }

  return <>{typeof children === 'function' ? children(user) : children}</>;
}
