import { API_ROUTES } from './api-client';
import { env } from './env';

/**
 * Public catalogue reads. These endpoints are unauthenticated, so they do not
 * use the bearer-token flow in api-client.ts - but they do reuse its
 * API_ROUTES contract.
 */
export interface ApiWasteCategory {
  id: string;
  name: string;
  description: string | null;
  acceptedExamples: string | null;
  image: string;
  imagePublicId?: string | null;
  pricePerKg: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiServiceArea {
  id: string;
  name: string;
  code: string;
  city: string | null;
  description: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiRecyclingCenter {
  id: string;
  name: string;
  code: string;
  serviceAreaId: string;
  address: string;
  contactPhone?: string | null;
  contactEmail?: string | null;
  capacityKgPerDay?: number | null;
  acceptedCategoryIds: string[];
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface CategoryListPayload {
  categories: ApiWasteCategory[];
}

interface ServiceAreaListPayload {
  serviceAreas: ApiServiceArea[];
}

interface RecyclingCenterListPayload {
  recyclingCenters: ApiRecyclingCenter[];
}

export class CatalogError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'CatalogError';
    this.status = status;
  }
}

async function fetchPublic<T>(path: string, signal?: AbortSignal): Promise<T> {
  const init: RequestInit = {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  };
  if (signal) {
    init.signal = signal;
  }

  const response = await fetch(`${env.API_URL}${path}`, init);
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const payload = body as { error?: { message?: unknown } } | null;
    const message =
      typeof payload?.error?.message === 'string'
        ? payload.error.message
        : `EcoTrash API request failed with status ${response.status}`;
    throw new CatalogError(response.status, message);
  }

  return body as T;
}

export async function getActiveCategories(signal?: AbortSignal): Promise<ApiWasteCategory[]> {
  const payload = await fetchPublic<CategoryListPayload>(API_ROUTES.activeCategories, signal);
  return Array.isArray(payload?.categories) ? payload.categories : [];
}

export async function getActiveServiceAreas(signal?: AbortSignal): Promise<ApiServiceArea[]> {
  const payload = await fetchPublic<ServiceAreaListPayload>(API_ROUTES.activeServiceAreas, signal);
  return Array.isArray(payload?.serviceAreas) ? payload.serviceAreas : [];
}

export async function getActiveRecyclingCenters(
  signal?: AbortSignal,
): Promise<ApiRecyclingCenter[]> {
  const payload = await fetchPublic<RecyclingCenterListPayload>(
    API_ROUTES.activeRecyclingCenters,
    signal,
  );
  return Array.isArray(payload?.recyclingCenters) ? payload.recyclingCenters : [];
}
