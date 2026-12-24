'use client';

import {
  ArrowRight,
  ClipboardList,
  LayoutDashboard,
  MapPinned,
  Recycle,
  RefreshCw,
  ShieldCheck,
  Tags,
  TrendingUp,
  UserRound,
} from 'lucide-react';
import Link from 'next/link';
import { DashboardEmpty, DashboardError, DashboardLoading } from './feedback';
import { DashboardPageHeader } from './page-header';
import { Metric, Panel } from './panel';
import { RequestStatusBadge } from './status-badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getAdminOverview, listAdminCollectionRequests } from '@/lib/admin';
import { formatBdt, formatDhakaDate } from '@/lib/format';
import type { RequestStatus } from '@/lib/requests';
import { useApiResource } from '@/lib/use-api-resource';

const PIPELINE: ReadonlyArray<{ status: RequestStatus; label: string }> = [
  { status: 'REQUESTED', label: 'Awaiting review' },
  { status: 'APPROVED', label: 'Approved' },
  { status: 'SCHEDULED', label: 'Scheduled' },
  { status: 'AWAITING_PAYMENT', label: 'Awaiting payment' },
  { status: 'COMPLETED', label: 'Completed' },
];

const CONSOLE_SHORTCUTS = [
  {
    href: '/admin/dashboard',
    label: 'Admin overview',
    description: 'Platform totals and the full analytics section.',
    icon: LayoutDashboard,
  },
  {
    href: '/admin#analytics',
    label: 'Platform analytics',
    description: 'Collections, revenue, area and center performance.',
    icon: TrendingUp,
  },
  {
    href: '/admin/requests',
    label: 'Request queue',
    description: 'Review, approve, reject and reassign pickups.',
    icon: ClipboardList,
  },
] as const;

const MANAGEMENT_LINKS = [
  { href: '/admin/operators', label: 'Operators', icon: UserRound },
  { href: '/admin/categories', label: 'Categories', icon: Tags },
  { href: '/admin/areas', label: 'Service areas', icon: MapPinned },
  { href: '/admin/centers', label: 'Recycling centers', icon: Recycle },
] as const;

/**
 * ADMIN home on the shared /dashboard route: an executive snapshot that feeds
 * into the canonical /admin console instead of duplicating it.
 */
