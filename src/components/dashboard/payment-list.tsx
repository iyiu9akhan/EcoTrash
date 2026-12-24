'use client';

import { RefreshCw, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { DashboardEmpty, DashboardError, DashboardLoading } from './feedback';
import { ListFilters, ListSearchForm, ListToolbar } from './list-toolbar';
import { MobileRecordCard, MobileRecordField, MobileRecordList } from './mobile-record-card';
import { DashboardPageHeader } from './page-header';
import { PaymentStatusBadge } from './status-badge';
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
import { formatBdt, formatDhakaDateTime } from '@/lib/format';
import {
  PAYMENT_STATUSES,
  listCollectionRequests,
  listPayments,
  paymentStatusLabel,
} from '@/lib/requests';
import { useApiResource } from '@/lib/use-api-resource';
import { useClampedPage } from '@/lib/use-clamped-page';
import { useDebouncedValue } from '@/lib/use-debounced-value';

const PAGE_SIZE = 10;

const SORT_OPTIONS = [
  { value: 'createdAt', label: 'Created' },
  { value: 'paidAt', label: 'Paid' },
  { value: 'amount', label: 'Amount' },
  { value: 'status', label: 'Status' },
] as const;

export function PaymentList() {
  const [draftQuery, setDraftQuery] = useState('');
  const query = useDebouncedValue(draftQuery);
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const resource = useApiResource(
    (signal) =>
      listPayments(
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
    `payments:${query}:${status}:${sort}:${order}:${page}`,
  );
  // Requests the operator has weighed and billed but that are not paid yet.
  // This is what the "payment due" call to action on a request links to.
  const dueResource = useApiResource(
    (signal) => listCollectionRequests({ status: 'AWAITING_PAYMENT', limit: 5 }, signal),
    'payments-due-requests',
  );

  const payments = resource.data?.payments ?? [];
  const pagination = resource.data?.pagination;
  useClampedPage(page, pagination?.pages, setPage);
  const dueRequests = dueResource.data?.requests ?? [];

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Payments"
        title="Payment history"
        description="Every payment recorded against your pickup requests, in BDT (৳)."
      />

      {dueRequests.length > 0 ? (
        <section
          aria-labelledby="payment-due-heading"
          className="mb-5 min-w-0 rounded-2xl border border-warning/35 bg-warning/10 p-4"
        >
          <h3 id="payment-due-heading" className="text-sm font-semibold">
            Payment due
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            These collections have a final fee but no completed payment yet.
          </p>
          <ul className="mt-3 grid min-w-0 gap-2">
            {dueRequests.map((due) => (
              <li key={due.id} className="min-w-0">
                <Link
                  href={`/dashboard/requests/${due.id}`}
                  className="flex min-w-0 cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl bg-card/80 px-3 py-2 transition-colors hover:bg-card"
                >
                  <span className="min-w-0 truncate text-sm font-medium">
                    {due.requestNumber ?? due.id.slice(-8).toUpperCase()}
                  </span>
                  <span className="text-sm font-semibold tabular-nums">
                    {formatBdt(due.finalAmount ?? due.estimatedTotal)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <ListToolbar>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <ListSearchForm
            value={draftQuery}
            onChange={(value) => {
              setDraftQuery(value);
              setPage(1);
            }}
            placeholder="Search transaction, provider or reference"
            ariaLabel="Search your payments"
            className="min-w-0 flex-1"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resource.reload}
            disabled={resource.isLoading}
            className="shrink-0"
          >
            <RefreshCw
              aria-hidden="true"
              className={resource.isLoading ? 'animate-spin motion-reduce:animate-none' : undefined}
            />
            Refresh
          </Button>
        </div>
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
            {PAYMENT_STATUSES.map((value) => (
              <option key={value} value={value}>
                {paymentStatusLabel(value)}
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
        <DashboardLoading label="Loading your payment history…" rows={4} />
      ) : resource.error ? (
        <DashboardError message={resource.error} onRetry={resource.reload} />
      ) : payments.length === 0 ? (
        <DashboardEmpty
          icon={Wallet}
          title={query || status ? 'No payments match' : 'No payments yet'}
          description={
            query
              ? 'Try a shorter search term or clear it to see every payment.'
              : status
                ? 'Try another status filter or clear it to see every payment.'
                : 'Payments appear here once a collection has been weighed and billed.'
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-border/70 bg-card md:block">
            <Table aria-label="Your payment history" className="min-w-[34rem] xl:min-w-[44rem]">
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Request</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="hidden xl:table-cell">Transaction ID</TableHead>
                  <TableHead className="hidden xl:table-cell">Method</TableHead>
                  <TableHead>
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment) => (
                  <TableRow key={payment.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDhakaDateTime(payment.paidAt ?? payment.createdAt)}
                    </TableCell>
                    <TableCell>
                      {payment.request ? (
                        <Link
                          href={`/dashboard/requests/${payment.request.id}`}
                          className="cursor-pointer font-medium text-primary hover:underline"
                        >
                          {payment.request.requestNumber ?? payment.request.id.slice(-8)}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <PaymentStatusBadge status={payment.status} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right font-medium tabular-nums">
                      {formatBdt(payment.amount)}
                    </TableCell>
                    <TableCell
                      className="hidden max-w-44 truncate font-mono text-xs text-muted-foreground xl:table-cell"
                      title={payment.transactionId ?? payment.providerPaymentId ?? undefined}
                    >
                      {payment.transactionId ?? payment.providerPaymentId ?? '—'}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground xl:table-cell">
                      {payment.provider ?? '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/dashboard/payments/${payment.id}`}>View</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <MobileRecordList>
            {payments.map((payment) => (
              <MobileRecordCard
                key={payment.id}
                title={
                  payment.request ? (
                    <Link
                      href={`/dashboard/requests/${payment.request.id}`}
                      className="cursor-pointer text-primary hover:underline"
                    >
                      {payment.request.requestNumber ?? payment.request.id.slice(-8)}
                    </Link>
                  ) : (
                    `Payment ${payment.id.slice(-8).toUpperCase()}`
                  )
                }
                subtitle={formatDhakaDateTime(payment.paidAt ?? payment.createdAt)}
                badge={<PaymentStatusBadge status={payment.status} />}
                meta={
                  <>
                    <MobileRecordField label="Amount">
                      <span className="font-medium tabular-nums">{formatBdt(payment.amount)}</span>
                    </MobileRecordField>
                    <MobileRecordField label="Transaction ID">
                      {payment.transactionId ?? payment.providerPaymentId ?? '—'}
                    </MobileRecordField>
                    <MobileRecordField label="Method">
                      {payment.provider ?? '—'}
                    </MobileRecordField>
                  </>
                }
                actions={
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link href={`/dashboard/payments/${payment.id}`}>View payment</Link>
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
            Page {pagination.page} of {pagination.pages} · {pagination.total} payment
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
