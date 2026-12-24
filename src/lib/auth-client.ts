'use client';

import { createAuthClient } from 'better-auth/react';
import { inferAdditionalFields, jwtClient } from 'better-auth/client/plugins';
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
  plugins: [
    jwtClient(),
    // Mirrors the server's `phone` additional user field collected at sign-up.
    inferAdditionalFields({
      user: {
        phone: {
          type: 'string',
          required: false,
        },
      },
    }),
  ],
});

export type AuthSession = typeof authClient.$Infer.Session;
