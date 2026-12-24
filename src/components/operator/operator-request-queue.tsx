'use client';

import { ClipboardList, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { DashboardEmpty, DashboardError, DashboardLoading } from '@/components/dashboard/feedback';
import { ListFilters, ListSearchForm, ListToolbar } from '@/components/dashboard/list-toolbar';
import {
  MobileRecordCard,
  MobileRecordField,
  MobileRecordList,
} from '@/components/dashboard/mobile-record-card';
import { DashboardPageHeader } from '@/components/dashboard/page-header';
import { RequestStatusBadge } from '@/components/dashboard/status-badge';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatBdt, formatDhakaDate, formatDhakaDateTime } from '@/lib/format';
import { listOperatorRequests } from '@/lib/operator';
import { REQUEST_STATUSES, requestStatusLabel } from '@/lib/requests';
import { useActiveServiceAreas } from '@/lib/use-catalog';
import { useApiResource } from '@/lib/use-api-resource';
import { useClampedPage } from '@/lib/use-clamped-page';
import { useDebouncedValue } from '@/lib/use-debounced-value';

const PAGE_SIZE = 10;

export function OperatorRequestQueue() {
  const [draftQuery, setDraftQuery] = useState('');
  const query = useDebouncedValue(draftQuery);
  const [status, setStatus] = useState('');
  const [areaId, setAreaId] = useState('');
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const areasResource = useActiveServiceAreas();

  const resource = useApiResource(
    (signal) =>
      listOperatorRequests(
        {
          page,
          limit: PAGE_SIZE,
          ...(status ? { status: status as (typeof REQUEST_STATUSES)[number] } : {}),
          ...(query ? { q: query } : {}),
          ...(areaId ? { serviceAreaId: areaId } : {}),
          sort: sort as 'createdAt' | 'updatedAt' | 'scheduledAt' | 'preferredDate',
          order,
        },
        signal,
      ),
    `operator-requests:${query}:${status}:${areaId}:${sort}:${order}:${page}`,
  );

  const areas = areasResource.data ?? [];

  const requests = resource.data?.requests ?? [];
  const pagination = resource.data?.pagination;
  useClampedPage(page, pagination?.pages, setPage);

  return (
    <div className="min-w-0">
      <DashboardPageHeader
        eyebrow="Operator"
        title="Assigned requests"
        description="Every pickup assigned to you. Confirm the schedule first, then capture the real weights at collection."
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

      <ListToolbar>
        <ListSearchForm
          value={draftQuery}
          onChange={(value) => {
            setDraftQuery(value);
            setPage(1);
          }}
          placeholder="Search request number, customer, phone or address"
          ariaLabel="Search your assigned requests"
        />
        <ListFilters>
          <Select
            aria-label="Filter by status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="w-full sm:w-44"
          >
            <option value="">All statuses</option>
            {REQUEST_STATUSES.map((value) => (
              <option key={value} value={value}>
                {requestStatusLabel(value)}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by service area"
            value={areaId}
            onChange={(event) => {
              setAreaId(event.target.value);
              setPage(1);
            }}
            className="w-full sm:w-48"
          >
            <option value="">All service areas</option>
            {areas.map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Sort by"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
            className="w-full sm:w-44"
          >
            <option value="createdAt">Sort: Assigned</option>
            <option value="scheduledAt">Sort: Scheduled</option>
            <option value="preferredDate">Sort: Preferred pickup</option>
            <option value="updatedAt">Sort: Last update</option>
          </Select>
          <Select
            aria-label="Sort direction"
            value={order}
            onChange={(event) => {
              setOrder(event.target.value as 'asc' | 'desc');
              setPage(1);
            }}
            className="w-full sm:w-32"
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </Select>
        </ListFilters>
      </ListToolbar>

      {resource.isLoading ? (
        <DashboardLoading label="Loading your assigned requests…" rows={4} />
      ) : resource.error ? (
        <DashboardError message={resource.error} onRetry={resource.reload} />
      ) : requests.length === 0 ? (
        <DashboardEmpty
          icon={ClipboardList}
          title={
            query || status || areaId
              ? 'No assigned requests match'
              : 'No assigned requests yet'
          }
          description={
            query
              ? 'Try a shorter search term or clear the filters to see every assigned pickup.'
              : status || areaId
                ? 'Try another filter or clear it to see every assigned pickup.'
                : 'Pickups appear here once an administrator approves a request and assigns it to you.'
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-border/70 bg-card md:block">
            <Table aria-label="Assigned collection requests" className="min-w-[42rem] xl:min-w-[52rem]">
              <TableHeader>
                <TableRow>
                  <TableHead>Request</TableHead>
                  <TableHead className="hidden xl:table-cell">Customer</TableHead>
                  <TableHead>Area</TableHead>
                  <TableHead className="hidden lg:table-cell">Address</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Preferred date</TableHead>
                  <TableHead className="hidden lg:table-cell">Categories</TableHead>
                  <TableHead className="text-right">Est. weight</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((pickup) => (
                  <TableRow key={pickup.id}>
                    <TableCell className="font-medium whitespace-nowrap">
                      {pickup.requestNumber ?? pickup.id.slice(-8).toUpperCase()}
                    </TableCell>
                    <TableCell className="hidden max-w-40 truncate xl:table-cell">
                      {pickup.customer?.name ?? pickup.customer?.email ?? 'Customer'}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {pickup.serviceArea?.name ?? '—'}
                    </TableCell>
                    <TableCell className="hidden max-w-48 truncate lg:table-cell" title={pickup.pickupAddress}>
                      {pickup.pickupAddress}
                    </TableCell>
                    <TableCell>
                      <RequestStatusBadge status={pickup.status} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {pickup.scheduledAt
                        ? formatDhakaDateTime(pickup.scheduledAt)
                        : pickup.preferredDate
                          ? formatDhakaDate(pickup.preferredDate)
                          : 'Not set'}
                    </TableCell>
                    <TableCell className="hidden max-w-44 truncate lg:table-cell" title={pickup.items.map((item) => item.categoryName).join(', ')}>
                      {pickup.items.map((item) => item.categoryName).join(', ')}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums whitespace-nowrap">
                      {pickup.items.reduce((total, item) => total + item.estimatedWeightKg, 0).toFixed(1)} kg
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums whitespace-nowrap">
                      {pickup.finalAmount !== null
                        ? formatBdt(pickup.finalAmount)
                        : formatBdt(pickup.estimatedTotal)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/operator/requests/${pickup.id}`}>Open</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <MobileRecordList>
            {requests.map((pickup) => (
              <MobileRecordCard
                key={pickup.id}
                title={pickup.requestNumber ?? pickup.id.slice(-8).toUpperCase()}
                subtitle={pickup.customer?.name ?? pickup.customer?.email ?? 'Customer'}
                badge={<RequestStatusBadge status={pickup.status} />}
                meta={
                  <>
                    <MobileRecordField label="Service area">
                      {pickup.serviceArea?.name ?? '—'}
                    </MobileRecordField>
                    <MobileRecordField label="Address">{pickup.pickupAddress}</MobileRecordField>
                    <MobileRecordField label="Categories">
                      {pickup.items.map((item) => item.categoryName).join(', ')}
                    </MobileRecordField>
                    <MobileRecordField label="Estimated weight">
                      {pickup.items.reduce((total, item) => total + item.estimatedWeightKg, 0).toFixed(1)} kg
                    </MobileRecordField>
                    <MobileRecordField label="Amount">
                      <span className="font-medium tabular-nums">
                        {pickup.finalAmount !== null
                          ? formatBdt(pickup.finalAmount)
                          : formatBdt(pickup.estimatedTotal)}
                      </span>
                    </MobileRecordField>
                    <MobileRecordField label="Schedule">
                      {pickup.scheduledAt
                        ? formatDhakaDateTime(pickup.scheduledAt)
                        : 'Not scheduled'}
                    </MobileRecordField>
                    <MobileRecordField label="Preferred">
                      {pickup.preferredDate
                        ? formatDhakaDate(pickup.preferredDate)
                        : 'Not set'}
                    </MobileRecordField>
                  </>
                }
                actions={
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link href={`/operator/requests/${pickup.id}`}>Open request</Link>
                  </Button>
                }
              />
            ))}
          </MobileRecordList>
        </>
      )}

      {pagination && pagination.pages > 1 ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <p>
            Page {pagination.page} of {pagination.pages} · {pagination.total} request
            {pagination.total === 1 ? '' : 's'}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={page <= 1}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPage((value) => Math.min(pagination.pages, value + 1))}
              disabled={page >= pagination.pages}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
