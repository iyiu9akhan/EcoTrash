import { Badge } from '@/components/ui/badge';
import {
  requestStatusLabel,
  type PaymentStatus,
  type RequestStatus,
} from '@/lib/requests';
import { cn } from '@/lib/utils';

type BadgeVariant =
  | 'default'
  | 'secondary'
  | 'outline'
  | 'muted'
  | 'success'
  | 'warning'
  | 'destructive';

const REQUEST_VARIANTS: Record<RequestStatus, BadgeVariant> = {
  REQUESTED: 'outline',
  APPROVED: 'secondary',
  REJECTED: 'destructive',
  SCHEDULED: 'warning',
  COLLECTED: 'warning',
  AWAITING_PAYMENT: 'warning',
  PAID: 'success',
  COMPLETED: 'success',
  CANCELLED: 'muted',
};

const PAYMENT_VARIANTS: Record<PaymentStatus, BadgeVariant> = {
  UNPAID: 'muted',
  PENDING: 'warning',
  PAID: 'success',
  FAILED: 'destructive',
};

const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  UNPAID: 'Unpaid',
  PENDING: 'Pending',
  PAID: 'Paid',
  FAILED: 'Failed',
};

export function RequestStatusBadge({
  status,
  className,
}: {
  status: RequestStatus;
  className?: string;
}) {
  return (
    <Badge variant={REQUEST_VARIANTS[status]} className={cn('whitespace-nowrap', className)}>
      {requestStatusLabel(status)}
    </Badge>
  );
}

export function PaymentStatusBadge({
  status,
  className,
}: {
  status: PaymentStatus;
  className?: string;
}) {
  return (
    <Badge variant={PAYMENT_VARIANTS[status]} className={cn('whitespace-nowrap', className)}>
      {PAYMENT_LABELS[status]}
    </Badge>
  );
}
