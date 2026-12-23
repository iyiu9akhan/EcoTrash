'use client';

import { useEffect, useRef, useState } from 'react';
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
 * Resolves the avatar shown across the header, sidebar and profile page.
 * A custom uploaded profile image wins over the Google/OAuth picture on the
 * auth session. Empty strings count as missing so a blank value never hides
 * the next fallback.
 */
export function resolveAvatarUrl(
  ...candidates: Array<string | null | undefined>
): string | null {
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim() !== '') {
      return candidate;
    }
  }
  return null;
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
  // The JWT cache is module scope, so it outlives this component. Any identity
  // change (for example signing in as another account in a different tab)
  // must drop it before the next request can reuse the previous account's
  // token.
  const previousAuthUserId = useRef<string | undefined>(authUserId);

  useEffect(() => {
    function handleUserUpdated(): void {
      setRevision((value) => value + 1);
    }

    window.addEventListener(USER_UPDATED_EVENT, handleUserUpdated);
    return () => window.removeEventListener(USER_UPDATED_EVENT, handleUserUpdated);
  }, []);

  useEffect(() => {
    if (previousAuthUserId.current !== authUserId) {
      clearAccessToken();
      previousAuthUserId.current = authUserId;
    }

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

  // Never expose a profile loaded for a different auth identity (for example
  // while switching accounts), even for the one render before the effect runs.
  const currentUser = user !== null && user.authUserId === authUserId ? user : null;

  // `isProfileLoading` flips inside an effect, so there is one render where the
  // session exists but neither the fetch nor the loading flag has started yet.
  // Treat that window as loading too, otherwise consumers paint the raw OAuth
  // picture for a frame and then swap it for the saved profile image. This is
  // only true before the first profile arrives: a later refetch keeps the
  // current profile visible instead of blinking back to initials.
  const isProfileHydrating = Boolean(authUserId) && currentUser === null && error === null;

  return {
    session,
    user: currentUser,
    error,
    sessionError,
    avatarUrl: resolveAvatarUrl(currentUser?.profileImage, session?.user.image),
    isProfileHydrating,
    isLoading: isSessionPending || isProfileLoading || isProfileHydrating,
  };
}
