/**
 * Non-sensitive hint cookie for the server-side workspace gate.
 *
 * The Better Auth session cookie is host-only for the API origin, so this
 * origin can neither read nor verify it. This cookie only records that the
 * browser completed a sign-in; it is client-writable and therefore NOT a
 * security boundary. RoleGuard and the API's Bearer-token RBAC checks remain
 * authoritative.
 */
export const SESSION_HINT_COOKIE = 'ecotrash.session';

const SESSION_HINT_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

function writeSessionHint(value: string, maxAgeSeconds: number): void {
  if (typeof document === 'undefined') {
    return;
  }

  document.cookie = `${SESSION_HINT_COOKIE}=${value}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax`;
}

/** Called after a successful sign-in/sign-up or a resolved OAuth session. */
export function markSessionHint(): void {
  writeSessionHint('1', SESSION_HINT_MAX_AGE_SECONDS);
}

/** Called on sign-out so the workspaces go back through the session gate. */
export function clearSessionHint(): void {
  writeSessionHint('', 0);
}
