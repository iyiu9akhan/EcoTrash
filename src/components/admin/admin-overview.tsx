'use client';

import {
  ClipboardList,
  MapPinned,
  Recycle,
  ShieldCheck,
  Tags,
  UserRound,
} from 'lucide-react';
import Link from 'next/link';
import { DashboardError } from '@/components/dashboard/feedback';
import { DashboardPageHeader } from '@/components/dashboard/page-header';
import { Metric, Panel } from '@/components/dashboard/panel';
import { RequestStatusBadge } from '@/components/dashboard/status-badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getAdminOverview } from '@/lib/admin';
import { REQUEST_STATUSES } from '@/lib/requests';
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
  const summary = resource.data?.summary;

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
        <>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Metric
              label="Pending review"
              value={summary.requests.pendingReview}
              detail="REQUESTED and waiting for an operator decision"
              icon={ClipboardList}
            />
            <Metric
              label="Active operators"
              value={`${summary.operators.active} / ${summary.operators.total}`}
              detail="Can be assigned to pickup requests"
              icon={UserRound}
            />
            <Metric
              label="Total requests"
              value={summary.requests.total}
              detail="All statuses, all customers"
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

          <div className="mt-6 grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
            <Panel
              className="min-w-0 overflow-hidden"
              title="Requests by status"
              description="Every request in the lifecycle, counted from MongoDB."
            >
              <ul className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
                {REQUEST_STATUSES.map((status) => (
                  <li
                    key={status}
                    className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border border-border/60 px-3 py-2"
                  >
                    <RequestStatusBadge status={status} />
                    <span className="shrink-0 text-sm font-semibold tabular-nums">
                      {summary.requests.byStatus[status] ?? 0}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>

            <section aria-labelledby="admin-quick-links" className="grid min-w-0 gap-3">
              <h3 id="admin-quick-links" className="text-base font-semibold">
                Quick links
              </h3>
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
            </section>
          </div>
        </>
      ) : (
        <div className="grid min-w-0 gap-4">
          <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="h-28 w-full rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      )}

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

