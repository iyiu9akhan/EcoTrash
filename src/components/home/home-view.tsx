'use client';

import Link from 'next/link';
import {
  ArrowRight,
  Clock,
  Cpu,
  Droplets,
  Layers,
  Leaf,
  MapPin,
  Recycle,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { CategoryCard } from '@/components/catalog/category-card';
import { CategoryImage } from '@/components/catalog/category-image';
import {
  CatalogEmpty,
  CatalogErrorCard,
  CatalogSkeleton,
} from '@/components/catalog/catalog-feedback';
import { HowItWorksSection } from '@/components/home/how-it-works-section';
import { ImpactSnapshot } from '@/components/home/impact-snapshot';
import { PartnerSpotlight } from '@/components/home/partner-spotlight';
import { SectionHeading } from '@/components/section-heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { Role } from '@/lib/api-client';
import type { ApiServiceArea } from '@/lib/catalog';
import {
  useActiveCategories,
  useActiveRecyclingCenters,
  useActiveServiceAreas,
  type CatalogResource,
} from '@/lib/use-catalog';
import { useCurrentUser } from '@/lib/use-current-user';

const WHY_CHOOSE_US = [
  {
    icon: MapPin,
    title: 'Area-aware pickups',
    description:
      'Active service areas keep customers and collection teams aligned across Dhaka.',
  },
  {
    icon: Wallet,
    title: 'Transparent BDT rates',
    description: 'Every category lists its price per kilogram in Bangladeshi Taka (৳).',
  },
  {
    icon: Clock,
    title: 'Dhaka-time coordination',
    description: 'Schedules and updates are read in Asia/Dhaka (UTC+06:00).',
  },
  {
    icon: ShieldCheck,
    title: 'Directory-backed centers',
    description: 'Recyclables are routed to the recycling centers listed in the platform.',
  },
] as const;

const RECYCLING_TIPS = [
  {
    icon: Droplets,
    title: 'Rinse containers',
    description: 'Clean bottles, jars and tins keep a whole load from losing value.',
  },
  {
    icon: Cpu,
    title: 'Keep e-waste separate',
    description: 'Small electronics need a different handling path from household recyclables.',
  },
  {
    icon: Layers,
    title: 'Flatten cardboard',
    description: 'Flat boxes take less space in the truck and are easier to weigh.',
  },
  {
    icon: Leaf,
    title: 'Compost organics',
    description: 'Food scraps are better composted than mixed into dry recyclables.',
  },
] as const;

function CoverageCard({ areas }: { areas: CatalogResource<ApiServiceArea[]> }) {
  return (
    <Card className="relative min-w-0 overflow-hidden rounded-[2rem_2rem_2rem_0.75rem] border-primary/15 bg-card/90">
      <div
        className="organic-blob pointer-events-none absolute -right-16 -top-20 size-56 bg-secondary/70"
        aria-hidden="true"
      />
      <CardHeader className="relative">
        <p className="text-eyebrow font-semibold uppercase text-muted-foreground">
          Live coverage
        </p>
        <CardTitle>Dhaka service areas</CardTitle>
      </CardHeader>
      <CardContent className="relative grid min-w-0 grid-cols-1 gap-3">
        {areas.isLoading ? (
          <div className="grid gap-2">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : areas.error ? (
          <p className="min-w-0 rounded-xl border border-border/70 bg-background/70 p-3 text-sm text-muted-foreground">
            Coverage is temporarily unavailable. The rest of the site still works.
          </p>
        ) : areas.data && areas.data.length > 0 ? (
          <ul className="grid min-w-0 grid-cols-1 gap-2">
            {areas.data.map((area) => (
              <li
                key={area.id}
                className="flex min-w-0 items-start justify-between gap-3 rounded-xl border border-border/70 bg-background/70 p-3"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{area.name}</span>
                  <span className="mt-0.5 block break-words text-xs text-muted-foreground">
                    {area.description ?? 'Active pickup area'}
                  </span>
                </span>
                <Badge variant="secondary" className="shrink-0">
                  {area.code}
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-xl border border-border/70 bg-background/70 p-3 text-sm text-muted-foreground">
            No active service areas are published yet.
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          Read live from the service-area API - no local fixture list.
        </p>
      </CardContent>
    </Card>
  );
}

/** Fixed local hero banner: always a waste-management visual, even with no categories. */
const HERO_IMAGE_SRC = '/images/hero-waste-management.svg';

const PICKUP_REQUEST_ROUTE = '/dashboard/request-pickup';
const UNAUTHENTICATED_PICKUP_HREF = `/sign-in?next=${encodeURIComponent(PICKUP_REQUEST_ROUTE)}`;

function resolvePickupCtaHref(
  isLoading: boolean,
  isAuthenticated: boolean,
  role: Role | undefined,
): string {
  if (isLoading || !isAuthenticated || !role) {
    return UNAUTHENTICATED_PICKUP_HREF;
  }

  switch (role) {
    case 'CUSTOMER':
      return PICKUP_REQUEST_ROUTE;
    case 'OPERATOR':
      return '/operator/dashboard';
    case 'ADMIN':
      return '/admin/dashboard';
  }
}

export function HomeView() {
  const categories = useActiveCategories();
  const areas = useActiveServiceAreas();
  const centers = useActiveRecyclingCenters();
  const { session, user, isLoading: isAuthLoading } = useCurrentUser();
  const pickupHref = resolvePickupCtaHref(
    isAuthLoading,
    Boolean(session),
    user?.role,
  );

  return (
    <div className="pb-6">
      <section className="grid min-w-0 items-center gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-10 xl:gap-14">
        <div className="min-w-0">
          <Badge variant="secondary" className="mb-5 gap-1.5 px-3 py-1">
            <Recycle className="size-3.5" aria-hidden="true" />
            Dhaka pilot · Circular by design
          </Badge>
          <h1 className="max-w-[15ch] text-balance text-4xl font-bold leading-[1.08] tracking-tight text-foreground sm:max-w-[16ch] sm:text-5xl lg:text-6xl">
            Waste becomes worth.
          </h1>
          <p className="mt-5 max-w-[52ch] text-base leading-relaxed text-muted-foreground sm:text-lg">
            EcoTrash connects households, collection operators and recycling centers across
            Bangladesh. Request a pickup, track the materials and see the value come back in BDT.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href={pickupHref} prefetch={false} aria-busy={isAuthLoading}>
                Request Waste Pickup
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/services">Explore Services</Link>
            </Button>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
              <MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" />
              {areas.data && areas.data.length > 0
                ? areas.data.map((area) => area.name).join(' · ')
                : 'Dhaka, Bangladesh'}
            </span>
            <span className="inline-flex min-w-0 max-w-full items-center gap-1.5">
              <Clock className="size-4 shrink-0 text-primary" aria-hidden="true" />
              Times shown in Asia/Dhaka (UTC+06:00)
            </span>
          </div>
        </div>

        <div className="grid min-w-0 gap-4">
          <CategoryImage
            src={HERO_IMAGE_SRC}
            alt="Waste collection truck, sorting bins and a recycling plant"
            className="aspect-[16/9] w-full rounded-3xl"
            sizes="(min-width: 1024px) 40vw, 100vw"
          />
          <CoverageCard areas={areas} />
        </div>
      </section>

      <section className="mt-14" aria-labelledby="home-categories-heading">
        <SectionHeading
          id="home-categories-heading"
          eyebrow="Waste categories"
          title="What we collect"
          description="Accepted materials and BDT rates come live from the EcoTrash catalogue."
          action={
            <Button asChild variant="outline" size="sm">
              <Link href="/waste-categories">All categories</Link>
            </Button>
          }
        />
        {categories.isLoading ? (
          <CatalogSkeleton />
        ) : categories.error ? (
          <CatalogErrorCard message={categories.error} onRetry={categories.reload} />
        ) : categories.data && categories.data.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.data.slice(0, 6).map((category) => (
              <CategoryCard key={category.id} category={category} />
            ))}
          </div>
        ) : (
          <CatalogEmpty message="No active waste categories are published yet." />
        )}
      </section>

      <section className="mt-14" aria-labelledby="why-heading">
        <SectionHeading
          id="why-heading"
          eyebrow="Why choose us"
          title="A Dhaka-first collection platform"
          description="Built around the service areas, materials and centers that actually exist in the pilot."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WHY_CHOOSE_US.map(({ icon: Icon, title, description }) => (
            <Card key={title} className="min-w-0">
              <CardContent className="py-2">
                <span className="grid size-10 place-items-center rounded-xl bg-secondary text-secondary-foreground">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="mt-3 text-base font-semibold">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <HowItWorksSection />

      <section className="mt-14" aria-labelledby="awareness-heading">
        <div className="grid gap-6 rounded-3xl border border-border/80 bg-card/70 p-6 shadow-sm sm:p-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="text-eyebrow font-semibold uppercase text-primary">
              Recycling awareness
            </p>
            <h2 id="awareness-heading" className="mt-2 text-h2 text-balance">
              Cleaner materials make the circular loop work.
            </h2>
            <p className="mt-3 text-muted-foreground">
              Recycling starts before the truck arrives. Rinsing containers, keeping e-waste
              separate and flattening cardboard protect the value of every kilogram collected in
              Dhaka.
            </p>
            <Button asChild variant="outline" className="mt-5">
              <Link href="/waste-categories">See accepted categories</Link>
            </Button>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {RECYCLING_TIPS.map(({ icon: Icon, title, description }) => (
              <li key={title} className="rounded-2xl border border-border/70 bg-background/70 p-4">
                <Icon className="size-5 text-primary" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold">{title}</p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {description}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ImpactSnapshot categories={categories} areas={areas} centers={centers} />

      <PartnerSpotlight centers={centers} areas={areas} categories={categories} />
    </div>
  );
}