export function AdminDashboard() {
  const overviewResource = useApiResource(
    (signal) => getAdminOverview(signal),
    'dashboard-admin-overview',
  );
  const recentResource = useApiResource(
    (signal) =>
      listAdminCollectionRequests(
        { page: 1, limit: 5, sort: 'createdAt', order: 'desc' },
        signal,
      ),
    'dashboard-admin-recent',
  );

  const summary = overviewResource.data?.summary;
  const recent = recentResource.data?.requests ?? [];

  return (
    <div className="min-w-0">
      <DashboardPageHeader
        eyebrow="Workspace"
        title="Admin snapshot"
        description="Live platform totals with one-click routes into the admin console, analytics and the request queue."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                overviewResource.reload();
                recentResource.reload();
              }}
              disabled={overviewResource.isLoading || recentResource.isLoading}
            >
              <RefreshCw
                aria-hidden="true"
                className={
                  overviewResource.isLoading || recentResource.isLoading
                    ? 'animate-spin motion-reduce:animate-none'
                    : undefined
                }
              />
              Refresh
            </Button>
            <Button asChild>
              <Link href="/admin/dashboard">
                <LayoutDashboard aria-hidden="true" />
                Open admin console
              </Link>
            </Button>
          </>
        }
      />

      {overviewResource.error ? (
        <DashboardError message={overviewResource.error} onRetry={overviewResource.reload} />
      ) : (
        <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {summary ? (
            <>
              <Metric
                label="Pending review"
                value={summary.requests.pendingReview}
                detail="REQUESTED and waiting for a decision"
                icon={ClipboardList}
              />
              <Metric
                label="Total requests"
                value={summary.requests.total}
                detail="All statuses, all customers"
                icon={ShieldCheck}
              />
              <Metric
                label="Active operators"
                value={`${summary.operators.active} / ${summary.operators.total}`}
                detail="Can be assigned to pickups"
                icon={UserRound}
              />
              <Metric
                label="Waste categories"
                value={`${summary.categories.active} / ${summary.categories.total}`}
                detail="Active categories are selectable"
                icon={Tags}
              />
              <Metric
                label="Service areas"
                value={`${summary.serviceAreas.active} / ${summary.serviceAreas.total}`}
                detail="Active areas accept new requests"
                icon={MapPinned}
              />
              <Metric
                label="Recycling centers"
                value={`${summary.recyclingCenters.active} / ${summary.recyclingCenters.total}`}
                detail="Available for processing"
                icon={Recycle}
              />
            </>
          ) : (
            <>
              <span role="status" className="sr-only">
                Loading platform totals…
              </span>
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} className="h-28 w-full rounded-2xl" />
              ))}
            </>
          )}
        </div>
      )}

      <div className="mt-6 grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="grid min-w-0 gap-5">
          <Panel
            title="Jump into the console"
            description="The three entry points admins use most."
          >
            <div className="grid gap-3 sm:grid-cols-3">
              {CONSOLE_SHORTCUTS.map(({ href, label, description, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="group flex min-w-0 flex-col gap-2 rounded-xl border border-border/70 bg-background/50 p-4 transition-colors hover:border-primary/35 hover:bg-muted/40 focus-visible:ring-[3px] focus-visible:ring-ring/45 focus-visible:outline-none"
                >
                  <span className="grid size-9 place-items-center rounded-full bg-secondary text-secondary-foreground">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1 text-sm font-semibold group-hover:text-primary">
                      {label}
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                      {description}
                    </span>
                  </span>
                </Link>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-border/70 pt-4">
              {MANAGEMENT_LINKS.map(({ href, label, icon: Icon }) => (
                <Button key={href} asChild variant="outline" size="sm">
                  <Link href={href}>
                    <Icon aria-hidden="true" />
                    {label}
                  </Link>
                </Button>
              ))}
            </div>
          </Panel>

          <Panel
            title="Latest requests"
            description="Newest customer submissions across the platform."
            action={
              <Button asChild variant="ghost" size="sm">
                <Link href="/admin/requests">View queue</Link>
              </Button>
            }
          >
            {recentResource.isLoading ? (
              <DashboardLoading label="Loading recent requests…" rows={3} />
            ) : recentResource.error ? (
              <DashboardError message={recentResource.error} onRetry={recentResource.reload} />
            ) : recent.length === 0 ? (
              <DashboardEmpty
                icon={ClipboardList}
                title="No requests yet"
                description="Customer pickup requests will appear here as soon as they are submitted."
              />
            ) : (
              <ul className="min-w-0 divide-y divide-border/70 overflow-hidden rounded-xl border border-border/70">
                {recent.map((pickup) => (
                  <li key={pickup.id} className="min-w-0">
                    <Link
                      href={`/admin/requests/${pickup.id}`}
                      className="flex min-w-0 flex-wrap items-center justify-between gap-2 px-3 py-3 transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">
                          {pickup.requestNumber ?? pickup.id.slice(-8).toUpperCase()}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {pickup.customer?.name ?? pickup.customer?.email ?? 'Customer'} ·{' '}
                          {formatDhakaDate(pickup.createdAt)}
                        </span>
                      </span>
                      <span className="flex items-center gap-3">
                        <span className="text-sm font-medium tabular-nums">
                          {formatBdt(pickup.finalAmount ?? pickup.estimatedTotal)}
                        </span>
                        <RequestStatusBadge status={pickup.status} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <aside className="grid min-w-0 gap-5">
          <Panel
            title="Request pipeline"
            description="Current counts by stage, from the admin summary."
          >
            {summary ? (
              <dl className="grid gap-2.5 text-sm">
                {PIPELINE.map(({ status, label }) => (
                  <div key={status} className="flex items-center justify-between gap-3">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-semibold tabular-nums">
                      {summary.requests.byStatus[status] ?? 0}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <div className="grid gap-2" role="status">
                <span className="sr-only">Loading the request pipeline…</span>
                {Array.from({ length: 5 }, (_, index) => (
                  <Skeleton key={index} className="h-4 w-full" />
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Admin note">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Role, account state and every admin action are re-checked by the server. This
              snapshot is read-only - open the console to approve, reject or reassign a request.
            </p>
            <Button asChild variant="outline" className="mt-3 justify-start">
              <Link href="/admin/requests">
                <ClipboardList aria-hidden="true" />
                Review requests
              </Link>
            </Button>
          </Panel>
        </aside>
      </div>
    </div>
  );
}
