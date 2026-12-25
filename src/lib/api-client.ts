import { env } from './env';
import { isRemoteReadOnlyPreview } from './remote-preview';

export type Role = 'ADMIN' | 'OPERATOR' | 'CUSTOMER';

/**
 * Shared path contract with EcoTrash-Server. Keep these strings in one place
 * so Phase 07 screens do not drift from the backend routes.
 */
export const API_ROUTES = {
  me: '/api/me',
  profile: '/api/profile',
  categories: '/api/categories',
  activeCategories: '/api/categories/active',
  adminCategories: '/api/admin/categories',
  serviceAreas: '/api/service-areas',
  activeServiceAreas: '/api/service-areas/active',
  adminServiceAreas: '/api/admin/service-areas',
  recyclingCenters: '/api/recycling-centers',
  activeRecyclingCenters: '/api/recycling-centers/active',
  adminRecyclingCenters: '/api/admin/recycling-centers',
  collectionRequests: '/api/collection-requests',
  operatorCollectionRequests: '/api/operator/collection-requests',
  payments: '/api/payments',
  paymentSslcommerzSession: '/api/payments/sslcommerz/session',
  operators: '/api/admin/operators',
  adminOverview: '/api/admin/overview',
  adminCollectionRequests: '/api/admin/collection-requests',
  analytics: '/api/analytics',
  uploadSignature: '/api/uploads/signature',
  uploadComplete: '/api/uploads/complete',
  assistantChat: '/api/v1/assistant/chat',
  notifications: '/api/notifications',
} as const;

