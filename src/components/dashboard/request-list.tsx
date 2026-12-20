'use client';

import { ClipboardList, Plus, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { DashboardEmpty, DashboardError, DashboardLoading } from './feedback';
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

const PAGE_SIZE = 10;

export function RequestList() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const resource = useApiResource(
    (signal) =>
      listCollectionRequests(
        { page, limit: PAGE_SIZE, ...(status ? { status } : {}) },
        signal,
      ),
    `requests:${status}:${page}`,
  );

  const requests = resource.data?.requests ?? [];
  const pagination = resource.data?.pagination;

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Pickups"
        title="My requests"
        description="Every pickup request you have submitted, with its live status and saved estimate."
        actions={
          <Button asChild>
            <Link href="/dashboard/requests/new">
              <Plus aria-hidden="true" />
              New request
            </Link>
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
          <label
            htmlFor="request-status-filter"
            className="shrink-0 text-sm font-medium text-muted-foreground"
          >
            Status
          </label>
          <Select
            id="request-status-filter"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="h-9 w-full min-w-0 sm:w-44"
          >
            <option value="">All statuses</option>
            {REQUEST_STATUSES.map((value) => (
              <option key={value} value={value}>
                {requestStatusLabel(value)}
              </option>
            ))}
          </Select>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={resource.reload}
          disabled={resource.isLoading}
        >
          <RefreshCw aria-hidden="true" />
          Refresh
        </Button>
      </div>

      {resource.isLoading ? (
        <DashboardLoading label="Loading your pickup requests…" rows={4} />
      ) : resource.error ? (
        <DashboardError message={resource.error} onRetry={resource.reload} />
      ) : requests.length === 0 ? (
        <DashboardEmpty
          icon={ClipboardList}
          title={status ? 'No requests with this status' : 'No pickup requests yet'}
          description={
            status
              ? 'Try another status filter or clear it to see every request.'
              : 'Submit your first pickup request and it will appear here with its estimate and status.'
          }
          action={
            <Button asChild size="sm">
              <Link href="/dashboard/requests/new">
                <Plus aria-hidden="true" />
                New request
              </Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-border/70 bg-card md:block">
            <Table className="min-w-[36rem] xl:min-w-[52rem]">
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

