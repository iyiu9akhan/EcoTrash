'use client';

import { Bot, CheckCircle2, ChevronRight, Clock3, Plus, Tags, UserRound, Wallet } from 'lucide-react';
import Link from 'next/link';
import { DashboardEmpty, DashboardError } from './feedback';
import { DashboardPageHeader } from './page-header';
import { Metric, Panel } from './panel';
import { PaymentStatusBadge, RequestStatusBadge } from './status-badge';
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
import { getCustomerSummary, listCollectionRequests, listPayments } from '@/lib/requests';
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
  // Payment status summary: billed-but-unpaid requests plus the latest
  // receipts. Both remain owner-scoped on the server.
  const dueResource = useApiResource(
    (signal) => listCollectionRequests({ status: 'AWAITING_PAYMENT', limit: 3 }, signal),
    'dashboard-due-payments',
  );
  const paymentsResource = useApiResource(
    (signal) =>
      listPayments({ page: 1, limit: 3, sort: 'createdAt', order: 'desc' }, signal),
    'dashboard-recent-payments',
  );

  const summary = summaryResource.data?.summary;
  const recent = recentResource.data?.requests ?? [];
  const analytics = analyticsResource.data?.analytics;
  const dueRequests = dueResource.data?.requests ?? [];
  const dueCount = dueResource.data?.pagination.total ?? 0;
  const latestPayments = paymentsResource.data?.payments ?? [];

  return (
    <div className="min-w-0">
      <DashboardPageHeader
        eyebrow="Overview"
        title="Your pickup overview"
        description="Requests, saved estimates and payments from your own EcoTrash account."
        actions={
          <Button asChild>
            <Link href="/dashboard/request-pickup">
              <Plus aria-hidden="true" />
              New pickup request
            </Link>
          </Button>
        }
      />

      {summaryResource.error ? (
        <DashboardError message={summaryResource.error} onRetry={summaryResource.reload} />
      ) : (
        <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {summary ? (
            <>
              <Metric
                label="Total Requests"
                value={summary.totalRequests}
                detail="Every pickup request you have submitted"
                icon={Clock3}
              />
              <Metric
                label="Pending"
                value={summary.pendingRequests}
                detail="Submitted and waiting for admin review"
                icon={Clock3}
              />
              <Metric
                label="Scheduled Pickups"
                value={summary.scheduledRequests}
                detail="Confirmed pickups still to collect"
                icon={Clock3}
              />
              <Metric
                label="Completed Collections"
                value={summary.completedRequests}
                detail="Paid or completed collections"
                icon={CheckCircle2}
              />
              <Metric
                label="Total Waste Collected"
                value={`${summary.totalWasteCollectedKg} kg`}
                detail="Actual weighed waste from your completed pickups"
                icon={CheckCircle2}
              />
              <Metric
                label="Total Amount Paid"
                value={formatBdt(summary.paidAmount)}
                detail={`${summary.paymentCount} payment${summary.paymentCount === 1 ? '' : 's'} recorded`}
                icon={Wallet}
              />
            </>
          ) : (
            <>
              <span role="status" className="sr-only">
                Loading your pickup summary…
              </span>
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} className="h-28 w-full rounded-2xl" />
              ))}
            </>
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
                  <Link href="/dashboard/request-pickup">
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

        <aside className="grid min-w-0 gap-5">
          <Panel title="Quick actions" description="Shortcuts for your account.">
            <div className="grid gap-2">
              <Button asChild variant="outline" className="justify-start">
                <Link href="/dashboard/assistant">
                  <Bot aria-hidden="true" />
                  Ask the recycling assistant
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start">
                <Link href="/dashboard/profile">
                  <UserRound aria-hidden="true" />
                  Edit profile
                </Link>
              </Button>
              <Button asChild variant="outline" className="justify-start">
                <Link href="/waste-categories">
                  <Tags aria-hidden="true" />
                  Browse categories
                </Link>
              </Button>
            </div>
          </Panel>

          <Panel
            title="Payments"
            description="Bills awaiting payment and your latest receipts."
          >
            <div className="grid gap-4">
              <div className="rounded-xl border border-warning/35 bg-warning/10 px-3 py-2.5">
                <p className="text-sm font-semibold">Payment due</p>
                {dueResource.isLoading ? (
                  <div className="mt-1.5 grid gap-1.5" role="status">
                    <span className="sr-only">Checking for payments due…</span>
                    <Skeleton className="h-3 w-32" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                ) : dueResource.error ? (
                  <p className="mt-1 text-xs break-words text-destructive">
                    {dueResource.error}
                  </p>
                ) : dueCount === 0 ? (
                  <p className="mt-1 text-xs text-muted-foreground">Nothing due right now.</p>
                ) : (
                  <>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {dueCount} request{dueCount === 1 ? '' : 's'} awaiting payment
                    </p>
                    <ul className="mt-2 grid gap-1.5">
                      {dueRequests.map((due) => (
                        <li key={due.id}>
                          <Link
                            href={`/dashboard/requests/${due.id}`}
                            className="flex items-center justify-between gap-2 rounded-lg bg-card/80 px-2.5 py-1.5 text-xs transition-colors hover:bg-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                          >
                            <span className="min-w-0 truncate font-medium">
                              {due.requestNumber ?? due.id.slice(-8).toUpperCase()}
                            </span>
                            <span className="shrink-0 font-semibold tabular-nums">
                              {formatBdt(due.finalAmount ?? due.estimatedTotal)}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>

              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Latest payments
                </p>
                {paymentsResource.isLoading ? (
                  <div className="mt-2 grid gap-2" role="status">
                    <span className="sr-only">Loading your latest payments…</span>
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-full" />
                  </div>
                ) : paymentsResource.error ? (
                  <p className="mt-1 text-xs break-words text-destructive">
                    {paymentsResource.error}
                  </p>
                ) : latestPayments.length === 0 ? (
                  <p className="mt-1 text-xs text-muted-foreground">No payments recorded yet.</p>
                ) : (
                  <ul className="mt-2 grid gap-2">
                    {latestPayments.map((payment) => (
                      <li
                        key={payment.id}
                        className="flex min-w-0 items-center justify-between gap-2"
                      >
                        <span className="min-w-0">
                          <Link
                            href={`/dashboard/payments/${payment.id}`}
                            className="block truncate text-sm font-medium hover:text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                          >
                            {payment.request?.requestNumber ??
                              `Payment ${payment.id.slice(-8).toUpperCase()}`}
                          </Link>
                          <span className="block text-xs text-muted-foreground">
                            {formatDhakaDate(payment.paidAt ?? payment.createdAt)}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2">
                          <span className="text-sm font-medium tabular-nums">
                            {formatBdt(payment.amount)}
                          </span>
                          <PaymentStatusBadge status={payment.status} />
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <Button asChild variant="outline" className="justify-start">
                <Link href="/dashboard/payments">
                  <Wallet aria-hidden="true" />
                  Payment history
                </Link>
              </Button>
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}

