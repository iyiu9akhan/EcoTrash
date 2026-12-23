/** Workspace prefixes that render role-specific shells. */
export const PROTECTED_WORKSPACE_PREFIXES = ['/admin', '/operator', '/dashboard'] as const;

/** True for a workspace route or any nested path below it. */
export function isProtectedWorkspacePath(pathname: string): boolean {
  return PROTECTED_WORKSPACE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
