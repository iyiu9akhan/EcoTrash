import type { Role } from './api-client';

export interface NotificationLinkTarget {
  paymentId: string | null;
  collectionRequestId: string | null;
}

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

/**
 * Never build a link from a missing or malformed id: that is how paths like
 * `/admin/requests//api/...` appear in the address bar.
 */
function safeObjectId(value: string | null | undefined): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return OBJECT_ID_PATTERN.test(trimmed) ? trimmed : null;
}

/** Compact unread badge text: exact count up to 99, then `99+`. */
export function unreadBadgeLabel(count: number): string {
  if (!Number.isFinite(count) || count <= 0) {
    return '';
  }
  const whole = Math.trunc(count);
  return whole > 99 ? '99+' : String(whole);
}

/** Role-aware deep link for a notification, or null when it is informational. */
export function notificationHref(
  notification: NotificationLinkTarget,
  role: Role | null | undefined,
): string | null {
  const paymentId = safeObjectId(notification.paymentId);
  const requestId = safeObjectId(notification.collectionRequestId);

  if (paymentId && role === 'CUSTOMER') {
    return `/dashboard/payments/${paymentId}`;
  }

  if (requestId) {
    switch (role) {
      case 'ADMIN':
        return `/admin/requests/${requestId}`;
      case 'OPERATOR':
        return `/operator/requests/${requestId}`;
      case 'CUSTOMER':
        return `/dashboard/requests/${requestId}`;
      default:
        return null;
    }
  }

  return null;
}
