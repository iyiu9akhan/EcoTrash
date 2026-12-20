function readPublicOrigin(name: string, value: string | undefined): string {
  if (!value) {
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

const apiUrl = process.env.NEXT_PUBLIC_API_URL;
const appUrl = process.env.NEXT_PUBLIC_APP_URL;

/**
 * Public, build-time configuration only. Never place a server secret in a
 * NEXT_PUBLIC_* variable: these values are shipped to the browser.
 */
export const env = {
  API_URL: readPublicOrigin('NEXT_PUBLIC_API_URL', apiUrl),
  APP_URL: readPublicOrigin('NEXT_PUBLIC_APP_URL', appUrl),
} as const;
