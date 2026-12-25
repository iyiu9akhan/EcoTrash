import {
  API_ROUTES,
  apiFetch,
  type ApiUser,
  type CreateOperatorInput,
} from './api-client';
import type { ApiRecyclingCenter, ApiServiceArea, ApiWasteCategory } from './catalog';
import type {
  ApiCollectionRequest,
  PaginationMeta,
  RequestStatus,
} from './requests';

/**
 * ADMIN-only API surface for Phase 09. Every call is authorized again on the
 * server; this module only centralizes the paths and response types.
 */

export interface AdminRequestCustomer {
  profileId: string;
  authUserId: string;
  name: string | null;
  email: string | null;
  phone: string | null;
}

export interface AdminRequestOperator {
  id: string;
  name?: string | null;
  email?: string | null;
  phone: string | null;
  serviceAreaId: string | null;
  recyclingCenterId: string | null;
  isActive: boolean;
}

export interface AdminWeightOverride {
  approvedBy: string;
  approvedAt: string;
  reason: string;
}

export interface AdminCollectionRequest extends ApiCollectionRequest {
  customer: AdminRequestCustomer | null;
  operator: AdminRequestOperator | null;
  approvedAt: string | null;
  rejectedAt: string | null;
  rejectionReason: string | null;
  operatorAssignedAt: string | null;
  weightOverride: AdminWeightOverride | null;
}

export interface AdminOverviewSummary {
  requests: {
    total: number;
    byStatus: Record<RequestStatus, number>;
    pendingReview: number;
    scheduled: number;
    completed: number;
  };
  customers: { total: number };
  operators: { active: number; total: number };
  categories: { active: number; total: number };
  serviceAreas: { active: number; total: number };
  recyclingCenters: { active: number; total: number };
  waste: { collectedKg: number; recycledKg: number };
  revenue: { total: number };
}

