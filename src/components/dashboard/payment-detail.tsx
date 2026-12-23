'use client';

import { ArrowLeft, Loader2, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { DashboardError, DashboardLoading } from './feedback';
import { DetailRow, Panel } from './panel';
import { PaymentStatusBadge } from './status-badge';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api-client';
import { formatBdt, formatDhakaDateTime } from '@/lib/format';
import { createSslcommerzSession, getPayment } from '@/lib/requests';
import { useApiResource } from '@/lib/use-api-resource';

export function PaymentDetail({ paymentId }: { paymentId: string }) {
  const resource = useApiResource(
    (signal) => getPayment(paymentId, signal),
    `payment:${paymentId}`,
  );
  const [isRetrying, setIsRetrying] = useState(false);
  const payment = resource.data?.payment;

  async function handleRetryPayment(): Promise<void> {
    if (!payment?.request) {
      return;
    }

    setIsRetrying(true);
    try {
      const { gatewayUrl } = await createSslcommerzSession(payment.request.id);
      window.location.assign(gatewayUrl);
    } catch (cause) {
      toast.error(
        cause instanceof ApiError ? cause.message : 'Unable to start a new payment session.',
      );
      setIsRetrying(false);
    }
  }

  if (resource.isLoading && !payment) {
    return <DashboardLoading label="Loading your payment…" rows={3} />;
  }

  if (resource.error) {
    return <DashboardError message={resource.error} onRetry={resource.reload} />;
  }

  if (!payment) {
    return <DashboardError message="This payment could not be found." />;
  }

  return (
    <div>
      <Link
        href="/dashboard/payments"
        className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to payments
      </Link>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-eyebrow font-semibold uppercase text-primary">Payment</p>
          <h2 className="mt-1 text-h2 tabular-nums">{formatBdt(payment.amount)}</h2>
          <div className="mt-3">
            <PaymentStatusBadge status={payment.status} />
          </div>
        </div>
        {payment.request ? (
          <Button asChild variant="outline">
            <Link href={`/dashboard/requests/${payment.request.id}`}>View request</Link>
          </Button>
        ) : null}
      </div>

      {payment.request?.status === 'AWAITING_PAYMENT' && payment.status !== 'PAID' ? (
        <div className="mt-5 flex min-w-0 flex-wrap items-center gap-3 rounded-2xl border border-warning/35 bg-warning/10 px-4 py-3">
          <Wallet className="size-5 shrink-0 text-warning" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Payment still due</p>
            <p className="text-xs text-muted-foreground">
              The collection is billed but this payment has not been completed.
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <Button asChild size="sm" variant="outline">
              <Link href={`/dashboard/requests/${payment.request.id}`}>View request &amp; fee</Link>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => void handleRetryPayment()}
              disabled={isRetrying}
              aria-busy={isRetrying}
            >
              {isRetrying ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : null}
              {isRetrying ? 'Redirecting…' : 'Retry payment'}
            </Button>
          </div>
        </div>
      ) : null}

      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <Panel title="Payment record" description="Read directly from your EcoTrash account.">
          <dl className="grid gap-4 sm:grid-cols-2">
            <DetailRow label="Amount">{formatBdt(payment.amount)}</DetailRow>
            <DetailRow label="Currency">{payment.currency}</DetailRow>
            <DetailRow label="Status">{payment.status}</DetailRow>
            <DetailRow label="Provider">{payment.provider ?? 'Not recorded'}</DetailRow>
            <DetailRow label="Transaction id">
              {payment.transactionId ?? 'Not recorded'}
            </DetailRow>
            <DetailRow label="Provider payment id">
              {payment.providerPaymentId ?? 'Not recorded'}
            </DetailRow>
            <DetailRow label="Paid at">
              {payment.paidAt ? formatDhakaDateTime(payment.paidAt) : 'Not paid yet'}
            </DetailRow>
            <DetailRow label="Created">{formatDhakaDateTime(payment.createdAt)}</DetailRow>
            <DetailRow label="Last updated">
              {formatDhakaDateTime(payment.updatedAt)}
            </DetailRow>
            {payment.failureReason ? (
              <DetailRow label="Failure reason">{payment.failureReason}</DetailRow>
            ) : null}
          </dl>
        </Panel>

        <Panel title="Related request">
          {payment.request ? (
            <div className="grid gap-3 text-sm">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Request number
                </p>
                <Link
                  href={`/dashboard/requests/${payment.request.id}`}
                  className="mt-0.5 inline-flex cursor-pointer font-medium text-primary hover:underline"
                >
                  {payment.request.requestNumber ?? payment.request.id}
                </Link>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Request status
                </p>
                <p className="mt-0.5">{payment.request.status}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              The related request is not available on this account.
            </p>
          )}
        </Panel>
      </div>
    </div>
  );
}

