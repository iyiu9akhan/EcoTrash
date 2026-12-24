'use client';

import {
  Bot,
  CalendarClock,
  ClipboardList,
  Clock3,
  LayoutDashboard,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { DashboardEmpty, DashboardError, DashboardLoading } from './feedback';
import { DashboardPageHeader } from './page-header';
import { Metric, Panel } from './panel';
import { RequestStatusBadge } from './status-badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  formatBdt,
  formatDhakaDate,
  formatDhakaDateInput,
  formatDhakaTime,
  todayInDhaka,
} from '@/lib/format';
import { getOperatorSummary, listOperatorRequests } from '@/lib/operator';
import type { RequestStatus } from '@/lib/requests';
import { useApiResource } from '@/lib/use-api-resource';

/**
 * OPERATOR home on the shared /dashboard route: an operational snapshot that
 * complements (never replaces) the canonical /operator console.
 */
export function OperatorDashboard() {
  const summaryResource = useApiResource(
    (signal) => getOperatorSummary(signal),
    'dashboard-operator-summary',
  );
  const scheduleResource = useApiResource(
    (signal) =>
      listOperatorRequests(
        { status: 'SCHEDULED', sort: 'scheduledAt', order: 'asc', limit: 20 },
        signal,
      ),
    'dashboard-operator-schedule',
  );

  const summary = summaryResource.data?.summary;
  const scheduled = scheduleResource.data?.requests ?? [];
  const today = todayInDhaka();

  const todaysPickups = scheduled.filter(
    (pickup) => pickup.scheduledAt && formatDhakaDateInput(pickup.scheduledAt) === today,
  );
  // The list is already sorted by scheduledAt ascending, so these are the
  // nearest other pickups (including any overdue ones that still need action).
  const otherScheduled = scheduled
    .filter(
      (pickup) => pickup.scheduledAt && formatDhakaDateInput(pickup.scheduledAt) !== today,
    )
    .slice(0, 3);

  return (
    <div className="min-w-0">
      <DashboardPageHeader
        eyebrow="Workspace"
        title="Operator home"
        description="Your assigned workload, today's schedule and the fastest path into the collection queue."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                summaryResource.reload();
                scheduleResource.reload();
              }}
              disabled={summaryResource.isLoading || scheduleResource.isLoading}
            >
              <RefreshCw
                aria-hidden="true"
                className={
                  summaryResource.isLoading || scheduleResource.isLoading
                    ? 'animate-spin motion-reduce:animate-none'
                    : undefined
                }
              />
              Refresh
            </Button>
            <Button asChild>
              <Link href="/operator/requests">
                <ClipboardList aria-hidden="true" />
                Open assigned queue
              </Link>
            </Button>
          </>
        }
      />

      {summaryResource.error ? (
        <DashboardError message={summaryResource.error} onRetry={summaryResource.reload} />
      ) : (
        <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summary ? (
            <>
              <Metric
                label="Active pickups"
                value={summary.activeRequests}
                detail="Assigned and still in progress"
                icon={ClipboardList}
              />
              <Metric
                label="Ready to schedule"
                value={summary.approved}
                detail="Approved, waiting for a date"
                icon={CalendarClock}
              />
              <Metric
                label="Today's pickups"
                value={
                  scheduleResource.isLoading ? '…' : String(todaysPickups.length).padStart(2, '0')
                }
                detail="Scheduled for today in Dhaka"
                icon={Clock3}
              />
              <Metric
                label="Awaiting payment"
                value={formatBdt(summary.awaitingPaymentValue)}
                detail={`${summary.awaitingPayment} collection${summary.awaitingPayment === 1 ? '' : 's'} billed`}
                icon={Wallet}
              />
            </>
          ) : (
            <>
              <span role="status" className="sr-only">
                Loading your workload summary…
              </span>
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-28 w-full rounded-2xl" />
              ))}
            </>
          )}
        </div>
      )}

      <div className="mt-6 grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
        <Panel
          title="Schedule"
          description={`Scheduled pickups in Asia/Dhaka${scheduleResource.isLoading ? '' : ` · ${formatDhakaDate(new Date())}`}.`}
          action={
            <Button asChild variant="ghost" size="sm">
              <Link href="/operator/requests">Full queue</Link>
            </Button>
          }
        >
          {scheduleResource.isLoading ? (
            <DashboardLoading label="Loading your schedule…" rows={3} />
          ) : scheduleResource.error ? (
            <DashboardError
              message={scheduleResource.error}
              onRetry={scheduleResource.reload}
            />
          ) : todaysPickups.length === 0 && otherScheduled.length === 0 ? (
            <DashboardEmpty
              icon={CalendarClock}
              title="No scheduled pickups"
              description="Approved assignments appear here once you confirm a pickup date and time."
            />
          ) : (
            <div className="grid gap-5">
              <ScheduleList
                title={`Today · ${todaysPickups.length}`}
                pickups={todaysPickups}
                emptyText="Nothing scheduled for today."
              />
              {otherScheduled.length > 0 ? (
                <ScheduleList title="Also scheduled" pickups={otherScheduled} />
              ) : null}
            </div>
          )}
          <p className="mt-4 border-t border-border/70 pt-3 text-xs text-muted-foreground">
            Times are shown in Asia/Dhaka (UTC+06:00). The server keeps assignment ownership
            checks on every action.
          </p>
        </Panel>

        <aside className="grid min-w-0 gap-5">
          <Panel title="Quick actions" description="Everything stays scoped to your assignment.">
            <div className="grid gap-2">
              <Button asChild variant="outline" className="justify-start">
                <Link href="/operator/requests">
                  <ClipboardList aria-hidden="true" />
                  Assigned requests
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start">
                <Link href="/operator/dashboard">
                  <LayoutDashboard aria-hidden="true" />
                  Operator console
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start">
                <Link href="/dashboard/assistant">
                  <Bot aria-hidden="true" />
                  Recycling assistant
                </Link>
              </Button>
            </div>
          </Panel>

          {summary ? (
            <Panel title="Queue at a glance">
              <dl className="grid gap-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Total assigned</dt>
                  <dd className="font-semibold tabular-nums">{summary.totalAssigned}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Scheduled</dt>
                  <dd className="font-semibold tabular-nums">{summary.scheduled}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Completed</dt>
                  <dd className="font-semibold tabular-nums">{summary.completed}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Final value</dt>
                  <dd className="font-semibold tabular-nums">{formatBdt(summary.finalValue)}</dd>
                </div>
              </dl>
            </Panel>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

function ScheduleList({
  title,
  pickups,
  emptyText,
}: {
  title: string;
  pickups: readonly {
    id: string;
    requestNumber: string | null;
    scheduledAt: string | null;
    status: RequestStatus;
    customer: { name: string | null; email: string | null } | null;
    serviceArea: { name: string; code: string } | null;
  }[];
  emptyText?: string;
}) {
  return (
    <section aria-label={title} className="min-w-0">
      <h4 className="text-eyebrow font-semibold uppercase text-muted-foreground">{title}</h4>
      {pickups.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">{emptyText ?? 'Nothing here yet.'}</p>
      ) : (
        <ul className="mt-2 min-w-0 divide-y divide-border/70 overflow-hidden rounded-xl border border-border/70">
          {pickups.map((pickup) => (
            <li key={pickup.id} className="min-w-0">
              <Link
                href={`/operator/requests/${pickup.id}`}
                className="flex min-w-0 flex-wrap items-center justify-between gap-2 px-3 py-2.5 transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    {pickup.requestNumber ?? pickup.id.slice(-8).toUpperCase()}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {pickup.scheduledAt ? formatDhakaTime(pickup.scheduledAt) : 'Time pending'}
                    {' · '}
                    {pickup.customer?.name ?? pickup.customer?.email ?? 'Customer'}
                    {pickup.serviceArea ? ` · ${pickup.serviceArea.name}` : ''}
                  </span>
                </span>
                <RequestStatusBadge status={pickup.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
