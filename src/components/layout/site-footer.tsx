'use client';

import Link from 'next/link';
import { Leaf, Mail, MapPin, Phone } from 'lucide-react';
import { useActiveCategories } from '@/lib/use-catalog';

const EXPLORE_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About Us' },
  { href: '/services', label: 'Services' },
  { href: '/waste-categories', label: 'Waste Categories' },
] as const;

const LEGAL_LINKS = [
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/terms', label: 'Terms of Service' },
] as const;

const SOCIAL_LINKS = [
  { href: 'https://www.facebook.com', label: 'Facebook' },
  { href: 'https://www.instagram.com', label: 'Instagram' },
  { href: 'https://www.linkedin.com', label: 'LinkedIn' },
  { href: 'https://x.com', label: 'X' },
] as const;

export function SiteFooter() {
  // Category links are read live from the catalogue API; a catalogue outage
  // must never break the footer, so failures fall back to no links.
  const { data } = useActiveCategories();
  const categories = data ?? [];
  return (
    <footer className="mt-10 border-t border-border/70 bg-card/50">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-[1.4fr_0.7fr_0.7fr_0.8fr_1fr] lg:px-8">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 font-display text-lg font-semibold">
            <span className="grid size-8 place-items-center rounded-[0.8rem_0.8rem_0.8rem_0.3rem] bg-primary text-primary-foreground">
              <Leaf className="size-4" aria-hidden="true" />
            </span>
            EcoTrash
          </p>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Waste collection and recycling for Dhaka, Bangladesh. Cleaner neighbourhoods,
            circular material flows and transparent BDT pricing.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {SOCIAL_LINKS.map(({ href, label }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 items-center rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/35 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {label}
              </a>
            ))}
          </div>
        </div>

        <nav aria-label="Explore">
          <h2 className="text-eyebrow font-semibold uppercase text-foreground">Explore</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {EXPLORE_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-8 items-center text-muted-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Waste categories">
          <h2 className="text-eyebrow font-semibold uppercase text-foreground">Waste Categories</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {categories.slice(0, 6).map((category) => (
              <li key={category.id}>
                <Link
                  href="/waste-categories"
                  className="inline-flex min-h-8 items-center text-muted-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Legal">
          <h2 className="text-eyebrow font-semibold uppercase text-foreground">Legal</h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {LEGAL_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="inline-flex min-h-8 items-center text-muted-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
                >
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <a
                href="mailto:hello@ecotrash.example"
                className="inline-flex min-h-8 items-center text-muted-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
              >
                Contact
              </a>
            </li>
          </ul>
        </nav>

        <div className="min-w-0">
          <h2 className="text-eyebrow font-semibold uppercase text-foreground">Contact</h2>
          <ul className="mt-3 grid gap-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <Mail className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <a
                href="mailto:hello@ecotrash.example"
                className="underline-offset-4 hover:text-primary hover:underline"
              >
                hello@ecotrash.example
              </a>
            </li>
            <li className="flex items-start gap-2">
              <Phone className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <a
                href="tel:+8801000000000"
                className="underline-offset-4 hover:text-primary hover:underline"
              >
                +880 1000-000000
              </a>
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <span>Level 4, Gulshan Avenue, Dhaka 1212, Bangladesh</span>
            </li>
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">
            Prices in BDT (৳) · Times in Asia/Dhaka (UTC+06:00)
          </p>
        </div>
      </div>

      <div className="border-t border-border/70">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          {/* The year is clock-derived; suppress the once-a-year hydration edge. */}
          <p suppressHydrationWarning>© {new Date().getFullYear()} EcoTrash. All rights reserved.</p>
          <p>Made for Dhaka, Bangladesh · English copy · BDT (৳)</p>
        </div>
      </div>
    </footer>
  );
}
