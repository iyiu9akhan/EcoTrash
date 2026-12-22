import { Bell, Check, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { DashboardEmpty } from '@/components/dashboard/feedback';
import { Button } from '@/components/ui/button';
import type { Role } from '@/lib/api-client';
import { formatDhakaDateTime } from '@/lib/format';
import { notificationHref, type ApiNotification } from '@/lib/notifications';
import { cn } from '@/lib/utils';

interface NotificationListProps {
  notifications: readonly ApiNotification[];
  role: Role | null | undefined;
  onMarkRead?: (notificationId: string) => void;
  onNavigate?: () => void;
  isBusy?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function NotificationList({
  notifications,
  role,
  onMarkRead,
  onNavigate,
  isBusy = false,
  emptyTitle = 'No notifications yet',
  emptyDescription = 'Updates about your pickup requests, collections and payments will appear here.',
}: NotificationListProps) {
  if (notifications.length === 0) {
    return (
      <DashboardEmpty
        icon={Bell}
        title={emptyTitle}
        description={emptyDescription}
      />
    );
  }

  return (
    <ul className="min-w-0 divide-y divide-border/70 overflow-hidden rounded-2xl border border-border/70 bg-card">
      {notifications.map((notification) => {
        const href = notificationHref(notification, role);

        return (
          <li
            key={notification.id}
            className={cn(
              'flex min-w-0 gap-3 px-4 py-3.5',
              !notification.isRead && 'bg-primary/[0.03]',
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'mt-1.5 size-2 shrink-0 rounded-full',
                notification.isRead ? 'bg-border' : 'bg-primary',
              )}
            />
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-3 gap-y-1">
                <p
                  className={cn(
                    'min-w-0 text-sm break-words',
                    notification.isRead ? 'font-medium' : 'font-semibold',
                  )}
                >
                  {notification.title}
                  {!notification.isRead ? (
                    <span className="sr-only"> (unread)</span>
                  ) : null}
                </p>
                <time
                  dateTime={notification.createdAt}
                  className="shrink-0 text-[0.65rem] text-muted-foreground"
                >
                  {formatDhakaDateTime(notification.createdAt)}
                </time>
              </div>
              <p className="mt-1 text-xs leading-relaxed break-words text-muted-foreground">
                {notification.message}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-1">
                {href ? (
                  <Button asChild variant="ghost" size="sm">
                    <Link href={href} {...(onNavigate ? { onClick: onNavigate } : {})}>
                      Open
                      <ChevronRight aria-hidden="true" />
                    </Link>
                  </Button>
                ) : null}
                {!notification.isRead && onMarkRead ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => onMarkRead(notification.id)}
                  >
                    <Check aria-hidden="true" />
                    Mark read
                  </Button>
                ) : null}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
