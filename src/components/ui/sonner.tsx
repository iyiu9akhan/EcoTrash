'use client';

import { Toaster as Sonner, type ToasterProps } from 'sonner';
import { useTheme } from '@/components/theme/theme-provider';

function Toaster(props: ToasterProps) {
  const { resolvedTheme } = useTheme();

  return (
    <Sonner
      theme={resolvedTheme}
      position="top-center"
      offset={16}
      visibleToasts={2}
      duration={3200}
      toastOptions={{
        classNames: {
          toast:
            'group rounded-xl border border-border/80 bg-card/95 px-4 py-2.5 text-sm text-card-foreground shadow-xs backdrop-blur-sm font-sans',
          title: 'text-sm font-medium leading-snug',
          description: 'text-xs text-muted-foreground',
          success: 'border-primary/25',
          error: 'border-destructive/30 text-destructive',
          actionButton: 'rounded-md bg-primary text-primary-foreground',
          cancelButton: 'rounded-md bg-muted text-muted-foreground',
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
export { toast } from 'sonner';
