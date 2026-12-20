'use client';

import { ClipboardList, Plus, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { DashboardEmpty, DashboardError, DashboardLoading } from './feedback';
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

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <label
            htmlFor="request-status-filter"
            className="text-sm font-medium text-muted-foreground"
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
            className="h-9 w-44"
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
        <div className="overflow-hidden rounded-2xl border border-border/70 bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Request</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Materials</TableHead>
                <TableHead className="text-right">Estimate</TableHead>
                <TableHead>Pickup</TableHead>
                <TableHead>Submitted</TableHead>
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
                  <TableCell className="whitespace-nowrap text-muted-foreground">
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
