import { Factory, MapPin, MapPinned, Recycle } from 'lucide-react';
import { CatalogEmpty, CatalogErrorCard, CatalogSkeleton } from '@/components/catalog/catalog-feedback';
import { SectionHeading } from '@/components/section-heading';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { ApiRecyclingCenter, ApiServiceArea, ApiWasteCategory } from '@/lib/catalog';
import type { CatalogResource } from '@/lib/use-catalog';

interface PartnerSpotlightProps {
  centers: CatalogResource<ApiRecyclingCenter[]>;
  areas: CatalogResource<ApiServiceArea[]>;
  categories: CatalogResource<ApiWasteCategory[]>;
}

export function PartnerSpotlight({ centers, areas, categories }: PartnerSpotlightProps) {
  const areaNames = new Map((areas.data ?? []).map((area) => [area.id, area.name]));
  const categoryNames = new Map(
    (categories.data ?? []).map((category) => [category.id, category.name]),
  );

  return (
    <section className="mt-14" aria-labelledby="partners-heading">
      <SectionHeading
        id="partners-heading"
        eyebrow="Circular economy"
        title="Partner spotlight: Dhaka's recycling network"
        description="Recycling-center records currently listed in the EcoTrash platform."
      />
      {centers.isLoading ? (
        <CatalogSkeleton count={3} />
      ) : centers.error ? (
        <CatalogErrorCard message={centers.error} onRetry={centers.reload} />
      ) : centers.data && centers.data.length > 0 ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {centers.data.map((center) => {
              const accepted = center.acceptedCategoryIds
                .map((id) => categoryNames.get(id))
                .filter((name): name is string => Boolean(name));

              return (
                <Card key={center.id} className="min-w-0 gap-4">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
                        <Factory className="size-5" aria-hidden="true" />
                      </span>
                      <Badge variant="outline">{center.code}</Badge>
                    </div>
                    <CardTitle className="text-lg">{center.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="grid gap-2 text-sm">
                    <p className="flex items-start gap-2">
                      <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                      <span>{center.address}</span>
                    </p>
                    <p className="flex items-start gap-2">
                      <MapPinned
                        className="mt-0.5 size-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span>{areaNames.get(center.serviceAreaId) ?? 'Service area on file'}</span>
                    </p>
                    <p className="flex items-start gap-2">
                      <Recycle className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                      <span>
                        {accepted.length > 0
                          ? `Accepts ${accepted.join(', ')}`
                          : 'Accepted materials are listed in the center record'}
                      </span>
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Directory listing only: these are platform records, not a claim of commercial
            partnership, endorsement or integration beyond the EcoTrash center directory.
          </p>
        </>
      ) : (
        <CatalogEmpty message="No recycling centers are published yet." />
      )}
    </section>
  );
}
