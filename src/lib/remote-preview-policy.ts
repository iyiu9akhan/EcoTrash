/**
 * Pure policy for the local-vs-production guard. No React, browser or env
 * imports, so the same rule runs in the app and under the node test runner.
 */

const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

function hostnameOf(value: string): string | null {
  try {
    return new URL(value).hostname.toLowerCase();
  } catch {
    return null;
  }
}

/**
 * True when the page is served from localhost but the API is a deployed host.
 * That combination is a read-only preview: mutating calls must be refused so a
 * local click can never write production data, spend storage or open an
 * SSLCommerz session whose callbacks point at production.
 */
export function isRemoteReadOnlyPreviewFor(
  locationHostname: string,
  apiUrl: string,
): boolean {
  if (!LOCAL_HOSTNAMES.has(locationHostname.toLowerCase())) {
    return false;
  }

  const apiHostname = hostnameOf(apiUrl);
  return apiHostname !== null && !LOCAL_HOSTNAMES.has(apiHostname);
}
