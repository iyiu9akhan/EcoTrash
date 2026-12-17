'use client';

import { createAuthClient } from 'better-auth/react';
import { jwtClient } from 'better-auth/client/plugins';
import { env } from './env';

/**
 * Better Auth browser client. The session cookie is shared across localhost
 * ports, so requests must always include credentials.
 */
export const authClient = createAuthClient({
  baseURL: env.API_URL,
  fetchOptions: {
    credentials: 'include',
  },
  plugins: [jwtClient()],
});

export type AuthSession = typeof authClient.$Infer.Session;
