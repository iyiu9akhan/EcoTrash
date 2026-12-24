'use client';

import { ClipboardList, MapPinned, Recycle, ShieldCheck, Tags, UserRound } from 'lucide-react';
import Link from 'next/link';
import {
  AnalyticsSnapshot,
  AreaCollectionsChart,
  CenterPerformanceChart,
  MonthlyCollectionsChart,
  MonthlyRequestsChart,
  MonthlyRevenueChart,
  RecyclingSplitChart,
  StatusDistributionChart,
  WasteByCategoryChart,
} from '@/components/charts/analytics-charts';
import { DashboardError } from '@/components/dashboard/feedback';
import { DashboardPageHeader } from '@/components/dashboard/page-header';
import { Metric } from '@/components/dashboard/panel';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getAdminOverview } from '@/lib/admin';
import { getAnalytics } from '@/lib/analytics';
import { formatBdt } from '@/lib/format';
import { useApiResource } from '@/lib/use-api-resource';

const QUICK_LINKS = [
  {
    href: '/admin/requests',
    label: 'Review requests',
    description: 'Approve, reject or reassign customer pickup requests.',
    icon: ClipboardList,
  },
  {
    href: '/admin/operators',
    label: 'Operators',
    description: 'Create operator accounts and manage their assignments.',
    icon: UserRound,
  },
  {
    href: '/admin/categories',
    label: 'Categories',
    description: 'Waste types, images and the BDT price per kilogram.',
    icon: Tags,
  },
  {
    href: '/admin/areas',
    label: 'Service areas',
    description: 'Dhaka pickup zones customers can choose.',
    icon: MapPinned,
  },
  {
    href: '/admin/centers',
    label: 'Recycling centers',
    description: 'Facilities, accepted categories and processing capacity.',
    icon: Recycle,
  },
] as const;

export function AdminOverview() {
  const resource = useApiResource((signal) => getAdminOverview(signal), 'admin-overview');
  const analyticsResource = useApiResource(
    (signal) => getAnalytics({}, signal),
    'admin-analytics',
  );

  const summary = resource.data?.summary;
  const analytics = analyticsResource.data?.analytics;

  return (
    <div className="min-w-0">
      <DashboardPageHeader
        eyebrow="Admin"
        title="Platform overview"
        description="Live counts from the EcoTrash API: requests, operators and the catalogue that powers pickup requests."
      />

      {resource.error ? (
        <DashboardError message={resource.error} onRetry={resource.reload} />
      ) : summary ? (
        <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Metric
            label="Total Customers"
            value={summary.customers.total}
            detail="Registered customer accounts"
            icon={UserRound}
          />
          <Metric
            label="Operators"
            value={`${summary.operators.active} / ${summary.operators.total}`}
            detail="Active operators can be assigned to requests"
            icon={UserRound}
          />
          <Metric
            label="Total Requests"
            value={summary.requests.total}
            detail="All statuses, all customers"
            icon={ShieldCheck}
          />
          <Metric
            label="Pending"
            value={summary.requests.pendingReview}
            detail="REQUESTED and waiting for review"
            icon={ClipboardList}
          />
          <Metric
            label="Scheduled Pickups"
            value={summary.requests.scheduled}
            detail="Confirmed pickups still to collect"
            icon={ClipboardList}
          />
          <Metric
            label="Completed"
            value={summary.requests.completed}
            detail="Collections finished end to end"
            icon={ClipboardList}
          />
          <Metric
            label="Total Waste Collected"
            value={`${summary.waste.collectedKg} kg`}
            detail="Actual weighed waste across all pickups"
            icon={Recycle}
          />
          <Metric
            label="Total Recycled"
            value={`${summary.waste.recycledKg} kg`}
            detail="Recyclable weight recorded after processing"
            icon={Recycle}
          />
          <Metric
            label="Total Revenue"
            value={formatBdt(summary.revenue.total)}
            detail="Verified PAID payments only"
            icon={ShieldCheck}
          />
          <Metric
            label="Waste categories"
            value={`${summary.categories.active} / ${summary.categories.total}`}
            detail="Active categories are selectable by customers"
            icon={Tags}
          />
          <Metric
            label="Service areas"
            value={`${summary.serviceAreas.active} / ${summary.serviceAreas.total}`}
            detail="Active areas accept new pickup requests"
            icon={MapPinned}
          />
          <Metric
            label="Recycling centers"
            value={`${summary.recyclingCenters.active} / ${summary.recyclingCenters.total}`}
            detail="Active centers are available for processing"
            icon={Recycle}
          />
        </div>
      ) : (
        <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <span role="status" className="sr-only">
            Loading platform totals…
          </span>
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      )}

      <section
        id="analytics"
        aria-labelledby="admin-analytics-heading"
        className="mt-8 min-w-0 scroll-mt-24"
      >
        <div className="mb-3 flex min-w-0 flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 id="admin-analytics-heading" className="text-base font-semibold">
              Platform analytics
            </h3>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Platform-wide MongoDB aggregations over actual collected weights and verified
              payments.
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
            <MonthlyRequestsChart
              data={analytics?.monthlyRequests ?? []}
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
            <AreaCollectionsChart
              data={analytics?.areaCollections ?? []}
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

      <section aria-labelledby="admin-quick-links" className="mt-8 min-w-0">
        <h3 id="admin-quick-links" className="mb-3 text-base font-semibold">
          Quick links
        </h3>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {QUICK_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className="group flex min-w-0 cursor-pointer items-start gap-3 rounded-2xl border border-border/70 bg-card p-4 transition-colors hover:border-primary/35 hover:bg-muted/40"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold group-hover:text-primary">
                    {link.label}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                    {link.description}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="mt-6 flex min-w-0 flex-wrap gap-2 self-start">
        <Button asChild variant="outline" className="max-w-full whitespace-normal">
          <Link href="/admin/requests">
            <ClipboardList aria-hidden="true" />
            Open request queue
          </Link>
        </Button>
      </div>
    </div>
  );
}
