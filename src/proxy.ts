import { NextResponse, type NextRequest } from 'next/server';
import { isProtectedWorkspacePath } from '@/lib/route-gate';
import { SESSION_HINT_COOKIE } from '@/lib/session-hint';

/**
 * Server-side UX gate for /admin, /operator and /dashboard.
 *
 * Next.js 16 renamed the `middleware.ts` convention to `proxy.ts`. The Better
 * Auth session cookie is host-only for the API origin, so this origin cannot
 * verify it. The gate only checks the non-sensitive hint cookie that is set
 * after a successful sign-in and forwards everyone else to /auth/continue,
 * which resolves the real session before sending the person back. RoleGuard
 * and the API's Bearer-token RBAC checks remain the actual security boundary.
 */
export function proxy(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;

  if (!isProtectedWorkspacePath(pathname) || request.cookies.has(SESSION_HINT_COOKIE)) {
    return NextResponse.next();
  }

  const continueUrl = new URL('/auth/continue', request.url);
  continueUrl.searchParams.set('next', `${pathname}${search}`);
  return NextResponse.redirect(continueUrl);
}

export const config = {
  matcher: ['/admin/:path*', '/operator/:path*', '/dashboard/:path*'],
};
