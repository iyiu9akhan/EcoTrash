'use client';

import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Scale,
  ShieldAlert,
  Trash2,
  UserRound,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { DashboardError, DashboardLoading } from '@/components/dashboard/feedback';
import { DetailRow, Panel } from '@/components/dashboard/panel';
import { PaymentStatusBadge, RequestStatusBadge } from '@/components/dashboard/status-badge';
import { ConfirmDialog } from './admin-shared';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  approveAdminRequest,
  approveWeightOverride,
  cancelAdminRequest,
  deleteAdminRequest,
  getAdminCollectionRequest,
  listOperators,
  operatorDisplayLabel,
  reassignAdminRequest,
  rejectAdminRequest,
  revokeWeightOverride,
} from '@/lib/admin';
import { ApiError } from '@/lib/api-client';
import { formatBdt, formatDhakaDate, formatDhakaDateTime } from '@/lib/format';
import { formatBangladeshPhoneForDisplay } from '@/lib/phone';
import { PICKUP_TIME_SLOT_LABELS, requestStatusLabel } from '@/lib/requests';
import { useApiResource } from '@/lib/use-api-resource';

type ReviewAction =
  | 'approve'
  | 'reject'
  | 'reassign'
  | 'cancel'
  | 'weight-override'
  | 'revoke-override'
  | 'delete'
  | null;

