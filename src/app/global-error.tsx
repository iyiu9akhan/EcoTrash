'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import './globals.css';

/**
 * Last-resort boundary for errors thrown in the root layout itself. It
 * replaces the root layout, so it owns <html>/<body> and imports the global
 * stylesheet directly. Copy stays generic and never includes the error
 * message, stack trace or any token.
 */
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <main
          id="main"
          className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6"
        >
          <p className="text-eyebrow font-semibold uppercase text-destructive">
            EcoTrash · Unexpected error
          </p>
          <h1 className="mt-3 text-h1 text-balance">The app could not start this page</h1>
          <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted-foreground sm:text-base">
            A critical error interrupted rendering. You can try again, or reload the home page.
            Nothing you submitted is exposed on this screen.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => retry()}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:ring-[3px] focus-visible:ring-ring/45 focus-visible:outline-none"
            >
              Try again
            </button>
            <Link
              href="/"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-semibold text-foreground transition hover:bg-muted/60 focus-visible:ring-[3px] focus-visible:ring-ring/45 focus-visible:outline-none"
            >
              Back to home
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
