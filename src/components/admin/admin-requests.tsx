'use client';

import { ClipboardList, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { DashboardEmpty, DashboardError, DashboardLoading } from '@/components/dashboard/feedback';
import { ListFilters, ListSearchForm, ListToolbar } from '@/components/dashboard/list-toolbar';
import { MobileRecordCard, MobileRecordField, MobileRecordList } from '@/components/dashboard/mobile-record-card';
import { DashboardPageHeader } from '@/components/dashboard/page-header';
import { RequestStatusBadge } from '@/components/dashboard/status-badge';
import { PaginationBar } from './admin-shared';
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
import { listAdminCollectionRequests, listOperators, listServiceAreas } from '@/lib/admin';
import { formatBdt, formatDhakaDate } from '@/lib/format';
import {
  PAYMENT_STATUSES,
  REQUEST_STATUSES,
  paymentStatusLabel,
  requestStatusLabel,
} from '@/lib/requests';
import { useApiResource } from '@/lib/use-api-resource';
import { useDebouncedValue } from '@/lib/use-debounced-value';

const PAGE_SIZE = 10;

const SORT_OPTIONS = [
  { value: 'createdAt', label: 'Submitted' },
  { value: 'preferredDate', label: 'Preferred pickup' },
  { value: 'estimatedTotal', label: 'Estimate' },
  { value: 'status', label: 'Status' },
  { value: 'requestNumber', label: 'Request number' },
  { value: 'updatedAt', label: 'Last update' },
] as const;

export function AdminRequests() {
  const [draftQuery, setDraftQuery] = useState('');
  const query = useDebouncedValue(draftQuery);
  const [status, setStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [areaId, setAreaId] = useState('');
  const [operatorId, setOperatorId] = useState('');
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const areasResource = useApiResource(
    (signal) => listServiceAreas({ limit: 100, sort: 'name', order: 'asc' }, signal),
    'admin-request-area-options',
  );
  const operatorsResource = useApiResource(
    (signal) => listOperators({ limit: 100, isActive: true, sort: 'createdAt', order: 'desc' }, signal),
    'admin-request-operator-options',
  );

  const resource = useApiResource(
    (signal) =>
      listAdminCollectionRequests(
        {
          page,
          limit: PAGE_SIZE,
          ...(query ? { q: query } : {}),
          ...(status ? { status } : {}),
          ...(paymentStatus ? { paymentStatus } : {}),
          ...(areaId ? { serviceAreaId: areaId } : {}),
          ...(operatorId ? { operatorId } : {}),
          sort,
          order,
        },
        signal,
      ),
    `admin-requests:${query}:${status}:${paymentStatus}:${areaId}:${operatorId}:${sort}:${order}:${page}`,
  );

  const requests = resource.data?.requests ?? [];
  const areas = areasResource.data?.serviceAreas ?? [];
  const operators = operatorsResource.data?.operators ?? [];

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Admin"
        title="Collection requests"
        description="Review every customer pickup request, approve one with an active operator, reject with a reason, or reassign before collection starts."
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
          ariaLabel="Search collection requests"
        />

        <ListFilters>
          <Select
            aria-label="Filter by status"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="w-full sm:w-40"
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
            aria-label="Filter by payment status"
            value={paymentStatus}
            onChange={(event) => {
              setPaymentStatus(event.target.value);
              setPage(1);
            }}
            className="w-full sm:w-40"
          >
            <option value="">All payment states</option>
            {PAYMENT_STATUSES.map((value) => (
              <option key={value} value={value}>
                {paymentStatusLabel(value)}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by operator"
            value={operatorId}
            onChange={(event) => {
              setOperatorId(event.target.value);
              setPage(1);
            }}
            className="w-full sm:w-48"
          >
            <option value="">All operators</option>
            {operators.map((operator) => (
              <option key={operator.id} value={operator.id}>
                {operator.phone ?? `#${operator.id.slice(-6).toUpperCase()}`}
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
            className="w-full sm:w-40"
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
        <DashboardLoading label="Loading collection requests…" rows={4} />
      ) : resource.error ? (
        <DashboardError message={resource.error} onRetry={resource.reload} />
      ) : requests.length === 0 ? (
        <DashboardEmpty
          icon={ClipboardList}
          title="No requests match"
          description="Try clearing the search or filters. New customer pickup requests appear here as soon as they are submitted."
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-border/70 bg-card md:block">
            <Table
              aria-label="Collection requests"
              className="min-w-[38rem] lg:min-w-[42rem] xl:min-w-[56rem]"
            >
              <TableHeader>
                <TableRow>
                  <TableHead>Request</TableHead>
                  <TableHead className="hidden xl:table-cell">Customer</TableHead>
                  <TableHead>Area</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Estimate</TableHead>
                  <TableHead>Pickup</TableHead>
                  <TableHead className="hidden xl:table-cell">Operator</TableHead>
                  <TableHead className="hidden lg:table-cell">Submitted</TableHead>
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
                    <TableCell>
                      <RequestStatusBadge status={pickup.status} />
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums whitespace-nowrap">
                      {formatBdt(pickup.estimatedTotal)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {pickup.preferredDate ? formatDhakaDate(pickup.preferredDate) : 'Not set'}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-muted-foreground xl:table-cell">
                      {pickup.operator
                        ? (pickup.operator.phone ?? `#${pickup.operator.id.slice(-6).toUpperCase()}`)
                        : 'Unassigned'}
                    </TableCell>
                    <TableCell className="hidden whitespace-nowrap text-muted-foreground lg:table-cell">
                      {formatDhakaDate(pickup.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/admin/requests/${pickup.id}`}>Review</Link>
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
                    <MobileRecordField label="Estimate">
                      <span className="font-medium tabular-nums">
                        {formatBdt(pickup.estimatedTotal)}
                      </span>
                    </MobileRecordField>
                    <MobileRecordField label="Pickup">
                      {pickup.preferredDate ? formatDhakaDate(pickup.preferredDate) : 'Not set'}
                    </MobileRecordField>
                    <MobileRecordField label="Operator">
                      {pickup.operator
                        ? (pickup.operator.phone ?? `#${pickup.operator.id.slice(-6).toUpperCase()}`)
                        : 'Unassigned'}
                    </MobileRecordField>
                    <MobileRecordField label="Submitted" className="col-span-2">
                      {formatDhakaDate(pickup.createdAt)}
                    </MobileRecordField>
                  </>
                }
                actions={
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link href={`/admin/requests/${pickup.id}`}>Review request</Link>
                  </Button>
                }
              />
            ))}
          </MobileRecordList>
        </>
      )}

      <PaginationBar
        pagination={resource.data?.pagination}
        onPageChange={setPage}
        label="request"
      />
    </div>
  );
}

