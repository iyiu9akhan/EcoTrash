'use client';

import { useCallback, useEffect, useState } from 'react';
import { ApiError } from './api-client';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type NotificationListResponse,
} from './notifications';

const DEFAULT_POLL_MS = 30_000;
const NOTIFICATIONS_UPDATED_EVENT = 'ecotrash:notifications-updated';

/**
 * Tells every mounted notification feed (header bell, notifications page) to
 * reconcile after a read-state mutation so unread badges cannot drift.
 */
export function notifyNotificationsUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT));
  }
}

interface FeedState {
  data: NotificationListResponse | null;
  error: string | null;
  isLoading: boolean;
  isMutating: boolean;
}

export interface NotificationsFeed extends FeedState {
  refresh: () => void;
  markRead: (notificationId: string) => Promise<void>;
  markAllRead: () => Promise<void>;
}

export interface UseNotificationsFeedOptions {
  enabled: boolean;
  page?: number;
  limit?: number;
  isRead?: boolean;
  pollMs?: number;
}

function notificationsErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'Sign in to see your notifications.';
    }
    if (error.status === 429) {
      return 'Too many notification updates. Please wait a moment.';
    }
  }
  return 'Could not load your notifications. Please try again.';
}

/**
 * Owner-scoped notification feed with plain HTTP polling (no sockets).
 * Polls only while the tab is visible, refreshes on focus, and applies
 * optimistic read-state updates on top of the last server response.
 */
export function useNotificationsFeed({
  enabled,
  page = 1,
  limit = 8,
  isRead,
  pollMs = DEFAULT_POLL_MS,
}: UseNotificationsFeedOptions): NotificationsFeed {
  const [state, setState] = useState<FeedState>({
    data: null,
    error: null,
    isLoading: false,
    isMutating: false,
  });
  const [revision, setRevision] = useState(0);

  // Mutation in one feed (bell or page) refreshes every other feed instance.
  useEffect(() => {
    const handleUpdated = (): void => setRevision((value) => value + 1);
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleUpdated);
    return () => window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, handleUpdated);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setState({ data: null, error: null, isLoading: false, isMutating: false });
      return;
    }

    let active = true;
    let inFlight = false;
    const controller = new AbortController();

    const run = async (showLoading: boolean): Promise<void> => {
      if (inFlight) {
        return;
      }
      inFlight = true;
      if (showLoading) {
        setState((previous) => ({ ...previous, isLoading: true, error: null }));
      }

      try {
        const data = await listNotifications(
          {
            page,
            limit,
            ...(isRead !== undefined ? { isRead } : {}),
          },
          controller.signal,
        );
        if (active) {
          setState((previous) => ({ ...previous, data, isLoading: false, error: null }));
        }
      } catch (error) {
        if (active && !controller.signal.aborted) {
          setState((previous) => ({
            ...previous,
            isLoading: false,
            error: notificationsErrorMessage(error),
          }));
        }
      } finally {
        inFlight = false;
      }
    };

    void run(true);

    const intervalId = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void run(false);
      }
    }, pollMs);

    const refreshWhenVisible = (): void => {
      if (document.visibilityState === 'visible') {
        void run(false);
      }
    };

    document.addEventListener('visibilitychange', refreshWhenVisible);
    window.addEventListener('focus', refreshWhenVisible);

    return () => {
      active = false;
      controller.abort();
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
      window.removeEventListener('focus', refreshWhenVisible);
    };
  }, [enabled, page, limit, isRead, pollMs, revision]);

  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  const markRead = useCallback(
    async (notificationId: string): Promise<void> => {
      setState((previous) => ({ ...previous, isMutating: true }));
      try {
        await markNotificationRead(notificationId);
        notifyNotificationsUpdated();
        setState((previous) => {
          if (!previous.data) {
            return { ...previous, isMutating: false };
          }

          const target = previous.data.notifications.find(
            (notification) => notification.id === notificationId,
          );
          const wasUnread = target?.isRead === false;
          const notifications = previous.data.notifications
            .map((notification) =>
              notification.id === notificationId
                ? {
                    ...notification,
                    isRead: true,
                    readAt: notification.readAt ?? new Date().toISOString(),
                  }
                : notification,
            )
            .filter((notification) => (isRead === false ? notification.isRead === false : true));

          return {
            ...previous,
            isMutating: false,
            data: {
              ...previous.data,
              notifications,
              unreadCount: wasUnread
                ? Math.max(0, previous.data.unreadCount - 1)
                : previous.data.unreadCount,
            },
          };
        });
      } catch {
        setState((previous) => ({
          ...previous,
          isMutating: false,
          error: 'Could not mark that notification as read. Please try again.',
        }));
      }
    },
    [isRead],
  );

  const markAllRead = useCallback(async (): Promise<void> => {
    setState((previous) => ({ ...previous, isMutating: true }));
    try {
      await markAllNotificationsRead();
      notifyNotificationsUpdated();
      setState((previous) => {
        if (!previous.data) {
          return { ...previous, isMutating: false };
        }

        return {
          ...previous,
          isMutating: false,
          data: {
            ...previous.data,
            notifications:
              isRead === false
                ? []
                : previous.data.notifications.map((notification) => ({
                    ...notification,
                    isRead: true,
                    readAt: notification.readAt ?? new Date().toISOString(),
                  })),
            unreadCount: 0,
          },
        };
      });
    } catch {
      setState((previous) => ({
        ...previous,
        isMutating: false,
        error: 'Could not mark your notifications as read. Please try again.',
      }));
    }
  }, [isRead]);

  return { ...state, refresh, markRead, markAllRead };
}
