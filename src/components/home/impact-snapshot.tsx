import { SectionHeading } from '@/components/section-heading';
import { Card, CardContent } from '@/components/ui/card';
import type { ApiRecyclingCenter, ApiServiceArea, ApiWasteCategory } from '@/lib/catalog';
import type { CatalogResource } from '@/lib/use-catalog';

interface ImpactSnapshotProps {
  categories: CatalogResource<ApiWasteCategory[]>;
  areas: CatalogResource<ApiServiceArea[]>;
  centers: CatalogResource<ApiRecyclingCenter[]>;
}

export function ImpactSnapshot({ categories, areas, centers }: ImpactSnapshotProps) {
  const live =
    categories.data && areas.data && centers.data
      ? { categories: categories.data, areas: areas.data, centers: centers.data }
      : null;

  const stats = live
    ? [
        {
          label: 'Active service areas',
          value: live.areas.length,
          detail: 'Dhaka coverage currently published by the API',
        },
        {
          label: 'Waste categories',
          value: live.categories.length,
          detail: 'Materials with a published rate per kilogram',
        },
        {
          label: 'Recycling centers',
          value: live.centers.length,
          detail: 'Dhaka centers currently in the directory',
        },
      ]
    : [];

  return (
    <section className="mt-14" aria-labelledby="impact-heading">
      <SectionHeading
        id="impact-heading"
        eyebrow="Local impact snapshot"
        title="What the platform can verify today"
        description="Aggregate figures appear only when the live catalogue API responds."
      />
      {live ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            {stats.map((stat) => (
              <Card key={stat.label} className="gap-2 bg-secondary/40">
                <CardContent className="py-2">
                  <p className="text-4xl font-semibold tabular-nums text-primary">{stat.value}</p>
                  <p className="mt-1 font-medium">{stat.label}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{stat.detail}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Platform-derived aggregate counts from active EcoTrash records. They describe the
            catalogue directory, not total waste collected or processed.
          </p>
        </>
      ) : (
        <Card>
          <CardContent className="grid gap-3 py-2 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2 sm:gap-8">
            <p>
              Live impact figures are unavailable right now. EcoTrash is a Dhaka pilot built
              around circular material flows: households separate waste, operators collect and
              weigh it, and recycling centers recover what they can.
            </p>
            <p>
              Once the catalogue API is reachable, this section shows only platform-derived
              counts - never estimated tonnage, savings or emissions. Editorial context stays
              separate from measured data.
            </p>
          </CardContent>
        </Card>
      )}
    </section>
  );
}
