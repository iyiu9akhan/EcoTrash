import type { Role } from './api-client';

/**
 * Single source of truth for where each role lands after authentication.
 * The role always comes from the server profile (`GET /api/me`) - never from
 * client state - so this only decides the destination, not access.
 */
export const ROLE_HOME_ROUTES: Record<Role, string> = {
  ADMIN: '/admin/dashboard',
  OPERATOR: '/operator/dashboard',
  CUSTOMER: '/dashboard',
};

/** Role-aware label for the account menu / home links. */
export const ROLE_HOME_LABELS: Record<Role, string> = {
  ADMIN: 'Admin console',
  OPERATOR: 'Operator workspace',
  CUSTOMER: 'My dashboard',
};

/**
 * Internal route that resolves the post-OAuth destination: it reads the
 * signed-in profile and forwards to the role home (or an explicit safe next).
 */
export const POST_AUTH_CONTINUE_ROUTE = '/auth/continue';

/** Shared home for every signed-in role; also the safe fallback. */
export const DEFAULT_AUTHENTICATED_ROUTE = '/dashboard';

export function homeRouteForRole(role: Role | null | undefined): string {
  return role ? ROLE_HOME_ROUTES[role] : DEFAULT_AUTHENTICATED_ROUTE;
}

export function homeLabelForRole(role: Role | null | undefined): string {
  return role ? ROLE_HOME_LABELS[role] : 'Dashboard';
}

/**
 * Only same-origin absolute paths are honoured as post-auth redirects.
 * Protocol-relative (`//host`), external URLs, relative segments, backslashes
 * (which some URL parsers normalize to `/`) and empty values are dropped so
 * `next` can never become an open redirect.
 */
export function resolveSafeNextPath(rawNext: string | null | undefined): string | null {
  if (
    !rawNext ||
    !rawNext.startsWith('/') ||
    rawNext.startsWith('//') ||
    rawNext.includes('\\')
  ) {
    return null;
  }
  return rawNext;
}

/** Explicit safe `next` wins; otherwise the role's canonical home. */
export function postAuthPath(
  rawNext: string | null | undefined,
  role: Role | null | undefined,
): string {
  return resolveSafeNextPath(rawNext) ?? homeRouteForRole(role);
}
