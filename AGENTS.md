<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# EcoTrash frontend - agent guide

## Purpose

Next.js 16 (App Router) + React 19 + TypeScript frontend for EcoTrash, a Dhaka waste pickup and recycling platform with three roles (ADMIN, OPERATOR, CUSTOMER). It talks to `EcoTrash-Server` over REST with Better Auth cookies plus short-lived Bearer JWTs.

## Tech stack

- Next.js 16.5 App Router, React 19, TypeScript (strict)
- Tailwind CSS v4, Radix/shadcn-style primitives in `src/components/ui`
- Framer Motion (`src/components/motion/fade-in.tsx`, `MotionConfig` in providers)
- Recharts for dashboard analytics, React Hook Form + Zod, Sonner toasts, lucide-react icons
- Node >= 22

## Folder structure

- `src/app/` - routes. Canonical checklist URLs: `/admin/dashboard`, `/operator/dashboard`, `/operator/recycling`, `/waste-categories`, `/dashboard/request-pickup`. Old paths (`/admin`, `/operator`, `/categories`, `/dashboard/requests/new`) are permanent redirects in `next.config.ts`.
- `src/components/` - UI by area: `home`, `catalog`, `dashboard`, `operator`, `admin`, `charts`, `assistant`, `notifications`, `layout`, `motion`, `ui`.
- `src/lib/` - API clients and contracts (`api-client.ts`, `catalog.ts`, `requests.ts`, `operator.ts`, `admin.ts`, `analytics.ts`, `auth-client.ts`), schemas (`form-schemas.ts`), routing (`role-routes.ts`, `navigation.ts`, `route-gate.ts`), formatting/date/phone helpers.
- `tests/` - Node test-runner tests for pure logic (no DOM/browser tests).
- `docs/design-system.md` - design tokens and conventions.

## Setup, dev, build, test

```sh
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run typecheck  # tsc --noEmit
npm run lint       # eslint (no --fix)
npm test           # node --test tests
npm run check      # typecheck + lint + build
```

## Environment variables (names only)

- `NEXT_PUBLIC_API_URL` - backend origin (browser-visible, never a secret)
- `NEXT_PUBLIC_APP_URL` - frontend origin

Copy `.env.example` to `.env.local`. Never put secrets in `NEXT_PUBLIC_*`.

## Auth and role rules

- Better Auth client in `src/lib/auth-client.ts` (credentials include; `phone` additional field inferred). Sign-up collects name/email/phone/password; Google users may have no phone until profile edit.
- `src/lib/api-client.ts` mints a JWT from `/api/auth/token`, caches it in memory, sends `Authorization: Bearer`, retries once after 401.
- Role homes come only from the server profile via `src/lib/role-routes.ts`: ADMIN `/admin/dashboard`, OPERATOR `/operator/dashboard`, CUSTOMER `/dashboard`; explicit safe `next` wins (see `resolveSafeNextPath`).
- `src/proxy.ts` is a UX hint-cookie gate only - never treat it or client role state as authorization. `RoleGuard` hides pages; the backend re-checks role + active state + ownership on every API call.
- Public registration always creates CUSTOMER. Role can never be chosen or changed client-side.

## Request and payment status rules (frontend view)

- Request lifecycle: `REQUESTED -> APPROVED -> SCHEDULED -> COLLECTED -> AWAITING_PAYMENT -> PAID -> COMPLETED`, plus `REJECTED`/`CANCELLED`.
- Collection capture saves `COLLECTED`; the operator then confirms the final amount (server-calculated from actual kg x saved unit price) which moves it to `AWAITING_PAYMENT`. Payment can only start from `AWAITING_PAYMENT`.
- Recycling recording is only possible after verified payment (`PAID` paymentStatus); completion requires every item `PROCESSED`.
- Payment status is separate: `UNPAID/PENDING/PAID/FAILED`. Never trust frontend success params - the backend verifies with SSLCommerz.
- Cancel (customer or admin) is only offered in `REQUESTED/APPROVED/SCHEDULED`.

## Conventions

- Follow existing component patterns (`Panel`, `Metric`, `DetailRow`, list toolbars, `ConfirmDialog` for destructive actions, `DashboardLoading/Error/Empty`).
- Validate with the shared Zod schemas in `src/lib/form-schemas.ts`; keep frontend limits in sync with the backend.
- Money is BDT via `formatBdt`; dates are Asia/Dhaka via `src/lib/format.ts`; phones normalize to E.164 via `src/lib/phone.ts`.
- No hardcoded catalogue/statistics: public pages and dashboards read the live API.
- Read `node_modules/next/dist/docs/` before using Next APIs (this is not the Next.js you know).

## Things an agent must not change

- Do not break email/Google login, SSLCommerz payment, the Gemini assistant, or Cloudinary uploads without telling the user first.
- Do not edit/print secrets in `.env` files; add new variable names to `.env.example` only.
- Do not delete/reset/seed database data, create real payment transactions, install/upgrade packages, commit or push unless explicitly asked.
- Do not fake data, statistics, URLs or credentials. Demo footer contact values are placeholders by design - do not present them as real.
- Keep the generated Next.js agent blocks at the top of this file.
