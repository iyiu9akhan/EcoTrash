'use client';

import { RefreshCw } from 'lucide-react';
import { CategoryCard } from '@/components/catalog/category-card';
import {
  CatalogEmpty,
  CatalogErrorCard,
  CatalogSkeleton,
} from '@/components/catalog/catalog-feedback';
import { SectionHeading } from '@/components/section-heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useActiveCategories } from '@/lib/use-catalog';

export function CategoriesView() {
  const categories = useActiveCategories();

  return (
    <div className="pb-6">
      <header className="max-w-3xl">
        <Badge variant="secondary">Waste categories</Badge>
        <h1 className="mt-4 text-h1 text-balance">Accepted materials and BDT rates.</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Every card is read live from the EcoTrash catalogue API. Accepted examples come from
          the catalogue description, and the rate is the price per kilogram in Bangladeshi Taka
          (৳).
        </p>
      </header>

      <section className="mt-10" aria-labelledby="category-list-heading">
        <SectionHeading
          id="category-list-heading"
          eyebrow="Live catalogue"
          title="Active categories"
          description="Rates are maintained by EcoTrash admins and may change."
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={categories.reload}
              disabled={categories.isLoading}
            >
              <RefreshCw
                aria-hidden="true"
                className={categories.isLoading ? 'animate-spin motion-reduce:animate-none' : undefined}
              />
              Refresh
            </Button>
          }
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
          <CatalogEmpty message="No active waste categories are published yet." />
        )}
      </section>

      <section className="mt-12 grid gap-4 rounded-3xl border border-border/80 bg-card/70 p-6 sm:p-8 md:grid-cols-2">
        <div>
          <h2 className="text-h3">How to read a category</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            The rate is the amount paid per kilogram for materials accepted at pickup. Accepted
            examples are guidance only - the collection team confirms the final weight and
            quality on site.
          </p>
        </div>
        <div>
          <h2 className="text-h3">Why the list is live</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Categories, prices and availability are managed by EcoTrash admins in the backend.
            The website never ships a hardcoded catalogue, so what you see here matches the
            active records in the platform.
          </p>
        </div>
      </section>
    </div>
  );
}
