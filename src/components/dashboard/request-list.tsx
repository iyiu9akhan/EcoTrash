'use client';

import { ClipboardList, Plus, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { DashboardEmpty, DashboardError, DashboardLoading } from './feedback';
import { ListFilters, ListSearchForm, ListToolbar } from './list-toolbar';
import { MobileRecordCard, MobileRecordField, MobileRecordList } from './mobile-record-card';
import { DashboardPageHeader } from './page-header';
import { RequestStatusBadge } from './status-badge';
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
import { formatBdt, formatDhakaDate } from '@/lib/format';
import {
  REQUEST_STATUSES,
  listCollectionRequests,
  requestStatusLabel,
} from '@/lib/requests';
import { useApiResource } from '@/lib/use-api-resource';
import { useClampedPage } from '@/lib/use-clamped-page';
import { useDebouncedValue } from '@/lib/use-debounced-value';

const PAGE_SIZE = 10;

const SORT_OPTIONS = [
  { value: 'createdAt', label: 'Submitted' },
  { value: 'preferredDate', label: 'Preferred pickup' },
  { value: 'estimatedTotal', label: 'Estimate' },
  { value: 'finalAmount', label: 'Final fee' },
  { value: 'status', label: 'Status' },
  { value: 'updatedAt', label: 'Last update' },
] as const;

export function RequestList() {
  const [draftQuery, setDraftQuery] = useState('');
  const query = useDebouncedValue(draftQuery);
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const resource = useApiResource(
    (signal) =>
      listCollectionRequests(
        {
          page,
          limit: PAGE_SIZE,
          ...(status ? { status } : {}),
          ...(query ? { q: query } : {}),
          sort,
          order,
        },
        signal,
      ),
    `requests:${query}:${status}:${sort}:${order}:${page}`,
  );

  const requests = resource.data?.requests ?? [];
  const pagination = resource.data?.pagination;
  useClampedPage(page, pagination?.pages, setPage);

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Pickups"
        title="My requests"
        description="Every pickup request you have submitted, with its live status and saved estimate."
        actions={
          <>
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
            <Button asChild>
              <Link href="/dashboard/request-pickup">
                <Plus aria-hidden="true" />
                New request
              </Link>
            </Button>
          </>
        }
      />

      <ListToolbar>
        <ListSearchForm
          value={draftQuery}
          onChange={(value) => {
            setDraftQuery(value);
            setPage(1);
          }}
          placeholder="Search request number, address or material"
          ariaLabel="Search your collection requests"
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
            aria-label="Sort by"
            value={sort}
            onChange={(event) => {
              setSort(event.target.value);
              setPage(1);
            }}
            className="w-full sm:w-44"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                Sort: {option.label}
              </option>
            ))}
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
        <DashboardLoading label="Loading your pickup requests…" rows={4} />
      ) : resource.error ? (
        <DashboardError message={resource.error} onRetry={resource.reload} />
      ) : requests.length === 0 ? (
        <DashboardEmpty
          icon={ClipboardList}
          title={query || status ? 'No requests match' : 'No pickup requests yet'}
          description={
            query
              ? 'Try a shorter search term or clear it to see every request.'
              : status
                ? 'Try another status filter or clear it to see every request.'
                : 'Submit your first pickup request and it will appear here with its estimate and status.'
          }
          action={
            <Button asChild size="sm">
              <Link href="/dashboard/request-pickup">
                <Plus aria-hidden="true" />
                New request
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-border/70 bg-card md:block">
            <Table aria-label="Your collection requests" className="min-w-[36rem] xl:min-w-[52rem]">
              <TableHeader>
                <TableRow>
                  <TableHead>Request</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Materials</TableHead>
                  <TableHead className="text-right">Estimate</TableHead>
                  <TableHead>Pickup</TableHead>
                  <TableHead className="hidden xl:table-cell">Submitted</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell className="font-medium">
                      {request.requestNumber ?? request.id.slice(-8).toUpperCase()}
                    </TableCell>
                    <TableCell>
                      <RequestStatusBadge status={request.status} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {request.items.length} item{request.items.length === 1 ? '' : 's'} ·{' '}
                      {request.estimatedTotalWeightKg} kg
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-medium tabular-nums">
                      {formatBdt(request.estimatedTotal)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {request.preferredDate
                        ? formatDhakaDate(request.preferredDate)
                        : 'Not set'}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-muted-foreground xl:table-cell">
                      {formatDhakaDate(request.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/dashboard/requests/${request.id}`}>View</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <MobileRecordList>
            {requests.map((request) => (
              <MobileRecordCard
                key={request.id}
                title={request.requestNumber ?? request.id.slice(-8).toUpperCase()}
                subtitle={formatDhakaDate(request.createdAt)}
                badge={<RequestStatusBadge status={request.status} />}
                meta={
                  <>
                    <MobileRecordField label="Materials">
                      {request.items.length} item{request.items.length === 1 ? '' : 's'} ·{' '}
                      {request.estimatedTotalWeightKg} kg
                    </MobileRecordField>
                    <MobileRecordField label="Estimate">
                      <span className="font-medium tabular-nums">
                        {formatBdt(request.estimatedTotal)}
                      </span>
                    </MobileRecordField>
                    <MobileRecordField label="Pickup">
                      {request.preferredDate ? formatDhakaDate(request.preferredDate) : 'Not set'}
                    </MobileRecordField>
                    <MobileRecordField label="Submitted" className="col-span-2">
                      {formatDhakaDate(request.createdAt)}
                    </MobileRecordField>
                  </>
                }
                actions={
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link href={`/dashboard/requests/${request.id}`}>View request</Link>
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

