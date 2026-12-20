# EcoTrash

Next.js 16 + React 19 + TypeScript web frontend for the EcoTrash project.

## Requirements

- Node.js >= 22
- npm
- EcoTrash-Server running at `http://localhost:5000`

## Setup

```sh
npm install
```

Copy `.env.example` to `.env.local`:

| Variable              | Required | Description                                  |
| --------------------- | -------- | -------------------------------------------- |
| `NEXT_PUBLIC_API_URL`  | yes      | Backend origin, `http://localhost:5000`       |
| `NEXT_PUBLIC_APP_URL`  | yes      | Frontend origin, `http://localhost:3000`      |

`NEXT_PUBLIC_*` values are shipped to the browser. Never put secrets or tokens
there.

## Scripts

| Script              | Description                                  |
| ------------------- | -------------------------------------------- |
| `npm run dev`       | Development server on `http://localhost:3000` |
| `npm run build`     | Production build                             |
| `npm start`         | Production server on port 3000               |
| `npm run typecheck` | Strict TypeScript check without emitting     |
| `npm run lint`      | ESLint (Next.js, React and hooks rules)       |
| `npm run check`     | Typecheck, lint and production build         |

## UI foundation

Tailwind CSS v4 (Turbopack loader), ShadCN-style design tokens, Radix
primitives, Sonner toasts, React Hook Form + Zod helpers and a responsive
dashboard shell live under `src/components`. BDT currency and Asia/Dhaka date
helpers are in `src/lib/format.ts`. See
[`docs/design-system.md`](docs/design-system.md) for the palette, typography,
spacing and component conventions.

## Auth flow

- `src/lib/auth-client.ts` wraps `better-auth/react` with
  `credentials: 'include'` (the session cookie is shared across localhost ports).
- `src/lib/api-client.ts` mints a short-lived JWT from `/api/auth/token`,
  caches it in memory until shortly before expiry, and attaches
  `Authorization: Bearer <token>` to every API call.
- `src/lib/use-current-user.ts` combines the Better Auth session with the
  server profile from `GET /api/me`.
- `src/components/role-guard.tsx` hides pages by role for UX only. The server
  always re-checks the role and active state from MongoDB - client role state
  is never trusted for authorization.

## Pages

| Route        | Access                              |
| ------------ | ----------------------------------- |
| `/`          | Public                              |
| `/sign-in`   | Public - email/password or Google    |
| `/sign-up`   | Public - always creates a CUSTOMER   |
| `/dashboard` | Any signed-in user                  |
| `/dashboard/requests` | CUSTOMER - own pickup requests |
| `/dashboard/requests/new` | CUSTOMER - multi-section request form |
| `/dashboard/requests/[requestId]` | CUSTOMER - own request detail, timeline and cancellation |
| `/dashboard/payments` | CUSTOMER - own payment history |
| `/dashboard/payments/[paymentId]` | CUSTOMER - own payment detail |
| `/dashboard/profile` | Any signed-in user - own contact details and image |
| `/operator`  | OPERATOR or ADMIN                   |
| `/admin`     | ADMIN only - platform overview and quick links |
| `/admin/requests` | ADMIN - review, approve, reject and reassign pickup requests |
| `/admin/requests/[requestId]` | ADMIN - request detail and assignment actions |
| `/admin/categories` | ADMIN - waste category CRUD |
| `/admin/operators` | ADMIN - operator accounts and assignments |
| `/admin/areas` | ADMIN - service area CRUD |
| `/admin/centers` | ADMIN - recycling center CRUD |

## Local ports

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5000`

The backend must trust `http://localhost:3000` for CORS and Better Auth.
