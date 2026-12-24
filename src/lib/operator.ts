import { API_ROUTES, apiFetch } from './api-client';
import type { ApiCollectionRequest, PaginationMeta, RequestStatus } from './requests';

/**
 * OPERATOR API surface for Phase 10. The server scopes every call to the
 * authenticated operator's assignment; this module only centralizes paths and
 * response types. ADMIN may read the same endpoints, but only the assigned
 * OPERATOR can schedule or capture a collection.
 */

export interface OperatorRequestCustomer {
  profileId: string | null;
  name: string | null;
  email: string | null;
  phone: string | null;
}

export interface OperatorCollectionRequest extends ApiCollectionRequest {
  customer: OperatorRequestCustomer | null;
  operatorId: string | null;
  approvedAt: string | null;
  operatorAssignedAt: string | null;
  canSchedule: boolean;
  canCollect: boolean;
  canProcessRecycling: boolean;
  canComplete: boolean;
}

export interface OperatorSummary {
  totalAssigned: number;
  approved: number;
  scheduled: number;
  collected: number;
  awaitingPayment: number;
  completed: number;
  activeRequests: number;
  finalValue: number;
  awaitingPaymentValue: number;
  estimatedValue: number;
}

export interface OperatorRequestListParams {
  page?: number;
  limit?: number;
  status?: RequestStatus | '';
  q?: string;
  serviceAreaId?: string;
  sort?: 'createdAt' | 'updatedAt' | 'scheduledAt' | 'preferredDate';
  order?: 'asc' | 'desc';
}

type QueryValue = string | number | undefined;

function withQuery(path: string, params: Record<string, QueryValue>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      search.set(key, String(value));
    }
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

function signalInit(signal?: AbortSignal): RequestInit {
  return signal ? { signal } : {};
}

export function getOperatorSummary(
  signal?: AbortSignal,
): Promise<{ summary: OperatorSummary }> {
  return apiFetch(`${API_ROUTES.operatorCollectionRequests}/summary`, signalInit(signal));
}

export function listOperatorRequests(
  params: OperatorRequestListParams = {},
  signal?: AbortSignal,
): Promise<{ requests: OperatorCollectionRequest[]; pagination: PaginationMeta }> {
  return apiFetch(
    withQuery(API_ROUTES.operatorCollectionRequests, {
      page: params.page,
      limit: params.limit,
      status: params.status,
      q: params.q,
      serviceAreaId: params.serviceAreaId,
      sort: params.sort,
      order: params.order,
    }),
    signalInit(signal),
  );
}

export function getOperatorRequest(
  requestId: string,
  signal?: AbortSignal,
): Promise<{ request: OperatorCollectionRequest }> {
  return apiFetch(
    `${API_ROUTES.operatorCollectionRequests}/${encodeURIComponent(requestId)}`,
    signalInit(signal),
  );
}

export interface ScheduleRequestInput {
  /** Asia/Dhaka calendar date, `YYYY-MM-DD`. */
  scheduledDate: string;
  /** Asia/Dhaka wall-clock time, `HH:mm`. */
  scheduledTime: string;
}

export function scheduleOperatorRequest(
  requestId: string,
  input: ScheduleRequestInput,
): Promise<{ request: OperatorCollectionRequest }> {
  return apiFetch(
    `${API_ROUTES.operatorCollectionRequests}/${encodeURIComponent(requestId)}/schedule`,
    { method: 'POST', body: JSON.stringify(input) },
  );
}

export interface CollectionCaptureItem {
  categoryId: string;
  actualWeightKg: number;
}

export interface CollectionCaptureInput {
  items: CollectionCaptureItem[];
  proofImage?: string;
  proofImagePublicId?: string;
  collectionNotes?: string;
  collectedAt?: string;
}

export function collectOperatorRequest(
  requestId: string,
  input: CollectionCaptureInput,
): Promise<{ request: OperatorCollectionRequest }> {
  return apiFetch(
    `${API_ROUTES.operatorCollectionRequests}/${encodeURIComponent(requestId)}/collect`,
    { method: 'POST', body: JSON.stringify(input) },
  );
}

/** Confirms the server-calculated final amount for a COLLECTED request. */
export function confirmOperatorFinalAmount(
  requestId: string,
): Promise<{ request: OperatorCollectionRequest }> {
  return apiFetch(
    `${API_ROUTES.operatorCollectionRequests}/${encodeURIComponent(requestId)}/confirm-final-amount`,
    { method: 'POST', body: JSON.stringify({}) },
  );
}

export interface RecyclingItemInput {
  categoryId: string;
  actualWeightKg?: number;
  recyclableWeightKg: number;
  nonRecyclableWeightKg: number;
  recyclingCenterId?: string;
  processingNotes?: string;
  processingStatus: 'PENDING' | 'PROCESSED';
}

export interface UpdateRecyclingInput {
  recyclingCenterId?: string;
  items: RecyclingItemInput[];
}

export function updateOperatorRecycling(
  requestId: string,
  input: UpdateRecyclingInput,
): Promise<{ request: OperatorCollectionRequest }> {
  return apiFetch(
    `${API_ROUTES.operatorCollectionRequests}/${encodeURIComponent(requestId)}/recycling`,
    { method: 'PATCH', body: JSON.stringify(input) },
  );
}

export function completeOperatorRequest(
  requestId: string,
): Promise<{ request: OperatorCollectionRequest }> {
  return apiFetch(
    `${API_ROUTES.operatorCollectionRequests}/${encodeURIComponent(requestId)}/complete`,
    { method: 'POST', body: JSON.stringify({}) },
  );
}
