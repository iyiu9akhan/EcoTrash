'use client';

import { useEffect } from 'react';
import { StatusPage } from '@/components/status/status-page';
import { Button } from '@/components/ui/button';

/**
 * Workspace-scoped error fallback. Rendered inside the dashboard shell, so the
 * title is an h2 (the shell already provides the page h1). Only a short,
 * sanitized digest is shown - never the error message or stack trace.
 */
export function WorkspaceError({
  error,
  retry,
  area,
}: {
  error: unknown;
  retry: () => void;
  area: string;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    typeof error === 'object' &&
    error !== null &&
    'digest' in error &&
    typeof (error as { digest?: unknown }).digest === 'string' &&
    (error as { digest: string }).digest.length <= 64
      ? (error as { digest: string }).digest
      : null;

  return (
    <StatusPage
      kind="error"
      headingLevel={2}
      title={`The ${area} workspace hit an error`}
      description="This section could not render. Try again - the rest of your account stays available from the sidebar."
      {...(digest ? { detail: `Reference for support: ${digest}` } : {})}
      action={
        <Button type="button" onClick={() => retry()}>
          Try again
        </Button>
      }
    />
  );
}
