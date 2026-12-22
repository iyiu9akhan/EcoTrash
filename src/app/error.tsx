'use client';

import { useEffect } from 'react';
import { StatusPage } from '@/components/status/status-page';
import { Button } from '@/components/ui/button';

/**
 * Route-level error boundary. Only a sanitized digest reference is shown -
 * never `error.message` or a stack trace, which could leak server internals.
 */
export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    // Keep the full error in the browser/dev console; the UI stays sanitized.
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
      title="Something went wrong"
      description="This screen hit an unexpected error. Try again - if it keeps happening, come back later or contact EcoTrash support."
      {...(digest ? { detail: `Reference for support: ${digest}` } : {})}
      action={
        <Button type="button" onClick={() => retry()}>
          Try again
        </Button>
      }
    />
  );
}
