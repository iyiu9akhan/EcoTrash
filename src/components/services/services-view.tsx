'use client';

import Link from 'next/link';
import { ArrowRight, CalendarClock, ClipboardList, Recycle, Scale, Wallet } from 'lucide-react';
import { CategoryCard } from '@/components/catalog/category-card';
import {
  CatalogEmpty,
  CatalogErrorCard,
  CatalogSkeleton,
} from '@/components/catalog/catalog-feedback';
import { SectionHeading } from '@/components/section-heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useActiveCategories } from '@/lib/use-catalog';

const SERVICE_FLOW = [
  {
    icon: ClipboardList,
    title: 'Choose a category',
    description:
      'Pick the materials you want collected. Each service is an active waste category, not a separate product.',
  },
  {
    icon: CalendarClock,
    title: 'Schedule in your area',
    description:
      'Select an active Dhaka service area and a preferred time. An admin reviews the request before pickup.',
  },
  {
    icon: Scale,
    title: 'Weigh, pay and recycle',
    description:
      'The operator records the weight, the value is priced in BDT (৳) and recyclables move on to a listed center.',
  },
] as const;

export function ServicesView() {
  const categories = useActiveCategories();

  return (
    <div className="pb-6">
      <header className="max-w-3xl">
        <Badge variant="secondary">Services</Badge>
        <h1 className="mt-4 text-h1 text-balance">
          Collection services built from the waste catalogue.
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          EcoTrash does not run a separate service catalogue. Every offering below is an active
          waste category from the platform API, with its accepted examples and rate per kilogram.
        </p>
      </header>

      <section className="mt-10" aria-labelledby="service-list-heading">
        <SectionHeading
          id="service-list-heading"
          eyebrow="Active services"
          title="What we can collect today"
          description="Prices are per kilogram in Bangladeshi Taka (৳)."
        />
        {categories.isLoading ? (
          <CatalogSkeleton />
        ) : categories.error ? (
          <CatalogErrorCard message={categories.error} onRetry={categories.reload} />
        ) : categories.data && categories.data.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.data.map((category) => (
              <CategoryCard key={category.id} category={category} />
            ))}
          </div>
        ) : (
          <CatalogEmpty message="No active services are published yet." />
        )}
      </section>

      <section className="mt-14" aria-labelledby="service-flow-heading">
        <SectionHeading
          id="service-flow-heading"
          eyebrow="How a service runs"
          title="One request, one lifecycle"
          description="The same flow for every material, from submission to recycling."
        />
        <ol className="grid gap-4 md:grid-cols-3">
          {SERVICE_FLOW.map((step, index) => {
            const Icon = step.icon;

            return (
              <li key={step.title} className="min-w-0">
                <Card className="h-full">
                  <CardContent className="py-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className="grid size-10 place-items-center rounded-xl bg-secondary text-secondary-foreground">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <span className="text-eyebrow font-semibold uppercase text-muted-foreground">
                        Step {index + 1}
                      </span>
                    </div>
                    <h3 className="mt-3 text-base font-semibold">{step.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {step.description}
                    </p>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="mt-12 flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-primary p-6 text-primary-foreground sm:p-8">
        <div className="max-w-xl">
          <h2 className="text-h3">Ready to book a pickup?</h2>
          <p className="mt-1 text-sm text-primary-foreground/80">
            Create an account, choose your Dhaka service area and tell us what you have.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="secondary">
            <Link href="/dashboard/request-pickup">
              Request Pickup
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="border-primary-foreground/25 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
          >
            <Link href="/waste-categories">
              <Recycle aria-hidden="true" />
              Browse categories
            </Link>
          </Button>
        </div>
      </section>

      <p className="mt-6 inline-flex items-center gap-2 text-sm text-muted-foreground">
        <Wallet className="size-4 text-primary" aria-hidden="true" />
        All values are shown in BDT (৳); dates and times follow Asia/Dhaka (UTC+06:00).
      </p>
    </div>
  );
}
