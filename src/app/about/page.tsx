import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Leaf, MapPin, Recycle, Scale, ShieldCheck, Wallet } from 'lucide-react';
import { SectionHeading } from '@/components/section-heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'EcoTrash is a Dhaka-first waste collection and recycling platform connecting households, operators and recycling centers.',
};

const VALUES = [
  {
    icon: Recycle,
    title: 'Material first',
    description:
      'Categories, weights and accepted examples drive the product - not a separate service catalogue.',
  },
  {
    icon: MapPin,
    title: 'Area aware',
    description:
      'Active service areas decide where pickups run, and the website reads them from the API.',
  },
  {
    icon: Wallet,
    title: 'Transparent BDT',
    description:
      'Rates and payments are expressed in Bangladeshi Taka (৳), never in a converted foreign currency.',
  },
  {
    icon: ShieldCheck,
    title: 'Role checked',
    description:
      'Customers, operators and admins see different tools, and the server re-checks every role.',
  },
] as const;

const FLOW = [
  {
    icon: MapPin,
    title: 'Households and businesses',
    description: 'Request a pickup in an active Dhaka service area and list the materials.',
  },
  {
    icon: Scale,
    title: 'Operators',
    description: 'Collect, weigh and process the load, with the request history kept in one record.',
  },
  {
    icon: Recycle,
    title: 'Recycling centers',
    description: 'Receive sorted recyclables from the centers listed in the platform directory.',
  },
] as const;

export default function AboutPage() {
  return (
    <div className="pb-6">
      <header className="max-w-3xl">
        <Badge variant="secondary">About EcoTrash</Badge>
        <h1 className="mt-4 text-h1 text-balance">
          Waste becomes worth - starting in Dhaka.
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          EcoTrash is a waste collection and recycling platform for Bangladesh. We connect the
          people who have recyclable material with the operators who collect it and the centers
          that process it, keeping the record clear at every step.
        </p>
      </header>

      <section className="mt-10 grid gap-4 md:grid-cols-3" aria-label="EcoTrash mission">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Why we exist</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            <p>
              Recyclable material is often lost before it reaches a center: mixed bags, unclear
              prices and no shared record between the household, the collector and the recycler.
              EcoTrash keeps those three sides on one platform so a kilogram can be tracked from
              request to processing.
            </p>
            <p>
              The pilot starts in Dhaka, where service areas, operators and recycling centers
              are close enough to run a real collection loop. Prices are quoted in BDT (৳) and
              times are read in Asia/Dhaka (UTC+06:00).
            </p>
          </CardContent>
        </Card>
        <Card className="bg-secondary/40">
          <CardHeader>
            <CardTitle>Dhaka pilot</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm text-muted-foreground">
            <p className="inline-flex items-center gap-2">
              <MapPin className="size-4 text-primary" aria-hidden="true" />
              Central, North and South Dhaka service areas
            </p>
            <p className="inline-flex items-center gap-2">
              <Leaf className="size-4 text-primary" aria-hidden="true" />
              Circular material flows, not landfill-first disposal
            </p>
            <p className="inline-flex items-center gap-2">
              <Wallet className="size-4 text-primary" aria-hidden="true" />
              BDT pricing for every category
            </p>
          </CardContent>
        </Card>
      </section>

      <section className="mt-14" aria-labelledby="values-heading">
        <SectionHeading
          id="values-heading"
          eyebrow="What we value"
          title="Principles that shape the platform"
          description="The same rules apply to the website, the dashboard and the API."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map(({ icon: Icon, title, description }) => (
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

      <section className="mt-14" aria-labelledby="flow-heading">
        <SectionHeading
          id="flow-heading"
          eyebrow="How the pieces fit"
          title="One loop, three sides"
          description="Every request keeps the household, the operator and the center on the same record."
        />
        <ol className="grid gap-4 md:grid-cols-3">
          {FLOW.map((step, index) => {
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
                        {String(index + 1).padStart(2, '0')}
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
          <h2 className="text-h3">See what the platform collects today.</h2>
          <p className="mt-1 text-sm text-primary-foreground/80">
            Categories, rates and service areas are live from the EcoTrash API.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="secondary">
            <Link href="/waste-categories">
              Waste categories
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="border-primary-foreground/25 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
          >
            <Link href="/services">Services</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
