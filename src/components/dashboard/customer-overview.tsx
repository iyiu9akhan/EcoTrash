'use client';

import { CheckCircle2, ChevronRight, Clock3, Plus, Tags, UserRound, Wallet } from 'lucide-react';
import Link from 'next/link';
import { DashboardEmpty, DashboardError } from './feedback';
import { DashboardPageHeader } from './page-header';
import { Metric } from './panel';
import { RequestStatusBadge } from './status-badge';
import {
  AnalyticsSnapshot,
  MonthlyCollectionsChart,
  MonthlyRevenueChart,
  RecyclingSplitChart,
  StatusDistributionChart,
  WasteByCategoryChart,
} from '@/components/charts/analytics-charts';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getAnalytics } from '@/lib/analytics';
import { formatBdt, formatDhakaDate } from '@/lib/format';
import { getCustomerSummary, listCollectionRequests } from '@/lib/requests';
import { useApiResource } from '@/lib/use-api-resource';

export function CustomerOverview() {
  const summaryResource = useApiResource(
    (signal) => getCustomerSummary(signal),
    'dashboard-summary',
  );
  const recentResource = useApiResource(
    (signal) => listCollectionRequests({ page: 1, limit: 4 }, signal),
    'dashboard-recent-requests',
  );
  const analyticsResource = useApiResource(
    (signal) => getAnalytics({}, signal),
    'dashboard-analytics',
  );

  const summary = summaryResource.data?.summary;
  const recent = recentResource.data?.requests ?? [];
  const analytics = analyticsResource.data?.analytics;

  return (
    <div className="min-w-0">
      <DashboardPageHeader
        eyebrow="Overview"
        title="Your pickup overview"
        description="Requests, saved estimates and payments from your own EcoTrash account."
        actions={
          <Button asChild>
            <Link href="/dashboard/requests/new">
              <Plus aria-hidden="true" />
              New pickup request
            </Link>
          </Button>
        }
      />

      {summaryResource.error ? (
        <DashboardError message={summaryResource.error} onRetry={summaryResource.reload} />
      ) : (
        <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summary ? (
            <>
              <Metric
                label="Open requests"
                value={summary.openRequests}
                detail="Awaiting approval, scheduling or pickup"
                icon={Clock3}
              />
              <Metric
                label="Completed"
                value={summary.completedRequests}
                detail="Paid or completed collections"
                icon={CheckCircle2}
              />
              <Metric
                label="Estimated value"
                value={formatBdt(summary.estimatedValue)}
                detail="Saved estimates across your requests"
                icon={Wallet}
              />
              <Metric
                label="Paid to date"
                value={formatBdt(summary.paidAmount)}
                detail={`${summary.paymentCount} payment${summary.paymentCount === 1 ? '' : 's'} recorded`}
                icon={Wallet}
              />
            </>
          ) : (
            Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-28 w-full rounded-2xl" />
            ))
          )}
        </div>
      )}

      <section aria-labelledby="customer-analytics-heading" className="mt-8 min-w-0">
        <div className="mb-3 flex min-w-0 flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 id="customer-analytics-heading" className="text-base font-semibold">
              Your impact
            </h3>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Aggregated from your own collected weights and verified payments.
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
            <MonthlyRevenueChart
              data={analytics?.monthlyRevenue ?? []}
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
          </div>
        )}
      </section>

      <div className="mt-8 grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
        <section aria-labelledby="recent-requests-heading" className="min-w-0">
          <div className="mb-3 flex min-w-0 items-center justify-between gap-3">
            <h3 id="recent-requests-heading" className="text-base font-semibold">
              Recent requests
            </h3>
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/requests">
                View all
                <ChevronRight aria-hidden="true" />
              </Link>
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
              title="No pickup requests yet"
              description="Tell us what you have and we will handle the collection, weighing and recycling."
              action={
                <Button asChild size="sm">
                  <Link href="/dashboard/requests/new">
                    <Plus aria-hidden="true" />
                    Create your first request
                  </Link>
                </Button>
              }
            />
          ) : (
            <ul className="min-w-0 divide-y divide-border/70 overflow-hidden rounded-2xl border border-border/70 bg-card">
              {recent.map((request) => (
                <li key={request.id} className="min-w-0">
                  <Link
                    href={`/dashboard/requests/${request.id}`}
                    className="flex min-w-0 cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-muted/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {request.requestNumber ?? request.id}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {request.items.length} item{request.items.length === 1 ? '' : 's'} ·{' '}
                        {formatDhakaDate(request.createdAt)}
                      </p>
                    </div>
                    <div className="flex min-w-0 flex-wrap items-center gap-3">
                      <span className="text-sm font-medium tabular-nums">
                        {formatBdt(request.estimatedTotal)}
                      </span>
                      <RequestStatusBadge status={request.status} />
                      <ChevronRight
                        className="size-4 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="min-w-0 rounded-2xl border border-border/70 bg-card p-5">
          <h3 className="text-base font-semibold">Quick actions</h3>
          <div className="mt-3 grid gap-2">
            <Button asChild variant="outline" className="justify-start">
              <Link href="/dashboard/payments">
                <Wallet aria-hidden="true" />
                Payment history
              </Link>
            </Button>
            <Button asChild variant="outline" className="justify-start">
              <Link href="/dashboard/profile">
                <UserRound aria-hidden="true" />
                Edit profile
              </Link>
            </Button>
            <Button asChild variant="outline" className="justify-start">
              <Link href="/categories">
                <Tags aria-hidden="true" />
                Browse categories
              </Link>
            </Button>
          </div>
          <p className="mt-4 border-t border-border/70 pt-4 text-xs leading-relaxed text-muted-foreground">
            Amounts are in BDT (৳) and times follow Asia/Dhaka (UTC+06:00).
          </p>
        </aside>
      </div>
    </div>
  );
}

