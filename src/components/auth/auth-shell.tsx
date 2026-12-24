import { Clock, MapPin, Recycle, ShieldCheck, Wallet } from 'lucide-react';
import type { ReactNode } from 'react';
import { BrandMark } from '@/components/brand-mark';

const VALUE_POINTS = [
  {
    icon: MapPin,
    title: 'Dhaka pickup network',
    description: 'Area-aware collection across active service areas in the capital.',
  },
  {
    icon: Wallet,
    title: 'Transparent BDT pricing',
    description: 'Every material has a published rate per kilogram in Bangladeshi Taka.',
  },
  {
    icon: Recycle,
    title: 'Circular by design',
    description: 'Weighed materials are routed to registered recycling centers.',
  },
  {
    icon: Clock,
    title: 'Dhaka-time coordination',
    description: 'Schedules and updates always follow Asia/Dhaka (UTC+06:00).',
  },
] as const;

interface AuthShellProps {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  /** Secondary links rendered under the form (sign in / sign up switch). */
  footer: ReactNode;
}

/**
 * Shared two-column auth frame: a brand/value panel for Dhaka pickups and BDT
 * pricing beside an elevated form card. The panels stack on mobile and tablet
 * and only split into two columns from `lg`.
 */
export function AuthShell({ eyebrow, title, description, children, footer }: AuthShellProps) {
  return (
    <div className="mx-auto grid w-full max-w-6xl items-center gap-5 py-1 sm:gap-10 sm:py-2 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14 lg:py-10">
      <section className="relative min-w-0 overflow-hidden rounded-3xl border border-primary/15 bg-primary px-5 py-6 text-primary-foreground shadow-sm dark:border-sidebar-border dark:bg-sidebar dark:text-sidebar-foreground sm:px-8 sm:py-10">
        <div
          aria-hidden="true"
          className="organic-blob pointer-events-none absolute -top-24 -right-20 size-64 bg-primary-foreground/10 dark:bg-sidebar-primary/15"
        />
        <div
          aria-hidden="true"
          className="organic-blob pointer-events-none absolute -bottom-28 -left-24 size-72 bg-sidebar-primary/20"
        />

        <div className="relative">
          <BrandMark onDark />

          <p className="mt-6 text-eyebrow font-semibold uppercase text-primary-foreground/70 dark:text-sidebar-foreground/70 sm:mt-8">
            Waste to worth · Dhaka, Bangladesh
          </p>
          <p className="mt-3 max-w-md font-heading text-xl leading-tight font-semibold text-balance sm:text-3xl">
            Cleaner neighbourhoods, priced fairly in BDT.
          </p>
          <p className="mt-3 hidden max-w-md text-sm leading-relaxed text-primary-foreground/80 dark:text-sidebar-foreground/80 sm:block">
            Request a pickup, follow the weighing, and keep every kilogram in the circular
            loop.
          </p>

          <ul className="mt-8 hidden min-w-0 gap-4 sm:grid sm:grid-cols-2">
            {VALUE_POINTS.map(({ icon: Icon, title: pointTitle, description: pointText }) => (
              <li key={pointTitle} className="min-w-0 rounded-2xl bg-primary-foreground/10 p-4 dark:bg-sidebar-accent/60">
                <Icon className="size-5 text-sidebar-primary" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold">{pointTitle}</p>
                <p className="mt-1 text-xs leading-relaxed text-primary-foreground/75 dark:text-sidebar-foreground/75">
                  {pointText}
                </p>
              </li>
            ))}
          </ul>

          <p className="mt-8 hidden items-center gap-2 border-t border-primary-foreground/15 pt-4 text-xs text-primary-foreground/70 dark:border-sidebar-border dark:text-sidebar-foreground/70 sm:flex">
            <ShieldCheck className="size-4 shrink-0 text-sidebar-primary" aria-hidden="true" />
            Your account is protected by EcoTrash authentication.
          </p>
        </div>
      </section>

      <section
        aria-labelledby="auth-form-heading"
        className="min-w-0 rounded-3xl border border-border/80 bg-card p-5 shadow-[0_1px_2px_rgba(29,42,33,0.04),0_18px_48px_-32px_rgba(29,42,33,0.45)] sm:p-8"
      >
        <p className="text-eyebrow font-semibold uppercase text-primary">{eyebrow}</p>
        <h1 id="auth-form-heading" className="mt-2 text-h2 text-balance">
          {title}
        </h1>
        <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>

        <div className="mt-6">{children}</div>

        <div className="mt-6 border-t border-border/70 pt-5 text-center text-sm text-muted-foreground">
          {footer}
        </div>
      </section>
    </div>
  );
}
