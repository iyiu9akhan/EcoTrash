'use client';

import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock3,
  RefreshCw,
  UserRound,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import {
  AnalyticsSnapshot,
  CenterPerformanceChart,
  MonthlyCollectionsChart,
  RecyclingSplitChart,
  StatusDistributionChart,
  WasteByCategoryChart,
} from '@/components/charts/analytics-charts';
import { DashboardEmpty, DashboardError } from '@/components/dashboard/feedback';
import { DashboardPageHeader } from '@/components/dashboard/page-header';
import { Metric, Panel } from '@/components/dashboard/panel';
import { RequestStatusBadge } from '@/components/dashboard/status-badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getAnalytics } from '@/lib/analytics';
import { formatBdt, formatDhakaDate } from '@/lib/format';
import { listOperatorRequests, getOperatorSummary } from '@/lib/operator';
import { useApiResource } from '@/lib/use-api-resource';

export function OperatorOverview() {
  const summaryResource = useApiResource(
    (signal) => getOperatorSummary(signal),
    'operator-summary',
  );
  const recentResource = useApiResource(
    (signal) => listOperatorRequests({ page: 1, limit: 5 }, signal),
    'operator-recent-requests',
  );
  const analyticsResource = useApiResource(
    (signal) => getAnalytics({}, signal),
    'operator-analytics',
  );

  const summary = summaryResource.data?.summary;
  const recent = recentResource.data?.requests ?? [];
  const analytics = analyticsResource.data?.analytics;

  return (
    <div className="min-w-0">
      <DashboardPageHeader
        eyebrow="Operator"
        title="Your pickup queue"
        description="Only the pickups assigned to you appear here. Confirm schedules, capture collected weights and let the server calculate the final fee."
        actions={
          <Button asChild variant="outline">
            <Link href="/operator/requests">
              <ClipboardList aria-hidden="true" />
              Open assigned requests
            </Link>
          </Button>
        }
      />

      {summaryResource.error ? (
        <DashboardError message={summaryResource.error} onRetry={summaryResource.reload} />
      ) : (
        <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {summary ? (
            <>
              <Metric
                label="Total Assigned"
                value={summary.totalAssigned}
                detail="Every pickup ever assigned to you"
                icon={ClipboardList}
              />
              <Metric
                label="New Assigned"
                value={summary.approved}
                detail="Approved pickups waiting for a date and time"
                icon={CalendarClock}
              />
              <Metric
                label="Scheduled Pickups"
                value={summary.scheduled}
                detail="Confirmed pickups still to collect"
                icon={Clock3}
              />
              <Metric
                label="Collected"
                value={summary.collected}
                detail="Collected weights recorded, amount to confirm"
                icon={Wallet}
              />
              <Metric
                label="Completed"
                value={summary.completed}
                detail={`${formatBdt(summary.finalValue)} final value recorded`}
                icon={CheckCircle2}
              />
            </>
          ) : (
            <>
              <span role="status" className="sr-only">
                Loading your pickup queue summary…
              </span>
              {Array.from({ length: 4 }, (_, index) => (
                <Skeleton key={index} className="h-28 w-full rounded-2xl" />
              ))}
            </>
          )}
        </div>
      )}

      <section aria-labelledby="operator-analytics-heading" className="mt-8 min-w-0">
        <div className="mb-3 flex min-w-0 flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 id="operator-analytics-heading" className="text-base font-semibold">
              Your collection analytics
            </h3>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Scoped to requests assigned to you, using actual collected weights.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={analyticsResource.reload}
            disabled={analyticsResource.isLoading}
          >
            Refresh analytics
          </Button>
        </div>

        <AnalyticsSnapshot
          summary={analytics?.summary}
          isLoading={analyticsResource.isLoading}
          error={analyticsResource.error}
          onRetry={analyticsResource.reload}
        />

        {analyticsResource.error ? null : (
          <div className="mt-5 grid min-w-0 gap-5 xl:grid-cols-2">
            <StatusDistributionChart
              data={analytics?.statusDistribution ?? []}
              isLoading={analyticsResource.isLoading}
              error={null}
              onRetry={analyticsResource.reload}
            />
            <WasteByCategoryChart
              data={analytics?.wasteByCategory ?? []}
              isLoading={analyticsResource.isLoading}
              error={null}
              onRetry={analyticsResource.reload}
            />
            <MonthlyCollectionsChart
              data={analytics?.monthlyCollections ?? []}
              isLoading={analyticsResource.isLoading}
              error={null}
              onRetry={analyticsResource.reload}
            />
            <RecyclingSplitChart
              data={
                analytics?.recyclingSplit ?? {
                  collectedWeightKg: 0,
                  recyclableWeightKg: 0,
                  nonRecyclableWeightKg: 0,
                  unclassifiedWeightKg: 0,
                }
              }
              isLoading={analyticsResource.isLoading}
              error={null}
              onRetry={analyticsResource.reload}
            />
            <CenterPerformanceChart
              data={analytics?.centerPerformance ?? []}
              isLoading={analyticsResource.isLoading}
              error={null}
              onRetry={analyticsResource.reload}
            />
          </div>
        )}
      </section>

      <div className="mt-8 grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
        <section aria-labelledby="operator-recent-heading" className="min-w-0">
          <div className="mb-3 flex min-w-0 items-center justify-between gap-3">
            <h3 id="operator-recent-heading" className="text-base font-semibold">
              Recent assignments
            </h3>
            <Button asChild variant="ghost" size="sm">
              <Link href="/operator/requests">View all</Link>
            </Button>
          </div>

          {recentResource.isLoading ? (
            <div className="grid gap-2">
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          ) : recentResource.error ? (
            <DashboardError
              message={recentResource.error}
              onRetry={recentResource.reload}
            />
          ) : recent.length === 0 ? (
            <DashboardEmpty
              title="No pickups assigned yet"
              description="An administrator assigns approved pickup requests to operators. Your queue will appear here as soon as one is assigned to you."
            />
          ) : (
            <ul className="min-w-0 divide-y divide-border/70 overflow-hidden rounded-2xl border border-border/70 bg-card">
              {recent.map((pickup) => (
                <li key={pickup.id} className="min-w-0">
                  <Link
                    href={`/operator/requests/${pickup.id}`}
                    className="flex min-w-0 cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {pickup.requestNumber ?? pickup.id.slice(-8).toUpperCase()}
                      </p>
                      <p className="mt-0.5 flex min-w-0 items-center gap-1 text-xs text-muted-foreground">
                        <span className="truncate">
                          {pickup.customer?.name ?? pickup.customer?.email ?? 'Customer'}
                        </span>
                        <span className="shrink-0">· {formatDhakaDate(pickup.createdAt)}</span>
                      </p>
                    </div>
                    <div className="flex min-w-0 flex-wrap items-center gap-3">
                      <span className="text-sm font-medium tabular-nums">
                        {pickup.finalAmount !== null
                          ? formatBdt(pickup.finalAmount)
                          : formatBdt(pickup.estimatedTotal)}
                      </span>
                      <RequestStatusBadge status={pickup.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="grid min-w-0 gap-5">
          <Panel
            title="Quick actions"
            description="Everything stays scoped to your assignment."
          >
            <div className="grid gap-2">
              <Button asChild variant="outline" className="justify-start">
                <Link href="/operator/requests">
                  <ClipboardList aria-hidden="true" />
                  Assigned requests
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start">
                <Link href="/dashboard/profile">
                  <UserRound aria-hidden="true" />
                  Operator profile
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="justify-start"
                onClick={summaryResource.reload}
                disabled={summaryResource.isLoading}
              >
                <RefreshCw
                  aria-hidden="true"
                  className={
                    summaryResource.isLoading ? 'animate-spin motion-reduce:animate-none' : undefined
                  }
                />
                Refresh summary
              </Button>
            </div>
          </Panel>

          <Panel title="Assignment rules" description="What you can and cannot change.">
            <ul className="grid gap-2 text-sm text-muted-foreground">
              <li className="rounded-lg bg-muted/50 px-3 py-2">
                Per-kg prices are saved snapshots from the request. They are read-only.
              </li>
              <li className="rounded-lg bg-muted/50 px-3 py-2">
                The final fee is always calculated by the server from actual kg × saved price.
              </li>
              <li className="rounded-lg bg-muted/50 px-3 py-2">
                Times are shown in Asia/Dhaka (UTC+06:00) and amounts in BDT (৳).
              </li>
            </ul>
          </Panel>

          {summary ? (
            <Panel title="All-time totals">
              <dl className="grid gap-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Assigned requests</dt>
                  <dd className="font-semibold tabular-nums">{summary.totalAssigned}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Active</dt>
                  <dd className="font-semibold tabular-nums">{summary.activeRequests}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Awaiting payment</dt>
                  <dd className="font-semibold tabular-nums">
                    {formatBdt(summary.awaitingPaymentValue)}
                  </dd>
                </div>
              </dl>
              <p className="mt-3 border-t border-border/70 pt-3 text-xs text-muted-foreground">
                Live totals from the EcoTrash API · Dhaka pilot
              </p>
            </Panel>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
