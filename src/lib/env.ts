/**
 * Origin used only while Next.js prerenders pages for a production build.
 * Deploy platforms can run `next build` before NEXT_PUBLIC_* variables are
 * available, and throwing during module evaluation would abort the build
 * before a single page is rendered.
 *
 * It is never used by a browser bundle or a running server: outside the build
 * phase a missing value still throws.
 */
const BUILD_TIME_FALLBACK_ORIGIN = 'http://localhost:3000';

/** True only while the production build statically prerenders pages. */
function isBuildTimePrerender(): boolean {
  return typeof window === 'undefined' && process.env.NEXT_PHASE === 'phase-production-build';
}

function readPublicOrigin(name: string, value: string | undefined): string {
  if (!value) {
    if (isBuildTimePrerender()) {
      return BUILD_TIME_FALLBACK_ORIGIN;
    }
    throw new Error(`${name} is not configured`);
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} must be a valid http(s) URL`);
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`${name} must use http or https`);
  }

  return url.origin;
}

/**
 * Public, build-time configuration only. Never place a server secret in a
 * NEXT_PUBLIC_* variable: these values are shipped to the browser.
 *
 * Getters keep validation lazy so importing this module during static
 * prerendering cannot crash before the build phase is known.
 */
export const env = {
  get API_URL(): string {
    return readPublicOrigin('NEXT_PUBLIC_API_URL', process.env.NEXT_PUBLIC_API_URL);
  },
  get APP_URL(): string {
    return readPublicOrigin('NEXT_PUBLIC_APP_URL', process.env.NEXT_PUBLIC_APP_URL);
  },
} as const;
