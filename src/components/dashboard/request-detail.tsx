'use client';

import { ArrowLeft, Loader2, Plus, Wallet, XCircle } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { DashboardError, DashboardLoading } from './feedback';
import { DetailRow, Panel } from './panel';
import { PaymentStatusBadge, RequestStatusBadge } from './status-badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { ApiError } from '@/lib/api-client';
import { formatBdt, formatDhakaDate, formatDhakaDateTime } from '@/lib/format';
import { formatBangladeshPhoneForDisplay } from '@/lib/phone';
import {
  PICKUP_TIME_SLOT_LABELS,
  cancelCollectionRequest,
  createSslcommerzSession,
  getCollectionRequest,
  isRequestCancellable,
  requestStatusLabel,
} from '@/lib/requests';
import { useApiResource } from '@/lib/use-api-resource';

export function RequestDetail({ requestId }: { requestId: string }) {
  const resource = useApiResource(
    (signal) => getCollectionRequest(requestId, signal),
    `request:${requestId}`,
  );
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  const [isInitiatingPayment, setIsInitiatingPayment] = useState(false);
  const request = resource.data?.request;

  async function handleStartPayment(): Promise<void> {
    if (!request) {
      return;
    }

    setIsInitiatingPayment(true);
    try {
      const { gatewayUrl } = await createSslcommerzSession(request.id);
      window.location.assign(gatewayUrl);
    } catch (cause) {
      toast.error(
        cause instanceof ApiError ? cause.message : 'Unable to start the payment session.',
      );
      setIsInitiatingPayment(false);
    }
  }

  async function handleCancel(): Promise<void> {
    if (!request) {
      return;
    }

    setIsCancelling(true);
    try {
      const trimmed = reason.trim();
      const { request: updated } = await cancelCollectionRequest(
        request.id,
        trimmed ? trimmed : undefined,
      );
      resource.setData({ request: updated });
      setCancelOpen(false);
      setReason('');
      toast.success('Request cancelled');
    } catch (cause) {
      toast.error(
        cause instanceof ApiError ? cause.message : 'The request could not be cancelled.',
      );
    } finally {
      setIsCancelling(false);
    }
  }

  if (resource.isLoading && !request) {
    return <DashboardLoading label="Loading your request…" rows={4} />;
  }

  if (resource.error) {
    return <DashboardError message={resource.error} onRetry={resource.reload} />;
  }

  if (!request) {
    return <DashboardError message="This request could not be found." />;
  }

  const canCancel = isRequestCancellable(request.status);
  const timeline =
    request.statusHistory.length > 0
      ? request.statusHistory
      : [{ status: request.status, changedAt: request.createdAt, note: null }];

  return (
    <div>
      <Link
        href="/dashboard/requests"
        className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to requests
      </Link>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-eyebrow font-semibold uppercase text-primary">Pickup request</p>
          <h2 className="mt-1 truncate text-h2">
            {request.requestNumber ?? 'Request details'}
          </h2>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <RequestStatusBadge status={request.status} />
            <PaymentStatusBadge status={request.paymentStatus} />
            <span className="text-xs text-muted-foreground">
              Submitted {formatDhakaDateTime(request.createdAt)}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {canCancel ? (
            <Button
              type="button"
              variant="outline"
              className="text-destructive hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
              onClick={() => setCancelOpen(true)}
            >
              <XCircle aria-hidden="true" />
              Cancel request
            </Button>
          ) : null}
          <Button asChild>
            <Link href="/dashboard/request-pickup">
              <Plus aria-hidden="true" />
              New request
            </Link>
          </Button>
        </div>
      </div>

      {request.cancelledAt ? (
        <div className="mt-5 rounded-xl border border-border/70 bg-muted/40 px-4 py-3 text-sm">
          <p className="font-medium">Cancelled {formatDhakaDateTime(request.cancelledAt)}</p>
          {request.cancellationReason ? (
            <p className="mt-0.5 text-muted-foreground">{request.cancellationReason}</p>
          ) : null}
        </div>
      ) : null}

      {request.status === 'AWAITING_PAYMENT' && request.paymentStatus !== 'PAID' ? (
        <div className="mt-5 flex min-w-0 flex-wrap items-center gap-3 rounded-2xl border border-warning/35 bg-warning/10 px-4 py-3">
          <Wallet className="size-5 shrink-0 text-warning" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">
              {request.paymentStatus === 'FAILED' ? 'Payment attempt failed' : 'Payment due'}
            </p>
            <p className="text-xs text-muted-foreground">
              Your collection was weighed and the final fee is{' '}
              {formatBdt(request.finalAmount ?? request.estimatedTotal)}. Complete the payment via
              SSLCommerz to close this request.
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <Button asChild size="sm" variant="outline">
              <Link href="/dashboard/payments">Payment history</Link>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => void handleStartPayment()}
              disabled={isInitiatingPayment}
              aria-busy={isInitiatingPayment}
            >
              {isInitiatingPayment ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : null}
              {isInitiatingPayment
                ? 'Redirecting…'
                : request.paymentStatus === 'FAILED'
                  ? 'Retry payment'
                  : 'Pay now'}
            </Button>
          </div>
        </div>
      ) : null}

      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="grid gap-5">
          <Panel
            title="Materials"
            description={`${request.items.length} item${request.items.length === 1 ? '' : 's'} · ${request.estimatedTotalWeightKg} kg estimated`}
          >
            <ul className="divide-y divide-border/70">
              {request.items.map((item, index) => (
                <li key={`${item.categoryId}-${index}`} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium">{item.categoryName}</p>
                      {item.description ? (
                        <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
                      ) : null}
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatBdt(item.unitPriceAtRequest)}/kg · {item.estimatedWeightKg} kg
                        estimated
                        {item.actualWeightKg !== null
                          ? ` · ${item.actualWeightKg} kg actual`
                          : ''}
                        {item.recyclableWeightKg !== null && item.nonRecyclableWeightKg !== null
                          ? ` · ${item.recyclableWeightKg} kg recyclable / ${item.nonRecyclableWeightKg} kg non-recyclable`
                          : ''}
                      </p>
                      {item.processingNotes ? (
                        <p className="mt-2 rounded-lg bg-muted/60 px-3 py-2 text-xs text-muted-foreground">
                          {item.processingNotes}
                        </p>
                      ) : null}
                    </div>
                    <div className="text-right">
                      <p className="font-semibold tabular-nums">
                        {formatBdt(item.estimatedLineTotal)}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {item.processingStatus === 'PROCESSED' ? 'Processed' : 'Pending'}
                      </p>
                    </div>
                  </div>
                  {item.wasteImage ? (
                    <a
                      href={item.wasteImage}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-primary hover:underline"
                    >
                      <Image
                        src={item.wasteImage}
                        alt=""
                        width={40}
                        height={40}
                        unoptimized
                        className="size-10 rounded-md border border-border/70 object-cover"
                      />
                      View waste photo
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/70 pt-4">
              <p className="text-sm text-muted-foreground">Saved-price estimate</p>
              <p className="text-lg font-semibold tabular-nums text-primary">
                {formatBdt(request.estimatedTotal)}
              </p>
            </div>
          </Panel>

          <Panel
            title="Collection and recycling"
            description="Actual weights, the final fee and recycling details appear after pickup."
          >
            {request.finalAmount === null &&
            request.collectedAt === null &&
            !request.collectionNotes &&
            !request.proofImage &&
            !request.recyclingSummary ? (
              <p className="text-sm text-muted-foreground">
                No collection record yet. The operator records weights on site and the final fee
                is confirmed afterwards.
              </p>
            ) : (
              <div className="grid gap-4">
                <dl className="grid gap-3 sm:grid-cols-2">
                  <DetailRow label="Fee">
                    {request.finalAmount !== null
                      ? formatBdt(request.finalAmount)
                      : `${formatBdt(request.estimatedTotal)} (estimated)`}
                  </DetailRow>
                  <DetailRow label="Collected at">
                    {request.collectedAt
                      ? formatDhakaDateTime(request.collectedAt)
                      : 'Not collected yet'}
                  </DetailRow>
                  {request.recyclingSummary ? (
                    <>
                      <DetailRow label="Recyclable weight">
                        {request.recyclingSummary.recyclableWeightKg} kg
                      </DetailRow>
                      <DetailRow label="Non-recyclable weight">
                        {request.recyclingSummary.nonRecyclableWeightKg} kg
                      </DetailRow>
                      <DetailRow label="Recycling center">
                        {request.recyclingCenter
                          ? `${request.recyclingCenter.name} (${request.recyclingCenter.code})`
                          : 'Assigned for processing'}
                      </DetailRow>
                    </>
                  ) : null}
                </dl>

                {request.collectionNotes ? (
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Collection notes
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm">{request.collectionNotes}</p>
                  </div>
                ) : null}

                {request.proofImage ? (
                  <a
                    href={request.proofImage}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex w-fit cursor-pointer flex-col gap-2 text-xs font-medium text-primary hover:underline"
                  >
                    <Image
                      src={request.proofImage}
                      alt="Collection proof"
                      width={320}
                      height={180}
                      unoptimized
                      className="h-36 w-full max-w-xs rounded-lg border border-border/70 object-cover"
                    />
                    View collection proof
                  </a>
                ) : null}
              </div>
            )}
          </Panel>
        </div>

        <aside className="grid gap-5">
          <Panel title="Pickup details">
            <dl className="grid gap-3">
              <DetailRow label="Service area">
                {request.serviceArea
                  ? `${request.serviceArea.name} (${request.serviceArea.code})`
                  : 'Not available'}
              </DetailRow>
              <DetailRow label="Address">{request.pickupAddress}</DetailRow>
              <DetailRow label="Contact phone">
                {formatBangladeshPhoneForDisplay(request.contactPhone) || 'Not provided'}
              </DetailRow>
              <DetailRow label="Preferred date">
                {request.preferredDate ? formatDhakaDate(request.preferredDate) : 'Not set'}
              </DetailRow>
              <DetailRow label="Preferred time">
                {request.preferredTimeSlot
                  ? PICKUP_TIME_SLOT_LABELS[request.preferredTimeSlot]
                  : 'Not set'}
              </DetailRow>
              {request.scheduledAt ? (
                <DetailRow label="Scheduled">{formatDhakaDateTime(request.scheduledAt)}</DetailRow>
              ) : null}
              <DetailRow label="Assigned operator">
                {request.operator
                  ? [
                      request.operator.name ?? 'Assigned operator',
                      request.operator.phone
                        ? formatBangladeshPhoneForDisplay(request.operator.phone)
                        : null,
                      request.operator.email,
                    ]
                      .filter(Boolean)
                      .join(' · ')
                  : 'Not assigned yet'}
              </DetailRow>
              {request.instructions ? (
                <DetailRow label="Instructions">{request.instructions}</DetailRow>
              ) : null}
            </dl>
          </Panel>

          <Panel title="Status timeline">
            <ol className="relative grid gap-4 border-l border-border/70 pl-5">
              {timeline.map((event, index) => (
                <li key={`${event.status}-${index}`} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute top-1 -left-[1.62rem] size-2.5 rounded-full border-2 border-card bg-primary"
                  />
                  <p className="text-sm font-medium">{requestStatusLabel(event.status)}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDhakaDateTime(event.changedAt)}
                  </p>
                  {event.note ? (
                    <p className="mt-1 text-xs text-muted-foreground">{event.note}</p>
                  ) : null}
                </li>
              ))}
            </ol>
          </Panel>
        </aside>
      </div>

      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel this request?</DialogTitle>
            <DialogDescription>
              Cancellation is only possible before collection starts. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <label htmlFor="cancel-reason" className="text-sm font-medium">
              Reason (optional)
            </label>
            <Textarea
              id="cancel-reason"
              rows={3}
              maxLength={500}
              placeholder="Tell us why you are cancelling."
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCancelOpen(false)}
              disabled={isCancelling}
            >
              Keep request
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void handleCancel()}
              disabled={isCancelling}
              aria-busy={isCancelling}
            >
              {isCancelling ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : null}
              {isCancelling ? 'Cancelling…' : 'Cancel request'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

