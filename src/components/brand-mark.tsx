import { Leaf } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BrandMarkProps {
  className?: string;
  compact?: boolean;
  onDark?: boolean;
}

export function BrandMark({ className, compact = false, onDark = false }: BrandMarkProps) {
  return (
    <span className={cn('inline-flex min-w-0 items-center gap-2.5', className)}>
      <span
        className={cn(
          'grid size-9 shrink-0 place-items-center rounded-[0.9rem_0.9rem_0.9rem_0.3rem] shadow-sm',
          onDark
            ? 'bg-sidebar-primary text-sidebar-primary-foreground'
            : 'bg-primary text-primary-foreground',
        )}
      >
        <Leaf className="size-4.5" aria-hidden="true" />
      </span>
      {compact ? null : (
        <span className="min-w-0">
          <span className="block font-display text-lg font-semibold leading-none tracking-tight">
            EcoTrash
          </span>
          <span
            className={cn(
              'mt-0.5 block text-[0.65rem] font-medium uppercase tracking-[0.18em]',
              onDark ? 'text-sidebar-foreground/70' : 'text-muted-foreground',
            )}
          >
            Waste to worth
          </span>
        </span>
      )}
    </span>
  );
}
