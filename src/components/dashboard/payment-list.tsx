'use client';

import { RefreshCw, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { DashboardEmpty, DashboardError, DashboardLoading } from './feedback';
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

const PAGE_SIZE = 10;

export function PaymentList() {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const resource = useApiResource(
    (signal) =>
      listPayments({ page, limit: PAGE_SIZE, ...(status ? { status } : {}) }, signal),
    `payments:${status}:${page}`,
  );
  // Requests the operator has weighed and billed but that are not paid yet.
  // This is what the "payment due" call to action on a request links to.
  const dueResource = useApiResource(
    (signal) => listCollectionRequests({ status: 'AWAITING_PAYMENT', limit: 5 }, signal),
    'payments-due-requests',
  );

  const payments = resource.data?.payments ?? [];
  const pagination = resource.data?.pagination;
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

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
          <label
            htmlFor="payment-status-filter"
            className="shrink-0 text-sm font-medium text-muted-foreground"
          >
            Status
          </label>
          <Select
            id="payment-status-filter"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="h-9 w-full min-w-0 sm:w-40"
          >
            <option value="">All statuses</option>
            {PAYMENT_STATUSES.map((value) => (
              <option key={value} value={value}>
                {paymentStatusLabel(value)}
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
        <DashboardLoading label="Loading your payment history…" rows={4} />
      ) : resource.error ? (
        <DashboardError message={resource.error} onRetry={resource.reload} />
      ) : payments.length === 0 ? (
        <DashboardEmpty
          icon={Wallet}
          title={status ? 'No payments with this status' : 'No payments yet'}
          description={
            status
              ? 'Try another status filter or clear it to see every payment.'
              : 'Payments appear here once a collection has been weighed and billed.'
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-border/70 bg-card md:block">
            <Table className="min-w-[34rem] xl:min-w-[44rem]">
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Request</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="hidden xl:table-cell">Provider</TableHead>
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
                    <MobileRecordField label="Provider">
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
