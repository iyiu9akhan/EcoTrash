import { CategoryImage } from '@/components/catalog/category-image';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { ApiWasteCategory } from '@/lib/catalog';
import { formatBdt, formatDhakaDate } from '@/lib/format';

interface CategoryCardProps {
  category: ApiWasteCategory;
  compact?: boolean;
}

/**
 * One card per live catalogue category. Custom-uploaded images render through
 * CategoryImage; when the API has no usable image the illustrated fallback is
 * shown instead of a broken icon.
 */
export function CategoryCard({ category, compact = false }: CategoryCardProps) {
  return (
    <Card className="min-w-0 gap-4">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <CategoryImage
            src={category.image}
            className="size-10 rounded-xl"
            sizes="40px"
          />
          <Badge variant="secondary">Active</Badge>
        </div>
        <CardTitle className="text-lg">{category.name}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/50 px-3 py-2">
          <span className="text-muted-foreground">Rate</span>
          <span className="font-semibold tabular-nums text-primary">
            {formatBdt(category.pricePerKg)}
            <span className="text-xs font-medium text-muted-foreground"> / kg</span>
          </span>
        </div>
        {compact ? null : (
          <>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Accepted examples
              </p>
              <p className="mt-1 leading-relaxed text-foreground/90">
                {category.description ?? 'Ask the collection team which items are accepted.'}
              </p>
            </div>
            {category.updatedAt ? (
              <p className="text-xs text-muted-foreground">
                Rate updated {formatDhakaDate(category.updatedAt)}
              </p>
            ) : null}
          </>
        )}
      </CardContent>
    </Card>
  );
}