export interface ListParams {
  page?: number;
  limit?: number;
  q?: string;
  isActive?: boolean;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface AdminRequestListParams extends ListParams {
  status?: string;
  paymentStatus?: string;
  serviceAreaId?: string;
  operatorId?: string;
}

type QueryValue = string | number | boolean | undefined;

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

// ---------------------------------------------------------------- overview

export function getAdminOverview(
  signal?: AbortSignal,
): Promise<{ summary: AdminOverviewSummary }> {
  return apiFetch(API_ROUTES.adminOverview, signalInit(signal));
}

// ------------------------------------------------------- collection requests

export function listAdminCollectionRequests(
  params: AdminRequestListParams = {},
  signal?: AbortSignal,
): Promise<{ requests: AdminCollectionRequest[]; pagination: PaginationMeta }> {
  return apiFetch(
    withQuery(API_ROUTES.adminCollectionRequests, {
      page: params.page,
      limit: params.limit,
      q: params.q,
      status: params.status,
      paymentStatus: params.paymentStatus,
      serviceAreaId: params.serviceAreaId,
      operatorId: params.operatorId,
      sort: params.sort,
      order: params.order,
    }),
    signalInit(signal),
  );
}

export function getAdminCollectionRequest(
  requestId: string,
  signal?: AbortSignal,
): Promise<{ request: AdminCollectionRequest }> {
  return apiFetch(
    `${API_ROUTES.adminCollectionRequests}/${encodeURIComponent(requestId)}`,
    signalInit(signal),
  );
}

export function approveAdminRequest(
  requestId: string,
  operatorId: string,
): Promise<{ request: AdminCollectionRequest }> {
  return apiFetch(
    `${API_ROUTES.adminCollectionRequests}/${encodeURIComponent(requestId)}/approve`,
    { method: 'POST', body: JSON.stringify({ operatorId }) },
  );
}

export function rejectAdminRequest(
  requestId: string,
  reason: string,
): Promise<{ request: AdminCollectionRequest }> {
  return apiFetch(
    `${API_ROUTES.adminCollectionRequests}/${encodeURIComponent(requestId)}/reject`,
    { method: 'POST', body: JSON.stringify({ reason }) },
  );
}

export function reassignAdminRequest(
  requestId: string,
  operatorId: string,
): Promise<{ request: AdminCollectionRequest }> {
  return apiFetch(
    `${API_ROUTES.adminCollectionRequests}/${encodeURIComponent(requestId)}/reassign`,
    { method: 'POST', body: JSON.stringify({ operatorId }) },
  );
}

export function deleteAdminRequest(requestId: string): Promise<void> {
  return apiFetch(
    `${API_ROUTES.adminCollectionRequests}/${encodeURIComponent(requestId)}`,
    { method: 'DELETE' },
  );
}

/** Admin cancel before collection (backend rejects once collection starts). */
export function cancelAdminRequest(
  requestId: string,
  reason?: string,
): Promise<{ request: AdminCollectionRequest }> {
  return apiFetch(
    `${API_ROUTES.adminCollectionRequests}/${encodeURIComponent(requestId)}/cancel`,
    { method: 'POST', body: JSON.stringify(reason?.trim() ? { reason: reason.trim() } : {}) },
  );
}

/**
 * Approves the weight guardrail for a request awaiting collection. The reason
 * is stored in the request's status history and shown on the operator capture.
 */
export function approveWeightOverride(
  requestId: string,
  reason: string,
): Promise<{ request: AdminCollectionRequest }> {
  return apiFetch(
    `${API_ROUTES.adminCollectionRequests}/${encodeURIComponent(requestId)}/weight-override`,
    { method: 'POST', body: JSON.stringify({ reason }) },
  );
}

export function revokeWeightOverride(
  requestId: string,
): Promise<{ request: AdminCollectionRequest }> {
  return apiFetch(
    `${API_ROUTES.adminCollectionRequests}/${encodeURIComponent(requestId)}/weight-override`,
    { method: 'DELETE' },
  );
}

// ----------------------------------------------------------------- operators

/** Display label for an operator from its Better Auth identity, with fallbacks. */
export function operatorDisplayLabel(operator: {
  id: string;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
}): string {
  return (
    operator.name ??
    operator.email ??
    operator.phone ??
    `Operator #${operator.id.slice(-6).toUpperCase()}`
  );
}

export function listOperators(
  params: Omit<ListParams, 'q'> & {
    q?: string;
    serviceAreaId?: string;
    recyclingCenterId?: string;
  } = {},
  signal?: AbortSignal,
): Promise<{ operators: ApiUser[]; pagination: PaginationMeta }> {
  return apiFetch(
    withQuery(API_ROUTES.operators, {
      page: params.page,
      limit: params.limit,
      q: params.q,
      isActive: params.isActive,
      serviceAreaId: params.serviceAreaId,
      recyclingCenterId: params.recyclingCenterId,
      sort: params.sort,
      order: params.order,
    }),
    signalInit(signal),
  );
}

export interface OperatorStatistics {
  assignedRequests: number;
  completedRequests: number;
  collectedWeightKg: number;
  recyclableWeightKg: number;
  nonRecyclableWeightKg: number;
}

export interface OperatorAssignedRequest {
  id: string;
  requestNumber: string | null;
  status: RequestStatus;
  paymentStatus: string;
  createdAt: string;
  scheduledAt: string | null;
  collectedAt: string | null;
  estimatedTotal: number;
  finalAmount: number | null;
}

export function getOperator(
  operatorId: string,
  signal?: AbortSignal,
): Promise<{
  user: ApiUser;
  statistics?: OperatorStatistics;
  assignedRequests?: OperatorAssignedRequest[];
}> {
  return apiFetch(`${API_ROUTES.operators}/${encodeURIComponent(operatorId)}`, signalInit(signal));
}

export function createOperatorAccount(input: CreateOperatorInput): Promise<{ user: ApiUser }> {
  return apiFetch(API_ROUTES.operators, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export interface UpdateOperatorInput {
  name?: string;
  phone?: string | null;
  serviceAreaId?: string | null;
  recyclingCenterId?: string | null;
  isActive?: boolean;
}

export function updateOperator(
  operatorId: string,
  input: UpdateOperatorInput,
): Promise<{ user: ApiUser }> {
  return apiFetch(`${API_ROUTES.operators}/${encodeURIComponent(operatorId)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function deactivateOperator(operatorId: string): Promise<{
  deleted?: boolean;
  deactivated?: boolean;
  user?: ApiUser;
  operatorId?: string;
}> {
  return apiFetch(`${API_ROUTES.operators}/${encodeURIComponent(operatorId)}`, {
    method: 'DELETE',
  });
}

// ---------------------------------------------------------------- categories

export interface CategoryInput {
  name: string;
  description?: string;
  acceptedExamples?: string;
  pricePerKg: number;
  isActive?: boolean;
  image?: string;
  imagePublicId?: string;
}

export function listCategories(
  params: ListParams = {},
  signal?: AbortSignal,
): Promise<{ categories: ApiWasteCategory[]; pagination: PaginationMeta }> {
  return apiFetch(
    withQuery(API_ROUTES.adminCategories, {
      page: params.page,
      limit: params.limit,
      q: params.q,
      isActive: params.isActive,
      sort: params.sort,
      order: params.order,
    }),
    signalInit(signal),
  );
}

export function getCategory(
  categoryId: string,
  signal?: AbortSignal,
): Promise<{ category: ApiWasteCategory }> {
  return apiFetch(
    `${API_ROUTES.adminCategories}/${encodeURIComponent(categoryId)}`,
    signalInit(signal),
  );
}

export function createCategory(input: CategoryInput): Promise<{ category: ApiWasteCategory }> {
  return apiFetch(API_ROUTES.adminCategories, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateCategory(
  categoryId: string,
  input: Partial<CategoryInput>,
): Promise<{ category: ApiWasteCategory }> {
  return apiFetch(`${API_ROUTES.adminCategories}/${encodeURIComponent(categoryId)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function deleteCategory(categoryId: string): Promise<void> {
  return apiFetch(`${API_ROUTES.adminCategories}/${encodeURIComponent(categoryId)}`, {
    method: 'DELETE',
  });
}

// ------------------------------------------------------------- service areas

export interface ServiceAreaInput {
  name: string;
  code: string;
  city: string;
  description?: string;
  isActive?: boolean;
}

export function listServiceAreas(
  params: ListParams = {},
  signal?: AbortSignal,
): Promise<{ serviceAreas: ApiServiceArea[]; pagination: PaginationMeta }> {
  return apiFetch(
    withQuery(API_ROUTES.adminServiceAreas, {
      page: params.page,
      limit: params.limit,
      q: params.q,
      isActive: params.isActive,
      sort: params.sort,
      order: params.order,
    }),
    signalInit(signal),
  );
}

export function getServiceArea(
  areaId: string,
  signal?: AbortSignal,
): Promise<{ serviceArea: ApiServiceArea }> {
  return apiFetch(
    `${API_ROUTES.adminServiceAreas}/${encodeURIComponent(areaId)}`,
    signalInit(signal),
  );
}

export function createServiceArea(
  input: ServiceAreaInput,
): Promise<{ serviceArea: ApiServiceArea }> {
  return apiFetch(API_ROUTES.adminServiceAreas, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateServiceArea(
  areaId: string,
  input: Partial<ServiceAreaInput>,
): Promise<{ serviceArea: ApiServiceArea }> {
  return apiFetch(`${API_ROUTES.adminServiceAreas}/${encodeURIComponent(areaId)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function deleteServiceArea(areaId: string): Promise<void> {
  return apiFetch(`${API_ROUTES.adminServiceAreas}/${encodeURIComponent(areaId)}`, {
    method: 'DELETE',
  });
}

// ---------------------------------------------------------- recycling centers

export interface RecyclingCenterInput {
  name: string;
  code: string;
  serviceAreaId: string;
  address: string;
  contactPhone?: string;
  contactEmail?: string;
  capacityKgPerDay?: number;
  acceptedCategoryIds: string[];
  isActive?: boolean;
}

/** Update accepts null to clear optional fields. */
export type RecyclingCenterUpdate = Partial<
  Omit<RecyclingCenterInput, 'contactPhone' | 'contactEmail' | 'capacityKgPerDay'>
> & {
  contactPhone?: string | null;
  contactEmail?: string | null;
  capacityKgPerDay?: number | null;
};

export function listRecyclingCenters(
  params: ListParams & { serviceAreaId?: string; categoryId?: string } = {},
  signal?: AbortSignal,
): Promise<{ recyclingCenters: ApiRecyclingCenter[]; pagination: PaginationMeta }> {
  return apiFetch(
    withQuery(API_ROUTES.adminRecyclingCenters, {
      page: params.page,
      limit: params.limit,
      q: params.q,
      isActive: params.isActive,
      serviceAreaId: params.serviceAreaId,
      categoryId: params.categoryId,
      sort: params.sort,
      order: params.order,
    }),
    signalInit(signal),
  );
}

export function getRecyclingCenter(
  centerId: string,
  signal?: AbortSignal,
): Promise<{ recyclingCenter: ApiRecyclingCenter }> {
  return apiFetch(
    `${API_ROUTES.adminRecyclingCenters}/${encodeURIComponent(centerId)}`,
    signalInit(signal),
  );
}

export function createRecyclingCenter(
  input: RecyclingCenterInput,
): Promise<{ recyclingCenter: ApiRecyclingCenter }> {
  return apiFetch(API_ROUTES.adminRecyclingCenters, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateRecyclingCenter(
  centerId: string,
  input: RecyclingCenterUpdate,
): Promise<{ recyclingCenter: ApiRecyclingCenter }> {
  return apiFetch(`${API_ROUTES.adminRecyclingCenters}/${encodeURIComponent(centerId)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function deleteRecyclingCenter(centerId: string): Promise<void> {
  return apiFetch(`${API_ROUTES.adminRecyclingCenters}/${encodeURIComponent(centerId)}`, {
    method: 'DELETE',
  });
}