export interface ApiServiceArea {
  id: string;
  name: string;
  code: string;
  description: string | null;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiUser {
  id: string;
  authUserId: string;
  role: Role;
  /** Better Auth identity, present on admin operator responses. */
  name?: string | null;
  email?: string | null;
  phone: string | null;
  serviceAreaId: string | null;
  recyclingCenterId: string | null;
  profileImage: string | null;
  profileImagePublicId: string | null;
  isActive: boolean;
}

export interface UpdateProfileInput {
  phone?: string | null;
  profileImage?: string | null;
  profileImagePublicId?: string | null;
}

export interface ApiErrorPayload {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface CreateOperatorInput {
  name: string;
  email: string;
  password: string;
  phone: string;
  serviceAreaId?: string;
  recyclingCenterId?: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface CachedToken {
  value: string;
  expiresAt: number;
}

interface TokenResult {
  token: string | null;
  error: ApiError | null;
}

let cachedToken: CachedToken | null = null;
let pendingTokenRequest: Promise<TokenResult> | null = null;

function readExpiry(token: string): number | null {
  const encodedPayload = token.split('.')[1];
  if (!encodedPayload) {
    return null;
  }

  try {
    const normalized = encodedPayload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
    const payload = JSON.parse(atob(padded)) as { exp?: unknown };
    return typeof payload.exp === 'number' ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

async function fetchAccessToken(): Promise<TokenResult> {
  const response = await fetch(`${env.API_URL}/api/auth/token`, {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as Partial<ApiErrorPayload> | null;

    // A plain 401 means "no session": callers show the friendly sign-in copy.
    if (response.status === 401) {
      return { token: null, error: null };
    }

    // Other failures (5xx, misconfiguration, ...) carry useful detail; keep it
    // instead of collapsing everything into a generic 401.
    return {
      token: null,
      error: new ApiError(
        response.status,
        payload?.error?.code ?? 'TOKEN_REQUEST_FAILED',
        payload?.error?.message ?? `Auth token request failed with status ${response.status}`,
      ),
    };
  }

  const body = (await response.json().catch(() => null)) as { token?: unknown } | null;
  if (typeof body?.token !== 'string') {
    return {
      token: null,
      error: new ApiError(500, 'TOKEN_MISSING', 'The auth token response did not include a token'),
    };
  }

  cachedToken = {
    value: body.token,
    expiresAt: readExpiry(body.token) ?? Date.now() + 60_000,
  };

  return { token: body.token, error: null };
}

async function resolveAccessToken(): Promise<TokenResult> {
  if (cachedToken && cachedToken.expiresAt - 30_000 > Date.now()) {
    return { token: cachedToken.value, error: null };
  }

  pendingTokenRequest ??= fetchAccessToken().finally(() => {
    pendingTokenRequest = null;
  });

  return pendingTokenRequest;
}

/**
 * Returns a short-lived JWT for API calls. The token is cached in memory
 * until shortly before expiry; the Better Auth session cookie is what
 * actually authorizes minting it.
 */
export async function getAccessToken(): Promise<string | null> {
  return (await resolveAccessToken()).token;
}

export function clearAccessToken(): void {
  cachedToken = null;
  pendingTokenRequest = null;
}

function buildHeaders(init: RequestInit, token: string): Headers {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);

  const isFormData = typeof FormData !== 'undefined' && init.body instanceof FormData;
  if (init.body !== undefined && init.body !== null && !isFormData && !headers.has('Content-Type')) {
    // FormData must keep the browser-generated multipart boundary.
    headers.set('Content-Type', 'application/json');
  }

  return headers;
}

/** A retry can only replay bodies that are not single-use streams. */
function isReplayableBody(body: RequestInit['body']): boolean {
  if (body === undefined || body === null || typeof body === 'string') {
    return true;
  }
  if (typeof FormData !== 'undefined' && body instanceof FormData) {
    return true;
  }
  if (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams) {
    return true;
  }
  if (typeof Blob !== 'undefined' && body instanceof Blob) {
    return true;
  }
  return body instanceof ArrayBuffer || ArrayBuffer.isView(body);
}

function sendRequest(path: string, init: RequestInit, token: string): Promise<Response> {
  return fetch(`${env.API_URL}${path}`, {
    ...init,
    headers: buildHeaders(init, token),
    credentials: 'include',
    cache: 'no-store',
  });
}

const READ_ONLY_SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Typed fetch wrapper that attaches `Authorization: Bearer <token>`. */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  // Absolute API paths only: a relative or empty segment would resolve against
  // the current page (e.g. /items//api/v1/assistant/chat) instead of the API.
  if (!path.startsWith('/api/') || path.startsWith('//')) {
    throw new ApiError(0, 'INVALID_API_PATH', 'API path must start with /api/');
  }

  // A localhost UI pointed at a deployed API is a read-only preview: block
  // writes, uploads and payment sessions before any token or network call.
  const method = (init.method ?? 'GET').toUpperCase();
  if (!READ_ONLY_SAFE_METHODS.has(method) && isRemoteReadOnlyPreview()) {
    throw new ApiError(
      0,
      'READ_ONLY_REMOTE_PREVIEW',
      'This local preview uses the deployed API. Writes, uploads and payment sessions are disabled.',
    );
  }

  const initial = await resolveAccessToken();
  if (!initial.token) {
    throw initial.error ?? new ApiError(401, 'UNAUTHENTICATED', 'Sign in to continue');
  }

  let response = await sendRequest(path, init, initial.token);

  if (response.status === 401 && isReplayableBody(init.body)) {
    // The cached JWT may be revoked or expire early. Drop it once, mint a
    // single fresh token and retry exactly once - never in a loop.
    clearAccessToken();
    const refreshed = await resolveAccessToken();

    if (!refreshed.token) {
      throw refreshed.error ?? new ApiError(401, 'UNAUTHENTICATED', 'Sign in to continue');
    }

    response = await sendRequest(path, init, refreshed.token);
  }

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const payload = body as Partial<ApiErrorPayload> | null;
    throw new ApiError(
      response.status,
      payload?.error?.code ?? 'REQUEST_FAILED',
      payload?.error?.message ?? `Request failed with status ${response.status}`,
      payload?.error?.details,
    );
  }

  return body as T;
}

export function getCurrentUser(): Promise<{ user: ApiUser }> {
  return apiFetch<{ user: ApiUser }>(API_ROUTES.me);
}

export function updateProfile(input: UpdateProfileInput): Promise<{ user: ApiUser }> {
  return apiFetch<{ user: ApiUser }>(API_ROUTES.me, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function createOperator(input: CreateOperatorInput): Promise<{ user: ApiUser }> {
  return apiFetch<{ user: ApiUser }>(API_ROUTES.operators, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
