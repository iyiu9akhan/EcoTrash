'use client';

import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/components/theme/theme-provider';
import { cn } from '@/lib/utils';

/**
 * Light/dark switch. Which icon is visible is decided purely by the `.dark`
 * class in CSS, so server and client markup always match (no hydration
 * mismatch) while the stored theme is restored before paint.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { toggleTheme } = useTheme();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn('shrink-0', className)}
      onClick={toggleTheme}
      aria-label="Toggle color theme"
      title="Toggle color theme"
    >
      <Sun aria-hidden="true" className="size-4.5 transition-transform dark:hidden" />
      <Moon aria-hidden="true" className="hidden size-4.5 transition-transform dark:block" />
    </Button>
  );
}
