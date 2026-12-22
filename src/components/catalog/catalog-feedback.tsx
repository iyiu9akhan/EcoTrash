import { AlertCircle, Recycle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

export function CatalogSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div role="status" aria-live="polite" className="min-w-0">
      <span className="sr-only">Loading the live catalogue…</span>
      <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: count }, (_, index) => (
          <Card key={index} className="gap-4">
            <Skeleton className="h-10 w-10 rounded-xl" />
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-10 w-full" />
          </Card>
        ))}
      </div>
    </div>
  );
}

export function CatalogErrorCard({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <Card className="border-destructive/25 bg-destructive/5">
      <CardContent className="flex flex-col items-start gap-3 py-2">
        <p className="inline-flex items-center gap-2 text-sm font-semibold text-destructive">
          <AlertCircle className="size-4" aria-hidden="true" />
          {message}
        </p>
        <p className="text-sm text-muted-foreground">
          Start EcoTrash-Server at http://localhost:5000 and try again.
        </p>
        {onRetry ? (
          <Button variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function CatalogEmpty({ message }: { message: string }) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-2 py-6 text-center">
        <Recycle className="size-8 text-muted-foreground" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">{message}</p>
      </CardContent>
    </Card>
  );
}
