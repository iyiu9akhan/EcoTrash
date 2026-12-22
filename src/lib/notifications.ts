import { API_ROUTES, apiFetch } from './api-client';
import type { PaginationMeta } from './requests';

export { notificationHref } from './notification-links';

export interface ApiNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  readAt: string | null;
  collectionRequestId: string | null;
  paymentId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationListResponse {
  notifications: ApiNotification[];
  pagination: PaginationMeta;
  unreadCount: number;
}

export interface NotificationListParams {
  page?: number;
  limit?: number;
  isRead?: boolean;
  type?: string;
}

function withQuery(path: string, params: NotificationListParams): string {
  const search = new URLSearchParams();
  if (params.page !== undefined) {
    search.set('page', String(params.page));
  }
  if (params.limit !== undefined) {
    search.set('limit', String(params.limit));
  }
  if (params.isRead !== undefined) {
    search.set('isRead', String(params.isRead));
  }
  if (params.type !== undefined && params.type !== '') {
    search.set('type', params.type);
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

export function listNotifications(
  params: NotificationListParams = {},
  signal?: AbortSignal,
): Promise<NotificationListResponse> {
  return apiFetch(withQuery(API_ROUTES.notifications, params), signal ? { signal } : {});
}

export function markNotificationRead(
  notificationId: string,
): Promise<{ notification: ApiNotification }> {
  return apiFetch(
    `${API_ROUTES.notifications}/${encodeURIComponent(notificationId)}/read`,
    { method: 'PATCH' },
  );
}

export function markAllNotificationsRead(): Promise<{
  updated: number;
  unreadCount: number;
}> {
  return apiFetch(`${API_ROUTES.notifications}/read-all`, { method: 'PATCH' });
}

