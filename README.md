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
| `npm test`          | Node test runner for pure client logic       |
| `npm run lint`      | ESLint (Next.js, React and hooks rules)       |
| `npm run check`     | Typecheck, lint and production build         |

## UI foundation

Tailwind CSS v4 (Turbopack loader), ShadCN-style design tokens, Radix
primitives, Sonner toasts, React Hook Form + Zod helpers, Recharts
visualisations and a responsive dashboard shell live under `src/components`. BDT currency and Asia/Dhaka date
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
- `src/lib/role-routes.ts` is the single source of truth for post-auth
  landing: an explicit safe `next` path wins, otherwise the server-verified
  role decides (`ADMIN` → `/admin`, `OPERATOR` → `/operator`, `CUSTOMER` →
  `/dashboard`). OAuth returns through `/auth/continue`, which resolves the
  same way. Role and ownership guards still run on every destination and API
  call.
- `src/components/role-guard.tsx` hides pages by role for UX only. The server
  always re-checks the role and active state from MongoDB - client role state
  is never trusted for authorization.
- `src/proxy.ts` (Next.js 16's renamed `middleware.ts` convention) gates
  `/admin`, `/operator` and `/dashboard` server-side with a non-sensitive
  `ecotrash.session` hint cookie. The Better Auth session cookie is host-only
  for the API origin, so the proxy cannot verify it; this is defense in depth,
  not the security boundary. `/auth/continue` resolves the real session and
  sets the hint before entering a workspace.
- The in-memory JWT cache is dropped whenever the Better Auth `authUserId`
  changes (including a sign-in as another account in a different tab), and
  `resolveSafeNextPath` rejects protocol-relative paths and backslashes.

## Pages

| Route        | Access                              |
| ------------ | ----------------------------------- |
| `/`          | Public                              |
| `/sign-in`   | Public - email/password or Google    |
| `/sign-up`   | Public - always creates a CUSTOMER   |
| `/dashboard` | Any signed-in user - role overview: customer impact/payments, operator workload/schedule, or admin executive snapshot |
| `/dashboard/requests` | CUSTOMER - own pickup requests with search, filters, sorting and pagination |
| `/dashboard/requests/new` | CUSTOMER - multi-section request form |
| `/dashboard/requests/[requestId]` | CUSTOMER - own request detail, timeline and cancellation |
| `/dashboard/payments` | CUSTOMER - own payment history with search, filters, sorting and pagination |
| `/dashboard/payments/[paymentId]` | CUSTOMER - own payment detail |
| `/dashboard/profile` | Any signed-in user - own contact details and image |
| `/dashboard/assistant` | Any signed-in user - recycling assistant chat |
| `/dashboard/notifications` | Any signed-in user - own notifications with read state |
| `/operator`  | OPERATOR or ADMIN - queue KPIs, analytics charts and recent assignments |
| `/operator/requests` | OPERATOR - assigned request queue with search, filters, sorting and pagination (ADMIN can read) |
| `/operator/requests/[requestId]` | OPERATOR - schedule confirmation and collection capture |
| `/admin`     | ADMIN only - platform overview, analytics charts and quick links |
| `/admin/requests` | ADMIN - review, approve, reject and reassign pickup requests |
| `/admin/requests/[requestId]` | ADMIN - request detail and assignment actions |
| `/admin/categories` | ADMIN - waste category CRUD |
| `/admin/operators` | ADMIN - operator accounts and assignments |
| `/admin/areas` | ADMIN - service area CRUD |
| `/admin/centers` | ADMIN - recycling center CRUD |

## Operator workspace

`/operator` is the collection workspace for `OPERATOR` accounts (an `ADMIN`
may read it). Its sidebar and section tabs are strictly role-scoped:
**Overview** shows assigned KPIs and recent pickups, and **Assigned requests**
lists only the requests assigned to the signed-in operator with filters,
pagination, desktop tables and stacked mobile cards.

On an assigned request detail the operator can:

- confirm the pickup schedule with a Dhaka date and time (`APPROVED` →
  `SCHEDULED`), and
- capture the collection: one actual weight in kg per material, an optional
  Cloudinary proof photo, notes and the server-recorded timestamp.

Saved per-kg rates are read-only in the UI. The preview total is display only;
the server multiplies actual kg by the saved snapshots, persists the final BDT
fee and moves the request to `AWAITING_PAYMENT`. The customer request and
payment screens then show the actual weights, proof, final fee and a payment
call to action.

## Dashboards and analytics

Each role dashboard reads `GET /api/analytics`, which the server scopes from
the authenticated profile: customers see only their own requests, operators
only their assigned ones, and admins the whole platform. Recharts renders the
seven aggregation views (waste by category, recyclable split, monthly
collections, verified monthly revenue, area totals, recycling-center
performance and status distribution) with accessible labels, explicit
loading/error states and honest empty states - no placeholder metrics.

List screens combine free-text search, status/area filters, allowlisted sort
fields and pagination. Search input is escaped into a RegExp on the server,
sort fields are enum-validated, and every list keeps its ownership filter.

## Recycling assistant and notifications

`/dashboard/assistant` is a multi-turn chat over `POST /api/v1/assistant/chat`.
The browser only sends the message and prior user/assistant turns; the server
owns the Gemini key, model and strict system instruction. The UI shows a typing
state, caps input at 2,000 characters, keeps the last 16 turns as context, and
maps failures to friendly messages with a Retry action for recoverable
errors. On a 429 the server's `Retry-After` backoff disables Retry and Send
until it expires, while the draft stays in the box for editing. Raw server
messages are never rendered.

Notifications are fetched by polling `GET /api/notifications` (every 30
seconds while the tab is visible, plus on focus) - no WebSockets. The header
bell shows an unread badge and a quick sheet; `/dashboard/notifications` adds
All/Unread filters, pagination, empty states and optimistic mark-as-read /
mark-all-read actions. Both pages are available to every signed-in role and
are backed by owner-scoped API queries.

## Local ports

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5000`

## Local vs production

`.env.local` is for local checks only. When `NEXT_PUBLIC_API_URL` points at a
deployed API while the UI runs on localhost, the app enters a **read-only
preview** (`src/lib/remote-preview.ts`):

- a banner explains the mode,
- `apiFetch` refuses every non-GET request, so no pickup requests, profile
  edits, uploads, payment sessions or SSLCommerz redirects can originate from
  localhost.

Production CORS allows only the deployed frontend origin, so browser reads
from localhost against the production API are blocked by CORS as well. Use
curl or a script for read-only production checks, and point
`NEXT_PUBLIC_API_URL` at a local or preview API for interactive UI work.
Never put server secrets in `.env.local` or any `NEXT_PUBLIC_*` variable.

The backend must trust `http://localhost:3000` for CORS and Better Auth.
