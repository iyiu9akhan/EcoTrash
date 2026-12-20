import { Cpu, GlassWater, Leaf, Newspaper, Package, Recycle, Wrench } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { ApiWasteCategory } from '@/lib/catalog';
import { formatBdt, formatDhakaDate } from '@/lib/format';

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Plastic: Package,
  'Paper & Cardboard': Newspaper,
  Glass: GlassWater,
  Metal: Wrench,
  'E-Waste': Cpu,
  'Organic Waste': Leaf,
};

interface CategoryCardProps {
  category: ApiWasteCategory;
  compact?: boolean;
}

/**
 * One card per live catalogue category. The image path from the API is not
 * rendered because the frontend does not ship those files yet; the icon is
 * purely decorative and falls back for unknown category names.
 */
export function CategoryCard({ category, compact = false }: CategoryCardProps) {
  const Icon = CATEGORY_ICONS[category.name] ?? Recycle;

  return (
    <Card className="min-w-0 gap-4">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-secondary-foreground">
            <Icon className="size-5" aria-hidden="true" />
          </span>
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