export function AdminRequestDetail({ requestId }: { requestId: string }) {
  const router = useRouter();
  const resource = useApiResource(
    (signal) => getAdminCollectionRequest(requestId, signal),
    `admin-request:${requestId}`,
  );
  const operatorsResource = useApiResource(
    (signal) => listOperators({ isActive: true, limit: 100, sort: 'createdAt', order: 'desc' }, signal),
    'admin-request-operator-options',
  );

  const [action, setAction] = useState<ReviewAction>(null);
  const [operatorId, setOperatorId] = useState('');
  const [reason, setReason] = useState('');
  const [isPending, setIsPending] = useState(false);

  const request = resource.data?.request;
  const operators = operatorsResource.data?.operators ?? [];

  function openAction(next: Exclude<ReviewAction, null>): void {
    setOperatorId(request?.operator?.id ?? '');
    setReason('');
    setAction(next);
  }

  async function runAction(): Promise<void> {
    if (!request || action === null) {
      return;
    }

    setIsPending(true);
    try {
      if (action === 'approve') {
        const { request: updated } = await approveAdminRequest(request.id, operatorId);
        resource.setData({ request: updated });
        toast.success('Request approved and assigned');
      } else if (action === 'reject') {
        const { request: updated } = await rejectAdminRequest(request.id, reason.trim());
        resource.setData({ request: updated });
        toast.success('Request rejected');
      } else if (action === 'reassign') {
        const { request: updated } = await reassignAdminRequest(request.id, operatorId);
        resource.setData({ request: updated });
        toast.success('Request reassigned');
      } else if (action === 'cancel') {
        const { request: updated } = await cancelAdminRequest(request.id, reason.trim());
        resource.setData({ request: updated });
        toast.success('Request cancelled');
      } else if (action === 'weight-override') {
        const { request: updated } = await approveWeightOverride(request.id, reason.trim());
        resource.setData({ request: updated });
        toast.success('Weight override approved');
      } else if (action === 'revoke-override') {
        const { request: updated } = await revokeWeightOverride(request.id);
        resource.setData({ request: updated });
        toast.success('Weight override revoked');
      } else {
        await deleteAdminRequest(request.id);
        toast.success('Request deleted');
        router.push('/admin/requests');
        return;
      }
      setAction(null);
    } catch (cause) {
      toast.error(
        cause instanceof ApiError ? cause.message : 'The action could not be completed.',
      );
    } finally {
      setIsPending(false);
    }
  }

  if (resource.isLoading && !request) {
    return <DashboardLoading label="Loading the collection request…" rows={4} />;
  }

  if (resource.error) {
    return <DashboardError message={resource.error} onRetry={resource.reload} />;
  }

  if (!request) {
    return <DashboardError message="This request could not be found." />;
  }

  const canApprove = request.status === 'REQUESTED';
  const canReject = request.status === 'REQUESTED' || request.status === 'APPROVED';
  const canReassign =
    (request.status === 'APPROVED' || request.status === 'SCHEDULED') &&
    request.collectedAt === null;
  const canCancel =
    ['REQUESTED', 'APPROVED', 'SCHEDULED'].includes(request.status) &&
    request.collectedAt === null;
  const canWeightOverride = canReassign && request.weightOverride === null;
  const canRevokeOverride = canReassign && request.weightOverride !== null;
  const hasHistory =
    request.collectedAt !== null ||
    request.paymentStatus !== 'UNPAID' ||
    ['COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED'].includes(request.status);
  const canDelete = !hasHistory;

  const timeline =
    request.statusHistory.length > 0
      ? request.statusHistory
      : [{ status: request.status, changedAt: request.createdAt, note: null }];

  return (
    <div>
      <Link
        href="/admin/requests"
        className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to request queue
      </Link>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-eyebrow font-semibold uppercase text-primary">Request review</p>
          <h2 className="mt-1 truncate text-h2">
            {request.requestNumber ?? request.id.slice(-8).toUpperCase()}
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
          {canApprove ? (
            <Button type="button" onClick={() => openAction('approve')}>
              <CheckCircle2 aria-hidden="true" />
              Approve & assign
            </Button>
          ) : null}
          {canReject ? (
            <Button
              type="button"
              variant="outline"
              className="text-destructive hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
              onClick={() => openAction('reject')}
            >
              <XCircle aria-hidden="true" />
              Reject
            </Button>
          ) : null}
          {canReassign ? (
            <Button type="button" variant="secondary" onClick={() => openAction('reassign')}>
              <RefreshCw aria-hidden="true" />
              Reassign
            </Button>
          ) : null}
          {canWeightOverride ? (
            <Button type="button" variant="outline" onClick={() => openAction('weight-override')}>
              <Scale aria-hidden="true" />
              Weight override
            </Button>
          ) : null}
          {canCancel ? (
            <Button
              type="button"
              variant="outline"
              className="text-destructive hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
              onClick={() => openAction('cancel')}
            >
              <XCircle aria-hidden="true" />
              Cancel request
            </Button>
          ) : null}
        </div>
      </div>

      {request.rejectionReason ? (
        <div className="mt-5 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm">
          <p className="font-medium text-destructive">
            Rejected {request.rejectedAt ? formatDhakaDateTime(request.rejectedAt) : ''}
          </p>
          <p className="mt-0.5 break-words text-muted-foreground">{request.rejectionReason}</p>
        </div>
      ) : null}

      <div className="mt-6 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="grid gap-5">
          <Panel
            title="Materials"
            description={`${request.items.length} item${request.items.length === 1 ? '' : 's'} · ${request.estimatedTotalWeightKg} kg estimated. Names and rates are immutable snapshots taken at submission.`}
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

          {request.recyclingSummary ? (
            <Panel
              title="Recycling summary"
              description="Verified recyclable and non-recyclable weight breakdown."
            >
              <dl className="grid gap-3 sm:grid-cols-2">
                <DetailRow label="Recyclable weight">
                  {request.recyclingSummary.recyclableWeightKg} kg
                </DetailRow>
                <DetailRow label="Non-recyclable weight">
                  {request.recyclingSummary.nonRecyclableWeightKg} kg
                </DetailRow>
                <DetailRow label="Recycling center">
                  {request.recyclingCenter
                    ? `${request.recyclingCenter.name} (${request.recyclingCenter.code})`
                    : 'Assigned per item'}
                </DetailRow>
                {request.recyclingSummary.totalCount !== undefined ? (
                  <DetailRow label="Items processed">
                    {request.recyclingSummary.processedCount ?? 0} of{' '}
                    {request.recyclingSummary.totalCount}
                  </DetailRow>
                ) : null}
              </dl>
            </Panel>
          ) : null}

          <Panel
            title="Pickup and customer"
            description="Customer identity is the snapshot stored with the request."
          >
            <dl className="grid gap-3 sm:grid-cols-2">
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
              <DetailRow label="Customer">
                {request.customer?.name ?? 'Unknown'}
                {request.customer?.email ? ` · ${request.customer.email}` : ''}
              </DetailRow>
              <DetailRow label="Customer phone">
                {formatBangladeshPhoneForDisplay(request.customer?.phone ?? request.contactPhone) ||
                  'Not provided'}
              </DetailRow>
              {request.instructions ? (
                <DetailRow label="Instructions">{request.instructions}</DetailRow>
              ) : null}
            </dl>
          </Panel>

          <Panel
            title="Assignment"
            description="Only active operators can be assigned. Reassignment is limited to before collection begins."
          >
            {request.operator ? (
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="grid size-10 place-items-center rounded-full bg-secondary text-secondary-foreground">
                    <UserRound className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-medium">
                      {operatorDisplayLabel(request.operator)}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {request.operator.email ?? 'No email on file'} ·{' '}
                      {request.operator.phone ?? 'No phone on file'} ·{' '}
                      {request.operator.isActive ? 'Active' : 'Inactive'}
                    </p>
                    {request.operatorAssignedAt ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Assigned {formatDhakaDateTime(request.operatorAssignedAt)}
                      </p>
                    ) : null}
                  </div>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link href="/admin/operators">Manage operators</Link>
                </Button>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No operator assigned yet. Approve the request to assign one.
              </p>
            )}
          </Panel>
        </div>

        <aside className="grid gap-5">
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
                    <p className="mt-1 text-xs break-words text-muted-foreground">{event.note}</p>
                  ) : null}
                </li>
              ))}
            </ol>
          </Panel>

          {request.weightOverride ? (
            <Panel
              title="Weight override"
              description="Approved by an administrator before collection; the operator capture keeps this reason in the status history."
            >
              <p className="text-sm break-words">{request.weightOverride.reason}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Approved {formatDhakaDateTime(request.weightOverride.approvedAt)}
              </p>
              {canRevokeOverride ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => openAction('revoke-override')}
                >
                  Revoke override
                </Button>
              ) : null}
            </Panel>
          ) : null}

          <Panel
            title="Data safety"
            description="Requests with collection or payment history are kept for audit and cannot be deleted."
          >
            <div className="grid gap-2">
              <Button
                type="button"
                variant="outline"
                className="justify-start text-destructive hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
                onClick={() => openAction('delete')}
                disabled={!canDelete}
              >
                <Trash2 aria-hidden="true" />
                Delete request
              </Button>
              {!canDelete ? (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  This request already has collection or payment history, so it is preserved.
                </p>
              ) : (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Only requests with no collection or payment history can be deleted.
                </p>
              )}
            </div>
          </Panel>
        </aside>
      </div>

      <Dialog
        open={action === 'approve' || action === 'reassign'}
        onOpenChange={(open) => {
          if (!open) {
            setAction(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {action === 'approve' ? 'Approve and assign' : 'Reassign operator'}
            </DialogTitle>
            <DialogDescription>
              Choose an active operator. Inactive operators are rejected by the server.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <label htmlFor="assign-operator" className="text-sm font-medium">
              Operator
            </label>
            <Select
              id="assign-operator"
              value={operatorId}
              onChange={(event) => setOperatorId(event.target.value)}
            >
              <option value="">Select an operator</option>
              {operators.map((operator) => (
                <option key={operator.id} value={operator.id}>
                  {operatorDisplayLabel(operator)}
                  {operator.name && operator.email ? ` · ${operator.email}` : ''}
                </option>
              ))}
            </Select>
            {operators.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No active operators yet. Create one under Operators first.
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setAction(null)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void runAction()}
              disabled={isPending || operatorId === ''}
              aria-busy={isPending}
            >
              {isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : null}
              {isPending
                ? 'Saving…'
                : action === 'approve'
                  ? 'Approve & assign'
                  : 'Reassign'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={action === 'reject'}
        onOpenChange={(open) => {
          if (!open) {
            setAction(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject this request?</DialogTitle>
            <DialogDescription>
              The customer (and the assigned operator, if any) receives a notification with this
              reason. This cannot be undone from the request screen.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <label htmlFor="reject-reason" className="text-sm font-medium">
              Rejection reason
            </label>
            <Textarea
              id="reject-reason"
              rows={3}
              maxLength={500}
              required
              placeholder="Explain why this pickup cannot be accepted."
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setAction(null)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void runAction()}
              disabled={isPending || reason.trim().length < 3}
              aria-busy={isPending}
            >
              {isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : null}
              {isPending ? 'Rejecting…' : 'Reject request'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={action === 'cancel'}
        onOpenChange={(open) => {
          if (!open) {
            setAction(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel this request?</DialogTitle>
            <DialogDescription>
              Cancelling is only possible before collection. The customer (and the assigned
              operator, if any) receives a notification. This cannot be undone from the request
              screen.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <label htmlFor="cancel-reason" className="text-sm font-medium">
              Cancellation reason (optional)
            </label>
            <Textarea
              id="cancel-reason"
              rows={3}
              maxLength={500}
              placeholder="Why is this pickup being cancelled?"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setAction(null)}
              disabled={isPending}
            >
              Keep request
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void runAction()}
              disabled={isPending}
              aria-busy={isPending}
            >
              {isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : null}
              {isPending ? 'Cancelling…' : 'Cancel request'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={action === 'weight-override'}
        onOpenChange={(open) => {
          if (!open) {
            setAction(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve a weight override?</DialogTitle>
            <DialogDescription>
              The operator capture is blocked when the actual weight is far above the customer&apos;s
              estimate. Approving lets this request be collected and billed at the recorded
              weights; the reason is kept in the status history for audit.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <label htmlFor="weight-override-reason" className="text-sm font-medium">
              Reason
            </label>
            <Textarea
              id="weight-override-reason"
              rows={3}
              maxLength={500}
              required
              placeholder="Why is the actual weight legitimately above the estimate? (e.g. customer underestimated a bulky item)"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setAction(null)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void runAction()}
              disabled={isPending || reason.trim().length < 10}
              aria-busy={isPending}
            >
              {isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : null}
              {isPending ? 'Saving…' : 'Approve override'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={action === 'revoke-override'}
        onOpenChange={(open) => {
          if (!open) {
            setAction(null);
          }
        }}
        title="Revoke the weight override?"
        description="The operator will be blocked again if the recorded weight exceeds the guardrail."
        confirmLabel="Revoke override"
        onConfirm={() => void runAction()}
        isPending={isPending}
      >
        <p className="text-xs text-muted-foreground">
          Revoking is recorded in the request status history.
        </p>
      </ConfirmDialog>

      <ConfirmDialog
        open={action === 'delete'}
        onOpenChange={(open) => {
          if (!open) {
            setAction(null);
          }
        }}
        title="Delete this request?"
        description="This permanently removes a request that has no collection or payment history. The server refuses to delete anything with history."
        confirmLabel="Delete request"
        onConfirm={() => void runAction()}
        isPending={isPending}
      >
        <div className="flex items-start gap-2 rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-xs text-muted-foreground">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
          Requests with collection or payment records always return 409 and stay intact.
        </div>
      </ConfirmDialog>
    </div>
  );
}

