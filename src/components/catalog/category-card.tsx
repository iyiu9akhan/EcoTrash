'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CategoryImage } from '@/components/catalog/category-image';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { ApiWasteCategory } from '@/lib/catalog';
import { formatBdt, formatDhakaDate } from '@/lib/format';

interface CategoryCardProps {
  category: ApiWasteCategory;
  compact?: boolean;
}

/**
 * One card per live catalogue category. "Learn More" opens a details dialog
 * with the accepted examples and current rate; "Request Pickup" starts a
 * pickup request for this material.
 */
export function CategoryCard({ category, compact = false }: CategoryCardProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const acceptedExamples =
    category.acceptedExamples ?? category.description ?? 'Ask the collection team which items are accepted.';

  return (
    <>
      <Card className="flex h-full min-w-0 flex-col gap-4">
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <CategoryImage src={category.image} className="size-10 rounded-xl" sizes="40px" />
            <Badge variant="secondary">Active</Badge>
          </div>
          <CardTitle className="text-lg">{category.name}</CardTitle>
        </CardHeader>
        <CardContent className="grid flex-1 gap-3 text-sm">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/50 px-3 py-2">
            <span className="text-muted-foreground">Rate</span>
            <span className="font-semibold tabular-nums text-primary">
              {formatBdt(category.pricePerKg)}
              <span className="text-xs font-medium text-muted-foreground"> / kg</span>
            </span>
          </div>
          {compact ? null : (
            <>
              {category.description ? (
                <p className="leading-relaxed text-foreground/90">{category.description}</p>
              ) : null}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Accepted examples
                </p>
                <p className="mt-1 leading-relaxed text-foreground/90">{acceptedExamples}</p>
              </div>
              {category.updatedAt ? (
                <p className="text-xs text-muted-foreground">
                  Rate updated {formatDhakaDate(category.updatedAt)}
                </p>
              ) : null}
            </>
          )}
          <div className="mt-auto flex flex-wrap gap-2 pt-1">
            <Button type="button" variant="outline" size="sm" onClick={() => setDetailsOpen(true)}>
              Learn More
            </Button>
            <Button asChild size="sm">
              <Link href="/dashboard/request-pickup">Request Pickup</Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{category.name}</DialogTitle>
            <DialogDescription>
              {category.description ??
                'EcoTrash collects this material across its active Dhaka service areas.'}
            </DialogDescription>
          </DialogHeader>
          <CategoryImage
            src={category.image}
            alt={category.name}
            className="aspect-[16/9] w-full rounded-2xl"
            sizes="(min-width: 640px) 540px, 90vw"
          />
          <div className="grid gap-3 text-sm">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Accepted waste examples
              </p>
              <p className="mt-1 leading-relaxed">{acceptedExamples}</p>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/50 px-3 py-2">
              <span className="text-muted-foreground">Price per kg</span>
              <span className="font-semibold tabular-nums text-primary">
                {formatBdt(category.pricePerKg)} / kg
              </span>
            </div>
            {category.updatedAt ? (
              <p className="text-xs text-muted-foreground">
                Rate updated {formatDhakaDate(category.updatedAt)}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDetailsOpen(false)}>
              Close
            </Button>
            <Button asChild>
              <Link href="/dashboard/request-pickup">Request Pickup</Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
