'use client';

import { Bell, CheckCheck } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { NotificationList } from '@/components/notifications/notification-list';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import type { Role } from '@/lib/api-client';
import { unreadBadgeLabel } from '@/lib/notification-links';
import { useNotificationsFeed } from '@/lib/use-notifications';

interface NotificationBellProps {
  enabled: boolean;
  role: Role | null | undefined;
}

export function NotificationBell({ enabled, role }: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const feed = useNotificationsFeed({ enabled, limit: 8 });
  const unreadCount = feed.data?.unreadCount ?? 0;

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="relative"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="notification-sheet"
        aria-label={
          unreadCount > 0 ? `Open notifications, ${unreadCount} unread` : 'Open notifications'
        }
      >
        <Bell aria-hidden="true" />
        {unreadCount > 0 ? (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 grid min-w-4.5 place-items-center rounded-full bg-destructive px-1 text-[0.6rem] leading-4 font-bold text-destructive-foreground"
          >
            {unreadBadgeLabel(unreadCount)}
          </span>
        ) : null}
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" id="notification-sheet" className="gap-3 overflow-hidden">
          <SheetHeader className="shrink-0">
            <SheetTitle>Notifications</SheetTitle>
            <SheetDescription>
              {unreadCount > 0
                ? `${unreadCount} unread update${unreadCount === 1 ? '' : 's'} from your EcoTrash activity.`
                : 'Updates from your EcoTrash activity.'}
            </SheetDescription>
          </SheetHeader>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {feed.isLoading && !feed.data ? (
              <div className="grid gap-2" role="status" aria-live="polite">
                <span className="sr-only">Loading notifications…</span>
                {[0, 1, 2].map((index) => (
                  <Skeleton key={index} className="h-20 w-full rounded-xl" />
                ))}
              </div>
            ) : !feed.data && feed.error ? (
              <div className="rounded-2xl border border-destructive/25 bg-destructive/5 p-4">
                <p className="text-sm font-medium text-destructive">{feed.error}</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={feed.refresh}
                >
                  Try again
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {feed.error ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-3 py-2">
                    <p className="min-w-0 text-xs text-destructive">{feed.error}</p>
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
                  onNavigate={() => setOpen(false)}
                  emptyTitle="You are all caught up"
                  emptyDescription="New notifications about your requests, collections and payments will appear here."
                />
              </div>
            )}
          </div>

          <SheetFooter className="sticky bottom-0 z-10 shrink-0 gap-2 border-t border-border bg-card pt-3">
            <Button
              type="button"
              variant="outline"
              disabled={unreadCount === 0 || feed.isMutating}
              onClick={() => void feed.markAllRead()}
            >
              <CheckCheck aria-hidden="true" />
              Mark all as read
            </Button>
            <Button asChild variant="ghost">
              <Link href="/dashboard/notifications" onClick={() => setOpen(false)}>
                View all notifications
              </Link>
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  );
}
