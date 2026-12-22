'use client';

import { AlertCircle, CheckCircle2, Clock, Loader2, RefreshCw, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { DetailRow, Panel } from './panel';
import { PaymentStatusBadge } from './status-badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ApiError } from '@/lib/api-client';
import { formatBdt, formatDhakaDateTime } from '@/lib/format';
import { parsePaymentReturnParams } from '@/lib/form-schemas';
import { createSslcommerzSession, getPayment, type ApiPayment } from '@/lib/requests';
import { useApiResource } from '@/lib/use-api-resource';

/** Processing state while the gateway return is verified server-side. */
function PaymentReturnLoading() {
  return (
    <div
      className="mx-auto max-w-2xl"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="sr-only">Checking verified payment status…</span>
      <div className="rounded-2xl border border-border/70 bg-card p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Loader2
            className="mt-0.5 size-6 shrink-0 animate-spin text-warning motion-reduce:animate-none"
            aria-hidden="true"
          />
          <div className="grid min-w-0 flex-1 gap-2">
            <Skeleton className="h-5 w-48 max-w-full" />
            <Skeleton className="h-4 w-full max-w-sm" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
        </div>
        <div className="mt-5 grid gap-4 border-t border-border/70 pt-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="grid gap-1.5">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-4 w-28 max-w-full" />
            </div>
          ))}
        </div>
      </div>
      <p className="mt-4 text-center text-xs text-muted-foreground">
        Waiting for the payment gateway confirmation. This page updates once the server
        verifies the transaction.
      </p>
    </div>
  );
}

export function PaymentReturnView() {
  const searchParams = useSearchParams();
  // Query input is untrusted: malformed ids are dropped and gateway text is
  // bounded before it can reach an API path or the screen.
  const { outcome, paymentId, requestId, tranId, reason } = parsePaymentReturnParams((key) =>
    searchParams.get(key),
  );

  const [isRetrying, setIsRetrying] = useState(false);

  const paymentResource = useApiResource<{ payment: ApiPayment | null }>(
    (signal) => (paymentId ? getPayment(paymentId, signal) : Promise.resolve({ payment: null })),
    `payment-return:${paymentId ?? 'none'}`,
  );

  const payment = paymentResource.data?.payment ?? null;
  const effectiveRequestId = requestId ?? payment?.collectionRequestId ?? null;

  async function handleRetry(): Promise<void> {
    if (!effectiveRequestId) {
      return;
    }

    setIsRetrying(true);
    try {
      const { gatewayUrl } = await createSslcommerzSession(effectiveRequestId);
      window.location.assign(gatewayUrl);
    } catch (cause) {
      toast.error(
        cause instanceof ApiError ? cause.message : 'Unable to start a new payment session.',
      );
      setIsRetrying(false);
    }
  }

  if (paymentId && paymentResource.isLoading && !payment) {
    return <PaymentReturnLoading />;
  }

  const isVerifiedPaid = payment?.status === 'PAID';
  const isCancelled = !isVerifiedPaid && outcome === 'cancelled';
  const isFailed = !isVerifiedPaid && (outcome === 'failed' || outcome === 'error' || payment?.status === 'FAILED');
  const isPendingVerification = !isVerifiedPaid && !isCancelled && !isFailed;

  const Icon = isVerifiedPaid
    ? CheckCircle2
    : isCancelled
      ? XCircle
      : isFailed
        ? AlertCircle
        : Clock;

  const iconTone = isVerifiedPaid
    ? 'text-primary'
    : isCancelled
      ? 'text-muted-foreground'
      : isFailed
        ? 'text-destructive'
        : 'text-warning';

  const heading = isVerifiedPaid
    ? 'Payment confirmed'
    : isCancelled
      ? 'Payment cancelled'
      : isFailed
        ? 'Payment not completed'
        : 'Payment verification in progress';

  const description = isVerifiedPaid
    ? 'Your payment has been verified by EcoTrash and your pickup request is marked as paid.'
    : isCancelled
      ? 'You cancelled the payment before it was completed. No charge was recorded.'
      : isFailed
        ? (payment?.failureReason ?? reason ?? 'The payment could not be verified. You can start a fresh attempt below.')
        : 'We are waiting for final server-side confirmation from the payment gateway.';

  return (
    <div className="mx-auto max-w-2xl">
      <Panel title={heading} description={description} headingLevel={2}>
        <div className="flex items-start gap-3 pb-4">
          <Icon className={`mt-0.5 size-6 shrink-0 ${iconTone}`} aria-hidden="true" />
          <div className="min-w-0 flex-1">
            {payment ? <PaymentStatusBadge status={payment.status} /> : null}
            {tranId ?? payment?.transactionId ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Transaction reference:{' '}
                <span className="font-mono font-medium text-foreground">
                  {payment?.transactionId ?? tranId}
                </span>
              </p>
            ) : null}
          </div>
        </div>

        {payment ? (
          <dl className="grid gap-4 border-t border-border/70 pt-4 sm:grid-cols-2">
            <DetailRow label="Amount">{formatBdt(payment.amount)}</DetailRow>
            <DetailRow label="Status">{payment.status}</DetailRow>
            <DetailRow label="Provider">{payment.provider ?? 'SSLCommerz'}</DetailRow>
            <DetailRow label="Paid at">
              {payment.paidAt ? formatDhakaDateTime(payment.paidAt) : 'Not paid yet'}
            </DetailRow>
          </dl>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-2 border-t border-border/70 pt-4">
          {!isVerifiedPaid && effectiveRequestId ? (
            <Button
              type="button"
              onClick={() => void handleRetry()}
              disabled={isRetrying}
              aria-busy={isRetrying}
            >
              {isRetrying ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : null}
              {isRetrying ? 'Redirecting…' : 'Retry payment'}
            </Button>
          ) : null}
          {isPendingVerification && paymentId ? (
            <Button
              type="button"
              variant="outline"
              onClick={paymentResource.reload}
              disabled={paymentResource.isLoading}
              aria-busy={paymentResource.isLoading}
            >
              <RefreshCw
                aria-hidden="true"
                className={paymentResource.isLoading ? 'animate-spin motion-reduce:animate-none' : undefined}
              />
              Refresh status
            </Button>
          ) : null}
          {effectiveRequestId ? (
            <Button asChild variant="outline">
              <Link href={`/dashboard/requests/${effectiveRequestId}`}>View request</Link>
            </Button>
          ) : null}
          <Button asChild variant="ghost">
            <Link href="/dashboard/payments">All payments</Link>
          </Button>
        </div>
      </Panel>
    </div>
  );
}
