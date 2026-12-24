'use client';

import { Recycle, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { DashboardEmpty, DashboardError, DashboardLoading } from '@/components/dashboard/feedback';
import { DashboardPageHeader } from '@/components/dashboard/page-header';
import { Button } from '@/components/ui/button';
import { listOperatorRequests } from '@/lib/operator';
import { useApiResource } from '@/lib/use-api-resource';

/**
 * Recycling worklist: only PAID collections can be processed (the backend
 * rejects recycling for every other payment state). Each row links to the
 * assigned request, where the per-category recycling dialog lives.
 */
export function OperatorRecyclingPage() {
  const resource = useApiResource(
    (signal) => listOperatorRequests({ status: 'PAID', limit: 100, sort: 'createdAt', order: 'desc' }, signal),
    'operator-recycling:paid',
  );

  const requests = (resource.data?.requests ?? []).filter((request) =>
    request.items.some((item) => item.processingStatus === 'PENDING'),
  );

  return (
    <div className="min-w-0">
      <DashboardPageHeader
        eyebrow="Operator"
        title="Recycling"
        description="Paid collections waiting to be sorted. Open a request to record recyclable and non-recyclable weights per category."
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resource.reload}
            disabled={resource.isLoading}
          >
            <RefreshCw
              aria-hidden="true"
              className={resource.isLoading ? 'animate-spin motion-reduce:animate-none' : undefined}
            />
            Refresh
          </Button>
        }
      />

      {resource.isLoading ? (
        <DashboardLoading label="Loading paid collections…" rows={3} />
      ) : resource.error ? (
        <DashboardError message={resource.error} onRetry={resource.reload} />
      ) : requests.length === 0 ? (
        <DashboardEmpty
          icon={Recycle}
          title="Nothing waiting for recycling"
          description="Paid collections that still have unprocessed categories will appear here."
        />
      ) : (
        <ul className="grid gap-4">
          {requests.map((request) => (
            <li
              key={request.id}
              className="min-w-0 rounded-2xl border border-border/70 bg-card p-4 sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{request.requestNumber ?? 'Request'}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {request.customer?.name ?? 'Customer'}
                    {request.customer?.email ? ` · ${request.customer.email}` : ''}
                  </p>
                </div>
                <Button asChild size="sm">
                  <Link href={`/operator/requests/${request.id}`}>Record recycling</Link>
                </Button>
              </div>
              <ul className="mt-3 grid gap-1.5 text-sm">
                {request.items.map((item) => (
                  <li
                    key={item.categoryId}
                    className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border border-border/60 bg-muted/40 px-3 py-2"
                  >
                    <span className="font-medium">{item.categoryName}</span>
                    <span className="text-muted-foreground tabular-nums">
                      Actual {item.actualWeightKg ?? 0} kg
                      {item.recyclableWeightKg !== null && item.nonRecyclableWeightKg !== null
                        ? ` · ${item.recyclableWeightKg} kg recyclable / ${item.nonRecyclableWeightKg} kg non-recyclable`
                        : ''}
                      {' · '}
                      {item.processingStatus}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
