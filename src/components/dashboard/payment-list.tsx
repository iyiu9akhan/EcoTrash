'use client';

import { RefreshCw, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { DashboardEmpty, DashboardError, DashboardLoading } from './feedback';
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

  const payments = resource.data?.payments ?? [];
  const pagination = resource.data?.pagination;

  return (
    <div>
      <DashboardPageHeader
        eyebrow="Payments"
        title="Payment history"
        description="Every payment recorded against your pickup requests, in BDT (৳)."
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <label
            htmlFor="payment-status-filter"
            className="text-sm font-medium text-muted-foreground"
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
            className="h-9 w-40"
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
        <div className="overflow-hidden rounded-2xl border border-border/70 bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Request</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Provider</TableHead>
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
                  <TableCell className="text-muted-foreground">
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
