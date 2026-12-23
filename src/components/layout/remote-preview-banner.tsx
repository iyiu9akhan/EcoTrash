'use client';

import { useEffect, useState } from 'react';
import { isRemoteReadOnlyPreview } from '@/lib/remote-preview';

/**
 * Visible reminder that a localhost UI is talking to a deployed API. Reads are
 * still possible, but api-client.ts blocks writes, uploads and payment
 * sessions in this mode.
 */
export function RemotePreviewBanner() {
  // Resolved after mount so the prerendered HTML and the first client render
  // agree (window is not available during prerendering).
  const [isRemotePreview, setIsRemotePreview] = useState(false);

  useEffect(() => {
    setIsRemotePreview(isRemoteReadOnlyPreview());
  }, []);

  if (!isRemotePreview) {
    return null;
  }

  return (
    <div
      role="status"
      className="border-b border-warning/30 bg-warning/10 px-4 py-2 text-center text-xs font-medium text-foreground"
    >
      Read-only preview: this UI runs on localhost against the deployed API. Writes,
      uploads and payments are disabled.
    </div>
  );
}
