import { env } from './env';

export type Role = 'ADMIN' | 'OPERATOR' | 'CUSTOMER';

export interface ApiUser {
  id: string;
  authUserId: string;
  role: Role;
  phone: string | null;
  serviceAreaId: string | null;
  recyclingCenterId: string | null;
  isActive: boolean;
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
  phone?: string;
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

let cachedToken: CachedToken | null = null;
let pendingTokenRequest: Promise<string | null> | null = null;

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

async function fetchAccessToken(): Promise<string | null> {
  const response = await fetch(`${env.API_URL}/api/auth/token`, {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
  });

  if (!response.ok) {
    return null;
  }

  const body = (await response.json()) as { token?: unknown };
  if (typeof body.token !== 'string') {
    return null;
  }

  cachedToken = {
    value: body.token,
    expiresAt: readExpiry(body.token) ?? Date.now() + 60_000,
  };

  return body.token;
}

/**
 * Returns a short-lived JWT for API calls. The token is cached in memory
 * until shortly before expiry; the Better Auth session cookie is what
 * actually authorizes minting it.
 */
export async function getAccessToken(): Promise<string | null> {
  if (cachedToken && cachedToken.expiresAt - 30_000 > Date.now()) {
    return cachedToken.value;
  }

  pendingTokenRequest ??= fetchAccessToken().finally(() => {
    pendingTokenRequest = null;
  });

  return pendingTokenRequest;
}

export function clearAccessToken(): void {
  cachedToken = null;
  pendingTokenRequest = null;
}

/** Typed fetch wrapper that attaches `Authorization: Bearer <token>`. */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getAccessToken();
  if (!token) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in to continue');
  }

  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${env.API_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
    cache: 'no-store',
  });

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
  return apiFetch<{ user: ApiUser }>('/api/me');
}

export function createOperator(input: CreateOperatorInput): Promise<{ user: ApiUser }> {
  return apiFetch<{ user: ApiUser }>('/api/admin/operators', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
