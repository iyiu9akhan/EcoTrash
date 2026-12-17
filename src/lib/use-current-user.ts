'use client';

import { useEffect, useState } from 'react';
import { ApiError, getCurrentUser, type ApiUser } from './api-client';
import { authClient } from './auth-client';

/**
 * Session + server-side profile. Role and active state come from the
 * API response, never from client-only state.
 */
export function useCurrentUser() {
  const { data: session, isPending: isSessionPending, error: sessionError } = authClient.useSession();
  const [user, setUser] = useState<ApiUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const authUserId = session?.user.id;

  useEffect(() => {
    if (!authUserId) {
      setUser(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setIsProfileLoading(true);

    getCurrentUser()
      .then(({ user: loadedUser }) => {
        if (!cancelled) {
          setUser(loadedUser);
          setError(null);
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setError(
            cause instanceof ApiError ? cause.message : 'Failed to load the user profile',
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsProfileLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authUserId]);

  return {
    session,
    user,
    error,
    sessionError,
    isLoading: isSessionPending || isProfileLoading,
  };
}
