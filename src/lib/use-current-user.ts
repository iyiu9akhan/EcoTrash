'use client';

import { useEffect, useState } from 'react';
import { ApiError, clearAccessToken, getCurrentUser, type ApiUser } from './api-client';
import { authClient } from './auth-client';

const USER_UPDATED_EVENT = 'ecotrash:user-updated';

/** Tells every mounted useCurrentUser instance to refetch after a mutation. */
export function notifyCurrentUserUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(USER_UPDATED_EVENT));
  }
}

/**
 * Session + server-side profile. Role and active state come from the
 * API response, never from client-only state.
 */
export function useCurrentUser() {
  const { data: session, isPending: isSessionPending, error: sessionError } = authClient.useSession();
  const [user, setUser] = useState<ApiUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [revision, setRevision] = useState(0);
  const authUserId = session?.user.id;

  useEffect(() => {
    function handleUserUpdated(): void {
      setRevision((value) => value + 1);
    }

    window.addEventListener(USER_UPDATED_EVENT, handleUserUpdated);
    return () => window.removeEventListener(USER_UPDATED_EVENT, handleUserUpdated);
  }, []);

  useEffect(() => {
    if (!authUserId) {
      // Signed out, expired session or a failed session check: never keep a
      // JWT cached past the session it was minted for.
      clearAccessToken();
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
          if (cause instanceof ApiError && cause.status === 401) {
            clearAccessToken();
          }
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
  }, [authUserId, revision]);

  return {
    session,
    user,
    error,
    sessionError,
    isLoading: isSessionPending || isProfileLoading,
  };
}
