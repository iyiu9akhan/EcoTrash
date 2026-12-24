import { API_ROUTES, apiFetch } from './api-client';

export const REQUEST_STATUSES = [
  'REQUESTED',
  'APPROVED',
  'REJECTED',
  'SCHEDULED',
  'COLLECTED',
  'AWAITING_PAYMENT',
  'PAID',
  'COMPLETED',
  'CANCELLED',
] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const PAYMENT_STATUSES = ['UNPAID', 'PENDING', 'PAID', 'FAILED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PICKUP_TIME_SLOTS = ['09:00-12:00', '12:00-15:00', '15:00-18:00'] as const;
export type PickupTimeSlot = (typeof PICKUP_TIME_SLOTS)[number];

export const PICKUP_TIME_SLOT_LABELS: Record<PickupTimeSlot, string> = {
  '09:00-12:00': 'Morning · 9:00 am – 12:00 pm',
  '12:00-15:00': 'Afternoon · 12:00 pm – 3:00 pm',
  '15:00-18:00': 'Evening · 3:00 pm – 6:00 pm',
};

/** Cancellation is only possible before collection starts. */
export const CANCELLABLE_REQUEST_STATUSES = ['REQUESTED', 'APPROVED', 'SCHEDULED'] as const;

export function isRequestCancellable(status: RequestStatus): boolean {
  return (CANCELLABLE_REQUEST_STATUSES as readonly RequestStatus[]).includes(status);
}

export function requestStatusLabel(status: RequestStatus): string {
  return status
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function paymentStatusLabel(status: PaymentStatus): string {
  return status.charAt(0) + status.slice(1).toLowerCase();
}

export interface RequestStatusEvent {
  status: RequestStatus;
  changedAt: string;
  note: string | null;
}

export interface ApiRequestItem {
  categoryId: string;
  categoryName: string;
  unitPriceAtRequest: number;
  estimatedWeightKg: number;
  estimatedLineTotal: number;
  actualWeightKg: number | null;
  description: string | null;
  wasteImage: string | null;
  recyclableWeightKg: number | null;
  nonRecyclableWeightKg: number | null;
  recyclingCenterId: string | null;
  processingNotes: string | null;
  processingStatus: 'PENDING' | 'PROCESSED';
}

export interface ApiCollectionRequest {
  id: string;
  requestNumber: string | null;
  status: RequestStatus;
  paymentStatus: PaymentStatus;
  serviceAreaId: string;
  serviceArea: { name: string; code: string } | null;
  pickupAddress: string;
  contactPhone: string | null;
  preferredDate: string | null;
  preferredTimeSlot: PickupTimeSlot | null;
  instructions: string | null;
  items: ApiRequestItem[];
  estimatedTotalWeightKg: number;
  estimatedTotal: number;
  finalAmount: number | null;
  currency: string;
  scheduledAt: string | null;
  operator:
    | { id: string; name?: string | null; email?: string | null; phone?: string | null }
    | null;
  collectedAt: string | null;
  proofImage: string | null;
  collectionNotes: string | null;
  recyclingCenterId: string | null;
  recyclingCenter: { name: string; code: string } | null;
  recyclingSummary: {
    recyclableWeightKg: number;
    nonRecyclableWeightKg: number;
    recyclingCenterId: string | null;
    processedCount?: number;
    totalCount?: number;
  } | null;
  statusHistory: RequestStatusEvent[];
  cancelledAt: string | null;
  cancellationReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApiPaymentRequestRef {
  id: string;
  requestNumber: string | null;
  status: string;
}

export interface ApiPayment {
  id: string;
  collectionRequestId: string;
  request: ApiPaymentRequestRef | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  provider: string | null;
  providerPaymentId: string | null;
  transactionId: string | null;
  validatedAt: string | null;
  failureReason: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApiCustomerSummary {
  totalRequests: number;
  openRequests: number;
  pendingRequests: number;
  scheduledRequests: number;
  completedRequests: number;
  cancelledRequests: number;
  estimatedValue: number;
  finalValue: number;
  totalWasteCollectedKg: number;
  paidAmount: number;
  paymentCount: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface CreateCollectionRequestItem {
  categoryId: string;
  estimatedWeightKg: number;
  description?: string;
  wasteImage?: string;
  wasteImagePublicId?: string;
}

export interface CreateCollectionRequestInput {
  items: CreateCollectionRequestItem[];
  serviceAreaId: string;
  pickupAddress: string;
  contactPhone?: string;
  preferredDate: string;
  preferredTimeSlot: PickupTimeSlot;
  instructions?: string;
}

interface ListParams {
  page?: number;
  limit?: number;
  status?: string;
  q?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

function withQuery(path: string, params: ListParams): string {
  const search = new URLSearchParams();
  if (params.page !== undefined) {
    search.set('page', String(params.page));
  }
  if (params.limit !== undefined) {
    search.set('limit', String(params.limit));
  }
  for (const key of ['status', 'q', 'sort', 'order'] as const) {
    const value = params[key];
    if (value !== undefined && value !== '') {
      search.set(key, String(value));
    }
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

export function getCustomerSummary(signal?: AbortSignal): Promise<{ summary: ApiCustomerSummary }> {
  return apiFetch<{ summary: ApiCustomerSummary }>(
    `${API_ROUTES.collectionRequests}/summary`,
    signal ? { signal } : {},
  );
}

export function listCollectionRequests(
  params: ListParams = {},
  signal?: AbortSignal,
): Promise<{ requests: ApiCollectionRequest[]; pagination: PaginationMeta }> {
  return apiFetch(`${withQuery(API_ROUTES.collectionRequests, params)}`, signal ? { signal } : {});
}

export function getCollectionRequest(
  requestId: string,
  signal?: AbortSignal,
): Promise<{ request: ApiCollectionRequest }> {
  return apiFetch(`${API_ROUTES.collectionRequests}/${encodeURIComponent(requestId)}`,
    signal ? { signal } : {},
  );
}

export function createCollectionRequest(
  input: CreateCollectionRequestInput,
): Promise<{ request: ApiCollectionRequest }> {
  return apiFetch(API_ROUTES.collectionRequests, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function cancelCollectionRequest(
  requestId: string,
  reason?: string,
): Promise<{ request: ApiCollectionRequest }> {
  return apiFetch(
    `${API_ROUTES.collectionRequests}/${encodeURIComponent(requestId)}/cancel`,
    {
      method: 'POST',
      body: JSON.stringify(reason ? { reason } : {}),
    },
  );
}

export function listPayments(
  params: ListParams = {},
  signal?: AbortSignal,
): Promise<{ payments: ApiPayment[]; pagination: PaginationMeta }> {
  return apiFetch(withQuery(API_ROUTES.payments, params), signal ? { signal } : {});
}

export function getPayment(
  paymentId: string,
  signal?: AbortSignal,
): Promise<{ payment: ApiPayment }> {
  return apiFetch(`${API_ROUTES.payments}/${encodeURIComponent(paymentId)}`,
    signal ? { signal } : {},
  );
}

export function createSslcommerzSession(collectionRequestId: string): Promise<{
  payment: ApiPayment;
  gatewayUrl: string;
  transactionId: string;
}> {
  return apiFetch(API_ROUTES.paymentSslcommerzSession, {
    method: 'POST',
    body: JSON.stringify({ collectionRequestId }),
  });
}
