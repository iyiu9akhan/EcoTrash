import { env } from './env';
import { isRemoteReadOnlyPreviewFor } from './remote-preview-policy';

/**
 * True when the UI runs on localhost but talks to a deployed API.
 *
 * Production CORS intentionally does not allow localhost, so browser reads
 * against the deployed API are blocked too - use curl/scripts for those
 * checks, or point NEXT_PUBLIC_API_URL at a local/preview API for interactive
 * UI work. Writes, uploads and payment sessions are refused in this mode.
 */
export function isRemoteReadOnlyPreview(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  return isRemoteReadOnlyPreviewFor(window.location.hostname, env.API_URL);
}
