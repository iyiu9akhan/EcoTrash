'use client';

import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  RefreshCw,
  Scale,
  Wallet,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { DashboardError, DashboardLoading } from '@/components/dashboard/feedback';
import { ImageUploadField, type UploadedImageValue } from '@/components/dashboard/image-upload-field';
import { DetailRow, Panel } from '@/components/dashboard/panel';
import { PaymentStatusBadge, RequestStatusBadge } from '@/components/dashboard/status-badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ApiError } from '@/lib/api-client';
import {
  formatBdt,
  formatDhakaDate,
  formatDhakaDateInput,
  formatDhakaDateTime,
  todayInDhaka,
} from '@/lib/format';
import {
  collectOperatorRequest,
  getOperatorRequest,
  scheduleOperatorRequest,
} from '@/lib/operator';
import { PICKUP_TIME_SLOT_LABELS, requestStatusLabel } from '@/lib/requests';
import { useApiResource } from '@/lib/use-api-resource';

export function OperatorRequestDetail({
  requestId,
  canOperate,
}: {
  requestId: string;
  canOperate: boolean;
}) {
  const resource = useApiResource(
    (signal) => getOperatorRequest(requestId, signal),
    `operator-request:${requestId}`,
  );
  const request = resource.data?.request;

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('09:00');
  const [isScheduling, setIsScheduling] = useState(false);

  const [collectOpen, setCollectOpen] = useState(false);
  const [weights, setWeights] = useState<Record<string, string>>({});
  const [proof, setProof] = useState<UploadedImageValue | null | undefined>(undefined);
  const [notes, setNotes] = useState('');
  const [isCollecting, setIsCollecting] = useState(false);

  if (resource.isLoading && !request) {
    return <DashboardLoading label="Loading the assigned request…" rows={4} />;
  }

  if (resource.error) {
    return <DashboardError message={resource.error} onRetry={resource.reload} />;
  }

  if (!request) {
    return <DashboardError message="This request could not be found." />;
  }

  const timeline =
    request.statusHistory.length > 0
      ? request.statusHistory
      : [{ status: request.status, changedAt: request.createdAt, note: null }];

  const previewTotal = request.items.reduce(
    (total, item) => total + (Number(weights[item.categoryId]) || 0) * item.unitPriceAtRequest,
    0,
  );

  function openSchedule(): void {
    if (!request) {
      return;
    }
    setScheduleDate(
      request.preferredDate ? formatDhakaDateInput(request.preferredDate) : todayInDhaka(),
    );
    setScheduleTime(request.preferredTimeSlot ? request.preferredTimeSlot.slice(0, 5) : '09:00');
    setScheduleOpen(true);
  }

  function openCollect(): void {
    if (!request) {
      return;
    }
    setWeights(Object.fromEntries(request.items.map((item) => [item.categoryId, ''])));
    setProof(undefined);
    setNotes('');
    setCollectOpen(true);
  }

  async function handleSchedule(): Promise<void> {
    if (!request) {
      return;
    }

    setIsScheduling(true);
    try {
      const { request: updated } = await scheduleOperatorRequest(request.id, {
        scheduledDate: scheduleDate,
        scheduledTime: scheduleTime,
      });
      resource.setData({ request: updated });
      setScheduleOpen(false);
      toast.success('Pickup scheduled');
    } catch (cause) {
      toast.error(
        cause instanceof ApiError ? cause.message : 'The pickup could not be scheduled.',
      );
    } finally {
      setIsScheduling(false);
    }
  }

  async function handleCollect(): Promise<void> {
    if (!request) {
      return;
    }

    const items = request.items.map((item) => ({
      categoryId: item.categoryId,
      actualWeightKg: Number(weights[item.categoryId]),
    }));

    if (items.some((item) => !Number.isFinite(item.actualWeightKg) || item.actualWeightKg <= 0)) {
      toast.error('Enter a positive actual weight for every material.');
      return;
    }

    setIsCollecting(true);
    try {
      const trimmedNotes = notes.trim();
      const { request: updated } = await collectOperatorRequest(request.id, {
        items,
        ...(proof
          ? { proofImage: proof.url, proofImagePublicId: proof.publicId }
          : {}),
        ...(trimmedNotes ? { collectionNotes: trimmedNotes } : {}),
      });
      resource.setData({ request: updated });
      setCollectOpen(false);
      toast.success('Collection captured and final fee calculated');
    } catch (cause) {
      toast.error(
        cause instanceof ApiError ? cause.message : 'The collection could not be captured.',
      );
    } finally {
      setIsCollecting(false);
    }
  }

  return (
    <div className="min-w-0">
      <Link
        href="/operator/requests"
        className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to assigned requests
      </Link>

      <div className="mt-3 flex min-w-0 flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-eyebrow font-semibold uppercase text-primary">Assigned pickup</p>
          <h2 className="mt-1 truncate text-h2">
            {request.requestNumber ?? request.id.slice(-8).toUpperCase()}
          </h2>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <RequestStatusBadge status={request.status} />
            <PaymentStatusBadge status={request.paymentStatus} />
            <span className="text-xs text-muted-foreground">
              Assigned {request.operatorAssignedAt ? formatDhakaDateTime(request.operatorAssignedAt) : 'recently'}
            </span>
          </div>
        </div>
        <div className="flex min-w-0 flex-wrap gap-2">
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
          {canOperate && request.canSchedule ? (
            <Button type="button" onClick={openSchedule}>
              <CalendarClock aria-hidden="true" />
              Confirm schedule
            </Button>
          ) : null}
          {canOperate && request.canCollect ? (
            <Button type="button" variant="secondary" onClick={openCollect}>
              <Scale aria-hidden="true" />
              Capture collection
            </Button>
          ) : null}
        </div>
      </div>

      {!canOperate ? (
        <p className="mt-4 rounded-xl border border-border/70 bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
          Read-only view. Only the operator this request is assigned to can schedule it or
          capture the collection.
        </p>
      ) : null}

      {request.scheduledAt ? (
        <div className="mt-5 flex min-w-0 flex-wrap items-center gap-2 rounded-xl border border-border/70 bg-secondary/40 px-4 py-3 text-sm">
          <CalendarClock className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="min-w-0">
            <span className="font-medium">Scheduled pickup:</span>{' '}
            {formatDhakaDateTime(request.scheduledAt)}
          </p>
        </div>
      ) : null}

      <div className="mt-6 grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="grid min-w-0 gap-5">
          <Panel
            title="Materials and saved rates"
            description="Per-kg prices are immutable snapshots saved on the request. The final fee uses actual kg × these rates and is calculated by the server."
          >
            <ul className="divide-y divide-border/70">
              {request.items.map((item, index) => (
                <li key={`${item.categoryId}-${index}`} className="min-w-0 py-4 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium">{item.categoryName}</p>
                      {item.description ? (
                        <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
                      ) : null}
                      <p className="mt-1 text-xs text-muted-foreground">
                        Saved rate {formatBdt(item.unitPriceAtRequest)}/kg ·{' '}
                        {item.estimatedWeightKg} kg estimated
                        {item.actualWeightKg !== null
                          ? ` · ${item.actualWeightKg} kg actual`
                          : ''}
                      </p>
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
                    </div>
                    <div className="text-right">
                      <p className="font-semibold tabular-nums">
                        {formatBdt(item.estimatedLineTotal)}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {item.actualWeightKg !== null
                          ? `${formatBdt(item.actualWeightKg * item.unitPriceAtRequest)} actual`
                          : 'Estimated'}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-4 grid gap-2 border-t border-border/70 pt-4 sm:grid-cols-2">
              <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-2">
                <p className="text-sm text-muted-foreground">Saved-price estimate</p>
                <p className="font-semibold tabular-nums">{formatBdt(request.estimatedTotal)}</p>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-lg bg-primary/10 px-3 py-2">
                <p className="text-sm text-muted-foreground">Final fee</p>
                <p className="font-semibold tabular-nums text-primary">
                  {request.finalAmount !== null ? formatBdt(request.finalAmount) : 'Not assessed'}
                </p>
              </div>
            </div>
          </Panel>

          <Panel
            title="Collection record"
            description="Proof, notes and the final fee are written once the collection is captured."
          >
            {request.finalAmount === null &&
            request.collectedAt === null &&
            !request.collectionNotes &&
            !request.proofImage ? (
              <p className="text-sm text-muted-foreground">
                No collection captured yet. Weigh each material on site, add an optional proof
                photo and submit; the server saves the fee.
              </p>
            ) : (
              <div className="grid gap-4">
                <dl className="grid gap-3 sm:grid-cols-2">
                  <DetailRow label="Final fee">
                    {request.finalAmount !== null
                      ? formatBdt(request.finalAmount)
                      : 'Not assessed'}
                  </DetailRow>
                  <DetailRow label="Collected at">
                    {request.collectedAt
                      ? formatDhakaDateTime(request.collectedAt)
                      : 'Not collected yet'}
                  </DetailRow>
                  <DetailRow label="Payment status">
                    <PaymentStatusBadge status={request.paymentStatus} />
                  </DetailRow>
                  <DetailRow label="Currency">{request.currency}</DetailRow>
                </dl>

                {request.collectionNotes ? (
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Collection notes
                    </p>
                    <p className="mt-1 text-sm whitespace-pre-line">{request.collectionNotes}</p>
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

          {request.status === 'AWAITING_PAYMENT' ? (
            <section
              aria-label="Payment due"
              className="flex min-w-0 flex-wrap items-center gap-3 rounded-2xl border border-warning/35 bg-warning/10 px-4 py-3"
            >
              <Wallet className="size-5 shrink-0 text-warning" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">Payment due from the customer</p>
                <p className="text-xs text-muted-foreground">
                  {formatBdt(request.finalAmount ?? 0)} awaits payment before this request can
                  close.
                </p>
              </div>
            </section>
          ) : null}
        </div>

        <aside className="grid min-w-0 gap-5">
          <Panel title="Pickup and customer">
            <dl className="grid gap-3">
              <DetailRow label="Service area">
                {request.serviceArea
                  ? `${request.serviceArea.name} (${request.serviceArea.code})`
                  : 'Not available'}
              </DetailRow>
              <DetailRow label="Address">{request.pickupAddress}</DetailRow>
              <DetailRow label="Contact phone">
                {request.contactPhone ?? request.customer?.phone ?? 'Not provided'}
              </DetailRow>
              <DetailRow label="Customer">
                {request.customer?.name ?? 'Customer'}
                {request.customer?.email ? ` · ${request.customer.email}` : ''}
              </DetailRow>
              <DetailRow label="Preferred date">
                {request.preferredDate ? formatDhakaDate(request.preferredDate) : 'Not set'}
              </DetailRow>
              <DetailRow label="Preferred time">
                {request.preferredTimeSlot
                  ? PICKUP_TIME_SLOT_LABELS[request.preferredTimeSlot]
                  : 'Not set'}
              </DetailRow>
              {request.instructions ? (
                <DetailRow label="Instructions">{request.instructions}</DetailRow>
              ) : null}
            </dl>
          </Panel>

          <Panel title="Status timeline">
            <ol className="relative grid gap-4 border-l border-border/70 pl-5">
              {timeline.map((event, index) => (
                <li key={`${event.status}-${index}`} className="relative min-w-0">
                  <span
                    aria-hidden="true"
                    className="absolute top-1 -left-[1.62rem] size-2.5 rounded-full border-2 border-card bg-primary"
                  />
                  <p className="text-sm font-medium">{requestStatusLabel(event.status)}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDhakaDateTime(event.changedAt)}
                  </p>
                  {event.note ? (
                    <p className="mt-1 text-xs break-words text-muted-foreground">{event.note}</p>
                  ) : null}
                </li>
              ))}
            </ol>
          </Panel>
        </aside>
      </div>

      <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm pickup schedule</DialogTitle>
            <DialogDescription>
              Choose the date and time you will collect. Times are Asia/Dhaka (UTC+06:00). The
              customer is notified when you confirm.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-2">
              <label htmlFor="schedule-date" className="text-sm font-medium">
                Pickup date
              </label>
              <Input
                id="schedule-date"
                type="date"
                value={scheduleDate}
                min={todayInDhaka()}
                onChange={(event) => setScheduleDate(event.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <label htmlFor="schedule-time" className="text-sm font-medium">
                Pickup time
              </label>
              <Input
                id="schedule-time"
                type="time"
                value={scheduleTime}
                onChange={(event) => setScheduleTime(event.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setScheduleOpen(false)}
              disabled={isScheduling}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void handleSchedule()}
              disabled={isScheduling || scheduleDate === '' || scheduleTime === ''}
            >
              {isScheduling ? 'Saving…' : 'Confirm schedule'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={collectOpen} onOpenChange={setCollectOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Capture collection</DialogTitle>
            <DialogDescription>
              Enter the actual weight for every material. The server multiplies each weight by
              the saved per-kg rate and stores the final fee — you cannot edit prices or the fee.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-3">
            {request.items.map((item) => (
              <div
                key={item.categoryId}
                className="grid min-w-0 gap-2 rounded-xl border border-border/70 p-3 sm:grid-cols-[minmax(0,1fr)_8rem]"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium">{item.categoryName}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Saved rate {formatBdt(item.unitPriceAtRequest)}/kg ·{' '}
                    {item.estimatedWeightKg} kg estimated
                  </p>
                </div>
                <div className="grid gap-1">
                  <label
                    htmlFor={`weight-${item.categoryId}`}
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Actual weight (kg)
                  </label>
                  <Input
                    id={`weight-${item.categoryId}`}
                    type="number"
                    inputMode="decimal"
                    min="0.001"
                    step="0.001"
                    placeholder="0.000"
                    value={weights[item.categoryId] ?? ''}
                    onChange={(event) =>
                      setWeights((previous) => ({
                        ...previous,
                        [item.categoryId]: event.target.value,
                      }))
                    }
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-2">
            <p className="text-sm font-medium">Proof photo (optional)</p>
            <ImageUploadField
              id="collection-proof"
              purpose="COLLECTION_PROOF_IMAGE"
              targetId={request.id}
              value={proof}
              onChange={setProof}
              hint="JPEG, PNG or WebP up to 10 MB. The proof is attached to this request."
            />
          </div>

          <div className="grid gap-2">
            <label htmlFor="collection-notes" className="text-sm font-medium">
              Collection notes (optional)
            </label>
            <Textarea
              id="collection-notes"
              rows={3}
              maxLength={2000}
              placeholder="Access details, weighing conditions, customer remarks…"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </div>

          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl bg-primary/10 px-3 py-2">
            <p className="text-sm text-muted-foreground">Preview (server recalculates)</p>
            <p className="text-lg font-semibold tabular-nums text-primary">
              {formatBdt(previewTotal)}
            </p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCollectOpen(false)}
              disabled={isCollecting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => void handleCollect()}
              disabled={isCollecting}
            >
              <CheckCircle2 aria-hidden="true" />
              {isCollecting ? 'Saving…' : 'Save collection & fee'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
