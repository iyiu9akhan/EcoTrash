'use client';

import { CheckCheck, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { DashboardError } from '@/components/dashboard/feedback';
import { DashboardPageHeader } from '@/components/dashboard/page-header';
import { NotificationList } from '@/components/notifications/notification-list';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { Role } from '@/lib/api-client';
import { useClampedPage } from '@/lib/use-clamped-page';
import { useNotificationsFeed } from '@/lib/use-notifications';

type ReadFilter = 'all' | 'unread';

const PAGE_SIZE = 20;

export function NotificationsView({ role }: { role: Role }) {
  const [filter, setFilter] = useState<ReadFilter>('all');
  const [page, setPage] = useState(1);

  const feed = useNotificationsFeed({
    enabled: true,
    page,
    limit: PAGE_SIZE,
    ...(filter === 'unread' ? { isRead: false } : {}),
  });

  const pagination = feed.data?.pagination;
  useClampedPage(page, pagination?.pages, setPage);
  const unreadCount = feed.data?.unreadCount ?? 0;

  function chooseFilter(next: ReadFilter): void {
    setFilter(next);
    setPage(1);
  }

  return (
    <div className="min-w-0">
      <DashboardPageHeader
        eyebrow="Account"
        title="Notifications"
        description="Updates about your pickup requests, collections, recycling and payments. Refreshes automatically while this tab is open."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={feed.refresh}
              disabled={feed.isLoading}
            >
              <RefreshCw
                aria-hidden="true"
                className={feed.isLoading ? 'animate-spin motion-reduce:animate-none' : undefined}
              />
              Refresh
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={unreadCount === 0 || feed.isMutating}
              onClick={() => void feed.markAllRead()}
            >
              <CheckCheck aria-hidden="true" />
              Mark all read
            </Button>
          </>
        }
      />

      <div
        role="group"
        aria-label="Filter notifications"
        className="mb-4 flex flex-wrap items-center gap-2"
      >
        {(
          [
            ['all', 'All'],
            ['unread', `Unread${unreadCount > 0 ? ` (${unreadCount})` : ''}`],
          ] as const
        ).map(([value, label]) => (
          <Button
            key={value}
            type="button"
            size="sm"
            variant={filter === value ? 'default' : 'outline'}
            aria-pressed={filter === value}
            onClick={() => chooseFilter(value)}
          >
            {label}
          </Button>
        ))}
      </div>

      {feed.isLoading && !feed.data ? (
        <div className="grid gap-2" role="status" aria-live="polite">
          <span className="sr-only">Loading notifications…</span>
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : !feed.data && feed.error ? (
        <DashboardError message={feed.error} onRetry={feed.refresh} />
      ) : (
        <>
          {feed.error ? (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-3 py-2">
              <p className="min-w-0 text-sm text-destructive">{feed.error}</p>
              <Button type="button" variant="ghost" size="sm" onClick={feed.refresh}>
                Retry
              </Button>
            </div>
          ) : null}

          <NotificationList
            notifications={feed.data?.notifications ?? []}
            role={role}
            isBusy={feed.isMutating}
            onMarkRead={(id) => void feed.markRead(id)}
            emptyTitle={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            emptyDescription={
              filter === 'unread'
                ? 'You have read everything. New updates will appear here.'
                : 'Updates about your pickup requests, collections and payments will appear here.'
            }
          />

          {pagination && pagination.pages > 1 ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                Page {pagination.page} of {pagination.pages} · {pagination.total} total
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1 || feed.isLoading}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.pages || feed.isLoading}
                  onClick={() => setPage((value) => value + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}

      <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
        Notifications are private to your account. Times are shown in Asia/Dhaka
        (UTC+06:00).
      </p>
      <span className="sr-only" aria-live="polite">
        {feed.isMutating ? 'Updating notifications…' : ''}
      </span>
    </div>
  );
}
