# EcoTrash Design System

Phase 06 foundation for the EcoTrash web app. English copy, Bangladesh context,
BDT pricing and Asia/Dhaka timestamps.

## Visual language

| Role | Token | Value | Use |
| --- | --- | --- | --- |
| Primary | `--primary` | `#1f4d36` deep forest | Primary buttons, brand, active nav |
| Secondary | `--secondary` | `#dcead3` fresh leaf | Secondary surfaces, positive badges |
| Paper | `--background` | `#f7f3e8` warm recycled paper | Page background |
| Card | `--card` | `#fffdf7` | Cards, dialogs, inputs |
| Ink | `--foreground` | `#1d2a21` | Body text |
| Muted ink | `--muted-foreground` | `#6a6a5c` | Secondary text |
| Amber | `--warning` | `#b7791f` | Restrained status/warning accent |
| Danger | `--destructive` | `#a63d2f` | Errors and destructive actions |
| Sidebar | `--sidebar` | `#173c2a` | Dashboard navigation rail |

Tokens live in `src/app/globals.css` under `:root`, with a future-ready `.dark`
set. Tailwind v4 maps them through `@theme inline` (`--color-*`). Components use
semantic utilities such as `bg-primary`, `text-muted-foreground` and
`border-border`; raw hex values belong only in the token block.

Organic geometry is subtle: asymmetric brand corners, soft radial background
washes, `organic-blob` and `paper-grid` utilities. Avoid decorative clutter over
data.

## Typography

- **Primary / headings:** Quicksand, loaded with `next/font/google` in
  `src/app/layout.tsx` and exposed as `--font-quicksand`. Used for `h1`-`h6`,
  display moments, card/dialog/sheet titles and the brand mark through
  `font-heading` / `font-display`.
- **Secondary / body:** Montserrat, loaded the same way as
  `--font-montserrat`. Used for paragraphs, controls, tables, navigation and
  other UI copy through `font-sans`.
- **Fallbacks:** `--app-font-sans` and `--app-font-display` in `globals.css`
  cover slow or blocked font loads; both families are mapped in
  `@theme inline`.
- **Scale:** `text-eyebrow`, `text-h3`, `text-h2`, `text-h1`, `text-display`.
  Each scale token includes its line height and tracking in `globals.css`.
- **Rules:** one `h1` per page, short line lengths (max ~72ch), tabular numbers
  for money and tables, no text below `text-xs`.

## Spacing, shape and elevation

- Base spacing unit is Tailwind's `0.25rem` (4px). Common rhythm: `gap-2`,
  `gap-4`, `gap-6`, section padding `py-8` to `py-12`.
- Content width: `max-w-6xl` for the app shell; forms use `max-w-md`.
- Radius: `--radius` = `0.75rem`; cards use `rounded-2xl`, controls `rounded-lg`,
  badges and avatars are full circles.
- Minimal elevation: hairline borders do most of the work; reserve shadows for
  cards, popovers and the mobile sheet.

## Shared UI conventions

- Every primitive lives in `src/components/ui`, uses `cn()` from
  `src/lib/utils.ts`, and exports a `data-slot` attribute for styling/testing.
- Variants use `class-variance-authority`; do not fork a component for a one-off
  colour.
- Focus is always visible: `focus-visible:ring-[3px] ring-ring/35` plus a border
  change. Never remove focus outlines without a replacement.
- Radix provides dialog, sheet, dropdown, label, avatar and separator behaviour.
- Toasts use Sonner (`<Toaster />` is mounted once in `Providers`).
- Forms use React Hook Form + Zod through `Form`, `FormField`, `FormItem`,
  `FormLabel`, `FormControl`, `FormDescription`, `FormMessage`.
- Tables always sit in the provided horizontal-scroll container so a narrow
  viewport never widens the page.
- Skeletons are `aria-hidden`; status text should accompany long loads.

## Layout shell

- `AppShell` chooses between the public header/footer and the dashboard shell.
- Dashboard routes (`/dashboard`, `/operator`, `/admin`) get a dark forest
  sidebar. It collapses to an icon rail on desktop and becomes a left sheet on
  mobile.
- The main column is `min-w-0` with `overflow-x-hidden`; grids and flex rows must
  use `min-w-0`/`truncate` so content can shrink instead of forcing horizontal
  scroll.
- A skip link targets `#main` on every page.

## Motion

- Framer Motion is limited to subtle entrance fades (`FadeIn`). Hover/focus
  transitions are CSS.
- `<MotionConfig reducedMotion="user">` and `useReducedMotion()` respect
  `prefers-reduced-motion`; the global stylesheet also collapses non-essential
  animation and transitions for that preference.
- No looping or attention-seeking animation in data views.

## Localization and domain defaults

- Currency: `formatBdt(1250)` → `৳1,250`; `formatBdtLabel` → `৳1,250 BDT`;
  `formatBdtCompact` for chart/stat helpers.
- Dates: `formatDhakaDate`, `formatDhakaTime`, `formatDhakaDateTime` use
  `Asia/Dhaka` (Bangladesh Standard Time, UTC+06:00).
- Fixtures in `src/lib/fixtures.ts` use Dhaka examples: Tejgaon, Mohammadpur,
  Dhanmondi, Uttara, plus a Chattogram example. Address placeholders are in
  `ADDRESS_PLACEHOLDERS`.
- English copy is the default; no translation framework is introduced yet.

## Charts

- Recharts components live under `src/components/charts`. Every chart is
  wrapped in `ChartFrame`, which owns the heading, description, loading
  skeleton, error retry and an honest empty state.
- Series colors come from the `--chart-1` … `--chart-5` tokens; never raw hex.
- The chart surface is exposed with a text alternative that summarizes the
  plotted values, and Recharts' accessibility layer stays enabled for keyboard
  exploration.
- Aggregations come from `GET /api/analytics`, which the server scopes by role.
  Never render placeholder or invented values when a series is empty.

## Environment contract

`src/lib/env.ts` reads only public build-time values:

| Variable | Meaning |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | EcoTrash-Server origin, default `http://localhost:5000` |
| `NEXT_PUBLIC_APP_URL` | Web app origin, default `http://localhost:3000` |

Both are normalized to origins. Never put backend secrets in `NEXT_PUBLIC_*`.
`API_ROUTES` in `src/lib/api-client.ts` centralizes the existing `/api/...`
paths, including active service areas.

## Verification

```sh
npm run typecheck
npm run lint
npm run build
```

All three are required before moving to Phase 07.
